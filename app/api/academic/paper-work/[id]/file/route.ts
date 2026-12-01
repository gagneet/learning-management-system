// @featuretrace:tutoring-paper — Serves a stored paper-work file only to staff of the session, the student and their parent.
// Layer: router
// Data flow: <img>/<a> → GET /api/academic/paper-work/[id]/file → paperActor → UPLOAD_DIR/paper/{storageKey} (centre-scoped)
// Related: lib/tutoring/paper.ts
// Tests: tests/api/tutoring-paper.test.ts
import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PAPER_ENROLMENT_SELECT, paperActor, paperFilePath, uploadDir } from "@/lib/tutoring/paper";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const paper = await prisma.paperWork.findUnique({
    where: { id },
    select: { storageKey: true, mimeType: true, enrollment: { select: PAPER_ENROLMENT_SELECT } },
  });
  if (!paper || !paperActor(session.user, paper.enrollment)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const bytes = await readFile(paperFilePath(uploadDir(), paper.storageKey)).catch(() => null);
  if (!bytes) return NextResponse.json({ error: "File missing" }, { status: 404 });
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": paper.mimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
