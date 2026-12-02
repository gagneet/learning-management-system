// @featuretrace:catchup-sla — SLA chip for a catch-up package: completed / overdue / not started in 48 h / due soon / on time.
// Layer: domain
// Data flow: tutor catch-ups page → catchupSla(package, now) → chip (global)
// Related: lib/catchups.ts (due = session start + 7 days, SLA = start + 48 h)
//          app/dashboard/tutor/catchups/page.tsx
// Tests: tests/api/catchup-sla.test.ts
import type { CatchUpStatus } from "@prisma/client";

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

export function catchupSla(
  cp: { status: CatchUpStatus; dueDate: Date; slaDueAt: Date | null },
  now: Date,
): { tone: SlaTone; label: string } {
  if (cp.status === "COMPLETED") return { tone: "done", label: "Completed" };
  const left = cp.dueDate.getTime() - now.getTime();
  if (left < 0) {
    const days = Math.floor(-left / DAY);
    return { tone: "overdue", label: days >= 1 ? `Overdue ${days} day${days === 1 ? "" : "s"}` : "Overdue" };
  }
  if (cp.status === "OVERDUE") return { tone: "overdue", label: "Overdue" };
  if (cp.status === "PENDING" && cp.slaDueAt && cp.slaDueAt < now) return { tone: "late", label: "Not started in 48 h" };
  if (left < DAY / 2) return { tone: "soon", label: "Due today" };
  const days = Math.ceil(left / DAY);
  return { tone: days <= 2 ? "soon" : "ok", label: `Due in ${days} day${days === 1 ? "" : "s"}` };
}
