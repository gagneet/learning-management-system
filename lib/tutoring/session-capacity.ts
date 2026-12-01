// @featuretrace:tutoring-capacity — Transactional seat reservation for session enrolments.
// Layer: service
// Data flow: enrolment routes → reserveSessionSeats(tx) → pg_advisory_xact_lock + StudentSessionEnrollment count (centre-scoped)
// Related: lib/tutoring/capacity.ts
//          app/api/academic/sessions/[sessionId]/students/route.ts
//          app/api/academic/sessions/manage/route.ts
// Table: Session, Center, StudentSessionEnrollment
// Tests: tests/api/tutoring-capacity-routes.test.ts
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  capacityErrorMessage,
  checkCapacity,
  effectiveCapacity,
  readTutoringSettings,
  type TutoringSettings,
} from "@/lib/tutoring/capacity";

export class SessionFullError extends Error {
  constructor(message: string, readonly capacity: number, readonly available: number) {
    super(message);
    this.name = "SessionFullError";
  }
}

type Db = Prisma.TransactionClient | typeof prisma;

export async function loadTutoringSettings(db: Db, centreId: string): Promise<TutoringSettings> {
  const centre = await db.center.findUnique({ where: { id: centreId }, select: { settings: true } });
  return readTutoringSettings(centre?.settings ?? null);
}

/**
 * Must run inside a transaction. Serialises enrolments for one session with a transaction-scoped
 * advisory lock, then checks there is room for `adding` more students. Throws SessionFullError.
 */
export async function reserveSessionSeats(
  tx: Prisma.TransactionClient,
  args: { sessionId: string; centreId: string; sessionOverride: number | null; adding: number },
): Promise<number> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`session-seats:${args.sessionId}`}))`;
  const settings = await loadTutoringSettings(tx, args.centreId);
  const capacity = effectiveCapacity(settings, args.sessionOverride);
  const current = await tx.studentSessionEnrollment.count({ where: { sessionId: args.sessionId } });
  const check = checkCapacity({ current, adding: args.adding, capacity });
  if (!check.ok) throw new SessionFullError(capacityErrorMessage(check), check.capacity, check.available);
  return capacity;
}
