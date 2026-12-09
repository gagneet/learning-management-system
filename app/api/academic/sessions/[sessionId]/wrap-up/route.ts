// @featuretrace:session-wrap-up — Save the wrap-up for students whose part of the session has ended: outcome per lesson, a note for the family.
// @featuretrace:carry-over — WF-3d: saving the wrap-up carries Continue work into the next booked plan (carryAfterWrapUp).
// @featuretrace:outcome-progress — WF-3e: saving the wrap-up applies Advance (next lesson, next plan re-pointed).
// @featuretrace:session-report — WF-3f: saving the wrap-up builds each family's report (held for review by default).
// Layer: router
// Data flow: wrap-up page → POST /api/academic/sessions/[sessionId]/wrap-up → SessionOutcome (replaced) + StudentSessionEnrollment.wrapUpAt/familyNote (centre-scoped)
// Related: lib/tutoring/wrap-up.ts
//          lib/tutoring/wrap-up-load.ts
//          lib/tutoring/carry-over.ts
//          lib/tutoring/outcome-progress.ts
//          lib/tutoring/session-report-db.ts
//          lib/tutoring/close-settings.ts (wrapUpDays)
//          app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx
// Table: SessionOutcome, StudentSessionEnrollment
// Tests: tests/api/session-wrap-up.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role, SessionOutcomeKind } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { closeSettingsFor } from "@/lib/tutoring/close-settings";
import { FAMILY_NOTE_MAX, needsWrapUp, OUTCOMES, wrapUpDeadline } from "@/lib/tutoring/wrap-up";
import { loadWrapUp } from "@/lib/tutoring/wrap-up-load";
import { carryAfterWrapUp } from "@/lib/tutoring/carry-over";
import { applyAdvances, type OutcomeChange } from "@/lib/tutoring/outcome-progress";
import { refreshLessonProgress } from "@/lib/academic/lesson-progress";
import { awardBadgesFor } from "@/lib/rewards/badges";
import { buildReportBody, readReviewReports } from "@/lib/tutoring/session-report";
import { notifyReleased, releasedEnrolments, ReportReleasedError, saveReports } from "@/lib/tutoring/session-report-db";
import { starLabel } from "@/lib/rewards/stars";

const LEADERS = ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"];
const REASON_MAX = 500;

interface OutcomeInput { ageLessonId: string | null; outcome: SessionOutcomeKind; reason: string | null }
interface StudentInput { studentId: string; familyNote: string | null; outcomes: OutcomeInput[] }

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

function parseBody(body: unknown): StudentInput[] | string {
  const list = asRecord(body)?.students;
  if (!Array.isArray(list) || list.length === 0) return "students must be a non-empty list";
  const out: StudentInput[] = [];
  for (const raw of list) {
    const s = asRecord(raw);
    if (!s || typeof s.studentId !== "string" || !Array.isArray(s.outcomes)) return "Each student needs studentId and outcomes";
    if (out.some((o) => o.studentId === s.studentId)) return "A student appears twice";
    if (s.familyNote !== undefined && s.familyNote !== null && typeof s.familyNote !== "string") return "familyNote must be text";
    const familyNote = text(s.familyNote);
    if (familyNote && familyNote.length > FAMILY_NOTE_MAX) return `The note for the family is limited to ${FAMILY_NOTE_MAX} characters`;
    const outcomes: OutcomeInput[] = [];
    for (const rawO of s.outcomes) {
      const o = asRecord(rawO);
      if (!o || !(o.ageLessonId === null || typeof o.ageLessonId === "string") || !OUTCOMES.includes(o.outcome as SessionOutcomeKind)) {
        return `Each outcome needs ageLessonId and one of ${OUTCOMES.join(", ")}`;
      }
      const reason = text(o.reason);
      if (reason && reason.length > REASON_MAX) return `A reason is limited to ${REASON_MAX} characters`;
      if (o.outcome === "REPEAT" && !reason) return "Say why the lesson is repeated";
      outcomes.push({ ageLessonId: o.ageLessonId as string | null, outcome: o.outcome as SessionOutcomeKind, reason });
    }
    out.push({ studentId: s.studentId, familyNote, outcomes });
  }
  return out;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }): Promise<NextResponse> {
  const session = await auth();
  if (!session) return bad("Unauthorized", 401);
  const { user } = session;
  if (user.role !== "TEACHER" && !LEADERS.includes(user.role)) return bad("Forbidden", 403);

  const { sessionId } = await params;
  const s = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { id: true, tutorId: true, centreId: true, status: true, startTime: true, endTime: true, duration: true, centre: { select: { settings: true } } },
  });
  if (!s || (user.role !== "SUPER_ADMIN" && s.centreId !== user.centerId)) return bad("Session not found", 404);
  const leader = LEADERS.includes(user.role);
  if (!leader && s.tutorId !== user.id) return bad("Forbidden", 403);

  try {
    const input = parseBody(await request.json().catch(() => null));
    if (typeof input === "string") return bad(input);
    if (!leader) {
      const { wrapUpDays } = await closeSettingsFor(s.centreId);
      if (Date.now() > wrapUpDeadline(s, wrapUpDays).getTime()) {
        return bad(`The wrap-up closed ${wrapUpDays} day${wrapUpDays === 1 ? "" : "s"} after the session. Ask a supervisor to complete it.`, 409);
      }
    }
    const students = await loadWrapUp(s.id, s.centreId, { studentIds: input.map((i) => i.studentId) });
    const byId = new Map(students.map((st) => [st.studentId, st]));
    // WF-3f: once a student's report has gone to the family, their outcomes are what the family was told.
    const released = await releasedEnrolments(students.map((st) => st.enrollmentId));
    const now = new Date();
    const rows: { enrollmentId: string; studentId: string; familyNote: string | null; outcomes: (OutcomeInput & { suggested: SessionOutcomeKind | null })[] }[] = [];
    for (const i of input) {
      const st = byId.get(i.studentId);
      if (!st) return bad("A student is not booked into this session");
      // Saved wrap-ups can be edited, so only "not ended yet" refuses.
      if (!st.wrapUpAt && !needsWrapUp(s.status, st.endedAt, null)) return bad(`${st.name}'s part of the session has not ended yet`, 409);
      if (!st.attendance) return bad(`Mark ${st.name} on the register first`, 409);
      if (released.has(st.enrollmentId)) return bad(`${st.name}'s report has gone to the family, so the wrap-up can't change`, 409);
      const want = new Set(st.lessons.map((l) => l.ageLessonId));
      const given = new Set(i.outcomes.map((o) => o.ageLessonId));
      if (given.size !== i.outcomes.length || given.size !== want.size || [...given].some((id) => !want.has(id))) {
        return bad(`Give one outcome for each lesson ${st.name} worked on`);
      }
      rows.push({
        enrollmentId: st.enrollmentId,
        studentId: i.studentId,
        familyNote: i.familyNote,
        outcomes: i.outcomes.map((o) => ({ ...o, suggested: st.lessons.find((l) => l.ageLessonId === o.ageLessonId)?.suggested ?? null })),
      });
    }

    // WF-3e: what each outcome was before this save, so only changes to or from Advance move the placement.
    const changes: OutcomeChange[] = rows.flatMap((r) =>
      r.outcomes.map((o) => ({
        studentId: r.studentId,
        ageLessonId: o.ageLessonId,
        before: byId.get(r.studentId)?.lessons.find((l) => l.ageLessonId === o.ageLessonId)?.saved?.outcome ?? null,
        after: o.outcome,
      })),
    );
    const stars = await prisma.tutorStar.findMany({ where: { sessionId: s.id, studentId: { in: rows.map((r) => r.studentId) } }, select: { studentId: true, reason: true } });
    const advanced = await prisma.$transaction(async (tx) => {
      await tx.sessionOutcome.deleteMany({ where: { enrollmentId: { in: rows.map((r) => r.enrollmentId) } } });
      await tx.sessionOutcome.createMany({
        data: rows.flatMap((r) =>
          r.outcomes.map((o) => ({
            centreId: s.centreId, enrollmentId: r.enrollmentId, ageLessonId: o.ageLessonId, outcome: o.outcome,
            suggested: o.suggested, reason: o.reason, decidedById: user.id, decidedAt: now,
          })),
        ),
      });
      for (const r of rows) {
        await tx.studentSessionEnrollment.update({ where: { id: r.enrollmentId }, data: { wrapUpAt: now, wrapUpById: user.id, familyNote: r.familyNote } });
      }
      // WF-3d: Continue work starts the student's next booked plan (or waits for it).
      await carryAfterWrapUp(tx, { centreId: s.centreId, now, students: rows });
      // WF-3f: the family's report, held for review unless the centre releases at once.
      const reportIds = await saveReports(tx, {
        centreId: s.centreId,
        review: readReviewReports(s.centre.settings),
        now,
        byId: user.id,
        reports: rows.map((r) => {
          const st = byId.get(r.studentId);
          return {
            enrollmentId: r.enrollmentId,
            familyNote: r.familyNote,
            body: buildReportBody({
              attendance: st?.attendance ?? null,
              lessons: st?.lessons ?? [],
              outcomes: r.outcomes,
              stars: stars.filter((x) => x.studentId === r.studentId).map((x) => starLabel(x.reason)),
            }),
          };
        }),
      });
      // WF-3e: Advance moves the student to the next lesson; Repeat and Continue keep it.
      return { placements: await applyAdvances(tx, { centreId: s.centreId, sessionId: s.id, now, byId: user.id, changes }), reportIds };
    });
    for (const p of advanced.placements) await refreshLessonProgress(p);
    // R2-6: Advance and Repeat outcomes, and the attendance behind them, can earn a badge.
    for (const r of rows) await awardBadgesFor(r.studentId, s.centreId);
    await notifyReleased(advanced.reportIds);

    await auditUpdate(
      user.id,
      user.name ?? "Unknown",
      user.role as Role,
      "SessionWrapUp",
      s.id,
      { students: input.map((i) => ({ studentId: i.studentId, before: byId.get(i.studentId)?.lessons.map((l) => l.saved) ?? [] })) },
      { students: rows.map((r) => ({ enrollmentId: r.enrollmentId, outcomes: r.outcomes.map((o) => [o.ageLessonId, o.outcome, o.suggested]) })) },
      s.centreId,
      clientIp(request),
    );
    return NextResponse.json({ wrappedUp: rows.map((r) => r.enrollmentId), wrapUpAt: now });
  } catch (error) {
    if (error instanceof ReportReleasedError) return bad("A report has just gone to the family, so the wrap-up can't change. Reload to see it.", 409);
    console.error("Error saving wrap-up:", error);
    return bad("Failed to save the wrap-up", 500);
  }
}
