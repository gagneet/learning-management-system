-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "settledAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Notification_type_settledAt_idx" ON "Notification"("type", "settledAt");
