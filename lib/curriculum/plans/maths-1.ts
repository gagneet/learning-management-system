// @featuretrace:lesson-plans — Year 1 Mathematics lesson plans (LP-6), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: MATHS_1_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/maths.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// Concrete → pictorial → abstract: worked example 1 uses objects, 2 a drawing, 3 numbers only. Every calculation's
// answer carries its number sentence ("13 (8 + 5 = 13)"); the content test re-does every sentence. Prompts never repeat
// a Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-6-content-year-1.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 30-minute Year 1 lesson. */
const MINUTES = { warmUp: 5, teach: 8, guided: 6, independent: 8, check: 3 };

export const MATHS_1_PLANS: Record<string, LessonPlan> = {
  "MA-PV-1A": {
    version: 1,
    objective: "I can say the number just before and just after any number up to 120.",
    successCriteria: ["I can find a number on the 120 chart.", "I can say one more and one less.", "I know what happens after a number that ends in 9."],
    vocabulary: [
      { word: "just after", meaning: "one more; the next number when we count" },
      { word: "just before", meaning: "one less; the number we say first" },
      { word: "120 chart", meaning: "a chart with the numbers 1 to 120 in rows of ten" },
    ],
    warmUp: {
      title: "Count on and back to 20",
      steps: [
        "Revise counting to 20 from Foundation. Count together from 7 to 20, then back from 20 to 11.",
        "Call out a number under 20. Students show the next number with their fingers or on a whiteboard.",
      ],
      items: [q("What comes after 13?", "14 (13 + 1 = 14)"), q("What comes before 18?", "17 (18 − 1 = 17)")],
    },
    teach: {
      explain:
        "Just after means one more: we move one step forward when we count. Just before means one less: we move one step back. On the 120 chart, just after is one square to the right and just before is one square to the left. When a number ends in 9, one more makes a new ten: 39 goes to 40.",
      workedExamples: [
        {
          problem: "On the 120 chart, put a counter on 46. What number is just after it?",
          steps: ["Find 46 and put the counter on it.", "Move the counter one square to the right.", "The counter is on 47."],
          answer: "47 (46 + 1 = 47)",
        },
        {
          problem: "Draw a number line from 95 to 105. What number is just before 100?",
          steps: ["Draw the line and write 95, 96, 97 … up to 105.", "Find 100 and jump one step back.", "We land on 99."],
          answer: "99 (100 − 1 = 99)",
        },
        {
          problem: "Say the number just after 109.",
          steps: ["109 ends in 9.", "One more makes the ones go to 0 and the tens go up by one.", "One hundred and nine, one hundred and ten."],
          answer: "110 (109 + 1 = 110)",
        },
      ],
    },
    guided: {
      title: "Together on whiteboards",
      steps: ["Read each number aloud together.", "Students write the answer, then hold up their board.", "Check on the 120 chart."],
      items: [q("Just after 59", "60 (59 + 1 = 60)"), q("Just before 80", "79 (80 − 1 = 79)"), q("Just after 99", "100 (99 + 1 = 100)"), q("Just before 111", "110 (111 − 1 = 110)")],
    },
    independent: {
      title: "On your own",
      steps: ["Write the number just before or just after.", "Use the 120 chart if you need it."],
      items: [
        q("Just after 27", "28 (27 + 1 = 28)"),
        q("Just before 41", "40 (41 − 1 = 40)"),
        q("Just after 69", "70 (69 + 1 = 70)"),
        q("Just before 90", "89 (90 − 1 = 89)"),
        q("Just after 104", "105 (104 + 1 = 105)"),
        q("Just before 117", "116 (117 − 1 = 116)"),
        q("Just after 119", "120 (119 + 1 = 120)"),
        q("Put these in order, smallest first: 102, 98, 120", "Smallest first: 98, 102, 120"),
      ],
    },
    fastFinisher: {
      title: "Mystery number",
      steps: ["Solve the mystery number.", "Make up a mystery number for a friend."],
      items: [q("I am one more than 115 and one less than 117. What number am I?", "116 (115 + 1 = 116, 117 − 1 = 116)")],
    },
    support:
      "Use the 120 chart and a counter. Just after means move the counter one square right; just before means one square left. At the end of a row, go to the start of the next row. Keep to numbers below 50 until they are sure, then move on.",
    resources: ["A 120 chart for each student", "Counters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-PV-1B": {
    version: 1,
    objective: "I can split a two-digit number into tens and ones.",
    successCriteria: ["I can make a number with bundles of ten and loose ones.", "I can say how many tens and how many ones.", "I can split a number in more than one way."],
    vocabulary: [
      { word: "ten", meaning: "a bundle of 10 ones" },
      { word: "ones", meaning: "single things that are not in a bundle" },
      { word: "split", meaning: "break a number into parts" },
    ],
    warmUp: {
      title: "Before and after",
      steps: ["Revise the last lesson: call out numbers to 120 and ask for the number just before and just after.", "Count in tens together from 10 to 100."],
      items: [q("Just after 49", "50 (49 + 1 = 50)"), q("Just before 70", "69 (70 − 1 = 69)")],
    },
    teach: {
      explain:
        "In a two-digit number, the first digit tells us how many tens and the second digit tells us how many ones. We can show tens as bundles of ten sticks. We can also undo a bundle to get 10 ones, so a number can be split in more than one way.",
      workedExamples: [
        {
          problem: "Make 34 with paddle pop sticks.",
          steps: ["Bundle 10 sticks with a rubber band. Make 3 bundles.", "Put 4 loose sticks next to them.", "3 bundles of ten and 4 ones make 34."],
          answer: "34 (3 × 10 + 4 = 34)",
        },
        {
          problem: "Draw 52 as tens and ones.",
          steps: ["Draw 5 long lines, one for each ten.", "Draw 2 dots for the ones.", "Count the lines in tens: 10, 20, 30, 40, 50. Then 51, 52."],
          answer: "5 tens and 2 ones (5 × 10 + 2 = 52)",
        },
        {
          problem: "68 is 6 tens and 8 ones. Split it another way: 5 tens and how many ones?",
          steps: ["Undo one ten. It becomes 10 ones.", "Now there are 5 tens and 8 + 10 = 18 ones."],
          answer: "18 (50 + 18 = 68)",
        },
      ],
    },
    guided: {
      title: "Together with sticks and whiteboards",
      steps: ["Build each number with sticks together.", "Write the tens and ones on the whiteboard."],
      items: [
        q("How many tens in 73?", "7 (7 × 10 + 3 = 73)"),
        q("2 tens and 9 ones", "29 (20 + 9 = 29)"),
        q("How many ones in 85?", "5 (80 + 5 = 85)"),
        q("6 tens and no ones", "60 (6 × 10 = 60)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one. Draw lines and dots if it helps."],
      items: [
        q("How many tens in 41?", "4 (4 × 10 + 1 = 41)"),
        q("How many ones in 56?", "6 (50 + 6 = 56)"),
        q("3 tens and 8 ones", "38 (30 + 8 = 38)"),
        q("9 tens and 1 one", "91 (90 + 1 = 91)"),
        q("47 is 40 and what?", "7 (40 + 7 = 47)"),
        q("47 is 30 and what?", "17 (30 + 17 = 47)"),
        q("1 ten and 15 ones make what number?", "25 (10 + 15 = 25)"),
        q("Which is more: 6 tens or 59 ones?", "6 tens (6 × 10 = 60, and 60 is more than 59)"),
      ],
    },
    fastFinisher: {
      title: "Three ways",
      steps: ["Find three ways to split 35 into tens and ones.", "Draw each way."],
      items: [q("35 is 3 tens and ? ones, 2 tens and ? ones, 1 ten and ? ones", "5, 15 and 25 (30 + 5 = 35, 20 + 15 = 35, 10 + 25 = 35)")],
    },
    support:
      "Go back to the sticks. Let the student bundle the tens themselves and count the bundles in tens (10, 20, 30 …), then count on the loose ones. Keep numbers below 50 until they can say the tens and ones without counting every stick.",
    resources: ["Paddle pop sticks and rubber bands (or bundling straws)", "MAB tens and ones blocks", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ADD-1A": {
    version: 1,
    objective: "I can add and take away numbers up to 20.",
    successCriteria: ["I can make ten to help me add.", "I can count on from the bigger number.", "I can use an adding fact to take away."],
    vocabulary: [
      { word: "add", meaning: "put together to find how many altogether" },
      { word: "take away", meaning: "remove some and find how many are left" },
      { word: "make ten", meaning: "fill a ten frame first, then add what is left over" },
    ],
    warmUp: {
      title: "Friends of ten",
      steps: [
        "Revise parts of a number from Foundation: show a ten frame with some counters. How many more make 10?",
        "Say the pairs together: 1 and 9, 2 and 8, 3 and 7, 4 and 6, 5 and 5.",
      ],
      items: [q("7 and what make 10?", "3 (7 + 3 = 10)"), q("4 and what make 10?", "6 (4 + 6 = 10)")],
    },
    teach: {
      explain:
        "To add, start with the bigger number and count on, or make ten first: fill up to 10, then add what is left. To take away, think of the adding fact: for 15 − 7, ask '7 and what make 15?'",
      workedExamples: [
        {
          problem: "Use a ten frame and counters to add 8 and 5.",
          steps: ["Put 8 counters on the ten frame.", "Move 2 of the 5 counters into the empty spaces. Now the frame is full: 10.", "3 counters are left over. 10 and 3 is 13."],
          answer: "13 (8 + 2 + 3 = 13)",
        },
        {
          problem: "Draw a number line to add 6 and 7.",
          steps: ["Start at 7, the bigger number.", "Draw 6 jumps of one: 8, 9, 10, 11, 12, 13."],
          answer: "13 (7 + 6 = 13)",
        },
        {
          problem: "Work out 15 − 7 by thinking of adding.",
          steps: ["Ask: 7 and what make 15?", "7 + 3 = 10, then 10 + 5 = 15.", "3 + 5 = 8, so 7 and 8 make 15."],
          answer: "8 (7 + 8 = 15, so 15 − 7 = 8)",
        },
      ],
    },
    guided: {
      title: "Together with ten frames",
      steps: ["Do each one together with two ten frames.", "Say the number sentence out loud."],
      items: [q("Add 9 and 4.", "13 (9 + 1 + 3 = 13)"), q("Add 6 and 8.", "14 (8 + 2 + 4 = 14)"), q("Take 5 from 12.", "7 (5 + 7 = 12)"), q("Take 9 from 17.", "8 (9 + 8 = 17)")],
    },
    independent: {
      title: "On your own",
      steps: ["Write the answer and the number sentence.", "Use counters or a number line if you need them."],
      items: [
        q("Add 7 and 5.", "12 (7 + 3 + 2 = 12)"),
        q("Add 4 and 9.", "13 (9 + 4 = 13)"),
        q("Add 8 and 8.", "16 (8 + 8 = 16)"),
        q("Take 6 from 14.", "8 (6 + 8 = 14)"),
        q("Take 8 from 13.", "5 (8 + 5 = 13)"),
        q("Take 9 from 18.", "9 (9 + 9 = 18)"),
        q("Lily has 11 shells. She finds 6 more at the beach. How many shells does she have now?", "17 (11 + 6 = 17)"),
        q("There are 16 ducks on the pond. 7 swim away. How many are left?", "9 (16 − 7 = 9)"),
      ],
    },
    fastFinisher: {
      title: "Fact family",
      steps: ["Write four number sentences using only 6, 9 and 15.", "Make a fact family of your own."],
      items: [q("Use 6, 9 and 15.", "6 + 9 = 15, 9 + 6 = 15, 15 − 6 = 9, 15 − 9 = 6")],
    },
    support:
      "Use one ten frame for each number and push them together. If counting on is slow, practise the friends of ten (6 and 4, 7 and 3, 8 and 2, 9 and 1) with counters first, then use them to make ten.",
    resources: ["Two ten frames for each student", "Counters", "A number line to 20", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-1A": {
    version: 1,
    objective: "I can count equal groups by skip counting in 2s, 5s and 10s.",
    successCriteria: ["I can make equal groups.", "I can skip count in 2s, 5s and 10s.", "I can say how many altogether."],
    vocabulary: [
      { word: "equal groups", meaning: "groups that each have the same number" },
      { word: "skip count", meaning: "count in jumps, like 2, 4, 6" },
      { word: "altogether", meaning: "the total of all the groups" },
    ],
    warmUp: {
      title: "Share it fairly",
      steps: [
        "Revise sharing from Foundation: share 6 counters between 2 plates, one at a time.",
        "Ask: are the groups equal? How many on each plate?",
      ],
      items: [q("Share 6 counters between 2 plates. How many on each plate?", "3 (3 + 3 = 6)"), q("Share 8 counters between 2 plates.", "4 (4 + 4 = 8)")],
    },
    teach: {
      explain:
        "Equal groups have the same number in each group. To find how many altogether, skip count: count in 2s, 5s or 10s, one jump for each group. Touch each group as you say the number.",
      workedExamples: [
        {
          problem: "Put 2 counters on each of 4 plates. How many counters altogether?",
          steps: ["Make 4 groups with 2 counters in each.", "Touch each plate and count in 2s: 2, 4, 6, 8."],
          answer: "8 (2 + 2 + 2 + 2 = 8)",
        },
        {
          problem: "Draw 3 hands. How many fingers altogether?",
          steps: ["Each hand has 5 fingers.", "Point to each hand and count in 5s: 5, 10, 15."],
          answer: "15 (5 + 5 + 5 = 15)",
        },
        {
          problem: "How many is 6 groups of 10?",
          steps: ["Count in 10s, one ten for each group.", "10, 20, 30, 40, 50, 60."],
          answer: "60 (10 + 10 + 10 + 10 + 10 + 10 = 60)",
        },
      ],
    },
    guided: {
      title: "Together with counters",
      steps: ["Make each set of groups with counters.", "Skip count together, touching each group."],
      items: [
        q("5 groups of 2", "10 (2 + 2 + 2 + 2 + 2 = 10)"),
        q("2 groups of 5", "10 (5 + 5 = 10)"),
        q("4 groups of 10", "40 (10 + 10 + 10 + 10 = 40)"),
        q("An emu has 2 legs. How many legs do 3 emus have?", "6 (2 + 2 + 2 = 6)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Draw the groups, then skip count.", "Write how many altogether."],
      items: [
        q("3 groups of 2", "6 (2 + 2 + 2 = 6)"),
        q("6 groups of 2", "12 (2 + 2 + 2 + 2 + 2 + 2 = 12)"),
        q("4 groups of 5", "20 (5 + 5 + 5 + 5 = 20)"),
        q("5 groups of 5", "25 (5 + 5 + 5 + 5 + 5 = 25)"),
        q("3 groups of 10", "30 (10 + 10 + 10 = 30)"),
        q("7 groups of 10", "70 (10 + 10 + 10 + 10 + 10 + 10 + 10 = 70)"),
        q("A box has 5 muesli bars. How many bars are in 3 boxes?", "15 (5 + 5 + 5 = 15)"),
        q("20 oranges go into bags of 5. How many bags?", "4 (5 + 5 + 5 + 5 = 20)"),
      ],
    },
    fastFinisher: {
      title: "Wheels",
      steps: ["A tricycle has 3 wheels. Draw 4 tricycles and count the wheels."],
      items: [q("How many wheels on 4 tricycles?", "12 (3 + 3 + 3 + 3 = 12)")],
    },
    support:
      "Keep the groups real: plates and counters. Say the skip-counting chant with one finger up for each group, and stop when the fingers match the number of groups.",
    resources: ["Counters", "Paper plates or cups for groups", "A hundreds chart", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MONEY-1A": {
    version: 1,
    objective: "I can add two prices in cents.",
    successCriteria: ["I can name the Australian coins.", "I can count on from the bigger price.", "I can add two prices to find the total."],
    vocabulary: [
      { word: "cents", meaning: "the small units of our money; 100 cents make 1 dollar" },
      { word: "price", meaning: "how much something costs" },
      { word: "total", meaning: "how much altogether" },
    ],
    warmUp: {
      title: "Count in 5s and 10s",
      steps: ["Revise skip counting from the last lesson: count in 5s to 50, then in 10s to 100.", "Hold up a 5c and a 10c coin. Which is worth more?"],
      items: [q("Count in 5s: 20, 25, 30, …", "35 (30 + 5 = 35)"), q("Count in 10s: 40, 50, 60, …", "70 (60 + 10 = 70)")],
    },
    teach: {
      explain:
        "Our coins are 5c, 10c, 20c, 50c, $1 and $2. The size of a coin does not tell us its value: the $2 coin is smaller than the 50c coin. To add two prices, start with the bigger price and count on in 10s and 5s.",
      workedExamples: [
        {
          problem: "Show 20c and 15c with coins. How much altogether?",
          steps: ["20c is one 20c coin. 15c is a 10c and a 5c.", "Count the biggest coin first: 20, then 30, then 35."],
          answer: "35c (20 + 10 + 5 = 35)",
        },
        {
          problem: "An apple costs 40c and a sticker costs 15c. Draw the coins and find the total.",
          steps: ["Draw 40c as two 20c coins.", "Draw 15c as a 10c coin and a 5c coin.", "Count on from 40: 50, 55."],
          answer: "55c (40 + 15 = 55)",
        },
        {
          problem: "Add 45c and 30c.",
          steps: ["Add the tens: 40 + 30 = 70.", "Add the 5: 70 + 5 = 75."],
          answer: "75c (45 + 30 = 75)",
        },
      ],
    },
    guided: {
      title: "Shop together",
      steps: ["Set up a small shop with price tags.", "Students pay with play coins, then write the total."],
      items: [
        q("A lemon costs 20c and a lolly costs 10c. What is the total?", "30c (20 + 10 = 30)"),
        q("Add 35c and 10c.", "45c (35 + 10 = 45)"),
        q("Add 25c and 25c.", "50c (25 + 25 = 50)"),
        q("Which two coins make 15c?", "a 10c coin and a 5c coin (10 + 5 = 15)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Find each total in cents.", "Use the play coins if you need them."],
      items: [
        q("10c and 5c", "15c (10 + 5 = 15)"),
        q("20c and 20c", "40c (20 + 20 = 40)"),
        q("30c and 15c", "45c (30 + 15 = 45)"),
        q("50c and 20c", "70c (50 + 20 = 70)"),
        q("40c and 35c", "75c (40 + 35 = 75)"),
        q("55c and 20c", "75c (55 + 20 = 75)"),
        q("Mia has 50c. She buys a sticker for 30c. How much does she have left?", "20c (50 − 30 = 20)"),
        q("Which costs more: two 20c lollies or one 50c apple?", "the apple (20 + 20 = 40, and 50 is more than 40)"),
      ],
    },
    fastFinisher: {
      title: "Two ways to pay",
      steps: ["Find two different ways to pay exactly 60c with Australian coins."],
      items: [q("Pay 60c two ways.", "50c and 10c, or three 20c coins (50 + 10 = 60, 20 + 20 + 20 = 60)")],
    },
    support:
      "Use real or play Australian coins. Sort them by value, not size. Count the bigger amount first, then count on in 10s and 5s, moving each coin as it is counted.",
    resources: ["Play Australian coins (5c, 10c, 20c, 50c)", "Price tags and small items for a shop", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-PAT-1A": {
    version: 1,
    objective: "I can continue a pattern that counts in 2s, 5s or 10s.",
    successCriteria: ["I can find how much the pattern grows each time.", "I can say the next numbers.", "I can find the part that repeats in a pattern."],
    vocabulary: [
      { word: "pattern", meaning: "something that follows a rule" },
      { word: "rule", meaning: "what happens each time, like add 5" },
      { word: "repeating part", meaning: "the bit of a pattern that comes again and again" },
    ],
    warmUp: {
      title: "Clap the pattern",
      steps: [
        "Revise repeating patterns from Foundation: clap, clap, stamp, clap, clap, stamp. Students join in.",
        "Ask: what is the part that repeats? What comes next?",
      ],
    },
    teach: {
      explain:
        "A skip-counting pattern grows by the same amount each time. Find the rule by asking how much bigger each number is than the one before. Then use the rule to find the next number. A repeating pattern has a part that comes again and again.",
      workedExamples: [
        {
          problem: "Build towers of 2, 4 and 6 cubes. How many cubes are in the next tower?",
          steps: ["Each tower has 2 more cubes than the one before.", "The rule is add 2.", "6 and 2 more is 8."],
          answer: "8 (6 + 2 = 8)",
        },
        {
          problem: "On a hundreds chart, colour 5, 10, 15 and 20. Which square do you colour next?",
          steps: ["Each jump is 5 squares.", "The rule is add 5.", "Jump 5 from 20."],
          answer: "25 (20 + 5 = 25)",
        },
        {
          problem: "30, 40, 50, … What are the next two numbers?",
          steps: ["Each number is 10 more than the one before.", "50 and 10 more is 60, then 60 and 10 more is 70."],
          answer: "60 and 70 (50 + 10 = 60, 60 + 10 = 70)",
        },
      ],
    },
    guided: {
      title: "Together on the hundreds chart",
      steps: ["Find the rule together.", "Students write the next number and check on the chart."],
      items: [
        q("12, 14, 16, …", "18 (16 + 2 = 18)"),
        q("35, 40, 45, …", "50 (45 + 5 = 50)"),
        q("70, 80, 90, …", "100 (90 + 10 = 100)"),
        q("Find the part that repeats: red, red, blue, red, red, blue", "red, red, blue"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Write the next number. Write the rule if you can."],
      items: [
        q("2, 4, 6, 8, …", "10 (8 + 2 = 10)"),
        q("15, 20, 25, …", "30 (25 + 5 = 30)"),
        q("40, 50, 60, …", "70 (60 + 10 = 70)"),
        q("22, 24, 26, …", "28 (26 + 2 = 28)"),
        q("55, 60, 65, …", "70 (65 + 5 = 70)"),
        q("10, 20, __, 40", "30 (20 + 10 = 30)"),
        q("85, 90, 95, …", "100 (95 + 5 = 100)"),
        q("What is the repeating part? 1, 2, 3, 1, 2, 3, 1, 2, 3", "the part 1, 2, 3 repeats"),
      ],
    },
    fastFinisher: {
      title: "Make your own",
      steps: ["Start at 31 and count in 2s. Write five numbers.", "Make a pattern for a friend to finish."],
      items: [q("Start at 31 and count in 2s.", "31, 33, 35, 37, 39 (31 + 2 = 33, 33 + 2 = 35, 35 + 2 = 37, 37 + 2 = 39)")],
    },
    support:
      "Use a hundreds chart and a counter. Jump the counter and say each number out loud. For 10s, show that the counter moves straight down one row each time.",
    resources: ["A hundreds chart for each student", "Interlocking cubes", "Counters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-TIME-1A": {
    version: 1,
    objective: "I can use days, weeks and months to talk about time.",
    successCriteria: ["I can say the days of the week in order.", "I know a week has 7 days.", "I can say the months of the year in order."],
    vocabulary: [
      { word: "week", meaning: "7 days, Monday to Sunday" },
      { word: "month", meaning: "about 4 weeks; there are 12 in a year" },
      { word: "calendar", meaning: "a chart that shows the days, weeks and months" },
    ],
    warmUp: {
      title: "Days in order",
      steps: [
        "Revise the days of the week from Foundation: say them together, starting from Monday.",
        "Ask: what day is it today? What day was it yesterday? What day is it tomorrow?",
      ],
    },
    teach: {
      explain:
        "A week has 7 days. A month is longer, about 4 weeks. A year has 12 months, January to December. In Australia, summer is December, January and February. We use a calendar to count days and find what comes next.",
      workedExamples: [
        {
          problem: "Today is Monday. Use the calendar: how many days until Friday?",
          steps: ["Put a finger on Monday.", "Move one day at a time: Tuesday, Wednesday, Thursday, Friday.", "Count the moves."],
          answer: "4 days (1 + 1 + 1 + 1 = 4)",
        },
        {
          problem: "Draw a strip of 7 boxes for one week. How many days are in 2 weeks?",
          steps: ["One strip is 7 days.", "Draw a second strip for the second week.", "7 and 7 more."],
          answer: "14 days (7 + 7 = 14)",
        },
        {
          problem: "Is a month longer or shorter than a week?",
          steps: ["A month is about 4 weeks.", "Count 4 weeks of 7 days: 7, 14, 21, 28."],
          answer: "longer: about 4 weeks (7 + 7 + 7 + 7 = 28 days)",
        },
      ],
    },
    guided: {
      title: "Together with the calendar",
      steps: ["Use the class calendar for each question.", "Students point, then say the answer."],
      items: [
        q("Which month comes after March?", "April"),
        q("How many days are in 3 weeks?", "21 days (7 + 7 + 7 = 21)"),
        q("Today is Thursday. What day was it yesterday?", "Wednesday"),
        q("Put in order, shortest first: a month, a day, a week", "a day, a week, a month"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each question. Use the calendar if you need it."],
      items: [
        q("How many days make one week?", "7 days"),
        q("Which month comes before June?", "May"),
        q("Name the summer months in Australia.", "December, January and February"),
        q("Count the months from January to December. How many?", "12 months"),
        q("Today is Tuesday. What day will it be in 2 days?", "Thursday"),
        q("Sam's birthday is in 3 weeks. How many days is that?", "21 days (7 + 7 + 7 = 21)"),
        q("Which is longer: 10 days or 1 week?", "10 days (1 week is 7 days, and 10 is more than 7)"),
        q("Which is longer: an hour or a day?", "a day (a day has 24 hours)"),
      ],
    },
    fastFinisher: {
      title: "My week",
      steps: ["Draw one thing you do on each day, Monday to Sunday.", "Answer the question."],
      items: [q("How many days are in 4 weeks?", "28 days (7 + 7 + 7 + 7 = 28)")],
    },
    support:
      "Chant the days and months while pointing to the calendar. Give the student a week strip of 7 boxes and a peg to move along it, one day at a time.",
    resources: ["A class calendar for this year", "Week strips (7 boxes) and pegs", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-DATA-1A": {
    version: 1,
    objective: "I can collect answers with tally marks and say what they show.",
    successCriteria: ["I can draw tally marks in groups of 5.", "I can count tally marks.", "I can say which has the most, the least and how many more."],
    vocabulary: [
      { word: "tally marks", meaning: "lines we draw to count; the fifth line goes across the other four" },
      { word: "most popular", meaning: "the choice with the biggest count" },
      { word: "data", meaning: "the answers we collect" },
    ],
    warmUp: {
      title: "Favourite day",
      steps: [
        "Revise the last lesson: say the days of the week in order.",
        "Each student chooses a favourite day. Stand in a line for that day. Which line is longest?",
      ],
    },
    teach: {
      explain:
        "We can ask a question and record each answer with a tally mark. Draw four lines, then the fifth line goes across them to make a group of 5. To count tally marks, count the groups in 5s, then count on the single lines. Then we can compare: which has the most, which has the least, and how many more.",
      workedExamples: [
        {
          problem: "Ask: which fruit do you like best, apple, banana or mango? Each person puts a cube on their fruit.",
          steps: ["Stack the cubes for each fruit into a tower.", "Count each tower: apple 6, banana 4, mango 7.", "The tallest tower is mango."],
          answer: "Mango is the favourite (7 is more than 6 and 4)",
        },
        {
          problem: "Turn the mango tower into tally marks. How many tally marks?",
          steps: ["Draw 4 lines, then a fifth line across them: that is 5.", "Draw 2 more lines.", "Count: 5, then 6, 7."],
          answer: "7 (5 + 2 = 7)",
        },
        {
          problem: "Apple 6, banana 4, mango 7. How many more chose mango than banana? How many people voted?",
          steps: ["Mango 7, banana 4. Count on from 4 to 7: 3 more.", "Add all three: 6 + 4 + 7 = 17."],
          answer: "3 more, and 17 voted (7 − 4 = 3, 6 + 4 + 7 = 17)",
        },
      ],
    },
    guided: {
      title: "Pets tally together",
      steps: ["Draw this tally on the board: dog 8, cat 5, fish 3.", "Count each row together, groups of 5 first."],
      items: [
        q("How many chose dog?", "8 (5 + 3 = 8)"),
        q("Which pet has the fewest?", "fish"),
        q("How many more chose dog than cat?", "3 (8 − 5 = 3)"),
        q("How many people voted?", "16 (8 + 5 + 3 = 16)"),
      ],
    },
    independent: {
      title: "Favourite Australian animal",
      steps: ["Copy this tally: kangaroo 9, koala 6, wombat 4, platypus 2.", "Answer the questions."],
      items: [
        q("How many chose koala?", "6 (5 + 1 = 6)"),
        q("Which animal is the most popular?", "kangaroo"),
        q("Which animal is the least popular?", "platypus"),
        q("How many more chose kangaroo than koala?", "3 (9 − 6 = 3)"),
        q("How many more chose koala than wombat?", "2 (6 − 4 = 2)"),
        q("How many chose wombat or platypus?", "6 (4 + 2 = 6)"),
        q("How many people voted altogether?", "21 (9 + 6 + 4 + 2 = 21)"),
        q("Draw the tally marks for kangaroo.", "one group of 5 and 4 more lines (5 + 4 = 9)"),
      ],
    },
    fastFinisher: {
      title: "Your own question",
      steps: ["Ask 5 people a question of your own with three choices.", "Record the answers with tally marks.", "Write one sentence about what you found."],
    },
    support:
      "Count tally marks by touching each line. Show that the line across makes a bundle of 5, like the fingers on one hand. If totals over 10 are hard, keep each choice to 10 or fewer.",
    resources: ["Interlocking cubes", "Fruit picture cards", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
