// @featuretrace:marking-ownership — Who marks each queued item (WF-11 simple rule), who may mark it, and when a draft holds it.
// Layer: domain
// Data flow: lib/marking/ownership-db.ts + load.ts + tutor-load.ts (centre-scoped rows) → markOwner / roleMayMark / claimHolder → queues and routes
// Related: lib/marking/ownership-db.ts
//          lib/marking/load.ts
//          lib/marking/tutor-load.ts
// Tests: tests/api/marking-ownership.test.ts
// Pure (no prisma): imported by client components.
import type { MarkKind } from "@prisma/client";

export type MarkOwner = "TUTOR" | "ASSESSOR";

export const OWNER_LABEL: Record<MarkOwner, string> = { TUTOR: "Tutor checks", ASSESSOR: "Assessor marks" };
export const OWNER_ERROR: Record<MarkOwner, string> = {
  TUTOR: "The tutor checks this work.",
  ASSESSOR: "An assessor marks this work at your centre.",
};

/** A draft WorkMark: whoever opened (or started marking) the item. */
export interface Claim {
  markerId: string;
  markerName: string;
  markerRole: string;
  /** OPS-10: the draft was sent to moderation (a second marker is wanted). */
  moderation?: boolean;
}

const LEADERS: readonly string[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"];

/**
 * The simple rule: a centre with no assessor sends everything to the tutor; otherwise paper, promotion tests and anything
 * flagged for moderation go to the assessor, and online lessons and homework (auto-marked) to the tutor for a check.
 */
export function markOwner(item: { kind: MarkKind; flagged: boolean }, centreHasAssessor: boolean): MarkOwner {
  if (!centreHasAssessor) return "TUTOR";
  if (item.kind === "PAPER" || item.kind === "PROMOTION" || item.flagged) return "ASSESSOR";
  return "TUTOR";
}

/** The owner role marks; centre leaders may mark either. */
export function roleMayMark(role: string, owner: MarkOwner): boolean {
  if (LEADERS.includes(role)) return true;
  return owner === "TUTOR" ? role === "TEACHER" : role === "ASSESSOR";
}

/** Assessor queue: an assessor sees the assessor's items; leaders see everything (with the owner shown). */
export const visibleTo = (role: string, owner: MarkOwner): boolean => roleMayMark(role, owner);

/** Opening an item claims it only for the owning role; leaders claim when they save a draft or release. */
export const claimsOnOpen = (role: string, owner: MarkOwner): boolean => (owner === "TUTOR" ? role === "TEACHER" : role === "ASSESSOR");

/**
 * The claim that keeps `viewerId` out, or null. A draft by someone whose role can no longer mark the item (it was
 * reassigned, e.g. the centre gained an assessor) holds nothing: the new owner takes it over on opening. OPS-10: nor
 * does a draft sent to moderation, which asks for a second marker.
 */
export function claimHolder(claim: Claim | null, owner: MarkOwner, viewerId: string): Claim | null {
  if (!claim || claim.markerId === viewerId || claim.moderation) return null;
  return roleMayMark(claim.markerRole, owner) ? claim : null;
}

export const beingMarkedBy = (c: Pick<Claim, "markerName">): string => `Being marked by ${c.markerName}`;
