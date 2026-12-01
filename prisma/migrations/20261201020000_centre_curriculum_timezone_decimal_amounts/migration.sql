-- DropIndex
DROP INDEX "AgeAssessmentLesson_assessmentAgeId_subject_lessonNumber_key";

-- DropIndex
DROP INDEX "AgePromotionTest_assessmentAgeId_subject_key";

-- AlterTable
ALTER TABLE "AgeAssessmentLesson" ADD COLUMN     "centreId" TEXT;

-- AlterTable
ALTER TABLE "AgePromotionTest" ADD COLUMN     "centreId" TEXT;

-- AlterTable
ALTER TABLE "Center" ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'Australia/Sydney';

-- AlterTable
ALTER TABLE "FinancialTransaction" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(10,2);

-- CreateIndex
CREATE INDEX "AgeAssessmentLesson_centreId_idx" ON "AgeAssessmentLesson"("centreId");

-- CreateIndex
CREATE UNIQUE INDEX "AgeAssessmentLesson_assessmentAgeId_subject_lessonNumber_ce_key" ON "AgeAssessmentLesson"("assessmentAgeId", "subject", "lessonNumber", "centreId") NULLS NOT DISTINCT;

-- CreateIndex
CREATE INDEX "AgePromotionTest_centreId_idx" ON "AgePromotionTest"("centreId");

-- CreateIndex
CREATE UNIQUE INDEX "AgePromotionTest_assessmentAgeId_subject_centreId_key" ON "AgePromotionTest"("assessmentAgeId", "subject", "centreId") NULLS NOT DISTINCT;

-- AddForeignKey
ALTER TABLE "AgeAssessmentLesson" ADD CONSTRAINT "AgeAssessmentLesson_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgePromotionTest" ADD CONSTRAINT "AgePromotionTest_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Platform curriculum (centreId NULL) and each centre's own curriculum are unique
-- per key; NULLS NOT DISTINCT stops duplicate platform rows (Prisma can't express it).

-- At most one active help request per student per session (closes the
-- check-then-create race in POST /api/academic/help-requests). Partial indexes
-- can't be expressed in schema.prisma, so this lives only in SQL.
CREATE UNIQUE INDEX "HelpRequest_one_active_per_student_session"
  ON "HelpRequest"("studentId", "sessionId")
  WHERE "status" IN ('PENDING', 'ACKNOWLEDGED', 'IN_PROGRESS');
