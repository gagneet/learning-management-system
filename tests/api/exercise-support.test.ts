// R2-8: feedback that helps on the second try. A wrong try earns a hint, the third wrong try shows the worked
// answer, junk in a number box is not a try, and nothing about the key leaves the server before the reveal.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { checkWithSupport, revealAfter, resumedSupport, reviewAnswers, supportFor, triesText, withSupport, type ItemSupport } from "@/lib/exercises";
import { firstSentence, itemFeedback } from "@/lib/exercise-player";
import { FeedbackPanel, HandedInTries } from "@/components/exercises/player/parts";
import AttemptReview from "@/components/exercises/AttemptReview";

const numeric = {
  exerciseType: "NUMERICAL",
  questions: [{ question: "3 + 4 = ?", hint: "Count on from 4.", explanation: "3 + 4 = 7." }, { question: "2 + 2 = ?" }],
  expectedAnswers: [{ questionIndex: 0, answer: 7 }, { questionIndex: 1, answer: 4 }],
};
const choice = {
  exerciseType: "MULTIPLE_CHOICE",
  questions: [
    { question: "Pick the verb.", options: ["cat", "runs", "red"], hints: ["A verb is a doing word.", "Which word is an action?"], explanation: "'Runs' is an action." },
    { question: "True or false: 2 is even.", options: ["True", "False"] },
  ],
  expectedAnswers: [{ questionIndex: 0, answer: 1 }, { questionIndex: 1, answer: 0 }],
};
const prior = (wrong: number, shown = false): ItemSupport => ({ questionIndex: 0, wrong, shown });

describe("checkWithSupport", () => {
  it("negative: text in a number box is not a try and carries no hint or key", () => {
    for (const junk of ["abc", "", "  ", "seven", "7 apples"]) {
      const r = checkWithSupport(numeric, 0, { answer: junk }, prior(1));
      expect(r.invalid, junk).toBe(true);
      expect(r.wrongTries).toBe(1);
      expect(r.correct).toBeNull();
      expect(r.hint).toBeNull();
      expect(r.shown).toBeNull();
    }
    expect(checkWithSupport(numeric, 0, {}, undefined).invalid).toBe(true);
  });

  it("accepts a fraction or decimal as a number", () => {
    expect(checkWithSupport(numeric, 0, { answer: "14/2" }, undefined)).toMatchObject({ invalid: false, correct: true });
    expect(checkWithSupport(numeric, 0, { answer: "7.0" }, undefined).correct).toBe(true);
  });

  it("gives the authored hint on the first wrong try and no key", () => {
    const r = checkWithSupport(numeric, 0, { answer: "9" }, undefined);
    expect(r).toMatchObject({ invalid: false, correct: false, wrongTries: 1, hint: "Count on from 4.", shown: null, explanation: null });
  });

  it("gives a different hint, or none, on the second wrong try: never the same one twice", () => {
    expect(checkWithSupport(numeric, 0, { answer: "9" }, prior(1))).toMatchObject({ wrongTries: 2, hint: null, shown: null });
    const four = { ...choice, questions: [{ ...choice.questions[0], options: ["cat", "runs", "red", "soft"] }] };
    expect(checkWithSupport(four, 0, { selectedOption: 0 }, prior(1))).toMatchObject({ wrongTries: 2, hint: "Which word is an action?", shown: null });
  });

  it("positive: the third wrong try shows the answer and the worked solution", () => {
    const r = checkWithSupport(numeric, 0, { answer: "9" }, prior(2));
    expect(r).toMatchObject({ correct: false, wrongTries: 3, shown: { answer: "7", explanation: "3 + 4 = 7." } });
    const mc = checkWithSupport(choice, 0, { selectedOption: 2 }, { questionIndex: 0, wrong: 1, shown: false });
    expect(mc.shown).toEqual({ answer: "runs", explanation: "'Runs' is an action." }); // three options: shown after two wrong
  });

  it("edge: two options reveal after one wrong try; no authored hint still reveals on time", () => {
    expect(revealAfter(choice.questions[1])).toBe(1);
    expect(revealAfter(choice.questions[0])).toBe(2);
    expect(revealAfter(numeric.questions[0])).toBe(3);
    expect(checkWithSupport(choice, 1, { selectedOption: 1 }, undefined).shown).toEqual({ answer: "True", explanation: null });
    const none = checkWithSupport(numeric, 1, { answer: "5" }, undefined);
    expect(none).toMatchObject({ wrongTries: 1, hint: null, shown: null });
    expect(checkWithSupport(numeric, 1, { answer: "5" }, { questionIndex: 1, wrong: 2, shown: false }).shown).toEqual({ answer: "4", explanation: null });
  });

  it("once shown, stays shown: more tries change nothing and a right answer no longer counts as unaided", () => {
    const again = checkWithSupport(numeric, 0, { answer: "7" }, prior(3, true));
    expect(again).toMatchObject({ correct: false, wrongTries: 3, shown: { answer: "7" } });
  });

  it("a right answer keeps the tries so far and returns the explanation", () => {
    expect(checkWithSupport(numeric, 0, { answer: "7" }, prior(2))).toMatchObject({ correct: true, wrongTries: 2, explanation: "3 + 4 = 7.", shown: null });
  });

  it("leaves tutor-marked work alone", () => {
    const written = { exerciseType: "LONG_ANSWER", questions: [{ question: "Write a story." }], expectedAnswers: [] };
    expect(checkWithSupport(written, 0, { answer: "Once" }, undefined)).toMatchObject({ gradable: false, invalid: false, wrongTries: 0, shown: null });
  });
});

describe("stored support", () => {
  it("reads only well-formed rows and updates one question at a time", () => {
    expect(supportFor(null, 0)).toBeUndefined();
    expect(supportFor("junk", 0)).toBeUndefined();
    expect(supportFor([{ questionIndex: 0, wrong: "2" }, { questionIndex: 1, wrong: 2, shown: true }], 1)).toEqual({ questionIndex: 1, wrong: 2, shown: true });
    expect(supportFor([{ questionIndex: 0, wrong: "2" }], 0)).toBeUndefined();
    const next = withSupport([{ questionIndex: 1, wrong: 2, shown: false }], { questionIndex: 0, wrong: 1, shown: false });
    expect(next).toEqual([{ questionIndex: 0, wrong: 1, shown: false }, { questionIndex: 1, wrong: 2, shown: false }]);
    expect(withSupport(next, { questionIndex: 1, wrong: 3, shown: true })[1]).toEqual({ questionIndex: 1, wrong: 3, shown: true });
  });
});

describe("what the student reads", () => {
  const item = { exerciseType: "NUMERICAL", question: "3 + 4 = ?" };
  const wrong = (wrongTries: number, hint: string | null) => itemFeedback(item, { gradable: true, correct: false, explanation: null, wrongTries, hint, shown: null });

  it("never shows the same message twice in a row", () => {
    const bodies = [wrong(1, "Count on from 4."), wrong(2, null), wrong(1, null)].map((f) => f.body);
    expect(bodies[0]).toContain("Count on from 4.");
    expect(new Set(bodies).size).toBe(3);
    expect(wrong(1, null).body).not.toBe(wrong(2, null).body);
  });

  it("shows the worked answer without blaming the child", () => {
    const f = itemFeedback(item, { gradable: true, correct: false, explanation: null, wrongTries: 3, hint: null, shown: { answer: "7", explanation: "3 + 4 = 7." } });
    expect(f.tone).toBe("shown");
    expect(f.body).toContain("7");
    expect(f.body).toContain("3 + 4 = 7.");
    expect(`${f.title} ${f.body}`).not.toMatch(/wrong|fail|you (can't|didn't)/i);
  });

  it("a first-time right answer reads as it did before", () => {
    expect(itemFeedback(item, { gradable: true, correct: true, explanation: null })).toEqual({ tone: "correct", title: "Yes, that's it!", body: "That's the right number. Your working got you there." });
  });
});

// R2-8 items 3 and 4: tries on the handed-in screen and in the marking view; the hint read aloud for ages 5–8.
describe("tries after hand-in (item 3)", () => {
  it("positive: a revealed question reads '3 tries · answer shown'; a right answer after misses counts its tries", () => {
    expect(triesText({ questionIndex: 1, wrong: 3, shown: true })).toBe("3 tries · answer shown");
    expect(triesText({ questionIndex: 0, wrong: 1, shown: true })).toBe("1 try · answer shown");
    expect(triesText({ questionIndex: 0, wrong: 2, shown: false })).toBe("3 tries");
  });

  it("a first-time right answer shows nothing (looks as it did before)", () => {
    expect(triesText(undefined)).toBeNull();
    expect(triesText({ questionIndex: 0, wrong: 0, shown: false })).toBeNull();
  });

  it("the handed-in screen lists only the questions that needed tries", () => {
    const html = renderToStaticMarkup(h(HandedInTries, { total: 3, support: [{ questionIndex: 1, wrong: 3, shown: true }] }));
    expect(html).toContain("Question 2");
    expect(html).toContain("3 tries · answer shown");
    expect(html).not.toContain("Question 1");
    expect(renderToStaticMarkup(h(HandedInTries, { total: 3, support: [] }))).toBe("");
    expect(renderToStaticMarkup(h(HandedInTries, { total: 3, support: "junk" }))).toBe("");
  });

  it("the tutor's marking view gets the same words per question", () => {
    const review = reviewAnswers(numeric, [{ questionIndex: 0, answer: 7 }, { questionIndex: 1, answer: 4 }], [{ questionIndex: 0, wrong: 3, shown: true }]);
    expect(review.map((r) => r.tries)).toEqual(["3 tries · answer shown", null]);
    expect(reviewAnswers(numeric, []).every((r) => r.tries === null)).toBe(true);
    const html = renderToStaticMarkup(
      h(AttemptReview, { timeZone: "Australia/Sydney", emptyText: "", attempts: [{ id: "a1", exerciseTitle: "Quick practice", score: 1, maxScore: 2, submittedAt: null, review }] }),
    );
    expect(html).toContain("3 tries · answer shown");
  });

  it("edge: a resumed exercise keeps its attempt count (the player starts from the stored tries)", () => {
    // The start route hands back the in-progress attempt with its itemSupport; the check route counts on from it.
    expect(resumedSupport([{ questionIndex: 0, wrong: 2, shown: false }, { questionIndex: 2, wrong: 3, shown: true }, { junk: 1 }])).toEqual({
      tries: { 0: 2, 2: 3 },
      shown: [2],
    });
    expect(resumedSupport(undefined)).toEqual({ tries: {}, shown: [] });
    // And the next wrong try on the server is the third: the answer is shown.
    expect(checkWithSupport(numeric, 0, { answer: "9" }, supportFor([{ questionIndex: 0, wrong: 2, shown: false }], 0)).shown).toEqual({ answer: "7", explanation: "3 + 4 = 7." });
  });
});

describe("hint read aloud for ages 5–8 (item 4)", () => {
  it("one sentence: the first sentence of a longer hint", () => {
    expect(firstSentence("Count on from 4. Use your fingers.")).toBe("Count on from 4.");
    expect(firstSentence("Count on from 4")).toBe("Count on from 4");
    expect(firstSentence("  ")).toBe("");
  });

  it("a11y: the speaker button has an accessible name and is a real button (keyboard operable)", () => {
    const html = renderToStaticMarkup(h(FeedbackPanel, { feedback: { tone: "incorrect", title: "Not quite. Here is a hint.", body: "Count on from 4." }, readAloud: true }));
    expect(html).toMatch(/<button type="button"[^>]*>/);
    expect(html).toContain("Read the hint to me");
    expect(html).toContain("font-read");
    expect(renderToStaticMarkup(h(FeedbackPanel, { feedback: { tone: "incorrect", title: "t", body: "b" } }))).not.toContain("<button");
  });
});
