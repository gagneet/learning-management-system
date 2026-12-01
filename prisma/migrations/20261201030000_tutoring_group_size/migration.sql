-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "maxStudents" INTEGER;


-- Group size ceiling (product decision 2026-12-01): 1..25. SQL-only; Prisma cannot express CHECK.
ALTER TABLE "Session" ADD CONSTRAINT "Session_maxStudents_range" CHECK ("maxStudents" IS NULL OR "maxStudents" BETWEEN 1 AND 25);

UPDATE "ClassCohort" SET "maxCapacity" = 25 WHERE "maxCapacity" > 25;
UPDATE "ClassCohort" SET "maxCapacity" = 1 WHERE "maxCapacity" < 1;
ALTER TABLE "ClassCohort" ADD CONSTRAINT "ClassCohort_maxCapacity_range" CHECK ("maxCapacity" BETWEEN 1 AND 25);

UPDATE "SessionTemplate" SET "maxCapacity" = 25 WHERE "maxCapacity" > 25;
ALTER TABLE "SessionTemplate" ADD CONSTRAINT "SessionTemplate_maxCapacity_range" CHECK ("maxCapacity" BETWEEN 1 AND 25);
