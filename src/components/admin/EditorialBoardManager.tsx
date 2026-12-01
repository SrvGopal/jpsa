"use client";

import { useState } from "react";

type Member = {
    id: string;
    name: string;
    section: string;
    designation: string | null;
    department: string | null;
    institution: string | null;
    city: string | null;
    country: string | null;
    email: string | null;
    photoUrl: string | null;
    biography: string | null;
    profileUrl: string | null;
    active: boolean;
    displayOrder: number;
};

type MemberForm = {
    name: string;
    section: string;
    designation: string;
    department: string;
    institution: string;
    city: string;
    country: string;
    email: string;
    photoUrl: string;
    biography: string;
    profileUrl: string;
};

const emptyForm: MemberForm = {
    name: "",
    section: "Editors",
    designation: "",
    department: "",
    institution: "",
    city: "",
    country: "",
    email: "",
    photoUrl: "",
    biography: "",
    profileUrl: "",
};

const sectionOptions = [
    "Editor-in-Chief",
    "Executive Editors",
    "Technical Editor",
    "Editors",
    "Editorial Board Members",
    "Journal Secretariat",
];

export default function EditorialBoardManager({
                                                  initialMembers,
                                              }: {
    initialMembers: Member[];
}) {
    const [members, setMembers] = useState(initialMembers);
    const [form, setForm] = useState<MemberForm>(emptyForm);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    function updateForm(field: keyof MemberForm, value: string) {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
    }

    async function api(
        method: string,
        body: Record<string, unknown>,
    ) {
        const response = await fetch(
            "/api/admin/editorial-board",
            {
                method,
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            },
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Something went wrong.",
            );
        }

        return result;
    }

    async function refreshMembers() {
        const response = await fetch(
            "/api/admin/editorial-board",
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error("Unable to refresh board members.");
        }

        setMembers(result.members);
    }

    function startEditing(member: Member) {
        setEditingId(member.id);

        setForm({
            name: member.name,
            section: member.section,
            designation: member.designation ?? "",
            department: member.department ?? "",
            institution: member.institution ?? "",
            city: member.city ?? "",
            country: member.country ?? "",
            email: member.email ?? "",
            photoUrl: member.photoUrl ?? "",
            biography: member.biography ?? "",
            profileUrl: member.profileUrl ?? "",
        });

        setMessage("");
        setError("");
    }

    function cancelEditing() {
        setEditingId(null);
        setForm(emptyForm);
    }

    async function submitForm(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        setBusy(true);
        setError("");
        setMessage("");

        try {
            if (editingId) {
                await api("PATCH", {
                    id: editingId,
                    ...form,
                });

                setMessage("Member details updated.");
            } else {
                await api("POST", form);

                setMessage("New member added.");
            }

            await refreshMembers();

            setForm(emptyForm);
            setEditingId(null);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save member.",
            );
        } finally {
            setBusy(false);
        }
    }

    async function importExistingBoard() {
        setBusy(true);
        setError("");
        setMessage("");

        try {
            const result = await api("POST", {
                action: "import",
            });

            setMembers(result.members);

            setMessage(
                result.imported
                    ? "Existing Editorial Board imported successfully."
                    : "The existing board has already been imported.",
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to import the board.",
            );
        } finally {
            setBusy(false);
        }
    }


    async function moveMember(member: Member, direction: -1 | 1) {
        const sameSection = members
            .filter(
                (item) =>
                    item.active &&
                    item.section === member.section,
            )
            .sort((a, b) => a.displayOrder - b.displayOrder);

        const index = sameSection.findIndex(
            (item) => item.id === member.id,
        );

        const other = sameSection[index + direction];

        if (!other) return;

        setBusy(true);
        setError("");
        setMessage("");

        try {
            await api("PATCH", {
                id: member.id,
                displayOrder: other.displayOrder,
            });

            await api("PATCH", {
                id: other.id,
                displayOrder: member.displayOrder,
            });

            await refreshMembers();
            setMessage("Editorial Board order updated.");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to reorder members.",
            );
        } finally {
            setBusy(false);
        }
    }


    async function removeMember(member: Member) {
        const confirmed = window.confirm(
            `Remove ${member.name} from the public Editorial Board?`,
        );

        if (!confirmed) return;

        setBusy(true);
        setError("");
        setMessage("");

        try {
            await api("DELETE", {
                id: member.id,
            });

            await refreshMembers();

            setMessage(
                `${member.name} has been removed from the public board.`,
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to remove member.",
            );
        } finally {
            setBusy(false);
        }
    }

    async function restoreMember(member: Member) {
        setBusy(true);
        setError("");
        setMessage("");

        try {
            await api("PATCH", {
                id: member.id,
                active: true,
            });

            await refreshMembers();

            setMessage(`${member.name} has been restored.`);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to restore member.",
            );
        } finally {
            setBusy(false);
        }
    }

    const activeMembers = members.filter(
        (member) => member.active,
    );

    const archivedMembers = members.filter(
        (member) => !member.active,
    );

    return (
        <div className="editorial-admin">
            {message && (
                <p className="editorial-admin-message" role="status">
                    {message}
                </p>
            )}

            {error && (
                <p className="editorial-admin-error" role="alert">
                    {error}
                </p>
            )}

            {members.length === 0 && (
                <section className="admin-panel">
                    <h2>Import your current Editorial Board</h2>

                    <p>
                        Your existing board members are currently stored
                        in the website's content file. Import them into
                        the database so you can manage them here.
                    </p>

                    <button
                        type="button"
                        className="button button-dark"
                        disabled={busy}
                        onClick={importExistingBoard}
                    >
                        {busy
                            ? "Please wait..."
                            : "Import existing Editorial Board"}
                    </button>
                </section>
            )}

            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <h2>
                            {editingId
                                ? "Edit Board Member"
                                : "Add Board Member"}
                        </h2>

                        <p>
                            Add or update the information displayed
                            on the public Editorial Board page.
                        </p>
                    </div>
                </div>

                <form onSubmit={submitForm}>
                    <div className="editorial-admin-fields">
                        <label>
                            Full name *
                            <input
                                required
                                value={form.name}
                                onChange={(e) =>
                                    updateForm("name", e.target.value)
                                }
                                placeholder="Dr. Full Name"
                            />
                        </label>

                        <label>
                            Editorial section *
                            <select
                                required
                                value={form.section}
                                onChange={(e) =>
                                    updateForm("section", e.target.value)
                                }
                            >
                                {sectionOptions.map((section) => (
                                    <option key={section} value={section}>
                                        {section}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Designation
                            <input
                                value={form.designation}
                                onChange={(e) =>
                                    updateForm("designation", e.target.value)
                                }
                                placeholder="Professor / Associate Editor"
                            />
                        </label>

                        <label>
                            Department
                            <input
                                value={form.department}
                                onChange={(e) =>
                                    updateForm("department", e.target.value)
                                }
                                placeholder="Department of Physics"
                            />
                        </label>

                        <label className="wide">
                            Institution
                            <input
                                value={form.institution}
                                onChange={(e) =>
                                    updateForm("institution", e.target.value)
                                }
                                placeholder="University or institution"
                            />
                        </label>

                        <label>
                            City
                            <input
                                value={form.city}
                                onChange={(e) =>
                                    updateForm("city", e.target.value)
                                }
                            />
                        </label>

                        <label>
                            Country
                            <input
                                value={form.country}
                                onChange={(e) =>
                                    updateForm("country", e.target.value)
                                }
                            />
                        </label>

                        <label>
                            Email
                            <input
                                type="email"
                                value={form.email}
                                onChange={(e) =>
                                    updateForm("email", e.target.value)
                                }
                            />
                        </label>

                        <label>
                            Photo URL
                            <input
                                type="url"
                                value={form.photoUrl}
                                onChange={(e) =>
                                    updateForm("photoUrl", e.target.value)
                                }
                                placeholder="https://..."
                            />
                        </label>

                        <label className="wide">
                            Academic profile / ORCID URL
                            <input
                                type="url"
                                value={form.profileUrl}
                                onChange={(e) =>
                                    updateForm("profileUrl", e.target.value)
                                }
                                placeholder="https://orcid.org/..."
                            />
                        </label>

                        <label className="wide">
                            Short biography
                            <textarea
                                rows={4}
                                value={form.biography}
                                onChange={(e) =>
                                    updateForm("biography", e.target.value)
                                }
                                placeholder="Short professional biography"
                            />
                        </label>
                    </div>

                    <div className="editorial-admin-form-actions">
                        <button
                            type="submit"
                            className="button button-dark"
                            disabled={busy}
                        >
                            {busy
                                ? "Saving..."
                                : editingId
                                    ? "Save Changes"
                                    : "Add Member"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="admin-logout-button"
                                disabled={busy}
                                onClick={cancelEditing}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </section>

            <section className="admin-panel">
                <div className="admin-panel-heading">
                    <div>
                        <h2>Current Editorial Board</h2>
                        <p>
                            {activeMembers.length} active members
                            displayed on the public website.
                        </p>
                    </div>
                </div>

                {activeMembers.length === 0 ? (
                    <p>No active members yet.</p>
                ) : (
                    activeMembers.map((member) => (
                        <article
                            className="editorial-admin-member"
                            key={member.id}
                        >
                            <div className="editorial-admin-member-summary">
                                <div className="editorial-admin-member-info">
                                    <strong>{member.name}</strong>
                                    <span>{member.section}</span>

                                    {member.designation && (
                                        <span>{member.designation}</span>
                                    )}

                                    {member.institution && (
                                        <span>{member.institution}</span>
                                    )}

                                    {member.country && (
                                        <span>{member.country}</span>
                                    )}
                                </div>

                                <div className="editorial-admin-member-actions">

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => moveMember(member, -1)}
                                        aria-label={`Move ${member.name} up`}
                                    >
                                        ↑
                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => moveMember(member, 1)}
                                        aria-label={`Move ${member.name} down`}
                                    >
                                        ↓
                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => startEditing(member)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="danger"
                                        disabled={busy}
                                        onClick={() => removeMember(member)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))
                )}
            </section>

            {archivedMembers.length > 0 && (
                <section className="admin-panel">
                    <h2>Archived Members</h2>

                    <p>
                        These members are saved but hidden from
                        the public Editorial Board page.
                    </p>

                    {archivedMembers.map((member) => (
                        <div
                            className="editorial-admin-archived-row"
                            key={member.id}
                        >
              <span>
                <strong>{member.name}</strong>
                  {" — "}
                  {member.section}
              </span>

                            <button
                                type="button"
                                className="admin-logout-button"
                                disabled={busy}
                                onClick={() => restoreMember(member)}
                            >
                                Restore
                            </button>
                        </div>
                    ))}
                </section>
            )}
        </div>
    );
}