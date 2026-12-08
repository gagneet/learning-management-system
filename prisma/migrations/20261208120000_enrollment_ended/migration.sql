-- AlterTable
ALTER TABLE "StudentSessionEnrollment" ADD COLUMN     "endedAt" TIMESTAMP(3),
ADD COLUMN     "endedById" TEXT;

-- CreateIndex
CREATE INDEX "StudentSessionEnrollment_endedById_idx" ON "StudentSessionEnrollment"("endedById");

-- AddForeignKey
ALTER TABLE "StudentSessionEnrollment" ADD CONSTRAINT "StudentSessionEnrollment_endedById_fkey" FOREIGN KEY ("endedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

