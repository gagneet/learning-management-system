-- R2-5a: people management. Additive and nullable: no existing row changes.
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "deactivatedAt" TIMESTAMP(3),
ADD COLUMN     "foundationYear" INTEGER,
ADD COLUMN     "phone" TEXT;

-- CreateIndex
CREATE INDEX "User_centerId_deactivatedAt_idx" ON "User"("centerId", "deactivatedAt");

