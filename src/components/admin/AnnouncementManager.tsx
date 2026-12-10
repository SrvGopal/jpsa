
"use client";

import { useState } from "react";

type Announcement = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  active: boolean;
  showInTicker: boolean;
  showOnHome: boolean;
  displayOrder: number;
  startsAt: string | null;
  endsAt: string | null;
};

type Draft = {
  title: string;
  message: string;
  href: string;
  active: boolean;
  showInTicker: boolean;
  showOnHome: boolean;
  startsAt: string;
  endsAt: string;
};

const emptyDraft: Draft = {
  title: "",
  message: "",
  href: "",
  active: true,
  showInTicker: true,
  showOnHome: true,
  startsAt: "",
  endsAt: "",
};

function toDraft(item: Announcement): Draft {
  const toLocalInput = (value: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  };

  return {
    title: item.title,
    message: item.message,
    href: item.href || "",
    active: item.active,
    showInTicker: item.showInTicker,
    showOnHome: item.showOnHome,
    startsAt: toLocalInput(item.startsAt),
    endsAt: toLocalInput(item.endsAt),
  };
}

export default function AnnouncementManager({
  initialAnnouncements,
}: {
  initialAnnouncements: Announcement[];
}) {
  const [items, setItems] = useState(initialAnnouncements);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function send(
    method: "POST" | "PATCH" | "DELETE",
    payload: Record<string, unknown>
  ) {
    const response = await fetch("/api/admin/announcements", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Unable to save the announcement.");
    }

    return result;
  }

  function startEdit(item: Announcement) {
    setEditingId(item.id);
    setDraft(toDraft(item));
    setMessage("");
    setError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(emptyDraft);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...draft,
        href: draft.href.trim(),
        startsAt: draft.startsAt ? new Date(draft.startsAt).toISOString() : null,
        endsAt: draft.endsAt ? new Date(draft.endsAt).toISOString() : null,
      };

      if (editingId) {
        const result = await send("PATCH", { id: editingId, ...payload });

        setItems((current) =>
          current.map((item) =>
            item.id === editingId ? result.announcement : item
          )
        );
        setMessage("Announcement updated successfully.");
      } else {
        const result = await send("POST", payload);
        setItems((current) => [...current, result.announcement]);
        setMessage("Announcement created successfully.");
      }

      cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item: Announcement, field: "active" | "showInTicker") {
    setBusyId(item.id);
    setError("");
    setMessage("");

    try {
      const result = await send("PATCH", {
        id: item.id,
        [field]: !item[field],
      });

      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? result.announcement : entry
        )
      );
      setMessage("Announcement settings updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function reorder(item: Announcement, direction: "up" | "down") {
    setBusyId(item.id);
    setError("");

    try {
      await send("PATCH", {
        id: item.id,
        action: "reorder",
        direction,
      });

      const current = [...items].sort(
        (a, b) => a.displayOrder - b.displayOrder
      );
      const index = current.findIndex((entry) => entry.id === item.id);
      const target = direction === "up" ? index - 1 : index + 1;

      if (target >= 0 && target < current.length) {
        [current[index], current[target]] = [current[target], current[index]];
        setItems(current.map((entry, position) => ({
          ...entry,
          displayOrder: position,
        })));
      }

      setMessage("Announcement order updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reordering failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(item: Announcement) {
    if (!window.confirm(`Permanently delete "${item.title}"?`)) return;

    setBusyId(item.id);
    setError("");

    try {
      await send("DELETE", { id: item.id });
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      if (editingId === item.id) cancelEdit();
      setMessage("Announcement deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deletion failed.");
    } finally {
      setBusyId(null);
    }
  }

  const sorted = [...items].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  return (
    <div className="admin-panel" style={{ display: "grid", gap: 24 }}>
      <section>
        <h2>{editingId ? "Edit announcement" : "Create announcement"}</h2>
        <p>
          Write the notice exactly as you want it to appear on the journal website.
        </p>

        <form onSubmit={save} style={{ display: "grid", gap: 14, marginTop: 18 }}>
          <label>
            <strong>Announcement title</strong>
            <input
              required
              maxLength={300}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Example: Call for Research Papers"
              style={{ display: "block", width: "100%", marginTop: 6, padding: 10 }}
            />
          </label>

          <label>
            <strong>Announcement message</strong>
            <textarea
              required
              maxLength={5000}
              rows={4}
              value={draft.message}
              onChange={(e) => setDraft({ ...draft, message: e.target.value })}
              placeholder="Enter the announcement text..."
              style={{ display: "block", width: "100%", marginTop: 6, padding: 10 }}
            />
          </label>

          <label>
            <strong>Optional link</strong>
            <input
              value={draft.href}
              onChange={(e) => setDraft({ ...draft, href: e.target.value })}
              placeholder="/authors or https://example.com"
              style={{ display: "block", width: "100%", marginTop: 6, padding: 10 }}
            />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <label>
              <strong>Start displaying</strong>
              <input
                type="datetime-local"
                value={draft.startsAt}
                onChange={(e) => setDraft({ ...draft, startsAt: e.target.value })}
                style={{ display: "block", width: "100%", marginTop: 6, padding: 10 }}
              />
              <small>Leave blank to start immediately.</small>
            </label>

            <label>
              <strong>Stop displaying</strong>
              <input
                type="datetime-local"
                value={draft.endsAt}
                onChange={(e) => setDraft({ ...draft, endsAt: e.target.value })}
                style={{ display: "block", width: "100%", marginTop: 6, padding: 10 }}
              />
              <small>Leave blank to keep displaying indefinitely.</small>
            </label>
          </div>

          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <label>
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
              />{" "}
              Enabled
            </label>

            <label>
              <input
                type="checkbox"
                checked={draft.showInTicker}
                onChange={(e) => setDraft({ ...draft, showInTicker: e.target.checked })}
              />{" "}
              Show in announcement ticker
            </label>

            <label>
              <input
                type="checkbox"
                checked={draft.showOnHome}
                onChange={(e) => setDraft({ ...draft, showOnHome: e.target.checked })}
              />{" "}
              Show on homepage
            </label>
          </div>

          {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" disabled={busy}>
              {busy ? "Saving..." : editingId ? "Save changes" : "Add announcement"}
            </button>

            {editingId && (
              <button type="button" onClick={cancelEdit} disabled={busy}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {message && <p role="status">{message}</p>}

      <hr />

      <section>
        <h2>Existing announcements ({items.length})</h2>
        <p>Use the arrows to change the order in which notices appear.</p>

        {sorted.length === 0 && <p>No announcements have been created yet.</p>}

        <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
          {sorted.map((item, index) => (
            <article
              key={item.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: 8,
                padding: 16,
                display: "grid",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 300px" }}>
                  <strong>{item.title}</strong>
                  <p style={{ margin: "6px 0" }}>{item.message}</p>
                  <small>
                    {item.active ? "Enabled" : "Disabled"} ·{" "}
                    {item.showInTicker ? "In ticker" : "Hidden from ticker"}
                  </small>
                  {item.href && (
                    <p><small>Link: {item.href}</small></p>
                  )}
                </div>

                <div style={{ display: "flex", gap: 6, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <button type="button" disabled={index === 0 || busyId === item.id}
                    onClick={() => reorder(item, "up")}>↑</button>
                  <button type="button" disabled={index === sorted.length - 1 || busyId === item.id}
                    onClick={() => reorder(item, "down")}>↓</button>
                  <button type="button" disabled={busyId === item.id}
                    onClick={() => startEdit(item)}>Edit</button>
                  <button type="button" disabled={busyId === item.id}
                    onClick={() => toggle(item, "active")}>
                    {item.active ? "Disable" : "Enable"}
                  </button>
                  <button type="button" disabled={busyId === item.id}
                    onClick={() => toggle(item, "showInTicker")}>
                    {item.showInTicker ? "Hide ticker" : "Show ticker"}
                  </button>
                  <button type="button" disabled={busyId === item.id}
                    onClick={() => remove(item)}
                    style={{ color: "#b91c1c" }}>
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
