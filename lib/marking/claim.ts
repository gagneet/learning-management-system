// @featuretrace:assessor-queue — Persist a WorkMark so that a release happens at most once (no double write-through).
// Layer: domain
// Data flow: saveMark → persistMark: create (unique kind+itemId) or compare-and-set DRAFT→… ; RELEASED rows are never touched again
// Related: lib/marking/load.ts
// Tests: tests/api/marking-claim.test.ts
import type { MarkKind, MarkStatus } from "@prisma/client";

/** The slice of Prisma this needs (lets the race be tested with a fake). */
export interface MarkDb {
  workMark: {
    findUnique(args: { where: { kind_itemId: { kind: MarkKind; itemId: string } }; select: { id: true; status: true } }): Promise<{ id: string; status: MarkStatus } | null>;
    create(args: { data: Record<string, unknown> & { status: MarkStatus }; select: { id: true } }): Promise<{ id: string }>;
    updateMany(args: { where: { id: string; status: MarkStatus }; data: Record<string, unknown> & { status?: MarkStatus } }): Promise<{ count: number }>;
  };
}

const isUnique = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";

/**
 * Save a draft or release. Returns null when the mark is already released (by this or a concurrent request),
 * so only the one request that actually released it writes the result through to the student's work.
 */
export async function persistMark(
  db: MarkDb,
  input: { key: { kind: MarkKind; itemId: string }; data: Record<string, unknown>; create: Record<string, unknown>; release: boolean },
): Promise<{ markId: string; released: boolean } | null> {
  const status: MarkStatus = input.release ? "RELEASED" : "DRAFT";
  const where = { kind_itemId: input.key };
  const existing = await db.workMark.findUnique({ where, select: { id: true, status: true } });
  if (!existing) {
    try {
      const made = await db.workMark.create({ data: { ...input.create, ...input.key, ...input.data, status }, select: { id: true } });
      return { markId: made.id, released: input.release };
    } catch (e) {
      if (!isUnique(e)) throw e;
      return persistMark(db, input); // created concurrently: take the update path (or stop if it was released)
    }
  }
  if (existing.status === "RELEASED") return null;
  // Compare-and-set: only a row that is still a DRAFT is updated, so two racing releases can't both win.
  const { count } = await db.workMark.updateMany({ where: { id: existing.id, status: "DRAFT" }, data: { ...input.data, status } });
  return count === 1 ? { markId: existing.id, released: input.release } : null;
}
