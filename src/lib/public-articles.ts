import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cachePublications } from "@/lib/public-cache";

export const PUBLIC_ARTICLE_PAGE_SIZE = 24;

const PUBLIC_SEARCH_INDEX_LIMIT = 200;

const getSearchIndex = cachePublications("public-search-index", async () => {
  const rows = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    take: PUBLIC_SEARCH_INDEX_LIMIT + 1,
    orderBy: { slug: "asc" },
    select: {
      slug: true, title: true, type: true, authors: true, abstract: true,
      keywords: true, year: true, volume: true, issue: true, publishedAt: true,
      createdAt: true, displayOrder: true, doi: true, pdfUrl: true,
    },
  });
  if (rows.length > PUBLIC_SEARCH_INDEX_LIMIT) return null;
  const index = rows.map(({
    abstract, keywords, publishedAt, createdAt, pdfUrl, ...article
  }) => {
    const authors = article.authors.split(";").map((name) => name.trim()).filter(Boolean);
    const terms = keywords.split(",").map((term) => term.trim()).filter(Boolean);
    return {
      ...article,
      searchText: [article.title, abstract, ...authors, ...terms].join(" ").toLowerCase(),
      archiveText: [
        article.title, article.type, abstract, authors.join(" "), terms.join(" "), article.year,
      ].join(" ").toLowerCase(),
      publishedAt: publishedAt?.toISOString() ?? null,
      createdAt: createdAt.getTime(),
      pdfUrl: pdfUrl ? `/api/articles/${article.slug}/pdf` : null,
    };
  });
  return Buffer.byteLength(JSON.stringify(index)) <= 750_000 ? index : null;
});

export async function searchPublishedIndex(query: string, archive: boolean) {
  const index = await getSearchIndex();
  if (!index) return null;

  const needle = query.toLowerCase();
  const matches = index.filter((article) =>
    (archive ? article.archiveText : article.searchText).includes(needle)
  );
  const dateOrder = (left: string | null, right: string | null) =>
    left === right ? 0 : left === null ? 1 : right === null || left < right ? -1 : 1;
  const slugOrder = (left: string, right: string) => left === right ? 0 : left < right ? -1 : 1;

  matches.sort((left, right) => {
    const dates = dateOrder(left.publishedAt, right.publishedAt);
    return archive
      ? right.year - left.year || right.volume - left.volume || right.issue - left.issue ||
          left.displayOrder - right.displayOrder || dates || left.createdAt - right.createdAt ||
          slugOrder(left.slug, right.slug)
      : -dates || right.createdAt - left.createdAt || slugOrder(left.slug, right.slug);
  });

  return {
    total: matches.length,
    catalogueTotal: index.length,
    page: (offset: number) => matches.slice(offset, offset + PUBLIC_ARTICLE_PAGE_SIZE).map((article) => ({
      ...article,
      publishedAt: article.publishedAt ? new Date(article.publishedAt) : null,
    })),
  };
}

export function readArticleSearchParams(params: {
  q?: string | string[];
  page?: string | string[];
}) {
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const requestedPage = typeof params.page === "string" && /^\d+$/.test(params.page)
    ? Number(params.page)
    : 1;

  return {
    query,
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  };
}

function normalizedList(column: Prisma.Sql, separator: string) {
  return Prisma.sql`(
    SELECT coalesce(string_agg(part, ' ' ORDER BY ordinal), '')
    FROM (
      SELECT regexp_replace(value, '^[[:space:]]+|[[:space:]]+$', '', 'g') AS part, ordinal
      FROM unnest(string_to_array(${column}, ${separator})) WITH ORDINALITY AS item(value, ordinal)
    ) AS parts
    WHERE part <> ''
  )`;
}

function articleSearchPredicate(query: string, archive: boolean) {
  const authors = normalizedList(Prisma.sql`"authors"`, ";");
  const keywords = normalizedList(Prisma.sql`"keywords"`, ",");
  const searchableText = archive
    ? Prisma.sql`concat_ws(' ', "title", "type", "abstract", ${authors}, ${keywords}, "year"::text)`
    : Prisma.sql`concat_ws(' ', "title", "abstract", nullif(${authors}, ''), nullif(${keywords}, ''))`;

  return Prisma.sql`"status" = 'PUBLISHED'
    AND strpos(lower(${searchableText}), lower(${query})) > 0`;
}

export async function countMatchingPublicArticles(query: string, archive: boolean) {
  const [row] = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT count(*) AS count FROM "Article" WHERE ${articleSearchPredicate(query, archive)}
  `;
  return Number(row.count);
}

type MatchingArticle = {
  slug: string;
  type: string;
  title: string;
  authors: string;
  year: number;
  volume: number;
  issue: number;
  publishedAt: Date | null;
  doi?: string | null;
  pdfUrl?: string | null;
};

export function findMatchingPublicArticles(query: string, archive: boolean, offset: number) {
  const extraFields = archive ? Prisma.sql`, "doi", "pdfUrl"` : Prisma.empty;
  const order = archive
    ? Prisma.sql`"year" DESC, "volume" DESC, "issue" DESC, "displayOrder" ASC, "publishedAt" ASC, "createdAt" ASC`
    : Prisma.sql`"publishedAt" DESC, "createdAt" DESC`;

  return prisma.$queryRaw<MatchingArticle[]>`
    SELECT "slug", "type", "title", "authors", "year", "volume", "issue", "publishedAt"${extraFields}
    FROM "Article"
    WHERE ${articleSearchPredicate(query, archive)}
    ORDER BY ${order}, "slug" ASC
    LIMIT ${PUBLIC_ARTICLE_PAGE_SIZE} OFFSET ${offset}
  `;
}

export function issueKey(year: number, volume: number, issue: number) {
  return `${year}-${volume}-${issue}`;
}

export const getArchiveIssueDates = cachePublications("public-archive-issue-dates", async () => {
  const rows = await prisma.$queryRaw<{
    year: number;
    volume: number;
    issue: number;
    publishedAt: Date | null;
  }[]>`
    WITH first_articles AS (
      SELECT DISTINCT ON ("year", "volume", "issue")
        "year", "volume", "issue", "publishedAt"
      FROM "Article"
      WHERE "status" = 'PUBLISHED'
      ORDER BY "year", "volume", "issue", "displayOrder", "publishedAt", "createdAt", "slug"
    )
    SELECT a."year", a."volume", a."issue",
      CASE WHEN i."id" IS NULL THEN a."publishedAt" ELSE i."publishedAt" END AS "publishedAt"
    FROM first_articles a
    LEFT JOIN "Issue" i
      ON i."year" = a."year" AND i."volume" = a."volume" AND i."issue" = a."issue"
      AND i."status" = 'PUBLISHED'
  `;
  return rows.map((row) => ({ ...row, publishedAt: row.publishedAt?.toISOString() ?? null }));
});

const getPublishedCounts = cachePublications("public-issue-article-counts", async () =>
  prisma.article.groupBy({
    by: ["year", "volume", "issue"],
    where: { status: "PUBLISHED" },
    _count: { _all: true },
  })
);

export async function countPublishedArticlesByIssue(volume?: number) {
  const counts = await getPublishedCounts();
  return volume === undefined ? counts : counts.filter((group) => group.volume === volume);
}
