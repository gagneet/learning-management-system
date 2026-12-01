-- TC-4 work record: ActivityLog becomes the append-only record of student work in a session.

-- DropIndex (replaced by the composite index below)
DROP INDEX "ActivityLog_enrollmentId_idx";

-- AlterTable
ALTER TABLE "ActivityLog" ADD COLUMN "clientEventId" TEXT;

-- CreateIndex
CREATE INDEX "ActivityLog_enrollmentId_timestamp_idx" ON "ActivityLog"("enrollmentId", "timestamp");

-- CreateIndex: retries of the same browser event are dropped (NULLs stay distinct: server events never collide)
CREATE UNIQUE INDEX "ActivityLog_enrollmentId_clientEventId_key" ON "ActivityLog"("enrollmentId", "clientEventId");

-- SQL-only: rows are append-only. UPDATE is refused; DELETE stays possible so enrolment cascades still work.
CREATE OR REPLACE FUNCTION "ActivityLog_append_only"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'ActivityLog is append-only (work record); insert a new row instead';
END;
$$;

CREATE TRIGGER "ActivityLog_no_update"
  BEFORE UPDATE ON "ActivityLog"
  FOR EACH ROW EXECUTE FUNCTION "ActivityLog_append_only"();
