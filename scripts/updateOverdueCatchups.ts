// @featuretrace:catchup-sla — Nightly job: open catch-ups whose due day has passed in their centre's timezone → OVERDUE.
// Layer: script
// Data flow: cron → updateOverdueCatchups() → per centre: CatchUpPackage due before today's midnight (centre zone) → OVERDUE (global: every centre)
// Related: lib/catchup-sla.ts (the chip uses the same day rule)
// Tests: tests/api/overdue-catchups-job.test.ts
/**
 * Mark catch-up packages past their due day as OVERDUE. A package is due on a day, not at an instant: it turns overdue
 * from midnight after its due day in the centre's own timezone, never during the day itself.
 *
 * Schedule: daily 03:00 — `npm run job:updateOverdueCatchups`
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { dayRangeInZone } from "../lib/academic/timezone";

export async function updateOverdueCatchups(now = new Date()) {
  const centres = await prisma.center.findMany({ select: { id: true, timezone: true } });
  let updated = 0;
  for (const c of centres) {
    const { count } = await prisma.catchUpPackage.updateMany({
      where: { centreId: c.id, dueDate: { lt: dayRangeInZone(now, c.timezone).start }, status: { in: ["PENDING", "IN_PROGRESS"] } },
      data: { status: "OVERDUE" },
    });
    updated += count;
  }
  console.log(`Catch-ups marked OVERDUE: ${updated}`);
  return { updated };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  updateOverdueCatchups()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
