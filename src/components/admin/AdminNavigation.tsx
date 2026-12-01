
import Link from "next/link";

type AdminNavigationProps = {
  active:
      | "dashboard"
      | "submissions"
      | "publications"
      | "editorialBoard";
};
const navigationGroups = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", href: "/admin/dashboard", key: "dashboard" },
      { label: "Submissions", href: "/admin/submissions", key: "submissions" },
      { label: "Publish article", href: "/admin/publications", key: "publications" },
    ],
  },
];

const upcomingGroups = [
  {
    label: "PUBLICATION TOOLS",
    items: ["Bulk article editing", "Volume management"],
  },
  {
    label: "JOURNAL MANAGEMENT",
    items: [
      {
        label: "Editorial Board",
        href: "/admin/editorial-board",
        key: "editorialBoard",
      },
      "Announcements",
      "APC & Payments",
    ],
  },
  {
    label: "ADMINISTRATION",
    items: ["Activity Log", "Journal Settings"],
  },
];

export default function AdminNavigation({
  active,
}: AdminNavigationProps) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <span className="admin-sidebar-mark">J</span>
        <div>
          <strong>JPSTA</strong>
          <span>Administration</span>
        </div>
      </div>

      <nav aria-label="Administration navigation">
        {navigationGroups.map((group) => (
            <div className="admin-nav-group" key={group.label}>
              <span className="admin-nav-heading">{group.label}</span>

              {group.items.map((item) => {
                // Handle both string items and object items
                const navItem =
                    typeof item === "string"
                        ? { label: item }
                        : item;

                // Items with href should be clickable links
                if ("href" in navItem && navItem.href) {
                  return (
                      <Link
                          key={navItem.key ?? navItem.label}
                          href={navItem.href}
                          className={`admin-nav-link ${
                              active === navItem.key ? "active" : ""
                          }`}
                          aria-current={
                            active === navItem.key ? "page" : undefined
                          }
                      >
                        <span>{navItem.label}</span>
                        <span aria-hidden="true">›</span>
                      </Link>
                  );
                }

                // Items without href are marked as coming soon
                return (
                    <div
                        className="admin-nav-link disabled"
                        key={navItem.label}
                    >
                      <span>{navItem.label}</span>
                      <span className="admin-nav-soon">Soon</span>
                    </div>
                );
              })}
            </div>
        ))}

        {upcomingGroups.map((group) => (
          <div className="admin-nav-group" key={group.label}>
            <span className="admin-nav-heading">{group.label}</span>

            {group.items.map((item) => {
              const label = typeof item === "string" ? item : item.label;
              const key = typeof item === "string" ? item : item.key;

              return (
                  <div className="admin-nav-link disabled" key={key}>
                    <span>{label}</span>
                    <span className="admin-nav-soon">Soon</span>
                  </div>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <span>JPSTA Journal Management</span>
        <span>Administration Portal</span>
      </div>
    </aside>
  );
}
