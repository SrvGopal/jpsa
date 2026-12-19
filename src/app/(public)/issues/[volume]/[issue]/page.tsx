
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/ArticleCard";
import { prisma } from "@/lib/prisma";
import { journal } from "@/config/journal";
import { cachePublications } from "@/lib/public-cache";

type IssuePageProps = {
  params: Promise<{ volume: string; issue: string }>;
};

export const revalidate = 21600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: IssuePageProps): Promise<Metadata> {
  const { volume, issue } = await params;

  return {
    title: `Volume ${volume}, Issue ${issue} | ${journal.shortName}`,
    description: `Articles published in Volume ${volume}, Issue ${issue} of ${journal.name}.`,
  };
}

const getIssue = cachePublications("public-issue-detail", async (volumeNumber: number, issueNumber: number) => {
  const issueRecord = await prisma.issue.findFirst({
    where: {
      volume: volumeNumber,
      issue: issueNumber,
      status: "PUBLISHED",
    },
    orderBy: { year: "desc" },
    select: { year: true, title: true, publishedAt: true },
  });

  if (!issueRecord) return null;

  const records = await prisma.article.findMany({
    where: {
      volume: volumeNumber,
      issue: issueNumber,
      year: issueRecord.year,
      status: "PUBLISHED",
    },
    orderBy: [
      { displayOrder: "asc" },
      { publishedAt: "asc" },
      { createdAt: "asc" },
    ],
    select: {
      slug: true, type: true, title: true, authors: true, volume: true,
      issue: true, year: true, publishedAt: true, doi: true, pdfUrl: true,
    },
  });

  const articles = records.map((article) => ({
    slug: article.slug,
    type: article.type,
    title: article.title,
    authors: article.authors
      .split(";")
      .map((author) => author.trim())
      .filter(Boolean),
    volume: article.volume,
    issue: article.issue,
    year: article.year,
    published: article.publishedAt?.toISOString() ?? "",
    doi: article.doi ?? undefined,
    pdfUrl: article.pdfUrl ? `/api/articles/${article.slug}/pdf` : undefined,
  }));

  const publishedDate = issueRecord.publishedAt
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(issueRecord.publishedAt)
    : "Not specified";

  return { issueRecord: { year: issueRecord.year, title: issueRecord.title }, articles, publishedDate };
});

export default async function IssuePage({ params }: IssuePageProps) {
  const { volume, issue } = await params;
  const volumeNumber = Number(volume);
  const issueNumber = Number(issue);
  if ([volumeNumber, issueNumber].some(
    (value) => !Number.isInteger(value) || value < 1 || value > 2_147_483_647
  )) notFound();
  const data = await getIssue(volumeNumber, issueNumber);
  if (!data) notFound();
  const { issueRecord, articles, publishedDate } = data;

  return (
    <main className="container page journal-issue-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/issues">Journal archive</Link>
        <span>/</span>
        <span>Volume {volumeNumber}, Issue {issueNumber}</span>
      </nav>

      <header className="journal-issue-page__header">
        <div className="journal-issue-page__overline">
          JPSTA / JOURNAL ARCHIVE
        </div>

        <p className="journal-issue-page__journal-name">
          {journal.name}
        </p>

        <h1>
          Volume {volumeNumber}
          <span>Issue {issueNumber}</span>
        </h1>

        {issueRecord.title && (
          <p className="journal-issue-page__issue-title">
            {issueRecord.title}
          </p>
        )}

        <div className="journal-issue-page__metadata">
          <div>
            <span>VOLUME</span>
            <strong>{volumeNumber}</strong>
          </div>
          <div>
            <span>ISSUE</span>
            <strong>{issueNumber}</strong>
          </div>
          <div>
            <span>YEAR</span>
            <strong>{issueRecord.year}</strong>
          </div>
          <div>
            <span>PUBLISHED</span>
            <strong>{publishedDate}</strong>
          </div>
        </div>
      </header>

      <section className="journal-issue-page__contents">
        <div className="journal-issue-page__contents-heading">
          <div>
            <span>TABLE OF CONTENTS</span>
            <h2>Articles in this issue</h2>
            <p>
              Published research included in this journal issue.
            </p>
          </div>

          <div className="journal-issue-page__count">
            <strong>{articles.length}</strong>
            <span>{articles.length === 1 ? "ARTICLE" : "ARTICLES"}</span>
          </div>
        </div>

        {articles.length > 0 ? (
          <div className="journal-article-list">
            {articles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <div className="journal-catalogue__empty">
            <h3>No published articles in this issue</h3>
            <p>
              No published article records are currently associated
              with this issue.
            </p>
          </div>
        )}
      </section>

      <footer className="journal-issue-page__footer">
        <Link href={`/issues/${volumeNumber}`}>
          ← View Volume {volumeNumber}
        </Link>
        <Link href="/issues">
          All journal issues →
        </Link>
      </footer>
    </main>
  );
}
