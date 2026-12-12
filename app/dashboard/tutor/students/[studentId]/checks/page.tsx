// @featuretrace:skill-map — A student's checks: give a Starting Point Check or Listen-in Check on screen, see past results.
// Layer: frontend
// Data flow: auth() → student (centre + tutor guard) → SkillCheckResult list, or one check's questions with the key removed → forms POST /api/v1/skill-checks (centre-scoped)
// Related: app/api/v1/skill-checks/route.ts
//          lib/curriculum/papers.ts
//          lib/curriculum/listen-in.ts
// Tests: tests/api/skill-checks.test.ts
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ageInYears } from "@/lib/profile-rules";
import { isTutorsStudent } from "@/lib/tutor-student-access";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { ListPage, secondaryButton } from "@/components/templates";
import { Card } from "@/components/ui/Card";
import { isSkillSubject, SKILL_SUBJECTS } from "@/lib/curriculum";
import { LISTEN_IN_CHECKS, listenInCheck } from "@/lib/curriculum/listen-in";
import { startingPointCheck } from "@/lib/curriculum/papers";
import { TERMS, YEAR_LEVELS, yearForAge, yearLabel, yearTag, type SkillSubject } from "@/lib/curriculum/terms";
import { ListenInForm } from "./ListenInForm";
import { StartingPointForm } from "./StartingPointForm";

const SUBJECT_LABEL: Record<SkillSubject, string> = { MATHEMATICS: "Mathematics", ENGLISH: "English" };
const ADVICE: Record<string, string> = { START_BELOW: "Start on the year below", START_HERE: "Start on this year", TRY_ABOVE: "Try the year above" };

export default async function StudentChecksPage({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ subject?: string; year?: string; form?: string; listen?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!["TEACHER", "ASSESSOR", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role) || !user.centerId) redirect("/dashboard");

  const { studentId } = await params;
  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, name: true, role: true, centerId: true, dateOfBirth: true } });
  if (!student || student.role !== "STUDENT" || student.centerId !== user.centerId) notFound();
  if (user.role === "TEACHER" && !(await isTutorsStudent(user.id, user.centerId, studentId))) notFound();

  const sp = await searchParams;
  const base = `/dashboard/tutor/students/${studentId}/checks`;
  const first = student.name?.split(" ")[0] || "the student";
  // ── One Starting Point Check, key removed ──
  if (sp.subject && isSkillSubject(sp.subject) && (sp.form === "A" || sp.form === "B")) {
    const year = Number(sp.year);
    if (!Number.isInteger(year) || year < 0 || year > 10 || sp.year === "") notFound();
    const paper = startingPointCheck(sp.subject, year, sp.form);
    return (
      <ListPage eyebrow={`${TERMS.startingPoint} · ${student.name}`} title={paper.title} description={`${paper.totalMarks} questions, about ${paper.timeLimit} minutes. Hand the device to ${first}, or enter their answers. Marking happens when you save.`}>
        <StartingPointForm
          studentId={studentId}
          back={base}
          paper={{ subject: paper.subject, year, form: sp.form, code: paper.code }}
          questions={paper.questions.map((q) => ({ id: q.id, text: q.text, options: q.options ?? null, passage: q.passage ?? null }))}
        />
      </ListPage>
    );
  }

  // ── One Listen-in Check ──
  if (sp.listen) {
    const check = listenInCheck(sp.listen);
    if (!check) notFound();
    return (
      <ListPage eyebrow={`${TERMS.listenIn} · ${student.name}`} title={check.title} description={check.instructions}>
        <ListenInForm studentId={studentId} back={base} code={check.code} prompts={check.prompts} />
      </ListPage>
    );
  }

  // ── Index: start a check, past results ──
  const [results, timeZone, placements] = await Promise.all([
    prisma.skillCheckResult.findMany({
      where: { studentId, centreId: user.centerId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, kind: true, code: true, score: true, total: true, percent: true, gaps: true, recommendation: true, placementId: true, createdAt: true, recordedBy: { select: { name: true } } },
    }),
    centreTimezone(user.centerId),
    prisma.studentAgeAssessment.findMany({ where: { studentId, status: { not: "ARCHIVED" } }, select: { subject: true, currentAge: { select: { australianYear: true } } } }),
  ]);
  const age = ageInYears(student.dateOfBirth, new Date(), timeZone);
  const suggested = Math.min(10, Math.max(0, age === null ? 3 : yearForAge(age)));

  return (
    <ListPage
      eyebrow="Student"
      title={`Checks for ${student.name}`}
      description={`Give a ${TERMS.startingPoint} to find where to start, or a ${TERMS.listenIn} to hear early reading and number skills.`}
      actions={<Link href={`/dashboard/tutor/students/${studentId}`} className={secondaryButton}>Back to {first}</Link>}
    >
      <Card className="p-5">
        <h2 className="text-lg font-semibold text-ink dark:text-white">{TERMS.startingPoint}</h2>
        <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">
          Pick the year {first} is in at school{age !== null ? ` (age ${age}: ${yearLabel(suggested)} is usual)` : ""}. Form B is for a second sitting.
        </p>
        {SKILL_SUBJECTS.map((subject) => {
          const placed = placements.find((p) => p.subject === subject);
          return (
            <div key={subject} className="mt-4">
              <h3 className="text-sm font-medium text-ink dark:text-white">
                {SUBJECT_LABEL[subject]}
                <span className="ml-2 font-normal text-ink-2 dark:text-gray-300">{placed ? `working at ${placed.currentAge.australianYear ?? "a level"}` : "no level yet"}</span>
              </h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {YEAR_LEVELS.map((y) => (
                  <li key={y} className={`flex overflow-hidden rounded-full border ${y === suggested ? "border-ink dark:border-white" : "border-line dark:border-gray-600"}`}>
                    {(["A", "B"] as const).map((form) => (
                      <Link key={form} href={`${base}?subject=${subject}&year=${y}&form=${form}`} aria-label={`${SUBJECT_LABEL[subject]}, ${yearLabel(y)}, Form ${form}`} className="flex min-h-[44px] min-w-[44px] items-center justify-center px-3 text-sm text-ink hover:bg-ink hover:text-paper dark:text-gray-100 dark:hover:bg-white dark:hover:text-gray-900">
                        {yearTag(y)}{form}
                      </Link>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-semibold text-ink dark:text-white">{TERMS.listenIn}</h2>
        <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">{first} answers aloud; you tap right or not yet. About three minutes each.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {LISTEN_IN_CHECKS.map((c) => (
            <li key={c.code}>
              <Link href={`${base}?listen=${c.code}`} className="flex min-h-[44px] items-center justify-between gap-3 rounded-card border border-line px-4 py-2 text-sm text-ink hover:border-ink dark:border-gray-600 dark:text-gray-100">
                <span>{c.title}</span>
                <span className="font-mono text-xs text-ink-3 dark:text-gray-400">{yearLabel(c.year)} · {c.prompts.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="text-lg font-semibold text-ink dark:text-white">Results</h2>
        {results.length === 0 ? (
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">No checks recorded yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line dark:divide-gray-700">
            {results.map((r) => (
              <li key={r.id} className="py-3 text-sm text-ink dark:text-gray-100">
                <p>
                  <span className="font-mono text-xs">{r.code}</span> <strong>{r.score} of {r.total}</strong> ({r.percent}%)
                  {r.recommendation && ` · ${ADVICE[r.recommendation] ?? r.recommendation}`}
                  {r.placementId && " · placed from this result"}
                </p>
                <p className="text-ink-2 dark:text-gray-300">
                  {formatInZone(r.createdAt, timeZone, "date")} · {r.recordedBy.name}
                  {r.gaps.length > 0 && <> · teach first: <span className="font-mono text-xs">{r.gaps.join(", ")}</span></>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </ListPage>
  );
}
