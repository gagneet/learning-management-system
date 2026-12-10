// @featuretrace:marking-ownership — DB side of ownership: does the centre have an assessor, the item's draft, guard a mark, claim on open.
// Layer: domain
// Data flow: claim route / marks route / tutor marking routes → markState (User count + WorkMark) → markBlock | claimItem | releaseClaim (centre-scoped)
// Related: lib/marking/ownership.ts
//          app/api/v1/marking-queue/claim/route.ts
//          app/api/academic/paper-work/[id]/route.ts
//          app/api/academic/homework/[id]/route.ts
//          app/api/v1/student-placements/[id]/lesson-completions/route.ts
// Tests: tests/api/marking-ownership.test.ts
import type { MarkKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { beingMarkedBy, claimHolder, claimsOnOpen, markOwner, OWNER_ERROR, roleMayMark, type Claim, type MarkOwner } from "./ownership";

/** Any ASSESSOR user in the centre (users have no active flag). */
export async function centreHasAssessor(centreId: string): Promise<boolean> {
  return (await prisma.user.count({ where: { centerId: centreId, role: "ASSESSOR" } })) > 0;
}

export interface MarkState {
  owner: MarkOwner;
  claim: Claim | null;
  released: boolean;
}

/** `itemId` null = no record yet (e.g. a lesson marked before it was ever submitted): owner only, no draft to find. */
export async function markState(kind: MarkKind, itemId: string | null, centreId: string): Promise<MarkState> {
  const [hasAssessor, found] = await Promise.all([
    centreHasAssessor(centreId),
    itemId === null ? null : prisma.workMark.findUnique({
      where: { kind_itemId: { kind, itemId } },
      select: { centreId: true, status: true, moderation: true, markerId: true, marker: { select: { name: true, role: true } } },
    }),
  ]);
  const m = found && found.centreId === centreId ? found : null;
  const draft = m?.status === "DRAFT" ? m : null;
  return {
    owner: markOwner({ kind, flagged: draft?.moderation ?? false }, hasAssessor),
    claim: draft && { markerId: draft.markerId, markerName: draft.marker.name, markerRole: draft.marker.role, moderation: draft.moderation },
    released: m?.status === "RELEASED",
  };
}

export type MarkBlock = { status: 403 | 409; error: string; markerName?: string } | null;

/** Why this user may not mark the item now: another role owns it (403) or someone else holds it (409). Null = go ahead. */
export async function markBlock(user: { id: string; role: string }, kind: MarkKind, itemId: string | null, centreId: string): Promise<MarkBlock> {
  return blockFor(user, await markState(kind, itemId, centreId));
}

function blockFor(user: { id: string; role: string }, s: MarkState): MarkBlock {
  if (!roleMayMark(user.role, s.owner)) return { status: 403, error: OWNER_ERROR[s.owner] };
  const held = claimHolder(s.claim, s.owner, user.id);
  return held ? { status: 409, error: `${beingMarkedBy(held)}.`, markerName: held.markerName } : null;
}

const isUnique = (e: unknown): boolean => typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
const TAKEN = "Someone else has just opened this. Reload the queue.";

export type ClaimResult = { ok: true; claimed: boolean } | { ok: false; status: 403 | 409; error: string; markerName?: string };

/** Opening an item: the owner role saves an empty draft (or takes over one whose marker lost the item). The caller audits. */
export async function claimItem(input: {
  user: { id: string; role: string };
  centreId: string;
  kind: MarkKind;
  itemId: string;
  studentId: string;
  submittedAt: Date | null;
}): Promise<ClaimResult> {
  const { user, centreId, kind, itemId } = input;
  const s = await markState(kind, itemId, centreId);
  if (s.released) return { ok: false, status: 409, error: "This work has already been marked." };
  const block = blockFor(user, s);
  if (block) return { ok: false, ...block };
  if (!claimsOnOpen(user.role, s.owner) || s.claim?.markerId === user.id) return { ok: true, claimed: false };
  // OPS-10: a draft sent to moderation stays the first marker's until the second marker saves (saveMark records them).
  // ponytail: no lock between two second markers (last save wins, release is compare-and-set); add a moderatorId if they clash.
  if (s.claim?.moderation) return { ok: true, claimed: false };
  if (s.claim) {
    // Compare-and-set on the old marker, so two new owners opening at once can't both take it.
    const { count } = await prisma.workMark.updateMany({ where: { kind, itemId, status: "DRAFT", markerId: s.claim.markerId }, data: { markerId: user.id } });
    return count === 1 ? { ok: true, claimed: true } : { ok: false, status: 409, error: TAKEN };
  }
  try {
    await prisma.workMark.create({
      data: { centreId, kind, itemId, studentId: input.studentId, submittedAt: input.submittedAt, markerId: user.id, rubric: [], status: "DRAFT" },
      select: { id: true },
    });
    return { ok: true, claimed: true };
  } catch (e) {
    if (isUnique(e)) return { ok: false, status: 409, error: TAKEN };
    throw e;
  }
}

/**
 * OPS-10: the tutor sends their own item to the assessor for a second opinion: a DRAFT WorkMark flagged for moderation,
 * which moves it to the assessor (markOwner) and out of the tutor's queue. The caller checks the item is theirs and that
 * the centre has an assessor, and audits.
 */
export async function flagForModeration(input: {
  user: { id: string; role: string };
  centreId: string;
  kind: MarkKind;
  itemId: string;
  studentId: string;
  submittedAt: Date | null;
}): Promise<ClaimResult> {
  const { user, centreId, kind, itemId } = input;
  const s = await markState(kind, itemId, centreId);
  if (s.released) return { ok: false, status: 409, error: "This work has already been marked." };
  const block = blockFor(user, s);
  if (block) return { ok: false, ...block };
  if (s.claim) {
    const { count } = await prisma.workMark.updateMany({ where: { kind, itemId, status: "DRAFT" }, data: { moderation: true, markerId: user.id } });
    return count === 1 ? { ok: true, claimed: true } : { ok: false, status: 409, error: TAKEN };
  }
  try {
    await prisma.workMark.create({
      data: { centreId, kind, itemId, studentId: input.studentId, submittedAt: input.submittedAt, markerId: user.id, rubric: [], status: "DRAFT", moderation: true },
      select: { id: true },
    });
    return { ok: true, claimed: true };
  } catch (e) {
    if (isUnique(e)) return { ok: false, status: 409, error: TAKEN };
    throw e;
  }
}

/** The tutor marked it through their own route: drop the draft that held it (the source record is the result). */
export async function releaseClaim(kind: MarkKind, itemId: string): Promise<void> {
  await prisma.workMark.deleteMany({ where: { kind, itemId, status: "DRAFT" } });
}
