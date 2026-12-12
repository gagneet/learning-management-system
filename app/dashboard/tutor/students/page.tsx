// @featuretrace:tutor-student-scope — My Students: the list is the tutor's own; a search covers the whole centre unless the centre switch is on (AUD-logic-3).
// Layer: frontend
// Data flow: tutorsOwnOnlyFor + studentReadWhere → User search (centre-scoped)
// @featuretrace:tutor-students — My Students (template B): server-side search, course filter, sort and pages; a table of year, levels, level gap, last session, flags.
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_STUDENTS_SPEC) → User (tutorStudentWhere: this tutor's courses or sessions, centre-scoped) + placements, last session, open items → DataTable
// Related: lib/list-specs.ts, components/list/ListToolbar.tsx
//          lib/tutor-students.ts
//          components/tutoring/LevelGapBar.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentReadWhere, tutorsOwnOnlyFor } from "@/lib/tutor-student-access";
import { escapeLike, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_STUDENTS_SPEC } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { SubjectChip } from "@/components/ui/Chip";
import { LevelGapBar } from "@/components/tutoring/LevelGapBar";
import { averageGap, flagCountsSelect, flagsFor, schoolYearLabel, subjectShort, tutorStudentWhere, type FlagTone } from "@/lib/tutor-students";
import { centreTimezone, zonedParts } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";

const BASE = "/dashboard/tutor/students";
const FLAG_CLS: Record<FlagTone, string> = {
  help: "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/50 dark:text-red-200",
  warn: "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/50 dark:text-amber-200",
  info: "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/50 dark:text-blue-200",
  good: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/50 dark:text-green-200",
};

export default async function TutorStudentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  const now = new Date();
  const p = parseListParams(await searchParams, TUTOR_STUDENTS_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_STUDENTS_SPEC);
  if (!user.centerId) redirect("/dashboard");
  const mine = tutorStudentWhere(user.id, user.centerId);
  // AUD-logic-3: the list is "my students"; a search finds every student the tutor may open (the whole centre unless
  // the centre keeps tutors to their own).
  const [ownOnly, readable] = await Promise.all([tutorsOwnOnlyFor(user.centerId), studentReadWhere(user)]);
  const timeZone = await centreTimezone(user.centerId);
  const where: Prisma.UserWhereInput = {
    AND: [p.q ? readable : mine, ...(p.filters.course ? [{ enrollments: { some: { courseId: p.filters.course } } }] : [])],
    ...(p.q && {
      OR: [
        { name: { contains: escapeLike(p.q), mode: "insensitive" } },
        { email: { contains: escapeLike(p.q), mode: "insensitive" } },
      ],
    }),
  };

  const [courses, total, allStudents, enrolmentStats, rows] = await Promise.all([
    prisma.course.findMany({ where: { teacherId: user.id }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prisma.user.count({ where }),
    prisma.user.count({ where: mine }),
    prisma.enrollment.aggregate({ where: { course: { teacherId: user.id } }, _count: true, _avg: { progress: true } }),
    prisma.user.findMany({
      where,
      orderBy: p.sort === "joined" ? [{ createdAt: p.dir }, { name: "asc" }] : [{ name: p.dir }],
      skip: p.skip,
      take: p.take,
      select: {
        id: true, name: true, email: true, dateOfBirth: true, foundationYear: true,
        studentAgeAssessments: {
          select: { subject: true, readyForPromotion: true, currentAge: { select: { displayLabel: true, ageYear: true, ageMonth: true } } },
          orderBy: { subject: "asc" },
        },
        // Last session and absence are about this tutor's own sessions, not another tutor's.
        studentSessionEnrollments: {
          where: { session: { tutorId: user.id, startTime: { lte: now } } },
          orderBy: { session: { startTime: "desc" } },
          take: 1,
          select: { session: { select: { title: true, startTime: true } } },
        },
        ...flagCountsSelect(user.id, now),
      },
    }),
  ]);

  const students = rows.map((s) => {
    const last = s.studentSessionEnrollments[0]?.session ?? null;
    return {
      id: s.id,
      name: s.name,
      email: s.email,
      year: schoolYearLabel(s.dateOfBirth, s.foundationYear, zonedParts(now, timeZone).year),
      levels: s.studentAgeAssessments.map((a) => ({ subject: subjectShort(a.subject), label: a.currentAge.displayLabel })),
      gap: averageGap(s.dateOfBirth, s.studentAgeAssessments.map((a) => a.currentAge), now, timeZone),
      last,
      flags: flagsFor(s, s.studentAgeAssessments.some((a) => a.readyForPromotion)),
    };
  });

  return (
    <ListPage
      title="My Students"
      description={`${allStudents} students in your sessions and courses · ${enrolmentStats._count} course enrolments · average progress ${Math.round(enrolmentStats._avg.progress ?? 0)}%`}
      toolbar={
        <ListToolbar
          id="students"
          label="Students"
          searchLabel={ownOnly ? "Search name or email" : "Search name or email (whole centre)"}
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["student", "students"]}
          selects={[
            { name: "course", label: "Course", value: p.filters.course, any: "All courses", options: courses.map((c) => [c.id, c.title] as const) },
            { name: "sort", label: "Sort by", value: p.sort, options: [["name", "Name"], ["joined", "Date joined"]] },
            { name: "dir", label: "Order", value: p.dir, options: [["asc", "A–Z / oldest first"], ["desc", "Z–A / newest first"]] },
          ]}
        />
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {students.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No students yet. They appear here when they enrol in your courses or are booked into your sessions." />
      ) : (
        <DataTable caption="My students" minWidth={880}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Student</th>
              <th scope="col" className={TH}>Year</th>
              <th scope="col" className={TH}>Level by subject</th>
              <th scope="col" className={TH}>Level vs age</th>
              <th scope="col" className={TH}>Last session</th>
              <th scope="col" className={TH}>Flags</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="hover:bg-paper dark:hover:bg-gray-700/40">
                <td className={TD}>
                  <Link href={`${BASE}/${s.id}`} className="inline-flex min-h-6 items-center font-semibold text-ink underline-offset-4 hover:underline dark:text-white [@media(pointer:coarse)]:min-h-11">
                    {s.name}
                  </Link>
                  <span className="block text-xs text-ink-2 dark:text-gray-300">{s.email}</span>
                </td>
                <td className={`${TD} whitespace-nowrap`}>{s.year ?? <span className="text-ink-2 dark:text-gray-300">—</span>}</td>
                <td className={TD}>
                  {s.levels.length === 0 ? (
                    <span className="text-xs text-ink-2 dark:text-gray-300">Not placed</span>
                  ) : (
                    <span className="flex flex-wrap gap-1">
                      {s.levels.map((l) => (
                        <SubjectChip key={l.subject} subject={`${l.subject} ${l.label}`} />
                      ))}
                    </span>
                  )}
                </td>
                <td className={TD}>
                  <LevelGapBar gap={s.gap} />
                </td>
                <td className={TD}>
                  {s.last ? (
                    <>
                      <time dateTime={s.last.startTime.toISOString()} className="whitespace-nowrap">
                        {formatInZone(s.last.startTime, timeZone, "dayDate")}
                      </time>
                      <span className="block max-w-[180px] truncate text-xs text-ink-2 dark:text-gray-300">{s.last.title}</span>
                    </>
                  ) : (
                    <span className="text-xs text-ink-2 dark:text-gray-300">None yet</span>
                  )}
                </td>
                <td className={TD}>
                  {s.flags.length === 0 ? (
                    <span className="text-xs text-ink-2 dark:text-gray-300">On track</span>
                  ) : (
                    <ul className="flex flex-wrap gap-1" aria-label={`Flags for ${s.name}`}>
                      {s.flags.map((f) => (
                        <li key={f.key} className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${FLAG_CLS[f.tone]}`}>
                          {f.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
