// @featuretrace:assessor-queue — DB side of the queue: gather markable work across four sources, save drafts, release marks.
// Layer: domain
// Data flow: PaperWork (unmarked) + HomeworkAssignment (SUBMITTED) + AgeLessonCompletion (SUBMITTED) + AgePromotionAttempt (submitted, ungraded)
//            → QueueItem[] filtered to what the viewer may mark (visibleTo); saveMark → WorkMark (draft/released) → on release, write through to the source record (centre-scoped; the route audits)
// Related: lib/marking/queue.ts
//          lib/marking/rubrics.ts
//          lib/academic/lesson-progress.ts
//          lib/academic/promotion-attempt-db.ts
//          app/api/v1/marking-queue/route.ts
//          app/api/v1/marking-queue/marks/route.ts
import type { MarkKind, Prisma, PromotionOutcome } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordWork } from "@/lib/tutoring/work-record";
import { refreshLessonProgress } from "@/lib/academic/lesson-progress";
import { payLessonMastery } from "@/lib/rewards/mastery";
import { awardBadgesFor } from "@/lib/rewards/badges";
import { settlePaperAttempt } from "@/lib/academic/promotion-attempt-db";
import { lessonStrand, rubricFor, RUBRIC_MAX, validateRubricMark, type Criterion } from "./rubrics";
import { persistMark, type MarkDb } from "./claim";
import { sortQueue, type QueueItem, type Turnaround } from "./queue";
import { claimHolder, claimsOnOpen, markOwner, roleMayMark, visibleTo, type Claim, type MarkOwner } from "./ownership";
import { centreHasAssessor, markBlock } from "./ownership-db";
import { ATTEMPT_SELECT, lessonWork, toWork } from "./tutor-load";

const titleCase = (s: string | null | undefined) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : null);

export interface QueueDraft {
  scores: (number | null)[];
  feedback: string;
  moderation: boolean;
}

export type QueueRow = QueueItem & { draft: QueueDraft | null; owner: MarkOwner; claim: Claim | null };

/** What the assessor page sends the client for one row: owner shown, who holds it, whether this user may mark it. */
export type QueueRowView = Omit<QueueRow, "submittedAt" | "claim"> & {
  submittedAt: string;
  criteria: Criterion[];
  heldBy: string | null;
  canMark: boolean;
  claimOnOpen: boolean;
};

export function queueRowView(i: QueueRow, user: { id: string; role: string }): QueueRowView {
  const { claim, ...row } = i;
  return {
    ...row,
    submittedAt: i.submittedAt.toISOString(),
    criteria: rubricFor(i.subject, i.strand),
    heldBy: claimHolder(claim, i.owner, user.id)?.markerName ?? null,
    canMark: roleMayMark(user.role, i.owner),
    claimOnOpen: claimsOnOpen(user.role, i.owner) && claim?.markerId !== user.id,
  };
}

/**
 * What this viewer may mark in one centre, oldest first, with any saved draft. R2-11: the WF-11 owner filter lives here so
 * the queue, the promotion tests page, the API and the turnaround tile always count the same items.
 */
export async function loadQueue(centreId: string, viewerRole: string): Promise<QueueRow[]> {
  const [papers, homework, lessons, tests] = await Promise.all([
    prisma.paperWork.findMany({
      where: { centreId, markedAt: null },
      select: {
        id: true, createdAt: true, mimeType: true, studentId: true,
        student: { select: { name: true } },
        exercise: { select: { title: true } },
        planItem: { select: { title: true } },
        enrollment: { select: { session: { select: { title: true, tutor: { select: { name: true } } } } } },
      },
      take: 200,
    }),
    prisma.homeworkAssignment.findMany({
      where: { centreId, status: "SUBMITTED" },
      select: {
        id: true, submittedAt: true, updatedAt: true, studentId: true, totalScore: true, totalMaxScore: true, dueDate: true,
        student: { select: { name: true } },
        exercise: { select: { title: true } },
        assignedBy: { select: { name: true } },
        attempts: { where: { status: { not: "IN_PROGRESS" } }, select: ATTEMPT_SELECT, orderBy: { startedAt: "desc" } },
      },
      take: 200,
    }),
    prisma.ageLessonCompletion.findMany({
      where: { centreId, status: "SUBMITTED" },
      select: {
        id: true, completedAt: true, updatedAt: true, studentId: true, lessonId: true, score: true, maxScore: true,
        student: { select: { name: true } },
        lesson: { select: { title: true, subject: true, lessonNumber: true, strandArea: true } },
        placement: { select: { currentAge: { select: { displayLabel: true } }, placedBy: { select: { name: true } } } },
      },
      take: 200,
    }),
    prisma.agePromotionAttempt.findMany({
      where: { centreId, outcome: "PENDING", submittedAt: { not: null }, gradedAt: null },
      select: {
        id: true, submittedAt: true, studentId: true, score: true,
        student: { select: { name: true } },
        promotionTest: { select: { title: true, subject: true, totalMarks: true } },
        placement: { select: { currentAge: { select: { displayLabel: true } }, placedBy: { select: { name: true } } } },
      },
      take: 200,
    }),
  ]);
  const [work, hasAssessor] = await Promise.all([lessonWork(lessons), centreHasAssessor(centreId)]);

  const items: QueueItem[] = [
    ...papers.map((p): QueueItem => ({
      kind: "PAPER", id: p.id, type: "Paper", studentId: p.studentId, studentName: p.student.name ?? "Student",
      title: p.exercise?.title ?? p.planItem?.title ?? "Paper work", meta: p.enrollment.session.title, subject: null,
      submittedAt: p.createdAt, tutorName: p.enrollment.session.tutor?.name ?? null,
      fileUrl: `/api/academic/paper-work/${p.id}/file`, fileMime: p.mimeType,
    })),
    ...homework.map((h): QueueItem => ({
      kind: "HOMEWORK", id: h.id, type: "Online", studentId: h.studentId, studentName: h.student.name ?? "Student",
      title: h.exercise.title, meta: "Homework", subject: null,
      submittedAt: h.submittedAt ?? h.updatedAt, tutorName: h.assignedBy.name ?? null,
      autoScore: h.totalScore !== null && h.totalMaxScore > 0 ? { score: h.totalScore, max: h.totalMaxScore } : null,
      work: h.attempts.map(toWork),
    })),
    ...lessons.map((l): QueueItem => ({
      kind: "LESSON", id: l.id, type: "Online", studentId: l.studentId, studentName: l.student.name ?? "Student",
      title: l.lesson.title, meta: `${titleCase(l.lesson.subject)} · ${l.placement.currentAge.displayLabel} · Lesson ${l.lesson.lessonNumber}`,
      subject: l.lesson.subject, strand: lessonStrand(l.lesson), submittedAt: l.completedAt ?? l.updatedAt, tutorName: l.placement.placedBy.name ?? null,
      autoScore: l.score !== null && (l.maxScore ?? 0) > 0 ? { score: l.score, max: l.maxScore ?? 100 } : null,
      work: work.get(`${l.studentId}:${l.lessonId}`) ?? [],
    })),
    ...tests.map((t): QueueItem => ({
      kind: "PROMOTION", id: t.id, type: "Test", studentId: t.studentId, studentName: t.student.name ?? "Student",
      title: `Promotion test: ${t.promotionTest.title}`, meta: `${titleCase(t.promotionTest.subject)} · ${t.placement.currentAge.displayLabel}`,
      subject: t.promotionTest.subject, submittedAt: t.submittedAt as Date, tutorName: t.placement.placedBy.name ?? null,
      autoScore: t.score !== null ? { score: t.score, max: t.promotionTest.totalMarks } : null,
    })),
  ];

  const drafts = await prisma.workMark.findMany({
    where: { centreId, status: "DRAFT", itemId: { in: items.map((i) => i.id) } },
    select: { kind: true, itemId: true, rubric: true, feedback: true, moderation: true, markerId: true, marker: { select: { name: true, role: true } } },
  });
  const draftOf = new Map(drafts.map((d) => [`${d.kind}:${d.itemId}`, d]));
  return sortQueue(items).map((i): QueueRow => {
    const d = draftOf.get(`${i.kind}:${i.id}`);
    const rubric = (d?.rubric ?? []) as { score: number | null }[];
    return {
      ...i,
      draft: d ? { scores: rubric.map((r) => r.score), feedback: d.feedback ?? "", moderation: d.moderation } : null,
      owner: markOwner({ kind: i.kind, flagged: d?.moderation ?? false }, hasAssessor),
      claim: d ? { markerId: d.markerId, markerName: d.marker.name, markerRole: d.marker.role, moderation: d.moderation } : null,
    };
  }).filter((i) => visibleTo(viewerRole, i.owner));
}

/** Turnaround over the last 30 days (centre) and this marker's releases since Monday. */
export async function loadTurnaround(centreId: string, markerId: string, now: Date = new Date()): Promise<Turnaround> {
  const since = new Date(now.getTime() - 30 * 86_400_000);
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const [released, mine] = await Promise.all([
    prisma.workMark.findMany({
      where: { centreId, status: "RELEASED", releasedAt: { gte: since }, submittedAt: { not: null } },
      select: { submittedAt: true, releasedAt: true },
    }),
    prisma.workMark.count({ where: { centreId, markerId, status: "RELEASED", releasedAt: { gte: monday } } }),
  ]);
  return {
    turnaroundHours: released.map((r) => ((r.releasedAt as Date).getTime() - (r.submittedAt as Date).getTime()) / 3_600_000),
    markedThisWeek: mine,
  };
}

export interface SaveMarkInput {
  centreId: string;
  markerId: string;
  /** WF-11: the marker's role, checked against the item's owner. */
  markerRole: string;
  kind: MarkKind;
  itemId: string;
  scores: (number | null)[];
  total: number;
  max: number;
  feedback: string;
  moderation: boolean;
  release: boolean;
}

export type SaveMarkResult =
  | { ok: true; markId: string; released: boolean; total: number; max: number; outcome?: PromotionOutcome }
  | { ok: false; reason: "not_found" | "already_marked" }
  | { ok: false; reason: "invalid" | "not_owner" | "claimed"; error: string };

export interface Source {
  studentId: string;
  submittedAt: Date | null;
  subject: string | null;
  strand: string | null;
  /** Auto-marked score already recorded (WF-11: the rubric is then optional). */
  auto: { score: number; max: number } | null;
  done: boolean;
}

/** The queued item, if it is in this centre (null = not found → 404, never reveal other centres' work). */
export async function findSource(kind: MarkKind, id: string, centreId: string): Promise<Source | null> {
  switch (kind) {
    case "PAPER": {
      const p = await prisma.paperWork.findFirst({ where: { id, centreId }, select: { studentId: true, createdAt: true, markedAt: true } });
      return p && { studentId: p.studentId, submittedAt: p.createdAt, subject: null, strand: null, auto: null, done: p.markedAt !== null };
    }
    case "HOMEWORK": {
      const h = await prisma.homeworkAssignment.findFirst({ where: { id, centreId }, select: { studentId: true, submittedAt: true, status: true, totalScore: true, totalMaxScore: true } });
      return h && {
        studentId: h.studentId, submittedAt: h.submittedAt, subject: null, strand: null, done: h.status !== "SUBMITTED",
        auto: h.totalScore !== null && h.totalMaxScore > 0 ? { score: h.totalScore, max: h.totalMaxScore } : null,
      };
    }
    case "LESSON": {
      const l = await prisma.ageLessonCompletion.findFirst({
        where: { id, centreId },
        select: { studentId: true, completedAt: true, status: true, score: true, maxScore: true, lesson: { select: { subject: true, strandArea: true, title: true } } },
      });
      return l && {
        studentId: l.studentId, submittedAt: l.completedAt, subject: l.lesson.subject, strand: lessonStrand(l.lesson), done: l.status !== "SUBMITTED",
        auto: l.score !== null && (l.maxScore ?? 0) > 0 ? { score: l.score, max: l.maxScore ?? 100 } : null,
      };
    }
    case "PROMOTION": {
      const t = await prisma.agePromotionAttempt.findFirst({
        where: { id, centreId },
        select: { studentId: true, submittedAt: true, gradedAt: true, score: true, promotionTest: { select: { subject: true, totalMarks: true } } },
      });
      return t && {
        studentId: t.studentId, submittedAt: t.submittedAt, subject: t.promotionTest.subject, strand: null, done: t.gradedAt !== null,
        auto: t.score !== null && t.promotionTest.totalMarks > 0 ? { score: t.score, max: t.promotionTest.totalMarks } : null,
      };
    }
  }
}

/** Save a draft, or release: store the rubric mark and write the result through to the source record. The caller audits. */
export async function saveMark(input: SaveMarkInput): Promise<SaveMarkResult> {
  const src = await findSource(input.kind, input.itemId, input.centreId);
  if (!src) return { ok: false, reason: "not_found" };
  if (src.done) return { ok: false, reason: "already_marked" };
  // WF-11: only the owner role (or a centre leader) marks it, and not while someone else's draft holds it.
  const block = await markBlock({ id: input.markerId, role: input.markerRole }, input.kind, input.itemId, input.centreId);
  if (block) return { ok: false, reason: block.status === 403 ? "not_owner" : "claimed", error: block.error };

  // The rubric comes from the work's own strand or subject, never the request (review on #89).
  const criteria = rubricFor(src.subject, src.strand).map((c) => c.name);
  const checked = validateRubricMark({ scores: input.scores, feedback: input.feedback, criteria, release: input.release, auto: src.auto });
  if (!checked.ok) return { ok: false, reason: "invalid", error: checked.error };
  const rubric = criteria.map((criterion, i) => ({ criterion, score: checked.value.scores[i] ?? null, max: RUBRIC_MAX })) as Prisma.InputJsonValue;
  const now = new Date();
  const saved = await persistMark(prisma as unknown as MarkDb, {
    key: { kind: input.kind, itemId: input.itemId },
    data: {
      rubric, total: checked.value.total, maxTotal: checked.value.max, feedback: checked.value.feedback || null, moderation: input.moderation,
      markerId: input.markerId, releasedAt: input.release ? now : null,
    },
    create: { centreId: input.centreId, studentId: src.studentId, submittedAt: src.submittedAt },
    release: input.release,
  });
  // Already released (possibly by a concurrent request): nothing is written through twice.
  if (!saved) return { ok: false, reason: "already_marked" };
  const mark = { id: saved.markId };
  input = { ...input, total: checked.value.total, max: checked.value.max, feedback: checked.value.feedback };

  if (input.release) {
    const pct = input.max > 0 ? Math.round((input.total / input.max) * 1000) / 10 : null;
    switch (input.kind) {
      case "PAPER": {
        const p = await prisma.paperWork.update({
          where: { id: input.itemId },
          data: { score: input.total, maxScore: input.max, feedback: input.feedback, markedById: input.markerId, markedAt: now },
          select: { enrollmentId: true },
        });
        await recordWork(prisma, { enrollmentId: p.enrollmentId, type: "PAPER_MARKED", activityId: input.itemId, details: { score: input.total, maxScore: input.max } });
        break;
      }
      case "HOMEWORK":
        await prisma.homeworkAssignment.update({
          where: { id: input.itemId },
          data: { status: "GRADED", feedback: input.feedback, gradedById: input.markerId, gradedAt: now },
        });
        break;
      case "LESSON": {
        const l = await prisma.ageLessonCompletion.update({
          where: { id: input.itemId },
          data: { status: "MARKED", score: input.total, maxScore: input.max, percentageScore: pct, feedback: input.feedback, gradedById: input.markerId, gradedAt: now },
          select: { lesson: { select: { title: true } }, placement: { select: { id: true, studentId: true, centreId: true, subject: true, readyForPromotion: true, currentAgeId: true } } },
        });
        await refreshLessonProgress(l.placement);
        await payLessonMastery({ studentId: l.placement.studentId, centreId: input.centreId, completionId: input.itemId, percentage: pct, title: l.lesson.title });
        // R2-6: a re-release after moderation may lower the mark; a badge already earned is kept (decision 2026-12-09).
        await awardBadgesFor(l.placement.studentId, input.centreId);
        break;
      }
      case "PROMOTION": {
        // AUD-logic-2: the released mark decides the Level Test (pass mark) and promotes on a pass, as an online test does.
        const settled = await settlePaperAttempt({
          attemptId: input.itemId, centreId: input.centreId, markerId: input.markerId, total: input.total, max: input.max, feedback: input.feedback,
        });
        if (!settled) return { ok: false, reason: "already_marked" };
        return { ok: true, markId: mark.id, released: true, total: input.total, max: input.max, outcome: settled.outcome };
      }
    }
  }

  return { ok: true, markId: mark.id, released: input.release, total: input.total, max: input.max };
}

// @featuretrace:assessor-moderation — Marks flagged for moderation (draft or released), newest first, with the student, marker and item title.
// Layer: domain
export interface ModerationRow {
  id: string;
  kind: MarkKind;
  itemId: string;
  studentName: string;
  markerName: string;
  title: string;
  rubric: Prisma.JsonValue;
  total: number | null;
  maxTotal: number | null;
  feedback: string | null;
  status: "DRAFT" | "RELEASED";
  submittedAt: Date | null;
  releasedAt: Date | null;
  updatedAt: Date;
}

const KIND_NOUN: Record<MarkKind, string> = { PAPER: "Paper work", HOMEWORK: "Homework", LESSON: "Level lesson", PROMOTION: "Promotion test" };

export async function loadModeration(centreId: string): Promise<ModerationRow[]> {
  const marks = await prisma.workMark.findMany({
    where: { centreId, moderation: true },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true, kind: true, itemId: true, studentId: true, rubric: true, total: true, maxTotal: true, feedback: true,
      status: true, submittedAt: true, releasedAt: true, updatedAt: true, marker: { select: { name: true } },
    },
  });
  const ids = (k: MarkKind) => marks.filter((m) => m.kind === k).map((m) => m.itemId);
  const [students, papers, homework, lessons, tests] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: [...new Set(marks.map((m) => m.studentId))] }, centerId: centreId }, select: { id: true, name: true } }),
    prisma.paperWork.findMany({ where: { id: { in: ids("PAPER") }, centreId }, select: { id: true, exercise: { select: { title: true } }, planItem: { select: { title: true } } } }),
    prisma.homeworkAssignment.findMany({ where: { id: { in: ids("HOMEWORK") }, centreId }, select: { id: true, exercise: { select: { title: true } } } }),
    prisma.ageLessonCompletion.findMany({ where: { id: { in: ids("LESSON") }, centreId }, select: { id: true, lesson: { select: { title: true } } } }),
    prisma.agePromotionAttempt.findMany({ where: { id: { in: ids("PROMOTION") }, centreId }, select: { id: true, promotionTest: { select: { title: true } } } }),
  ]);
  const title = new Map<string, string>([
    ...papers.map((p) => [p.id, p.exercise?.title ?? p.planItem?.title ?? "Paper work"] as [string, string]),
    ...homework.map((h) => [h.id, h.exercise.title] as [string, string]),
    ...lessons.map((l) => [l.id, l.lesson.title] as [string, string]),
    ...tests.map((t) => [t.id, `Promotion test: ${t.promotionTest.title}`] as [string, string]),
  ]);
  const student = new Map(students.map((s) => [s.id, s.name ?? "Student"]));
  return marks.map((m) => ({
    id: m.id, kind: m.kind, itemId: m.itemId, rubric: m.rubric, total: m.total, maxTotal: m.maxTotal, feedback: m.feedback,
    status: m.status, submittedAt: m.submittedAt, releasedAt: m.releasedAt, updatedAt: m.updatedAt,
    studentName: student.get(m.studentId) ?? "Student", markerName: m.marker.name ?? "Marker",
    title: title.get(m.itemId) ?? KIND_NOUN[m.kind],
  }));
}

// @featuretrace:assessor-turnaround — Released marks for the centre over the last 8 weeks (turnaroundSummary shapes them).
// Layer: domain
export async function loadReleasedMarks(centreId: string, now: Date = new Date()) {
  return prisma.workMark.findMany({
    where: { centreId, status: "RELEASED", releasedAt: { gte: new Date(now.getTime() - 63 * 86_400_000) } },
    select: { submittedAt: true, releasedAt: true, markerId: true },
  });
}
