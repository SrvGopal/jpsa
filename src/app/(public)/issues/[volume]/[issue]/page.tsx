
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/ArticleCard";
import { prisma } from "@/lib/prisma";
import { journal } from "@/config/journal";

type IssuePageProps = {
  params: Promise<{ volume: string; issue: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: IssuePageProps): Promise<Metadata> {
  const { volume, issue } = await params;

  return {
    title: `Volume ${volume}, Issue ${issue} | ${journal.shortName}`,
    description: `Articles published in Volume ${volume}, Issue ${issue} of ${journal.name}.`,
  };
}

export default async function IssuePage({
  params,
}: IssuePageProps) {
  const { volume, issue } = await params;
  const volumeNumber = Number(volume);
  const issueNumber = Number(issue);

  if (
    !Number.isInteger(volumeNumber) ||
    !Number.isInteger(issueNumber) ||
    volumeNumber < 1 ||
    issueNumber < 1
  ) {
    notFound();
  }

  const issueRecord = await prisma.issue.findFirst({
    where: {
      volume: volumeNumber,
      issue: issueNumber,
      status: "PUBLISHED",
    },
    orderBy: { year: "desc" },
  });

  if (!issueRecord) notFound();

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
  });

  const articles = records.map((article) => ({
    slug: article.slug,
    type: article.type,
    title: article.title,
    authors: article.authors
      .split(";")
      .map((author) => author.trim())
      .filter(Boolean),
    abstract: article.abstract,
    keywords: article.keywords
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean),
    volume: article.volume,
    issue: article.issue,
    year: article.year,
    published: article.publishedAt?.toISOString() ?? "",
    doi: article.doi ?? undefined,
    pdfUrl: article.pdfUrl ?? undefined,
  }));

  const publishedDate = issueRecord.publishedAt
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(issueRecord.publishedAt)
    : "Not specified";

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
