
"use client";

import { useState } from "react";
import Link from "next/link";
import { journal } from "@/config/journal";
import type { Article } from "@/data/articles";

export default function ArticleCard({ article }: { article: Article }) {
  const [showPdfRequest, setShowPdfRequest] = useState(false);

  const authors = article.authors.filter(Boolean);

  const publishedDate = article.published
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        year: "numeric",
      }).format(new Date(article.published))
    : null;

  const emailSubject = `PDF Request: ${article.title}`;

  const emailBody = [
    "Dear Editor,",
    "",
    "I would like to request a copy of the following research article:",
    "",
    `Title: ${article.title}`,
    `Authors: ${authors.join(", ")}`,
    `Volume: ${article.volume}`,
    `Issue: ${article.issue}`,
    `Year: ${article.year}`,
    "",
    "Please share the article PDF with me.",
    "",
    "Thank you.",
  ].join("\n");

  const mailtoLink =
    `mailto:${journal.contact.editorial}` +
    `?subject=${encodeURIComponent(emailSubject)}` +
    `&body=${encodeURIComponent(emailBody)}`;

  return (
    <>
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

              <button
                type="button"
                onClick={() => setShowPdfRequest(true)}
              >
                PDF <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      {showPdfRequest && (
        <div
          className="pdf-request-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowPdfRequest(false);
            }
          }}
        >
          <div
            className="pdf-request-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdf-request-title"
          >
            <button
              type="button"
              className="pdf-request-close"
              aria-label="Close"
              onClick={() => setShowPdfRequest(false)}
            >
              ×
            </button>

            <span className="eyebrow">JPSTA PUBLICATIONS</span>

            <h2 id="pdf-request-title">
              Request Article PDF
            </h2>

            <p>
              The full-text PDF of this article is available on request.
              Please contact the editorial office using the button below.
            </p>

            <div className="pdf-request-article">
              <strong>{article.title}</strong>
              <span>
                Volume {article.volume} · Issue {article.issue} · {article.year}
              </span>
            </div>

            <a
              className="button button-dark"
              href={mailtoLink}
            >
              Email the Editor →
            </a>

            <button
              type="button"
              className="pdf-request-cancel"
              onClick={() => setShowPdfRequest(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
