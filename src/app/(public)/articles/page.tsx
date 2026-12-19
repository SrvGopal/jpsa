
import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import ArticlePagination from "@/components/ArticlePagination";
import { journal } from "@/config/journal";
import { prisma } from "@/lib/prisma";
import { cachePublications } from "@/lib/public-cache";
import {
  countPublishedArticlesByIssue,
  countMatchingPublicArticles,
  getArchiveIssueDates,
  findMatchingPublicArticles,
  issueKey,
  PUBLIC_ARTICLE_PAGE_SIZE,
  readArticleSearchParams,
  searchPublishedIndex,
} from "@/lib/public-articles";

export const metadata: Metadata = {
  title: "Archives | JPSTA",
  description: `Archive of published issues of the ${journal.name}, listed by year, volume and issue, with the table of contents and PDF link for every article.`,
};

type ArchivesPageProps = {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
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
  volume: number;
  issue: number;
  year: number;
  published: string;
  doi?: string;
  pdfUrl?: string;
};

type ArchiveIssue = {
  key: string;
  year: number;
  volume: number;
  issue: number;
  publishedAt: Date | null;
  articles: ArchiveItem[];
};

const getArchivePage = cachePublications("public-archive-page", async (offset: number) => {
  const rows = await prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [
        { year: "desc" },
        { volume: "desc" },
        { issue: "desc" },
        { displayOrder: "asc" },
        { publishedAt: "asc" },
        { createdAt: "asc" },
        { slug: "asc" },
      ],
      skip: offset,
      take: PUBLIC_ARTICLE_PAGE_SIZE,
      select: {
        slug: true, type: true, title: true, authors: true,
        year: true, volume: true, issue: true, publishedAt: true,
        doi: true, pdfUrl: true,
      },
  });
  return rows.map(({ publishedAt, pdfUrl, ...article }) => ({
    ...article,
    publishedAt: publishedAt?.toISOString() ?? null,
    pdfUrl: pdfUrl ? `/api/articles/${article.slug}/pdf` : null,
  }));
});

export default async function ArchivesPage({
  searchParams,
}: ArchivesPageProps) {
  const { query, page: requestedPage } = readArticleSearchParams(await searchParams);
  const [counts, indexed] = await Promise.all([
    countPublishedArticlesByIssue(),
    query ? searchPublishedIndex(query, true) : null,
  ]);
  const totalArticles = counts.reduce((total, group) => total + group._count._all, 0);
  const totalIssues = counts.length;
  const totalVolumes = new Set(counts.map(({ volume }) => volume)).size;
  const matchedArticles = indexed?.total ??
    (query ? await countMatchingPublicArticles(query, true) : totalArticles);
  const lastPage = Math.max(1, Math.ceil(matchedArticles / PUBLIC_ARTICLE_PAGE_SIZE));
  const page = Math.min(requestedPage, lastPage);

  const offset = (page - 1) * PUBLIC_ARTICLE_PAGE_SIZE;
  const [articleRecords, issueDates] = await Promise.all([
    matchedArticles === 0 ? [] : indexed?.page(offset) ??
      (query ? findMatchingPublicArticles(query, true, offset) : getArchivePage(offset)),
    matchedArticles > 0 ? getArchiveIssueDates() : [],
  ]);
  const datesByIssue = new Map(issueDates.map(({ year, volume, issue, publishedAt }) =>
    [issueKey(year, volume, issue), publishedAt]
  ));
  const issues = new Map<string, ArchiveIssue>();

  for (const article of articleRecords) {
    const key = issueKey(article.year, article.volume, article.issue);

    if (!issues.has(key)) {
      const issueDate = datesByIssue.has(key)
        ? datesByIssue.get(key)
        : article.publishedAt;
      issues.set(key, {
        key,
        year: article.year,
        volume: article.volume,
        issue: article.issue,
        publishedAt: issueDate ? new Date(issueDate) : null,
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
      volume: article.volume,
      issue: article.issue,
      year: article.year,
      published: "",
      doi: article.doi ?? undefined,
      pdfUrl: article.pdfUrl ?? undefined,
    };

    issues.get(key)!.articles.push(item);
  }

  // Only count issues that contain at least one published article.
  const visibleIssues = [...issues.values()].sort(
      (a, b) =>
        b.year - a.year || b.volume - a.volume || b.issue - a.issue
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

                    <ol className="archive-issue__list">
                      {issue.articles.map((article) => (
                        <li key={article.slug}>
                          <ArticleCard article={article} />
                        </li>
                      ))}
                    </ol>
                  </article>
                );
              })}
          </section>
        ))
      )}
      <ArticlePagination path="/articles" query={query} page={page} lastPage={lastPage} />
    </main>
  );
}
