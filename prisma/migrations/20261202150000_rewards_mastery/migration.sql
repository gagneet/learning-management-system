-- Redesign Phase 6: mastery-only XP sources, tutor stars, group goals.
ALTER TYPE "XPSource" ADD VALUE IF NOT EXISTS 'LESSON_MASTERED';
ALTER TYPE "XPSource" ADD VALUE IF NOT EXISTS 'PROMOTION_PASSED';

CREATE TYPE "StarReason" AS ENUM ('KEPT_TRYING', 'GREAT_STRATEGY', 'CHECKED_OWN_WORK', 'HELPED_GROUP');

CREATE TABLE "TutorStar" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "tutorId" TEXT NOT NULL,
    "sessionId" TEXT,
    "reason" "StarReason" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TutorStar_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TutorStar_studentId_createdAt_idx" ON "TutorStar"("studentId", "createdAt");
CREATE INDEX "TutorStar_centreId_createdAt_idx" ON "TutorStar"("centreId", "createdAt");
CREATE INDEX "TutorStar_tutorId_idx" ON "TutorStar"("tutorId");
ALTER TABLE "TutorStar" ADD CONSTRAINT "TutorStar_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TutorStar" ADD CONSTRAINT "TutorStar_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TutorStar" ADD CONSTRAINT "TutorStar_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "GroupGoal" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GroupGoal_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GroupGoal_classId_weekStart_key" ON "GroupGoal"("classId", "weekStart");
CREATE INDEX "GroupGoal_centreId_weekStart_idx" ON "GroupGoal"("centreId", "weekStart");
ALTER TABLE "GroupGoal" ADD CONSTRAINT "GroupGoal_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupGoal" ADD CONSTRAINT "GroupGoal_classId_fkey" FOREIGN KEY ("classId") REFERENCES "ClassCohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupGoal" ADD CONSTRAINT "GroupGoal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
