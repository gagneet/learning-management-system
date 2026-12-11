// @featuretrace:tutor-video-tiles — Compact console tiles for the video page: the live console's need-state rules, fewer fields.
// Layer: domain
// Data flow: video page (enrolments + plan items + open help + open video joins) → compactTiles → CompactConsoleTiles (global)
// Related: lib/tutoring/console.ts (studentState, sortByNeed, studentLocation, waitMinutes — the console's own rules)
//          lib/tutoring/plan-item.ts (currentPlanItem)
//          app/dashboard/tutor/sessions/[id]/video/page.tsx
//          components/session/MultiStudentSessionPage.tsx
// Tests: tests/api/tutor-video-tiles.test.ts
import type { PlanItemKind, PlanItemStatus, SessionMode } from "@prisma/client";
import { sortByNeed, studentLocation, studentState, waitMinutes, type ConsoleLocation, type NeedState } from "@/lib/tutoring/console";
import { currentPlanItem } from "@/lib/tutoring/plan-item";

export interface CompactTile {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  state: NeedState;
  reason: string;
  current: { kind: PlanItemKind; title: string } | null;
  waitMinutes: number | null;
  location: ConsoleLocation;
  planDone: number;
  planTotal: number;
}

interface EnrolmentInput {
  id: string;
  student: { id: string; name: string | null };
  lastActiveAt: Date | null;
  planItems: { order: number; kind: PlanItemKind; title: string; status: PlanItemStatus; startMinute: number; plannedMinutes: number; startedAt: Date | null }[];
  /** The oldest open help request, if any. */
  help: { priority: string; createdAt: Date } | null;
}

export function compactTiles(
  enrolments: EnrolmentInput[],
  session: { sessionStart: Date; mode: SessionMode; inVideoCall: ReadonlySet<string> },
  now: Date,
): CompactTile[] {
  const tiles = enrolments.map((e) => {
    const current = currentPlanItem(e.planItems);
    const { state, reason } = studentState({ sessionStart: session.sessionStart, current, lastActiveAt: e.lastActiveAt, openHelp: e.help }, now);
    const planned = e.planItems.filter((i) => i.status !== "SKIPPED");
    return {
      enrollmentId: e.id,
      studentId: e.student.id,
      studentName: e.student.name ?? "Student",
      state,
      reason,
      current: current && { kind: current.kind, title: current.title },
      waitMinutes: waitMinutes(
        {
          state,
          helpCreatedAt: e.help?.createdAt ?? null,
          lastActiveAt: e.lastActiveAt,
          startedAt: current?.startedAt ?? null,
          dueAt: current && new Date(session.sessionStart.getTime() + current.startMinute * 60_000),
        },
        now,
      ),
      location: studentLocation(session.mode, session.inVideoCall.has(e.student.id)),
      planDone: planned.filter((i) => i.status === "DONE").length,
      planTotal: planned.length,
      lastVisitAt: null,
      helpPriority: e.help?.priority ?? null,
    };
  });
  return sortByNeed(tiles).map(({ lastVisitAt: _v, helpPriority: _h, ...t }) => t);
}
