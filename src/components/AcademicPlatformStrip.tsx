
type AcademicPlatform = {
    id: string;
    name: string;
    logoUrl: string;
    profileUrl: string;
};

export default function AcademicPlatformStrip({
                                                  platforms,
                                              }: {
    platforms: AcademicPlatform[];
}) {
    if (platforms.length === 0) return null;

    const items = [...platforms, ...platforms];

    return (
        <section className="academic-platforms">
            <div className="container">
                <div className="academic-platforms-heading">
                    <div className="eyebrow">SCHOLARLY DISCOVERY</div>
                    <h2>Discover JPSTA</h2>
                    <p>
                        Explore the journal through its academic and research
                        discovery platforms.
                    </p>
                </div>

                <div className="platforms-window">
                    <div className="platforms-track">
                        {items.map((platform, index) => (
                            <a
                                className="platform-item"
                                href={platform.profileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                key={`${platform.id}-${index}`}
                                aria-label={platform.name}
                            >
                                <img
                                    src={platform.logoUrl}
                                    alt=""
                                    loading="lazy"
                                />
                                <span>{platform.name}</span>
                            </a>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
