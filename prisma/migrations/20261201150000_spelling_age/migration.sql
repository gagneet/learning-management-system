-- Spelling age (years), recorded alongside reading and numeracy age.
ALTER TABLE "AcademicProfile" ADD COLUMN "spellingAge" DOUBLE PRECISION;
ALTER TABLE "SubjectAssessment" ADD COLUMN "spellingAge" DOUBLE PRECISION;
