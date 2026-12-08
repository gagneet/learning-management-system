// @featuretrace:skill-map — Tutor Skill Map: browse every step by subject and year, open its Quick Check with worked answers, and print Starting Point Checks and Level Tests.
// Layer: frontend
// Data flow: auth() → lib/curriculum (steps, papers; global platform content, no centre data) → step cards or one paper
// Related: lib/curriculum/index.ts
//          lib/curriculum/papers.ts
//          lib/curriculum/ac9.ts
// Tests: tests/api/skill-map.test.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ListPage } from "@/components/templates";
import { Card } from "@/components/ui/Card";
import { ALL_STEPS, isSkillSubject, SKILL_MAP, SKILL_SUBJECTS } from "@/lib/curriculum";
import { AC9_ATTRIBUTION, describeCode } from "@/lib/curriculum/ac9";
import { levelTest, startingPointCheck, START_BELOW, TRY_ABOVE, type CheckQuestion, type Paper, type PaperQuestion } from "@/lib/curriculum/papers";
import { codeOf, ladder, stepExercise, stepsFor, type StepDef } from "@/lib/curriculum/skill-map";
import { TERMS, YEAR_LEVELS, yearLabel, yearTag, type SkillSubject } from "@/lib/curriculum/terms";

const STAFF = ["TEACHER", "ASSESSOR", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];
const SUBJECT_LABEL: Record<SkillSubject, string> = { MATHEMATICS: "Mathematics", ENGLISH: "English" };
const BASE = "/dashboard/tutor/skill-map";

const chip = (on: boolean): string =>
  `inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium ${on ? "border-ink bg-ink text-paper dark:border-white dark:bg-white dark:text-gray-900" : "border-line text-ink-2 hover:border-ink dark:border-gray-600 dark:text-gray-300"}`;

type PaperKind = "A" | "B" | "LT";

function paperFor(subject: SkillSubject, year: number, kind: PaperKind): Paper<PaperQuestion | CheckQuestion> {
  return kind === "LT" ? levelTest(subject, year) : startingPointCheck(subject, year, kind);
}

function StepCard({ step, subject }: { step: StepDef; subject: SkillSubject }) {
  const topic = SKILL_MAP[subject].topics.find((t) => t.code === step.topic);
  const rungs = ladder(ALL_STEPS, subject, step.topic);
  const exercise = stepExercise(step);
  return (
    <Card className="p-5">
      <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{codeOf(step)} · {topic?.title}</p>
      <h2 className="mt-1 text-lg font-semibold text-ink dark:text-white">{step.title}</h2>
      <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">{step.goal}.</p>

      <ul className="mt-3 space-y-1 text-sm text-ink-2 dark:text-gray-300">
        {step.codes.map((c) => (
          <li key={c}><span className="font-mono text-xs">{c}</span> {describeCode(c)}</li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-ink-2 dark:text-gray-300">
        <span className="font-medium">{TERMS.ladder}:</span>{" "}
        {rungs.map((r, i) => (
          <span key={codeOf(r)}>
            {i > 0 && " → "}
            {codeOf(r) === codeOf(step) ? (
              <strong className="font-mono text-xs">{codeOf(r)}</strong>
            ) : (
              <Link className="font-mono text-xs underline" href={`${BASE}?subject=${subject}&year=${r.year}#${codeOf(r)}`}>{codeOf(r)}</Link>
            )}
          </span>
        ))}
      </p>

      <details className="mt-3">
        <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-medium text-ink dark:text-white">{TERMS.quickCheck}: questions, answers and worked solutions</summary>
        {step.passage && <p className="mt-2 rounded-card border border-line p-3 font-read text-sm text-ink dark:border-gray-600 dark:text-gray-100">{step.passage}</p>}
        <ol className="mt-2 list-decimal space-y-3 pl-5 text-sm text-ink dark:text-gray-100">
          {exercise.questions.map((q, i) => {
            const key = exercise.expectedAnswers[i].answer;
            return (
              <li key={q.question}>
                <p>{q.question}</p>
                {q.options && <p className="text-ink-2 dark:text-gray-300">Options: {q.options.join(" · ")}</p>}
                <p><span className="font-medium">Answer:</span> {q.options ? q.options[key] : key}</p>
                <p className="text-ink-2 dark:text-gray-300"><span className="font-medium">Hint:</span> {q.hint}</p>
                <p className="text-ink-2 dark:text-gray-300"><span className="font-medium">{TERMS.workedSolution}:</span> {q.explanation}</p>
              </li>
            );
          })}
        </ol>
      </details>
    </Card>
  );
}

function PaperView({ paper, withKey, back }: { paper: Paper<PaperQuestion | CheckQuestion>; withKey: boolean; back: string }) {
  const here = `${back}&paper=${paper.code.startsWith("LT") ? "LT" : paper.code.slice(-1)}`;
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap gap-2 print:hidden">
        <Link className={chip(false)} href={back}>Back to steps</Link>
        <Link className={chip(withKey)} href={here}>Tutor copy (with answers)</Link>
        <Link className={chip(!withKey)} href={`${here}&key=0`}>Student copy (no answers)</Link>
      </p>
      <Card className="p-5">
        <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{paper.code} · {paper.totalMarks} marks · {paper.timeLimit} minutes</p>
        <h2 className="mt-1 text-lg font-semibold text-ink dark:text-white">{paper.title}</h2>
        {withKey ? (
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">{paper.instructions}</p>
        ) : (
          <p className="mt-4 text-sm text-ink dark:text-gray-100">Name: ______________________ &nbsp; Date: ____________</p>
        )}
        <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm text-ink dark:text-gray-100">
          {paper.questions.map((q) => (
            <li key={q.id}>
              {"passage" in q && q.passage && <p className="mb-2 rounded-card border border-line p-3 font-read dark:border-gray-600">{q.passage}</p>}
              <p>{q.text}</p>
              {q.options && <p className="mt-1 text-ink-2 dark:text-gray-300">{q.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join("    ")}</p>}
              {withKey ? (
                <p className="mt-1 text-ink-2 dark:text-gray-300">
                  <span className="font-medium">Answer:</span> {q.correctAnswer} <span className="font-mono text-xs">· {q.stepCode} · {q.curriculumCode}</span>
                  {"explanation" in q && <> · {q.explanation}</>}
                </p>
              ) : (
                !q.options && <p className="mt-2">Answer: ____________</p>
              )}
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

export default async function SkillMapPage({ searchParams }: { searchParams: Promise<{ subject?: string; year?: string; paper?: string; key?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!STAFF.includes(session.user.role)) redirect("/dashboard");

  const sp = await searchParams;
  const subject: SkillSubject = sp.subject && isSkillSubject(sp.subject) ? sp.subject : "MATHEMATICS";
  const asked = Number(sp.year);
  const year = Number.isInteger(asked) && asked >= 0 && asked <= 10 && sp.year !== "" && sp.year !== undefined ? asked : 0;
  const kind: PaperKind | null = sp.paper === "A" || sp.paper === "B" || sp.paper === "LT" ? sp.paper : null;
  const steps = stepsFor(ALL_STEPS, subject, year);
  const here = `${BASE}?subject=${subject}&year=${year}`;

  return (
    <ListPage
      eyebrow="Content"
      title={TERMS.map}
      description={`Every ${TERMS.step.toLowerCase()} in English and Mathematics from Foundation to Year 10, with its ${TERMS.quickCheck}, worked solutions and the papers for each year. Aligned to the Australian Curriculum, Version 9.0.`}
    >
      <nav aria-label="Subject and year" className="space-y-3 print:hidden">
        <p className="flex flex-wrap gap-2">
          {SKILL_SUBJECTS.map((s) => (
            <Link key={s} className={chip(s === subject)} aria-current={s === subject ? "page" : undefined} href={`${BASE}?subject=${s}&year=${year}`}>{SUBJECT_LABEL[s]}</Link>
          ))}
        </p>
        <p className="flex flex-wrap gap-2">
          {YEAR_LEVELS.map((y) => (
            <Link key={y} className={chip(y === year)} aria-current={y === year ? "page" : undefined} aria-label={yearLabel(y)} href={`${BASE}?subject=${subject}&year=${y}`}>{yearTag(y)}</Link>
          ))}
        </p>
      </nav>

      {kind ? (
        <PaperView paper={paperFor(subject, year, kind)} withKey={sp.key !== "0"} back={here} />
      ) : (
        <>
          <Card className="p-5 print:hidden">
            <h2 className="text-lg font-semibold text-ink dark:text-white">Papers for {SUBJECT_LABEL[subject]}, {yearLabel(year)}</h2>
            <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">
              The {TERMS.startingPoint} shows where a new student should begin: under {Math.round(START_BELOW * 100)}% try the year below, {Math.round(TRY_ABOVE * 100)}% or more try the year above.
              Forms A and B test the same steps with different questions. The {TERMS.levelTest} closes the level.
            </p>
            <p className="mt-3 flex flex-wrap gap-2">
              <Link className={chip(false)} href={`${here}&paper=A`}>{TERMS.startingPoint}, Form A</Link>
              <Link className={chip(false)} href={`${here}&paper=B`}>{TERMS.startingPoint}, Form B</Link>
              <Link className={chip(false)} href={`${here}&paper=LT`}>{TERMS.levelTest}</Link>
            </p>
          </Card>
          <ul className="space-y-4">
            {steps.map((s) => (
              <li key={codeOf(s)} id={codeOf(s)}><StepCard step={s} subject={subject} /></li>
            ))}
          </ul>
        </>
      )}

      <p className="text-xs text-ink-3 dark:text-gray-400">{AC9_ATTRIBUTION} Lessons, questions and worked solutions are AetherLearn&apos;s own.</p>
    </ListPage>
  );
}
