
import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Published Research | JPSTA",
  description:
    "Explore published research articles in the Journal of Physical Sciences and Technological Advances.",
};

type ArticlesPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function ArticlesPage({
  searchParams,
}: ArticlesPageProps) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const records = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [
      { publishedAt: "desc" },
      { createdAt: "desc" },
    ],
  });

  const normalizedQuery = query.toLowerCase();

  const filteredArticles = records
    .filter((article) => {
      if (!normalizedQuery) return true;

      return [
        article.title,
        article.type,
        article.abstract,
        article.authors,
        article.keywords,
        String(article.year),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    })
    .map((article) => ({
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

  const years = [...new Set(records.map((article) => article.year))]
    .sort((a, b) => b - a);

  return (
    <main className="container page journal-catalogue">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>Published research</span>
      </nav>

      <header className="journal-catalogue__header">
        <div className="journal-catalogue__overline">
          JPSTA / PUBLICATION ARCHIVE
        </div>

        <h1>Published research</h1>

        <p>
          Browse the journal&apos;s published scholarly work.
          Find articles by title, author, subject or publication year.
        </p>

        <div className="journal-catalogue__stats">
          <div>
            <strong>{records.length}</strong>
            <span>Published articles</span>
          </div>
          <div>
            <strong>{years.length}</strong>
            <span>Publication years</span>
          </div>
          <Link href="/issues">
            Explore issues <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      <section className="journal-catalogue__content">
        <div className="journal-catalogue__toolbar">
          <div>
            <span className="journal-catalogue__section-label">
              JOURNAL CONTENT
            </span>
            <h2>Article directory</h2>
            <p>
              {filteredArticles.length}{" "}
              {filteredArticles.length === 1 ? "record" : "records"}
              {query ? " matching your search" : " available"}
            </p>
          </div>

          <form
            action="/articles"
            method="GET"
            className="journal-catalogue__search"
          >
            <label htmlFor="article-search">
              Search published articles
            </label>
            <div className="journal-catalogue__search-row">
              <input
                id="article-search"
                type="search"
                name="q"
                placeholder="Title, author, keyword..."
                defaultValue={query}
              />
              <button type="submit">Search</button>
            </div>
          </form>
        </div>

        {query && (
          <div className="journal-catalogue__query">
            <span>
              Showing results for <strong>&ldquo;{query}&rdquo;</strong>
            </span>
            <Link href="/articles">Clear search ×</Link>
          </div>
        )}

        {filteredArticles.length > 0 ? (
          <div className="journal-article-list">
            {filteredArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <div className="journal-catalogue__empty">
            <span className="journal-catalogue__section-label">
              {query ? "SEARCH RESULTS" : "PUBLICATION ARCHIVE"}
            </span>
            <h3>
              {query
                ? "No matching articles found"
                : "No articles have been published yet"}
            </h3>
            <p>
              {query
                ? "Try a different title, author name or keyword."
                : "Published articles will appear in this directory when they are added to the journal archive."}
            </p>
            {query && <Link href="/articles">View all articles</Link>}
          </div>
        )}
      </section>
    </main>
  );
}
