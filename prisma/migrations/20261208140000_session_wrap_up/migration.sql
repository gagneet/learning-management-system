-- CreateEnum
CREATE TYPE "SessionOutcomeKind" AS ENUM ('ADVANCE', 'REPEAT', 'CONTINUE', 'NOT_ASSESSED');

-- AlterTable
ALTER TABLE "StudentSessionEnrollment" ADD COLUMN     "familyNote" TEXT,
ADD COLUMN     "wrapUpAt" TIMESTAMP(3),
ADD COLUMN     "wrapUpById" TEXT;

-- CreateTable
CREATE TABLE "SessionOutcome" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "ageLessonId" TEXT,
    "outcome" "SessionOutcomeKind" NOT NULL,
    "suggested" "SessionOutcomeKind",
    "reason" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "SessionOutcome_enrollmentId_idx" ON "SessionOutcome"("enrollmentId");

-- CreateIndex
CREATE INDEX "SessionOutcome_centreId_idx" ON "SessionOutcome"("centreId");

-- CreateIndex
CREATE INDEX "SessionOutcome_ageLessonId_idx" ON "SessionOutcome"("ageLessonId");

-- CreateIndex
CREATE INDEX "SessionOutcome_decidedById_idx" ON "SessionOutcome"("decidedById");

-- CreateIndex
CREATE INDEX "StudentSessionEnrollment_wrapUpById_idx" ON "StudentSessionEnrollment"("wrapUpById");

-- AddForeignKey
ALTER TABLE "StudentSessionEnrollment" ADD CONSTRAINT "StudentSessionEnrollment_wrapUpById_fkey" FOREIGN KEY ("wrapUpById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionOutcome" ADD CONSTRAINT "SessionOutcome_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionOutcome" ADD CONSTRAINT "SessionOutcome_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "StudentSessionEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionOutcome" ADD CONSTRAINT "SessionOutcome_ageLessonId_fkey" FOREIGN KEY ("ageLessonId") REFERENCES "AgeAssessmentLesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionOutcome" ADD CONSTRAINT "SessionOutcome_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- WF-3b backfill: sessions already Completed before the wrap-up existed are not outstanding.
UPDATE "StudentSessionEnrollment" e
-- No end time recorded: the planned end (start + duration, 60 min by default), never a time before the lesson ran.
SET "wrapUpAt" = COALESCE(e."endedAt", s."endTime", s."startTime" + make_interval(mins => COALESCE(s."duration", 60)))
FROM "Session" s
WHERE s."id" = e."sessionId" AND s."status" = 'COMPLETED' AND e."wrapUpAt" IS NULL;
