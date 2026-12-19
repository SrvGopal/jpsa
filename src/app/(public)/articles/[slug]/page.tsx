
import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { cachePublications } from "@/lib/public-cache";
import { journal } from "@/config/journal";

export const revalidate = 21600;

export function generateStaticParams() {
  return [];
}

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

function getAuthors(value: string) {
  return value
    .split(";")
    .map((author) => author.trim())
    .filter(Boolean);
}

function getKeywords(value: string) {
  return value
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

function formatDate(value: string | null) {
  if (!value) return "Not specified";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function getDoiUrl(doi: string) {
  return doi.startsWith("http")
    ? doi
    : `https://doi.org/${doi}`;
}

const getPublishedArticle = cache(cachePublications("public-article-detail", async (slug: string) => {
  const article = await prisma.article.findUnique({
    where: { slug, status: "PUBLISHED" },
    select: {
      slug: true, title: true, type: true, authors: true, abstract: true,
      keywords: true, volume: true, issue: true, year: true, publishedAt: true,
      doi: true,
    },
  });
  return article && { ...article, publishedAt: article.publishedAt?.toISOString() ?? null };
}));

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;

  const article = await getPublishedArticle(slug);

  if (!article) {
    return { title: "Article | JPSTA" };
  }

  return {
    title: `${article.title} | JPSTA`,
    description: article.abstract.slice(0, 160),
    authors: getAuthors(article.authors).map((name) => ({ name })),
  };
}

export default async function ArticlePage({
  params,
}: ArticlePageProps) {
  const { slug } = await params;

  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const authors = getAuthors(article.authors);
  const keywords = getKeywords(article.keywords);
  const publishedDate = formatDate(article.publishedAt);

  const citation =
    `${authors.join(", ")}. "${article.title}." ` +
    `${journal.name}, vol. ${article.volume}, ` +
    `no. ${article.issue}, ${article.year}.` +
    (article.doi ? ` ${getDoiUrl(article.doi)}` : "");

  return (
    <main className="container page journal-article-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/articles">Articles</Link>
        <span>/</span>
        <span>Article details</span>
      </nav>

      <div className="journal-article-page__layout">
        <article className="journal-article-page__main">
          <header className="journal-article-page__header">
            <div className="journal-article-page__eyebrow">
              <span>{article.type}</span>
              <span>JPSTA</span>
            </div>

            <h1>{article.title}</h1>

            {authors.length > 0 && (
              <div className="journal-article-page__authors">
                {authors.map((author, index) => (
                  <span key={`${author}-${index}`}>
                    {author}
                    {index < authors.length - 1 ? " · " : ""}
                  </span>
                ))}
              </div>
            )}

            <div className="journal-article-page__metadata">
              <span>Volume {article.volume}</span>
              <span>Issue {article.issue}</span>
              <span>{article.year}</span>
              <span>Published {publishedDate}</span>
            </div>

            <div className="journal-article-page__actions">
              <a
                className="journal-article-page__pdf"
                href={`/api/articles/${article.slug}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span aria-hidden="true">↓</span>
                Download full article (PDF)
              </a>

              {article.doi && (
                <a
                  className="journal-article-page__doi"
                  href={getDoiUrl(article.doi)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  DOI <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </header>

          <section className="journal-article-page__section">
            <div className="journal-article-page__section-number">
              01
            </div>
            <div>
              <h2>Abstract</h2>
              <p className="journal-article-page__abstract">
                {article.abstract}
              </p>
            </div>
          </section>

          {keywords.length > 0 && (
            <section className="journal-article-page__section">
              <div className="journal-article-page__section-number">
                02
              </div>
              <div>
                <h2>Keywords</h2>
                <div className="journal-article-page__keywords">
                  {keywords.map((keyword, index) => (
                    <span key={`${keyword}-${index}`}>{keyword}</span>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="journal-article-page__section">
            <div className="journal-article-page__section-number">
              03
            </div>
            <div>
              <h2>How to cite</h2>
              <div className="journal-article-page__citation">
                {citation}
              </div>
            </div>
          </section>

          <div className="journal-article-page__back">
            <Link href={`/issues/${article.volume}/${article.issue}`}>
              ← View all articles in this issue
            </Link>
            <Link href="/articles">
              Browse all articles →
            </Link>
          </div>
        </article>

        <aside className="journal-article-page__sidebar">
          <div className="journal-article-page__side-card">
            <span className="journal-article-page__side-label">
              ARTICLE RECORD
            </span>
            <h2>Publication details</h2>

            <dl>
              <div>
                <dt>Journal</dt>
                <dd>{journal.shortName}</dd>
              </div>
              <div>
                <dt>Article type</dt>
                <dd>{article.type}</dd>
              </div>
              <div>
                <dt>Volume</dt>
                <dd>{article.volume}</dd>
              </div>
              <div>
                <dt>Issue</dt>
                <dd>{article.issue}</dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd>{article.year}</dd>
              </div>
              <div>
                <dt>Publication date</dt>
                <dd>{publishedDate}</dd>
              </div>
              {article.doi && (
                <div>
                  <dt>DOI</dt>
                  <dd className="journal-article-page__side-doi">
                    <a href={getDoiUrl(article.doi)}>
                      {article.doi}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="journal-article-page__side-note">
            <span>JPSTA</span>
            <p>
              Journal of Physical Sciences and Technological Advances
            </p>
            <Link href="/issues">
              Browse journal issues →
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
