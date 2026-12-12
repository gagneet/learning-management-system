// @featuretrace:parent-assessment — Year levels & progress for the selected child: converts every level to a Year level on the server.
// Layer: frontend
// Data flow: auth (PARENT) → children → selectedChild(al_child cookie) → placements (levelLabel FAMILY) + starsForStudent → levelStory → ParentAssessmentView (centre-scoped)
// Related: lib/tutoring/levels.ts
//          lib/parent-overview.ts
//          lib/rewards/load.ts
//          app/dashboard/parent/assessment/ParentAssessmentView.tsx
// Tests: tests/api/parent-assessment-view.test.ts, tests/tutoring-levels.spec.ts
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone, zonedParts } from "@/lib/academic/route-helpers";
import { CHILD_COOKIE, selectedChild } from "@/lib/parent-child";
import { levelLabel, yearLevelRange, type LevelSource } from "@/lib/tutoring/levels";
import { levelGap } from "@/lib/supervisor-analytics";
import { expectedSchoolYear } from "@/lib/academic/school-terms";
import { CHANGE_WORDS, completionsAtLevel, levelStory, progressTag, subjectName, yearName } from "@/lib/parent-overview";
import { lessonVerdict, levelProgress, nextStepText, VERDICT_LABEL } from "@/lib/academic/promotion-readiness";
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { masteryRulesFor } from "@/lib/tutoring/mastery-rules-db";
import { DEFAULT_RULES } from "@/lib/tutoring/mastery-rules";
import { formatInZone } from "@/lib/academic/timezone";
import { starsForStudent } from "@/lib/rewards/load";
import { PageBody } from "@/components/templates";
import { ParentAssessmentView, type ParentAssessmentData } from "./ParentAssessmentView";
import { decimalAge } from "@/lib/profile-rules";

/** Lessons not yet handed in (handed-in ones are told by lessonVerdict). */
const LESSON: Record<string, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
};
const words = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export default async function ParentAssessmentPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  const [children, jar, tz] = await Promise.all([
    prisma.user.findMany({ where: { parentId: user.id, role: "STUDENT" }, select: { id: true, name: true, dateOfBirth: true, foundationYear: true }, orderBy: { name: "asc" } }),
    cookies(),
    centreTimezone(user.centerId),
  ]);
  const child = selectedChild(children.map((c) => ({ ...c, name: c.name ?? "Your child" })), jar.get(CHILD_COOKIE)?.value);

  if (!child) {
    return (
      <PageBody audience="student">
        <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-ink dark:text-white">Assessment Progress</h1>
        <p className="text-ink-2 dark:text-gray-300">No children found on your account.</p>
      </PageBody>
    );
  }

  const [placements, stars] = await Promise.all([
    prisma.studentAgeAssessment.findMany({
      where: { studentId: child.id, status: { not: "ARCHIVED" } },
      select: {
        id: true,
        subject: true,
        centreId: true,
        currentAgeId: true,
        status: true,
        readyForPromotion: true,
        lessonsCompleted: true,
        placedAt: true,
        currentAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
        initialAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
        lessonCompletions: {
          select: { id: true, status: true, percentageScore: true, score: true, maxScore: true, completedAt: true, feedback: true, lesson: { select: { lessonNumber: true, title: true, assessmentAgeId: true } } },
          orderBy: { lesson: { lessonNumber: "asc" } },
        },
        historyLog: {
          select: {
            id: true,
            changeType: true,
            reason: true,
            createdAt: true,
            fromAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
            toAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        promotionAttempts: {
          where: { submittedAt: { not: null } },
          select: {
            id: true,
            outcome: true,
            percentageScore: true,
            startedAt: true,
            promotionTest: { select: { title: true } },
            promotedToAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
          },
          orderBy: { startedAt: "desc" },
          take: 3,
        },
      },
      orderBy: { subject: "asc" },
    }),
    starsForStudent(child.id, 5),
  ]);

  const now = new Date();
  const date = (d: Date) => formatInZone(d, tz, "date");
  // Families see Year levels only: every level becomes a label here, so no assessment age reaches the browser.
  const family = (age: LevelSource) => levelLabel(age, "FAMILY");
  const age = decimalAge(child.dateOfBirth, now, tz);
  // R2-4: the school year (recorded, else from date of birth with the cut-off), the same all year
  const expectedYr = expectedSchoolYear(child.dateOfBirth, child.foundationYear, zonedParts(now, tz).year);
  // R2-1: "Mastered" only at the child's pass mark; below it "Needs another go".
  const passMark = ((await masteryRulesFor(user.centerId, [child.id])).get(child.id) ?? DEFAULT_RULES).passMark;
  const lessonWords = (c: Parameters<typeof lessonVerdict>[0]) => {
    const v = lessonVerdict(c, passMark);
    return v ? VERDICT_LABEL[v] : (LESSON[c.status] ?? words(c.status));
  };

  const d: ParentAssessmentData = {
    child: {
      name: child.name,
      meta: [age !== null ? `Age ${Math.floor(age)}` : null, placements.length ? yearLevelRange(placements.map((p) => p.currentAge.australianYear)) : null]
        .filter(Boolean)
        .join(" · "),
    },
    subjects: (await withLessonsRequired(placements)).map((p) => {
      const level = family(p.currentAge);
      const gap = age === null ? null : levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth);
      // R2-1: every lesson the level has, each at the pass mark (same rule as the student and tutor see)
      const lp = levelProgress(p.lessonsCompleted, p.lessonsRequired, p.readyForPromotion || p.status === "PROMOTION_PENDING");
      return {
        id: p.id,
        subject: p.subject,
        name: subjectName(p.subject),
        level,
        expected: expectedYr === null ? null : `Age-expected: ${yearName(expectedYr)}`,
        tag: gap === null ? null : progressTag(gap),
        done: lp.mastered,
        total: lp.required,
        next: nextStepText(lp),
        ready: lp.ready,
        started: `Started at ${family(p.initialAge ?? p.currentAge)} on ${date(p.placedAt)}`,
        // R2-10: only this level's lessons (a promoted student's earlier lessons stay with the level they were done at)
        lessons: completionsAtLevel(p.lessonCompletions, p.currentAgeId).map((c) => ({
          id: c.id,
          number: c.lesson.lessonNumber,
          title: c.lesson.title,
          status: lessonWords(c),
          score: c.percentageScore === null ? null : Math.round(c.percentageScore),
          when: c.completedAt ? date(c.completedAt) : null,
          feedback: c.feedback,
        })),
        tests: p.promotionAttempts.map((a) => ({
          id: a.id,
          title: a.promotionTest.title,
          score: a.percentageScore === null ? null : Math.round(a.percentageScore),
          outcome: words(a.outcome),
          promotedTo: a.promotedToAge ? family(a.promotedToAge) : null,
          when: date(a.startedAt),
        })),
        // WF-12: told so it agrees with the level shown above (newest first)
        history: levelStory(
          level,
          p.historyLog.map((h) => ({
            id: h.id,
            change: CHANGE_WORDS[h.changeType] ?? words(h.changeType),
            from: h.fromAge ? family(h.fromAge) : null,
            to: family(h.toAge),
            when: date(h.createdAt),
            reason: h.reason,
          })),
        ),
      };
    }),
    stars: {
      total: stars.total,
      recent: stars.recent.map((s) => ({ id: s.id, label: s.label, tutor: s.tutorName, when: date(s.createdAt), note: s.note })),
    },
  };

  return <ParentAssessmentView d={d} />;
}
