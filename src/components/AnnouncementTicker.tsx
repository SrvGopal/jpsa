
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AnnouncementTicker() {
  const now = new Date();

  const announcements = await prisma.journalAnnouncement.findMany({
    where: {
      active: true,
      showInTicker: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      message: true,
      href: true,
    },
  });

  if (announcements.length === 0) return null;

  return (
    <div className="home-announcement">
      <div className="home-announcement-label">
        ANNOUNCEMENT
      </div>

      <div className="home-announcement-window">
        <div className="home-announcement-track">
          {[...announcements, ...announcements].map((announcement, index) => {
            const content = (
              <>
                <strong>{announcement.title}:</strong>{" "}
                {announcement.message}
              </>
            );

            return announcement.href ? (
              <Link
                key={`${announcement.id}-${index}`}
                href={announcement.href}
                className="home-announcement-item"
                aria-label={`${announcement.title}: ${announcement.message}`}
              >
                {content}
              </Link>
            ) : (
              <span
                key={`${announcement.id}-${index}`}
                className="home-announcement-item"
              >
                {content}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
