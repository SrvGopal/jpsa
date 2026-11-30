-- CreateTable
CREATE TABLE "JournalAnnouncement" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "href" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "showInTicker" BOOLEAN NOT NULL DEFAULT true,
    "showOnHome" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JournalAnnouncement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicPlatform" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL,
    "profileUrl" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicPlatform_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "JournalAnnouncement_active_displayOrder_idx" ON "JournalAnnouncement"("active", "displayOrder");

-- CreateIndex
CREATE INDEX "JournalAnnouncement_startsAt_endsAt_idx" ON "JournalAnnouncement"("startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "AcademicPlatform_active_displayOrder_idx" ON "AcademicPlatform"("active", "displayOrder");
