-- CreateEnum
CREATE TYPE "SkillCheckKind" AS ENUM ('STARTING_POINT', 'LISTEN_IN');

-- AlterTable
ALTER TABLE "ExerciseAttempt" ADD COLUMN     "itemSupport" JSONB;

-- CreateTable
CREATE TABLE "SkillCheckResult" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "kind" "SkillCheckKind" NOT NULL,
    "code" TEXT NOT NULL,
    "subject" "TuitionSubject" NOT NULL,
    "yearLevel" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "percent" INTEGER NOT NULL,
    "steps" JSONB,
    "gaps" TEXT[],
    "recommendation" TEXT,
    "placementId" TEXT,
    "note" TEXT,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillCheckResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SkillCheckResult_centreId_studentId_idx" ON "SkillCheckResult"("centreId", "studentId");

-- CreateIndex
CREATE INDEX "SkillCheckResult_studentId_kind_createdAt_idx" ON "SkillCheckResult"("studentId", "kind", "createdAt");

-- AddForeignKey
ALTER TABLE "SkillCheckResult" ADD CONSTRAINT "SkillCheckResult_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillCheckResult" ADD CONSTRAINT "SkillCheckResult_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillCheckResult" ADD CONSTRAINT "SkillCheckResult_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
