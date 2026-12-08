-- CreateEnum
CREATE TYPE "SessionReportStatus" AS ENUM ('AWAITING_REVIEW', 'RELEASED');

-- CreateTable
CREATE TABLE "SessionReport" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "status" "SessionReportStatus" NOT NULL DEFAULT 'AWAITING_REVIEW',
    "body" JSONB NOT NULL,
    "familyNote" TEXT,
    "releasedById" TEXT,
    "releasedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SessionReport_enrollmentId_key" ON "SessionReport"("enrollmentId");

-- CreateIndex
CREATE INDEX "SessionReport_centreId_status_idx" ON "SessionReport"("centreId", "status");

-- CreateIndex
CREATE INDEX "SessionReport_releasedById_idx" ON "SessionReport"("releasedById");

-- AddForeignKey
ALTER TABLE "SessionReport" ADD CONSTRAINT "SessionReport_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionReport" ADD CONSTRAINT "SessionReport_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "StudentSessionEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionReport" ADD CONSTRAINT "SessionReport_releasedById_fkey" FOREIGN KEY ("releasedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

