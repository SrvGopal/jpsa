import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import { getLegacyEditorialBoardMembers } from "@/lib/editorial-board";

export const dynamic = "force-dynamic";

const textOrNull = (value: unknown) =>
    typeof value === "string" && value.trim()
        ? value.trim()
        : null;

async function importLegacyBoardIfEmpty() {
    const count = await prisma.editorialBoardMember.count();

    if (count > 0) {
        return false;
    }

    const members = getLegacyEditorialBoardMembers();

    await prisma.editorialBoardMember.createMany({
        data: members,
    });
    revalidateTag("public-editorial-board");

    return true;
}

// GET: List all editorial board members
export async function GET() {
    await requireAdmin();

    const members = await prisma.editorialBoardMember.findMany({
        orderBy: [
            { section: "asc" },
            { displayOrder: "asc" },
            { name: "asc" },
        ],
    });

    return NextResponse.json({ members });
}

// POST: Add a member or import the existing board
export async function POST(request: Request) {
    await requireAdmin();

    try {
        const body = await request.json();

        // Import existing hardcoded board members
        if (body?.action === "import") {
            const imported = await importLegacyBoardIfEmpty();

            const members = await prisma.editorialBoardMember.findMany({
                orderBy: [
                    { section: "asc" },
                    { displayOrder: "asc" },
                    { name: "asc" },
                ],
            });

            return NextResponse.json({
                success: true,
                imported,
                members,
            });
        }

        const name = textOrNull(body?.name);
        const section = textOrNull(body?.section) ?? "Editors";

        if (!name) {
            return NextResponse.json(
                { error: "Please enter the member's name." },
                { status: 400 },
            );
        }

        // Import old board first, so existing members are not lost
        await importLegacyBoardIfEmpty();

        const lastInSection =
            await prisma.editorialBoardMember.findFirst({
                where: {
                    section,
                    active: true,
                },
                orderBy: {
                    displayOrder: "desc",
                },
                select: {
                    displayOrder: true,
                },
            });

        const member = await prisma.editorialBoardMember.create({
            data: {
                name,
                section,
                designation: textOrNull(body.designation),
                department: textOrNull(body.department),
                institution: textOrNull(body.institution),
                city: textOrNull(body.city),
                country: textOrNull(body.country),
                email: textOrNull(body.email),
                photoUrl: textOrNull(body.photoUrl),
                biography: textOrNull(body.biography),
                profileUrl: textOrNull(body.profileUrl),
                active: body.active !== false,
                displayOrder:
                    (lastInSection?.displayOrder ?? -1) + 1,
            },
        });
        revalidateTag("public-editorial-board");

        return NextResponse.json(
            { success: true, member },
            { status: 201 },
        );
    } catch {
        return NextResponse.json(
            { error: "Unable to save the editorial board member." },
            { status: 500 },
        );
    }
}

// PATCH: Edit, hide, restore, or reorder a member
export async function PATCH(request: Request) {
    await requireAdmin();

    try {
        const body = await request.json();
        const id = textOrNull(body?.id);

        if (!id) {
            return NextResponse.json(
                { error: "Member ID is required." },
                { status: 400 },
            );
        }

        const data: Prisma.EditorialBoardMemberUpdateInput = {};

        const fields = [
            "name",
            "section",
            "designation",
            "department",
            "institution",
            "city",
            "country",
            "email",
            "photoUrl",
            "biography",
            "profileUrl",
        ] as const;

        for (const field of fields) {
            if (field in body) {
                const value = textOrNull(body[field]);

                if (field === "name" || field === "section") {
                    if (!value) {
                        return NextResponse.json(
                            { error: `${field} is required.` },
                            { status: 400 },
                        );
                    }
                }

                Object.assign(data, { [field]: value });
            }
        }

        if (typeof body.active === "boolean") {
            data.active = body.active;
        }

        if (Number.isInteger(body.displayOrder)) {
            data.displayOrder = body.displayOrder;
        }

        const member = await prisma.editorialBoardMember.update({
            where: { id },
            data,
        });
        revalidateTag("public-editorial-board");

        return NextResponse.json({
            success: true,
            member,
        });
    } catch {
        return NextResponse.json(
            { error: "Unable to update this member." },
            { status: 500 },
        );
    }
}

// DELETE: Archive a member instead of permanently deleting
export async function DELETE(request: Request) {
    await requireAdmin();

    try {
        const body = await request.json();
        const id = textOrNull(body?.id);

        if (!id) {
            return NextResponse.json(
                { error: "Member ID is required." },
                { status: 400 },
            );
        }

        const member = await prisma.editorialBoardMember.update({
            where: { id },
            data: { active: false },
        });
        revalidateTag("public-editorial-board");

        return NextResponse.json({
            success: true,
            member,
        });
    } catch {
        return NextResponse.json(
            { error: "Unable to remove this member." },
            { status: 500 },
        );
    }
}
