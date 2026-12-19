
import Link from "next/link";
import { cachePublications } from "@/lib/public-cache";

import ArticleCard from "@/components/ArticleCard";
import { prisma } from "@/lib/prisma";
import { journal, researchAreas } from "@/config/journal";
import MajorIndexingStrip from "@/components/HomeAnnouncementTicker";

const getCurrentIssue = cachePublications("homepage-current-issue-v2", async () => {
    // Find the latest published issue.
    const currentIssue = await prisma.issue.findFirst({
        where: {
            status: "PUBLISHED",
        },
        orderBy: [
            { year: "desc" },
            { volume: "desc" },
            { issue: "desc" },
            { publishedAt: "desc" },
        ],
        select: { title: true, year: true, volume: true, issue: true, publishedAt: true },
    });

    // Fetch articles belonging to that exact issue.
    const records = currentIssue
        ? await prisma.article.findMany({
              where: {
                  status: "PUBLISHED",
                  volume: currentIssue.volume,
                  issue: currentIssue.issue,
                  year: currentIssue.year,
              },
              orderBy: [
                  { displayOrder: "asc" },
                  { publishedAt: "asc" },
                  { createdAt: "asc" },
              ],
              select: {
                  slug: true, type: true, title: true, authors: true,
                  volume: true, issue: true, year: true, publishedAt: true,
                  doi: true, pdfUrl: true,
              },
          })
        : [];

    const articles = records.map((article) => ({
        slug: article.slug,
        type: article.type,
        title: article.title,
        authors: article.authors
            .split(";")
            .map((author) => author.trim())
            .filter(Boolean),
        volume: article.volume,
        issue: article.issue,
        year: article.year,
        published: article.publishedAt?.toISOString() ?? "",
        doi: article.doi ?? undefined,
        pdfUrl: article.pdfUrl ? `/api/articles/${article.slug}/pdf` : undefined,
    }));

    const issuePublishedDate = currentIssue?.publishedAt
        ? new Intl.DateTimeFormat("en", {
              day: "numeric",
              month: "long",
              year: "numeric",
          }).format(currentIssue.publishedAt)
        : "Not specified";

    const issueMonthYear = currentIssue
        ? currentIssue.publishedAt
            ? new Intl.DateTimeFormat("en", {
                  month: "long",
                  year: "numeric",
              }).format(currentIssue.publishedAt)
            : String(currentIssue.year)
        : "";

    return {
        currentIssue: currentIssue && {
            title: currentIssue.title,
            year: currentIssue.year,
            volume: currentIssue.volume,
            issue: currentIssue.issue,
        },
        articles,
        issuePublishedDate,
        issueMonthYear,
    };
});

export const revalidate = 21600;

export default async function Home() {
    const { currentIssue, articles, issuePublishedDate, issueMonthYear } =
        await getCurrentIssue();

    return (
        <>
            {/* JOURNAL HERO */}

            <section className="hero">
                <div className="container hero-grid">

                    {/* HERO CONTENT */}

                    <div>
                        <div className="eyebrow">
                            {journal.name}
                        </div>

                        <h1>
                            Advancing knowledge across science, engineering and technology.
                        </h1>

                        <p className="hero-copy">
                            {journal.description}
                            {" "}
                            JPSTA provides a scholarly platform for research,
                            scientific communication and the dissemination of
                            developments across its approved interdisciplinary fields.
                        </p>

                        <div className="actions">
                            <Link
                                href="/articles"
                                className="button button-dark"
                            >
                                Explore Publications
                            </Link>

                            <Link
                                href="/authors/guidelines"
                                className="button button-light"
                            >
                                Information for Authors
                            </Link>
                        </div>

                        <p className="article-meta">
                            Journal status: {journal.publicationStatus}
                        </p>

                        <div className="apc-banner">
    <div className="apc-banner-icon">
        ✓
    </div>

    <div className="apc-banner-content">
        <span className="apc-banner-label">
            AUTHOR BENEFIT
        </span>

        <h3>
            NO ARTICLE PROCESSING CHARGE
        </h3>

        <p>
            Publish your research without any publication fee.
        </p>
    </div>
</div>

{/* COMPACT RESEARCH AREAS */}

<section className="research-areas-compact">
    <div className="research-areas-compact__heading">
        <div>
            <span className="research-areas-compact__eyebrow">
                EXPLORE OUR SCOPE
            </span>

            <h2>Research Areas</h2>
        </div>

        <Link
            href="/about/aims-and-scope"
            className="research-areas-compact__link"
        >
            Full scope →
        </Link>
    </div>

    <p className="research-areas-compact__description">
        JPSTA welcomes original contributions across a broad
        range of scientific, engineering and technological
        disciplines.
    </p>

    <div className="research-areas-compact__grid">
        {researchAreas.map((area, index) => (
            <div
                className="research-areas-compact__item"
                key={area}
            >
                <span className="research-areas-compact__number">
                    {String(index + 1).padStart(2, "0")}
                </span>

                <span className="research-areas-compact__name">
                    {area}
                </span>
            </div>
        ))}
    </div>
</section>
                    </div>

                    {/* JOURNAL SIDEBAR */}

                    <aside className="hero-sidebar">

                        {/* EDITORIAL BOARD */}

                        <section className="sidebar-section">
                            <h2 className="sidebar-heading">
                                Editorial Board
                            </h2>

                            <p className="sidebar-description">
                                Researchers interested in contributing
                                to the journal&apos;s editorial activities
                                may contact the editorial office.
                            </p>

                            <a
                                href={`mailto:${journal.contact.editorial}?subject=Editorial%20Board%20Application`}
                                className="sidebar-editorial-button"
                            >
                                Apply for Editorial Board/ Reviewer
                            </a>
                        </section>

                        {/* JOURNAL DETAILS */}

                        <section className="sidebar-section">
                            <h2 className="sidebar-heading">
                                Journal Details
                            </h2>

                            <dl className="sidebar-details">
                                <div>
                                    <dt>ISSN / e-ISSN</dt>
                                    <dd>
                                        {[journal.issn, journal.eIssn]
                                            .filter(Boolean)
                                            .join(" / ") || "Not yet assigned"}
                                    </dd>
                                </div>

                                <div>
                                    <dt>Frequency</dt>
                                    <dd>
                                        {journal.publicationFrequency}
                                    </dd>
                                </div>

                                <div>
                                    <dt>Access</dt>
                                    <dd>
                                        Open Access
                                    </dd>
                                </div>

                                <div>
                                    <dt>Status</dt>
                                    <dd>
                                        {journal.publicationStatus}
                                    </dd>
                                </div>

                                <div>
                                    <dt>Author Guidelines</dt>
                                    <dd>
                                        <a
                                            href="/docs/JPSTA_Author_Guidelines.pdf"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            View Guidelines
                                        </a>
                                    </dd>
                                </div>
                            </dl>
                        </section>

                        {/* DOWNLOADS */}

                        <section className="sidebar-section">
                            <h2 className="sidebar-heading">
                                Downloads
                            </h2>

                            <div className="sidebar-download-list">
                                <a href="/docs/sample-paper-format.docx" download>
                                    <span>▧</span>
                                    Sample Paper Format
                                </a>

                                <a href="/docs/copyright-form.pdf" download>
                                    <span>▤</span>
                                    Copyright Form
                                </a>

                                <a href="/docs/undertaking-form.pdf" download>
                                    <span>▤</span>
                                    Undertaking Form
                                </a>
                            </div>
                        </section>

                    </aside>
                </div>
            </section>

            {/* MOVING INDEXING STRIP */}

            <MajorIndexingStrip />

            {/* CURRENT ISSUE */}

            <section className="section home-current-issue">
                <div className="container">

                    <div className="section-heading">
                        <div>
                            <div className="eyebrow">
                                LATEST PUBLICATION
                            </div>

                            <h2>
                                Current Issue
                            </h2>
                        </div>

                        <Link
                            className="text-link"
                            href="/issues"
                        >
                            Browse all issues →
                        </Link>
                    </div>

                    {currentIssue ? (
                        <>
                            {/* ISSUE INFORMATION */}

                            <div className="current-issue-summary">

                                <div className="current-issue-summary__main">
                                    <span className="current-issue-label">
                                        CURRENTLY PUBLISHED
                                    </span>

                                    <h3>
                                        Volume {currentIssue.volume},
                                        {" "}
                                        Issue {currentIssue.issue}
                                    </h3>

                                    {currentIssue.title && (
                                        <p className="current-issue-title">
                                            {currentIssue.title}
                                        </p>
                                    )}

                                    <p className="current-issue-period">
                                        {issueMonthYear}
                                    </p>
                                </div>

                                <div className="current-issue-summary__details">

                                    <div>
                                        <span>VOLUME</span>
                                        <strong>
                                            {currentIssue.volume}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>ISSUE</span>
                                        <strong>
                                            {currentIssue.issue}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>YEAR</span>
                                        <strong>
                                            {currentIssue.year}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>PUBLISHED</span>
                                        <strong>
                                            {issuePublishedDate}
                                        </strong>
                                    </div>

                                </div>
                            </div>

                            {/* ARTICLES IN CURRENT ISSUE */}

                            <div className="current-issue-articles">

                                <div className="current-issue-articles__heading">
                                    <div>
                                        <div className="eyebrow">
                                            TABLE OF CONTENTS
                                        </div>

                                        <h3>
                                            Articles in this Issue
                                        </h3>

                                        <p>
                                            Explore the research published
                                            in this issue of JPSTA.
                                        </p>
                                    </div>

                                    <div className="current-issue-count">
                                        <strong>
                                            {articles.length}
                                        </strong>

                                        <span>
                                            {articles.length === 1
                                                ? "ARTICLE"
                                                : "ARTICLES"}
                                        </span>
                                    </div>
                                </div>

                                {articles.length > 0 ? (
                                    <div className="article-list">
                                        {articles.map((article) => (
                                            <ArticleCard
                                                key={article.slug}
                                                article={article}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="empty-state">
                                        <h3>
                                            No articles in this issue yet
                                        </h3>

                                        <p>
                                            Articles will appear here once
                                            they are published and assigned
                                            to this issue.
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* ISSUE NAVIGATION */}

                            <div className="current-issue-footer">
                                <Link
                                    href={`/issues/${currentIssue.volume}/${currentIssue.issue}`}
                                    className="text-link"
                                >
                                    View complete issue →
                                </Link>

                                <Link
                                    href="/issues"
                                    className="text-link"
                                >
                                    Explore previous issues →
                                </Link>
                            </div>
                        </>
                    ) : (
                        <div className="empty-state">
                            <div className="eyebrow">
                                PUBLICATION RECORD
                            </div>

                            <h3>
                                No current issue published
                            </h3>

                            <p>
                                The next JPSTA issue will appear here
                                once it has been published.
                            </p>

                            <Link
                                href="/issues"
                                className="text-link"
                            >
                                View journal archive →
                            </Link>
                        </div>
                    )}
                </div>
            </section>

            {/* IMPORTANT JOURNAL DETAILS */}

            <section className="section section-muted journal-details-section">
                <div className="container">

                    <div className="eyebrow">
                        JOURNAL PROFILE
                    </div>

                    <h2>
                        Important Journal Details
                    </h2>

                    <p className="lead">
                        Official identification, publication information
                        and contact details for the Journal of Physical
                        Sciences Advances.
                    </p>

                    <div className="journal-details-grid">
                        {[
                            {
                                label: "Full Journal Title",
                                value: journal.name,
                            },
                            {
                                label: "Journal Short Name",
                                value: journal.shortName,
                            },
                            {
                                label: "ISSN",
                                value: journal.issn || "Not yet assigned",
                            },
                            {
                                label: "Established Year",
                                value: journal.establishedYear || "Not yet assigned",
                            },
                            {
                                label: "Subject Category",
                                value: "Multidiscipilnary",
                            },
                            {
                                label: "Issue Frequency",
                                value: journal.publicationFrequency,
                            },
                            {
                                label: "Journal Type",
                                value: journal.accessModel,
                            },
                            {
                                label: "Publication Guidelines",
                                value: journal.publicationGuidelines,
                            },
                            {
                                label: "Copyright",
                                value: journal.publicationCopyright,
                            },
                            {
                                label: "Publication Format",
                                value: "Online",
                            },
                            {
                                label: "Language",
                                value: "English",
                            },
                            {
                                label: "Journal Website",
                                value: journal.domain,
                            },
                            {
                                label: "EmailID",
                                value: journal.contact.editorial,
                            },
                            {
                                label: "Chief Editor Name",
                                value: "Dr. U C Srivastava",
                            },
                            {
                                label: "Mobile No.",
                                value: "+91-9555526932",
                            },
                            {
                                label: "Address",
                                value: journal.publisherAddress || "Not yet provided",
                            },
                        ].map((item) => (
                            <div
                                className="journal-detail-card"
                                key={item.label}
                            >
                                <span className="journal-detail-label">
                                    {item.label}
                                </span>

                                <strong className="journal-detail-value">
                                    {item.value}
                                </strong>
                            </div>
                        ))}
                    </div>

                    <div className="journal-details-footer">
                        <Link
                            href="/about/aims-and-scope"
                            className="text-link"
                        >
                            View Aims and Scope →
                        </Link>

                        <Link
                            href="/about/journal-information"
                            className="text-link"
                        >
                            Complete Journal Information →
                        </Link>
                    </div>
                </div>
            </section>

            {/* PUBLISHER DETAILS */}

            <section className="section publisher-details-section">
                <div className="container two-col">

                    <div>
                        <div className="eyebrow">
                            PUBLISHING INFORMATION
                        </div>

                        <h2>
                            Publisher Details
                        </h2>

                        <p className="prose">
                            Information about the organisation responsible
                            for publishing and maintaining the Journal of
                            Physical Sciences and Technological Advances.
                        </p>
                    </div>

                    <div className="publisher-details-list">

                        <div className="publisher-detail-item">
                            <span>Publisher Name</span>
                            <strong>
                                {journal.publisher || "Not yet provided"}
                            </strong>
                        </div>

                        {journal.publisherWebsite && (
                            <div className="publisher-detail-item">
                                <span>Publisher Website</span>
                                <strong>
                                    <a
                                        href={journal.publisherWebsite}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        {journal.publisherWebsite}
                                    </a>
                                </strong>
                            </div>
                        )}

                        {journal.publisherAddress && (
                            <div className="publisher-detail-item">
                                <span>Registered / Official Address</span>
                                <strong>
                                    {journal.publisherAddress}
                                </strong>
                            </div>
                        )}

                        {journal.publisherEmail && (
                            <div className="publisher-detail-item">
                                <span>Publisher Email</span>
                                <strong>
                                    <a href={`mailto:${journal.publisherEmail}`}>
                                        {journal.publisherEmail}
                                    </a>
                                </strong>
                            </div>
                        )}

                        {journal.publisherPhone && (
                            <div className="publisher-detail-item">
                                <span>Contact Number</span>
                                <strong>
                                    <a href={`tel:${journal.publisherPhone}`}>
                                        {journal.publisherPhone}
                                    </a>
                                </strong>
                            </div>
                        )}

                        {!journal.publisherWebsite &&
                            !journal.publisherAddress &&
                            !journal.publisherEmail &&
                            !journal.publisherPhone && (
                                <p className="publisher-details-note">
                                    Additional publisher information will be
                                    published here once the official details
                                    have been confirmed.
                                </p>
                            )}
                    </div>
                </div>
            </section>

            {/* ABOUT THE JOURNAL */}

            <section className="section section-muted">
                <div className="container two-col">

                    <div>
                        <div className="eyebrow">
                            ABOUT THE JOURNAL
                        </div>

                        <h2>
                            A dedicated platform for scientific scholarship.
                        </h2>
                    </div>

                    <div className="prose">
                        <p>
                            The Journal of Physical Sciences and Technological
                            Advances (JPSTA) provides a scholarly forum for
                            original contributions across science, engineering
                            and technology.
                        </p>

                        <p>
                            The journal&apos;s scope encompasses theoretical,
                            experimental, computational and interdisciplinary
                            research across its approved interdisciplinary
                            subject areas.
                        </p>

                        <Link
                            href="/about"
                            className="text-link"
                        >
                            Discover JPSTA →
                        </Link>
                    </div>
                </div>
            </section>

            {/* EDITORIAL INFORMATION */}

            <section className="section section-muted">
                <div className="container two-col">

                    <div>
                        <div className="eyebrow">
                            EDITORIAL GOVERNANCE
                        </div>

                        <h2>
                            Transparency is fundamental to scholarly publishing.
                        </h2>

                        <p className="prose">
                            Editorial responsibilities, publication policies
                            and author requirements should be clearly
                            documented and accessible.
                        </p>

                        <Link
                            href="/policies"
                            className="text-link"
                        >
                            Explore publication policies →
                        </Link>
                    </div>

                    <div className="feature-list">

                        <div>
                            <strong>
                                Editorial Board
                            </strong>

                            <p>
                                Information about the journal&apos;s
                                editorial leadership and responsibilities.
                            </p>

                            <Link
                                href="/about/editorial-board"
                                className="text-link"
                            >
                                View editorial board →
                            </Link>
                        </div>

                        <div>
                            <strong>
                                Publication Ethics
                            </strong>

                            <p>
                                Ethical principles and responsibilities
                                relevant to scholarly publishing.
                            </p>

                            <Link
                                href="/policies"
                                className="text-link"
                            >
                                View policies →
                            </Link>
                        </div>

                        <div>
                            <strong>
                                Author Information
                            </strong>

                            <p>
                                Guidance on manuscript preparation and
                                journal submission requirements.
                            </p>

                            <Link
                                href="/authors"
                                className="text-link"
                            >
                                Author centre →
                            </Link>
                        </div>

                    </div>
                </div>
            </section>

            {/* CONTACT */}

            <section className="section">
                <div className="container narrow">

                    <div className="eyebrow">
                        Policies
                    </div>

                    <h2>
                        Review Policy 
                    </h2>

                    <p className="prose">
                        All manuscripts submitted to the Journal of Physical Sciences & Technological Advances (JPSTA) are initially screened for originality, plagiarism, relevance, and compliance with publication ethics. Suitable manuscripts are evaluated through a double-blind peer-review process by at least two independent experts in the relevant field. The identities of both authors and reviewers remain confidential to ensure an unbiased, fair, and transparent review process, contact:
                    </p>

                    <p>
                        <a
                            className="text-link"
                            href={`mailto:${journal.contact.editorial}`}
                        >
                            {journal.contact.editorial}
                        </a>
                    </p>
                </div>
            </section>
        </>
    );
}
