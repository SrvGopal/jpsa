import { unstable_cache } from "next/cache";
import { PUBLIC_CONTENT_REVALIDATE } from "@/lib/public-cache";
import { prisma } from "@/lib/prisma";

const getTickerSchedule = unstable_cache(async () => {
  const rows = await prisma.journalAnnouncement.findMany({
    where: {
      active: true,
      showInTicker: true,
      OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
    },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true, title: true, message: true, href: true, startsAt: true, endsAt: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    startsAt: row.startsAt?.getTime() ?? null,
    endsAt: row.endsAt?.getTime() ?? null,
  }));
}, ["public-ticker-schedule"], {
  revalidate: PUBLIC_CONTENT_REVALIDATE,
  tags: ["announcement-ticker"],
});

export async function GET() {
  const responseOptions = { headers: { "Cache-Control": "no-store" } };
  try {
    const schedule = await getTickerSchedule();
    const now = Date.now();
    let nextChange = Infinity;
    const visible = schedule.filter(({ startsAt, endsAt }) => {
      if (endsAt !== null && endsAt < now) return false;
      if (startsAt !== null && startsAt > now) {
        nextChange = Math.min(nextChange, startsAt);
        return false;
      }
      if (endsAt !== null) nextChange = Math.min(nextChange, endsAt + 1);
      return true;
    });
    return Response.json({
      announcements: visible.slice(0, 10).map(({ id, title, message, href }) => ({
        id, title, message, href,
      })),
      refreshAfterMs: Number.isFinite(nextChange) ? nextChange - now : null,
    }, responseOptions);
  } catch {
    return Response.json({ announcements: [], refreshAfterMs: null }, { ...responseOptions, status: 503 });
  }
}
