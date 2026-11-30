const platforms = [
    "Google Scholar",
    "WorldCat",
    "Semantic Scholar",
    "ResearchGate",
    "Academic.edu",
];

export default function MajorIndexingStrip() {
    return (
        <section
            className="indexing-strip"
            aria-label="Research and scholarly platforms"
        >
            <div className="indexing-heading">
                RESEARCH & SCHOLARLY PLATFORMS
            </div>

            <div className="indexing-marquee">
                <div className="indexing-track">
                    {[0, 1].map((copy) => (
                        <div className="indexing-group" key={copy}>
                            {platforms.map((platform) => (
                                <span className="indexing-item" key={platform}>
                  {platform}
                </span>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}