import type { Metadata } from "next";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { PUBLIC_CONTENT_REVALIDATE } from "@/lib/public-cache";
import { prisma } from "@/lib/prisma";
import { editorialBoard } from "@/lib/journal-content";

export const revalidate = 21600;

export const metadata: Metadata = {
  title: "Editorial Board | JPSTA",
  description:
      "Meet the editorial leadership and academic contributors of the Journal of Physical Sciences and Technological Advances.",
};

type Editor = {
  name: string;
  section: string;
  country?: string | null;
  designation?: string | null;
  department?: string | null;
  institution?: string | null;
  city?: string | null;
  email?: string | null;
  photoUrl?: string | null;
  biography?: string | null;
  profileUrl?: string | null;
};

function EditorSection({
                         title,
                         members,
                       }: {
  title: string;
  members: Editor[];
}) {
  return (
      <section className="editorial-list-section">
        <h2 className="editorial-list-heading">{title}</h2>

        {members.length > 0 ? (
            <div className="editorial-members">
              {members.map((member, index) => (
                  <article
                      className="editorial-member"
                      key={`${member.name}-${index}`}
                  >
                    {member.photoUrl && (
                        <img
                            className="editorial-member-photo"
                            src={member.photoUrl}
                            alt={`${member.name} profile`}
                            loading="lazy"
                        />
                    )}

                    <h3>{member.name}</h3>

                    {member.designation && (
                        <p>{member.designation}</p>
                    )}

                    {member.department && (
                        <p>{member.department}</p>
                    )}

                    {member.institution && (
                        <p>{member.institution}</p>
                    )}

                    {(member.city || member.country) && (
                        <p>
                          {[member.city, member.country]
                              .filter(Boolean)
                              .join(", ")}
                        </p>
                    )}

                    {member.email && (
                        <p className="editorial-member-email">
                          <strong>Email:</strong>{" "}
                          <a href={`mailto:${member.email}`}>
                            {member.email}
                          </a>
                        </p>
                    )}

                    {member.biography && (
                        <p>{member.biography}</p>
                    )}

                    {member.profileUrl && (
                        <p>
                          <a
                              href={member.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                          >
                            Academic profile / ORCID ↗
                          </a>
                        </p>
                    )}
                  </article>
              ))}
            </div>
        ) : (
            <p className="editorial-coming-soon">
              Information will be announced shortly.
            </p>
        )}
      </section>
  );
}

function getLegacySections(): Editor[] {
  const sections: Array<{
    section: string;
    members: Array<Omit<Editor, "section">>;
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

  const result: Editor[] = sections.flatMap(
      ({ section, members }) =>
          members.map((member) => ({
            ...member,
            section,
          })),
  );

  result.push({
    name: editorialBoard.secretary.name,
    section: "Journal Secretariat",
    designation: editorialBoard.secretary.designation,
    institution: editorialBoard.secretary.office,
  });

  return result;
}

const getStoredBoard = unstable_cache(
    async () => {
      const members = await prisma.editorialBoardMember.findMany({
        where: { active: true },
        orderBy: [
          { section: "asc" },
          { displayOrder: "asc" },
          { name: "asc" },
        ],
        select: {
          name: true, section: true, designation: true,
          department: true, institution: true, city: true, country: true,
          email: true, photoUrl: true, biography: true, profileUrl: true,
        },
      });
      const wasManaged = members.length > 0 || Boolean(
        await prisma.editorialBoardMember.findFirst({ select: { id: true } })
      );
      return { members, wasManaged };
    },
    ["active-public-editorial-board"],
    { revalidate: PUBLIC_CONTENT_REVALIDATE, tags: ["public-editorial-board"] }
);

export default async function EditorialBoardPage() {
  let storedMembers: Editor[] = [];
  let boardHasBeenManaged = false;

  try {
    const board = await getStoredBoard();
    boardHasBeenManaged = board.wasManaged;
    storedMembers = board.members;
  } catch {
    // Keep the public page readable if the database
    // is temporarily unavailable.
  }

  const members: Editor[] = boardHasBeenManaged
      ? storedMembers
      : getLegacySections();

  const grouped = members.reduce<
      Record<string, Editor[]>
  >((result, member) => {
    (result[member.section] ??= []).push(member);
    return result;
  }, {});

  const sectionOrder = [
    "Editor-in-Chief",
    "Executive Editors",
    "Technical Editor",
    "Editors",
    "Editorial Board Members",
    "Journal Secretariat",
  ];

  const orderedSections = Object.keys(grouped).sort(
      (a, b) => {
        const ai = sectionOrder.indexOf(a);
        const bi = sectionOrder.indexOf(b);

        return (
            (ai < 0 ? 999 : ai) -
            (bi < 0 ? 999 : bi) ||
            a.localeCompare(b)
        );
      },
  );

  return (
      <main className="container page editorial-page">
        <div className="editorial-layout">
          <div className="editorial-main">
            <header className="editorial-header">
              <h1>Editorial Board</h1>

              <p>
                The editorial board of the Journal of Physical
                Sciences and Technological Advances provides
                academic leadership and oversees the journal&apos;s
                editorial and scholarly activities.
              </p>
            </header>

            {orderedSections.map((section) => (
                <EditorSection
                    key={section}
                    title={section}
                    members={grouped[section]}
                />
            ))}
          </div>

          <aside className="editorial-sidebar">
            <section className="editorial-sidebar-section">
              <h2>Journal Information</h2>

              <div className="editorial-sidebar-links">
                <Link href="/about/journal-information">
                  Journal Details
                </Link>

                <Link href="/about/aims-and-scope">
                  Aims and Scope
                </Link>

                <Link href="/indexing">
                  Abstracting and Indexing
                </Link>
              </div>
            </section>

            <section className="editorial-sidebar-section">
              <h2>For Authors</h2>

              <div className="editorial-sidebar-links">
                <Link href="/authors/guidelines">
                  Author Guidelines
                </Link>

                <Link href="/authors/manuscript-preparation">
                  Manuscript Preparation
                </Link>

                <Link href="/authors/peer-review">
                  Peer Review Process
                </Link>

                <Link href="/submit">
                  Submit a Manuscript
                </Link>
              </div>
            </section>

            <section className="editorial-sidebar-section">
              <h2>Editorial Contact</h2>

              <p>
                For editorial correspondence and journal-related
                enquiries, please contact the editorial office.
              </p>

              <a
                  className="editorial-sidebar-email"
                  href="mailto:editor@jpsa-journal.org.in"
              >
                editor@jpsa-journal.org.in
              </a>
            </section>
          </aside>
        </div>
      </main>
  );
}
