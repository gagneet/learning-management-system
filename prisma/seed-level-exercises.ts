// @featuretrace:tutoring-plan — Seeded level curriculum content: exercises for English/Maths, Science lessons and exercises.
// Layer: seed
// Data flow: prisma/seed.ts → AgeAssessmentLesson (centreId NULL) + Exercise → planner lesson library (global)
// Related: prisma/seed.ts
//          app/dashboard/tutor/planner/page.tsx
// Tests: tests/api/seed-level-exercises.test.ts
// Demo exercises for the seeded level curriculum (6 lessons × ENGLISH/MATHEMATICS/SCIENCE per level).
// Deterministic so reseeding gives the same items.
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
  const items = ENGLISH[band(age)][lesson];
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

/** WF-7b: a Science level lesson. Each question lists its correct answer first; `science()` moves it to a varying position. */
export interface ScienceLesson {
  title: string;
  strand: "Biological sciences" | "Chemical sciences" | "Earth and space sciences" | "Physical sciences" | "Science inquiry";
  objectives: string[];
  questions: [question: string, options: [correct: string, ...wrong: string[]]][];
}

// Bands follow the Australian Curriculum (Science) year levels: Foundation–Year 2, Years 3–5, Years 6–8.
const SCIENCE: Record<"young" | "middle" | "older", ScienceLesson[]> = {
  young: [
    {
      title: "Living things and their needs",
      strand: "Biological sciences",
      objectives: ["Tell living things from non-living things", "Name what plants and animals need to live"],
      questions: [
        ["Which of these is a living thing?", ["a tree", "a rock", "a chair"]],
        ["What do plants need to grow?", ["water and sunlight", "sand only", "darkness"]],
        ["Which animal has feathers?", ["a bird", "a fish", "a dog"]],
      ],
    },
    {
      title: "Everyday materials",
      strand: "Chemical sciences",
      objectives: ["Describe materials by what they look and feel like", "Choose a material for a job"],
      questions: [
        ["Which material can you see through?", ["glass", "wood", "brick"]],
        ["Which material would keep you dry in the rain?", ["plastic", "paper", "cardboard"]],
        ["What happens to ice when it is left in the sun?", ["it melts", "it gets bigger", "it turns into wood"]],
      ],
    },
    {
      title: "Pushes and pulls",
      strand: "Physical sciences",
      objectives: ["Describe a push and a pull", "Explain how shape changes the way things move"],
      questions: [
        ["Kicking a ball is a…", ["push", "pull", "sound"]],
        ["Opening a drawer towards you is a…", ["pull", "push", "light"]],
        ["Which will roll most easily down a ramp?", ["a ball", "a block", "a book"]],
      ],
    },
    {
      title: "The sky and the seasons",
      strand: "Earth and space sciences",
      objectives: ["Describe what we see in the day and night sky", "Name the seasons and their weather"],
      questions: [
        ["What gives us light during the day?", ["the Sun", "the Moon", "the clouds"]],
        ["What can we often see in the sky at night?", ["the Moon and stars", "a rainbow", "the Sun"]],
        ["Which season is usually the coldest?", ["winter", "summer", "spring"]],
      ],
    },
    {
      title: "Light and sound",
      strand: "Physical sciences",
      objectives: ["Name sources of light", "Explain that sounds are made by things that vibrate"],
      questions: [
        ["Which of these makes its own light?", ["a torch", "a mirror", "a book"]],
        ["What do we hear sounds with?", ["our ears", "our eyes", "our nose"]],
        ["A shadow forms when an object blocks…", ["light", "sound", "water"]],
      ],
    },
    {
      title: "Observing and asking questions",
      strand: "Science inquiry",
      objectives: ["Use the senses to observe", "Compare things in a simple test"],
      questions: [
        ["Which sense do you use to see colours?", ["sight", "hearing", "smell"]],
        ["Mia wants to find out which ball bounces highest. What should she do?", ["drop each ball from the same height", "guess", "throw the balls away"]],
        ["A tally chart helps us to…", ["record what we count", "paint a picture", "read a story"]],
      ],
    },
  ],
  middle: [
    {
      title: "Life cycles",
      strand: "Biological sciences",
      objectives: ["Describe the stages of an animal life cycle", "List features shared by all living things"],
      questions: [
        ["Which is the order of a butterfly's life cycle?", ["egg, caterpillar, pupa, butterfly", "caterpillar, egg, butterfly, pupa", "pupa, egg, caterpillar, butterfly"]],
        ["Which is true of all living things?", ["they grow", "they are green", "they can fly"]],
        ["A young frog that lives in water and has a tail is a…", ["tadpole", "caterpillar", "chick"]],
      ],
    },
    {
      title: "Solids, liquids and gases",
      strand: "Chemical sciences",
      objectives: ["Sort materials into solids, liquids and gases", "Describe how heating and cooling change state"],
      questions: [
        ["Liquid water turning into ice is called…", ["freezing", "melting", "evaporating"]],
        ["Which of these is a gas?", ["steam", "ice", "milk"]],
        ["Which takes the shape of its container but keeps the same volume?", ["a liquid", "a solid", "a gas"]],
      ],
    },
    {
      title: "Day, night and Earth's rotation",
      strand: "Earth and space sciences",
      objectives: ["Explain day and night with Earth's rotation", "Describe the Sun's apparent path across the sky"],
      questions: [
        ["What causes day and night?", ["Earth spinning on its axis", "the Sun moving around Earth", "clouds covering the Sun"]],
        ["About how long does Earth take to spin around once?", ["24 hours", "1 hour", "365 days"]],
        ["The Sun appears to rise in the…", ["east", "west", "south"]],
      ],
    },
    {
      title: "Forces, friction and magnets",
      strand: "Physical sciences",
      objectives: ["Identify contact and non-contact forces", "Predict how surfaces affect friction"],
      questions: [
        ["On which surface will a toy car slow down fastest?", ["carpet", "ice", "a polished floor"]],
        ["Which force pulls objects down towards Earth?", ["gravity", "friction", "magnetism"]],
        ["Which object will a magnet attract?", ["a steel paperclip", "a plastic spoon", "a wooden pencil"]],
      ],
    },
    {
      title: "Food chains and adaptations",
      strand: "Biological sciences",
      objectives: ["Describe producers and consumers in a food chain", "Explain how adaptations help living things survive"],
      questions: [
        ["Plants are called producers because they…", ["make their own food using sunlight", "eat other animals", "only live in water"]],
        ["In the food chain grass → grasshopper → bird, what does the grasshopper eat?", ["grass", "the bird", "nothing"]],
        ["Why do many desert animals come out at night?", ["it is cooler", "it is brighter", "there is more rain"]],
      ],
    },
    {
      title: "Fair tests",
      strand: "Science inquiry",
      objectives: ["Plan a fair test that changes one variable", "Choose equipment to measure results"],
      questions: [
        ["In a fair test you change…", ["only one thing", "everything", "nothing"]],
        ["Why do scientists repeat an experiment?", ["to check the results are reliable", "to make it take longer", "to get a different answer"]],
        ["Which instrument measures temperature?", ["a thermometer", "a ruler", "a stopwatch"]],
      ],
    },
  ],
  older: [
    {
      title: "Cells and classification",
      strand: "Biological sciences",
      objectives: ["Describe cells as the basic units of living things", "Classify animals using features such as a backbone"],
      questions: [
        ["What is the basic unit of all living things?", ["the cell", "the organ", "the tissue"]],
        ["Animals with a backbone are called…", ["vertebrates", "invertebrates", "insects"]],
        ["Which part of a plant cell carries out photosynthesis?", ["the chloroplast", "the nucleus", "the cell wall"]],
      ],
    },
    {
      title: "Mixtures and changes",
      strand: "Chemical sciences",
      objectives: ["Tell reversible from irreversible changes", "Choose a method to separate a mixture"],
      questions: [
        ["Which is an irreversible change?", ["burning paper", "melting ice", "freezing water"]],
        ["Which method separates sand from water?", ["filtering", "using a magnet", "stirring"]],
        ["Salt dissolved in water is a…", ["solution", "pure element", "gas"]],
      ],
    },
    {
      title: "Electrical circuits and energy",
      strand: "Physical sciences",
      objectives: ["Build and describe a complete circuit", "Identify conductors, insulators and energy transfers"],
      questions: [
        ["Which material is a good electrical conductor?", ["copper", "rubber", "plastic"]],
        ["A bulb in a simple circuit lights up only when the circuit is…", ["complete (closed)", "open", "broken"]],
        ["Solar panels change light energy into…", ["electrical energy", "sound energy", "nuclear energy"]],
      ],
    },
    {
      title: "Earth, Sun and Moon",
      strand: "Earth and space sciences",
      objectives: ["Explain the seasons with the tilt of Earth's axis", "Describe renewable and non-renewable resources"],
      questions: [
        ["What causes the seasons on Earth?", ["the tilt of Earth's axis", "Earth's distance from the Sun", "the phases of the Moon"]],
        ["Which is a renewable energy resource?", ["wind", "coal", "natural gas"]],
        ["The Moon shines because it…", ["reflects light from the Sun", "makes its own light", "is very hot"]],
      ],
    },
    {
      title: "Forces and motion",
      strand: "Physical sciences",
      objectives: ["Describe balanced and unbalanced forces", "Compare gravity on Earth and the Moon"],
      questions: [
        ["Which unit measures force?", ["the newton", "the kilogram", "the metre"]],
        ["When the forces on an object are balanced, its motion…", ["does not change", "always speeds up", "always reverses"]],
        ["Compared with Earth, gravity on the Moon is…", ["weaker", "stronger", "the same"]],
      ],
    },
    {
      title: "Rocks and the water cycle",
      strand: "Earth and space sciences",
      objectives: ["Describe the processes of the water cycle", "Name how igneous and sedimentary rocks form"],
      questions: [
        ["Which process in the water cycle turns liquid water into water vapour?", ["evaporation", "condensation", "precipitation"]],
        ["Rock formed when lava or magma cools is called…", ["igneous", "sedimentary", "metamorphic"]],
        ["Fossils are most often found in which type of rock?", ["sedimentary", "igneous", "metamorphic"]],
      ],
    },
  ],
};

export const SCIENCE_LESSONS_PER_LEVEL = 6;
const band = (age: number): "young" | "middle" | "older" => (age <= 7 ? "young" : age <= 10 ? "middle" : "older");

/** WF-7b: the Science lessons seeded at an assessment age (5–7 = F–Year 2, 8–10 = Years 3–5, 11–13 = Years 6–8). */
export function scienceLessons(age: number): ScienceLesson[] {
  return SCIENCE[band(age)];
}

function science(age: number, lesson: number): LevelExercise {
  const items: Mc[] = scienceLessons(age)[lesson].questions.map(([question, [correct, ...wrong]], q) => {
    const at = (lesson + q) % (wrong.length + 1); // vary where the answer sits
    return [question, [...wrong.slice(0, at), correct, ...wrong.slice(at)], at];
  });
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

export function levelExercises(subject: "ENGLISH" | "MATHEMATICS" | "SCIENCE", ageYear: number, lessonIndex: number): LevelExercise[] {
  if (subject === "SCIENCE") return [science(ageYear, lessonIndex)];
  return [subject === "MATHEMATICS" ? maths(ageYear, lessonIndex) : english(ageYear, lessonIndex)];
}
