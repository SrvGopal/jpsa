
import type { Metadata } from "next";

import ArticleSearch from "@/components/ArticleSearch";
import { prisma } from "@/lib/prisma";
import { journal } from "@/config/journal";
import {
  countMatchingPublicArticles,
  findMatchingPublicArticles,
  PUBLIC_ARTICLE_PAGE_SIZE,
  readArticleSearchParams,
  searchPublishedIndex,
} from "@/lib/public-articles";

export const metadata: Metadata = {
  title: `Search Publications | ${journal.shortName}`,
  description:
    "Discover published research articles by title, author, abstract and subject keyword."
};

export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const { query, page: requestedPage } = readArticleSearchParams(await searchParams);
  const indexed = query ? await searchPublishedIndex(query, false) : null;
  const [total, publishedTotal] = indexed ? [indexed.total, indexed.catalogueTotal] : query
    ? await Promise.all([
      countMatchingPublicArticles(query, false),
      prisma.article.count({ where: { status: "PUBLISHED" } }),
    ])
    : [0, 0];
  const lastPage = Math.max(1, Math.ceil(total / PUBLIC_ARTICLE_PAGE_SIZE));
  const page = Math.min(requestedPage, lastPage);
  const rows = total > 0
    ? indexed?.page((page - 1) * PUBLIC_ARTICLE_PAGE_SIZE) ??
      await findMatchingPublicArticles(query, false, (page - 1) * PUBLIC_ARTICLE_PAGE_SIZE)
    : [];

  const items = rows.map((article) => ({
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
    published: article.publishedAt?.toISOString() ?? ""
  }));

  return (
    <div className="container page">
      <div className="eyebrow">
        {journal.shortName} · RESEARCH DISCOVERY
      </div>

      <h1>Search Publications</h1>

      <p className="lead">
        Discover published scholarly research in the
        {` ${journal.name}`}. Search by article title,
        author, abstract or research keyword.
      </p>

      <div className="search-page-intro">
        {query && <div>
          <span className="search-stat-number">
            {publishedTotal}
          </span>{" "}

          <span className="search-stat-label">
            Published {publishedTotal === 1 ? "article" : "articles"}
          </span>
        </div>}

        <p>
          Only formally published records are included
          in the public search catalogue.
        </p>
      </div>

      <section className="search-results-section">
        <h2>Publication Discovery</h2>

        <ArticleSearch items={items} query={query} total={total} page={page} lastPage={lastPage} />
      </section>
    </div>
  );
}
