
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

function clean(value: unknown, max = 5000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function isAdmin() {
  const session = await getAdminSession();
  if (!session) return false;

  const admin = await prisma.adminUser.findUnique({
    where: { id: session.id },
    select: { active: true },
  });

  return Boolean(admin?.active);
}

function refreshPages(volume?: number, issue?: number) {
  revalidateTag("public-publications");
  revalidatePath("/admin/articles");
  revalidatePath("/admin/publications");
  revalidatePath("/issues");

  if (volume && issue) {
    revalidatePath(`/issues/${volume}/${issue}`);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "Authentication required or admin account inactive." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = clean(body.id, 100);
    const action = clean(body.action, 30);

    if (!id) {
      return NextResponse.json(
        { error: "Article ID is required." },
        { status: 400 }
      );
    }

    const article = await prisma.article.findUnique({
      where: { id },
    });

    if (!article) {
      return NextResponse.json(
        { error: "Article not found." },
        { status: 404 }
      );
    }

    // REORDER
    if (action === "reorder") {
      const direction = body.direction;

      if (direction !== "up" && direction !== "down") {
        return NextResponse.json(
          { error: "Invalid ordering direction." },
          { status: 400 }
        );
      }

      const changed = await prisma.$transaction(async (tx) => {
        const siblings = await tx.article.findMany({
          where: {
            volume: article.volume,
            issue: article.issue,
            year: article.year,
          },
          orderBy: [
            { displayOrder: "asc" },
            { createdAt: "asc" },
          ],
          select: { id: true },
        });

        const index = siblings.findIndex((item) => item.id === id);
        const targetIndex = direction === "up" ? index - 1 : index + 1;

        if (
          index < 0 ||
          targetIndex < 0 ||
          targetIndex >= siblings.length
        ) {
          return false;
        }

        const reordered = [...siblings];

        [reordered[index], reordered[targetIndex]] = [
          reordered[targetIndex],
          reordered[index],
        ];

        // Normalize all positions to avoid duplicate ordering values.
        for (let position = 0; position < reordered.length; position++) {
          await tx.article.update({
            where: { id: reordered[position].id },
            data: { displayOrder: position },
          });
        }

        return true;
      });

      refreshPages(article.volume, article.issue);

      return NextResponse.json({ success: true, changed });
    }

    // MOVE ARTICLE TO ANOTHER MONTHLY ISSUE
    if (action === "move") {
      const year = Number(body.year);
      const month = Number(body.month);

      if (
        !Number.isInteger(year) ||
        year < 2027 ||
        year > 2046 ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12
      ) {
        return NextResponse.json(
          { error: "Choose a valid year and month." },
          { status: 400 }
        );
      }

      const volume = year - 2026;
      const monthName = new Date(Date.UTC(year, month - 1, 1))
        .toLocaleString("en-US", {
          month: "long",
          timeZone: "UTC",
        });

      const publishedAt = new Date(Date.UTC(year, month - 1, 1));

      await prisma.$transaction(async (tx) => {
        await tx.issue.upsert({
          where: {
            volume_issue_year: {
              volume,
              issue: month,
              year,
            },
          },
          create: {
            volume,
            issue: month,
            year,
            title: monthName,
            publishedAt,
            status: "PUBLISHED",
          },
          update: {
            title: monthName,
          },
        });

        const lastArticle = await tx.article.findFirst({
          where: {
            volume,
            issue: month,
            year,
            NOT: { id },
          },
          orderBy: { displayOrder: "desc" },
          select: { displayOrder: true },
        });

        await tx.article.update({
          where: { id },
          data: {
            volume,
            issue: month,
            year,
            displayOrder: (lastArticle?.displayOrder ?? -1) + 1,
          },
        });
      });

      refreshPages(article.volume, article.issue);
      refreshPages(volume, month);

      return NextResponse.json({ success: true });
    }

    // EDIT ARTICLE DETAILS AND OPTIONALLY REPLACE PDF
    if (action === "edit") {
      const title = clean(body.title, 500);
      const authors = clean(body.authors, 2000);
      const abstract = clean(body.abstract, 10000);
      const keywords = clean(body.keywords, 2000);
      const doi = clean(body.doi, 500);

      const pdfUrl =
        body.pdfUrl === undefined
          ? undefined
          : clean(body.pdfUrl, 2000);

      if (!title || !authors) {
        return NextResponse.json(
          { error: "Title and authors are required." },
          { status: 400 }
        );
      }

      if (
        pdfUrl !== undefined &&
        (!pdfUrl.startsWith("published/") ||
          !pdfUrl.toLowerCase().endsWith(".pdf") ||
          pdfUrl.includes(".."))
      ) {
        return NextResponse.json(
          { error: "Invalid PDF storage path." },
          { status: 400 }
        );
      }

      const updated = await prisma.article.update({
        where: { id },
        data: {
          title,
          authors,
          abstract,
          keywords,
          doi: doi || null,
          ...(pdfUrl !== undefined ? { pdfUrl } : {}),
        },
        select: {
          id: true,
          title: true,
          slug: true,
        },
      });

      refreshPages(article.volume, article.issue);
      revalidatePath(`/articles/${article.slug}`);
      revalidatePath(`/articles/${updated.slug}`);

      return NextResponse.json({
        success: true,
        article: updated,
      });
    }

    // PUBLISH / UNPUBLISH
    if (action === "status") {
      const status = body.status;

      if (status !== "PUBLISHED" && status !== "DRAFT") {
        return NextResponse.json(
          { error: "Invalid publication status." },
          { status: 400 }
        );
      }

      const updated = await prisma.article.update({
        where: { id },
        data: {
          status,
          ...(status === "PUBLISHED" && !article.publishedAt
            ? { publishedAt: new Date() }
            : {}),
        },
      });

      refreshPages(article.volume, article.issue);
      revalidatePath(`/articles/${article.slug}`);

      return NextResponse.json({
        success: true,
        article: updated,
      });
    }

    // PERMANENTLY DELETE ARTICLE
    if (action === "delete") {
      // The Article -> Submission relation uses onDelete: SetNull.
      // Deleting this article therefore preserves its submission.
      await prisma.article.delete({
        where: { id },
      });

      refreshPages(article.volume, article.issue);
      revalidatePath(`/articles/${article.slug}`);

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Unknown article action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Article management API error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "That DOI is already assigned to another article." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to complete the article operation." },
      { status: 500 }
    );
  }
}
