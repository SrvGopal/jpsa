import { editorialBoard } from "@/lib/journal-content";

type LegacyEditor = {
    name: string;
    country?: string;
    designation?: string;
    department?: string;
    institution?: string;
    city?: string;
    email?: string;
    photoUrl?: string;
};

export function getLegacyEditorialBoardMembers() {
    const sections: Array<{
        section: string;
        members: LegacyEditor[];
    }> = [
        {
            section: "Editor-in-Chief",
            members: editorialBoard.chiefEditor,
        },
        {
            section: "Executive Editors",
            members: editorialBoard.executiveEditors,
        },
        {
            section: "Technical Editor",
            members: editorialBoard.technicalEditor,
        },
        {
            section: "Editors",
            members: editorialBoard.editors,
        },
    ];

    const rows = sections.flatMap(({ section, members }) =>
        members.map((member, index) => ({
            name: member.name,
            section,
            designation: member.designation ?? null,
            department: member.department ?? null,
            institution: member.institution ?? null,
            city: member.city ?? null,
            country: member.country ?? null,
            email: member.email ?? null,
            photoUrl: member.photoUrl ?? null,
            biography: null,
            profileUrl: null,
            active: true,
            displayOrder: index,
        })),
    );

    rows.push({
        name: editorialBoard.secretary.name,
        section: "Journal Secretariat",
        designation: editorialBoard.secretary.designation,
        department: null,
        institution: editorialBoard.secretary.office,
        city: null,
        country: null,
        email: null,
        photoUrl: null,
        biography: null,
        profileUrl: null,
        active: true,
        displayOrder: 0,
    });

    return rows;
}