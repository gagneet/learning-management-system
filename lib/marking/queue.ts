// @featuretrace:assessor-queue — Pure queue logic: one shape for every markable item, oldest first, ages, SLA, KPIs.
// Layer: domain
// Data flow: lib/marking/load.ts (DB rows → QueueItem) → sortQueue / typeCounts / queueKpis → API + assessor page
// Related: lib/marking/load.ts
//          app/api/v1/marking-queue/route.ts
//          app/dashboard/assessor/page.tsx
// Tests: tests/api/marking-queue.test.ts
import type { MarkKind } from "@prisma/client";
import type { AttemptWork } from "@/components/exercises/AttemptReview";

export type QueueType = "Paper" | "Online" | "Test";
export const QUEUE_TYPES: QueueType[] = ["Paper", "Online", "Test"];
export const SLA_HOURS = 48;

export interface QueueItem {
  kind: MarkKind;
  id: string;
  type: QueueType;
  studentId: string;
  studentName: string;
  /** "Persuasive paragraph", "Promotion test: Level 10". */
  title: string;
  /** "Writing · Level 6 · Lesson 3". */
  meta: string;
  subject: string | null;
  /** WF-11: a level lesson's strand (rubric choice). */
  strand?: string | null;
  submittedAt: Date;
  tutorName: string | null;
  /** Paper: the scan to show in the preview. */
  fileUrl?: string | null;
  fileMime?: string | null;
  /** Auto-marked score already recorded, if any (online work). */
  autoScore?: { score: number; max: number } | null;
  /** WF-11: what the student answered (online lessons and homework), the same review the tutor sees. */
  work?: AttemptWork[];
}

const HOUR = 3_600_000;

/** Longest wait first. */
export const sortQueue = <T extends Pick<QueueItem, "submittedAt">>(items: T[]): T[] =>
  [...items].sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime());

/** "<1h", "22h", "2d 2h". */
export function ageLabel(submittedAt: Date, now: Date = new Date()): string {
  const hours = Math.floor((now.getTime() - submittedAt.getTime()) / HOUR);
  if (hours < 1) return "<1h";
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export const isPastSla = (submittedAt: Date, now: Date = new Date()): boolean => now.getTime() - submittedAt.getTime() > SLA_HOURS * HOUR;

export function typeCounts(items: Pick<QueueItem, "type">[]): Record<"All" | QueueType, number> {
  const out = { All: items.length, Paper: 0, Online: 0, Test: 0 };
  for (const i of items) out[i.type] += 1;
  return out;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const v = [...values].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

export interface Turnaround {
  /** Hours from hand-in to release, for marks released in the last 30 days. */
  turnaroundHours: number[];
  /** Marks this user released since Monday. */
  markedThisWeek: number;
}

export function queueKpis(items: Pick<QueueItem, "submittedAt">[], t: Turnaround, now: Date = new Date()) {
  return {
    waiting: items.length,
    pastSla: items.filter((i) => isPastSla(i.submittedAt, now)).length,
    medianTurnaroundHours: median(t.turnaroundHours),
    markedThisWeek: t.markedThisWeek,
  };
}

export type QueueKpis = ReturnType<typeof queueKpis>;
