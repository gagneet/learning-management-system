// @featuretrace:todays-sessions — WF-5 daily reminder: sessions nobody started and nobody resolved. The tutor is told each day
// (link: their session page, which asks "It ran / It did not run"); after 24 h past the end, the centre's admins and supervisors too.
// Layer: script
// Data flow: cron → remindUnresolvedSessions() → Session SCHEDULED past its end (neverStarted) → Notification per tutor / centre leader (global job, recipients centre-scoped)
// Related: lib/tutoring/run-sheet.ts (neverStarted)
//          lib/notifications.ts (SESSION_UNRESOLVED, SESSIONS_UNRESOLVED_CENTRE)
//          components/tutoring/ResolveSession.tsx
// Tests: tests/api/unresolved-sessions-job.test.ts
/**
 * Remind whoever can resolve a session that was never started, at most once a day each (tutor per session, leader per centre). Nothing is changed: a never-started session is resolved by a
 * person (decision 2026-12-08, WF-5), not auto-completed, because only they know whether it ran on paper.
 *
 * Schedule: daily 08:00 — `npm run job:remindUnresolvedSessions`
 */
import "dotenv/config";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { createNotification } from "../lib/notifications";
import { formatInZone } from "../lib/academic/timezone";
import { neverStarted } from "../lib/tutoring/run-sheet";
import { sessionEnd } from "../lib/tutoring/my-day";
import { UNRESOLVED_LOOKBACK_DAYS } from "../lib/tutoring/run-sheet-load";

const DAY = 86_400_000;
/** A run within this long of an earlier one (a re-run, or cron firing twice) sends nothing new. */
const ONCE_A_DAY_MS = 20 * 3_600_000;
/** The same week Today in the centre lists. ponytail: older ones get no reminder; a reminder a week on is noise, not help. */
export const REMIND_LOOKBACK_DAYS = UNRESOLVED_LOOKBACK_DAYS;

export async function remindUnresolvedSessions(now = new Date()): Promise<{ sessions: number; tutors: number; leaders: number }> {
  const rows = await prisma.session.findMany({
    where: { status: "SCHEDULED", startTime: { gte: new Date(now.getTime() - REMIND_LOOKBACK_DAYS * DAY), lt: now } },
    select: { id: true, title: true, status: true, startTime: true, endTime: true, duration: true, centreId: true, tutorId: true },
    orderBy: { startTime: "asc" },
  });
  const due = rows.filter((s) => neverStarted(s, now));
  if (due.length === 0) {
    console.log("Unresolved sessions: 0");
    return { sessions: 0, tutors: 0, leaders: 0 };
  }

  const centres = await prisma.center.findMany({ where: { id: { in: [...new Set(due.map((s) => s.centreId))] } }, select: { id: true, timezone: true } });
  const zone = new Map(centres.map((c) => [c.id, c.timezone]));
  const out: Prisma.NotificationCreateManyInput[] = [];
  const push = (n: ReturnType<typeof createNotification>, data: Prisma.InputJsonValue) =>
    out.push({ type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority, data });

  for (const s of due) {
    const sessionDate = formatInZone(s.startTime, zone.get(s.centreId) ?? "", "dayDateTime");
    push(createNotification("SESSION_UNRESOLVED", s.tutorId, { sessionTitle: s.title, sessionDate, sessionId: s.id }), { sessionId: s.id });
  }

  // A day past its end: the centre's leaders are told too, once per centre, with the count.
  const perCentre = new Map<string, number>();
  for (const s of due) if (sessionEnd(s).getTime() <= now.getTime() - DAY) perCentre.set(s.centreId, (perCentre.get(s.centreId) ?? 0) + 1);
  if (perCentre.size > 0) {
    const staff = await prisma.user.findMany({
      where: { role: { in: ["CENTER_ADMIN", "CENTER_SUPERVISOR"] }, centerId: { in: [...perCentre.keys()] } },
      select: { id: true, centerId: true },
    });
    for (const u of staff) {
      const count = perCentre.get(u.centerId);
      if (!count) continue;
      push(createNotification("SESSIONS_UNRESOLVED_CENTRE", u.id, { count }), { count });
    }
  }

  // Once a day: skip anyone already told about the same thing by an earlier run in the last 20 h.
  const already = await prisma.notification.findMany({
    where: { type: { in: ["SESSION_UNRESOLVED", "SESSIONS_UNRESOLVED_CENTRE"] }, createdAt: { gte: new Date(now.getTime() - ONCE_A_DAY_MS) } },
    select: { userId: true, type: true, link: true },
  });
  const key = (n: { userId: string; type: string; link?: string | null }) => `${n.userId}|${n.type}|${n.link ?? ""}`;
  const seen = new Set(already.map(key));
  const fresh = out.filter((n) => !seen.has(key(n)));
  const leaders = fresh.filter((n) => n.type === "SESSIONS_UNRESOLVED_CENTRE").length;
  if (fresh.length > 0) await prisma.notification.createMany({ data: fresh });
  const tutors = new Set(due.map((s) => s.tutorId)).size;
  console.log(`Unresolved sessions: ${due.length}; tutors reminded: ${tutors}; centre leaders told: ${leaders}`);
  return { sessions: due.length, tutors, leaders };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  remindUnresolvedSessions()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
