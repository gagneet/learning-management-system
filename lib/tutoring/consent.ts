// @featuretrace:tutoring-consent — Whether a guardian's consent is in force, and who blocks a recording or a work photo.
// Layer: domain
// Data flow: video create/token, video page, paper-work upload, /api/v1/consents → GuardianConsent (centre-scoped)
// Related: app/api/v1/consents/route.ts
//          app/api/sessions/[id]/video/create/route.ts
//          app/api/academic/paper-work/route.ts
//          app/dashboard/parent/page.tsx (R2-5c: childrenAwaitingConsent, the first-sign-in card)
// Tests: tests/api/tutoring-consent.test.ts
import type { ConsentKind, Prisma, PrismaClient } from "@prisma/client";

/** Bump when the consent wording changes: older consents stop counting and parents are asked again. */
export const CONSENT_POLICY_VERSION = "2026-12";
export const CONSENT_KINDS = ["RECORDING", "WORK_PHOTOS"] as const satisfies readonly ConsentKind[];

export const CONSENT_TEXT: Record<ConsentKind, { title: string; body: string }> = {
  RECORDING: {
    title: "Session recordings",
    body: "Online sessions your child is in may be video recorded so they can rewatch the lesson. Recordings are kept by the centre and only shown to your family and centre staff.",
  },
  WORK_PHOTOS: {
    title: "Photos of written work",
    body: "Tutors may photograph your child's worksheets so the work can be marked and kept in their record. Photos are private to your family and centre staff.",
  },
};

export function activeConsentWhere(kind: ConsentKind): Prisma.GuardianConsentWhereInput {
  return { kind, granted: true, withdrawnAt: null, policyVersion: CONSENT_POLICY_VERSION };
}

type Db = Pick<PrismaClient, "guardianConsent">;

/** The ids from `studentIds` with no consent of this kind in force (keeps input order). */
export async function studentsWithoutConsent(db: Db, studentIds: string[], kind: ConsentKind): Promise<string[]> {
  if (studentIds.length === 0) return [];
  const rows = await db.guardianConsent.findMany({
    where: { studentId: { in: studentIds }, ...activeConsentWhere(kind) },
    select: { studentId: true },
  });
  const ok = new Set(rows.map((r) => r.studentId));
  return studentIds.filter((id) => !ok.has(id));
}

/** Enrolled students without RECORDING consent; an empty list means the session may be recorded. */
export async function recordingBlockers(
  db: Db,
  enrolments: { student: { id: string; name: string | null } }[],
): Promise<{ id: string; name: string }[]> {
  const missing = new Set(await studentsWithoutConsent(db, enrolments.map((e) => e.student.id), "RECORDING"));
  return enrolments.filter((e) => missing.has(e.student.id)).map((e) => ({ id: e.student.id, name: e.student.name ?? "Student" }));
}

/**
 * R2-5c: the ids from `studentIds` with no decision yet (granted or refused, current policy) for a kind the Permissions page
 * asks. The parent home shows "Before your child's first session…" until none are left.
 */
export async function childrenAwaitingConsent(db: Db, studentIds: string[]): Promise<string[]> {
  if (studentIds.length === 0) return [];
  const rows = await db.guardianConsent.findMany({
    where: { studentId: { in: studentIds }, kind: { in: [...CONSENT_KINDS] }, policyVersion: CONSENT_POLICY_VERSION },
    select: { studentId: true, kind: true },
  });
  const decided = new Set(rows.map((r) => `${r.studentId}:${r.kind}`));
  return studentIds.filter((id) => CONSENT_KINDS.some((k) => !decided.has(`${id}:${k}`)));
}
