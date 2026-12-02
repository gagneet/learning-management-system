-- Redesign Phase 5: Assessor role and rubric marks.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'ASSESSOR';

CREATE TYPE "MarkKind" AS ENUM ('PAPER', 'HOMEWORK', 'LESSON', 'PROMOTION');
CREATE TYPE "MarkStatus" AS ENUM ('DRAFT', 'RELEASED');

CREATE TABLE "WorkMark" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "kind" "MarkKind" NOT NULL,
    "itemId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "markerId" TEXT NOT NULL,
    "rubric" JSONB NOT NULL,
    "total" DOUBLE PRECISION,
    "maxTotal" DOUBLE PRECISION,
    "feedback" TEXT,
    "status" "MarkStatus" NOT NULL DEFAULT 'DRAFT',
    "moderation" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "releasedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkMark_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WorkMark_kind_itemId_key" ON "WorkMark"("kind", "itemId");
CREATE INDEX "WorkMark_centreId_status_idx" ON "WorkMark"("centreId", "status");
CREATE INDEX "WorkMark_markerId_releasedAt_idx" ON "WorkMark"("markerId", "releasedAt");
CREATE INDEX "WorkMark_centreId_moderation_idx" ON "WorkMark"("centreId", "moderation");

ALTER TABLE "WorkMark" ADD CONSTRAINT "WorkMark_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkMark" ADD CONSTRAINT "WorkMark_markerId_fkey" FOREIGN KEY ("markerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
