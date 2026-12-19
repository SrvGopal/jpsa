
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

function cleanText(value: unknown, max = 2000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: session.id },
      select: { active: true },
    });

    if (!admin?.active) {
      return NextResponse.json(
        { error: "Your admin account is inactive." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const title = cleanText(body.title, 500);
    const authors = cleanText(body.authors, 2000);
    const year = Number(body.year);
    const month = Number(body.month);
    const pdfUrl = cleanText(body.pdfUrl, 2000);

    if (!title || !authors) {
      return NextResponse.json(
        { error: "Article title and author names are required." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(year) ||
      year < 2027 ||
      year > 2046 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return NextResponse.json(
        { error: "Choose a valid publication year and month." },
        { status: 400 }
      );
    }

    if (
      !pdfUrl.startsWith("published/") ||
      !pdfUrl.toLowerCase().endsWith(".pdf") ||
      pdfUrl.includes("..")
    ) {
      return NextResponse.json(
        { error: "Upload a valid article PDF before publishing." },
        { status: 400 }
      );
    }

    const volume = year - 2026;
    const issue = month;
    const monthName = new Date(Date.UTC(year, month - 1, 1))
      .toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    const publishedAt = new Date(Date.UTC(year, month - 1, 1));

    const baseSlug = makeSlug(title);

    if (!baseSlug) {
      return NextResponse.json(
        { error: "The article title must contain letters or numbers." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let slug = baseSlug;
      let suffix = 2;

      while (await tx.article.findUnique({ where: { slug }, select: { id: true } })) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }

      await tx.issue.upsert({
        where: {
          volume_issue_year: {
            volume,
            issue,
            year,
          },
        },
        create: {
          volume,
          issue,
          year,
          title: monthName,
          publishedAt,
          status: "PUBLISHED",
        },
        update: {
          title: monthName,
          publishedAt,
          status: "PUBLISHED",
        },
      });

      const article = await tx.article.create({
        data: {
          slug,
          title,
          authors,
          abstract: "",
          keywords: "",
          type: "Research Article",
          volume,
          issue,
          year,
          publishedAt,
          pdfUrl,
          status: "PUBLISHED",
        },
        select: {
          id: true,
          slug: true,
          title: true,
          volume: true,
          issue: true,
          year: true,
        },
      });

      return article;
    });
    revalidateTag("public-publications");

    return NextResponse.json(
      { success: true, article: result },
      { status: 201 }
    );
  } catch (error) {
    console.error("Publication creation error:", error);

    return NextResponse.json(
      { error: "Unable to publish this article. Please check the details and try again." },
      { status: 500 }
    );
  }
}
