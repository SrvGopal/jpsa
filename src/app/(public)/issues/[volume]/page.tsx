import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { countPublishedArticlesByIssue, issueKey } from "@/lib/public-articles";
import { journal } from "@/config/journal";
import { cachePublications } from "@/lib/public-cache";

export const revalidate = 21600;

export function generateStaticParams() {
  return [];
}

type VolumePageProps = { params: Promise<{ volume: string }> };

export async function generateMetadata({ params }: VolumePageProps): Promise<Metadata> {
  const { volume } = await params;
  return {
    title: `Volume ${volume} | ${journal.shortName} Archives`,
    description: `Browse published issues and articles in Volume ${volume} of ${journal.name}.`,
  };
}

const getVolumeIssues = cachePublications("public-volume-issues", async (volumeNumber: number) => {
  const issues = await prisma.issue.findMany({
    where: { volume: volumeNumber, status: "PUBLISHED" },
    orderBy: [{ issue: "asc" }, { year: "asc" }],
    select: { id: true, title: true, volume: true, issue: true, year: true },
  });
  if (!issues.length) return [];

  const counts = await countPublishedArticlesByIssue(volumeNumber);
  const countByIssue = new Map(counts.map(({ year, volume, issue, _count }) =>
    [issueKey(year, volume, issue), _count._all]
  ));
  return issues.map((issueRecord) => ({
    ...issueRecord,
    articleCount: countByIssue.get(
      issueKey(issueRecord.year, issueRecord.volume, issueRecord.issue)
    ) ?? 0,
  }));
});

export default async function VolumePage({ params }: VolumePageProps) {
  const { volume } = await params;
  const volumeNumber = Number(volume);
  if (!Number.isInteger(volumeNumber) || volumeNumber < 1 || volumeNumber > 2_147_483_647) notFound();
  const withCounts = await getVolumeIssues(volumeNumber);
  if (!withCounts.length) notFound();

  return (
    <main className="container page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href="/issues">Archives</Link><span>/</span><span>Volume {volumeNumber}</span>
      </nav>
      <div className="eyebrow">JPSTA · JOURNAL ARCHIVE</div>
      <h1>Volume {volumeNumber}</h1>
      <p className="lead">Browse the published issues and their tables of contents in Volume {volumeNumber}.</p>

      <section className="archive-section">
        <div className="archive-summary">
          <div><h2>Issues in this volume</h2><p className="results-count">{withCounts.length} published {withCounts.length === 1 ? "issue" : "issues"}</p></div>
          <Link href="/issues" className="text-link">← All volumes</Link>
        </div>
        <div className="issue-list">
          {withCounts.map((issueRecord) => (
            <article className="issue-card" key={issueRecord.id}>
              <div>
                <div className="eyebrow">YEAR · {issueRecord.year}</div>
                <h2>{issueRecord.title || `Issue ${issueRecord.issue}`}</h2>
                <p>Issue {issueRecord.issue} · {issueRecord.articleCount} {issueRecord.articleCount === 1 ? "published article" : "published articles"}</p>
              </div>
              <Link className="text-link" href={`/issues/${issueRecord.volume}/${issueRecord.issue}`}>View table of contents →</Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
