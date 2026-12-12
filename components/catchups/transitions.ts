import type { CatchUpStatus } from "@prisma/client";

/**
 * Status moves a student may make on their own package. OVERDUE is set by the nightly job. AUD-security-9 (B-L6): a
 * student starts before finishing (no straight jump to Completed, which would earn the on-time badge for no work).
 */
const STUDENT_MOVES: Record<CatchUpStatus, CatchUpStatus[]> = {
  PENDING: ["IN_PROGRESS"],
  IN_PROGRESS: ["COMPLETED"],
  OVERDUE: ["IN_PROGRESS"],
  COMPLETED: [],
};

/** Staff may also close a package that was never started (done on paper, say) and reopen completed work. */
const STAFF_MOVES: Record<CatchUpStatus, CatchUpStatus[]> = {
  PENDING: ["IN_PROGRESS", "COMPLETED"],
  IN_PROGRESS: ["COMPLETED"],
  OVERDUE: ["IN_PROGRESS", "COMPLETED"],
  COMPLETED: ["IN_PROGRESS"],
};

export function allowedCatchUpMoves(from: CatchUpStatus, isStaff: boolean): CatchUpStatus[] {
  return (isStaff ? STAFF_MOVES : STUDENT_MOVES)[from] ?? [];
}

export type CatchUpResource = { id?: string; title?: string; type?: string; url?: string };

/** Resources are stored as an array; older rows used { materials: [...] }. */
export function catchUpResources(raw: unknown): CatchUpResource[] {
  const list = Array.isArray(raw) ? raw : (raw as { materials?: unknown })?.materials;
  return Array.isArray(list) ? (list as CatchUpResource[]) : [];
}
