
import Link from "next/link";

import ArticleCard from "@/components/ArticleCard";
import { prisma } from "@/lib/prisma";
import { journal, researchAreas } from "@/config/journal";
import MajorIndexingStrip from "@/components/HomeAnnouncementTicker";

export const dynamic = "force-dynamic";

export default async function Home() {


    const records = await prisma.article.findMany({
        where: { status: "PUBLISHED" },
        orderBy: [
            { publishedAt: "desc" },
            { createdAt: "desc" },
        ],
        take: 5,
    });

    const articles = records.map((article) => ({
        slug: article.slug,
        type: article.type,
        title: article.title,
        authors: article.authors
            .split(";")
            .map((author) => author.trim())
            .filter(Boolean),
        abstract: article.abstract,
        keywords: article.keywords
            .split(",")
            .map((keyword) => keyword.trim())
            .filter(Boolean),
        volume: article.volume,
        issue: article.issue,
        year: article.year,
        published: article.publishedAt?.toISOString() ?? "",
        doi: article.doi ?? undefined,
        pdfUrl: article.pdfUrl ?? undefined,
    }));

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

                    </div>

                    {/* JOURNAL SIDEBAR */}

                    <aside className="hero-sidebar">
                        {/* CALL FOR PAPERS */}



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
                                        {journal.accessModel}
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
                                       href ="/docs/JPSTA_Author_Guidelines.pdf"
                                       target="_blank"
                                       rel="noopener noreferrer"
                                       >
                                           View Guidelines
                                       </a>
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    </aside>
                </div>
            </section>



            {/* MOVING INDEXING STRIP */}

            <MajorIndexingStrip />

            {/* LATEST PUBLICATIONS */}

            <section className="section">
                <div className="container">
                    <div className="section-heading">
                        <div>
                            <div className="eyebrow">
                                SCHOLARLY RECORD
                            </div>

                            <h2>
                                Published research
                            </h2>
                        </div>

                        <Link
                            className="text-link"
                            href="/articles"
                        >
                            Browse publications →
                        </Link>
                    </div>

                    {articles.length > 0 ? (
                        <div className="article-list">
                            {articles.slice(0, 5).map((article) => (
                                <ArticleCard
                                    key={article.slug}
                                    article={article}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <div className="eyebrow">
                                PUBLICATION RECORD
                            </div>

                            <h3>
                                No articles published yet
                            </h3>

                            <p>
                                The JPSTA publication archive is being
                                prepared. Published research and its
                                associated bibliographic records will
                                appear here when available.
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

            <section className="section journal-details-section">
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
                                label: "Journal Abbreviation",
                                value: journal.shortName,
                            },
                            {
                                label: "ISSN",
                                value: journal.issn || "Not yet assigned",
                            },
                            {
                                label: "Electronic ISSN",
                                value: journal.eIssn || "Not yet assigned",
                            },
                            {
                                label: "Publication Frequency",
                                value: journal.publicationFrequency,
                            },
                            {
                                label: "Publication Model",
                                value: journal.accessModel,
                            },
                            {
                                label: "Publication Status",
                                value: journal.publicationStatus,
                            },
                            {
                                label: "DOI Registration",
                                value: journal.doiRegistration,
                            },
                            {
                                label: "Journal Website",
                                value: journal.domain,
                            },
                            {
                                label: "Editorial Contact",
                                value: journal.contact.editorial,
                            },
                            {
                                label: "Subject Coverage",
                                value: "Physical Sciences",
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

            <section className="section section-muted publisher-details-section">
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
                            Physical Sciences Advances.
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

            {/* RESEARCH AREAS */}

            <section className="section">
                <div className="container">
                    <div className="eyebrow">
                        SUBJECT COVERAGE
                    </div>

                    <h2>
                        Research areas
                    </h2>

                    <p className="lead">
                        The journal&apos;s intended subject coverage
                        includes the following areas.
                    </p>

                    <div className="area-grid">
                        {researchAreas.map((area) => (
                            <div
                                className="area-item"
                                key={area}
                            >
                                {area}
                            </div>
                        ))}
                    </div>

                    <div style={{ marginTop: 25 }}>
                        <Link
                            href="/about/aims-and-scope"
                            className="text-link"
                        >
                            Read aims and scope →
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
                        CONTACT THE JOURNAL
                    </div>

                    <h2>
                        Editorial correspondence
                    </h2>

                    <p className="prose">
                        For journal-related enquiries and editorial
                        correspondence, contact:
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
