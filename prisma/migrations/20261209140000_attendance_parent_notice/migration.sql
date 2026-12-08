-- CreateEnum
CREATE TYPE "ParentNotice" AS ENUM ('LATE', 'ONLINE');

-- AlterTable
ALTER TABLE "AttendanceRecord" ADD COLUMN     "lateMinutes" INTEGER,
ADD COLUMN     "parentNotice" "ParentNotice";

