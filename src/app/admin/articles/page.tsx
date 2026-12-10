
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import ArticleManager from "@/components/admin/ArticleManager";

export const dynamic = "force-dynamic";

export default async function AdminArticlesPage() {
  await requireAdmin();

  const records = await prisma.article.findMany({
    orderBy: [
      { year: "asc" },
      { volume: "asc" },
      { issue: "asc" },
      { displayOrder: "asc" },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      title: true,
      authors: true,
      abstract: true,
      keywords: true,
      doi: true,
      pdfUrl: true,
      slug: true,
      volume: true,
      issue: true,
      year: true,
      status: true,
      displayOrder: true,
    },
  });

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard-header">
        <div>
          <span className="admin-eyebrow">JPSTA PUBLICATION DESK</span>
          <h1>Manage articles</h1>
          <p>Control article order, publication details, monthly issues, and status.</p>
        </div>

        <Link className="admin-back-link" href="/admin/publications">
          + Publish an article
        </Link>
      </header>

      <ArticleManager initialArticles={records} />
    </main>
  );
}
