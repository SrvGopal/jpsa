
import Image from "next/image";

const services = [
    {
        name: "Google Scholar",
        domain: "scholar.google.com",
    },
    {
        name: "WorldCat",
        domain: "worldcat.org",
    },
    {
        name: "Semantic Scholar",
        domain: "semanticscholar.org",
    },
    {
        name: "ResearchGate",
        domain: "researchgate.net",
    },
    {
        name: "Academia.edu",
        domain: "academia.edu",
    },
];

export default function MajorIndexingStrip() {
    const items = [...services, ...services];

    return (
        <section
            className="major-indexing"
            aria-label="Scholarly discovery and research platforms"
        >
            <div className="major-indexing-label">
                DISCOVERY PLATFORMS
            </div>

            <div className="major-indexing-window">
                <div className="major-indexing-track">
                    {items.map((service, index) => (
                        <div
                            className="major-indexing-item"
                            key={`${service.name}-${index}`}
                            title={service.name}
                        >
                            <Image
                                src={`https://www.google.com/s2/favicons?domain=${service.domain}&sz=128`}
                                alt={service.name}
                                width={44}
                                height={44}
                                unoptimized
                                className="major-indexing-logo"
                            />

                            <span className="major-indexing-name">
        {service.name}
    </span>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
