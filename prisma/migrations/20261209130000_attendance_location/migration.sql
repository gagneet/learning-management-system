-- CreateEnum
CREATE TYPE "AttendanceLocation" AS ENUM ('IN_ROOM', 'ONLINE');

-- AlterTable
ALTER TABLE "AttendanceRecord" ADD COLUMN     "location" "AttendanceLocation";

