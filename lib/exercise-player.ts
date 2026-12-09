// @featuretrace:exercise-item-check — Pure helpers for the lesson player: micro-goals, progress, feedback wording, visuals.
// Layer: domain
// Data flow: ExercisePlayer / LessonDetailClient → these helpers → player parts (client-safe, no server imports)
// Related: components/exercises/ExercisePlayer.tsx
//          components/exercises/player/parts.tsx
// Tests: tests/api/lesson-player.test.ts

/** The share of questions the "Get n of N right" micro-goal asks for. */
const GOAL_SHARE = 0.75;

export function goalTarget(total: number): number {
  return total <= 0 ? 0 : Math.max(1, Math.ceil(total * GOAL_SHARE));
}

export function goalMessage(right: number, target: number): string {
  const left = target - right;
  return left <= 0 ? `${right} right so far. Goal reached.` : `${right} right so far. ${left} more for this goal.`;
}

export type SegmentState = "done" | "current" | "todo";

/** One segment per question. */
export function progressSegments(total: number, current: number, done: boolean[]): SegmentState[] {
  return Array.from({ length: total }, (_, i) => (done[i] ? "done" : i === current ? "current" : "todo"));
}

export interface Fraction {
  numerator: number;
  denominator: number;
}

/** Proper fractions (denominator 2–12) written in a question, first three, no repeats. Dates like 12/12/2026 are skipped. */
export function fractionsIn(text: string): Fraction[] {
  const out: Fraction[] = [];
  for (const m of text.matchAll(/(?<![\d/])(\d{1,2})\s*\/\s*(\d{1,2})(?![\d/])/g)) {
    const numerator = Number(m[1]);
    const denominator = Number(m[2]);
    if (denominator < 2 || denominator > 12 || numerator < 1 || numerator > denominator) continue;
    if (out.some((f) => f.numerator === numerator && f.denominator === denominator)) continue;
    out.push({ numerator, denominator });
    if (out.length === 3) break;
  }
  return out;
}

/** A question about fractions: marked as one, or with a fraction written in it. Fraction tools are offered only for these. */
export function isFractionQuestion(q: { question: string; type?: unknown } | undefined): boolean {
  return !!q && (q.type === "fraction" || fractionsIn(q.question).length > 0);
}

/** R2-8 item 4: ages 5–8 get one sentence of a hint (read aloud on request). */
export function firstSentence(text: string): string {
  const t = text.trim();
  return t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t;
}

export type FeedbackTone = "correct" | "incorrect" | "saved" | "shown";
export interface Feedback {
  tone: FeedbackTone;
  title: string;
  body: string;
}

/** Feedback about the task and a strategy to try. It never comments on the child. */
export function itemFeedback(
  item: { exerciseType: string; question: string; type?: unknown },
  check: {
    gradable: boolean;
    correct: boolean | null;
    explanation: string | null;
    /** R2-8: wrong tries so far, the author's hint for this try, and the answer once the tries have run out. */
    wrongTries?: number;
    hint?: string | null;
    shown?: { answer: string; explanation: string | null } | null;
  },
): Feedback {
  if (check.shown) {
    return {
      tone: "shown",
      title: "Here is how it works",
      body: `The answer is ${check.shown.answer}. ${check.shown.explanation ?? "Ask your tutor to go through this one with you."}`,
    };
  }
  if (!check.gradable || check.correct === null) {
    return { tone: "saved", title: "Answer saved", body: "Your tutor will check this one." };
  }
  const fractions = isFractionQuestion(item);
  if (check.correct) {
    const why =
      check.explanation ??
      (item.exerciseType === "MULTIPLE_CHOICE"
        ? "That option answers what the question asks."
        : item.exerciseType === "FILL_IN_BLANK"
          ? "That word makes the sentence complete."
          : "That's the right number. Your working got you there.");
    return { tone: "correct", title: "Yes, that's it!", body: why };
  }
  const strategy =
    item.exerciseType === "MULTIPLE_CHOICE"
      ? "That option doesn't answer this question. Read the question again, then test each option against it one at a time."
      : item.exerciseType === "FILL_IN_BLANK"
        ? "That word doesn't fit the gap. Read the whole sentence with the word in it and listen for what sounds right."
        : fractions
          ? "That number doesn't match. Fractions need the same bottom number before you add or take away. The fraction strips can help you see it."
          : "That number doesn't match. Work through it again one step at a time, writing each step on the scratch pad.";
  // R2-8: the first wrong try gets the author's hint when there is one; a later try never repeats the last message.
  if (check.hint) return { tone: "incorrect", title: "Not quite. Here is a hint.", body: check.hint };
  if ((check.wrongTries ?? 1) >= 2) {
    const second =
      item.exerciseType === "MULTIPLE_CHOICE"
        ? "Still not that one. Cross out the options you have tried, then say why each one left could be right."
        : item.exerciseType === "FILL_IN_BLANK"
          ? "Still not that word. Look at the words on each side of the gap: what kind of word is missing?"
          : "Still not that number. Say the question in your own words, then check each step against it. One more try and you will see how it works.";
    return { tone: "incorrect", title: "Not quite. One more go.", body: second };
  }
  return { tone: "incorrect", title: "Not quite. Try again.", body: strategy };
}

export const optionLetter = (i: number) => String.fromCharCode(65 + i);

/** What Read aloud says: the question, its options and any feedback, nothing else. */
export function speechText(question: string, options?: string[], feedback?: Feedback | null): string {
  const parts = [question.trim().replace(/[.?!]?$/, (end) => end || ".")];
  options?.forEach((o, i) => parts.push(`Option ${optionLetter(i)}: ${o}.`));
  if (feedback) parts.push(feedback.title, feedback.body);
  const said = parts.join(" ");
  return options?.length || feedback ? said : question.trim();
}

/** "MATHEMATICS" → "Mathematics". */
export function subjectName(subject: string): string {
  return subject.charAt(0) + subject.slice(1).toLowerCase();
}

export function lessonPath(parts: (string | null | undefined)[]): string {
  return parts.filter((p): p is string => !!p && p.trim() !== "").join(" · ");
}
