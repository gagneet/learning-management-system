// @featuretrace:lesson-plans — The paper lesson pack (LP-4): student copy = worksheet in three tiers; answer copy (staff only) = tutor plan + worksheet with the key.
// Layer: frontend
// Data flow: Skill Map page (staff only, ?pack=) → plan resolved for the centre + step → packWorksheet → print (A4, same CSS as the Practice Sheet) (centre-scoped)
// Related: lib/curriculum/paper-pack.ts
//          components/curriculum/LessonPlanView.tsx
//          app/dashboard/tutor/skill-map/page.tsx
// Tests: tests/api/paper-pack.test.ts
import Link from "next/link";
import QRCode from "qrcode";
import { Card } from "@/components/ui/Card";
import { PrintButton } from "@/components/ui/PrintButton";
import LessonPlanView from "@/components/curriculum/LessonPlanView";
import { passageOf, type LessonPlan } from "@/lib/curriculum/lesson-plan";
import { packWorksheet } from "@/lib/curriculum/paper-pack";
import { codeOf, type StepDef } from "@/lib/curriculum/skill-map";
import { TERMS } from "@/lib/curriculum/terms";

const chip = (on: boolean): string =>
  `inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium ${on ? "border-ink bg-ink text-paper dark:border-white dark:bg-white dark:text-gray-900" : "border-line text-ink-2 hover:border-ink dark:border-gray-600 dark:text-gray-300"}`;

/** `back` is the Skill Map list for the step's subject and year; `variant` picks the Maths numbers (New numbers = the next one). */
export default async function LessonPackView({ step, plan, withKey, variant, back }: { step: StepDef; plan: LessonPlan; withKey: boolean; variant: number; back: string }) {
  const code = codeOf(step);
  const tiers = packWorksheet(plan, step, variant);
  const passage = passageOf(plan) ?? step.passage ?? null;
  // Same tag as the Practice Sheet: ties a scanned sheet to its step (a short code, no student data).
  const tag = `AL:SHEET:${code}`;
  const qr = await QRCode.toString(tag, { type: "svg", margin: 1, width: 88 });
  // Foundation–Year 2: large type and room to write.
  const young = step.year <= 2;
  const body = young ? "text-lg" : "text-sm";
  const here = `${back}&pack=${code}&v=${variant}`;
  // Numbering runs on across the tiers: the first number of each tier.
  const starts = tiers.map((_, i) => tiers.slice(0, i).reduce((sum, t) => sum + t.questions.length, 1));

  return (
    <div className="space-y-4">
      <p className="flex flex-wrap gap-2 print:hidden">
        <Link className={chip(false)} href={`${back}#${code}`}>Back to steps</Link>
        <Link className={chip(!withKey)} href={here}>Student copy</Link>
        <Link className={chip(withKey)} href={`${here}&key=1`}>Answer copy</Link>
        {step.subject === "MATHEMATICS" && (
          <Link className={chip(false)} href={`${back}&pack=${code}&v=${variant + 1}${withKey ? "&key=1" : ""}`}>New numbers</Link>
        )}
        <PrintButton label={withKey ? "Print the answer copy" : "Print the student copy"} />
      </p>
      <p className="text-sm text-ink-2 print:hidden dark:text-gray-300">
        Print the student copy for each student and one answer copy for yourself. The answer copy starts with your {TERMS.lessonPlan.toLowerCase()}.
        Don&apos;t press New numbers between the two prints, so the answers match.
      </p>

      {withKey && (
        <Card className="p-5 print:border-0 print:p-0">
          <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{code} · {TERMS.lessonPlan}</p>
          <h2 className="mb-3 mt-1 text-lg font-semibold text-ink dark:text-white">{step.title}</h2>
          <LessonPlanView plan={plan} passage={passageOf(plan)} />
        </Card>
      )}

      <Card className={`p-5 print:border-0 print:p-0 ${withKey ? "print:break-before-page" : ""}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{code} · {TERMS.lessonPack}{withKey ? " · answers" : ""}</p>
            <h2 className="mt-1 text-lg font-semibold text-ink dark:text-white">{step.title}</h2>
            {!withKey && <p className={`mt-3 ${body} text-ink dark:text-gray-100`}>Name: ______________________ &nbsp; Date: ____________</p>}
          </div>
          <span aria-hidden="true" data-qr={tag} className="shrink-0 bg-white p-1" dangerouslySetInnerHTML={{ __html: qr }} />
        </div>
        {passage && <p className={`mt-4 rounded-card border border-line p-3 font-read ${body} text-ink dark:border-gray-600 dark:text-gray-100`}>{passage}</p>}
        {tiers.map((tier, t) =>
          tier.questions.length === 0 ? null : (
            <section key={tier.title} className="mt-5">
              <h3 className={`font-semibold text-ink dark:text-white ${young ? "text-xl" : "text-base"}`}>{tier.title}</h3>
              <ol start={starts[t]} className={`mt-2 list-decimal space-y-4 pl-6 ${body} text-ink dark:text-gray-100`}>
                {tier.questions.map((q, i) => {
                  return (
                    <li key={i} className="break-inside-avoid">
                      <p>{q.prompt}</p>
                      {q.options && <p className="mt-1 text-ink-2 dark:text-gray-300">{q.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join("    ")}</p>}
                      {withKey ? (
                        <p className="mt-1 text-ink-2 dark:text-gray-300"><span className="font-medium">Answer:</span> {q.answer}</p>
                      ) : (
                        !q.options && <p className={young ? "mt-3 leading-[3rem]" : "mt-2"}>Answer: ________________________</p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ),
        )}
      </Card>
    </div>
  );
}
