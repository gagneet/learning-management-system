// The Skill Map must be usable as shipped: every step is tied to a real Australian Curriculum v9.0 code for its own
// year, every question grades right with its own key, students never see keys or worked answers, and papers and
// their scoring behave at the edges.
import { ALL_STEPS, SKILL_MAP, SKILL_SUBJECTS } from "@/lib/curriculum";
import { AC9_ATTRIBUTION, codeYear, describeCode, isKnownCode } from "@/lib/curriculum/ac9";
import { levelTest, scoreStartingPoint, startingPointCheck, START_BELOW, TRY_ABOVE } from "@/lib/curriculum/papers";
import { codeOf, ladder, stepExercise, stepsFor } from "@/lib/curriculum/skill-map";
import { paperCode, stepCode, YEAR_LEVELS, yearForAge, yearLabel } from "@/lib/curriculum/terms";
import { gradeAnswers, publicQuestions } from "@/lib/exercises";

describe("Australian Curriculum v9.0 codes", () => {
  it("knows real codes and refuses v8.4 or made-up ones", () => {
    expect(isKnownCode("AC9M4N01")).toBe(true);
    expect(isKnownCode("AC9E10LY08")).toBe(true);
    expect(isKnownCode("AC9M5N10")).toBe(true);
    expect(isKnownCode("ACMNA023")).toBe(false); // v8.4
    expect(isKnownCode("AC9M4N99")).toBe(false);
    expect(isKnownCode("")).toBe(false);
    expect(isKnownCode("toString")).toBe(false);
    expect(describeCode("AC9MFN01")).toMatch(/^name, represent and order numbers/);
    expect(describeCode("nope")).toBeNull();
  });

  it("reads the year out of a code", () => {
    expect(codeYear("AC9MFN01")).toBe(0);
    expect(codeYear("AC9E10LY08")).toBe(10);
    expect(codeYear("AC9M7SP02")).toBe(7);
    expect(codeYear("ACMNA023")).toBeNull();
  });

  it("carries the attribution ACARA's licence asks for", () => {
    expect(AC9_ATTRIBUTION).toMatch(/ACARA/);
    expect(AC9_ATTRIBUTION).toMatch(/CC BY 4\.0/);
    expect(AC9_ATTRIBUTION).toMatch(/does not endorse/);
  });
});

describe("naming", () => {
  it("builds codes and labels", () => {
    expect(stepCode("MATHEMATICS", "FRAC", 4, "A")).toBe("MA-FRAC-4A");
    expect(stepCode("ENGLISH", "PHON", 0, "B")).toBe("EN-PHON-FB");
    expect(paperCode("SPC", "MATHEMATICS", 4, "A")).toBe("SPC-MA-4-A");
    expect(paperCode("LT", "ENGLISH", 0)).toBe("LT-EN-F");
    expect(yearLabel(0)).toBe("Foundation");
    expect(yearLabel(10)).toBe("Year 10");
    expect(yearForAge(5)).toBe(0);
    expect(yearForAge(15)).toBe(10);
  });
});

describe("the map", () => {
  it("has 5 to 10 steps for every year and subject, Foundation to Year 10", () => {
    for (const subject of SKILL_SUBJECTS)
      for (const year of YEAR_LEVELS) {
        const n = stepsFor(ALL_STEPS, subject, year).length;
        expect(n, `${subject} ${yearLabel(year)}`).toBeGreaterThanOrEqual(5);
        expect(n, `${subject} ${yearLabel(year)}`).toBeLessThanOrEqual(10);
      }
  });

  it("gives every step a unique code, a known topic and a goal", () => {
    const codes = ALL_STEPS.map(codeOf);
    expect(new Set(codes).size).toBe(codes.length);
    for (const s of ALL_STEPS) {
      const topic = SKILL_MAP[s.subject].topics.find((t) => t.code === s.topic);
      expect(topic, codeOf(s)).toBeDefined();
      expect(SKILL_MAP[s.subject].strands.some((st) => st.code === topic?.strand), codeOf(s)).toBe(true);
      expect(s.title.length).toBeGreaterThan(5);
      expect(s.goal.length).toBeGreaterThan(10);
    }
  });

  it("ties every step to at least one v9.0 code, all of them real and from the step's own year and subject", () => {
    for (const s of ALL_STEPS) {
      expect(s.codes.length, codeOf(s)).toBeGreaterThan(0);
      for (const c of s.codes) {
        expect(isKnownCode(c), `${codeOf(s)} → ${c}`).toBe(true);
        expect(codeYear(c), `${codeOf(s)} → ${c}`).toBe(s.year);
        expect(c.startsWith(s.subject === "ENGLISH" ? "AC9E" : "AC9M"), `${codeOf(s)} → ${c}`).toBe(true);
      }
    }
  });

  it("uses every topic, and a ladder climbs by year", () => {
    for (const subject of SKILL_SUBJECTS)
      for (const t of SKILL_MAP[subject].topics) {
        const rungs = ladder(ALL_STEPS, subject, t.code);
        expect(rungs.length, t.code).toBeGreaterThan(0);
        for (let i = 1; i < rungs.length; i++) expect(rungs[i].year).toBeGreaterThanOrEqual(rungs[i - 1].year);
      }
    expect(ladder(ALL_STEPS, "MATHEMATICS", "FRAC").map(codeOf)).toEqual(["MA-FRAC-2A", "MA-FRAC-3A", "MA-FRAC-4A", "MA-FRAC-5A", "MA-FRAC-6A", "MA-FRAC-7A"]);
    expect(ladder(ALL_STEPS, "MATHEMATICS", "NOPE")).toEqual([]);
  });
});

describe("questions", () => {
  const VARIANTS = [0, 1, 2, 3];
  const all = ALL_STEPS.flatMap((s) => VARIANTS.map((v) => ({ s, v, e: stepExercise(s, v) })));

  it("gives every step four questions with a hint and a worked answer, in every variant", () => {
    for (const { s, v, e } of all) {
      expect(e.questions, `${codeOf(s)} v${v}`).toHaveLength(4);
      for (const q of e.questions) {
        expect(q.question.length, codeOf(s)).toBeGreaterThan(5);
        expect(q.hint.length, codeOf(s)).toBeGreaterThan(5);
        expect(q.explanation.length, codeOf(s)).toBeGreaterThan(5);
        expect(q.question, codeOf(s)).not.toMatch(/NaN|undefined|Infinity/);
        expect(q.explanation, codeOf(s)).not.toMatch(/NaN|undefined|Infinity/);
        if (q.options) expect(new Set(q.options).size, `${codeOf(s)}: ${q.question}`).toBe(q.options.length);
      }
    }
  });

  it("grades full marks with its own key and nothing for blank or wrong answers", () => {
    for (const { s, e } of all) {
      const right = e.expectedAnswers.map((k) => (e.exerciseType === "MULTIPLE_CHOICE" ? { questionIndex: k.questionIndex, selectedOption: k.answer } : { questionIndex: k.questionIndex, answer: String(k.answer) }));
      expect(gradeAnswers(e.exerciseType, e.expectedAnswers, right, 10), codeOf(s)).toBe(10);
      expect(gradeAnswers(e.exerciseType, e.expectedAnswers, [], 10)).toBe(0);
      const wrong = e.expectedAnswers.map((k) => (e.exerciseType === "MULTIPLE_CHOICE" ? { questionIndex: k.questionIndex, selectedOption: k.answer + 1 } : { questionIndex: k.questionIndex, answer: String(k.answer + 7) }));
      expect(gradeAnswers(e.exerciseType, e.expectedAnswers, wrong, 10), codeOf(s)).toBe(0);
    }
  });

  it("makes each step all multiple choice or all numeric, never a mix", () => {
    for (const s of ALL_STEPS)
      for (const v of VARIANTS) {
        const kinds = new Set(s.items(v).map((i) => Boolean(i.options)));
        expect(kinds.size, `${codeOf(s)} v${v}`).toBe(1);
      }
  });

  it("keeps every key inside the options and every number finite", () => {
    for (const { s, e } of all)
      e.expectedAnswers.forEach((k, i) => {
        expect(Number.isFinite(k.answer), codeOf(s)).toBe(true);
        const options = e.questions[i].options;
        if (options) {
          expect(Number.isInteger(k.answer)).toBe(true);
          expect(k.answer).toBeGreaterThanOrEqual(0);
          expect(k.answer).toBeLessThan(options.length);
        }
      });
  });

  it("never lets the key, hint or worked answer reach a student", () => {
    for (const { e } of all)
      for (const q of publicQuestions(e.questions)) expect(Object.keys(q).sort()).toEqual(q.options ? ["options", "question"] : ["question"]);
  });

  it("is the same every time for the same variant, and maths variants differ", () => {
    for (const s of ALL_STEPS) expect(stepExercise(s, 1)).toEqual(stepExercise(s, 1));
    const differing = SKILL_MAP.MATHEMATICS.steps.filter((s) => JSON.stringify(s.items(1)) !== JSON.stringify(s.items(2))).length;
    expect(differing).toBe(SKILL_MAP.MATHEMATICS.steps.length);
  });

  it("does not always put the right option first", () => {
    const positions = new Set(all.filter(({ e }) => e.exerciseType === "MULTIPLE_CHOICE").flatMap(({ e }) => e.expectedAnswers.map((k) => k.answer)));
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });

  it("puts a reading passage in the instructions", () => {
    const withPassage = ALL_STEPS.filter((s) => s.passage);
    expect(withPassage.length).toBeGreaterThanOrEqual(11);
    for (const s of withPassage) expect(stepExercise(s).instructions).toContain(s.passage);
  });

  it("spot-checks worked arithmetic", () => {
    const item = (code: string, v: number, i: number) => {
      const s = ALL_STEPS.find((x) => codeOf(x) === code);
      if (!s) throw new Error(code);
      return s.items(v)[i];
    };
    for (const v of [0, 1, 2, 3]) {
      const add = item("MA-ADD-1A", v, 0); // "a + b = ?"
      const m = /^(\d+) \+ (\d+) = \?$/.exec(add.question);
      expect(m).not.toBeNull();
      expect(add.answer).toBe(Number(m?.[1]) + Number(m?.[2]));
      const pyth = item("MA-PYTH-8A", v, 0);
      const p = /sides of (\d+) cm and (\d+) cm/.exec(pyth.question);
      expect(pyth.answer ** 2).toBe(Number(p?.[1]) ** 2 + Number(p?.[2]) ** 2);
      const mean = item("MA-DATA-7A", v, 0);
      const nums = mean.question.replace(/^[^:]*: /, "").split(", ").map(Number);
      expect(nums).toHaveLength(5);
      expect(mean.answer).toBe(nums.reduce((a, b) => a + b, 0) / 5);
      const eq = item("MA-ALG-7B", v, 0); // "Solve ax + b = c."
      const q = /Solve (\d+)x \+ (\d+) = (\d+)\./.exec(eq.question);
      expect(Number(q?.[1]) * eq.answer + Number(q?.[2])).toBe(Number(q?.[3]));
    }
  });
});

describe("papers", () => {
  it("builds a Starting Point Check in two forms for every year and subject", () => {
    for (const subject of SKILL_SUBJECTS)
      for (const year of YEAR_LEVELS) {
        const a = startingPointCheck(subject, year, "A");
        const b = startingPointCheck(subject, year, "B");
        expect(a.questions.length).toBe(stepsFor(ALL_STEPS, subject, year).length * 2);
        expect(b.questions.length).toBe(a.questions.length);
        expect(a.questions.map((q) => q.stepCode)).toEqual(b.questions.map((q) => q.stepCode));
        expect(a.questions.map((q) => q.text)).not.toEqual(b.questions.map((q) => q.text));
        expect(a.totalMarks).toBe(a.questions.length);
        expect(new Set(a.questions.map((q) => q.id)).size).toBe(a.questions.length);
        for (const q of [...a.questions, ...b.questions]) {
          expect(isKnownCode(q.curriculumCode)).toBe(true);
          if (q.options) expect(q.options).toContain(q.correctAnswer);
        }
      }
    expect(startingPointCheck("MATHEMATICS", 4, "A").code).toBe("SPC-MA-4-A");
  });

  it("builds a Level Test for every year and subject with nothing a student shouldn't read", () => {
    for (const subject of SKILL_SUBJECTS)
      for (const year of YEAR_LEVELS) {
        const t = levelTest(subject, year);
        expect(t.questions.length, t.code).toBeGreaterThanOrEqual(8);
        for (const q of t.questions) {
          // The student route removes correctAnswer only, so nothing else may give the answer away.
          expect(Object.keys(q).sort()).toEqual((q.options ? ["options"] : []).concat(["bloomsLevel", "correctAnswer", "curriculumCode", "id", "marks", "stepCode", "text", "type"]).sort());
          if (!q.options) expect(q.correctAnswer).toMatch(/^-?\d+$/);
        }
      }
  });

  it("carries a reading passage wherever its questions go", () => {
    for (const s of ALL_STEPS.filter((x) => x.passage)) {
      const passage = s.passage ?? "";
      const inTest = levelTest(s.subject, s.year).questions.filter((q) => q.stepCode === codeOf(s));
      expect(inTest.length, codeOf(s)).toBe(2);
      expect(inTest[0].text).toContain(passage);
      expect(inTest[1].text).not.toContain(passage);
      for (const form of ["A", "B"] as const) {
        const inCheck = startingPointCheck(s.subject, s.year, form).questions.filter((q) => q.stepCode === codeOf(s));
        expect(inCheck[0].passage).toBe(passage);
        expect(inCheck[1].passage).toBeUndefined();
      }
    }
  });

  it("scores a check and says where to start", () => {
    const paper = startingPointCheck("MATHEMATICS", 4, "A");
    const key = Object.fromEntries(paper.questions.map((q) => [q.id, q.correctAnswer]));

    const full = scoreStartingPoint(paper, key);
    expect(full.score).toBe(paper.totalMarks);
    expect(full.percent).toBe(100);
    expect(full.recommendation).toBe("TRY_ABOVE");
    expect(full.gaps).toEqual([]);
    expect(full.secure).toHaveLength(8);

    const none = scoreStartingPoint(paper, {});
    expect(none.score).toBe(0);
    expect(none.recommendation).toBe("START_BELOW");
    expect(none.gaps).toHaveLength(8);
    expect(none.secure).toEqual([]);

    // Half right: one question per step.
    const half = scoreStartingPoint(paper, Object.fromEntries(paper.questions.filter((_, i) => i % 2 === 0).map((q) => [q.id, q.correctAnswer])));
    expect(half.percent).toBe(50);
    expect(half.recommendation).toBe("START_HERE");
    expect(half.gaps).toEqual([]);
    expect(half.secure).toEqual([]);

    // One whole step wrong shows up as a gap by its code.
    const first = paper.questions[0].stepCode;
    const gap = scoreStartingPoint(paper, Object.fromEntries(paper.questions.filter((q) => q.stepCode !== first).map((q) => [q.id, q.correctAnswer])));
    expect(gap.gaps).toEqual([first]);
    expect(gap.recommendation).toBe("TRY_ABOVE"); // 14 of 16 = 87.5%
  });

  it("is forgiving about spacing, case and number format, but not about wrong or junk answers", () => {
    const paper = startingPointCheck("MATHEMATICS", 4, "A");
    const numeric = paper.questions.find((q) => q.type === "NUMERICAL");
    const choice = startingPointCheck("ENGLISH", 4, "A").questions[0];
    if (!numeric) throw new Error("no numeric question");
    const one = (id: string, v: string, p = paper) => scoreStartingPoint(p, { [id]: v }).score;
    expect(one(numeric.id, ` ${numeric.correctAnswer} `)).toBe(1);
    expect(one(numeric.id, Number(numeric.correctAnswer).toFixed(3))).toBe(1);
    expect(one(numeric.id, String(Number(numeric.correctAnswer) + 1))).toBe(0);
    expect(one(numeric.id, "abc")).toBe(0);
    expect(one(numeric.id, "")).toBe(0);
    expect(one("no-such-question", numeric.correctAnswer)).toBe(0);
    const en = startingPointCheck("ENGLISH", 4, "A");
    expect(one(choice.id, choice.correctAnswer.toUpperCase(), en)).toBe(1);
  });

  it("puts the thresholds in the right order and handles an empty paper", () => {
    expect(START_BELOW).toBeLessThan(TRY_ABOVE);
    const empty = scoreStartingPoint({ ...startingPointCheck("ENGLISH", 0, "A"), questions: [], totalMarks: 0 }, {});
    expect(empty).toMatchObject({ score: 0, total: 0, percent: 0, recommendation: "START_BELOW" });
  });
});
