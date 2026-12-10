-- DropIndex
DROP INDEX "Article_volume_issue_year_idx";

-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "displayOrder" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Article_volume_issue_year_displayOrder_idx" ON "Article"("volume", "issue", "year", "displayOrder");
