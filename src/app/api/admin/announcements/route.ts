
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { revalidatePath, revalidateTag } from "next/cache";

export const runtime = "nodejs";

async function checkAdmin() {
  const session = await getAdminSession();
  if (!session) return false;

  const admin = await prisma.adminUser.findUnique({
    where: { id: session.id },
    select: { active: true },
  });

  return Boolean(admin?.active);
}

function clean(value: unknown, max = 5000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function parseDate(value: unknown): Date | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function refresh() {
  revalidateTag("announcement-ticker");
  revalidatePath("/");
  revalidatePath("/admin/announcements");
}

export async function GET() {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const announcements = await prisma.journalAnnouncement.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ announcements });
}

export async function POST(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();

    const title = clean(body.title, 300);
    const message = clean(body.message, 5000);
    const href = clean(body.href, 1000);

    if (!title || !message) {
      return NextResponse.json(
        { error: "Announcement title and message are required." },
        { status: 400 }
      );
    }

    const startsAt = parseDate(body.startsAt);
    const endsAt = parseDate(body.endsAt);

    if (startsAt === undefined || endsAt === undefined) {
      return NextResponse.json({ error: "Invalid schedule date." }, { status: 400 });
    }

    if (startsAt && endsAt && endsAt <= startsAt) {
      return NextResponse.json(
        { error: "The end date must be after the start date." },
        { status: 400 }
      );
    }

    if (href && !href.startsWith("/") && !/^https?:\/\//i.test(href)) {
      return NextResponse.json(
        { error: "Links must begin with / or use http:// or https://." },
        { status: 400 }
      );
    }

    const last = await prisma.journalAnnouncement.findFirst({
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    const announcement = await prisma.journalAnnouncement.create({
      data: {
        title,
        message,
        href: href || null,
        active: body.active !== false,
        showInTicker: body.showInTicker !== false,
        showOnHome: body.showOnHome !== false,
        displayOrder: (last?.displayOrder ?? -1) + 1,
        startsAt,
        endsAt,
      },
    });

    refresh();

    return NextResponse.json({ success: true, announcement }, { status: 201 });
  } catch (error) {
    console.error("Announcement creation error:", error);
    return NextResponse.json(
      { error: "Unable to create the announcement." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = clean(body.id, 100);

    if (!id) {
      return NextResponse.json({ error: "Announcement ID is required." }, { status: 400 });
    }

    const existing = await prisma.journalAnnouncement.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
    }

    if (body.action === "reorder") {
      const direction = body.direction;

      if (direction !== "up" && direction !== "down") {
        return NextResponse.json({ error: "Invalid ordering direction." }, { status: 400 });
      }

      await prisma.$transaction(async (tx) => {
        const items = await tx.journalAnnouncement.findMany({
          orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
          select: { id: true },
        });

        const index = items.findIndex((item) => item.id === id);
        const target = direction === "up" ? index - 1 : index + 1;

        if (index < 0 || target < 0 || target >= items.length) return;

        const reordered = [...items];
        [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

        for (let position = 0; position < reordered.length; position++) {
          await tx.journalAnnouncement.update({
            where: { id: reordered[position].id },
            data: { displayOrder: position },
          });
        }
      });

      refresh();
      return NextResponse.json({ success: true });
    }

    const data: {
      title?: string;
      message?: string;
      href?: string | null;
      active?: boolean;
      showInTicker?: boolean;
      showOnHome?: boolean;
      startsAt?: Date | null;
      endsAt?: Date | null;
    } = {};

    if ("title" in body) {
      const title = clean(body.title, 300);
      if (!title) {
        return NextResponse.json({ error: "Title is required." }, { status: 400 });
      }
      data.title = title;
    }

    if ("message" in body) {
      const message = clean(body.message, 5000);
      if (!message) {
        return NextResponse.json({ error: "Message is required." }, { status: 400 });
      }
      data.message = message;
    }

    if ("href" in body) {
      const href = clean(body.href, 1000);

      if (href && !href.startsWith("/") && !/^https?:\/\//i.test(href)) {
        return NextResponse.json(
          { error: "Links must begin with / or use http:// or https://." },
          { status: 400 }
        );
      }

      data.href = href || null;
    }

    for (const field of ["active", "showInTicker", "showOnHome"] as const) {
      if (typeof body[field] === "boolean") {
        data[field] = body[field];
      }
    }

    if ("startsAt" in body) {
      const date = parseDate(body.startsAt);
      if (date === undefined) {
        return NextResponse.json({ error: "Invalid start date." }, { status: 400 });
      }
      data.startsAt = date;
    }

    if ("endsAt" in body) {
      const date = parseDate(body.endsAt);
      if (date === undefined) {
        return NextResponse.json({ error: "Invalid end date." }, { status: 400 });
      }
      data.endsAt = date;
    }

    const startsAt = data.startsAt !== undefined ? data.startsAt : existing.startsAt;
    const endsAt = data.endsAt !== undefined ? data.endsAt : existing.endsAt;

    if (startsAt && endsAt && endsAt <= startsAt) {
      return NextResponse.json(
        { error: "The end date must be after the start date." },
        { status: 400 }
      );
    }

    const announcement = await prisma.journalAnnouncement.update({
      where: { id },
      data,
    });

    refresh();

    return NextResponse.json({ success: true, announcement });
  } catch (error) {
    console.error("Announcement update error:", error);
    return NextResponse.json(
      { error: "Unable to update the announcement." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = clean(body.id, 100);

    if (!id) {
      return NextResponse.json({ error: "Announcement ID is required." }, { status: 400 });
    }

    await prisma.journalAnnouncement.delete({ where: { id } });

    refresh();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Announcement deletion error:", error);
    return NextResponse.json(
      { error: "Unable to delete the announcement." },
      { status: 500 }
    );
  }
}
