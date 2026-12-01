-- CreateTable
CREATE TABLE "PaperWork" (
    "id" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "planItemId" TEXT,
    "exerciseId" TEXT,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "uploadedById" TEXT,
    "score" DOUBLE PRECISION,
    "maxScore" DOUBLE PRECISION,
    "feedback" TEXT,
    "markedById" TEXT,
    "markedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaperWork_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaperWork_storageKey_key" ON "PaperWork"("storageKey");

-- CreateIndex
CREATE INDEX "PaperWork_centreId_markedAt_idx" ON "PaperWork"("centreId", "markedAt");

-- CreateIndex
CREATE INDEX "PaperWork_enrollmentId_idx" ON "PaperWork"("enrollmentId");

-- CreateIndex
CREATE INDEX "PaperWork_studentId_idx" ON "PaperWork"("studentId");

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "StudentSessionEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_planItemId_fkey" FOREIGN KEY ("planItemId") REFERENCES "SessionPlanItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperWork" ADD CONSTRAINT "PaperWork_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

