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
import { centreTimezone } from "@/lib/academic/route-helpers";
import { CHILD_COOKIE, selectedChild } from "@/lib/parent-child";
import { levelLabel, yearLevelRange, type LevelSource } from "@/lib/tutoring/levels";
import { chronoAge, expectedYear, levelGap } from "@/lib/supervisor-analytics";
import { CHANGE_WORDS, LESSONS_PER_LEVEL, levelStory, nextStep, progressTag, readyForLevelTest, subjectName, yearName } from "@/lib/parent-overview";
import { formatInZone } from "@/lib/academic/timezone";
import { starsForStudent } from "@/lib/rewards/load";
import { PageBody } from "@/components/templates";
import { ParentAssessmentView, type ParentAssessmentData } from "./ParentAssessmentView";

const LESSON: Record<string, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  SUBMITTED: "Waiting for marking",
  MARKED: "Marked",
  NEEDS_REVISION: "Needs another go",
};
const words = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export default async function ParentAssessmentPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  const [children, jar, tz] = await Promise.all([
    prisma.user.findMany({ where: { parentId: user.id, role: "STUDENT" }, select: { id: true, name: true, dateOfBirth: true }, orderBy: { name: "asc" } }),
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
        lessonsCompleted: true,
        placedAt: true,
        currentAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
        initialAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
        lessonCompletions: {
          select: { id: true, status: true, percentageScore: true, completedAt: true, feedback: true, lesson: { select: { lessonNumber: true, title: true } } },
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
  const age = child.dateOfBirth ? chronoAge(child.dateOfBirth, now) : null;

  const d: ParentAssessmentData = {
    child: {
      name: child.name,
      meta: [age !== null ? `Age ${Math.floor(age)}` : null, placements.length ? yearLevelRange(placements.map((p) => p.currentAge.australianYear)) : null]
        .filter(Boolean)
        .join(" · "),
    },
    subjects: placements.map((p) => {
      const level = family(p.currentAge);
      const gap = age === null ? null : levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth);
      const done = Math.min(LESSONS_PER_LEVEL, p.lessonsCompleted);
      return {
        id: p.id,
        subject: p.subject,
        name: subjectName(p.subject),
        level,
        expected: age === null ? null : `Age-expected: ${yearName(expectedYear(age))}`,
        tag: gap === null ? null : progressTag(gap),
        done,
        // WF-12: the centre's rule (25 lessons at this level), not a stored flag that can disagree with the count
        next: nextStep(p.lessonsCompleted),
        ready: readyForLevelTest(p.lessonsCompleted),
        started: `Started at ${family(p.initialAge ?? p.currentAge)} on ${date(p.placedAt)}`,
        lessons: p.lessonCompletions.map((c) => ({
          id: c.id,
          number: c.lesson.lessonNumber,
          title: c.lesson.title,
          status: LESSON[c.status] ?? words(c.status),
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
