// @featuretrace:catchup-sla — SLA chip for a catch-up package: completed / overdue (by the centre's calendar day) / not started in 48 h / due soon / on time.
// Layer: domain
// Data flow: tutor catch-ups page → catchupSla(package, now, centre zone) → chip (global)
// Related: lib/catchups.ts (due = session start + 7 days, SLA = start + 48 h)
//          app/dashboard/tutor/catchups/page.tsx
//          scripts/updateOverdueCatchups.ts (the nightly OVERDUE mark, same day rule)
// Tests: tests/api/catchup-sla.test.ts, tests/api/overdue-catchups-job.test.ts
import type { CatchUpStatus } from "@prisma/client";
import { zonedParts } from "@/lib/academic/timezone";

export type SlaTone = "done" | "overdue" | "late" | "soon" | "ok";
const DAY = 86_400_000;

/** Chip colours (ink ≥ 4.5:1 on the tint); the label always says the state in words. */
export const SLA_CHIP: Record<SlaTone, { bg: string; ink: string }> = {
  done: { bg: "#E9F5EE", ink: "#1F5C39" },
  overdue: { bg: "#FDECEA", ink: "#9B2A20" },
  late: { bg: "#FBEFE6", ink: "#8A4512" },
  soon: { bg: "#FCF5DD", ink: "#6B4E05" },
  ok: { bg: "#F3F1EC", ink: "#4A5260" },
};

/** Whole calendar days from `now` to `due`, both read in the centre's zone (negative = past its due day). */
function centreDaysUntil(due: Date, now: Date, timeZone: string): number {
  const d = zonedParts(due, timeZone);
  const n = zonedParts(now, timeZone);
  return Math.round((Date.UTC(d.year, d.month, d.day) - Date.UTC(n.year, n.month, n.day)) / DAY);
}

/**
 * The chip. Overdue is by the centre's calendar day: a package due at 4 pm is "Due today" all of that day, and
 * "Overdue 1 day" from midnight. (The nightly job marks OVERDUE on the same rule; a status set by hand still shows Overdue.)
 */
export function catchupSla(
  cp: { status: CatchUpStatus; dueDate: Date; slaDueAt: Date | null },
  now: Date,
  timeZone: string,
): { tone: SlaTone; label: string } {
  if (cp.status === "COMPLETED") return { tone: "done", label: "Completed" };
  const days = centreDaysUntil(cp.dueDate, now, timeZone);
  if (days < 0) return { tone: "overdue", label: `Overdue ${-days} day${days === -1 ? "" : "s"}` };
  // Marked OVERDUE before its due day ended (a tutor's "Mark overdue"): the explicit status stands.
  if (cp.status === "OVERDUE") return { tone: "overdue", label: "Overdue" };
  if (cp.status === "PENDING" && cp.slaDueAt && cp.slaDueAt < now) return { tone: "late", label: "Not started in 48 h" };
  if (days === 0) return { tone: "soon", label: "Due today" };
  if (days === 1) return { tone: "soon", label: "Due tomorrow" };
  return { tone: days <= 2 ? "soon" : "ok", label: `Due in ${days} days` };
}

/** The Status column: how far the student got. Completed and Overdue are left to the chip, which already says them. */
export function catchupWorkWord(status: CatchUpStatus): string | null {
  return status === "PENDING" ? "Not started" : status === "IN_PROGRESS" ? "In progress" : null;
}
