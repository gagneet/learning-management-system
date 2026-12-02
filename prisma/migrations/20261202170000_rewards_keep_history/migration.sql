-- Stars and group goals outlive the staff account that created them (review on #90).
ALTER TABLE "TutorStar" DROP CONSTRAINT "TutorStar_tutorId_fkey";
ALTER TABLE "TutorStar" ALTER COLUMN "tutorId" DROP NOT NULL;
ALTER TABLE "TutorStar" ADD CONSTRAINT "TutorStar_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "GroupGoal" DROP CONSTRAINT "GroupGoal_createdById_fkey";
ALTER TABLE "GroupGoal" ALTER COLUMN "createdById" DROP NOT NULL;
ALTER TABLE "GroupGoal" ADD CONSTRAINT "GroupGoal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
