// @featuretrace:skill-map — Mathematics F–10 Skill Map: strands, topics and steps with generated questions and worked solutions.
// Layer: domain
// Data flow: MATHS_STEPS → stepsFor / stepExercise → seed (level lessons, exercises), papers, tutor Skill Map page (global)
// Related: lib/curriculum/skill-map.ts
//          lib/curriculum/ac9.ts
//          prisma/seed-curriculum.ts
// Tests: tests/api/skill-map.test.ts
//
// Every question is written for AetherLearn and built from its own numbers, so the answer and the worked solution are
// right by construction. Each step names the Australian Curriculum v9.0 content descriptions it works towards.
import { choice, num, rng, type Item, type Rand, type StepDef, type StrandDef, type TopicDef } from "./skill-map";

export const MATHS_STRANDS: StrandDef[] = [
  { code: "NUM", title: "Number" },
  { code: "ALG", title: "Algebra" },
  { code: "MEA", title: "Measurement" },
  { code: "SPA", title: "Space" },
  { code: "STA", title: "Statistics" },
  { code: "PRO", title: "Probability" },
];

export const MATHS_TOPICS: TopicDef[] = [
  { code: "PV", strand: "NUM", title: "Counting and place value" },
  { code: "ADD", strand: "NUM", title: "Addition and subtraction" },
  { code: "MUL", strand: "NUM", title: "Multiplication and division" },
  { code: "FRAC", strand: "NUM", title: "Fractions" },
  { code: "DEC", strand: "NUM", title: "Decimals and percentages" },
  { code: "INT", strand: "NUM", title: "Integers, powers and roots" },
  { code: "MONEY", strand: "NUM", title: "Money and financial maths" },
  { code: "PAT", strand: "ALG", title: "Patterns" },
  { code: "ALG", strand: "ALG", title: "Expressions and equations" },
  { code: "LIN", strand: "ALG", title: "Linear relations" },
  { code: "QUAD", strand: "ALG", title: "Quadratics and growth" },
  { code: "MEAS", strand: "MEA", title: "Length, area and volume" },
  { code: "TIME", strand: "MEA", title: "Time" },
  { code: "RATIO", strand: "MEA", title: "Ratio, rates and proportion" },
  { code: "PYTH", strand: "MEA", title: "Pythagoras and trigonometry" },
  { code: "ANG", strand: "SPA", title: "Shapes and angles" },
  { code: "DATA", strand: "STA", title: "Data" },
  { code: "CHANCE", strand: "PRO", title: "Chance" },
];

const QUESTIONS_PER_STEP = 4;

type Make = (r: Rand, i: number) => Item;
type Banked = [question: string, correct: string, wrong: string[], hint: string, explanation: string];
type BankedNum = [question: string, answer: number, hint: string, explanation: string];

const hash = (s: string): number => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** A generated step: variant v always gives the same four questions, and different variants give different numbers. */
function step(topic: string, year: number, letter: string, title: string, goal: string, codes: string[], make: Make): StepDef {
  const seed = hash(`${topic}${year}${letter}`);
  return {
    subject: "MATHEMATICS", topic, year, letter, title, goal, codes,
    items: (v) => {
      const r = rng(seed + v * 7919);
      return Array.from({ length: QUESTIONS_PER_STEP }, (_, i) => make(r, i));
    },
  };
}

/** A step drawn from a fixed bank of multiple-choice questions; each variant starts two questions further on. */
function bank(topic: string, year: number, letter: string, title: string, goal: string, codes: string[], list: Banked[]): StepDef {
  return {
    subject: "MATHEMATICS", topic, year, letter, title, goal, codes,
    items: (v) =>
      Array.from({ length: QUESTIONS_PER_STEP }, (_, i) => {
        const [q, correct, wrong, hint, why] = list[(v * 2 + i) % list.length];
        return choice(v + i, q, correct, wrong, hint, why);
      }),
  };
}

function bankNum(topic: string, year: number, letter: string, title: string, goal: string, codes: string[], list: BankedNum[]): StepDef {
  return {
    subject: "MATHEMATICS", topic, year, letter, title, goal, codes,
    items: (v) => Array.from({ length: QUESTIONS_PER_STEP }, (_, i) => num(...list[(v * 2 + i) % list.length])),
  };
}

const of = <T,>(r: Rand, list: readonly T[]): T => list[r(0, list.length - 1)];
const dots = (n: number): string => Array(n).fill("●").join(" ");
const TRIPLES: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
const fx = (n: number): string => String(Math.round(n * 100) / 100);

export const MATHS_STEPS: StepDef[] = [
  // ── Foundation ────────────────────────────────────────────────────────────
  step("PV", 0, "A", "Count and order numbers to 20", "Say what comes next and which number is bigger, up to 20", ["AC9MFN01"], (r, i) => {
    if (i % 2 === 0) {
      const n = r(3, 18);
      return num(`What number comes straight after ${n}?`, n + 1, "Count on one more.", `Counting on from ${n}, the next number is ${n + 1}.`);
    }
    const a = r(2, 19);
    const b = a + r(1, 20 - a);
    return num(`Which number is bigger: ${i === 1 ? a : b} or ${i === 1 ? b : a}?`, b, "The bigger number comes later when you count.", `${b} comes after ${a} when you count, so ${b} is bigger.`);
  }),
  step("PV", 0, "B", "How many? Collections to 20", "Count a collection and say how many", ["AC9MFN02", "AC9MFN03"], (r, i) => {
    const n = i === 0 ? r(2, 5) : r(6, 14);
    return num(`How many dots are there?  ${dots(n)}`, n, "Touch each dot once as you count.", `Counting each dot once gives ${n}.`);
  }),
  step("ADD", 0, "A", "Parts that make a number", "Find the missing part of a number up to 10", ["AC9MFN04"], (r) => {
    const t = r(4, 10);
    const a = r(1, t - 1);
    return num(`${a} and what number make ${t}?`, t - a, `Start at ${a} and count up to ${t}.`, `${a} and ${t - a} make ${t}.`);
  }),
  step("ADD", 0, "B", "Add and take-away stories", "Act out and solve small adding and taking-away stories", ["AC9MFN05"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(1, 5);
      const b = r(1, 5);
      return num(`You have ${a} apples and get ${b} more. How many apples do you have now?`, a + b, `Start at ${a} and count on ${b}.`, `${a} and ${b} more is ${a + b}.`);
    }
    const a = r(4, 10);
    const b = r(1, a - 1);
    return num(`There are ${a} birds on a fence. ${b} fly away. How many are left?`, a - b, `Start at ${a} and count back ${b}.`, `${a} take away ${b} leaves ${a - b}.`);
  }),
  step("MUL", 0, "A", "Sharing equally", "Share a small collection into equal groups", ["AC9MFN06"], (r, i) => {
    const g = i % 2 === 0 ? 2 : 3;
    const e = r(1, 5);
    return num(`${g * e} biscuits are shared equally between ${g} children. How many does each child get?`, e, "Give one to each child in turn until none are left.", `${g * e} shared between ${g} is ${e} each, because ${g} groups of ${e} make ${g * e}.`);
  }),
  bank("PAT", 0, "A", "Repeating patterns", "Copy and continue a repeating pattern", ["AC9MFA01"], [
    ["What comes next?  red, blue, red, blue, red, …", "blue", ["red", "green"], "Say the pattern aloud and listen for the part that repeats.", "The part that repeats is red, blue. After red comes blue."],
    ["What comes next?  clap, clap, stamp, clap, clap, …", "stamp", ["clap", "jump"], "Find the part that repeats.", "The part that repeats is clap, clap, stamp. After two claps comes a stamp."],
    ["What comes next?  ▲ ● ▲ ● ▲ …", "●", ["▲", "■"], "Look at what follows each triangle.", "The pattern is triangle, circle. After a triangle comes a circle."],
    ["What comes next?  big, small, small, big, small, small, big, …", "small", ["big", "tiny"], "The repeating part has three things in it.", "The part that repeats is big, small, small. After big comes small."],
    ["What comes next?  1, 2, 1, 2, 1, …", "2", ["1", "3"], "Say it aloud.", "The pattern is 1, 2. After 1 comes 2."],
    ["Which one is a repeating pattern?", "sun, moon, sun, moon", ["sun, moon, star, tree", "sun, sun, moon, star"], "A repeating pattern says the same part again and again.", "sun, moon is said again and again, so it repeats."],
  ]),
  bank("MEAS", 0, "A", "Compare and order: length, mass and the days", "Compare two things and put the days in order", ["AC9MFM01", "AC9MFM02"], [
    ["Which is longer?", "a bus", ["a pencil", "a spoon"], "Picture them side by side.", "A bus is much longer than a pencil or a spoon."],
    ["Which is heavier?", "a brick", ["a feather", "a leaf"], "Think about holding each one.", "A brick is much heavier than a feather or a leaf."],
    ["Which day comes after Monday?", "Tuesday", ["Sunday", "Friday"], "Say the days in order from Monday.", "The days go Monday, Tuesday, Wednesday… so Tuesday comes next."],
    ["Which holds more water?", "a bucket", ["a cup", "an egg cup"], "Which would take longest to fill?", "A bucket holds far more than a cup."],
    ["When do most people eat breakfast?", "in the morning", ["at night", "in the afternoon"], "Breakfast is the first meal of the day.", "Breakfast is eaten in the morning, after waking up."],
    ["Which day comes just before Saturday?", "Friday", ["Sunday", "Thursday"], "Say the days in order.", "…Thursday, Friday, Saturday. Friday comes just before Saturday."],
  ]),
  bank("ANG", 0, "A", "Shapes and where things are", "Name familiar shapes and describe position", ["AC9MFSP01", "AC9MFSP02"], [
    ["Which shape has three sides?", "a triangle", ["a circle", "a square"], "Count the sides.", "A triangle has three straight sides."],
    ["Which shape is round with no corners?", "a circle", ["a square", "a triangle"], "Corners are where two sides meet.", "A circle is round and has no corners."],
    ["How many corners does a square have?", "4", ["3", "5"], "Point to each corner as you count.", "A square has four corners."],
    ["The cat is under the table. Where is the table?", "above the cat", ["below the cat", "beside the cat"], "Under and above are opposites.", "If the cat is under the table, the table is above the cat."],
    ["A ball is the same shape as…", "an orange", ["a book", "a box"], "Which one can roll in every direction?", "A ball and an orange are both round all over."],
    ["Which shape has four sides that are all the same length?", "a square", ["a triangle", "a circle"], "Count the sides, then compare them.", "A square has four equal sides."],
  ]),

  // ── Year 1 ────────────────────────────────────────────────────────────────
  step("PV", 1, "A", "Numbers to 120", "Say the number before and after any number to 120", ["AC9M1N01"], (r, i) => {
    const n = r(21, 118);
    return i % 2 === 0
      ? num(`What number comes just before ${n}?`, n - 1, "Count back one.", `One less than ${n} is ${n - 1}.`)
      : num(`What number comes just after ${n}?`, n + 1, "Count on one.", `One more than ${n} is ${n + 1}.`);
  }),
  step("PV", 1, "B", "Tens and ones", "Split a two-digit number into tens and ones", ["AC9M1N02"], (r, i) => {
    const t = r(1, 9);
    const o = r(1, 9);
    return i % 2 === 0
      ? num(`How many tens are in ${t * 10 + o}?`, t, "The first digit tells you the tens.", `${t * 10 + o} is ${t} tens and ${o} ones.`)
      : num(`${t} tens and ${o} ones make what number?`, t * 10 + o, `${t} tens is ${t * 10}.`, `${t * 10} and ${o} more is ${t * 10 + o}.`);
  }),
  step("ADD", 1, "A", "Add and subtract within 20", "Add and subtract numbers up to 20", ["AC9M1N04"], (r, i) => {
    const a = r(3, 9);
    const b = r(2, 9);
    return i % 2 === 0
      ? num(`${a} + ${b} = ?`, a + b, `Start at the bigger number and count on.`, `${a} + ${b} = ${a + b}.`)
      : num(`${a + b} − ${b} = ?`, a, `Think: what plus ${b} makes ${a + b}?`, `${a} + ${b} = ${a + b}, so ${a + b} − ${b} = ${a}.`);
  }),
  step("MUL", 1, "A", "Equal groups", "Count equal groups by skip counting", ["AC9M1N03", "AC9M1N06"], (r) => {
    const g = r(2, 5);
    const e = of(r, [2, 5, 10]);
    return num(`There are ${g} groups of ${e}. How many altogether?`, g * e, `Count in ${e}s, ${g} times.`, `Counting in ${e}s ${g} times reaches ${g * e}.`);
  }),
  step("MONEY", 1, "A", "Adding small amounts of money", "Add two prices in cents", ["AC9M1N05"], (r) => {
    const a = r(1, 9) * 5;
    const b = r(1, 9) * 5;
    return num(`A pencil costs ${a} cents and a rubber costs ${b} cents. How many cents for both?`, a + b, "Add the two prices.", `${a} + ${b} = ${a + b}, so both cost ${a + b} cents.`);
  }),
  step("PAT", 1, "A", "Skip-counting patterns", "Continue a pattern that counts in 2s, 5s or 10s", ["AC9M1A01", "AC9M1A02"], (r) => {
    const d = of(r, [2, 5, 10]);
    const s = d * r(1, 6);
    return num(`What comes next?  ${s}, ${s + d}, ${s + 2 * d}, …`, s + 3 * d, "How much bigger is each number than the one before?", `Each number is ${d} more than the last, so after ${s + 2 * d} comes ${s + 3 * d}.`);
  }),
  bankNum("TIME", 1, "A", "Days, weeks and months", "Use days, weeks and months to describe time", ["AC9M1M03"], [
    ["How many days are in one week?", 7, "Say the days of the week and count them.", "Monday to Sunday is 7 days."],
    ["How many months are in one year?", 12, "January is the first month. Count on to December.", "January to December is 12 months."],
    ["How many days are in two weeks?", 14, "One week is 7 days.", "7 + 7 = 14 days."],
    ["Today is Wednesday. How many days until Saturday?", 3, "Count on: Thursday, Friday…", "Thursday, Friday, Saturday is 3 days."],
    ["How many days are there on a weekend?", 2, "The weekend is Saturday and Sunday.", "Saturday and Sunday are 2 days."],
    ["How many school days are there from Monday to Friday?", 5, "Count each day.", "Monday, Tuesday, Wednesday, Thursday, Friday is 5 days."],
  ]),
  step("DATA", 1, "A", "Reading a tally", "Answer questions from a simple count of choices", ["AC9M1ST01", "AC9M1ST02"], (r, i) => {
    const b = r(2, 7);
    const a = b + r(1, 6);
    return i % 2 === 0
      ? num(`In a class count, ${a} children chose apples and ${b} chose bananas. How many children chose altogether?`, a + b, "Add the two groups.", `${a} + ${b} = ${a + b} children.`)
      : num(`In a class count, ${a} children chose apples and ${b} chose bananas. How many more chose apples than bananas?`, a - b, "Find the difference between the two numbers.", `${a} − ${b} = ${a - b} more chose apples.`);
  }),

  // ── Year 2 ────────────────────────────────────────────────────────────────
  step("PV", 2, "A", "Numbers to 1000", "Read three-digit numbers as hundreds, tens and ones", ["AC9M2N01", "AC9M2N02"], (r, i) => {
    const h = r(1, 9);
    const t = r(1, 9);
    const o = r(1, 9);
    const n = h * 100 + t * 10 + o;
    return i % 2 === 0
      ? num(`In ${n}, what is the value of the digit ${h} in the hundreds place?`, h * 100, "The first digit of a three-digit number counts hundreds.", `${h} hundreds is ${h * 100}.`)
      : num(`${h} hundreds, ${t} tens and ${o} ones make what number?`, n, `${h} hundreds is ${h * 100}; ${t} tens is ${t * 10}.`, `${h * 100} + ${t * 10} + ${o} = ${n}.`);
  }),
  step("ADD", 2, "A", "Add and subtract two-digit numbers", "Add and subtract two-digit numbers by splitting tens and ones", ["AC9M2N04", "AC9M2A02"], (r, i) => {
    const a = r(12, 58);
    const b = r(11, 39);
    return i % 2 === 0
      ? num(`${a} + ${b} = ?`, a + b, "Add the tens, add the ones, then put them together.", `${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}, and ${b % 10} more is ${a + b}.`)
      : num(`${a + b} − ${b} = ?`, a, "Take away the tens first, then the ones.", `${a + b} − ${Math.floor(b / 10) * 10} = ${a + b - Math.floor(b / 10) * 10}, then take ${b % 10} more to get ${a}.`);
  }),
  step("MUL", 2, "A", "Groups, rows and the twos", "Multiply and divide with small equal groups", ["AC9M2N05", "AC9M2A03"], (r, i) => {
    if (i % 2 === 0) {
      const g = r(2, 10);
      return num(`${g} × 2 = ?`, g * 2, `Double ${g}.`, `${g} twos, or double ${g}, is ${g * 2}.`);
    }
    const e = of(r, [2, 5, 10]);
    const g = r(2, 8);
    return num(`${g * e} stickers are put into groups of ${e}. How many groups are there?`, g, `Count in ${e}s until you reach ${g * e}.`, `${g} groups of ${e} make ${g * e}, so there are ${g} groups.`);
  }),
  step("FRAC", 2, "A", "Halves and quarters", "Find one half and one quarter of a collection", ["AC9M2N03", "AC9M2M02"], (r, i) => {
    if (i % 2 === 0) {
      const n = r(2, 20) * 2;
      return num(`What is one half of ${n}?`, n / 2, "Split it into 2 equal groups.", `${n} split into 2 equal groups is ${n / 2} in each.`);
    }
    const n = r(1, 10) * 4;
    return num(`What is one quarter of ${n}?`, n / 4, "Halve it, then halve again.", `Half of ${n} is ${n / 2}, and half of ${n / 2} is ${n / 4}.`);
  }),
  step("MONEY", 2, "A", "Paying and getting change", "Work out change in whole dollars", ["AC9M2N06"], (r) => {
    const c = of(r, [5, 10, 20]);
    const p = r(1, c - 1);
    return num(`A toy costs $${p}. You pay with $${c}. How many dollars change do you get?`, c - p, `Count up from ${p} to ${c}.`, `${c} − ${p} = ${c - p}, so the change is $${c - p}.`);
  }),
  step("PAT", 2, "A", "Number patterns that grow and shrink", "Continue a pattern that goes up or down by the same amount", ["AC9M2A01"], (r, i) => {
    const d = of(r, [3, 4, 5, 10]);
    if (i % 2 === 0) {
      const s = r(1, 20);
      return num(`What is the next number?  ${s}, ${s + d}, ${s + 2 * d}, …`, s + 3 * d, "Find how much is added each time.", `The pattern adds ${d} each time: ${s + 2 * d} + ${d} = ${s + 3 * d}.`);
    }
    const s = r(4, 9) * d + r(0, 2);
    return num(`What is the next number?  ${s}, ${s - d}, ${s - 2 * d}, …`, s - 3 * d, "Find how much is taken away each time.", `The pattern takes away ${d} each time: ${s - 2 * d} − ${d} = ${s - 3 * d}.`);
  }),
  bankNum("TIME", 2, "A", "Clocks and calendars", "Read quarter hours and count days on a calendar", ["AC9M2M03", "AC9M2M04"], [
    ["How many minutes are in a quarter of an hour?", 15, "An hour is 60 minutes. Split it into 4 equal parts.", "60 split into 4 equal parts is 15 minutes."],
    ["How many minutes are in half an hour?", 30, "An hour is 60 minutes.", "Half of 60 is 30 minutes."],
    ["At half past 4, which number does the long hand point to?", 6, "Half past means the long hand has gone halfway round.", "Halfway round the clock is the 6."],
    ["At quarter past 7, which number does the long hand point to?", 3, "A quarter of the way round the clock.", "A quarter of the way round is the 3."],
    ["Today is the 5th. A party is on the 12th. How many days away is it?", 7, "Count on from 5 to 12.", "12 − 5 = 7 days."],
    ["At quarter to 9, which number does the long hand point to?", 9, "Quarter to means three quarters of the way round.", "Three quarters of the way round is the 9."],
  ]),
  bankNum("ANG", 2, "A", "Sides and corners of shapes", "Sort shapes by counting sides and corners", ["AC9M2SP01"], [
    ["How many sides does a triangle have?", 3, "Tri means three.", "A triangle has 3 sides."],
    ["How many sides does a rectangle have?", 4, "Count the straight edges.", "A rectangle has 4 sides."],
    ["How many sides does a pentagon have?", 5, "Penta means five.", "A pentagon has 5 sides."],
    ["How many sides does a hexagon have?", 6, "Think of a honeycomb cell.", "A hexagon has 6 sides."],
    ["How many corners does a triangle have?", 3, "A shape has as many corners as sides.", "A triangle has 3 corners."],
    ["How many sides does an octagon have?", 8, "Think of a stop sign.", "An octagon has 8 sides."],
  ]),

  // ── Year 3 ────────────────────────────────────────────────────────────────
  step("PV", 3, "A", "Numbers to 10 000 and beyond", "Read and build four-digit numbers", ["AC9M3N01"], (r, i) => {
    const [a, b, c, d] = [r(1, 9), r(1, 9), r(1, 9), r(1, 9)];
    const n = a * 1000 + b * 100 + c * 10 + d;
    return i % 2 === 0
      ? num(`In ${n}, what is the value of the digit in the thousands place?`, a * 1000, "The first digit of a four-digit number counts thousands.", `The thousands digit is ${a}, worth ${a * 1000}.`)
      : num(`Write the number: ${a} thousands, ${b} hundreds, ${c} tens and ${d} ones.`, n, "Write the digits in order: thousands, hundreds, tens, ones.", `${a * 1000} + ${b * 100} + ${c * 10} + ${d} = ${n}.`);
  }),
  step("ADD", 3, "A", "Add and subtract three-digit numbers", "Add and subtract two- and three-digit numbers", ["AC9M3N03", "AC9M3A01", "AC9M3A02"], (r, i) => {
    const a = r(120, 680);
    const b = r(105, 299);
    return i % 2 === 0
      ? num(`${a} + ${b} = ?`, a + b, "Add hundreds, tens and ones separately, then combine.", `${a} + ${Math.floor(b / 100) * 100} = ${a + Math.floor(b / 100) * 100}; add the remaining ${b % 100} to get ${a + b}.`)
      : num(`${a + b} − ${b} = ?`, a, "Subtraction undoes addition: what plus the second number gives the first?", `${a} + ${b} = ${a + b}, so ${a + b} − ${b} = ${a}.`);
  }),
  step("MUL", 3, "A", "Multiplication facts: 3, 4, 5 and 10", "Recall the 3, 4, 5 and 10 facts and the matching divisions", ["AC9M3N04", "AC9M3A03"], (r, i) => {
    const f = of(r, [3, 4, 5, 10]);
    const k = r(2, 10);
    return i % 2 === 0
      ? num(`${f} × ${k} = ?`, f * k, `Count in ${f}s, ${k} times.`, `${k} lots of ${f} is ${f * k}.`)
      : num(`${f * k} ÷ ${f} = ?`, k, `How many ${f}s make ${f * k}?`, `${f} × ${k} = ${f * k}, so ${f * k} ÷ ${f} = ${k}.`);
  }),
  step("FRAC", 3, "A", "Unit fractions of a collection", "Find a half, third, quarter, fifth or tenth of a number", ["AC9M3N02"], (r) => {
    const d = of(r, [2, 3, 4, 5, 10]);
    const k = r(2, 6);
    return num(`What is 1/${d} of ${d * k}?`, k, `Share ${d * k} into ${d} equal groups.`, `${d * k} shared into ${d} equal groups gives ${k} in each.`);
  }),
  step("MONEY", 3, "A", "Dollars, cents and change", "Change dollars to cents and work out change", ["AC9M3M06", "AC9M3N06"], (r, i) => {
    if (i % 2 === 0) {
      const d = r(1, 9);
      const c = of(r, [5, 20, 50, 75]);
      return num(`How many cents is $${d}.${String(c).padStart(2, "0")}?`, d * 100 + c, "One dollar is 100 cents.", `$${d} is ${d * 100} cents, plus ${c} cents makes ${d * 100 + c} cents.`);
    }
    const cost = r(1, 9) * 50;
    return num(`A drink costs ${cost} cents. You pay with a $5 note. How many cents change do you get?`, 500 - cost, "$5 is 500 cents.", `500 − ${cost} = ${500 - cost} cents.`);
  }),
  step("MEAS", 3, "A", "Metric units", "Change between common metric units", ["AC9M3M01", "AC9M3M02"], (r, i) => {
    const k = r(2, 9);
    const q: [string, number, string][] = [
      [`How many centimetres are in ${k} metres?`, k * 100, "1 metre is 100 centimetres."],
      [`How many grams are in ${k} kilograms?`, k * 1000, "1 kilogram is 1000 grams."],
      [`How many millilitres are in ${k} litres?`, k * 1000, "1 litre is 1000 millilitres."],
      [`How many millimetres are in ${k} centimetres?`, k * 10, "1 centimetre is 10 millimetres."],
    ];
    const [text, answer, fact] = q[i % q.length];
    return num(text, answer, fact, `${fact} So ${k} of them is ${answer}.`);
  }),
  step("TIME", 3, "A", "Units of time", "Change between seconds, minutes, hours, days and weeks", ["AC9M3M03", "AC9M3M04"], (r, i) => {
    const k = r(2, 6);
    const q: [string, number, string][] = [
      [`How many minutes are in ${k} hours?`, k * 60, "1 hour is 60 minutes."],
      [`How many days are in ${k} weeks?`, k * 7, "1 week is 7 days."],
      [`How many seconds are in ${k} minutes?`, k * 60, "1 minute is 60 seconds."],
      [`How many months are in ${k} years?`, k * 12, "1 year is 12 months."],
    ];
    const [text, answer, fact] = q[i % q.length];
    return num(text, answer, fact, `${fact} ${k} of them is ${answer}.`);
  }),
  bank("CHANCE", 3, "A", "Will it happen?", "Describe everyday events as certain, likely, unlikely or impossible", ["AC9M3P01", "AC9M3P02"], [
    ["How likely is it that the sun will rise tomorrow?", "certain", ["unlikely", "impossible"], "Has it ever not happened?", "The sun rises every day, so it is certain."],
    ["You roll an ordinary dice. How likely is a 7?", "impossible", ["likely", "certain"], "Which numbers are on a dice?", "A dice only has 1 to 6, so a 7 is impossible."],
    ["A bag has 9 red counters and 1 blue. You take one without looking. Which colour is more likely?", "red", ["blue", "both the same"], "Which colour are there more of?", "There are more red counters, so red is more likely."],
    ["You toss a coin. Which is true?", "heads and tails are equally likely", ["heads is more likely", "tails is certain"], "A coin has two sides that are the same size.", "A fair coin lands on each side about equally often."],
    ["A spinner is half green and half yellow. How likely is green?", "an even chance", ["certain", "impossible"], "How much of the spinner is green?", "Half the spinner is green, so green has an even chance."],
    ["How likely is it that you will grow wings tonight?", "impossible", ["likely", "an even chance"], "Can it happen at all?", "People cannot grow wings, so it is impossible."],
  ]),

  // ── Year 4 ────────────────────────────────────────────────────────────────
  step("PV", 4, "A", "Tenths and hundredths", "Write tenths and hundredths as decimals", ["AC9M4N01"], (r, i) => {
    if (i % 2 === 0) {
      const t = r(1, 9);
      return num(`Write ${t} tenths as a decimal.`, t / 10, "Tenths go in the first place after the decimal point.", `${t} tenths is 0.${t}.`);
    }
    const w = r(1, 9);
    const h = r(11, 99);
    return num(`Write ${w} and ${h} hundredths as a decimal.`, w + h / 100, "Hundredths fill the first two places after the decimal point.", `${w} and ${h} hundredths is ${w}.${h}.`);
  }),
  step("FRAC", 4, "A", "Equivalent fractions", "Find a fraction equal to another with a larger denominator", ["AC9M4N03", "AC9M4N04"], (r) => {
    const b = of(r, [2, 3, 4, 5]);
    const a = r(1, b - 1);
    const k = r(2, 5);
    return num(`${a}/${b} = ?/${b * k}. What is the missing numerator?`, a * k, `The denominator was multiplied by ${k}. Do the same to the numerator.`, `${b} × ${k} = ${b * k}, so ${a} × ${k} = ${a * k}: ${a}/${b} = ${a * k}/${b * k}.`);
  }),
  step("MUL", 4, "A", "Facts to 10 × 10 and multiplying by 10 and 100", "Recall facts to 10 × 10 and multiply by 10 and 100", ["AC9M4A02", "AC9M4N05"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(3, 10);
      const b = r(6, 9);
      return num(`${a} × ${b} = ?`, a * b, `Use a fact you know, such as ${a} × ${b - 1}, then add one more ${a}.`, `${a} × ${b - 1} = ${a * (b - 1)}, and one more ${a} makes ${a * b}.`);
    }
    const n = r(12, 99);
    const p = of(r, [10, 100]);
    return num(`${n} × ${p} = ?`, n * p, `Each digit moves ${p === 10 ? "one place" : "two places"} to the left.`, `Multiplying by ${p} moves each digit ${p === 10 ? "one place" : "two places"} left: ${n * p}.`);
  }),
  step("ADD", 4, "A", "Rounding to check answers", "Round to the nearest 10 or 100 to estimate", ["AC9M4N06", "AC9M4N07"], (r, i) => {
    const n = r(101, 989);
    if (i % 2 === 0) {
      const m = n % 10 === 5 ? n + 1 : n;
      return num(`Round ${m} to the nearest 10.`, Math.round(m / 10) * 10, "Look at the ones digit: 5 or more rounds up.", `The ones digit is ${m % 10}, so ${m} rounds ${m % 10 >= 5 ? "up" : "down"} to ${Math.round(m / 10) * 10}.`);
    }
    const m = n % 100 === 50 ? n + 1 : n;
    return num(`Round ${m} to the nearest 100.`, Math.round(m / 100) * 100, "Look at the tens digit: 5 or more rounds up.", `The tens digit is ${Math.floor((m % 100) / 10)}, so ${m} rounds ${m % 100 >= 50 ? "up" : "down"} to ${Math.round(m / 100) * 100}.`);
  }),
  step("ALG", 4, "A", "Find the missing number", "Find an unknown in an addition or subtraction sentence", ["AC9M4A01"], (r, i) => {
    const a = r(8, 45);
    const x = r(6, 40);
    return i % 2 === 0
      ? num(`□ + ${a} = ${a + x}. What number is □?`, x, `Undo the addition: take ${a} from ${a + x}.`, `${a + x} − ${a} = ${x}, so □ = ${x}.`)
      : num(`${a + x} − □ = ${a}. What number is □?`, x, `What must be taken from ${a + x} to leave ${a}?`, `${a + x} − ${a} = ${x}, so □ = ${x}.`);
  }),
  step("MEAS", 4, "A", "Perimeter and area of rectangles", "Find the perimeter and area of a rectangle", ["AC9M4M02"], (r, i) => {
    const l = r(4, 12);
    const w = r(2, l - 1);
    return i % 2 === 0
      ? num(`A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter in cm?`, 2 * (l + w), "Perimeter is the distance all the way round.", `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} cm.`)
      : num(`A rectangle is ${l} cm long and ${w} cm wide. What is its area in square cm?`, l * w, "Area counts the squares inside: rows times columns.", `${l} × ${w} = ${l * w} square cm.`);
  }),
  step("TIME", 4, "A", "How long from am to pm?", "Work out a length of time that crosses midday", ["AC9M4M03"], (r) => {
    const s = r(9, 11);
    const e = r(1, 3);
    const m = of(r, [0, 15, 30, 45]);
    const mins = (12 - s + e) * 60 + m;
    return num(`A trip starts at ${s}:00 am and ends at ${e}:${String(m).padStart(2, "0")} pm. How many minutes does it take?`, mins, "Count the hours to midday, then the time after midday.", `${s}:00 am to 12:00 is ${12 - s} h; 12:00 to ${e}:${String(m).padStart(2, "0")} pm is ${e} h ${m} min. That is ${12 - s + e} h ${m} min = ${mins} minutes.`);
  }),
  bank("ANG", 4, "A", "Angles and symmetry", "Name angles and find lines of symmetry", ["AC9M4M04", "AC9M4SP03"], [
    ["An angle smaller than a right angle is called…", "acute", ["obtuse", "reflex"], "Acute sounds like 'a cute little angle'.", "Angles smaller than a right angle are acute."],
    ["An angle bigger than a right angle but less than a straight line is…", "obtuse", ["acute", "right"], "It is wider than the corner of a page.", "Angles between a right angle and a straight angle are obtuse."],
    ["The corner of a sheet of paper is which kind of angle?", "a right angle", ["an acute angle", "a straight angle"], "It is a square corner.", "A square corner is a right angle."],
    ["How many lines of symmetry does a square have?", "4", ["2", "1"], "Try folding it across the middle and corner to corner.", "A square folds onto itself 4 ways: 2 through the sides and 2 through the corners."],
    ["Which letter has a line of symmetry?", "A", ["F", "R"], "Imagine folding the letter in half.", "A folds down the middle so both halves match."],
    ["An angle that makes a straight line is called…", "a straight angle", ["a right angle", "an acute angle"], "It is two right angles together.", "A straight angle is a half turn, making a straight line."],
  ]),

  // ── Year 5 ────────────────────────────────────────────────────────────────
  step("DEC", 5, "A", "Comparing decimals to thousandths", "Compare decimals with different numbers of places", ["AC9M5N01"], (r, i) => {
    const b = r(2, 8);
    const big = `0.${b}05`;
    const wrong = [`0.${b}`, `0.${b - 1}9`];
    return i % 2 === 0
      ? choice(r(0, 2), "Which number is the largest?", big, wrong, "Compare tenths first, then hundredths, then thousandths.", `0.${b} is 0.${b}00 and 0.${b - 1}9 is 0.${b - 1}90. ${big} has the same tenths as 0.${b}00 and more thousandths, so it is largest.`)
      : choice(r(0, 2), "Which number is the smallest?", `0.${b - 1}9`, [big, `0.${b}`], "Compare tenths first.", `0.${b - 1}9 has only ${b - 1} tenths; the others have ${b} tenths, so it is smallest.`);
  }),
  step("MUL", 5, "A", "Factors and multiples", "Count the factors of a number and find its multiples", ["AC9M5N02", "AC9M5N10"], (r, i) => {
    if (i % 2 === 0) {
      const n = of(r, [12, 16, 18, 20, 24, 28, 30]);
      const fs = Array.from({ length: n }, (_, k) => k + 1).filter((k) => n % k === 0);
      return num(`How many factors does ${n} have?`, fs.length, "List the pairs of numbers that multiply to make it.", `The factors of ${n} are ${fs.join(", ")}: that is ${fs.length} factors.`);
    }
    const m = r(6, 12);
    const k = r(4, 9);
    return num(`What is the ${k}th multiple of ${m}?`, m * k, `Multiples of ${m} are ${m}, ${2 * m}, ${3 * m}…`, `The ${k}th multiple is ${k} × ${m} = ${m * k}.`);
  }),
  step("FRAC", 5, "A", "Add and subtract fractions with the same denominator", "Add and subtract fractions that share a denominator", ["AC9M5N03", "AC9M5N05"], (r, i) => {
    const d = of(r, [6, 8, 9, 10, 12]);
    const a = r(1, d - 3);
    const b = r(1, d - a - 1);
    return i % 2 === 0
      ? num(`${a}/${d} + ${b}/${d} = ?/${d}. What is the numerator?`, a + b, "The denominator stays the same; add the numerators.", `${a} + ${b} = ${a + b}, so the answer is ${a + b}/${d}.`)
      : num(`${a + b}/${d} − ${b}/${d} = ?/${d}. What is the numerator?`, a, "The denominator stays the same; subtract the numerators.", `${a + b} − ${b} = ${a}, so the answer is ${a}/${d}.`);
  }),
  step("DEC", 5, "B", "Percentages of an amount", "Find 10%, 25% and 50% of an amount", ["AC9M5N04"], (r) => {
    const p = of(r, [10, 25, 50]);
    const n = r(2, 20) * 20;
    const how = p === 50 ? "50% is one half" : p === 25 ? "25% is one quarter" : "10% is one tenth";
    return num(`What is ${p}% of ${n}?`, (n * p) / 100, `${how}.`, `${how}, so ${p}% of ${n} is ${n} ÷ ${100 / p} = ${(n * p) / 100}.`);
  }),
  step("MUL", 5, "B", "Larger multiplication and remainders", "Multiply by a two-digit number and interpret a remainder", ["AC9M5N06", "AC9M5N07"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(12, 49);
      const b = r(11, 19);
      return num(`${a} × ${b} = ?`, a * b, `Split ${b} into 10 and ${b - 10}.`, `${a} × 10 = ${a * 10} and ${a} × ${b - 10} = ${a * (b - 10)}; together ${a * b}.`);
    }
    const d = r(3, 9);
    const n = r(50, 199);
    return num(`${n} ÷ ${d}: what is the remainder?`, n % d, `Find the largest multiple of ${d} that is not more than ${n}.`, `${d} × ${Math.floor(n / d)} = ${d * Math.floor(n / d)}, and ${n} − ${d * Math.floor(n / d)} = ${n % d} left over.`);
  }),
  step("ALG", 5, "A", "Missing numbers in multiplication and division", "Find an unknown using the link between × and ÷", ["AC9M5A01", "AC9M5A02"], (r, i) => {
    const a = r(3, 12);
    const x = r(4, 12);
    return i % 2 === 0
      ? num(`□ × ${a} = ${a * x}. What number is □?`, x, `Undo the multiplication: divide ${a * x} by ${a}.`, `${a * x} ÷ ${a} = ${x}.`)
      : num(`${a * x} ÷ □ = ${a}. What number is □?`, x, `What times ${a} makes ${a * x}?`, `${a} × ${x} = ${a * x}, so □ = ${x}.`);
  }),
  step("MEAS", 5, "A", "Perimeter and area problems", "Solve perimeter and area problems for rectangles and squares", ["AC9M5M01", "AC9M5M02"], (r, i) => {
    if (i % 2 === 0) {
      const l = r(12, 30);
      const w = r(5, 11);
      return num(`A garden bed is ${l} m by ${w} m. What is its area in square metres?`, l * w, "Area of a rectangle is length × width.", `${l} × ${w} = ${l * w} square metres.`);
    }
    const s = r(6, 25);
    return num(`A square has a perimeter of ${4 * s} cm. How long is each side in cm?`, s, "A square has 4 equal sides.", `${4 * s} ÷ 4 = ${s} cm.`);
  }),
  step("TIME", 5, "A", "12-hour and 24-hour time", "Change between 12-hour and 24-hour time", ["AC9M5M03"], (r, i) => {
    const h = r(1, 11);
    return i % 2 === 0
      ? num(`In 24-hour time, what hour is ${h} pm? (For 3 pm you would type 15.)`, h + 12, "Add 12 to a pm hour.", `${h} + 12 = ${h + 12}, so ${h} pm is ${h + 12}:00.`)
      : num(`A train leaves at ${h + 12}:00. What hour is that in the afternoon or evening (pm)?`, h, "Take 12 from the hour.", `${h + 12} − 12 = ${h}, so it leaves at ${h} pm.`);
  }),

  // ── Year 6 ────────────────────────────────────────────────────────────────
  step("INT", 6, "A", "Numbers below zero", "Use negative numbers on a number line", ["AC9M6N01"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(1, 6);
      const b = a + r(1, 8);
      return num(`The temperature is ${a}°C and falls by ${b} degrees. What is the new temperature in °C?`, a - b, "Count back past zero on a number line.", `Falling ${a} reaches 0, then ${b - a} more goes to −${b - a}.`);
    }
    const n = r(2, 9);
    const k = r(1, 15);
    return num(`What number is ${k} more than −${n}?`, k - n, "Move to the right on the number line.", `−${n} + ${k} = ${k - n}.`);
  }),
  step("MUL", 6, "A", "Prime, composite and square numbers", "Recognise primes and square numbers", ["AC9M6N02"], (r, i) => {
    if (i % 2 === 0) {
      const p = of(r, [11, 13, 17, 19, 23, 29, 31]);
      const w = of(r, [[9, 15], [21, 27], [25, 33], [35, 39]] as const);
      const shown = i === 0 ? [w[0], p, w[1]] : [p, w[1], w[0]];
      return num(`Which of these is a prime number: ${shown.join(", ")}? Type it.`, p, "A prime has exactly two factors: 1 and itself.", `${w[0]} and ${w[1]} can each be divided by another number; ${p} can only be divided by 1 and ${p}.`);
    }
    const n = r(4, 12);
    return num(`What is ${n} squared?`, n * n, "Squaring means multiplying a number by itself.", `${n} × ${n} = ${n * n}.`);
  }),
  step("FRAC", 6, "A", "Add fractions with related denominators", "Add fractions where one denominator is a multiple of the other", ["AC9M6N03", "AC9M6N05"], (r) => {
    const b = of(r, [2, 3, 4, 5]);
    const k = of(r, [2, 3]);
    const x = r(1, b - 1);
    const y = r(1, k - 1);
    return num(`${x}/${b} + ${y}/${b * k} = ?/${b * k}. What is the numerator?`, x * k + y, `Change ${x}/${b} into a fraction with denominator ${b * k} first.`, `${x}/${b} = ${x * k}/${b * k}, and ${x * k}/${b * k} + ${y}/${b * k} = ${x * k + y}/${b * k}.`);
  }),
  step("DEC", 6, "A", "Decimal calculations", "Add decimals and multiply or divide them by 10 and 100", ["AC9M6N04", "AC9M6N06"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(12, 95);
      const b = r(11, 49);
      return num(`${a / 10} + ${b / 10} = ?`, (a + b) / 10, "Line up the decimal points.", `${a} tenths + ${b} tenths = ${a + b} tenths, which is ${(a + b) / 10}.`);
    }
    const x = r(101, 999);
    return i === 1
      ? num(`${x / 100} × 100 = ?`, x, "Each digit moves two places to the left.", `Multiplying by 100 moves each digit two places left: ${x}.`)
      : num(`${x} ÷ 10 = ?`, x / 10, "Each digit moves one place to the right.", `Dividing by 10 moves each digit one place right: ${x / 10}.`);
  }),
  step("DEC", 6, "B", "Fractions and percentages of amounts", "Find a fraction or percentage of an amount", ["AC9M6N07", "AC9M6N08"], (r, i) => {
    const n = r(2, 15) * 20;
    if (i % 2 === 0) {
      const p = of(r, [20, 30, 40, 75]);
      return num(`What is ${p}% of ${n}?`, (n * p) / 100, p === 75 ? "75% is three quarters." : "Find 10% first.", p === 75 ? `One quarter of ${n} is ${n / 4}; three quarters is ${(n * 3) / 4}.` : `10% of ${n} is ${n / 10}; ${p}% is ${p / 10} times that: ${(n * p) / 100}.`);
    }
    return num(`What is 3/4 of ${n}?`, (n * 3) / 4, "Find one quarter, then multiply by 3.", `${n} ÷ 4 = ${n / 4}, and ${n / 4} × 3 = ${(n * 3) / 4}.`);
  }),
  step("ALG", 6, "A", "Order of operations", "Use brackets and the order of operations", ["AC9M6A02", "AC9M6A01"], (r, i) => {
    const [a, b, c] = [r(2, 12), r(2, 9), r(2, 9)];
    return i % 2 === 0
      ? num(`${a} + ${b} × ${c} = ?`, a + b * c, "Multiply before you add.", `${b} × ${c} = ${b * c} first, then ${a} + ${b * c} = ${a + b * c}.`)
      : num(`(${a} + ${b}) × ${c} = ?`, (a + b) * c, "Work out the brackets first.", `${a} + ${b} = ${a + b} first, then ${a + b} × ${c} = ${(a + b) * c}.`);
  }),
  step("MEAS", 6, "A", "Converting metric units", "Convert between metric units, including decimals", ["AC9M6M01", "AC9M6M02"], (r, i) => {
    const k = r(1, 9);
    const q: [string, number, string][] = [
      [`How many metres is ${k}.5 km?`, k * 1000 + 500, "1 km is 1000 m."],
      [`How many kilograms is ${k * 1000 + 500} g?`, k + 0.5, "1000 g is 1 kg."],
      [`How many centimetres is ${k}.25 m?`, k * 100 + 25, "1 m is 100 cm."],
      [`How many litres is ${k * 1000 + 250} mL?`, k + 0.25, "1000 mL is 1 L."],
    ];
    const [text, answer, fact] = q[i % q.length];
    return num(text, answer, fact, `${fact} So the answer is ${answer}.`);
  }),
  step("ANG", 6, "A", "Angles on a line and at a point", "Find a missing angle on a straight line or around a point", ["AC9M6M04"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(25, 155);
      return num(`Two angles sit on a straight line. One is ${a}°. What is the other, in degrees?`, 180 - a, "Angles on a straight line add to 180°.", `180 − ${a} = ${180 - a}°.`);
    }
    const a = r(80, 150);
    const b = r(60, 120);
    return num(`Three angles meet at a point. Two of them are ${a}° and ${b}°. What is the third, in degrees?`, 360 - a - b, "Angles at a point add to 360°.", `360 − ${a} − ${b} = ${360 - a - b}°.`);
  }),

  // ── Year 7 ────────────────────────────────────────────────────────────────
  step("INT", 7, "A", "Adding and subtracting integers", "Add and subtract positive and negative integers", ["AC9M7N07"], (r, i) => {
    const a = r(2, 15);
    const b = r(2, 15);
    const q: [string, number, string][] = [
      [`−${a} + ${a + b} = ?`, b, `Start at −${a} and move ${a + b} to the right.`],
      [`${a} − ${a + b} = ?`, -b, `Start at ${a} and move ${a + b} to the left.`],
      [`−${a} − ${b} = ?`, -a - b, `Start at −${a} and move ${b} further left.`],
      [`${a} − (−${b}) = ?`, a + b, "Subtracting a negative is the same as adding."],
    ];
    const [text, answer, hint] = q[i % q.length];
    return num(text, answer, hint, `${hint} The answer is ${answer}.`);
  }),
  step("INT", 7, "B", "Squares, square roots and powers", "Find square roots of perfect squares and evaluate powers", ["AC9M7N01", "AC9M7N02", "AC9M7N03"], (r, i) => {
    if (i % 2 === 0) {
      const n = r(4, 15);
      return num(`What is the square root of ${n * n}?`, n, "Which number multiplied by itself gives this?", `${n} × ${n} = ${n * n}, so √${n * n} = ${n}.`);
    }
    const b = of(r, [2, 3, 10]);
    const k = r(2, b === 2 ? 6 : 4);
    return num(`What is ${b} to the power of ${k}?`, b ** k, `Multiply ${b} by itself ${k} times.`, `${Array(k).fill(b).join(" × ")} = ${b ** k}.`);
  }),
  step("FRAC", 7, "A", "Working with fractions, decimals and percentages", "Calculate with fractions, decimals and percentages", ["AC9M7N06", "AC9M7N05"], (r, i) => {
    if (i % 3 === 0) {
      const n = r(2, 20) * 20;
      const p = of(r, [15, 35, 45, 60]);
      return num(`What is ${p}% of ${n}?`, (n * p) / 100, "Find 10% and 5%, then build the percentage.", `10% of ${n} is ${n / 10} and 5% is ${n / 20}; ${p}% is ${(n * p) / 100}.`);
    }
    if (i % 3 === 1) {
      const a = r(2, 9);
      const b = r(2, 9);
      return num(`0.${a} × ${b} = ?`, (a * b) / 10, `Work out ${a} × ${b}, then make it ten times smaller.`, `${a} × ${b} = ${a * b}, so 0.${a} × ${b} = ${(a * b) / 10}.`);
    }
    const x = of(r, [1, 3]);
    const y = of(r, [1, 3]);
    return num(`${x}/4 + ${y}/8 = ?/8. What is the numerator?`, x * 2 + y, "Change the quarters into eighths.", `${x}/4 = ${x * 2}/8, and ${x * 2}/8 + ${y}/8 = ${x * 2 + y}/8.`);
  }),
  step("RATIO", 7, "A", "Sharing in a ratio", "Share an amount in a given ratio", ["AC9M7N08", "AC9M7M06"], (r) => {
    const a = r(1, 4);
    const b = a + r(1, 4);
    const k = r(3, 12);
    return num(`$${(a + b) * k} is shared between two people in the ratio ${a}:${b}. How many dollars is the larger share?`, b * k, `There are ${a} + ${b} = ${a + b} equal parts.`, `Each part is ${(a + b) * k} ÷ ${a + b} = ${k}. The larger share is ${b} parts: ${b} × ${k} = ${b * k}.`);
  }),
  step("ALG", 7, "A", "Substituting into expressions", "Evaluate an expression for a given value", ["AC9M7A01", "AC9M7A02"], (r, i) => {
    const a = r(2, 9);
    const b = r(1, 12);
    const x = r(b + 1, b + 9);
    return i % 2 === 0
      ? num(`If x = ${x}, what is ${a}x + ${b}?`, a * x + b, `${a}x means ${a} × x.`, `${a} × ${x} = ${a * x}, and ${a * x} + ${b} = ${a * x + b}.`)
      : num(`If x = ${x}, what is ${a}(x − ${b})?`, a * (x - b), "Work out the brackets first.", `${x} − ${b} = ${x - b}, and ${a} × ${x - b} = ${a * (x - b)}.`);
  }),
  step("ALG", 7, "B", "Solving one-step and two-step equations", "Solve a linear equation with a whole-number solution", ["AC9M7A03"], (r) => {
    const a = r(2, 9);
    const x = r(2, 12);
    const b = r(1, 20);
    return num(`Solve ${a}x + ${b} = ${a * x + b}. What is x?`, x, `Undo the + ${b} first, then undo the × ${a}.`, `${a * x + b} − ${b} = ${a * x}, and ${a * x} ÷ ${a} = ${x}. Check: ${a} × ${x} + ${b} = ${a * x + b}.`);
  }),
  step("MEAS", 7, "A", "Area of triangles and volume of prisms", "Find the area of a triangle and the volume of a rectangular prism", ["AC9M7M01", "AC9M7M02"], (r, i) => {
    if (i % 2 === 0) {
      const b = r(2, 12) * 2;
      const h = r(3, 15);
      return num(`A triangle has a base of ${b} cm and a height of ${h} cm. What is its area in square cm?`, (b * h) / 2, "Area of a triangle is half of base × height.", `${b} × ${h} = ${b * h}, and half of that is ${(b * h) / 2} square cm.`);
    }
    const [l, w, h] = [r(3, 12), r(2, 8), r(2, 6)];
    return num(`A box is ${l} cm long, ${w} cm wide and ${h} cm high. What is its volume in cubic cm?`, l * w * h, "Volume of a rectangular prism is length × width × height.", `${l} × ${w} × ${h} = ${l * w * h} cubic cm.`);
  }),
  step("ANG", 7, "A", "Angles in triangles and parallel lines", "Use the angle sum of a triangle and parallel-line angle rules", ["AC9M7M04", "AC9M7M05", "AC9M7SP02"], (r, i) => {
    if (i % 2 === 0) {
      const a = r(35, 85);
      const b = r(30, 60);
      return num(`Two angles of a triangle are ${a}° and ${b}°. What is the third angle, in degrees?`, 180 - a - b, "The angles of a triangle add to 180°.", `180 − ${a} − ${b} = ${180 - a - b}°.`);
    }
    const a = r(40, 140);
    return i === 1
      ? num(`Two parallel lines are cut by another line. One co-interior angle is ${a}°. What is the other, in degrees?`, 180 - a, "Co-interior angles add to 180°.", `180 − ${a} = ${180 - a}°.`)
      : num(`Two parallel lines are cut by another line. One alternate angle is ${a}°. What is the other, in degrees?`, a, "Alternate angles are equal.", `Alternate angles on parallel lines are equal, so it is ${a}°.`);
  }),
  step("DATA", 7, "A", "Mean, median and range", "Calculate the mean, median and range of a small data set", ["AC9M7ST01", "AC9M7ST02"], (r, i) => {
    const four = [r(2, 9), r(10, 15), r(16, 22), r(23, 30)];
    const sum4 = four.reduce((s, n) => s + n, 0);
    const fifth = 35 - (sum4 % 5);
    const data = [...four, fifth];
    const list = [data[2], data[4], data[0], data[3], data[1]].join(", ");
    const sum = sum4 + fifth;
    if (i % 3 === 0) return num(`Find the mean of: ${list}`, sum / 5, "Add them up, then divide by how many there are.", `The total is ${sum}, and ${sum} ÷ 5 = ${sum / 5}.`);
    if (i % 3 === 1) return num(`Find the median of: ${list}`, data[2], "Put them in order and take the middle one.", `In order: ${data.join(", ")}. The middle value is ${data[2]}.`);
    return num(`Find the range of: ${list}`, fifth - data[0], "Range is the largest minus the smallest.", `${fifth} − ${data[0]} = ${fifth - data[0]}.`);
  }),

  // ── Year 8 ────────────────────────────────────────────────────────────────
  step("INT", 8, "A", "Multiplying and dividing integers", "Multiply and divide positive and negative integers", ["AC9M8N04"], (r, i) => {
    const a = r(2, 12);
    const b = r(2, 12);
    const q: [string, number, string][] = [
      [`−${a} × ${b} = ?`, -a * b, "A negative times a positive is negative."],
      [`−${a} × −${b} = ?`, a * b, "A negative times a negative is positive."],
      [`−${a * b} ÷ ${a} = ?`, -b, "A negative divided by a positive is negative."],
      [`${a * b} ÷ −${b} = ?`, -a, "A positive divided by a negative is negative."],
    ];
    const [text, answer, rule] = q[i % q.length];
    return num(text, answer, rule, `${rule} ${a} and ${b} give ${a * b}, so the answer is ${answer}.`);
  }),
  step("INT", 8, "B", "Exponent laws", "Use the exponent laws for products, quotients and powers", ["AC9M8N02"], (r, i) => {
    const a = r(2, 7);
    const b = r(2, 6);
    const base = of(r, [2, 3, 5, 7]);
    const q: [string, number, string][] = [
      [`${base}^${a} × ${base}^${b} = ${base}^?  What is the exponent?`, a + b, "When multiplying powers of the same base, add the exponents."],
      [`(${base}^${a})^${b} = ${base}^?  What is the exponent?`, a * b, "For a power of a power, multiply the exponents."],
      [`${base}^${a + b} ÷ ${base}^${b} = ${base}^?  What is the exponent?`, a, "When dividing powers of the same base, subtract the exponents."],
      [`What is ${base}^0?`, 1, "Any non-zero number to the power 0 is 1."],
    ];
    const [text, answer, rule] = q[i % q.length];
    return num(text, answer, rule, `${rule} The answer is ${answer}.`);
  }),
  step("RATIO", 8, "A", "Rates and best buys", "Use a rate to compare and solve problems", ["AC9M8M05", "AC9M8M07", "AC9M8N05"], (r, i) => {
    if (i % 2 === 0) {
      const s = r(4, 11) * 10;
      const t = r(2, 5);
      return num(`A car travels ${s * t} km in ${t} hours. What is its average speed in km/h?`, s, "Speed is distance divided by time.", `${s * t} ÷ ${t} = ${s} km/h.`);
    }
    const unit = r(2, 9);
    const k = r(3, 6);
    const m = k + r(2, 6);
    return num(`${k} tickets cost $${unit * k}. At the same rate, how many dollars do ${m} tickets cost?`, unit * m, "Find the cost of one first.", `One ticket is ${unit * k} ÷ ${k} = $${unit}, so ${m} cost ${m} × ${unit} = $${unit * m}.`);
  }),
  step("ALG", 8, "A", "Expanding and factorising", "Expand brackets and take out a common factor", ["AC9M8A01"], (r, i) => {
    const a = r(2, 9);
    const b = r(2, 9);
    const q: [string, number, string][] = [
      [`Expand ${a}(x + ${b}). What is the constant term (the number without x)?`, a * b, `Multiply each term in the brackets by ${a}.`],
      [`Factorise ${a}x + ${a * b} = ${a}(x + ?). What is the missing number?`, b, `Divide each term by the common factor ${a}.`],
      [`Simplify ${a + b}x + ${a}x − ${b}x. What is the coefficient of x?`, 2 * a, "Collect like terms by adding and subtracting the coefficients."],
      [`Expand ${a}(${b}x − 1). What is the coefficient of x?`, a * b, `Multiply ${a} by each term inside the brackets.`],
    ];
    const [text, answer, hint] = q[i % q.length];
    return num(text, answer, hint, `${hint} The answer is ${answer}.`);
  }),
  step("LIN", 8, "A", "Linear equations and rules", "Solve linear equations and use the rule y = mx + c", ["AC9M8A02", "AC9M8A03", "AC9M8A04"], (r, i) => {
    const m = r(2, 8);
    const c = r(1, 12);
    const x = r(2, 10);
    const q: [string, number, string, string][] = [
      [`Solve ${m}x − ${c} = ${m * x - c}. What is x?`, x, `Add ${c} to both sides, then divide by ${m}.`, `${m * x - c} + ${c} = ${m * x}, and ${m * x} ÷ ${m} = ${x}.`],
      [`For y = ${m}x + ${c}, what is y when x = ${x}?`, m * x + c, "Substitute the value of x.", `${m} × ${x} + ${c} = ${m * x + c}.`],
      [`What is the gradient of the line y = ${m}x + ${c}?`, m, "In y = mx + c, m is the gradient.", `The number multiplying x is ${m}, so the gradient is ${m}.`],
      [`Where does the line y = ${m}x + ${c} cross the y-axis? Give the y-value.`, c, "The line crosses the y-axis where x = 0.", `When x = 0, y = ${c}.`],
    ];
    const [text, answer, hint, why] = q[i % q.length];
    return num(text, answer, hint, why);
  }),
  step("MEAS", 8, "A", "Circles", "Find the circumference and area of a circle", ["AC9M8M03", "AC9M8M01"], (r, i) => {
    const rad = r(2, 10);
    return i % 2 === 0
      ? num(`A circle has a radius of ${rad} cm. Using π = 3.14, what is its circumference in cm?`, 2 * 3.14 * rad, "Circumference = 2 × π × radius.", `2 × 3.14 × ${rad} = ${fx(2 * 3.14 * rad)} cm.`)
      : num(`A circle has a radius of ${rad} cm. Using π = 3.14, what is its area in square cm?`, 3.14 * rad * rad, "Area = π × radius × radius.", `3.14 × ${rad} × ${rad} = ${fx(3.14 * rad * rad)} square cm.`);
  }),
  step("PYTH", 8, "A", "Pythagoras' theorem", "Find a missing side of a right-angled triangle", ["AC9M8M06"], (r, i) => {
    const [a, b, c] = of(r, TRIPLES);
    return i % 2 === 0
      ? num(`A right-angled triangle has shorter sides of ${a} cm and ${b} cm. How long is the hypotenuse, in cm?`, c, "a² + b² = c², where c is the hypotenuse.", `${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}, and √${c * c} = ${c}.`)
      : num(`A right-angled triangle has a hypotenuse of ${c} cm and one shorter side of ${a} cm. How long is the other side, in cm?`, b, "Subtract: c² − a² = b².", `${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}, and √${b * b} = ${b}.`);
  }),
  step("CHANCE", 8, "A", "Probability and complementary events", "Find a probability and the probability of its complement", ["AC9M8P01", "AC9M8P02"], (r, i) => {
    if (i % 2 === 0) {
      const p = r(1, 9);
      return num(`The probability of rain tomorrow is 0.${p}. What is the probability that it does not rain?`, 1 - p / 10, "An event and its complement have probabilities that add to 1.", `1 − 0.${p} = ${fx(1 - p / 10)}.`);
    }
    const red = r(1, 6);
    const blue = r(1, 6);
    return num(`A bag holds ${red} red and ${blue} blue counters. One is taken at random. What is the probability it is red? (Type a fraction such as 3/8, or a decimal.)`, red / (red + blue), "Probability = favourable outcomes ÷ total outcomes.", `There are ${red} red out of ${red + blue} counters: ${red}/${red + blue}.`);
  }),

  // ── Year 9 ────────────────────────────────────────────────────────────────
  step("INT", 9, "A", "Integer exponents and scientific notation", "Use exponent laws with integer exponents and read scientific notation", ["AC9M9A01", "AC9M9M02"], (r, i) => {
    if (i % 2 === 0) {
      const m = r(11, 99) / 10;
      const k = r(2, 5);
      return num(`Write ${m} × 10^${k} as an ordinary number.`, Math.round(m * 10 ** k), `Multiplying by 10^${k} moves each digit ${k} places to the left.`, `${m} × ${10 ** k} = ${Math.round(m * 10 ** k)}.`);
    }
    const [a, b, c] = [r(2, 6), r(2, 6), r(5, 12)];
    return num(`Simplify x^${a} × x^${b} ÷ x^${c} = x^?  What is the exponent?`, a + b - c, "Add exponents when multiplying, subtract when dividing.", `${a} + ${b} − ${c} = ${a + b - c}.`);
  }),
  step("ALG", 9, "A", "Binomial products and monic quadratics", "Expand (x + a)(x + b) and factorise monic quadratics", ["AC9M9A02"], (r, i) => {
    const a = r(1, 7);
    const b = r(2, 8);
    const q: [string, number, string][] = [
      [`Expand (x + ${a})(x + ${b}). What is the coefficient of x?`, a + b, "The x terms come from x × the second number and the first number × x."],
      [`Expand (x + ${a})(x + ${b}). What is the constant term?`, a * b, "The constant comes from multiplying the two numbers."],
      [`x² + ${a + b}x + ${a * b} = (x + ${a})(x + ?). What is the missing number?`, b, `Find two numbers that add to ${a + b} and multiply to ${a * b}.`],
      [`Expand (x + ${a})². What is the coefficient of x?`, 2 * a, "(x + a)² = x² + 2ax + a²."],
    ];
    const [text, answer, hint] = q[i % q.length];
    return num(text, answer, hint, `${hint} The answer is ${answer}.`);
  }),
  step("LIN", 9, "A", "Gradient, midpoint and distance", "Find the gradient, midpoint and length of a line segment", ["AC9M9A03"], (r, i) => {
    const [x1, y1] = [r(0, 4), r(0, 5)];
    if (i % 3 === 0) {
      const m = r(1, 4);
      const run = r(1, 4);
      return num(`What is the gradient of the line through (${x1}, ${y1}) and (${x1 + run}, ${y1 + m * run})?`, m, "Gradient = rise ÷ run.", `Rise = ${m * run}, run = ${run}, so the gradient is ${m * run} ÷ ${run} = ${m}.`);
    }
    if (i % 3 === 1) {
      const dx = r(1, 5) * 2;
      return num(`What is the x-coordinate of the midpoint of (${x1}, ${y1}) and (${x1 + dx}, ${y1 + 4})?`, x1 + dx / 2, "Average the two x-coordinates.", `(${x1} + ${x1 + dx}) ÷ 2 = ${x1 + dx / 2}.`);
    }
    const [a, b, c] = of(r, TRIPLES);
    return num(`What is the distance between (${x1}, ${y1}) and (${x1 + a}, ${y1 + b})?`, c, "Use Pythagoras' theorem on the horizontal and vertical distances.", `The horizontal distance is ${a} and the vertical is ${b}: √(${a * a} + ${b * b}) = √${c * c} = ${c}.`);
  }),
  step("QUAD", 9, "A", "Quadratic equations and graphs", "Solve simple quadratic equations and evaluate quadratic rules", ["AC9M9A04", "AC9M9A05"], (r, i) => {
    if (i % 3 === 0) {
      const n = r(3, 12);
      return num(`Solve x² = ${n * n}. What is the positive solution?`, n, "Take the square root of both sides.", `√${n * n} = ${n} (the other solution is −${n}).`);
    }
    if (i % 3 === 1) {
      const c = r(1, 9);
      const x = r(2, 7);
      return num(`For y = x² − ${c}, what is y when x = ${x}?`, x * x - c, "Square x first, then subtract.", `${x}² = ${x * x}, and ${x * x} − ${c} = ${x * x - c}.`);
    }
    const p = r(1, 5);
    const q = p + r(1, 5);
    return num(`Solve x² − ${p + q}x + ${p * q} = 0. What is the larger solution?`, q, `Find two numbers that add to ${p + q} and multiply to ${p * q}.`, `x² − ${p + q}x + ${p * q} = (x − ${p})(x − ${q}), so x = ${p} or x = ${q}. The larger is ${q}.`);
  }),
  step("MEAS", 9, "A", "Volume and surface area of prisms and cylinders", "Find the volume and surface area of right prisms and cylinders", ["AC9M9M01"], (r, i) => {
    if (i % 2 === 0) {
      const rad = r(2, 6);
      const h = r(3, 10);
      return num(`A cylinder has radius ${rad} cm and height ${h} cm. Using π = 3.14, what is its volume in cubic cm?`, 3.14 * rad * rad * h, "Volume = π × r² × h.", `3.14 × ${rad}² × ${h} = 3.14 × ${rad * rad} × ${h} = ${fx(3.14 * rad * rad * h)} cubic cm.`);
    }
    const [l, w, h] = [r(3, 10), r(2, 7), r(2, 6)];
    return num(`A rectangular prism is ${l} cm by ${w} cm by ${h} cm. What is its total surface area in square cm?`, 2 * (l * w + l * h + w * h), "Add the areas of the three different faces, then double.", `${l}×${w} + ${l}×${h} + ${w}×${h} = ${l * w + l * h + w * h}; doubled is ${2 * (l * w + l * h + w * h)} square cm.`);
  }),
  step("PYTH", 9, "A", "Trigonometric ratios and similar triangles", "Use sine, cosine and tangent as ratios of sides, and scale similar triangles", ["AC9M9M03", "AC9M9SP01", "AC9M9SP02"], (r, i) => {
    const [a, b, c] = of(r, [[3, 4, 5], [6, 8, 10], [9, 12, 15]] as const);
    const q: [string, number, string, string][] = [
      [`In a right-angled triangle, the side opposite angle θ is ${a} and the hypotenuse is ${c}. What is sin θ as a decimal?`, a / c, "sin θ = opposite ÷ hypotenuse.", `${a} ÷ ${c} = ${fx(a / c)}.`],
      [`In a right-angled triangle, the side adjacent to angle θ is ${b} and the hypotenuse is ${c}. What is cos θ as a decimal?`, b / c, "cos θ = adjacent ÷ hypotenuse.", `${b} ÷ ${c} = ${fx(b / c)}.`],
      [`In a right-angled triangle, the side opposite angle θ is ${a} and the adjacent side is ${b}. What is tan θ as a decimal?`, a / b, "tan θ = opposite ÷ adjacent.", `${a} ÷ ${b} = ${fx(a / b)}.`],
      [`A triangle with sides ${a}, ${b} and ${c} is enlarged by a scale factor of ${i + 2}. How long is its longest side now?`, c * (i + 2), "Every side is multiplied by the scale factor.", `${c} × ${i + 2} = ${c * (i + 2)}.`],
    ];
    const [text, answer, hint, why] = q[i % q.length];
    return num(text, answer, hint, why);
  }),
  step("RATIO", 9, "A", "Direct proportion", "Solve problems where one quantity is directly proportional to another", ["AC9M9M05", "AC9M9M04"], (r) => {
    const k = r(2, 9);
    const x1 = r(2, 8);
    const x2 = x1 + r(1, 8);
    return num(`y is directly proportional to x. When x = ${x1}, y = ${k * x1}. What is y when x = ${x2}?`, k * x2, "Find the constant: y ÷ x.", `${k * x1} ÷ ${x1} = ${k}, so y = ${k}x. When x = ${x2}, y = ${k * x2}.`);
  }),
  step("CHANCE", 9, "A", "Two-step chance experiments", "List outcomes of two-step experiments and use relative frequency", ["AC9M9P01", "AC9M9P02", "AC9M9P03"], (r, i) => {
    const fixed: [string, number, string, string][] = [
      ["Two coins are tossed. How many different outcomes are there (HT and TH count separately)?", 4, "List them: first coin, then second coin.", "HH, HT, TH, TT: 4 outcomes."],
      ["Two coins are tossed. What is the probability of two heads, as a decimal?", 0.25, "How many of the 4 outcomes are HH?", "1 of the 4 equally likely outcomes is HH: 1 ÷ 4 = 0.25."],
      ["Two ordinary dice are rolled. How many outcomes are there?", 36, "Each of the 6 results on one dice pairs with 6 on the other.", "6 × 6 = 36 outcomes."],
    ];
    if (i < 3) return num(...fixed[(i + r(0, 2)) % 3]);
    const n = of(r, [20, 50, 100]);
    const a = Math.round((n * r(2, 8)) / 10);
    return num(`A drawing pin lands point-up ${a} times in ${n} throws. What is the relative frequency of point-up, as a decimal?`, a / n, "Relative frequency = times it happened ÷ number of trials.", `${a} ÷ ${n} = ${fx(a / n)}.`);
  }),

  // ── Year 10 ───────────────────────────────────────────────────────────────
  step("ALG", 10, "A", "Expanding, factorising and solving", "Expand and factorise expressions and solve factorised equations", ["AC9M10A01"], (r, i) => {
    const [a, b, c] = [r(2, 5), r(1, 7), r(1, 6)];
    const q: [string, number, string, string][] = [
      [`Expand (${a}x + ${b})(x + ${c}). What is the coefficient of x?`, a * c + b, "Multiply every term in the first bracket by every term in the second.", `The x terms are ${a}x × ${c} = ${a * c}x and ${b} × x = ${b}x, giving ${a * c + b}x.`],
      [`Solve (x − ${b + c})(x + ${c}) = 0. What is the positive solution?`, b + c, "A product is zero when one of its factors is zero.", `x − ${b + c} = 0 gives x = ${b + c}; x + ${c} = 0 gives x = −${c}. The positive one is ${b + c}.`],
      [`Simplify (${a}x^${c + 1})². What is the coefficient?`, a * a, "Square the number and double the exponent.", `${a}² = ${a * a}, so the result is ${a * a}x^${2 * (c + 1)}.`],
      [`Factorise x² − ${b * b} = (x − ${b})(x + ?). What is the missing number?`, b, "This is a difference of two squares.", `x² − ${b * b} = (x − ${b})(x + ${b}).`],
    ];
    const [text, answer, hint, why] = q[i % q.length];
    return num(text, answer, hint, why);
  }),
  step("LIN", 10, "A", "Simultaneous equations and inequalities", "Solve a pair of linear equations and a linear inequality", ["AC9M10A02"], (r, i) => {
    if (i % 2 === 0) {
      const y = r(1, 9);
      const x = y + r(1, 9);
      return num(`Solve the pair: x + y = ${x + y} and x − y = ${x - y}. What is x?`, x, "Add the two equations to remove y.", `Adding gives 2x = ${2 * x}, so x = ${x} (and y = ${y}).`);
    }
    const a = r(2, 6);
    const k = r(2, 9);
    const b = r(1, 12);
    return num(`Solve ${a}x + ${b} > ${a * k + b}. The answer is x > ?`, k, `Subtract ${b} from both sides, then divide by ${a}.`, `${a}x > ${a * k}, so x > ${k}.`);
  }),
  step("QUAD", 10, "A", "Exponential growth and compound interest", "Evaluate exponential rules and compound interest", ["AC9M10A03", "AC9M10A04"], (r, i) => {
    if (i % 2 === 0) {
      const p = of(r, [1000, 2000, 5000]);
      const rate = of(r, [5, 10, 20]);
      const amount = p * (1 + rate / 100) ** 2;
      return num(`$${p} is invested at ${rate}% per year, compounded yearly. How many dollars is it worth after 2 years?`, amount, `Multiply by ${1 + rate / 100} for each year.`, `${p} × ${1 + rate / 100} × ${1 + rate / 100} = ${fx(amount)}.`);
    }
    const a = r(2, 6);
    const x = r(2, 4);
    return num(`For y = ${a} × 3^x, what is y when x = ${x}?`, a * 3 ** x, "Work out the power first.", `3^${x} = ${3 ** x}, and ${a} × ${3 ** x} = ${a * 3 ** x}.`);
  }),
  step("MEAS", 10, "A", "Composite solids", "Find the volume and surface area of composite objects", ["AC9M10M01"], (r, i) => {
    if (i % 2 === 0) {
      const [l, w, h] = [r(5, 12), r(4, 9), r(3, 8)];
      const s = r(2, 3);
      return num(`A solid is a ${l} cm by ${w} cm by ${h} cm rectangular prism with a cube of side ${s} cm glued on top. What is its total volume in cubic cm?`, l * w * h + s ** 3, "Find each volume, then add.", `Prism: ${l} × ${w} × ${h} = ${l * w * h}. Cube: ${s}³ = ${s ** 3}. Total: ${l * w * h + s ** 3} cubic cm.`);
    }
    const rad = r(2, 5);
    const h = r(4, 10);
    const sa = 2 * 3.14 * rad * rad + 2 * 3.14 * rad * h;
    return num(`A closed cylinder has radius ${rad} cm and height ${h} cm. Using π = 3.14, what is its total surface area in square cm?`, sa, "Two circles plus the curved surface: 2πr² + 2πrh.", `2 × 3.14 × ${rad * rad} = ${fx(2 * 3.14 * rad * rad)} and 2 × 3.14 × ${rad} × ${h} = ${fx(2 * 3.14 * rad * h)}; together ${fx(sa)} square cm.`);
  }),
  step("PYTH", 10, "A", "Right-triangle problems", "Solve practical problems with Pythagoras' theorem and trigonometry", ["AC9M10M03"], (r, i) => {
    const [a, b, c] = of(r, TRIPLES);
    const d = r(4, 30);
    const q: [string, number, string, string][] = [
      [`A ${c} m ladder leans against a wall with its foot ${a} m from the wall. How many metres up the wall does it reach?`, b, "The ladder is the hypotenuse.", `${c}² − ${a}² = ${c * c - a * a}, and √${b * b} = ${b} m.`],
      [`From a point ${d} m from the base of a tower, the angle of elevation of the top is 45°. How tall is the tower, in metres? (tan 45° = 1)`, d, "height = distance × tan(angle).", `${d} × tan 45° = ${d} × 1 = ${d} m.`],
      [`A ramp is ${2 * d} m long and rises at 30° to the ground. How many metres high is its top? (sin 30° = 0.5)`, d, "height = hypotenuse × sin(angle).", `${2 * d} × 0.5 = ${d} m.`],
      [`A ship sails ${a} km east then ${b} km north. How many km is it from where it started?`, c, "East and north are at right angles.", `√(${a}² + ${b}²) = √${c * c} = ${c} km.`],
    ];
    const [text, answer, hint, why] = q[i % q.length];
    return num(text, answer, hint, why);
  }),
  step("DATA", 10, "A", "Quartiles and comparing spread", "Find the median, quartiles and interquartile range", ["AC9M10ST02", "AC9M10ST01"], (r, i) => {
    const data: number[] = [r(2, 9)];
    for (let k = 1; k < 7; k++) data.push(data[k - 1] + r(1, 6));
    const list = data.join(", ");
    if (i % 3 === 0) return num(`For the ordered data ${list}, what is the interquartile range?`, data[5] - data[1], "IQR = upper quartile − lower quartile.", `The median is ${data[3]}. The lower half ${data.slice(0, 3).join(", ")} has median ${data[1]}; the upper half ${data.slice(4).join(", ")} has median ${data[5]}. IQR = ${data[5]} − ${data[1]} = ${data[5] - data[1]}.`);
    if (i % 3 === 1) return num(`For the ordered data ${list}, what is the median?`, data[3], "The median is the middle value.", `There are 7 values, so the 4th one is the median: ${data[3]}.`);
    return num(`For the ordered data ${list}, what is the upper quartile?`, data[5], "The upper quartile is the median of the upper half.", `The upper half is ${data.slice(4).join(", ")}; its middle value is ${data[5]}.`);
  }),
  step("CHANCE", 10, "A", "Conditional probability", "Find probabilities with a condition and without replacement", ["AC9M10P01", "AC9M10P02"], (r, i) => {
    if (i % 2 === 0) {
      const sport = of(r, [10, 20, 25]);
      const both = (sport * of(r, [2, 4, 6])) / 10;
      return num(`In a class, ${sport} students play sport, and ${both} of those also play music. A student who plays sport is chosen at random. What is the probability they also play music, as a decimal?`, both / sport, "Only count the students who play sport.", `${both} of the ${sport} sport players play music: ${both} ÷ ${sport} = ${fx(both / sport)}.`);
    }
    const red = r(2, 4);
    const blue = r(1, 3);
    const n = red + blue;
    return num(`A bag holds ${red} red and ${blue} blue counters. Two are taken without replacement. What is the probability both are red? (Type a fraction such as 3/10, or a decimal.)`, (red / n) * ((red - 1) / (n - 1)), "After one red is taken there is one fewer red and one fewer counter.", `${red}/${n} × ${red - 1}/${n - 1} = ${red * (red - 1)}/${n * (n - 1)}.`);
  }),
  step("RATIO", 10, "A", "Scale and similarity", "Use scale factors for lengths and areas", ["AC9M10M05", "AC9M10SP01"], (r, i) => {
    if (i % 2 === 0) {
      const k = of(r, [1000, 5000, 20000]);
      const d = r(2, 9);
      return num(`A map has a scale of 1:${k}. Two points are ${d} cm apart on the map. How many metres apart are they really?`, (d * k) / 100, "Multiply by the scale, then change centimetres to metres.", `${d} × ${k} = ${d * k} cm, and ${d * k} ÷ 100 = ${(d * k) / 100} m.`);
    }
    const k = r(2, 6);
    return num(`Every length of a shape is multiplied by ${k}. By what number is its area multiplied?`, k * k, "Area is multiplied by the square of the scale factor.", `${k}² = ${k * k}.`);
  }),
];
