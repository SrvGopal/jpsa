
CREATE TABLE "public"."EditorialBoardMember" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "section" TEXT NOT NULL DEFAULT 'Editors',
    "designation" TEXT,
    "department" TEXT,
    "institution" TEXT,
    "city" TEXT,
    "country" TEXT,
    "email" TEXT,
    "photoUrl" TEXT,
    "biography" TEXT,
    "profileUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EditorialBoardMember_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EditorialBoardMember_active_section_displayOrder_idx"
ON "public"."EditorialBoardMember"("active", "section", "displayOrder");
