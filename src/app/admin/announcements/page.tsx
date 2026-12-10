
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import AnnouncementManager from "@/components/admin/AnnouncementManager";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  await requireAdmin();

  const records = await prisma.journalAnnouncement.findMany({
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "desc" },
    ],
  });

  const announcements = records.map((item) => ({
    ...item,
    startsAt: item.startsAt?.toISOString() ?? null,
    endsAt: item.endsAt?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard-header">
        <div>
          <span className="admin-eyebrow">JPSTA JOURNAL ADMINISTRATION</span>
          <h1>Announcement ticker</h1>
          <p>Create and manage the notices displayed across the journal website.</p>
        </div>

        <Link className="admin-back-link" href="/admin/dashboard">
          ← Dashboard
        </Link>
      </header>

      <div className="admin-panel publication-help">
        <strong>How announcements work</strong>
        <p>
          Enabled announcements with ticker display switched on will appear
          in the website's top announcement bar. You can schedule notices
          in advance and control their order.
        </p>
      </div>

      <AnnouncementManager initialAnnouncements={announcements} />
    </main>
  );
}
