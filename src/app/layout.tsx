
import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnnouncementTicker from "@/components/AnnouncementTicker";
import "./globals.css";

export const metadata: Metadata = {
    title: "Journal of Physical Sciences and Technological Advances | JPSTA",
    description:
        "An interdisciplinary, peer-reviewed journal covering approved scientific, engineering and technology disciplines.",
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en">
        <body>
        <AnnouncementTicker />
        <Header />
        {children}
        <Footer />
        </body>
        </html>
    );
}
