import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import { journal } from "@/config/journal";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Archives | JPSTA",
  description: `Archive of published issues of the ${journal.name}, listed by year, volume and issue, with the table of contents and PDF link for every article.`,
};

type ArchivesPageProps = {
  searchParams: Promise<{ q?: string }>;
};

const monthYear = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

type ArchiveItem = {
  slug: string;
  type: string;
  title: string;
  authors: string[];
  abstract: string;
  keywords: string[];
  volume: number;
  issue: number;
  year: number;
  published: string;
  doi?: string;
  pdfUrl?: string;
  startPage?: number | null;
  endPage?: number | null;
};

type ArchiveIssue = {
  key: string;
  year: number;
  volume: number;
  issue: number;
  publishedAt: Date | null;
  articles: ArchiveItem[];
};

export default async function ArchivesPage({
  searchParams,
}: ArchivesPageProps) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const normalizedQuery = query.toLowerCase();

  const [issueRecords, articleRecords] = await Promise.all([
    prisma.issue.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ year: "desc" }, { volume: "desc" }, { issue: "desc" }],
    }),
    prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [
        { year: "desc" },
        { volume: "desc" },
        { issue: "desc" },
        { displayOrder: "asc" },
        { publishedAt: "asc" },
        { createdAt: "asc" },
      ],
    }),
  ]);

  // Build one entry per issue: every published Issue record, plus any issue
  // that only exists because a published article refers to it.
  const issues = new Map<string, ArchiveIssue>();
  const keyOf = (year: number, volume: number, issue: number) =>
    `${year}-${volume}-${issue}`;

  for (const record of issueRecords) {
    const key = keyOf(record.year, record.volume, record.issue);
    issues.set(key, {
      key,
      year: record.year,
      volume: record.volume,
      issue: record.issue,
      publishedAt: record.publishedAt,
      articles: [],
    });
  }

  for (const article of articleRecords) {
    // startPage / endPage are optional: they are read here so that page
    // numbers appear automatically once those columns exist on Article.
    const withPages = article as typeof article & {
      startPage?: number | null;
      endPage?: number | null;
    };

    const key = keyOf(article.year, article.volume, article.issue);

    if (!issues.has(key)) {
      issues.set(key, {
        key,
        year: article.year,
        volume: article.volume,
        issue: article.issue,
        publishedAt: article.publishedAt,
        articles: [],
      });
    }

    const item: ArchiveItem = {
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
      startPage: withPages.startPage ?? null,
      endPage: withPages.endPage ?? null,
    };

    const matches =
      !normalizedQuery ||
      [
        item.title,
        item.type,
        item.abstract,
        item.authors.join(" "),
        item.keywords.join(" "),
        String(item.year),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);

    if (matches) issues.get(key)!.articles.push(item);
  }

  const totalArticles = articleRecords.length;
  const totalIssues = issues.size;
  const totalVolumes = new Set([...issues.values()].map((i) => i.volume)).size;

  // When searching, hide issues that have no matching article.
  const visibleIssues = [...issues.values()]
    .filter((issue) => !query || issue.articles.length > 0)
    .sort(
      (a, b) =>
        b.year - a.year || b.volume - a.volume || b.issue - a.issue
    );

  const matchedArticles = visibleIssues.reduce(
    (sum, issue) => sum + issue.articles.length,
    0
  );

  const years = [...new Set(visibleIssues.map((issue) => issue.year))];

  return (
    <main className="container page archive-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>Archives</span>
      </nav>

      <header className="archive-header">
        <p className="archive-overline">
          {journal.name} ({journal.shortName})
        </p>

        <h1>Archives</h1>

        <p className="archive-intro">
          All published issues, listed by year, volume and issue. Every
          article in an issue is listed by title with its authors and a
          link to the full-text PDF.
        </p>

        <dl className="archive-stats">
          <div>
            <dt>Articles</dt>
            <dd>{totalArticles}</dd>
          </div>
          <div>
            <dt>Issues</dt>
            <dd>{totalIssues}</dd>
          </div>
          <div>
            <dt>Volumes</dt>
            <dd>{totalVolumes}</dd>
          </div>
        </dl>
      </header>

      <form
        action="/articles"
        method="GET"
        role="search"
        className="archive-search"
      >
        <label htmlFor="archive-search-input">
          Search the archive
        </label>
        <div className="archive-search__row">
          <input
            id="archive-search-input"
            type="search"
            name="q"
            placeholder="Title, author, keyword or year"
            defaultValue={query}
          />
          <button type="submit">Search</button>
        </div>
      </form>

      {query && (
        <div className="archive-query">
          <span>
            {matchedArticles}{" "}
            {matchedArticles === 1 ? "article" : "articles"} found for{" "}
            <strong>&ldquo;{query}&rdquo;</strong>
          </span>
          <Link href="/articles">Clear search</Link>
        </div>
      )}

      {years.length > 1 && (
        <nav className="archive-years" aria-label="Jump to year">
          <span>Jump to year</span>
          {years.map((year) => (
            <a key={year} href={`#year-${year}`}>
              {year}
            </a>
          ))}
        </nav>
      )}

      {visibleIssues.length === 0 ? (
        <div className="archive-empty">
          <h2>
            {query
              ? "No matching articles found"
              : "No issues have been published yet"}
          </h2>
          <p>
            {query
              ? "Try a different title, author name or keyword."
              : "Published issues and their articles will be listed here."}
          </p>
          {query && <Link href="/articles">View the full archive</Link>}
        </div>
      ) : (
        years.map((year) => (
          <section
            key={year}
            id={`year-${year}`}
            className="archive-year"
            aria-labelledby={`year-title-${year}`}
          >
            <h2 id={`year-title-${year}`} className="archive-year__title">
              {year}
            </h2>

            {visibleIssues
              .filter((issue) => issue.year === year)
              .map((issue) => {
                const month = issue.publishedAt
                  ? monthYear.format(issue.publishedAt)
                  : String(issue.year);

                return (
                  <article
                    key={issue.key}
                    className="archive-issue"
                    aria-labelledby={`issue-${issue.key}`}
                  >
                    <header className="archive-issue__header">
                      <h3 id={`issue-${issue.key}`}>
                        {journal.shortName} | Volume {issue.volume} | Issue{" "}
                        {issue.issue} | {month}
                      </h3>
                      <Link
                        href={`/issues/${issue.volume}/${issue.issue}`}
                      >
                        Issue page &rarr;
                      </Link>
                    </header>

                    {issue.articles.length > 0 ? (
                      <ol className="archive-issue__list">
                        {issue.articles.map((article) => (
                          <li key={article.slug}>
                            <ArticleCard article={article} />
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="archive-issue__empty">
                        The table of contents for this issue has not been
                        added yet.
                      </p>
                    )}
                  </article>
                );
              })}
          </section>
        ))
      )}
    </main>
  );
}