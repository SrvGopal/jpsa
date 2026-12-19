
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Announcement = {
  id: string;
  title: string;
  message: string;
  href: string | null;
};

export default function AnnouncementTicker() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function loadTicker() {
      try {
        const response = await fetch("/api/announcements", { signal: controller.signal });
        if (!response.ok) {
          if (!controller.signal.aborted) setAnnouncements([]);
          return;
        }
        const data: { announcements: Announcement[]; refreshAfterMs: number | null } =
          await response.json();
        if (controller.signal.aborted) return;

        setAnnouncements(data.announcements);
        if (data.refreshAfterMs !== null) {
          timer = setTimeout(loadTicker, Math.min(data.refreshAfterMs, 2_147_483_647));
        }
      } catch {
        if (!controller.signal.aborted) setAnnouncements([]);
      }
    }

    void loadTicker();

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  if (announcements.length === 0) return null;

  return (
    <div className="home-announcement">
      <div className="home-announcement-label">
        ANNOUNCEMENT
      </div>

      <div className="home-announcement-window">
        <div className="home-announcement-track">
          {[...announcements, ...announcements].map((announcement, index) => {
            const content = (
              <>
                <strong>{announcement.title}:</strong>{" "}
                {announcement.message}
              </>
            );

            return announcement.href ? (
              <Link
                key={`${announcement.id}-${index}`}
                href={announcement.href}
                className="home-announcement-item"
                aria-label={`${announcement.title}: ${announcement.message}`}
              >
                {content}
              </Link>
            ) : (
              <span
                key={`${announcement.id}-${index}`}
                className="home-announcement-item"
              >
                {content}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
