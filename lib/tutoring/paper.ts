// @featuretrace:tutoring-paper — Paper work rules: accepted file types, size, private storage path, QR tag, marks, who may see it.
// Layer: domain
// Data flow: paper-work routes → sniffPaperType/parsePaperTag/paperFilePath/validateMark/paperActor → PaperWork + UPLOAD_DIR (centre-scoped)
// Related: app/api/academic/paper-work/route.ts
//          app/api/academic/paper-work/[id]/route.ts
//          app/api/academic/paper-work/[id]/file/route.ts
// Tests: tests/api/tutoring-paper.test.ts
import path from "node:path";
import { canRunConsole } from "@/lib/tutoring/console";

export const MAX_PAPER_BYTES = 10 * 1024 * 1024;
export const MAX_FEEDBACK_CHARS = 2000;

export interface PaperType {
  mime: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  ext: "jpg" | "png" | "webp" | "pdf";
}

const starts = (b: Buffer, bytes: number[], at = 0): boolean => bytes.every((v, i) => b[at + i] === v);
const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

/** Decide the type from the file's own bytes, never its name or the browser's claim. */
export function sniffPaperType(b: Buffer): PaperType | null {
  if (starts(b, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  if (starts(b, ascii("RIFF")) && starts(b, ascii("WEBP"), 8)) return { mime: "image/webp", ext: "webp" };
  if (starts(b, ascii("%PDF-"))) return { mime: "application/pdf", ext: "pdf" };
  return null;
}

export interface PaperTagParts {
  studentId: string;
  exerciseId: string | null;
  sessionId: string;
}

/** Printed on the worksheet (text + QR): `AE-{studentId}-{exerciseId|none}-{sessionId}`. */
export function paperTag(p: PaperTagParts): string {
  return `AE-${p.studentId}-${p.exerciseId ?? "none"}-${p.sessionId}`;
}

const TAG = /^AE-([a-z0-9]+)-([a-z0-9]+)-([a-z0-9]+)$/;
/** Scanners and phone QR readers may add spaces or change case; ids are lowercase cuids. */
export function parsePaperTag(raw: string): PaperTagParts | null {
  const m = TAG.exec(raw.trim().toLowerCase().replace(/^ae-/, "AE-"));
  if (!m) return null;
  return { studentId: m[1], exerciseId: m[2] === "none" ? null : m[2], sessionId: m[3] };
}

/** Absolute path of a stored file. Keys are `{centreId}/{id}.{ext}`; anything escaping the folder throws. */
export function paperFilePath(uploadDir: string, storageKey: string): string {
  const root = path.resolve(uploadDir, "paper");
  const full = path.resolve(root, storageKey);
  if (!full.startsWith(root + path.sep)) throw new Error(`Bad paper storage key: ${storageKey}`);
  return full;
}

export function uploadDir(): string {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
}

export type MarkResult =
  | { ok: true; value: { score: number; maxScore: number; feedback: string | null } }
  | { ok: false; error: string };

export function validateMark(body: { score?: unknown; maxScore?: unknown; feedback?: unknown }): MarkResult {
  const { score, maxScore, feedback } = body;
  if (typeof maxScore !== "number" || !Number.isFinite(maxScore) || maxScore <= 0) return { ok: false, error: "maxScore must be a positive number" };
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > maxScore) {
    return { ok: false, error: "score must be between 0 and maxScore" };
  }
  if (feedback !== undefined && feedback !== null && (typeof feedback !== "string" || feedback.length > MAX_FEEDBACK_CHARS)) {
    return { ok: false, error: `feedback must be text of at most ${MAX_FEEDBACK_CHARS} characters` };
  }
  return { ok: true, value: { score, maxScore, feedback: typeof feedback === "string" && feedback.trim() ? feedback.trim() : null } };
}

export interface PaperEnrolment {
  centreId: string;
  studentId: string;
  session: { tutorId: string };
  student: { parentId: string | null };
}

/** How the user relates to this student's paper work; null = no access (callers answer 404). */
export function paperActor(
  user: { id: string; role: string; centerId?: string | null },
  e: PaperEnrolment,
): "staff" | "student" | "parent" | null {
  if (canRunConsole(user, { tutorId: e.session.tutorId, centreId: e.centreId })) return "staff";
  // Assessors mark paper work for their own centre (redesign Phase 5).
  if (user.role === "ASSESSOR" && user.centerId === e.centreId) return "staff";
  if (user.role === "STUDENT" && user.id === e.studentId) return "student";
  if (user.role === "PARENT" && e.student.parentId === user.id) return "parent";
  return null;
}

/** Select for the enrolment checks above, shared by the routes. */
export const PAPER_ENROLMENT_SELECT = {
  id: true,
  centreId: true,
  studentId: true,
  sessionId: true,
  endedAt: true,
  session: { select: { tutorId: true, status: true } },
  student: { select: { parentId: true } },
} as const;
