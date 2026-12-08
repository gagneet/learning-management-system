// @featuretrace:exercise-item-check — The lesson player's pure parts: goals, progress, feedback wording, visuals and their markup.
// Layer: test
// Related: lib/exercise-player.ts
//          components/exercises/player/parts.tsx
//          components/exercises/player/PlayerHeader.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  fractionsIn,
  goalMessage,
  isFractionQuestion,
  goalTarget,
  itemFeedback,
  lessonPath,
  progressSegments,
  speechText,
  subjectName,
} from "@/lib/exercise-player";
import { FeedbackPanel, FractionStrips, FractionVisual, GoalsCard, OptionButton, ProgressSegments } from "@/components/exercises/player/parts";
import { PlayerHeader } from "@/components/exercises/player/PlayerHeader";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

describe("lib/exercise-player", () => {
  it("sets the micro-goal at three in four right, at least one", () => {
    expect(goalTarget(8)).toBe(6);
    expect(goalTarget(2)).toBe(2);
    expect(goalTarget(1)).toBe(1);
    expect(goalTarget(0)).toBe(0);
  });

  it("says how many are right so far and how many more the goal needs", () => {
    expect(goalMessage(4, 6)).toBe("4 right so far. 2 more for this goal.");
    expect(goalMessage(5, 6)).toBe("5 right so far. 1 more for this goal.");
    expect(goalMessage(6, 6)).toBe("6 right so far. Goal reached.");
  });

  it("builds one segment per question: done, current, to do", () => {
    expect(progressSegments(4, 1, [true, false, false, false])).toEqual(["done", "current", "todo", "todo"]);
    expect(progressSegments(3, 2, [true, true, true])).toEqual(["done", "done", "done"]);
  });

  it("finds proper fractions in a question for the visual, ignoring silly denominators", () => {
    expect(fractionsIn("1/2 + 1/4 = ?")).toEqual([{ numerator: 1, denominator: 2 }, { numerator: 1, denominator: 4 }]);
    expect(fractionsIn("3/4 and 3/4 again")).toEqual([{ numerator: 3, denominator: 4 }]);
    expect(fractionsIn("5/3 or 1/40 or 12/12/2026")).toEqual([]);
    expect(fractionsIn("No fractions here")).toEqual([]);
  });

  it("fraction tools only for a question about fractions (WF-13)", () => {
    expect(isFractionQuestion({ question: "What is 1/2 + 1/4?" })).toBe(true);
    expect(isFractionQuestion({ question: "Shade the shape", type: "fraction" })).toBe(true);
    // negative: a numeric question with no fraction in it (Year 2 skip counting)
    expect(isFractionQuestion({ question: "Count by 5s: 5, 10, 15, __" })).toBe(false);
    expect(isFractionQuestion(undefined)).toBe(false);
  });

  it("a right number without an explanation says something about the working, not a tautology (WF-13)", () => {
    const fb = itemFeedback({ exerciseType: "NUMERICAL", question: "6 x 7" }, { gradable: true, correct: true, explanation: null });
    expect(fb.body).not.toBe("That number is the answer to the question.");
    expect(fb.body).toMatch(/working|method/i);
  });

  it("feedback explains the task and a strategy, never the child", () => {
    const right = itemFeedback({ exerciseType: "MULTIPLE_CHOICE", question: "2 + 2?" }, { gradable: true, correct: true, explanation: "Two and two more make four." });
    expect(right).toEqual({ tone: "correct", title: "Yes, that's it!", body: "Two and two more make four." });

    const wrongFraction = itemFeedback({ exerciseType: "NUMERICAL", question: "1/2 + 1/4 = ?", type: "fraction" }, { gradable: true, correct: false, explanation: null });
    expect(wrongFraction.tone).toBe("incorrect");
    expect(wrongFraction.title).toBe("Not quite. Try again.");
    expect(wrongFraction.body).toMatch(/same bottom number/);

    for (const exerciseType of ["MULTIPLE_CHOICE", "NUMERICAL", "FILL_IN_BLANK"]) {
      const fb = itemFeedback({ exerciseType, question: "Q" }, { gradable: true, correct: false, explanation: null });
      // About the task, not the person: no "you are", "careless", "wrong again", "good girl/boy", "clever".
      expect(fb.body).not.toMatch(/\byou('| a)re\b|careless|again\b.*wrong|clever|smart|good (girl|boy)/i);
      expect(fb.body.length).toBeGreaterThan(20);
    }

    expect(itemFeedback({ exerciseType: "MULTIPLE_CHOICE", question: "Q" }, { gradable: false, correct: null, explanation: null })).toEqual({
      tone: "saved",
      title: "Answer saved",
      body: "Your tutor will check this one.",
    });
  });

  it("reads the question, its options and any feedback, nothing else", () => {
    expect(speechText("Pick red", ["red", "blue"], { tone: "incorrect", title: "Not quite. Try again.", body: "Look again." })).toBe(
      "Pick red. Option A: red. Option B: blue. Not quite. Try again. Look again.",
    );
    expect(speechText("Why?")).toBe("Why?");
  });

  it("names subjects and joins the lesson path", () => {
    expect(subjectName("MATHEMATICS")).toBe("Mathematics");
    expect(lessonPath(["Mathematics", "Level 7.1", "", "Fractions"])).toBe("Mathematics · Level 7.1 · Fractions");
  });
});

describe("player parts", () => {
  it("option buttons say their state in words as well as colour", () => {
    const base = { letter: "C", label: "3/4", onPick: () => {} };
    const sel = renderToStaticMarkup(h(OptionButton, { ...base, state: "selected" }));
    expect(sel).toContain('aria-pressed="true"');
    expect(sel).toContain("#F0F9F8");
    const right = renderToStaticMarkup(h(OptionButton, { ...base, state: "correct" }));
    expect(text(right)).toContain("Correct");
    expect(right).toContain("#E9F5EE");
    const wrong = renderToStaticMarkup(h(OptionButton, { ...base, state: "incorrect" }));
    expect(text(wrong)).toContain("Not right");
    expect(wrong).toContain("#FDF1E6");
    const idle = renderToStaticMarkup(h(OptionButton, { ...base, state: "idle" }));
    expect(idle).toContain('aria-pressed="false"');
    expect(idle).toContain("min-h-[88px]");
  });

  it("feedback is a live status with its title and body", () => {
    const html = renderToStaticMarkup(h(FeedbackPanel, { feedback: { tone: "correct", title: "Yes, that's it!", body: "Because." } }));
    expect(html).toContain('role="status"');
    expect(text(html)).toBe("Yes, that's it! Because.");
  });

  it("progress segments are one per question and labelled", () => {
    const html = renderToStaticMarkup(h(ProgressSegments, { states: ["done", "current", "todo"], current: 1 }));
    expect(html).toContain('aria-label="Question 2 of 3"');
    expect(html.match(/data-segment=/g)).toHaveLength(3);
  });

  it("the goals card shows the micro-goals and the right-so-far message", () => {
    const html = renderToStaticMarkup(
      h(GoalsCard, {
        goals: [
          { label: "Start the exercise", state: "done" },
          { label: "Get 6 of 8 right", state: "current", message: "4 right so far. 2 more for this goal." },
          { label: "Hand it in", state: "todo" },
        ],
      }),
    );
    expect(html).toContain("<h2");
    expect(text(html)).toContain("Today's goals");
    expect(text(html)).toContain("Done: Start the exercise");
    expect(text(html)).toContain("4 right so far. 2 more for this goal.");
  });

  it("fraction visuals and strips describe themselves for screen readers", () => {
    const v = renderToStaticMarkup(h(FractionVisual, { fractions: [{ numerator: 3, denominator: 4 }] }));
    expect(v).toContain('aria-label="3/4: 3 of 4 equal parts shaded"');
    const s = renderToStaticMarkup(h(FractionStrips));
    expect(text(s)).toContain("1/8");
  });

  it("the header has Save & exit, the path, Read aloud and Ask for help", () => {
    const html = renderToStaticMarkup(
      h(PlayerHeader, {
        exitHref: "/dashboard/student/homework",
        path: "Mathematics · Level 7.1 · Fractions",
        segments: ["done", "current"],
        current: 1,
        readText: "Which is 3/4?",
      }),
    );
    expect(html).toContain('href="/dashboard/student/homework"');
    expect(text(html)).toContain("Save & exit");
    expect(text(html)).toContain("Mathematics · Level 7.1 · Fractions");
    expect(text(html)).toContain("Read aloud");
    expect(html).toContain('href="/dashboard/student/help"');
    expect(text(html)).toContain("Ask for help");
  });
});

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => "/" }));

describe("screens", () => {
  it("the exercise player opens on one h1, a Start primary, today's goals and tools", async () => {
    const { default: ExercisePlayer } = await import("@/components/exercises/ExercisePlayer");
    const html = renderToStaticMarkup(
      h(ExercisePlayer, {
        exercise: {
          id: "ex-1",
          title: "Fractions on a number line",
          instructions: "Pick the point.",
          exerciseType: "NUMERICAL",
          maxScore: 10,
          timeLimit: null,
          lessonTitle: "Fractions",
          questions: [{ question: "1/2 + 1/4 = ?", type: "fraction" }, { question: "3/5 - 1/5 = ?" }],
        },
        path: "Mathematics · Level 9.1 · Fractions",
        lastResult: null,
      }),
    );
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text(html)).toContain("2 QUESTIONS · 10 MARKS");
    expect(html).toMatch(/<button[^>]*data-primary[^>]*>Start/);
    expect(text(html)).toContain("Get 2 of 2 right");
    // WF-13: fraction strips come with a fraction question, not with the start screen
    expect(text(html)).not.toContain("Fraction strips");
    expect(html).toContain('href="/dashboard/student/homework"');
  });

  it("the level lesson shows its practice, the status action and goals in the player frame", async () => {
    const { LessonDetailClient } = await import("@/app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient");
    const html = renderToStaticMarkup(
      h(LessonDetailClient, {
        placementId: "p1",
        placement: { id: "p1", subject: "MATHEMATICS", lessonsCompleted: 3, readyForPromotion: false, currentAge: { displayLabel: "9.1", australianYear: "Year 4" } },
        lesson: {
          id: "l1",
          lessonNumber: 4,
          title: "Fractions",
          description: "Halves and quarters.",
          learningObjectives: [{ objective: "Name a quarter" }],
          difficultyScore: 30,
          estimatedMinutes: 40,
          curriculumCode: null,
          strandArea: null,
          subject: "MATHEMATICS",
        },
        completion: null,
        prevLesson: null,
        nextLesson: { id: "l2", lessonNumber: 5, title: "More" },
        totalLessons: 25,
        exercises: [
          { id: "e1", title: "Quarters", questionCount: 4, done: true },
          { id: "e2", title: "Halves", questionCount: 3, done: false },
        ],
      }),
    );
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text(html)).toContain("LESSON 4 OF 25");
    expect(text(html)).toContain("Mathematics · Level 9.1 · Fractions");
    expect(text(html)).toContain("Not started");
    expect(html).toContain(`href="/dashboard/student/exercises/e2?back=${encodeURIComponent("/dashboard/student/assessment/p1/lesson/l1")}"`);
    expect(html).toMatch(/<button[^>]*data-primary[^>]*>Start lesson/);
    expect(html).toContain('href="/dashboard/student/assessment"');
    expect(html).toContain('href="/dashboard/student/assessment/p1/lesson/l2"');
    expect(html.match(/data-segment=/g)).toHaveLength(2);
  });
});
