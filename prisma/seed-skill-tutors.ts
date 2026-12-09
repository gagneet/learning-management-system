// @featuretrace:skill-map — Demo intake for the Skill Map: a Mathematics tutor and an English tutor, eleven students from Foundation to Year 10, their Starting Point and Listen-in results, placements and weekly groups.
// Layer: seed
// Data flow: prisma/seed.ts → seedSkillTutors → User (2 tutors, 11 students) + SkillCheckResult + StudentAgeAssessment (via placeFromCheck) + Session/StudentSessionEnrollment (centre-scoped)
// Related: prisma/seed.ts
//          lib/curriculum/check-results.ts
//          lib/demo-accounts.ts
// Tests: tests/api/seed-skill-tutors.test.ts
import type { Prisma, PrismaClient } from "@prisma/client";
import { gradeCheck, placeFromCheck, startYear, type GradedCheck } from "../lib/curriculum/check-results";
import { LISTEN_IN_CHECKS } from "../lib/curriculum/listen-in";
import { startingPointCheck } from "../lib/curriculum/papers";
import type { SkillSubject } from "../lib/curriculum/terms";
import { termOccurrences, type Slot } from "./seed-demo-term";

type Db = PrismaClient;

export const SKILL_TUTORS = [
  { email: "teacher.maths@lms.com", name: "Priya Nair", subject: "MATHEMATICS", bio: "Mathematics tutor, Foundation to Year 10." },
  { email: "teacher.english@lms.com", name: "Daniel Wright", subject: "ENGLISH", bio: "English tutor, Foundation to Year 10." },
] as const;

/**
 * One student per school year. `maths` and `english` say how each did on the paper for their own year:
 * "below" scores under 40% and starts a year down, "here" starts on the year, "above" aces it, sits the next
 * year's paper and starts there. So levels differ from school years the way a real intake's do.
 */
export const SKILL_STUDENTS = [
  { email: "ruby.tran@lms.com", name: "Ruby Tran", year: 0, maths: "here", english: "here" },
  { email: "noah.kelly@lms.com", name: "Noah Kelly", year: 1, maths: "here", english: "below" },
  { email: "aisha.khan@lms.com", name: "Aisha Khan", year: 2, maths: "below", english: "here" },
  { email: "jack.murphy@lms.com", name: "Jack Murphy", year: 3, maths: "above", english: "here" },
  { email: "lily.zhang@lms.com", name: "Lily Zhang", year: 4, maths: "here", english: "below" },
  { email: "tom.baker@lms.com", name: "Tom Baker", year: 5, maths: "below", english: "above" },
  { email: "sofia.rossi@lms.com", name: "Sofia Rossi", year: 6, maths: "here", english: "here" },
  { email: "arjun.patel@lms.com", name: "Arjun Patel", year: 7, maths: "above", english: "below" },
  { email: "grace.oneill@lms.com", name: "Grace O'Neill", year: 8, maths: "below", english: "here" },
  { email: "lucas.martin@lms.com", name: "Lucas Martin", year: 9, maths: "here", english: "below" },
  { email: "hannah.lee@lms.com", name: "Hannah Lee", year: 10, maths: "here", english: "here" },
] as const;

type Outcome = (typeof SKILL_STUDENTS)[number]["maths"];

/**
 * Juniors (Foundation–Year 5 at school, six students) and seniors (Years 6–10, five) meet each tutor once a week. Tutor 0 =
 * Mathematics. R2-13: named by time, because placements sit a year either side of the school year.
 */
export const SKILL_TIMETABLE: Slot[] = [
  { tutor: 0, weekday: 1, hour: 15, minute: 45, minutes: 60, title: "Mon 3:45 pm Maths (juniors)", mode: "PHYSICAL", room: "Room 5" },
  { tutor: 0, weekday: 3, hour: 17, minute: 0, minutes: 60, title: "Wed 5 pm Maths (seniors)", mode: "PHYSICAL", room: "Room 5" },
  { tutor: 1, weekday: 2, hour: 15, minute: 45, minutes: 60, title: "Tue 3:45 pm English (juniors)", mode: "PHYSICAL", room: "Room 6" },
  { tutor: 1, weekday: 4, hour: 17, minute: 0, minutes: 60, title: "Thu 5 pm English (seniors)", mode: "HYBRID", room: "Room 6" },
];

/** Which students a slot takes: even slots the juniors, odd slots the seniors. */
export const slotStudents = (slotIndex: number): readonly (typeof SKILL_STUDENTS)[number][] =>
  SKILL_STUDENTS.filter((s) => (slotIndex % 2 === 0 ? s.year <= 5 : s.year >= 6));

/**
 * The sittings that lead to a student's level in a subject, oldest first: answers that are right for a set share of
 * each step, marked by the same code the app uses, so the saved score, gaps and advice are real.
 */
export function intakeSittings(subject: SkillSubject, year: number, outcome: Outcome): GradedCheck[] {
  const sit = (y: number, rightPerPair: (step: number) => number): GradedCheck => {
    const paper = startingPointCheck(subject, y, "A");
    const answers: Record<string, string> = {};
    paper.questions.forEach((q, i) => {
      if (i % 2 < rightPerPair(Math.floor(i / 2))) answers[q.id] = q.correctAnswer;
    });
    const g = gradeCheck({ kind: "STARTING_POINT", subject, year: y, form: "A", answers });
    if (typeof g === "string") throw new Error(g);
    return g;
  };
  // below: one question right in the first two steps only (under 40%). here: both right in the first steps, one in the rest (about 70%).
  if (outcome === "below") return [sit(year, (s) => (s < 2 ? 1 : 0))];
  if (outcome === "here" || year >= 10) return [sit(year, (s) => (s < 3 ? 2 : 1))];
  return [sit(year, () => 2), sit(year + 1, (s) => (s < 2 ? 2 : 1))];
}

export interface SkillTutorCtx {
  centreId: string;
  teacherPassword: string;
  studentPassword: string;
  timeZone: string;
  now: Date;
}

const DAY = 24 * 3600 * 1000;

export async function seedSkillTutors(db: Db, ctx: SkillTutorCtx): Promise<{ tutors: number; students: number; results: number; sessions: number }> {
  const tutors = [];
  for (const t of SKILL_TUTORS) {
    tutors.push(await db.user.upsert({
      where: { email: t.email },
      update: { name: t.name, centerId: ctx.centreId },
      create: { email: t.email, name: t.name, password: ctx.teacherPassword, role: "TEACHER", centerId: ctx.centreId, bio: t.bio },
    }));
  }
  const tutorFor: Record<SkillSubject, string> = { MATHEMATICS: tutors[0].id, ENGLISH: tutors[1].id };

  let results = 0;
  const studentIds: Record<string, string> = {};
  for (const [n, s] of SKILL_STUDENTS.entries()) {
    const dateOfBirth = new Date(ctx.now);
    dateOfBirth.setFullYear(dateOfBirth.getFullYear() - (s.year + 5), dateOfBirth.getMonth() - 4);
    const u = await db.user.upsert({
      where: { email: s.email },
      update: { name: s.name, centerId: ctx.centreId, dateOfBirth },
      create: { email: s.email, name: s.name, password: ctx.studentPassword, role: "STUDENT", centerId: ctx.centreId, dateOfBirth },
    });
    studentIds[s.email] = u.id;
    const sat = new Date(ctx.now.getTime() - (21 - n) * DAY); // intake three weeks ago, a student a day

    for (const subject of ["MATHEMATICS", "ENGLISH"] as const) {
      const sittings = intakeSittings(subject, s.year, subject === "MATHEMATICS" ? s.maths : s.english);
      for (const [i, g] of sittings.entries()) {
        const last = i === sittings.length - 1;
        await db.$transaction(async (tx) => {
          const placement = last ? await placeFromCheck(tx, { studentId: u.id, centreId: ctx.centreId, placedById: tutorFor[subject], result: g, year: startYear(g) }) : null;
          if (placement) await tx.studentAgeAssessment.update({ where: { id: placement.id }, data: { placedAt: sat } });
          await tx.skillCheckResult.create({
            data: {
              centreId: ctx.centreId, studentId: u.id, kind: g.kind, code: g.code, subject: g.subject, yearLevel: g.yearLevel, answers: g.answers,
              score: g.score, total: g.total, percent: g.percent, steps: g.steps as unknown as Prisma.InputJsonValue, gaps: g.gaps,
              recommendation: g.recommendation, placementId: placement?.id ?? null, recordedById: tutorFor[subject], createdAt: new Date(sat.getTime() + i * 3600 * 1000),
            },
          });
        });
        results += 1;
      }
    }

    // The youngest also read aloud to their tutor: every Listen-in Check for their year, a few items missed.
    for (const [k, check] of LISTEN_IN_CHECKS.filter((c) => c.year === s.year).entries()) {
      const g = gradeCheck({ kind: "LISTEN_IN", code: check.code, answers: check.prompts.map((_, i) => (i + n + k) % (4 + k) !== 0) });
      if (typeof g === "string") throw new Error(g);
      await db.skillCheckResult.create({
        data: {
          centreId: ctx.centreId, studentId: u.id, kind: g.kind, code: g.code, subject: g.subject, yearLevel: g.yearLevel, answers: g.answers,
          score: g.score, total: g.total, percent: g.percent, steps: g.steps as unknown as Prisma.InputJsonValue, gaps: g.gaps,
          recordedById: tutorFor[g.subject], createdAt: new Date(sat.getTime() + (3 + k) * 3600 * 1000),
        },
      });
      results += 1;
    }
  }

  // Weekly groups: two weeks back (so each tutor has history) and two ahead.
  const occurrences = termOccurrences(SKILL_TIMETABLE, ctx.now, ctx.timeZone, 2, 2);
  for (const o of occurrences) {
    const session = await db.session.create({
      data: {
        title: o.slot.title, description: "Weekly group: each student works on their own steps of the Skill Map.", provider: "TEAMS",
        startTime: o.start, endTime: o.end, duration: o.slot.minutes, timezone: ctx.timeZone, status: o.status,
        sessionMode: o.slot.mode, physicalLocation: o.slot.room, tutorId: tutors[o.slot.tutor].id, centreId: ctx.centreId,
      },
    });
    const done = o.status === "COMPLETED";
    await db.studentSessionEnrollment.createMany({
      data: slotStudents(o.slotIndex).map((s) => ({
        sessionId: session.id, studentId: studentIds[s.email], centreId: ctx.centreId,
        ...(done ? { joinedAt: o.start, leftAt: o.end, completed: true } : {}),
      })),
    });
  }
  return { tutors: tutors.length, students: SKILL_STUDENTS.length, results, sessions: occurrences.length };
}
