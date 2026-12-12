// @featuretrace:assessment-analytics — Class detail (template C): the class header, the students' level-vs-age gap chart (as on
// My Day) for the chosen subject (?subject=, URL-driven), and every student's level per subject with links to their assessment.
// Layer: frontend
// Data flow: auth → ClassCohort (centre-checked) + members' placements → studentGap → DivergingBars + DataTable
// Related: lib/supervisor/assessment-analytics.ts, app/dashboard/tutor/_home/MyDayView.tsx (the same chart),
//          app/dashboard/supervisor/class-assessment/page.tsx
// Tests: tests/api/assessment-analytics.test.ts, tests/assessment-phase5-6.spec.ts
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Star, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subjectName } from "@/lib/parent-overview";
import { studentGap } from "@/lib/supervisor/assessment-analytics";
import { DataTable, PageBody, RecordHeader, TD, TH } from "@/components/templates";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { gapBucket, GAP_BUCKETS, signed } from "@/components/charts/scale";
import { Segmented } from "@/components/ui/Segmented";
import { listHref } from "@/lib/list-params";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { ageInYears } from "@/lib/profile-rules";

const SUBJECTS = ["MATHEMATICS", "ENGLISH", "READING", "WRITING", "SCIENCE", "STEM"] as const;
const GAP_INK: Record<string, string> = { behind2: "#C2362B", behind1: "#A8521A", within: "#276B43", ahead: "#1F5C39" };
const LINK = "inline-flex min-h-11 items-center text-[13px] font-medium text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300";

export default async function ClassAssessmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ subject?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;
  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const [{ classId }, sp] = await Promise.all([params, searchParams]);
  const classData = await prisma.classCohort.findUnique({
    where: { id: classId },
    select: {
      id: true,
      name: true,
      subject: true,
      centreId: true,
      teacher: { select: { name: true } },
      members: {
        where: { status: "ACTIVE" },
        select: {
          student: {
            select: {
              id: true,
              name: true,
              dateOfBirth: true,
              studentAgeAssessments: {
                where: { status: { not: "ARCHIVED" } },
                select: {
                  id: true,
                  subject: true,
                  centreId: true,
                  currentAgeId: true,
                  lessonsCompleted: true,
                  readyForPromotion: true,
                  currentAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
                },
              },
            },
          },
        },
        orderBy: { joinedAt: "asc" },
      },
    },
  });

  // Multi-tenancy: another centre's class looks like a missing one.
  if (!classData || (user.role !== "SUPER_ADMIN" && classData.centreId !== user.centerId)) {
    redirect("/dashboard/supervisor/class-assessment");
  }

  const now = new Date();
  const base = `/dashboard/supervisor/class-assessment/${classData.id}`;
  // R2-1: each placement counts to the lessons its level has.
  const required = new Map((await withLessonsRequired(classData.members.flatMap((m) => m.student.studentAgeAssessments))).map((p) => [p.id, p.lessonsRequired]));
  const students = classData.members.map((m) => m.student);
  const present = SUBJECTS.filter((s) => students.some((st) => st.studentAgeAssessments.some((p) => p.subject === s)));
  const subject = present.find((s) => s === sp.subject) ?? null;

  const tz = await centreTimezone(classData.centreId);
  const rows = students
    .map((s) => ({
      ...s,
      age: ageInYears(s.dateOfBirth, now, tz),
      gap: studentGap(s.dateOfBirth, s.studentAgeAssessments, now, tz, subject),
      bySubject: new Map(s.studentAgeAssessments.map((p) => [p.subject, p])),
    }))
    .sort((a, b) => (a.gap ?? Infinity) - (b.gap ?? Infinity) || (a.name ?? "").localeCompare(b.name ?? ""));
  const charted = rows.filter((r) => r.gap !== null);
  const behind2 = charted.filter((r) => (r.gap as number) <= -2).length;
  const ready = students.reduce((a, s) => a + s.studentAgeAssessments.filter((p) => p.readyForPromotion).length, 0);
  const shown = subject ? [subject] : present;

  return (
    <PageBody>
      <RecordHeader
        name={classData.name}
        eyebrow="Class"
        icon={<Users className="h-6 w-6" />}
        meta={[classData.subject ? subjectName(classData.subject.toUpperCase()) : null, classData.teacher.name, `${students.length} student${students.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
        chips={
          <>
            {behind2 > 0 && <span className="inline-flex rounded-full bg-[#FDECEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200">{behind2} behind 2+ yrs</span>}
            {ready > 0 && <span className="inline-flex rounded-full bg-[#EEECFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#4E43B8] dark:bg-indigo-950/60 dark:text-indigo-200">{ready} ready for a level test</span>}
          </>
        }
      />

      {present.length > 1 && (
        <nav aria-label="Subject">
          <Segmented
            label="Subject"
            value={subject ?? "ALL"}
            options={[{ value: "ALL", label: "All subjects", href: base }, ...present.map((s) => ({ value: s, label: subjectName(s), href: listHref(base, {}, { subject: s }) }))]}
          />
        </nav>
      )}

      {charted.length > 0 ? (
        <DivergingBars
          title={`Students: level vs age${subject ? ` · ${subjectName(subject)}` : ""}`}
          note={subject ? "assessment age minus actual age, years" : "average across subjects, assessment age minus actual age, years"}
          rows={charted.map((r) => ({ label: r.name ?? "Student", value: r.gap as number }))}
        />
      ) : (
        <p className="rounded-card border border-line bg-white px-6 py-6 text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          No placed students with a date of birth{subject ? ` in ${subjectName(subject)}` : ""} yet.
        </p>
      )}

      {students.length === 0 ? (
        <p className="text-sm text-ink-2 dark:text-gray-300">No active students in this class.</p>
      ) : (
        <DataTable caption={`Students in ${classData.name}, furthest behind first`} minWidth={640 + shown.length * 110}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Student</th>
              <th scope="col" className={`${TH} text-right`}>Age</th>
              <th scope="col" className={`${TH} text-right`}>Gap</th>
              {shown.map((s) => <th key={s} scope="col" className={TH}>{subjectName(s)}</th>)}
              <th scope="col" className={TH}><span className="sr-only">Links</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const bucket = r.gap === null ? null : gapBucket(r.gap);
              return (
                <tr key={r.id}>
                  <th scope="row" className={`${TD} text-left font-medium`}>{r.name ?? "Student"}</th>
                  <td className={`${TD} text-right tabular-nums text-ink-2 dark:text-gray-300`}>{r.age ?? "—"}</td>
                  <td className={`${TD} whitespace-nowrap text-right`}>
                    {r.gap === null || !bucket ? (
                      <span className="text-ink-3 dark:text-gray-400">—</span>
                    ) : (
                      <span className="font-mono text-xs font-semibold dark:!text-gray-100" style={{ color: GAP_INK[bucket] }}>
                        {signed(r.gap)} yrs
                        <span className="sr-only"> ({GAP_BUCKETS.find((b) => b.key === bucket)?.label})</span>
                      </span>
                    )}
                  </td>
                  {shown.map((s) => {
                    const p = r.bySubject.get(s);
                    return (
                      <td key={s} className={TD}>
                        {p ? (
                          <span className="flex flex-col">
                            <span className="font-medium">{p.currentAge.displayLabel}{p.currentAge.australianYear ? ` · ${p.currentAge.australianYear}` : ""}</span>
                            <span className="flex items-center gap-1 text-xs text-ink-2 dark:text-gray-300">
                              {p.lessonsCompleted}/{required.get(p.id) ?? 0} lessons
                              {p.readyForPromotion && (
                                <>
                                  <Star className="h-3 w-3 text-[#4E43B8] dark:text-indigo-300" aria-hidden="true" />
                                  <span>ready</span>
                                </>
                              )}
                            </span>
                          </span>
                        ) : (
                          <span className="text-ink-3 dark:text-gray-400">Not placed</span>
                        )}
                      </td>
                    );
                  })}
                  <td className={`${TD} whitespace-nowrap`}>
                    <Link href={`/dashboard/tutor/students/${r.id}/assessment`} aria-label={`Assessment for ${r.name ?? "student"}`} className={LINK}>Assessment</Link>
                    <span className="mx-1.5 text-ink-3" aria-hidden="true">·</span>
                    <Link href={`/dashboard/tutor/students/${r.id}/assessment/report`} aria-label={`Report for ${r.name ?? "student"}`} className={LINK}>Report</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </PageBody>
  );
}
