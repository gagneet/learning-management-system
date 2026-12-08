// @featuretrace:tutoring-paper — Upload a photo/scan of paper work for a student, by enrolment or scanned tag.
// Layer: router
// Data flow: console focus / student workspace / tag upload → POST /api/academic/paper-work → UPLOAD_DIR/paper + PaperWork + recordWork(PAPER_UPLOAD) + audit (centre-scoped)
// Related: lib/tutoring/paper.ts
//          lib/tutoring/work-record.ts
//          components/tutoring/PaperUpload.tsx
// Tests: tests/api/tutoring-paper.test.ts
import { clientIp } from "@/lib/request-ip";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { recordWork } from "@/lib/tutoring/work-record";
import { studentsWithoutConsent } from "@/lib/tutoring/consent";
import { ENDED_FOR_STUDENT } from "@/lib/tutoring/session-end";
import {
  MAX_PAPER_BYTES,
  PAPER_ENROLMENT_SELECT,
  paperActor,
  paperFilePath,
  parsePaperTag,
  sniffPaperType,
  uploadDir,
} from "@/lib/tutoring/paper";

const bad = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return bad("Unauthorized", 401);
  const { user } = session;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof Blob)) return bad("file is required", 400);
  if (file.size > MAX_PAPER_BYTES) return bad("File is larger than 10 MB", 413);

  const field = (k: string): string | null => {
    const v = form.get(k);
    return typeof v === "string" && v.trim() ? v.trim() : null;
  };
  const enrollmentId = field("enrollmentId");
  const tagRaw = field("tag");
  const tag = tagRaw ? parsePaperTag(tagRaw) : null;
  if (!enrollmentId && !tag) return bad(tagRaw ? "That isn't a paper tag" : "enrollmentId or tag is required", 400);

  const enrolment = enrollmentId
    ? await prisma.studentSessionEnrollment.findUnique({ where: { id: enrollmentId }, select: PAPER_ENROLMENT_SELECT })
    : await prisma.studentSessionEnrollment.findFirst({
        where: { studentId: tag!.studentId, sessionId: tag!.sessionId },
        select: PAPER_ENROLMENT_SELECT,
      });
  const actor = enrolment ? paperActor(user, enrolment) : null;
  if (!enrolment || (actor !== "staff" && actor !== "student")) return bad("Student not found in that session", 404);
  if (actor === "student" && enrolment.session.status !== "LIVE") return bad("You can add photos once the session has started", 409);
  if (actor === "student" && enrolment.endedAt) return bad(`${ENDED_FOR_STUDENT} Give your paper to your tutor.`, 409);
  if ((await studentsWithoutConsent(prisma, [enrolment.studentId], "WORK_PHOTOS")).length) {
    return bad(
      actor === "student"
        ? "Please give your paper to your tutor — photos need a parent's permission first."
        : "No photo consent from this student's parent or guardian. Mark the paper by hand, or ask the parent to allow work photos.",
      409,
    );
  }

  let planItemId = field("planItemId");
  let exerciseId = tag?.exerciseId ?? null;
  if (planItemId) {
    const item = await prisma.sessionPlanItem.findUnique({ where: { id: planItemId }, select: { id: true, enrollmentId: true, exerciseId: true } });
    if (!item || item.enrollmentId !== enrolment.id) return bad("That plan item belongs to another student", 400);
    exerciseId = exerciseId ?? item.exerciseId;
  } else {
    planItemId = null;
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniffPaperType(bytes);
  if (!type) return bad("Only JPEG, PNG, WebP or PDF files", 415);

  const storageKey = `${enrolment.centreId}/${randomUUID()}.${type.ext}`;
  const full = paperFilePath(uploadDir(), storageKey);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes, { flag: "wx" });

  // The row is what makes the file reachable; if it can't be saved, remove the file so no
  // student photo is left on disk untracked.
  const paper = await prisma.paperWork.create({
    data: {
      centreId: enrolment.centreId,
      enrollmentId: enrolment.id,
      studentId: enrolment.studentId,
      planItemId,
      exerciseId,
      storageKey,
      mimeType: type.mime,
      sizeBytes: bytes.length,
      uploadedById: user.id,
    },
  }).catch(async (err: unknown) => {
    await unlink(full).catch(() => undefined);
    throw err;
  });
  await recordWork(prisma, { enrollmentId: enrolment.id, type: "PAPER_UPLOAD", activityId: paper.id, details: { mimeType: type.mime } });
  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "CREATE",
    resourceType: "PaperWork",
    resourceId: paper.id,
    afterState: { enrollmentId: enrolment.id, studentId: enrolment.studentId, planItemId, mimeType: type.mime, sizeBytes: bytes.length },
    centreId: enrolment.centreId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json({ id: paper.id }, { status: 201 });
}
