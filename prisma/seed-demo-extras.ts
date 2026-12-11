// @featuretrace:demo-seed — Demo data that makes every designed screen reachable: one student per age band,
// a session that is live right now with a realistic room (and a small English one for teacher.english@), tutor stars, a class
// goal, and supervisor money on (D5 switch).
// Layer: seed
// Data flow: prisma/seed.ts → seedAgeStudents / seedLiveSession (before plans are generated) → animateLiveSession,
//            seedRecognition (after) → tutor console, student homes, awards, parent dashboard (centre-scoped)
// OPS-19: seedReleasedReport (after plans and stars) leaves one released session report for a demo parent.
// Related: lib/tutoring/session-report*.ts, lib/tutoring/wrap-up-load.ts, lib/student-band.ts (studentTier), lib/tutoring/console.ts (studentState), lib/rewards/*
// NOT-10: the live rooms' help requests are raised through raiseHelpRequest (lib/help-requests-db.ts), which notifies the tutor.
// Tests: tests/demo-seed.spec.ts, tests/api/seed-english-live.test.ts, tests/api/notifications-settle.test.ts
//
// Birth dates are computed from the day the seed runs, so the three age-band students stay in their band.
import type { prisma as Client } from '../lib/prisma';
import { centreWeek } from '../lib/rewards/weekly-run';
import { DEFAULT_TIMEZONE } from '../lib/academic/timezone';
import { loadWrapUp } from '../lib/tutoring/wrap-up-load';
import { buildReportBody } from '../lib/tutoring/session-report';
import { saveReports } from '../lib/tutoring/session-report-db';
import { starLabel } from '../lib/rewards/stars';
import { raiseHelpRequest } from '../lib/help-requests-db';

type Db = typeof Client;
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** A birthday `years` years and `months` months before `now`. */
function bornAgo(now: Date, years: number, months: number): Date {
  const d = new Date(now);
  d.setFullYear(d.getFullYear() - years, d.getMonth() - months);
  return d;
}

export const AGE_STUDENTS = [
  { email: 'student.young@lms.com', name: 'Mia Chen', years: 7, xp: 300, levels: { ENGLISH: 6, MATHEMATICS: 7 } },
  { email: 'student.middle@lms.com', name: 'Leo Okafor', years: 11, xp: 1400, levels: { ENGLISH: 10, MATHEMATICS: 11 } },
  { email: 'student.teen@lms.com', name: 'Ava Robinson', years: 15, xp: 2900, levels: { ENGLISH: 13, MATHEMATICS: 13 } },
] as const;

const ROOM_STUDENTS = [
  { email: 'room1@lms.com', name: 'Harper Wilson', years: 10, level: 9 },
  { email: 'room2@lms.com', name: 'Isla Nguyen', years: 9, level: 9 },
  { email: 'room3@lms.com', name: 'Ethan Brown', years: 12, level: 11 },
  { email: 'room4@lms.com', name: 'Zara Ahmed', years: 10, level: 10 },
  { email: 'room5@lms.com', name: 'Oliver Smith', years: 11, level: 10 },
] as const;

interface Ctx {
  centreId: string;
  teacherId: string;
  classId: string;
  password: string;
  ageLevelMap: Record<string, string>;
  now: Date;
}

async function upsertStudent(db: Db, ctx: Ctx, s: { email: string; name: string; years: number }, parentId: string | null) {
  const dateOfBirth = bornAgo(ctx.now, s.years, 3);
  return db.user.upsert({
    where: { email: s.email },
    // parentId on update too: a re-seed of an existing database must drop an old link (R2-13 item 3).
    update: { dateOfBirth, centerId: ctx.centreId, name: s.name, parentId },
    create: { email: s.email, name: s.name, password: ctx.password, role: 'STUDENT', centerId: ctx.centreId, parentId, dateOfBirth },
  });
}

export async function place(db: Db, ctx: Pick<Ctx, 'ageLevelMap' | 'teacherId' | 'centreId' | 'now'>, studentId: string, subject: 'ENGLISH' | 'MATHEMATICS', ageYear: number, done: number) {
  const ageId = ctx.ageLevelMap[`${ageYear}-1`];
  if (!ageId) return;
  const placement = await db.studentAgeAssessment.create({
    data: {
      studentId, subject, currentAgeId: ageId, initialAgeId: ageId,
      currentLessonNumber: Math.min(done + 1, 6), lessonsCompleted: done,
      placedById: ctx.teacherId, placementMethod: 'TEACHER_ASSESSMENT',
      placementNotes: 'Placed from the entry assessment when they joined.', status: 'ACTIVE', centreId: ctx.centreId,
      placedAt: new Date(ctx.now.getTime() - 26 * 7 * DAY), // joined two terms ago
    },
  });
  // R2-6: the lessons counted as done are real marked lessons, so mastery points and badges follow from them.
  const lessons = await db.ageAssessmentLesson.findMany({
    where: { assessmentAgeId: ageId, subject, centreId: null, lessonNumber: { lte: done } },
    select: { id: true, lessonNumber: true },
  });
  await db.ageLessonCompletion.createMany({
    data: lessons.map((l) => {
      const gradedAt = new Date(ctx.now.getTime() - (done - l.lessonNumber + 1) * 7 * DAY);
      return {
        studentId, placementId: placement.id, lessonId: l.id, centreId: ctx.centreId, status: 'MARKED',
        score: 85, maxScore: 100, percentageScore: 85, completedAt: gradedAt, gradedAt, gradedById: ctx.teacherId,
      };
    }),
    skipDuplicates: true,
  });
}

/** One student per age band (5–8, 9–13, 14+), plus five more so the live room is a realistic size. */
export async function seedAgeStudents(db: Db, ctx: Ctx) {
  const ageStudents = [];
  for (const s of AGE_STUDENTS) {
    // R2-13: no parent here: seedParents gives each band student their own family's parent (parent.chen@ …).
    const u = await upsertStudent(db, ctx, s, null);
    await db.gamificationProfile.upsert({
      where: { userId: u.id },
      update: { xp: s.xp, totalXP: s.xp },
      create: { userId: u.id, xp: s.xp, totalXP: s.xp, level: 1, lastActivityAt: ctx.now },
    });
    await place(db, ctx, u.id, 'ENGLISH', s.levels.ENGLISH, 2);
    await place(db, ctx, u.id, 'MATHEMATICS', s.levels.MATHEMATICS, 3);
    ageStudents.push(u);
  }
  const roomStudents = [];
  for (const s of ROOM_STUDENTS) {
    const u = await upsertStudent(db, ctx, s, null);
    await place(db, ctx, u.id, 'MATHEMATICS', s.level, 1);
    roomStudents.push(u);
  }
  await db.classMembership.createMany({
    data: [...ageStudents, ...roomStudents].map((u) => ({
      classId: ctx.classId, studentId: u.id, status: 'ACTIVE' as const, joinedAt: new Date(ctx.now.getTime() - 30 * DAY), centreId: ctx.centreId,
    })),
  });
  return { ageStudents, roomStudents };
}

export interface LiveRoom {
  title: string;
  description: string;
  room: string;
  mode: 'HYBRID' | 'PHYSICAL';
  /** Started this many minutes before the seed runs… */
  minutesAgo: number;
  /** …and runs this long. */
  minutes: number;
  /** The tutor; ctx.teacherId (teacher@lms.com) when not given. */
  tutorId?: string;
}

/** teacher@lms.com's big hybrid room. */
export const LIVE_ROOM: LiveRoom = {
  title: 'Maths & English — Room 2',
  description: 'Mixed-level group: computer practice, written work and one-to-one teaching.',
  room: 'Room 2', mode: 'HYBRID', minutesAgo: 25, minutes: 90,
};

/** Teacher English (Daniel Wright, teacher.english@lms.com): three of his Foundation–Year 2 students, in his own room. */
export const ENGLISH_LIVE = {
  title: 'English — Foundation to Year 2 (Room 6)',
  description: 'Phonics, reading and sentence work at each child\'s Skill Map step.',
  room: 'Room 6', mode: 'PHYSICAL', minutesAgo: 15, minutes: 60,
  tutorEmail: 'teacher.english@lms.com',
  studentEmails: ['ruby.tran@lms.com', 'noah.kelly@lms.com', 'aisha.khan@lms.com'],
} as const satisfies LiveRoom & { tutorEmail: string; studentEmails: readonly string[] };

/** A session that is live right now (default: LIVE_ROOM for teacher@lms.com), so the tutor console has something live. */
export async function seedLiveSession(db: Db, ctx: Ctx, studentIds: string[], room: LiveRoom = LIVE_ROOM) {
  const start = new Date(ctx.now.getTime() - room.minutesAgo * MIN);
  const tutorId = room.tutorId ?? ctx.teacherId;
  const session = await db.session.create({
    data: {
      title: room.title,
      description: room.description,
      provider: 'TEAMS',
      startTime: start,
      endTime: new Date(start.getTime() + room.minutes * MIN),
      duration: room.minutes,
      status: 'LIVE',
      sessionMode: room.mode,
      physicalLocation: room.room,
      tutorId,
      centreId: ctx.centreId,
    },
  });
  await db.studentSessionEnrollment.createMany({
    data: studentIds.map((studentId) => ({ sessionId: session.id, studentId, centreId: ctx.centreId, joinedAt: start })),
  });
  // WF-10: the live room sits at "now", so it can land on any seeded session of its tutor, room or students. Those step
  // aside (a Cancelled session never conflicts), so nobody is in two sessions at once.
  await db.session.updateMany({
    where: {
      centreId: ctx.centreId,
      id: { not: session.id },
      status: { not: 'CANCELLED' },
      startTime: { lt: session.endTime ?? start },
      endTime: { gt: start },
      OR: [{ tutorId }, { physicalLocation: room.room }, { studentEnrollments: { some: { studentId: { in: studentIds } } } }],
    },
    data: { status: 'CANCELLED' },
  });
  return session;
}

type Scenario = 'help' | 'idle' | 'stuck' | 'on_track' | 'tutor' | 'done';
/** What each student in the room is doing, in enrolment order: a mix the "Needs you now" list can sort. */
const SCENARIOS: Scenario[] = ['help', 'on_track', 'idle', 'stuck', 'on_track', 'tutor', 'help', 'on_track', 'done', 'idle', 'on_track', 'on_track'];

/** Moves the generated plans part-way through the lesson and adds help requests, heartbeats, visits and video joins. */
export async function animateLiveSession(db: Db, ctx: Ctx, sessionId: string, helpMessages: [string, string] = ["I don't get how to carry the 1 in question 4.", 'Can you check my answer before I move on?']) {
  const enrolments = await db.studentSessionEnrollment.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, studentId: true, planItems: { select: { id: true, order: true, kind: true, plannedMinutes: true }, orderBy: { order: 'asc' } } },
  });
  const ago = (m: number) => new Date(ctx.now.getTime() - m * MIN);
  const session = await db.session.findUniqueOrThrow({ where: { id: sessionId }, select: { id: true, title: true, tutorId: true } });
  for (const [i, e] of enrolments.entries()) {
    const scenario = SCENARIOS[i % SCENARIOS.length];
    const items = e.planItems;
    if (items.length === 0) continue;
    const wantKind = scenario === 'tutor' ? 'TUTOR_LED' : 'COMPUTER';
    const cur = scenario === 'done' ? items.length : Math.max(0, items.findIndex((it) => it.kind === wantKind));
    const before = items.slice(0, cur).map((it) => it.id);
    if (before.length) await db.sessionPlanItem.updateMany({ where: { id: { in: before } }, data: { status: 'DONE', startedAt: ago(24), completedAt: ago(12) } });
    const current = items[cur];
    if (current) {
      const startedMinsAgo = scenario === 'stuck' ? Math.ceil(current.plannedMinutes * 1.5) + 6 : scenario === 'tutor' ? 0 : 8;
      await db.sessionPlanItem.update({
        where: { id: current.id },
        data: scenario === 'tutor' ? { status: 'TODO' } : { status: 'IN_PROGRESS', startedAt: ago(startedMinsAgo) },
      });
    }
    // Heartbeats: idle students last moved 6 minutes ago, everyone else within the last minute.
    await db.studentSessionEnrollment.update({
      where: { id: e.id },
      data: { lastActiveAt: scenario === 'idle' ? ago(6) : ago(0.5), activeMs: (scenario === 'idle' ? 12 : 22) * MIN },
    });
    // NOT-10: raised as the student's Help button does, so the tutor's bell has one notice per open request.
    if (scenario === 'help') {
      await raiseHelpRequest(db, {
        studentId: e.studentId, enrollmentId: e.id, centreId: ctx.centreId,
        priority: i === 0 ? 'HIGH' : 'URGENT', createdAt: ago(i === 0 ? 4 : 2),
        message: i === 0 ? helpMessages[0] : helpMessages[1],
      }, session);
    }
    if (i % 3 === 1) {
      await db.activityLog.create({ data: { centreId: ctx.centreId, enrollmentId: e.id, studentId: e.studentId, activityType: 'TUTOR_VISIT', timestamp: ago(10) } });
    }
    // Hybrid: every fourth student joined by video, so the console shows an Online group.
    if (i % 4 === 3) {
      await db.videoParticipant.create({ data: { sessionId, userId: e.studentId, participantId: `demo-${e.id}`, joinedAt: ago(24) } });
    }
  }
  return enrolments.length;
}

const STAR_NOTES: { reason: 'KEPT_TRYING' | 'GREAT_STRATEGY' | 'CHECKED_OWN_WORK' | 'HELPED_GROUP'; note: string | null }[] = [
  { reason: 'KEPT_TRYING', note: 'Stuck with the fractions page until it clicked.' },
  { reason: 'GREAT_STRATEGY', note: 'Drew a bar model before working it out.' },
  { reason: 'CHECKED_OWN_WORK', note: null },
  { reason: 'HELPED_GROUP', note: 'Explained place value to a classmate.' },
];

/** Stars from the tutor for every named student, and this week's class goal. */
export async function seedRecognition(db: Db, ctx: Ctx, studentIds: string[]) {
  await db.tutorStar.deleteMany({ where: { centreId: ctx.centreId } });
  const data = studentIds.flatMap((studentId, si) =>
    STAR_NOTES.slice(0, 2 + (si % 3)).map((s, k) => ({
      centreId: ctx.centreId, studentId, tutorId: ctx.teacherId, reason: s.reason, note: s.note,
      createdAt: new Date(ctx.now.getTime() - (1 + k * 3 + si) * DAY),
    })),
  );
  await db.tutorStar.createMany({ data });
  await db.groupGoal.create({
    data: { centreId: ctx.centreId, classId: ctx.classId, title: 'Master 12 lessons together', target: 12, weekStart: centreWeek(ctx.now, DEFAULT_TIMEZONE).key, createdById: ctx.teacherId },
  });
  return data.length;
}

/** The demo centre lets its supervisor see money (D5 switch, normally off), so the revenue chart shows. */
export async function enableSupervisorMoney(db: Db, centreId: string) {
  const centre = await db.center.findUnique({ where: { id: centreId }, select: { settings: true } });
  const s = centre?.settings;
  const current = s !== null && typeof s === 'object' && !Array.isArray(s) ? s : {};
  await db.center.update({ where: { id: centreId }, data: { settings: { ...current, supervisorCanSeeMoney: true } } });
}

/**
 * OPS-19: one released session report for a child of `parentEmail`, so the parent's report screen has something to show.
 * Built as the wrap-up route builds it: loadWrapUp → the suggested outcome per lesson → buildReportBody → saveReports,
 * released at once (as for a centre that doesn't review reports). The most recent completed session where the child came
 * and worked on a level lesson. ponytail: outcomes are written but not applied (no applyAdvances), so placements stay as
 * the seed set them; no notification or email is sent.
 */
export async function seedReleasedReport(db: Db, ctx: { centreId: string; parentEmail: string; now: Date }): Promise<string | null> {
  const candidates = await db.studentSessionEnrollment.findMany({
    where: {
      session: { centreId: ctx.centreId, status: 'COMPLETED', endTime: { lt: ctx.now } },
      student: { parent: { email: ctx.parentEmail } },
      planItems: { some: { ageLessonId: { not: null }, status: 'DONE' } },
    },
    orderBy: { session: { startTime: 'desc' } },
    take: 10,
    select: { id: true, studentId: true, sessionId: true, session: { select: { tutorId: true, endTime: true } } },
  });
  for (const c of candidates) {
    const [st] = await loadWrapUp(c.sessionId, ctx.centreId, { studentIds: [c.studentId] });
    if (!st || (st.attendance !== 'PRESENT' && st.attendance !== 'LATE') || st.lessons.length === 0) continue;
    const at = c.session.endTime ?? ctx.now;
    const outcomes = st.lessons.map((l) => ({
      ageLessonId: l.ageLessonId,
      outcome: l.suggested ?? ('NOT_ASSESSED' as const),
      suggested: l.suggested,
      reason: l.suggested === 'REPEAT' ? 'Below the pass mark; another go next time.' : null,
    }));
    const stars = await db.tutorStar.findMany({ where: { sessionId: c.sessionId, studentId: c.studentId }, select: { reason: true } });
    const first = st.name.split(' ')[0];
    const familyNote = `${first} worked steadily today and asked good questions. Ten minutes of practice at home this week will help it stick.`;
    const [id] = await db.$transaction(async (tx) => {
      await tx.sessionOutcome.deleteMany({ where: { enrollmentId: c.id } });
      await tx.sessionOutcome.createMany({
        data: outcomes.map((o) => ({ centreId: ctx.centreId, enrollmentId: c.id, ...o, decidedById: c.session.tutorId, decidedAt: at })),
      });
      await tx.studentSessionEnrollment.update({
        where: { id: c.id },
        data: { endedAt: st.endedAt ?? at, wrapUpAt: at, wrapUpById: c.session.tutorId, familyNote },
      });
      return saveReports(tx, {
        centreId: ctx.centreId,
        review: false,
        now: at,
        byId: c.session.tutorId,
        reports: [{
          enrollmentId: c.id,
          familyNote,
          body: buildReportBody({ attendance: st.attendance, lessons: st.lessons, outcomes, stars: stars.map((s) => starLabel(s.reason)) }),
        }],
      });
    });
    return id ?? null;
  }
  return null;
}
