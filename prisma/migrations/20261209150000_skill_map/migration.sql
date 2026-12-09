-- CreateEnum
CREATE TYPE "SkillNodeKind" AS ENUM ('STRAND', 'TOPIC');

-- AlterTable
ALTER TABLE "AgeAssessmentLesson" ADD COLUMN     "skillStepId" TEXT;

-- CreateTable
CREATE TABLE "SkillNode" (
    "id" TEXT NOT NULL,
    "subject" "TuitionSubject" NOT NULL,
    "kind" "SkillNodeKind" NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "parentId" TEXT,
    "sequenceOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SkillNode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillStep" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "subject" "TuitionSubject" NOT NULL,
    "code" TEXT NOT NULL,
    "yearLevel" INTEGER NOT NULL,
    "sequenceOrder" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "goal" TEXT NOT NULL,
    "curriculumCodes" TEXT[],
    "curriculumVersion" TEXT NOT NULL DEFAULT 'AC9.0',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SkillStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StartingPointCheck" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "subject" "TuitionSubject" NOT NULL,
    "yearLevel" INTEGER NOT NULL,
    "form" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "questions" JSONB NOT NULL,
    "totalMarks" INTEGER NOT NULL,
    "timeLimit" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StartingPointCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SkillNode_code_key" ON "SkillNode"("code");

-- CreateIndex
CREATE INDEX "SkillNode_subject_kind_idx" ON "SkillNode"("subject", "kind");

-- CreateIndex
CREATE INDEX "SkillNode_parentId_idx" ON "SkillNode"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "SkillStep_code_key" ON "SkillStep"("code");

-- CreateIndex
CREATE INDEX "SkillStep_topicId_yearLevel_idx" ON "SkillStep"("topicId", "yearLevel");

-- CreateIndex
CREATE UNIQUE INDEX "SkillStep_subject_yearLevel_sequenceOrder_key" ON "SkillStep"("subject", "yearLevel", "sequenceOrder");

-- CreateIndex
CREATE UNIQUE INDEX "StartingPointCheck_code_key" ON "StartingPointCheck"("code");

-- CreateIndex
CREATE UNIQUE INDEX "StartingPointCheck_subject_yearLevel_form_key" ON "StartingPointCheck"("subject", "yearLevel", "form");

-- CreateIndex
CREATE INDEX "AgeAssessmentLesson_skillStepId_idx" ON "AgeAssessmentLesson"("skillStepId");

-- AddForeignKey
ALTER TABLE "AgeAssessmentLesson" ADD CONSTRAINT "AgeAssessmentLesson_skillStepId_fkey" FOREIGN KEY ("skillStepId") REFERENCES "SkillStep"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillNode" ADD CONSTRAINT "SkillNode_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillStep" ADD CONSTRAINT "SkillStep_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;
