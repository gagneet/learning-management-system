// @featuretrace:tutor-marking — DB side of the tutor's marking queue: submitted lessons, unmarked paper and submitted homework, plus students to check on.
// Layer: domain
// Data flow: tutor (centre-scoped) + ?q → AgeLessonCompletion · PaperWork · HomeworkAssignment (+ attempts → reviewAnswers) → TutorMarkRow[]
// Related: lib/marking/tutor-queue.ts
//          app/dashboard/tutor/marking/page.tsx
//          app/dashboard/tutor/homework/[id]/page.tsx
// @featuretrace:centre-time — Homework due dates in the centre zone; returns the zone for the queue's hand-in times.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { escapeLike } from "@/lib/list-params";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { reviewAnswers } from "@/lib/exercises";
import type { AttemptWork } from "@/components/exercises/AttemptReview";
import { SLA_HOURS } from "./queue";
import { sortTutorQueue, type TutorMarkRow } from "./tutor-queue";

/** A work queue: oldest first; the totals say how much more is waiting. */
export const MARKING_CAP = 50;

const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

/** learningObjectives is JSON: [{objective}] or [string]. */
export function lessonObjectives(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((o) => (typeof o === "string" ? o : typeof o === "object" && o && "objective" in o ? String((o as { objective: unknown }).objective) : ""))
    .filter(Boolean);
}

const ATTEMPT_SELECT = {
  id: true, status: true, score: true, maxScore: true, submittedAt: true, answers: true,
  exercise: { select: { title: true, exerciseType: true, questions: true, expectedAnswers: true } },
} satisfies Prisma.ExerciseAttemptSelect;
type AttemptRow = Prisma.ExerciseAttemptGetPayload<{ select: typeof ATTEMPT_SELECT }>;

const toWork = (a: AttemptRow): AttemptWork => ({
  id: a.id,
  exerciseTitle: a.exercise.title,
  score: a.score,
  maxScore: a.maxScore,
  submittedAt: a.submittedAt?.toISOString() ?? null,
  review: reviewAnswers(a.exercise, a.answers),
});

const HOMEWORK_SELECT = {
  id: true, status: true, studentId: true, submittedAt: true, dueDate: true, totalMaxScore: true, totalScore: true, feedback: true,
  student: { select: { name: true, centerId: true } },
  course: { select: { title: true } },
  exercise: { select: { title: true, maxScore: true } },
  attempts: { where: { status: { not: "IN_PROGRESS" } }, select: ATTEMPT_SELECT, orderBy: { startedAt: "desc" } },
} satisfies Prisma.HomeworkAssignmentSelect;
type HomeworkRowDb = Prisma.HomeworkAssignmentGetPayload<{ select: typeof HOMEWORK_SELECT }>;

function homeworkRow(hw: HomeworkRowDb, now: Date, timeZone: string): TutorMarkRow {
  const overdue = hw.dueDate < now && hw.status !== "GRADED";
  return {
    kind: "homework",
    id: hw.id,
    studentId: hw.studentId,
    studentName: hw.student.name ?? "Student",
    title: hw.exercise.title,
    meta: [hw.course?.title ?? "Tutoring", `${overdue && !hw.submittedAt ? "Overdue" : "Due"} ${formatInZone(hw.dueDate, timeZone, "date")}`].join(" · "),
    subject: null,
    submittedAt: hw.submittedAt?.toISOString() ?? null,
    work: hw.attempts.map(toWork),
    homework: {
      maxScore: hw.totalMaxScore > 0 ? hw.totalMaxScore : hw.exercise.maxScore,
      score: hw.totalScore,
      feedback: hw.feedback,
      status: hw.status,
      dueDate: hw.dueDate.toISOString(),
      courseTitle: hw.course?.title ?? null,
    },
  };
}

/** One homework assignment as a queue row, with the centre its student belongs to (the page checks it) and that centre's zone. */
export async function loadHomeworkRow(id: string, now: Date = new Date()): Promise<{ row: TutorMarkRow; centreId: string | null; timeZone: string } | null> {
  const hw = await prisma.homeworkAssignment.findUnique({ where: { id }, select: HOMEWORK_SELECT });
  if (!hw) return null;
  const timeZone = await centreTimezone(hw.student.centerId);
  return { row: homeworkRow(hw, now, timeZone), centreId: hw.student.centerId, timeZone };
}

export interface StudentToCheck {
  id: string;
  studentId: string;
  name: string;
  email: string;
  course: string;
  progress: number;
  enrolledAt: string;
}

export interface TutorMarking {
  rows: TutorMarkRow[];
  totals: { lesson: number; paper: number; homework: number };
  /** Waiting longer than the 48 h SLA, across all (not just the shown) items. */
  pastSla: number;
  attention: StudentToCheck[];
  attentionTotal: number;
  notStarted: StudentToCheck[];
  notStartedTotal: number;
  /** The centre's zone, for showing the rows' dates and times. */
  timeZone: string;
}

type Named = { name: { contains: string; mode: "insensitive" } } | undefined;

/** What counts as this tutor's to mark: their placements' lessons, their sessions' paper, the homework they set or their courses'. */
function markingWhere(tutorId: string, centreId: string, named: Named) {
  const lessonsWhere: Prisma.AgeLessonCompletionWhereInput = { status: "SUBMITTED", placement: { placedById: tutorId, centreId }, ...(named && { student: named }) };
  const paperWhere: Prisma.PaperWorkWhereInput = { centreId, markedAt: null, enrollment: { session: { tutorId } }, ...(named && { student: named }) };
  // Homework this tutor set (most has no course), or set on a course they teach.
  const homeworkWhere: Prisma.HomeworkAssignmentWhereInput = {
    centreId, status: "SUBMITTED", OR: [{ assignedById: tutorId }, { course: { teacherId: tutorId } }], ...(named && { student: named }),
  };
  return { lessonsWhere, paperWhere, homeworkWhere };
}

const slaCutOf = (now: Date) => new Date(now.getTime() - SLA_HOURS * 3_600_000);

/** The Marking Queue's header numbers only (all waiting, and past 48 h), for the tutor's Home. */
export async function countTutorMarking(tutorId: string, centreId: string, now: Date = new Date()): Promise<{ total: number; pastSla: number }> {
  const { lessonsWhere, paperWhere, homeworkWhere } = markingWhere(tutorId, centreId, undefined);
  const slaCut = slaCutOf(now);
  const [lessons, paper, homework, lateLessons, latePaper, lateHomework] = await Promise.all([
    prisma.ageLessonCompletion.count({ where: lessonsWhere }),
    prisma.paperWork.count({ where: paperWhere }),
    prisma.homeworkAssignment.count({ where: homeworkWhere }),
    prisma.ageLessonCompletion.count({ where: { ...lessonsWhere, completedAt: { lt: slaCut } } }),
    prisma.paperWork.count({ where: { ...paperWhere, createdAt: { lt: slaCut } } }),
    prisma.homeworkAssignment.count({ where: { ...homeworkWhere, submittedAt: { lt: slaCut } } }),
  ]);
  return { total: lessons + paper + homework, pastSla: lateLessons + latePaper + lateHomework };
}

/** Everything this tutor has to mark (their placements, their sessions, the homework they set or their courses'), oldest first. */
export async function loadTutorMarking(tutorId: string, centreId: string, q: string, now: Date = new Date()): Promise<TutorMarking> {
  const named: Named = q ? { name: { contains: escapeLike(q), mode: "insensitive" } } : undefined;
  const slaCut = slaCutOf(now);

  const attentionWhere: Prisma.EnrollmentWhereInput = { course: { teacherId: tutorId }, progress: { lt: 50, gt: 0 }, ...(named && { user: named }) };
  const notStartedWhere: Prisma.EnrollmentWhereInput = { course: { teacherId: tutorId }, progress: 0, ...(named && { user: named }) };
  const { lessonsWhere, paperWhere, homeworkWhere } = markingWhere(tutorId, centreId, named);
  const enrolmentSelect = { id: true, userId: true, progress: true, enrolledAt: true, user: { select: { name: true, email: true } }, course: { select: { title: true } } } as const;

  const [
    attentionTotal, notStartedTotal, lessonTotal, paperTotal, homeworkTotal,
    lateLessons, latePaper, lateHomework,
    attention, notStarted, lessons, papers, homework,
  ] = await Promise.all([
    prisma.enrollment.count({ where: attentionWhere }),
    prisma.enrollment.count({ where: notStartedWhere }),
    prisma.ageLessonCompletion.count({ where: lessonsWhere }),
    prisma.paperWork.count({ where: paperWhere }),
    prisma.homeworkAssignment.count({ where: homeworkWhere }),
    prisma.ageLessonCompletion.count({ where: { ...lessonsWhere, completedAt: { lt: slaCut } } }),
    prisma.paperWork.count({ where: { ...paperWhere, createdAt: { lt: slaCut } } }),
    prisma.homeworkAssignment.count({ where: { ...homeworkWhere, submittedAt: { lt: slaCut } } }),
    prisma.enrollment.findMany({ where: attentionWhere, take: MARKING_CAP, select: enrolmentSelect, orderBy: { progress: "asc" } }),
    prisma.enrollment.findMany({ where: notStartedWhere, take: MARKING_CAP, select: enrolmentSelect, orderBy: { enrolledAt: "desc" } }),
    prisma.ageLessonCompletion.findMany({
      where: lessonsWhere,
      select: {
        id: true, studentId: true, lessonId: true, placementId: true, completedAt: true, timeSpentMinutes: true,
        student: { select: { name: true } },
        lesson: { select: { lessonNumber: true, title: true, subject: true, description: true, learningObjectives: true } },
        placement: { select: { currentAge: { select: { displayLabel: true } } } },
      },
      orderBy: { completedAt: "asc" },
      take: MARKING_CAP,
    }),
    prisma.paperWork.findMany({
      where: paperWhere,
      select: {
        id: true, studentId: true, mimeType: true, createdAt: true, score: true, maxScore: true, feedback: true,
        student: { select: { name: true } },
        planItem: { select: { title: true } },
        exercise: { select: { title: true } },
        enrollment: { select: { session: { select: { title: true } } } },
      },
      orderBy: { createdAt: "asc" },
      take: MARKING_CAP,
    }),
    prisma.homeworkAssignment.findMany({ where: homeworkWhere, select: HOMEWORK_SELECT, orderBy: { submittedAt: "asc" }, take: MARKING_CAP }),
  ]);

  // What each student did on the submitted lessons: their latest answer to each of the lesson's exercises.
  const lessonAttempts = lessons.length
    ? await prisma.exerciseAttempt.findMany({
        where: {
          studentId: { in: [...new Set(lessons.map((c) => c.studentId))] },
          status: { not: "IN_PROGRESS" },
          exercise: { ageLessonId: { in: [...new Set(lessons.map((c) => c.lessonId))] } },
        },
        select: { ...ATTEMPT_SELECT, studentId: true, exerciseId: true, exercise: { select: { ...ATTEMPT_SELECT.exercise.select, ageLessonId: true } } },
        orderBy: { submittedAt: "desc" },
      })
    : [];

  const lessonRows: TutorMarkRow[] = lessons.map((c) => {
    const seen = new Set<string>();
    const work = lessonAttempts
      .filter((a) => a.studentId === c.studentId && a.exercise.ageLessonId === c.lessonId)
      .filter((a) => !seen.has(a.exerciseId) && seen.add(a.exerciseId))
      .map(toWork);
    return {
      kind: "lesson",
      id: c.id,
      studentId: c.studentId,
      studentName: c.student.name ?? "Student",
      title: `#${c.lesson.lessonNumber} · ${c.lesson.title}`,
      meta: `${titleCase(c.lesson.subject)} · Level ${c.placement.currentAge.displayLabel}`,
      subject: c.lesson.subject,
      submittedAt: c.completedAt?.toISOString() ?? null,
      work,
      lesson: {
        placementId: c.placementId,
        lessonId: c.lessonId,
        description: c.lesson.description,
        objectives: lessonObjectives(c.lesson.learningObjectives),
        timeSpentMinutes: c.timeSpentMinutes,
      },
    };
  });

  const paperRows: TutorMarkRow[] = papers.map((p) => ({
    kind: "paper",
    id: p.id,
    studentId: p.studentId,
    studentName: p.student.name ?? "Student",
    title: p.planItem?.title ?? p.exercise?.title ?? "Paper work",
    meta: p.enrollment?.session.title ?? "Photographed in a session",
    subject: null,
    submittedAt: p.createdAt.toISOString(),
    work: [],
    paper: { mimeType: p.mimeType, score: p.score, maxScore: p.maxScore, feedback: p.feedback },
  }));

  const studentToCheck = (e: (typeof attention)[number]): StudentToCheck => ({
    id: e.id, studentId: e.userId, name: e.user.name ?? "Student", email: e.user.email, course: e.course.title, progress: e.progress, enrolledAt: e.enrolledAt.toISOString(),
  });

  const timeZone = await centreTimezone(centreId);
  return {
    rows: sortTutorQueue([...lessonRows, ...paperRows, ...homework.map((h) => homeworkRow(h, now, timeZone))]),
    totals: { lesson: lessonTotal, paper: paperTotal, homework: homeworkTotal },
    pastSla: lateLessons + latePaper + lateHomework,
    attention: attention.map(studentToCheck),
    attentionTotal,
    notStarted: notStarted.map(studentToCheck),
    notStartedTotal,
    timeZone,
  };
}
