
const announcement =
    "JPSTA welcomes original research across science, engineering and technology. Please read the author guidelines before preparing your manuscript for upcoming volume.";

export default function AnnouncementTicker() {
    return (
        <div className="home-announcement">
            <div className="home-announcement-label">
                ANNOUNCEMENT
            </div>

            <div className="home-announcement-window">
                <div className="home-announcement-track">
                    <span>{announcement}</span>
                    <span aria-hidden="true">{announcement}</span>
                </div>
            </div>
        </div>
    );
}
