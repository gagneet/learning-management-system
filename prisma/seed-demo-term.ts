// @featuretrace:demo-seed — A realistic term for the demo centre: a weekly after-school timetable for both tutors
// (in the room, online and hybrid), 14 weeks of completed sessions with attendance, marked lessons and monthly fees,
// the next 2 weeks scheduled, and a parent for every student.
// Layer: seed
// Data flow: prisma/seed.ts → seedTerm (before catch-ups and session plans are derived) → Session, StudentSessionEnrollment,
//            AttendanceRecord, AgeLessonCompletion, Invoice/Payment → tutor Home, My Students, supervisor overview,
//            parent dashboard (centre-scoped)
// Related: prisma/seed-demo-extras.ts, lib/academic/timezone.ts
// Tests: tests/api/demo-term-seed.test.ts (incl. WF-12: placement counts and "ready" follow the centre's 25-lesson rule), tests/api/booking-conflicts.test.ts (no tutor, student or room double bookings)
//
// Everything is deterministic (no Math.random), so a re-seed gives the same story.
import type { AttendanceStatus, SessionMode, SessionStatus, TuitionSubject } from '@prisma/client';
import type { prisma as Client } from '../lib/prisma';
import { zonedParts, zonedTimeToUtc } from '../lib/academic/timezone';
import { resolveLessons, visibleCurriculum } from '../lib/academic/curriculum';
import { levelProgress, masteredLessonNumbers } from '../lib/academic/promotion-readiness';
import { DEFAULT_RULES } from '../lib/tutoring/mastery-rules';

type Db = typeof Client;
/** Back into the previous school term, so "vs last term" compares real numbers. */
const WEEKS_BACK = 14;
const MONTHS_BACK = 5;
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

export interface Slot {
  tutor: 0 | 1; // index into the tutors passed to seedTerm
  weekday: number; // 0 = Sunday
  hour: number;
  minute: number;
  minutes: number;
  title: string;
  mode: SessionMode;
  room: string | null;
}

/**
 * The centre's week: after school on weekdays, Saturday mornings. Tutor 0 = John, tutor 1 = Maria. R2-13: named by day and
 * time, not by year range, because each group mixes levels (every student works on their own level plan).
 */
export const TIMETABLE: Slot[] = [
  { tutor: 0, weekday: 1, hour: 16, minute: 0, minutes: 90, title: 'Mon 4 pm Maths & English', mode: 'PHYSICAL', room: 'Room 2' },
  { tutor: 0, weekday: 3, hour: 16, minute: 0, minutes: 90, title: 'Wed 4 pm Maths & English (hybrid)', mode: 'HYBRID', room: 'Room 2' },
  // 8:30, clear of the 10:00 one-off sessions in prisma/seed.ts when "today" is a Saturday (WF-10).
  { tutor: 0, weekday: 6, hour: 8, minute: 30, minutes: 60, title: 'Sat 8:30 am Maths (online)', mode: 'ONLINE', room: null },
  { tutor: 1, weekday: 2, hour: 16, minute: 30, minutes: 90, title: 'Tue 4:30 pm Maths', mode: 'PHYSICAL', room: 'Room 1' },
  { tutor: 1, weekday: 4, hour: 16, minute: 30, minutes: 90, title: 'Thu 4:30 pm English & Maths (hybrid)', mode: 'HYBRID', room: 'Room 1' },
  { tutor: 1, weekday: 6, hour: 11, minute: 0, minutes: 60, title: 'Sat 11 am English', mode: 'PHYSICAL', room: 'Room 1' },
];

export interface Occurrence {
  slot: Slot;
  slotIndex: number;
  start: Date;
  end: Date;
  status: SessionStatus;
}

/**
 * Every class from `weeksBack` weeks ago to `weeksAhead` weeks ahead, at its wall-clock time in `timeZone`.
 * Finished classes are COMPLETED, later ones SCHEDULED; a class running right now is left out (the seed's live session covers "now").
 */
export function termOccurrences(slots: Slot[], now: Date, timeZone: string, weeksBack: number, weeksAhead: number): Occurrence[] {
  const p = zonedParts(now, timeZone);
  const todayWeekday = new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay();
  const out: Occurrence[] = [];
  for (let week = -weeksBack; week <= weeksAhead; week++) {
    slots.forEach((slot, slotIndex) => {
      const day = p.day + week * 7 + (slot.weekday - todayWeekday);
      const start = zonedTimeToUtc(p.year, p.month, day, slot.hour, slot.minute, timeZone);
      const end = new Date(start.getTime() + slot.minutes * MIN);
      if (end <= now) out.push({ slot, slotIndex, start, end, status: 'COMPLETED' });
      else if (start > now) out.push({ slot, slotIndex, start, end, status: 'SCHEDULED' });
    });
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Each student comes twice a week, both times to their own tutor: student j of a tutor joins that tutor's slots j and j+1. */
export function rosters(byTutor: string[][], slots: Slot[] = TIMETABLE): string[][] {
  const groups: string[][] = slots.map(() => []);
  byTutor.forEach((students, tutor) => {
    const mine = slots.map((s, i) => (s.tutor === tutor ? i : -1)).filter((i) => i >= 0);
    if (mine.length === 0) return; // a tutor with no classes in this timetable books no one
    students.forEach((id, j) => {
      groups[mine[j % mine.length]].push(id);
      groups[mine[(j + 1) % mine.length]].push(id);
    });
  });
  return groups;
}

/** A stable number in [0, 1) for a seed (a small integer hash, so re-seeding gives the same register). */
function unit(seed: number): number {
  let x = (seed + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
}

/** ~85% present, ~8% late, the rest absent or excused; a struggling student misses about three times as often. */
export function attendanceFor(seed: number, struggling: boolean): AttendanceStatus {
  const r = unit(seed);
  const absent = struggling ? 0.15 : 0.04;
  if (r < absent) return 'ABSENT';
  if (r < absent + 0.03) return 'EXCUSED';
  if (r < absent + 0.11) return 'LATE';
  return 'PRESENT';
}

const ABSENCE_NOTES = ['No show, no call.', 'Parent emailed: unwell.', 'Family away.', null];
/** What the tutor tells the family after class (parent-visible); null = no note that day. */
const SESSION_NOTES = [
  'Worked steadily through the plan today and finished the lesson.',
  'Good effort. Please remind them to show their working at home.',
  'Great focus today: finished early and did an extension sheet.',
  'Found the word problems tricky. We will revisit them next week.',
  null,
  null,
];

interface TermCtx {
  centreId: string;
  timeZone: string;
  now: Date;
  tutorIds: [string, string];
  /** Students per tutor, in the order they are booked (the first ones also have course enrolments). */
  studentsByTutor: [string[], string[]];
  strugglingIds: string[];
  recordedById: string;
  monthlyFeePlanId: string;
  monthlyFee: number;
  parentPassword: string;
}

/** Creates the term's sessions, rosters, registers and marked lessons. Returns how many sessions it made. */
export async function seedTimetable(db: Db, ctx: TermCtx): Promise<number> {
  const occ = termOccurrences(TIMETABLE, ctx.now, ctx.timeZone, WEEKS_BACK, 2);
  const groups = rosters(ctx.studentsByTutor);
  const struggling = new Set(ctx.strugglingIds);
  const lessons = await lessonQueues(db, ctx.centreId, ctx.studentsByTutor.flat());
  type Class = { sessionId: string; o: Occurrence; tutorId: string; seed: number; lateBy: number };
  const attended = new Map<string, Class[]>();
  let n = 0;
  for (const [k, o] of occ.entries()) {
    const tutorId = ctx.tutorIds[o.slot.tutor];
    const done = o.status === 'COMPLETED';
    const session = await db.session.create({
      data: {
        title: o.slot.title,
        description: 'Weekly tutoring: each student works on their own level plan.',
        provider: 'TEAMS',
        startTime: o.start,
        endTime: o.end,
        duration: o.slot.minutes,
        timezone: ctx.timeZone,
        status: o.status,
        sessionMode: o.slot.mode,
        physicalLocation: o.slot.room,
        tutorId,
        centreId: ctx.centreId,
      },
    });
    n++;
    for (const [si, studentId] of groups[o.slotIndex].entries()) {
      const seed = k * 31 + si;
      const status = done ? attendanceFor(seed, struggling.has(studentId)) : null;
      const came = status === 'PRESENT' || status === 'LATE';
      const lateBy = status === 'LATE' ? 5 + Math.floor(unit(seed + 1) * 15) : 0;
      const enrolment = await db.studentSessionEnrollment.create({
        data: {
          sessionId: session.id, studentId, centreId: ctx.centreId,
          ...(came && {
            joinedAt: new Date(o.start.getTime() + lateBy * MIN),
            leftAt: o.end,
            lastActiveAt: new Date(o.end.getTime() - 2 * MIN),
            activeMs: Math.round((o.slot.minutes - lateBy) * (0.75 + unit(seed + 2) * 0.2)) * MIN,
            completed: true,
          }),
        },
      });
      const note = came ? SESSION_NOTES[seed % SESSION_NOTES.length] : null;
      if (note) {
        await db.tutorNote.create({ data: { enrollmentId: enrolment.id, studentId, tutorId, content: note, visibility: 'EXTERNAL', createdAt: o.end } });
      }
      if (!status) continue;
      await db.attendanceRecord.create({
        data: {
          sessionId: session.id, studentId, status, centreId: ctx.centreId,
          markedAt: new Date(o.start.getTime() + 10 * MIN), markedById: tutorId,
          notes: status === 'ABSENT' || status === 'EXCUSED' ? ABSENCE_NOTES[seed % ABSENCE_NOTES.length] : status === 'LATE' ? `Arrived ${lateBy} min late.` : null,
        },
      });
      if (came) attended.set(studentId, [...(attended.get(studentId) ?? []), { sessionId: session.id, o, tutorId, seed, lateBy }]);
    }
  }
  // A level lesson takes about two classes. The open lessons go to each student's latest classes (so every week has
  // marked work); each is marked the next day, so the latest work is still waiting in the marking queue.
  for (const [studentId, classes] of attended) {
    const queue = lessons.get(studentId) ?? [];
    const everyOther = classes.filter((_, i) => i % 2 === 1);
    const used = everyOther.slice(Math.max(0, everyOther.length - queue.length));
    for (const [i, c] of used.entries()) {
      const next = queue[i];
      const graded = c.o.end.getTime() + DAY < ctx.now.getTime();
      const pct = Math.round(55 + unit(c.seed + 3) * 43 - (struggling.has(studentId) ? 12 : 0));
      await db.ageLessonCompletion.create({
        data: {
          studentId, placementId: next.placementId, lessonId: next.lessonId, centreId: ctx.centreId, sessionId: c.sessionId,
          status: graded ? 'MARKED' : 'SUBMITTED',
          startedAt: c.o.start, completedAt: c.o.end, timeSpentMinutes: c.o.slot.minutes - c.lateBy - 10,
          ...(graded && {
            score: pct, maxScore: 100, percentageScore: pct, gradedById: c.tutorId, gradedAt: new Date(c.o.end.getTime() + DAY),
            feedback: pct >= 80 ? 'Secure — ready to move on.' : pct >= 65 ? 'Mostly there; a few careless slips.' : 'Needs another go at this lesson.',
          }),
        },
      });
    }
  }
  await syncPlacementCounts(db, ctx.centreId);
  return n;
}

/** The lessons each student has not finished yet, alternating subjects, from the centre's effective curriculum. */
async function lessonQueues(db: Db, centreId: string, studentIds: string[]) {
  const placements = await db.studentAgeAssessment.findMany({
    where: { centreId, studentId: { in: studentIds } },
    select: { id: true, studentId: true, subject: true, currentAgeId: true, lessonCompletions: { select: { lessonId: true } } },
    orderBy: { subject: 'asc' },
  });
  const queues = new Map<string, { placementId: string; lessonId: string }[]>();
  const perPlacement: { studentId: string; items: { placementId: string; lessonId: string }[] }[] = [];
  for (const p of placements) {
    const rows = resolveLessons(
      await db.ageAssessmentLesson.findMany({
        where: { assessmentAgeId: p.currentAgeId, subject: p.subject as TuitionSubject, isActive: true, ...visibleCurriculum(centreId) },
        orderBy: { lessonNumber: 'asc' },
      }),
    );
    const done = new Set(p.lessonCompletions.map((c) => c.lessonId));
    // Leave the level's last lesson open: every student is part-way through a level, never past its end.
    const open = rows.filter((l) => !done.has(l.id)).slice(0, -1);
    perPlacement.push({ studentId: p.studentId, items: open.map((l) => ({ placementId: p.id, lessonId: l.id })) });
  }
  for (const id of studentIds) {
    const lists = perPlacement.filter((p) => p.studentId === id).map((p) => p.items);
    const merged: { placementId: string; lessonId: string }[] = [];
    for (let i = 0; lists.some((l) => i < l.length); i++) lists.forEach((l) => l[i] && merged.push(l[i]));
    queues.set(id, merged);
  }
  return queues;
}

type SeedCompletion = { status: string; percentageScore: number | null; score: number | null; maxScore: number | null; lesson: { assessmentAgeId: string; lessonNumber: number } };

/**
 * R2-1: the same rule as refreshLessonProgress (lib/academic/lesson-progress.ts): distinct lessons of the current level
 * (work from before a promotion stays history) mastered at the pass mark; ready once every lesson of the level is.
 */
export function placementProgress(
  completions: SeedCompletion[],
  currentAgeId: string,
  levelLessons: ReadonlySet<number>,
  passMark: number = DEFAULT_RULES.passMark,
): { lessonsCompleted: number; ready: boolean } {
  const here = completions.filter((c) => c.lesson.assessmentAgeId === currentAgeId).map((c) => ({ ...c, lessonNumber: c.lesson.lessonNumber }));
  const p = levelProgress(masteredLessonNumbers(here, passMark, levelLessons).size, levelLessons.size);
  return { lessonsCompleted: p.mastered, ready: p.ready };
}

/** Placement counters follow the marked lessons, so level cards, the lesson count and "ready for the test" agree. */
async function syncPlacementCounts(db: Db, centreId: string) {
  const placements = await db.studentAgeAssessment.findMany({
    where: { centreId },
    select: {
      id: true, subject: true, currentAgeId: true, status: true,
      lessonCompletions: { select: { status: true, percentageScore: true, score: true, maxScore: true, lesson: { select: { assessmentAgeId: true, lessonNumber: true } } } },
    },
  });
  // The lessons of each level and subject this centre teaches (its own row replaces the platform's), so a placement never
  // points past its level and "ready" means every one of them.
  const rows = await db.ageAssessmentLesson.findMany({
    where: { isActive: true, ...visibleCurriculum(centreId) },
    select: { assessmentAgeId: true, subject: true, lessonNumber: true, centreId: true },
  });
  const levelOf = new Map<string, Set<number>>();
  for (const l of resolveLessons(rows)) {
    const key = `${l.assessmentAgeId}|${l.subject}`;
    levelOf.set(key, (levelOf.get(key) ?? new Set<number>()).add(l.lessonNumber));
  }
  for (const p of placements) {
    const level = levelOf.get(`${p.currentAgeId}|${p.subject}`) ?? new Set<number>();
    const { lessonsCompleted: done, ready } = placementProgress(p.lessonCompletions, p.currentAgeId, level);
    const last = Math.max(1, ...level);
    const status = ready ? 'PROMOTION_PENDING' : p.status === 'PROMOTION_PENDING' ? 'ACTIVE' : p.status;
    await db.studentAgeAssessment.update({
      where: { id: p.id },
      data: { lessonsCompleted: done, currentLessonNumber: Math.min(done + 1, last), readyForPromotion: ready, status },
    });
  }
}

const PARENT_FIRST = ['Karen', 'Thu', 'James', 'Fatima', 'Rachel', 'Wei', 'Sanjay', 'Michelle', 'Anil', 'Grace', 'Tom', 'Lena'];

/** Every child has a parent account: students without one get a parent named for the family (siblings share). */
export async function seedParents(db: Db, ctx: Pick<TermCtx, 'centreId' | 'parentPassword'>): Promise<number> {
  const orphans = await db.user.findMany({ where: { centerId: ctx.centreId, role: 'STUDENT', parentId: null }, select: { id: true, name: true }, orderBy: { email: 'asc' } });
  const byFamily = new Map<string, string>();
  for (const [i, s] of orphans.entries()) {
    const surname = s.name.split(' ').pop() ?? 'Family';
    let parentId = byFamily.get(surname);
    if (!parentId) {
      const email = `parent.${surname.toLowerCase().replace(/[^a-z]/g, '')}@lms.com`;
      const parent = await db.user.upsert({
        where: { email },
        update: {},
        create: { email, name: `${PARENT_FIRST[i % PARENT_FIRST.length]} ${surname}`, password: ctx.parentPassword, role: 'PARENT', centerId: ctx.centreId },
      });
      parentId = parent.id;
      byFamily.set(surname, parentId);
    }
    await db.user.update({ where: { id: s.id }, data: { parentId } });
  }
  return orphans.length;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "November 2026": the calendar month of `d` in the centre's zone (R2-13: an invoice item names the invoice's own month). */
export function monthName(d: Date, timeZone: string): string {
  const p = zonedParts(d, timeZone);
  return `${MONTHS[p.month]} ${p.year}`;
}

/**
 * "Term 4 2026": the Australian school term `d` falls in (R2-13: southern-hemisphere names, never "Spring 2026").
 * ponytail: month bands (Jan–Apr, May–Jun, Jul–Sep, Oct–Dec), not each state's dates; holidays count as the term before.
 */
export function termName(d: Date, timeZone: string): string {
  const p = zonedParts(d, timeZone);
  const term = p.month <= 3 ? 1 : p.month <= 5 ? 2 : p.month <= 8 ? 3 : 4;
  return `Term ${term} ${p.year}`;
}

/**
 * R2-13: when a student joined. Students placed before the term (`earliest` more than 90 days back) get a date spread over
 * the year before it (some in the previous calendar year, so year-on-year views have history); later arrivals (the Skill
 * Map intake) joined two days before their first placement. Deterministic by position.
 */
export function joinDate(now: Date, earliest: Date | null, index: number): Date {
  const first = earliest ?? now;
  if (now.getTime() - first.getTime() <= 90 * DAY) return new Date(first.getTime() - 2 * DAY);
  return new Date(Math.min(first.getTime(), now.getTime() - (190 + ((index * 37) % 260)) * DAY));
}

/** "Member since" for every student from `joinDate`, and each parent from their first child's. Returns the students updated. */
export async function spreadJoinDates(db: Db, ctx: { centreId: string; now: Date }): Promise<number> {
  const students = await db.user.findMany({
    where: { centerId: ctx.centreId, role: 'STUDENT' },
    select: { id: true, parentId: true, studentAgeAssessments: { select: { placedAt: true }, orderBy: { placedAt: 'asc' }, take: 1 } },
    orderBy: { email: 'asc' },
  });
  const parentJoined = new Map<string, Date>();
  for (const [i, s] of students.entries()) {
    const joined = joinDate(ctx.now, s.studentAgeAssessments[0]?.placedAt ?? null, i);
    await db.user.update({ where: { id: s.id }, data: { createdAt: joined } });
    const had = s.parentId ? parentJoined.get(s.parentId) : undefined;
    if (s.parentId && (!had || joined < had)) parentJoined.set(s.parentId, joined);
  }
  for (const [id, joined] of parentJoined) await db.user.update({ where: { id }, data: { createdAt: joined } });
  return students.length;
}

/** Monthly fees for every student without an account yet: earlier months paid, card families pay this month's the next day, one family a month behind. */
export async function seedMonthlyFees(db: Db, ctx: TermCtx): Promise<number> {
  const students = await db.user.findMany({
    where: { centerId: ctx.centreId, role: 'STUDENT', studentAccount: null },
    // R2-13: billing starts in the month of the first placement (the Skill Map intake joined three weeks ago).
    select: { id: true, name: true, studentAgeAssessments: { select: { placedAt: true }, orderBy: { placedAt: 'asc' }, take: 1 } },
    orderBy: { email: 'asc' },
  });
  const p = zonedParts(ctx.now, ctx.timeZone);
  const fee = ctx.monthlyFee;
  let invoices = 0;
  for (const [si, s] of students.entries()) {
    const behind = si === students.length - 1; // the last family has last month's invoice overdue
    let billed = 0;
    let paid = 0;
    const account = await db.studentAccount.create({ data: { studentId: s.id, centreId: ctx.centreId } });
    const autopay = si % 3 === 0;
    for (let back = MONTHS_BACK; back >= 0; back--) {
      const issue = zonedTimeToUtc(p.year, p.month - back, 1, 9, 0, ctx.timeZone);
      const firstPlaced = s.studentAgeAssessments[0]?.placedAt;
      if (firstPlaced && zonedTimeToUtc(p.year, p.month - back + 1, 1, 0, 0, ctx.timeZone) <= firstPlaced) continue; // before they joined
      const due = new Date(issue.getTime() + 14 * DAY);
      const ip = zonedParts(issue, ctx.timeZone);
      const payDate = new Date(issue.getTime() + (autopay ? 1 : 3 + (si % 9)) * DAY);
      const settled = payDate <= ctx.now && (back >= 2 || (back === 1 && !behind) || (back === 0 && autopay));
      const status = settled ? 'PAID' : 'SENT'; // R2-3: overdue is derived from the due date, never stored
      billed += fee;
      const invoice = await db.invoice.create({
        data: {
          invoiceNumber: `INV-${ip.year}${String(ip.month + 1).padStart(2, '0')}-${String(si + 1).padStart(3, '0')}`,
          studentAccountId: account.id, studentId: s.id, feePlanId: ctx.monthlyFeePlanId,
          issueDate: issue, dueDate: due, sentAt: issue, status,
          subtotal: fee, tax: 0, total: fee, paidAmount: settled ? fee : 0, balance: settled ? 0 : fee,
          notes: `Monthly tutoring — ${s.name}`, centreId: ctx.centreId, createdAt: issue,
          lineItems: { create: { description: `Weekly tutoring, 2 sessions a week — ${monthName(issue, ctx.timeZone)}`, quantity: 1, unitPrice: fee, amount: fee, order: 1 } },
        },
      });
      invoices++;
      if (settled) {
        paid += fee;
        await db.payment.create({
          data: {
            invoiceId: invoice.id, amount: fee, method: autopay ? 'CARD' : 'BANK_TRANSFER',
            paymentDate: payDate, reference: `PAY-${invoice.invoiceNumber}`,
            recordedById: ctx.recordedById, centreId: ctx.centreId,
          },
        });
      }
    }
    await db.studentAccount.update({ where: { id: account.id }, data: { totalBilled: billed, totalPaid: paid, balance: billed - paid } });
  }
  return invoices;
}

export type { TermCtx };
