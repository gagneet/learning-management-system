// @featuretrace:demo-seed — R2-11: work for the assessor (assessor@lms.com) after the term: scanned paper waiting (one past the
// 48 h SLA), a lesson and a homework the tutor flagged for moderation, a sat Level Test, and released marks over four weeks.
// Layer: seed
// Data flow: prisma/seed.ts (after seedTimetable) → PaperWork (+ a small PDF under UPLOAD_DIR/paper), HomeworkAssignment,
//            AgePromotionAttempt, WorkMark → /dashboard/assessor (queue, promotion tests, moderation, turnaround) (centre-scoped)
// Related: lib/marking/ownership.ts (markOwner: paper, tests and flagged items are the assessor's), lib/marking/load.ts,
//          lib/marking/rubrics.ts, lib/tutoring/paper.ts (paperFilePath, uploadDir), prisma/seed-demo-term.ts
// Tests: tests/api/seed-assessor-work.test.ts
//
// Deterministic: ages and turnarounds are fixed hours before `now`, so a re-seed gives the same queue and charts.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Prisma } from '@prisma/client';
import type { prisma as Client } from '../lib/prisma';
import { lessonStrand, rubricFor, RUBRIC_MAX } from '../lib/marking/rubrics';
import { paperFilePath, uploadDir } from '../lib/tutoring/paper';

type Db = typeof Client;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Scans waiting for the assessor, hours since hand-in: one past the 48 h SLA, the rest inside it. */
export const WAITING_PAPER_HOURS = [60, 30, 20, 3] as const;
/** Released paper marks: [days ago released, hours from hand-in to release]; two a week for four weeks, two late. */
export const RELEASED_MARKS: readonly (readonly [number, number])[] = [
  [1, 6], [4, 30], [8, 20], [10, 52], [15, 12], [17, 70], [22, 26], [26, 40],
];
/** Which released mark was flagged for a second marker (index into RELEASED_MARKS). */
export const FLAGGED_RELEASE = 3;
const PAPER_TITLES = ['Persuasive paragraph', 'Worded problems sheet', 'Spelling and dictation', 'Fractions worksheet'];
const FEEDBACK = [
  'What went well: a clear opening. Next step: give a second reason with an example.',
  'What went well: working shown for every question. Next step: check units in the answer.',
  'What went well: neat, careful spelling. Next step: learn the "-tion" words on the list.',
  'What went well: equivalent fractions are secure. Next step: simplify the final answer.',
];

/** A one-page PDF that says what the scan is (the demo has no real handwriting to show). */
export function demoScanPdf(lines: string[]): Buffer {
  const text = lines.map((l, i) => `BT /F1 ${i === 0 ? 18 : 12} Tf 60 ${760 - i * 26} Td (${l.replace(/[()\\]/g, '')}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = Buffer.byteLength(out);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

/** A rubric as WorkMark stores it: every criterion of the work's rubric, scored (or null for an unfinished draft). */
export function rubricJson(criteria: { name: string }[], scores: (number | null)[]): Prisma.InputJsonValue {
  return criteria.map((c, i) => ({ criterion: c.name, score: scores[i] ?? null, max: RUBRIC_MAX }));
}

interface Ctx {
  centreId: string;
  now: Date;
}

/** Returns what the assessor will see: items waiting (and past the SLA), released marks and flagged marks. */
export async function seedAssessorWork(db: Db, ctx: Ctx) {
  const assessor = await db.user.findFirst({ where: { centerId: ctx.centreId, role: 'ASSESSOR' }, select: { id: true } });
  if (!assessor) return { queued: 0, pastSla: 0, released: 0, flagged: 0 };
  const ago = (ms: number) => new Date(ctx.now.getTime() - ms);
  // Students who came to a finished class: their scans are of that class's written work.
  const attended = await db.studentSessionEnrollment.findMany({
    where: { centreId: ctx.centreId, joinedAt: { not: null }, session: { status: 'COMPLETED', endTime: { lt: ctx.now } } },
    select: { id: true, studentId: true, session: { select: { endTime: true } } },
    orderBy: { session: { endTime: 'desc' } },
    take: 400,
  });
  const used = new Set<string>();
  /** The latest unused enrolment whose class ended by `at` (a scan is uploaded after the class). */
  const enrolmentBefore = (at: Date) => {
    const e = attended.find((x) => !used.has(x.id) && (x.session.endTime ?? ctx.now) <= at);
    if (e) used.add(e.id);
    return e;
  };
  const dir = path.join(uploadDir(), 'paper', ctx.centreId);
  await mkdir(dir, { recursive: true });
  let n = 0;
  const paper = async (handedIn: Date, marked: { at: Date; total: number; max: number; feedback: string } | null) => {
    const e = enrolmentBefore(handedIn);
    if (!e) return null;
    const title = PAPER_TITLES[n % PAPER_TITLES.length];
    const storageKey = `${ctx.centreId}/seed-paper-${++n}.pdf`;
    const pdf = demoScanPdf([title, 'Scanned written work (demo).', 'The student worked on paper in class; the tutor scanned it.']);
    await writeFile(paperFilePath(uploadDir(), storageKey), pdf);
    return db.paperWork.create({
      data: {
        centreId: ctx.centreId, enrollmentId: e.id, studentId: e.studentId, storageKey, mimeType: 'application/pdf', sizeBytes: pdf.length,
        createdAt: handedIn,
        ...(marked && { score: marked.total, maxScore: marked.max, feedback: marked.feedback, markedById: assessor.id, markedAt: marked.at }),
      },
      select: { id: true, studentId: true },
    });
  };

  // 1. Scans waiting for the assessor (paper is the assessor's when the centre has one).
  let queued = 0;
  for (const h of WAITING_PAPER_HOURS) if (await paper(ago(h * HOUR), null)) queued++;

  // 2. Released marks over the last four weeks, so median turnaround and SLA breaches have a point every week.
  const general = rubricFor(null);
  let released = 0;
  for (const [i, [daysAgo, hours]] of RELEASED_MARKS.entries()) {
    const at = ago(daysAgo * DAY);
    const scores = general.map((_, k) => 2 + ((i + k) % 3));
    const total = scores.reduce((a, b) => a + b, 0);
    const max = general.length * RUBRIC_MAX;
    const p = await paper(new Date(at.getTime() - hours * HOUR), { at, total, max, feedback: FEEDBACK[i % FEEDBACK.length] });
    if (!p) continue;
    await db.workMark.create({
      data: {
        centreId: ctx.centreId, kind: 'PAPER', itemId: p.id, studentId: p.studentId, markerId: assessor.id,
        rubric: rubricJson(general, scores), total, maxTotal: max,
        feedback: FEEDBACK[i % FEEDBACK.length], status: 'RELEASED', moderation: i === FLAGGED_RELEASE,
        submittedAt: new Date(at.getTime() - hours * HOUR), releasedAt: at, createdAt: at,
      },
    });
    released++;
  }

  // 3. A level lesson the tutor flagged for moderation: the flag moves it to the assessor (markOwner).
  let flagged = 1; // the released one above
  const lesson = await db.ageLessonCompletion.findFirst({
    where: { centreId: ctx.centreId, status: 'SUBMITTED' },
    orderBy: { completedAt: 'asc' },
    select: { id: true, studentId: true, completedAt: true, lesson: { select: { subject: true, strandArea: true, title: true } }, placement: { select: { placedById: true } } },
  });
  if (lesson) {
    await db.workMark.create({
      data: {
        centreId: ctx.centreId, kind: 'LESSON', itemId: lesson.id, studentId: lesson.studentId, markerId: lesson.placement.placedById,
        rubric: rubricJson(rubricFor(lesson.lesson.subject, lessonStrand(lesson.lesson)), []), feedback: 'Tutor: the score looks high for the written answers. Second opinion, please.',
        status: 'DRAFT', moderation: true, submittedAt: lesson.completedAt,
      },
    });
    queued++;
    flagged++;
  }

  // 4. Homework the tutor flagged: handed in yesterday, auto-scored, sent to the assessor.
  const placement = await db.studentAgeAssessment.findFirst({
    where: { centreId: ctx.centreId, subject: 'ENGLISH', ...(lesson && { studentId: { not: lesson.studentId } }) },
    orderBy: { placedAt: 'asc' },
    select: { studentId: true, placedById: true, currentAgeId: true },
  });
  const exercise = placement && await db.exercise.findFirst({
    where: { ageLesson: { assessmentAgeId: placement.currentAgeId, subject: 'ENGLISH' } },
    orderBy: { sequenceOrder: 'asc' },
    select: { id: true, maxScore: true },
  });
  if (placement && exercise) {
    const handedIn = ago(26 * HOUR);
    const hw = await db.homeworkAssignment.create({
      data: {
        centreId: ctx.centreId, studentId: placement.studentId, exerciseId: exercise.id, assignedById: placement.placedById,
        dueDate: handedIn, status: 'SUBMITTED', submittedAt: handedIn, startedAt: new Date(handedIn.getTime() - HOUR),
        totalMaxScore: exercise.maxScore, totalScore: Math.round(exercise.maxScore * 0.9), notes: 'Reading homework for the week.',
        createdAt: ago(7 * DAY),
      },
      select: { id: true },
    });
    await db.workMark.create({
      data: {
        centreId: ctx.centreId, kind: 'HOMEWORK', itemId: hw.id, studentId: placement.studentId, markerId: placement.placedById,
        rubric: rubricJson(rubricFor('ENGLISH'), []), feedback: 'Tutor: finished in ten minutes with 90%. Was it their own work?',
        status: 'DRAFT', moderation: true, submittedAt: handedIn,
      },
    });
    queued++;
    flagged++;
  }

  // 5. A Level Test sat yesterday and waiting for marking (promotion tests are the assessor's).
  const ready = await db.studentAgeAssessment.findMany({
    where: { centreId: ctx.centreId, subject: { in: ['ENGLISH', 'MATHEMATICS'] } },
    orderBy: [{ readyForPromotion: 'desc' }, { placedAt: 'asc' }],
    select: { id: true, studentId: true, subject: true, currentAgeId: true },
    take: 50,
  });
  for (const p of ready) {
    const test = await db.agePromotionTest.findFirst({
      where: { assessmentAgeId: p.currentAgeId, subject: p.subject, isActive: true, OR: [{ centreId: null }, { centreId: ctx.centreId }] },
      orderBy: { centreId: { sort: 'desc', nulls: 'last' } },
      select: { id: true, totalMarks: true },
    });
    if (!test) continue;
    const sat = ago(22 * HOUR);
    const score = Math.round(test.totalMarks * 0.8);
    await db.agePromotionAttempt.create({
      data: {
        studentId: p.studentId, placementId: p.id, promotionTestId: test.id, centreId: ctx.centreId, answers: [],
        score, percentageScore: Math.round((score / Math.max(1, test.totalMarks)) * 100), outcome: 'PENDING',
        startedAt: new Date(sat.getTime() - 40 * 60_000), submittedAt: sat,
      },
    });
    queued++;
    break;
  }

  return { queued, pastSla: WAITING_PAPER_HOURS.filter((h) => h > 48).length, released, flagged };
}
