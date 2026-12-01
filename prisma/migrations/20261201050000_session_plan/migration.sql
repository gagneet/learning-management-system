-- TC-5: per-student session plan (SessionPlanItem) replaces the write-only StudentSessionActivity.
-- CreateEnum
CREATE TYPE "PlanItemKind" AS ENUM ('TUTOR_LED', 'COMPUTER', 'WRITTEN');

-- CreateEnum
CREATE TYPE "PlanItemStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE', 'SKIPPED');

-- DropForeignKey
ALTER TABLE "StudentSessionActivity" DROP CONSTRAINT "StudentSessionActivity_enrollmentId_fkey";

-- DropForeignKey
ALTER TABLE "StudentSessionActivity" DROP CONSTRAINT "StudentSessionActivity_exerciseId_fkey";

-- DropTable
DROP TABLE "StudentSessionActivity";

-- DropEnum
DROP TYPE "ActivityStatus";

-- CreateTable
CREATE TABLE "SessionPlanItem" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "kind" "PlanItemKind" NOT NULL,
    "title" TEXT NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "plannedMinutes" INTEGER NOT NULL,
    "status" "PlanItemStatus" NOT NULL DEFAULT 'TODO',
    "exerciseId" TEXT,
    "ageLessonId" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionPlanItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SessionPlanItem_enrollmentId_order_idx" ON "SessionPlanItem"("enrollmentId", "order");

-- CreateIndex
CREATE INDEX "SessionPlanItem_centreId_idx" ON "SessionPlanItem"("centreId");

-- CreateIndex
CREATE INDEX "SessionPlanItem_exerciseId_idx" ON "SessionPlanItem"("exerciseId");

-- AddForeignKey
ALTER TABLE "SessionPlanItem" ADD CONSTRAINT "SessionPlanItem_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "StudentSessionEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPlanItem" ADD CONSTRAINT "SessionPlanItem_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPlanItem" ADD CONSTRAINT "SessionPlanItem_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPlanItem" ADD CONSTRAINT "SessionPlanItem_ageLessonId_fkey" FOREIGN KEY ("ageLessonId") REFERENCES "AgeAssessmentLesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

