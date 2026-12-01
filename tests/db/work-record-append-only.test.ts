// @featuretrace:tutoring-work-record — Real-database check that the work record is append-only (DB trigger).
// Layer: test
// Data flow: test → prisma (real DB, rolled back) → ActivityLog trigger (centre-scoped)
// Related: lib/tutoring/work-record.ts
// Table: ActivityLog
// Needs DATABASE_URL (skipped without it). Writes nothing: everything runs in a rolled-back transaction.
import { prisma } from "@/lib/prisma";
import { recordWork } from "@/lib/tutoring/work-record";

const withDb = process.env.DATABASE_URL ? describe : describe.skip;
class Rollback extends Error {}

withDb("ActivityLog append-only (real database)", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("refuses UPDATE, and drops a retried client event", async () => {
    const enrolment = await prisma.studentSessionEnrollment.findFirst({ select: { id: true } });
    if (!enrolment) return; // empty database: nothing to check against

    const outcome = await prisma
      .$transaction(async (tx) => {
        const first = await recordWork(tx, { enrollmentId: enrolment.id, type: "TUTOR_NOTE", clientEventId: "test-retry" });
        const retry = await recordWork(tx, { enrollmentId: enrolment.id, type: "TUTOR_NOTE", clientEventId: "test-retry" });
        const updateError = await tx.activityLog
          .updateMany({ where: { enrollmentId: enrolment.id, clientEventId: "test-retry" }, data: { activityId: "x" } })
          .then(() => null, (e: unknown) => (e instanceof Error ? e.message : String(e)));
        throw Object.assign(new Rollback(), { first, retry, updateError });
      })
      .catch((e: unknown) => e as Rollback & { first: unknown; retry: unknown; updateError: string | null });

    expect(outcome).toBeInstanceOf(Rollback);
    expect(outcome.first).toEqual({ recorded: true });
    expect(outcome.retry).toEqual({ recorded: false });
    expect(outcome.updateError).toMatch(/append-only/);
  });
});
