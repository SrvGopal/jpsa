import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import EditorialBoardManager from "@/components/admin/EditorialBoardManager";

export const dynamic = "force-dynamic";

export default async function AdminEditorialBoardPage() {
    await requireAdmin();

    const members = await prisma.editorialBoardMember.findMany({
        orderBy: [
            { section: "asc" },
            { displayOrder: "asc" },
            { name: "asc" },
        ],
    });

    return (
        <main className="admin-dashboard">
            <header className="admin-dashboard-header">
                <div>
          <span className="admin-eyebrow">
            JPSTA JOURNAL MANAGEMENT
          </span>
                    <h1>Editorial Board</h1>
                    <p>
                        Add, edit, reorder, hide or restore people shown
                        on the public journal website.
                    </p>
                </div>

                <Link
                    className="admin-back-link"
                    href="/admin/dashboard"
                >
                    ← Dashboard
                </Link>
            </header>

            <EditorialBoardManager initialMembers={members} />
        </main>
    );
}