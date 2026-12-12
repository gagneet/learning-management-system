// @featuretrace:exercise-item-check — Presentational parts of the lesson player (design: Student Lesson Player).
// Layer: frontend
// Data flow: ExercisePlayer / LessonDetailClient → parts (pure, no hooks)
// Related: lib/exercise-player.ts
//          components/exercises/ExercisePlayer.tsx
// Tests: tests/api/lesson-player.test.ts
import type { ReactNode } from "react";
import { BookOpen, Check, Lightbulb, Save, X } from "lucide-react";
import { firstSentence, type Feedback, type Fraction, type SegmentState } from "@/lib/exercise-player";
import { supportFor, triesText } from "@/lib/exercises";
import { ReadAloudButton } from "./ReadAloudButton";

/** Answer-area states, shared by option buttons and text inputs. */
export type ItemState = "idle" | "selected" | "correct" | "incorrect";

/** Border + fill per state. 150 ms colour transition (calm mode turns motion off globally). */
export const ITEM_STATE_CLASS: Record<ItemState, string> = {
  idle: "border-[#E2E8E6] bg-white hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800",
  selected: "border-[#0E7C86] bg-[#F0F9F8] dark:border-teal-400 dark:bg-teal-900/30",
  correct: "border-[#2E7D4F] bg-[#E9F5EE] dark:border-green-400 dark:bg-green-900/30",
  incorrect: "border-[#C0601A] bg-[#FDF1E6] dark:border-orange-400 dark:bg-orange-900/30",
};

const SEGMENT_CLASS: Record<SegmentState, string> = {
  done: "bg-[#0E7C86] dark:bg-teal-400",
  current: "bg-[#9FD3D6] dark:bg-teal-700",
  todo: "bg-[#E2E8E6] dark:bg-gray-600",
};

export function ProgressSegments({ states, current }: { states: SegmentState[]; current: number }) {
  return (
    <div role="img" aria-label={`Question ${Math.min(current + 1, states.length)} of ${states.length}`} className="flex w-full max-w-md justify-center gap-1.5">
      {states.map((s, i) => (
        <span key={i} data-segment={s} className={`h-2 min-w-1.5 max-w-9 flex-1 rounded ${SEGMENT_CLASS[s]}`} />
      ))}
    </div>
  );
}

export function OptionButton({
  letter,
  label,
  state,
  onPick,
  disabled = false,
}: {
  letter: string;
  label: string;
  state: ItemState;
  onPick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={state !== "idle"}
      onClick={onPick}
      disabled={disabled}
      className={`flex min-h-[88px] w-full items-center gap-4 rounded-[18px] border-[3px] px-5 py-3 text-left text-ink transition-colors duration-150 ease-out disabled:cursor-default dark:text-white ${ITEM_STATE_CLASS[state]}`}
    >
      <span
        aria-hidden
        className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-mono text-base font-semibold ${
          state === "correct"
            ? "bg-[#2E7D4F] text-white"
            : state === "incorrect"
              ? "bg-[#A8521A] text-white"
              : state === "selected"
                ? "bg-[#0E7C86] text-white"
                : "bg-[#F3F1EC] text-ink-2 dark:bg-gray-700 dark:text-gray-200"
        }`}
      >
        {letter}
      </span>
      <span className="flex-1 font-read text-[22px] font-bold leading-snug sm:text-[26px]">{label}</span>
      {state === "correct" && (
        <span className="flex flex-none items-center text-[#2E7D4F] dark:text-green-300">
          <Check aria-hidden className="h-7 w-7" />
          <span className="sr-only">Correct</span>
        </span>
      )}
      {state === "incorrect" && (
        <span className="flex flex-none items-center text-[#C0601A] dark:text-orange-300">
          <X aria-hidden className="h-7 w-7" />
          <span className="sr-only">Not right</span>
        </span>
      )}
    </button>
  );
}

const FEEDBACK_STYLE: Record<Feedback["tone"], { box: string; disc: string; title: string; icon: ReactNode }> = {
  correct: {
    box: "border-[#BFE3CD] bg-[#E9F5EE] dark:border-green-800 dark:bg-green-900/30",
    disc: "bg-[#2E7D4F]",
    title: "text-[#1F5C39] dark:text-green-300",
    icon: <Check aria-hidden className="h-6 w-6" />,
  },
  incorrect: {
    box: "border-[#F2D3AE] bg-[#FDF1E6] dark:border-orange-800 dark:bg-orange-900/30",
    disc: "bg-[#C0601A]",
    title: "text-[#9A4A12] dark:text-orange-300",
    icon: <Lightbulb aria-hidden className="h-6 w-6" />,
  },
  saved: {
    box: "border-[#CDE7E6] bg-[#F0F9F8] dark:border-teal-800 dark:bg-teal-900/30",
    disc: "bg-[#0E7C86]",
    title: "text-[#0E6E78] dark:text-teal-300",
    icon: <Save aria-hidden className="h-6 w-6" />,
  },
  shown: {
    box: "border-[#CDE7E6] bg-[#F0F9F8] dark:border-teal-800 dark:bg-teal-900/30",
    disc: "bg-[#0E7C86]",
    title: "text-[#0E6E78] dark:text-teal-300",
    icon: <BookOpen aria-hidden className="h-6 w-6" />,
  },
};

/**
 * `readAloud` (ages 5–8, R2-8 item 4): a hint is cut to one sentence and gets a speaker button (a native button, so it
 * works from the keyboard; its visible text is its name).
 */
export function FeedbackPanel({ feedback, readAloud = false }: { feedback: Feedback; readAloud?: boolean }) {
  const s = FEEDBACK_STYLE[feedback.tone];
  const hint = readAloud && feedback.tone === "incorrect";
  const body = hint ? firstSentence(feedback.body) : feedback.body;
  return (
    <div role="status" className={`flex items-start gap-4 rounded-[18px] border-2 px-5 py-5 sm:gap-[18px] sm:px-6 ${s.box}`}>
      <span className={`flex h-12 w-12 flex-none items-center justify-center rounded-full text-white ${s.disc}`}>{s.icon}</span>
      <div className="flex flex-1 flex-col gap-1.5">
        <strong className={`text-xl font-semibold sm:text-[22px] ${s.title}`}>{feedback.title}</strong>
        <p className={`font-read leading-normal text-ink dark:text-gray-100 ${hint ? "text-2xl" : "text-lg sm:text-[19px]"}`}>{body}</p>
        {hint && body && (
          <div className="mt-1">
            <ReadAloudButton text={body} label="Read the hint to me" />
          </div>
        )}
      </div>
    </div>
  );
}

export type GoalState = "done" | "current" | "todo";
export interface Goal {
  label: string;
  state: GoalState;
  /** "4 right so far. 2 more for this goal." under the current goal. */
  message?: string;
}

export function PanelCard({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-3.5 rounded-card-student border border-[#E2E8E6] bg-white p-[22px] dark:border-gray-700 dark:bg-gray-800 ${className}`}>
      <h2 className="text-[17px] font-semibold text-ink dark:text-white">{title}</h2>
      {children}
    </section>
  );
}

export function GoalsCard({ goals }: { goals: Goal[] }) {
  const message = goals.find((g) => g.state === "current")?.message;
  return (
    <PanelCard title="Today's goals">
      <ol className="flex flex-col gap-3.5">
        {goals.map((g, i) => (
          <li key={i} className={`flex items-center gap-3 text-[15px] ${g.state === "todo" ? "text-ink-2 dark:text-gray-300" : "text-ink dark:text-white"}`}>
            {g.state === "done" ? (
              <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#2E7D4F] text-white">
                <Check aria-hidden className="h-4 w-4" />
              </span>
            ) : g.state === "current" ? (
              <span aria-hidden className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#0E7C86] text-[13px] font-semibold text-white">
                {i + 1}
              </span>
            ) : (
              <span aria-hidden className="flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 border-[#D5DDDA] text-[13px] dark:border-gray-600">
                {i + 1}
              </span>
            )}
            <span className="sr-only">{g.state === "done" ? "Done:" : g.state === "current" ? "Now:" : "Next:"}</span>
            {g.state === "current" ? <strong className="font-semibold">{g.label}</strong> : <span>{g.label}</span>}
          </li>
        ))}
      </ol>
      {message && (
        <p className="rounded-xl bg-[#F0F9F8] px-3.5 py-3 text-sm text-[#0E6E78] dark:bg-teal-900/30 dark:text-teal-200">{message}</p>
      )}
    </PanelCard>
  );
}

function Strip({ fraction, label }: { fraction: Fraction; label: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-14 flex-none font-read text-[22px] font-bold text-ink dark:text-white">{label}</span>
      <div
        role="img"
        aria-label={`${label}: ${fraction.numerator} of ${fraction.denominator} equal parts shaded`}
        className="flex h-10 flex-1 overflow-hidden rounded-lg border-2 border-ink dark:border-gray-300"
      >
        {Array.from({ length: fraction.denominator }, (_, i) => (
          <span
            key={i}
            className={`flex-1 border-ink dark:border-gray-300 ${i > 0 ? "border-l-2" : ""} ${i < fraction.numerator ? "bg-[#0E7C86] dark:bg-teal-500" : "bg-white dark:bg-gray-800"}`}
          />
        ))}
      </div>
    </div>
  );
}

/** The question's own fractions drawn as shaded strips (derived from its text; never the answer). */
export function FractionVisual({ fractions }: { fractions: Fraction[] }) {
  return (
    <div className="flex flex-col gap-3">
      {fractions.map((f) => (
        <Strip key={`${f.numerator}/${f.denominator}`} fraction={f} label={`${f.numerator}/${f.denominator}`} />
      ))}
    </div>
  );
}

const STRIP_DENOMINATORS = [1, 2, 3, 4, 5, 6, 8, 10, 12];

/** The Tools panel's fraction wall: one whole, then halves to twelfths, each row named on the left. */
export function FractionStrips() {
  return (
    <div role="group" aria-label="Fraction strips" className="flex flex-col gap-1">
      {STRIP_DENOMINATORS.map((d) => (
        <div key={d} className="flex items-center gap-2">
          <span className="w-9 flex-none text-right font-mono text-xs text-ink-2 dark:text-gray-300">{d === 1 ? "1" : `1/${d}`}</span>
          <div className="flex h-6 flex-1 overflow-hidden rounded border border-[#C9D3D0] dark:border-gray-600">
            {Array.from({ length: d }, (_, i) => (
              <span
                key={i}
                className={`flex-1 ${i > 0 ? "border-l border-[#C9D3D0] dark:border-gray-600" : ""} ${
                  d % 2 ? "bg-[#F0F9F8] dark:bg-teal-900/30" : "bg-white dark:bg-gray-800"
                }`}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** R2-8 item 3: after hand-in, the questions that took more than one try or had their answer shown. Nothing when none did. */
export function HandedInTries({ total, support }: { total: number; support: unknown }) {
  const rows = Array.from({ length: total }, (_, i) => ({ i, text: triesText(supportFor(support, i)) })).filter((r) => r.text);
  if (rows.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5 font-read text-lg text-ink-2 dark:text-gray-300">
      {rows.map((r) => (
        <li key={r.i}>
          Question {r.i + 1} · {r.text}
        </li>
      ))}
    </ul>
  );
}
