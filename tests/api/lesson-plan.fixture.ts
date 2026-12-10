// A full, valid lesson plan for tests (30 minutes, Year 1 Mathematics shape).
import type { LessonPlan } from "@/lib/curriculum/lesson-plan";

const activity = (title: string) => ({ title, steps: ["Do this first.", "Then do this."], items: [{ prompt: "3 + 4 = ?", answer: "7 (3 + 4 = 7)" }] });

export const PLAN: LessonPlan = {
  version: 1,
  objective: "I can add two numbers up to 20.",
  successCriteria: ["I start at the bigger number.", "I count on the smaller number."],
  vocabulary: [{ word: "add", meaning: "put together to find how many altogether" }],
  warmUp: activity("Count on from a number"),
  teach: {
    explain: "Start at the bigger number and count on.",
    workedExamples: [{ problem: "8 + 5 = ?", steps: ["Start at 8.", "Count on 5: 9, 10, 11, 12, 13."], answer: "13 (8 + 5 = 13)" }],
  },
  guided: activity("Together on whiteboards"),
  independent: activity("On your own"),
  fastFinisher: activity("Make your own"),
  support: "Use a ten frame and counters.",
  resources: ["Counters", "Ten frames"],
  minutes: { warmUp: 5, teach: 8, guided: 7, independent: 7, check: 3 },
};

