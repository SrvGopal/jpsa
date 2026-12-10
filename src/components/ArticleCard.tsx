
import Link from "next/link";
import type { Article } from "@/data/articles";

export default function ArticleCard({ article }: { article: Article }) {
  const authors = article.authors.filter(Boolean);
  const publishedDate = article.published
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        year: "numeric",
      }).format(new Date(article.published))
    : null;

  return (
    <article className="journal-article-card">
      <div className="journal-article-card__index" aria-hidden="true">
        <span>JPSTA</span>
        <span>{String(article.year).slice(-2)}</span>
      </div>

      <div className="journal-article-card__body">
        <div className="journal-article-card__eyebrow">
          <span>{article.type || "Research Article"}</span>
          <span className="journal-article-card__dot" />
          <span>Vol. {article.volume}, Issue {article.issue}</span>
        </div>

        <h3 className="journal-article-card__title">
          <Link href={`/articles/${article.slug}`}>
            {article.title}
          </Link>
        </h3>

        {authors.length > 0 && (
          <p className="journal-article-card__authors">
            {authors.join(" · ")}
          </p>
        )}

        {article.abstract?.trim() && (
          <p className="journal-article-card__abstract">
            {article.abstract.trim().length > 260
              ? `${article.abstract.trim().slice(0, 260).trim()}…`
              : article.abstract.trim()}
          </p>
        )}

        <div className="journal-article-card__bottom">
          <div className="journal-article-card__details">
            <span>{article.year}</span>
            {publishedDate && (
              <>
                <span className="journal-article-card__separator">/</span>
                <span>{publishedDate}</span>
              </>
            )}
            {article.doi && (
              <>
                <span className="journal-article-card__separator">/</span>
                <span>DOI assigned</span>
              </>
            )}
          </div>

          <div className="journal-article-card__actions">
            <Link href={`/articles/${article.slug}`}>
              Article details <span aria-hidden="true">↗</span>
            </Link>
            <a
              href={`/api/articles/${article.slug}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
            >
              PDF <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
