-- OPS-8: why a refund was turned down (null unless REJECTED)
-- AlterTable
ALTER TABLE "Refund" ADD COLUMN     "rejectionReason" TEXT;
