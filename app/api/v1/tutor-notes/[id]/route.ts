// @featuretrace:tutor-student-scope — One note: staff outside studentReadWhere get 404 (AUD-logic-3).
// Layer: router
// Data flow: GET /api/v1/tutor-notes/[id] → canReadStudent → TutorNote (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
// @featuretrace:tutor-note-edit — PATCH: the author edits; DELETE: the author or a centre leader; same centre, canReadStudent
// (404 otherwise); audited with the client IP, note text never copied (AUD-ui-4).
// Layer: router
// Data flow: Notes tab → PATCH / DELETE /api/v1/tutor-notes/[id] → canEditNote / canDeleteNote → TutorNote + AuditLog (centre-scoped)
// Related: lib/tutor-notes.ts
// Tests: tests/api/tutor-note-edit.test.ts
import type { Session } from "next-auth";
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditUpdate, auditDelete } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { canReadStudent } from "@/lib/tutor-student-access";
import { canDeleteNote, canEditNote, NOTE_WRITERS, parseNoteEdit } from "@/lib/tutor-notes";

// GET /api/v1/tutor-notes/:id - Get specific tutor note
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: noteId } = await params;

  try {
    const note = await prisma.tutorNote.findUnique({
      where: { id: noteId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            centerId: true,
            parentId: true,
          },
        },
        tutor: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        enrollment: {
          select: {
            id: true,
            session: {
              select: {
                id: true,
                title: true,
                startTime: true,
                sessionMode: true,
              },
            },
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });

    if (!note) {
      return NextResponse.json(
        { success: false, error: "Note not found" },
        { status: 404 }
      );
    }

    // Authorization
    if (user.role === "PARENT") {
      // Parents can only see EXTERNAL notes for their children
      if (
        note.visibility !== "EXTERNAL" ||
        note.student.parentId !== user.id
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (user.role === "STUDENT") {
      // Students can only see EXTERNAL notes about themselves
      if (note.visibility !== "EXTERNAL" || note.studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (user.role !== "SUPER_ADMIN") {
      // Teachers, supervisors, admins - check center access
      if (note.student.centerId !== user.centerId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      // AUD-logic-3: another tutor's student, while the centre keeps tutors to their own → as if there were no note.
      if (!(await canReadStudent(user, note.studentId))) {
        return NextResponse.json({ success: false, error: "Note not found" }, { status: 404 });
      }
    }

    return NextResponse.json({
      success: true,
      data: note,
    });
  } catch (error) {
    console.error("Error fetching tutor note:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch tutor note" },
      { status: 500 }
    );
  }
}

type Changer = Session["user"];

/**
 * The note a staff member may change, or the answer to give: 404 when it doesn't exist, is in another centre, or its
 * student is outside what the user may read (canReadStudent), so ids can't be probed.
 */
async function noteToChange(user: Changer, noteId: string) {
  const note = await prisma.tutorNote.findUnique({
    where: { id: noteId },
    select: { id: true, tutorId: true, studentId: true, visibility: true, content: true, createdAt: true, student: { select: { centerId: true } } },
  });
  const notFound = NextResponse.json({ success: false, error: "Note not found" }, { status: 404 });
  if (!note) return { error: notFound };
  if (user.role !== "SUPER_ADMIN" && note.student.centerId !== user.centerId) return { error: notFound };
  if (!(await canReadStudent(user, note.studentId))) return { error: notFound };
  return { note };
}

// PATCH /api/v1/tutor-notes/:id — the author edits the text and/or who sees it (AUD-ui-4). A shared note shows the new
// text to the family; a session report keeps its own copy (SessionReport.familyNote), so a released report never changes.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!NOTE_WRITERS.includes(user.role as Role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id: noteId } = await params;

  try {
    const parsed = parseNoteEdit(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });

    const found = await noteToChange(user, noteId);
    if (!found.note) return found.error;
    const existing = found.note;
    if (!canEditNote(user, existing)) {
      return NextResponse.json({ success: false, error: "Only the tutor who wrote this note can edit it" }, { status: 403 });
    }

    const note = await prisma.tutorNote.update({ where: { id: noteId }, data: parsed.data });

    // Note text is never copied into the audit trail (TC-10): its length and visibility, before and after.
    await auditUpdate(user.id, user.name ?? "", user.role as Role, "TutorNote", noteId,
      { visibility: existing.visibility, length: existing.content.length },
      { visibility: note.visibility, length: note.content.length, contentEdited: parsed.data.content !== undefined },
      existing.student.centerId ?? "PLATFORM", clientIp(request));

    return NextResponse.json({ success: true, data: note });
  } catch (error) {
    console.error("Error updating tutor note:", error);
    return NextResponse.json({ success: false, error: "Failed to update tutor note" }, { status: 500 });
  }
}

// DELETE /api/v1/tutor-notes/:id — the author, or a centre admin or supervisor, deletes the note; it leaves the family's
// view at once. Released session reports are untouched (their own copy).
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!NOTE_WRITERS.includes(user.role as Role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id: noteId } = await params;

  try {
    const found = await noteToChange(user, noteId);
    if (!found.note) return found.error;
    const existing = found.note;
    if (!canDeleteNote({ id: user.id, role: user.role as Role }, existing)) {
      return NextResponse.json({ success: false, error: "Only the tutor who wrote this note, or a centre leader, can delete it" }, { status: 403 });
    }

    await prisma.tutorNote.delete({ where: { id: noteId } });
    await auditDelete(user.id, user.name ?? "", user.role as Role, "TutorNote", noteId,
      { studentId: existing.studentId, tutorId: existing.tutorId, visibility: existing.visibility, createdAt: existing.createdAt },
      existing.student.centerId ?? "PLATFORM", clientIp(request));

    return NextResponse.json({ success: true, message: "Note deleted" });
  } catch (error) {
    console.error("Error deleting tutor note:", error);
    return NextResponse.json({ success: false, error: "Failed to delete tutor note" }, { status: 500 });
  }
}
