
"use client";

import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

const months = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");
}

export default function PublicationForm() {
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [year, setYear] = useState("2027");
  const [month, setMonth] = useState("1");
  const [pdfUrl, setPdfUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const volume = Number(year) - 2026;
  const issue = Number(month);
  const monthName = months[issue - 1] || "";

  const previewSlug = useMemo(() => makeSlug(title), [title]);

  async function uploadPdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const input = event.currentTarget;
    setUploadMessage("");
    setPdfUrl("");
    setFileName("");

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setUploadMessage("Please select a PDF file.");
      input.value = "";
      return;
    }

    if (file.size <= 0 || file.size > 20 * 1024 * 1024) {
      setUploadMessage("The PDF must be smaller than 20 MB.");
      input.value = "";
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/publications/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        setUploadMessage(result.error || "PDF upload failed.");
        return;
      }

      setPdfUrl(result.path);
      setFileName(result.fileName);
      setUploadMessage("PDF uploaded successfully.");
    } catch {
      setUploadMessage("Unable to upload the PDF. Please try again.");
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!pdfUrl) {
      setMessage("Please upload the article PDF first.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/admin/publications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          authors,
          year: Number(year),
          month: Number(month),
          pdfUrl,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Article could not be published.");
        return;
      }

      setMessage("Article published successfully. Opening article page…");
      window.location.href = `/articles/${result.article.slug}`;
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="publication-form" onSubmit={publish}>
      <section className="admin-panel publication-form-section">
        <div className="admin-panel-heading">
          <div>
            <h2>Article information</h2>
            <p>Upload the article PDF and enter its title and authors.</p>
          </div>
        </div>

        <label>
          Article title
          <input
            required
            maxLength={500}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter the full article title"
          />
        </label>

        <label>
          Authors
          <span> (separate author names with semicolons)</span>
          <input
            required
            maxLength={2000}
            value={authors}
            onChange={(event) => setAuthors(event.target.value)}
            placeholder="Author One; Author Two; Author Three"
          />
        </label>

        <label>
          Article PDF
          <input
            type="file"
            accept="application/pdf,.pdf"
            required={!pdfUrl}
            onChange={uploadPdf}
            disabled={uploading || busy}
          />
          <small>PDF only. Maximum file size: 20 MB.</small>
        </label>

        {uploading && (
          <p role="status" className="publication-message">
            Uploading PDF…
          </p>
        )}

        {uploadMessage && (
          <p role="status" className="publication-message">
            {uploadMessage}
          </p>
        )}

        {fileName && (
          <p className="publication-message">
            Selected file: <strong>{fileName}</strong>
          </p>
        )}
      </section>

      <section className="admin-panel publication-form-section">
        <h2>Publication details</h2>
        <p>Select the year and month in which this article should appear.</p>

        <div className="publication-field-grid">
          <label>
            Publication year
            <select
              value={year}
              onChange={(event) => setYear(event.target.value)}
            >
              {Array.from({ length: 20 }, (_, index) => 2027 + index).map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>

          <label>
            Publication month
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            >
              {months.map((name, index) => (
                <option key={name} value={index + 1}>{name}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="publication-preview">
          <span className="admin-eyebrow">AUTOMATIC ASSIGNMENT</span>
          <h3>Volume {volume} · Issue {issue}</h3>
          <p>{monthName} {year}</p>
          <small>
            The system will create this volume's monthly issue if it does not
            already exist.
          </small>
        </div>
      </section>

      <section className="admin-panel publication-preview">
        <span className="admin-eyebrow">ARTICLE PREVIEW</span>
        <h2>{title || "Article title will appear here"}</h2>
        <p>{authors || "Author names will appear here"}</p>
        <div className="article-meta">
          Volume {volume} · Issue {issue} · {year}
        </div>
        <small>Article URL: /articles/{previewSlug || "article-title"}</small>
      </section>

      {message && (
        <p role="status" className="publication-message">{message}</p>
      )}

      <div className="publication-submit-row">
        <button type="submit" disabled={busy || uploading || !pdfUrl}>
          {busy ? "Publishing…" : "Publish article"}
        </button>
        <span>
          The article will become publicly visible immediately after publishing.
        </span>
      </div>
    </form>
  );
}
