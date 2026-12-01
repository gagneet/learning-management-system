// Demo exercises for the seeded level curriculum (6 lessons × ENGLISH/MATHEMATICS per level).
// Deterministic so reseeding gives the same items; checked by tests/api/seed-level-exercises.test.ts.
import type { ExerciseType } from "@prisma/client";

export interface LevelExercise {
  sequenceOrder: number;
  exerciseType: ExerciseType;
  title: string;
  instructions: string;
  questions: { question: string; options?: string[] }[];
  expectedAnswers: { questionIndex: number; answer: number | string }[];
  maxScore: number;
  timeLimit: number;
  isAutoGradable: true;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

/** Small deterministic generator: same (age, lesson, item) → same number. */
function pick(seed: number, lo: number, hi: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return lo + Math.floor((x - Math.floor(x)) * (hi - lo + 1));
}

const difficulty = (age: number): LevelExercise["difficulty"] => (age <= 7 ? "EASY" : age <= 10 ? "MEDIUM" : "HARD");
const range = (age: number): number => (age <= 6 ? 10 : age <= 8 ? 100 : age <= 10 ? 1000 : 10000);

function maths(age: number, lesson: number): LevelExercise {
  const top = range(age);
  const q = (n: number): number => pick(age * 100 + lesson * 10 + n, 2, Math.max(9, Math.floor(top / 2)));
  const items: [string, number][] = [];
  for (let n = 0; n < 4; n++) {
    const a = q(n);
    const b = q(n + 5);
    const small = pick(age * 7 + lesson + n, 2, age <= 7 ? 5 : 12);
    switch (lesson) {
      case 0:
        items.push([`What is ${a} + ${top}?`, a + top]);
        break;
      case 1:
        items.push(n % 2 ? [`${Math.max(a, b)} − ${Math.min(a, b)} = ?`, Math.max(a, b) - Math.min(a, b)] : [`${a} + ${b} = ?`, a + b]);
        break;
      case 2:
        items.push(n % 2 ? [`${small * (n + 3)} ÷ ${small} = ?`, n + 3] : [`${small} × ${n + 3} = ?`, small * (n + 3)]);
        break;
      case 3:
        items.push(age <= 8 ? [`What is half of ${small * 2}?`, small] : [`What is 1/${small} of ${small * (n + 4)}?`, n + 4]);
        break;
      case 4:
        items.push(age <= 8 ? [`How many centimetres are in ${n + 1} metre(s)?`, (n + 1) * 100] : [`A rope is ${a} cm. Cut off ${Math.min(a - 1, small)} cm. How many cm are left?`, a - Math.min(a - 1, small)]);
        break;
      default:
        items.push([`What comes next? ${small}, ${small * 2}, ${small * 3}, …`, small * 4]);
    }
  }
  return {
    sequenceOrder: 1,
    exerciseType: "NUMERICAL",
    title: "Quick practice",
    instructions: "Work out each answer. Type the number only.",
    questions: items.map(([question]) => ({ question })),
    expectedAnswers: items.map(([, answer], questionIndex) => ({ questionIndex, answer })),
    maxScore: 10,
    timeLimit: age <= 7 ? 10 : 15,
    isAutoGradable: true,
    difficulty: difficulty(age),
  };
}

type Mc = [question: string, options: string[], correct: number];
const ENGLISH: Record<"young" | "middle" | "older", Mc[][]> = {
  young: [
    [["Which word starts with the same sound as 'sun'?", ["moon", "sock", "tap"], 1], ["Which word rhymes with 'cat'?", ["hat", "cup", "dog"], 0]],
    [["Which word is spelt correctly?", ["teh", "the", "hte"], 1], ["Which word is spelt correctly?", ["said", "sed", "siad"], 0]],
    [["Sam has a red ball. What colour is the ball?", ["blue", "green", "red"], 2], ["The dog ran to the park. Where did the dog go?", ["the park", "the shop", "home"], 0]],
    [["Mia put on her coat and hat. What is the weather like?", ["hot", "cold", "sunny and warm"], 1], ["Tom yawned and rubbed his eyes. How does Tom feel?", ["tired", "hungry", "angry"], 0]],
    [["A 'tiny' bug is…", ["very big", "very small", "very fast"], 1], ["To 'shout' is to…", ["whisper", "sleep", "call loudly"], 2]],
    [["Choose the right word: I ___ a cat.", ["has", "have", "haves"], 1], ["Which is a full sentence?", ["The big dog.", "Ran fast.", "The dog ran."], 2]],
  ],
  middle: [
    [["Which word has the same vowel sound as 'boat'?", ["snow", "cot", "bat"], 0], ["Which word has a silent letter?", ["knee", "neat", "nest"], 0]],
    [["Which word is spelt correctly?", ["becuase", "because", "becaus"], 1], ["Which word is spelt correctly?", ["friend", "freind", "frend"], 0]],
    [["The library opens at 9 am and closes at 5 pm. When does it close?", ["9 am", "12 pm", "5 pm"], 2], ["Ava planted beans in spring and picked them in summer. When did she plant them?", ["spring", "summer", "winter"], 0]],
    [["Leo's hands shook as he walked on stage. How did Leo feel?", ["bored", "nervous", "sleepy"], 1], ["The streets were wet and people held umbrellas. What happened?", ["it rained", "it snowed", "it was windy"], 0]],
    [["'The ancient castle' — ancient means…", ["very old", "very large", "very dark"], 0], ["'She was exhausted' — exhausted means…", ["excited", "very tired", "lost"], 1]],
    [["Choose the right word: They ___ to school yesterday.", ["walk", "walked", "walking"], 1], ["Which word is a noun?", ["quickly", "jump", "teacher"], 2]],
  ],
  older: [
    [["Which word contains a prefix meaning 'not'?", ["unhappy", "happily", "happiness"], 0], ["Which word has three syllables?", ["garden", "elephant", "train"], 1]],
    [["Which word is spelt correctly?", ["necessary", "neccessary", "necesary"], 0], ["Which word is spelt correctly?", ["seperate", "separate", "separete"], 1]],
    [["The report says rainfall fell by 20% over ten years. What changed?", ["temperature", "rainfall", "population"], 1], ["The bridge, built in 1932, is still in use. When was it built?", ["1932", "1923", "2032"], 0]],
    [["Despite the crowd's cheers, Priya frowned at her score. What does this suggest?", ["she is pleased", "she expected better", "she did not compete"], 1], ["The author calls the forest 'a cathedral of trees'. This suggests the forest is…", ["noisy", "grand and peaceful", "dangerous"], 1]],
    [["'A meticulous plan' — meticulous means…", ["careless", "very careful and detailed", "secret"], 1], ["'The evidence was ambiguous' — ambiguous means…", ["unclear", "false", "strong"], 0]],
    [["Choose the correct word: Neither of the boys ___ ready.", ["were", "was", "are"], 1], ["Which sentence uses the apostrophe correctly?", ["The dog's bowl is empty.", "The dogs' bowl's empty.", "The dog's are barking."], 0]],
  ],
};

function english(age: number, lesson: number): LevelExercise {
  const items = ENGLISH[age <= 7 ? "young" : age <= 10 ? "middle" : "older"][lesson];
  return {
    sequenceOrder: 1,
    exerciseType: "MULTIPLE_CHOICE",
    title: "Check your understanding",
    instructions: "Choose the best answer for each question.",
    questions: items.map(([question, options]) => ({ question, options })),
    expectedAnswers: items.map(([, , answer], questionIndex) => ({ questionIndex, answer })),
    maxScore: 10,
    timeLimit: age <= 7 ? 10 : 15,
    isAutoGradable: true,
    difficulty: difficulty(age),
  };
}

export function levelExercises(subject: "ENGLISH" | "MATHEMATICS", ageYear: number, lessonIndex: number): LevelExercise[] {
  return [subject === "MATHEMATICS" ? maths(ageYear, lessonIndex) : english(ageYear, lessonIndex)];
}
