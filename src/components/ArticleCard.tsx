import Link from "next/link";
import { journal } from "@/config/journal";
import type { Article } from "@/data/articles";

type ArchiveArticle = Pick<
  Article, "slug" | "type" | "title" | "authors" | "volume" | "issue" | "year" | "published" | "doi" | "pdfUrl"
> & {
  startPage?: number | null;
  endPage?: number | null;
};

const monthYearFormat = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function pageLabel(start?: number | null, end?: number | null) {
  if (start && end && end !== start) return `pp. ${start}\u2013${end}`;
  if (start) return `p. ${start}`;
  return null;
}

function doiLink(doi: string) {
  return /^https?:\/\//i.test(doi) ? doi : `https://doi.org/${doi}`;
}

export default function ArticleCard({ article }: { article: ArchiveArticle }) {
  const authors = article.authors.filter(Boolean);

  const dateLabel = article.published
    ? monthYearFormat.format(new Date(article.published))
    : String(article.year);

  const pages = pageLabel(article.startPage, article.endPage);

  return (
    <div className="archive-entry">
      <div className="archive-entry__main">
        {article.type && (
          <span className="archive-entry__type">{article.type}</span>
        )}

        <h4 className="archive-entry__title">
          <Link href={`/articles/${article.slug}`} prefetch={false}>{article.title}</Link>
        </h4>

        {authors.length > 0 && (
          <p className="archive-entry__authors">{authors.join(", ")}</p>
        )}

        <p className="archive-entry__meta">
          <span>
            {journal.shortName}, Vol. {article.volume}, No. {article.issue}
          </span>
          <span>{dateLabel}</span>
          {pages && <span>{pages}</span>}
          {article.doi && (
            <a
              href={doiLink(article.doi)}
              target="_blank"
              rel="noopener noreferrer"
            >
              DOI: {article.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}
            </a>
          )}
        </p>
      </div>

      <div className="archive-entry__actions">
        <Link href={`/articles/${article.slug}`} prefetch={false}>Abstract</Link>

        {article.pdfUrl ? (
          <a
            className="archive-entry__pdf"
            href={`/api/articles/${article.slug}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Download full-text PDF: ${article.title}`}
          >
            PDF <span aria-hidden="true">&darr;</span>
          </a>
        ) : (
          <span className="archive-entry__pdf archive-entry__pdf--missing">
            PDF unavailable
          </span>
        )}
      </div>
    </div>
  );
}
