
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import LogoutButton from "@/components/admin/LogoutButton";

export const dynamic = "force-dynamic";

type FeatureCardProps = {
  number: string;
  title: string;
  description: string;
  href?: string;
  primary?: boolean;
  tag?: string;
};

function FeatureCard({
  number,
  title,
  description,
  href,
  primary = false,
  tag,
}: FeatureCardProps) {
  const content = (
    <>
      <div className="dashboard-feature-top">
        <span className="dashboard-feature-number">{number}</span>
        {tag && <span className="dashboard-feature-tag">{tag}</span>}
      </div>

      <div className="dashboard-feature-content">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

      <div className="dashboard-feature-bottom">
        <span>{href ? "Open section" : "Not available yet"}</span>
        <span className="dashboard-feature-arrow">
          {href ? "→" : "—"}
        </span>
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`dashboard-feature-card ${primary ? "is-primary" : ""}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className="dashboard-feature-card is-disabled"
      disabled
      aria-disabled="true"
    >
      {content}
    </button>
  );
}

function StatCard({
  label,
  value,
  description,
  accent,
}: {
  label: string;
  value: number;
  description: string;
  accent?: boolean;
}) {
  return (
    <div className={`dashboard-stat ${accent ? "is-accent" : ""}`}>
      <span className="dashboard-stat-label">{label}</span>
      <strong>{value.toLocaleString("en-IN")}</strong>
      <span className="dashboard-stat-description">{description}</span>
    </div>
  );
}

export default async function AdminDashboard() {
  const admin = await requireAdmin();

  const [
    totalSubmissions,
    received,
    accepted,
    rejected,
    revisionRequired,
    publishedArticles,
    publishedIssues,
    recentSubmissions,
  ] = await Promise.all([
    prisma.submission.count(),
    prisma.submission.count({ where: { status: "RECEIVED" } }),
    prisma.submission.count({ where: { status: "ACCEPTED" } }),
    prisma.submission.count({ where: { status: "REJECTED" } }),
    prisma.submission.count({ where: { status: "REVISION_REQUIRED" } }),
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.issue.count({ where: { status: "PUBLISHED" } }),
    prisma.submission.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        authors: true,
        email: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <main className="journal-admin-dashboard">
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <div className="dashboard-brand-mark">J</div>
          <div>
            <strong>JPSTA</strong>
            <span>JOURNAL ADMINISTRATION</span>
          </div>
        </div>

        <div className="dashboard-header-right">
          <div className="dashboard-admin-identity">
            <span className="dashboard-admin-avatar">
              {admin.name?.charAt(0)?.toUpperCase() || "A"}
            </span>
            <div>
              <strong>{admin.name}</strong>
              <span>Administrator</span>
            </div>
          </div>
          <LogoutButton />
        </div>
      </header>

      <div className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <span className="dashboard-eyebrow">ADMINISTRATIVE OVERVIEW</span>
            <h1>Good to see you, {admin.name}.</h1>
            <p>
              Manage submissions, publish research, and oversee your journal
              from one place.
            </p>
          </div>

          <div className="dashboard-date">
            <span>TODAY</span>
            <strong>{today}</strong>
          </div>
        </section>

        <section className="dashboard-stats-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">JOURNAL AT A GLANCE</span>
              <h2>Overview</h2>
            </div>
            <span className="dashboard-live-indicator">
              <i /> Live database figures
            </span>
          </div>

          <div className="dashboard-stats-grid">
            <StatCard
              label="Total submissions"
              value={totalSubmissions}
              description="All manuscripts received"
            />
            <StatCard
              label="Awaiting attention"
              value={received}
              description="Newly received manuscripts"
              accent
            />
            <StatCard
              label="Accepted papers"
              value={accepted}
              description="Accepted for publication"
            />
            <StatCard
              label="Revisions required"
              value={revisionRequired}
              description="Awaiting revised manuscripts"
            />
            <StatCard
              label="Rejected papers"
              value={rejected}
              description="Editorial decisions"
            />
            <StatCard
              label="Published articles"
              value={publishedArticles}
              description="Articles in the journal archive"
            />
            <StatCard
              label="Published issues"
              value={publishedIssues}
              description="Available journal issues"
            />
          </div>
        </section>

        <section className="dashboard-management-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">CORE WORKFLOWS</span>
              <h2>Manuscripts & publishing</h2>
              <p>Handle submissions and bring accepted research into publication.</p>
            </div>
          </div>

          <div className="dashboard-feature-grid">
            <FeatureCard
              number="01"
              title="Manage submissions"
              description="Review incoming manuscripts, inspect details, and update editorial decisions."
              href="/admin/submissions"
              tag={`${received} awaiting`}
              primary
            />

            <FeatureCard
              number="02"
              title="Publish an article"
              description="Upload an accepted paper, enter publication details, and add it to an issue."
              href="/admin/publications"
              tag="Publishing"
              primary
            />

            <FeatureCard
              number="03"
              title="Manage journal issues"
              description="Organise volumes, issues, and published articles."
              tag="Coming soon"
            />
          </div>
        </section>

        <section className="dashboard-management-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">JOURNAL OPERATIONS</span>
              <h2>Administration</h2>
              <p>Manage the people, information, and communications behind JPSTA.</p>
            </div>
          </div>

          <div className="dashboard-feature-grid">
            <FeatureCard
              number="04"
              title="Editorial board"
              description="Manage editorial board members and their displayed information."
              href="/admin/editorial-board"
              tag="Available"
            />

            <FeatureCard
              number="05"
              title="Announcement ticker"
              description="Create and update homepage announcements, notices, and important journal updates."
              href="/admin/announcements"
              tag="Available"
            />

            <FeatureCard
              number="06"
              title="User management"
              description="Manage author accounts, account status, and registered user information."
              tag="Coming soon"
            />

            <FeatureCard
              number="07"
              title="Invoices & payments"
              description="Generate publication invoices, record payments, and track payment status."
              tag="Coming soon"
            />

            <FeatureCard
              number="08"
              title="Journal settings"
              description="Manage journal identity, contact information, publication settings, and policies."
              tag="Coming soon"
            />

            <FeatureCard
              number="09"
              title="Activity history"
              description="View administrative actions and important changes made to the journal."
              tag="Coming soon"
            />
          </div>
        </section>

        <section className="dashboard-recent-section">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">LATEST ACTIVITY</span>
              <h2>Recent submissions</h2>
              <p>The latest manuscripts received by the journal.</p>
            </div>

            <Link href="/admin/submissions" className="dashboard-text-link">
              View all submissions →
            </Link>
          </div>

          {recentSubmissions.length === 0 ? (
            <div className="dashboard-empty">
              <div className="dashboard-empty-icon">□</div>
              <h3>No submissions yet</h3>
              <p>
                New manuscripts will appear here when they are submitted.
              </p>
            </div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>MANUSCRIPT</th>
                    <th>CORRESPONDING EMAIL</th>
                    <th>STATUS</th>
                    <th>DATE RECEIVED</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSubmissions.map((submission) => (
                    <tr key={submission.id}>
                      <td>
                        <strong>{submission.title}</strong>
                        <span>{submission.authors}</span>
                      </td>
                      <td>{submission.email}</td>
                      <td>
                        <span
                          className={`dashboard-status status-${submission.status.toLowerCase()}`}
                        >
                          {submission.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td>
                        {new Intl.DateTimeFormat("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }).format(submission.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          <span>JPSTA · Journal Administration</span>
          <span>Administrative workspace</span>
        </footer>
      </div>
    </main>
  );
}
