/**
 * Nightly backfill: create catch-up packages for ABSENT attendance records that
 * don't have one (attendance APIs create them inline; this catches stragglers).
 *
 * Schedule: daily 02:00 — `npm run job:generateCatchups`
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { ensureCatchUpForAbsence } from "../lib/catchups";
import { createAuditLog } from "../lib/audit";

export async function generateCatchups() {
  const absent = await prisma.attendanceRecord.findMany({
    // WF-6: an absence in a session still LIVE gets its catch-up when the session ends.
    where: { status: "ABSENT", catchUpPackage: null, session: { status: { not: "LIVE" } } },
    select: { id: true },
  });

  let created = 0;
  let errors = 0;
  for (const { id } of absent) {
    try {
      const pkg = await ensureCatchUpForAbsence(id);
      if (!pkg) continue;
      created++;
      await createAuditLog({
        userId: "system",
        userName: "System",
        userRole: "SUPER_ADMIN",
        action: "CREATE",
        resourceType: "CatchUpPackage",
        resourceId: pkg.id,
        afterState: { studentId: pkg.studentId, sessionId: pkg.sessionId, status: pkg.status },
        centreId: pkg.centreId,
        metadata: { automated: true, reason: "Absent from session" },
      });
    } catch (error) {
      errors++;
      console.error(`Failed to create catch-up for attendance ${id}:`, error);
    }
  }

  console.log(`Catch-ups: ${absent.length} candidates, ${created} created, ${errors} errors`);
  return { created, errors, total: absent.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateCatchups()
    .then((r) => process.exit(r.errors > 0 ? 1 : 0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
