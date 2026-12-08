-- AlterTable
ALTER TABLE "SessionPlanItem" ADD COLUMN     "carriedFromId" TEXT;

-- CreateIndex
CREATE INDEX "SessionPlanItem_carriedFromId_idx" ON "SessionPlanItem"("carriedFromId");

-- AddForeignKey
ALTER TABLE "SessionPlanItem" ADD CONSTRAINT "SessionPlanItem_carriedFromId_fkey" FOREIGN KEY ("carriedFromId") REFERENCES "SessionPlanItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

