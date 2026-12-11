// @featuretrace:tutor-note-edit — AUD-ui-4: who may edit or delete a tutor note, and what an edit may carry. Pure, client-safe.
// Layer: domain
// Data flow: PATCH / DELETE /api/v1/tutor-notes/[id] and the student record's Notes tab → canEditNote / canDeleteNote / parseNoteEdit (centre-scoped)
// Related: app/api/v1/tutor-notes/[id]/route.ts, app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx
// Tests: tests/api/tutor-note-edit.test.ts
import type { NoteVisibility, Role } from "@prisma/client";

/** Roles that write notes (POST); only they can be a note's author. */
export const NOTE_WRITERS: readonly Role[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"];
/** Leaders may delete any note in their centre (an inappropriate or misplaced note); they never rewrite one. */
const NOTE_REMOVERS: readonly Role[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"];
export const NOTE_MAX = 5000;

/** Only the author edits: a note says what its tutor wrote. */
export function canEditNote(user: { id: string }, note: { tutorId: string }): boolean {
  return note.tutorId === user.id;
}

export function canDeleteNote(user: { id: string; role: Role }, note: { tutorId: string }): boolean {
  return canEditNote(user, note) || NOTE_REMOVERS.includes(user.role);
}

export type NoteEdit = { content?: string; visibility?: NoteVisibility };

/** The body of an edit: text (trimmed, not empty, at most NOTE_MAX) and/or visibility. */
export function parseNoteEdit(body: unknown): { ok: true; data: NoteEdit } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Nothing to change" };
  const { content, visibility } = body as Record<string, unknown>;
  const data: NoteEdit = {};
  if (content !== undefined) {
    if (typeof content !== "string" || !content.trim()) return { ok: false, error: "Write the note first" };
    if (content.trim().length > NOTE_MAX) return { ok: false, error: `A note can be at most ${NOTE_MAX} characters` };
    data.content = content.trim();
  }
  if (visibility !== undefined) {
    if (visibility !== "INTERNAL" && visibility !== "EXTERNAL") return { ok: false, error: "Visibility must be INTERNAL or EXTERNAL" };
    data.visibility = visibility;
  }
  if (data.content === undefined && data.visibility === undefined) return { ok: false, error: "Nothing to change" };
  return { ok: true, data };
}
