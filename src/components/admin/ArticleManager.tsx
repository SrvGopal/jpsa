
"use client";

import { useState } from "react";

type Article = {
  id: string;
  title: string;
  authors: string;
  abstract: string;
  keywords: string;
  doi: string | null;
  pdfUrl: string | null;
  slug: string;
  volume: number;
  issue: number;
  year: number;
  status: string;
  displayOrder: number;
};

export default function ArticleManager({ initialArticles }: { initialArticles: Article[] }) {
  const [articles, setArticles] = useState(initialArticles);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  async function action(id: string, payload: Record<string, unknown>) {
    setBusy(id);
    setMessage("");

    try {
      const response = await fetch("/api/admin/articles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Action failed.");
      }

      setMessage("Changes saved.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy("");
    }
  }

  async function replacePdf(article: Article, file?: File) {
    if (!file) return;

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setMessage("Please select a PDF file.");
      return;
    }

    if (file.size <= 0 || file.size > 20 * 1024 * 1024) {
      setMessage("The PDF must be smaller than 20 MB.");
      return;
    }

    setBusy(article.id);
    setMessage("Uploading replacement PDF...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const upload = await fetch("/api/admin/publications/upload", {
        method: "POST",
        body: formData,
      });

      const uploadResult = await upload.json();

      if (!upload.ok) throw new Error(uploadResult.error || "PDF upload failed.");

      await action(article.id, {
        action: "edit",
        title: article.title,
        authors: article.authors,
        abstract: article.abstract,
        keywords: article.keywords,
        doi: article.doi || "",
        pdfUrl: uploadResult.path,
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "PDF replacement failed.");
    } finally {
      setBusy("");
    }
  }

  function editArticle(article: Article) {
    const title = window.prompt("Article title:", article.title);
    if (title === null) return;

    const authors = window.prompt("Authors (separate names with semicolons):", article.authors);
    if (authors === null) return;

    const abstract = window.prompt("Abstract:", article.abstract);
    if (abstract === null) return;

    const keywords = window.prompt("Keywords (comma separated):", article.keywords);
    if (keywords === null) return;

    const doi = window.prompt("DOI (leave blank if none):", article.doi || "");
    if (doi === null) return;

    action(article.id, {
      action: "edit",
      title,
      authors,
      abstract,
      keywords,
      doi,
    });
  }

  async function moveArticle(article: Article) {
    const yearInput = window.prompt("Move to publication year:", String(article.year));
    if (yearInput === null) return;

    const monthInput = window.prompt("Move to issue/month (1-12):", String(article.issue));
    if (monthInput === null) return;

    await action(article.id, {
      action: "move",
      year: Number(yearInput),
      month: Number(monthInput),
    });
  }

  const sorted = [...articles].sort((a, b) =>
    a.year - b.year ||
    a.volume - b.volume ||
    a.issue - b.issue ||
    a.displayOrder - b.displayOrder
  );

  const groups = new Map<string, Article[]>();

  for (const article of sorted) {
    const key = `Volume ${article.volume} · Issue ${article.issue} · ${article.year}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(article);
  }

  return (
    <div className="admin-panel">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2>Manage published articles</h2>
          <p>Change article order, edit details, move issues, or update publication status.</p>
        </div>
        <strong>{articles.length} articles</strong>
      </div>

      {message && (
        <p role="status" style={{ padding: 10, background: "#f1f5f9", borderRadius: 6 }}>
          {message}
        </p>
      )}

      {Array.from(groups.entries()).map(([group, items]) => (
        <section key={group} style={{ marginTop: 28 }}>
          <h3>{group}</h3>

          {items.map((article, index) => (
            <article
              key={article.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: 16,
                marginTop: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 300px" }}>
                  <strong>{index + 1}. {article.title}</strong>
                  <p>{article.authors}</p>
                  <small>
                    {article.status} · {article.slug}
                  </small>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button type="button" disabled={index === 0 || busy === article.id}
                    onClick={() => action(article.id, { action: "reorder", direction: "up" })}>
                    ↑ Up
                  </button>
                  <button type="button" disabled={index === items.length - 1 || busy === article.id}
                    onClick={() => action(article.id, { action: "reorder", direction: "down" })}>
                    ↓ Down
                  </button>
                  <button type="button" disabled={busy === article.id}
                    onClick={() => editArticle(article)}>
                    Edit
                  </button>
                  <button type="button" disabled={busy === article.id}
                    onClick={() => moveArticle(article)}>
                    Move issue
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14, alignItems: "center" }}>
                <button
                  type="button"
                  disabled={busy === article.id}
                  onClick={() => action(article.id, {
                    action: "status",
                    status: article.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                  })}
                >
                  {article.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                </button>

                <label style={{ cursor: "pointer" }}>
                  <span>Replace PDF</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={busy === article.id}
                    style={{ display: "block", maxWidth: 220 }}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      void replacePdf(article, file);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={busy === article.id}
                  onClick={() => {
                    if (window.confirm(
                      `Permanently delete "${article.title}"?\n\nThe article will be removed, but its linked submission record will be retained.`
                    )) {
                      action(article.id, { action: "delete" });
                    }
                  }}
                  style={{ color: "#b91c1c" }}
                >
                  Delete article
                </button>
              </div>
            </article>
          ))}
        </section>
      ))}

      {articles.length === 0 && <p>No articles have been published yet.</p>}
    </div>
  );
}
