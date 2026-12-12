// @featuretrace:lesson-plans — Year 3 Mathematics lesson plans (LP-8), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: MATHS_3_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/maths.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// Concrete → pictorial → abstract: worked example 1 uses objects, 2 a drawing, 3 numbers only. Every calculation's
// answer carries its number sentence ("381 (246 + 135 = 381)"); the content test re-does every sentence. Prompts never
// repeat a Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-8-content-year-3.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 3 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };

export const MATHS_3_PLANS: Record<string, LessonPlan> = {
  "MA-PV-3A": {
    version: 1,
    objective: "I can read, write and order four-digit numbers and say what each digit is worth.",
    successCriteria: [
      "I can build a four-digit number with thousands, hundreds, tens and ones.",
      "I can say what a digit is worth from its place.",
      "I can order numbers by comparing the biggest place first.",
    ],
    vocabulary: [
      { word: "digit", meaning: "one of the symbols 0 to 9 we use to write numbers" },
      { word: "place value", meaning: "what a digit is worth because of where it sits in the number" },
      { word: "thousand", meaning: "ten hundreds" },
      { word: "numeral", meaning: "a number written with digits, like 4062" },
    ],
    warmUp: {
      title: "Three-digit numbers",
      steps: [
        "Revise Year 2 three-digit numbers. Say a number like 'six hundred and eight'; students write it on whiteboards.",
        "Ask two students to explain where the zero goes and why.",
      ],
      items: [q("Write 4 hundreds, 0 tens and 7 ones as a numeral.", "407 (400 + 7 = 407)"), q("How many tens make 350?", "35 (35 × 10 = 350)")],
    },
    teach: {
      explain:
        "Each place is worth ten times the place to its right: ones, tens, hundreds, then thousands. Ten hundreds make one thousand. In 4062 the 4 is worth 4000, the 0 shows there are no hundreds, the 6 is worth 60 and the 2 is worth 2. The zero holds the place so the other digits stay where they belong. To compare numbers with the same number of digits, start at the biggest place: the first place where the digits differ tells you which number is larger. Past 9999 we keep going: ten thousand is written 10 000, with a space after the thousands.",
      workedExamples: [
        {
          problem: "Build 3215 with MAB: thousand cubes, hundred flats, ten longs and single cubes.",
          steps: ["Put out 3 thousand cubes, 2 hundred flats, 1 ten long and 5 single cubes.", "Count from the biggest: 3000, 3200, 3210, then 3215."],
          answer: "3215 (3000 + 200 + 10 + 5 = 3215)",
        },
        {
          problem: "Draw a place value chart and write 4062 in it. How many hundreds are there?",
          steps: ["Draw four columns: thousands, hundreds, tens, ones.", "Write 4, 0, 6 and 2 in the columns.", "The hundreds column holds a 0."],
          answer: "0 hundreds (4062 = 4000 + 0 + 60 + 2)",
        },
        {
          problem: "Put these in order, smallest first: 7609, 7096, 7690, 10 000.",
          steps: ["10 000 has five digits, so it is the largest.", "The others all have 7 thousands. Compare the hundreds: 0 is smallest, so 7096 comes first.", "7609 and 7690 both have 6 hundreds. Compare the tens: 0 is less than 9."],
          answer: "Smallest first: 7096, 7609, 7690, 10 000",
        },
      ],
    },
    guided: {
      title: "Together on whiteboards",
      steps: ["Read each number aloud together.", "Students write their answer and hold up their board.", "Build any number that causes trouble with MAB."],
      items: [
        q("What is the 6 worth in 6318?", "6000 (6 × 1000 = 6000)"),
        q("Write in numerals: five thousand and forty.", "5040 (5000 + 40 = 5040)"),
        q("Which is larger, 3899 or 3989? How do you know?", "3989: both have 3 thousands, and 9 hundreds is more than 8 hundreds"),
        q("Read 12 450 aloud. How many thousands are there?", "12 thousands: twelve thousand, four hundred and fifty"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one in your book.", "Draw a place value chart if it helps."],
      items: [
        q("What is the 4 worth in 2481?", "400 (4 × 100 = 400)"),
        q("What is the 9 worth in 9025?", "9000 (9 × 1000 = 9000)"),
        q("Write in numerals: three thousand, six hundred and two.", "3602 (3000 + 600 + 2 = 3602)"),
        q("Write 7000 + 300 + 8 as one numeral.", "7308 (7000 + 300 + 8 = 7308)"),
        q("Split 5694 into thousands, hundreds, tens and ones.", "5694 = 5000 + 600 + 90 + 4"),
        q("What number is 1000 more than 4520?", "5520 (4520 + 1000 = 5520)"),
        q("What number is 100 less than 8013?", "7913 (8013 − 100 = 7913)"),
        q("Put in order, smallest first: 6070, 6700, 6007, 7060", "Smallest first: 6007, 6070, 6700, 7060"),
      ],
    },
    fastFinisher: {
      title: "Digit cards",
      steps: ["Use the digits 3, 0, 8 and 5 once each.", "Make the largest and the smallest four-digit number you can."],
      items: [q("Largest and smallest four-digit numbers from 3, 0, 8 and 5", "Largest 8530, smallest 3058 (a four-digit number cannot start with 0)")],
    },
    support:
      "Build every number with MAB on a place value mat before writing it. Say the value of each part aloud ('three thousand, two hundred …'). For numbers with a zero, leave that column of the mat empty and point to it: 'no hundreds, so we write 0'.",
    resources: ["MAB (thousands, hundreds, tens and ones)", "Place value mats or charts", "Digit cards 0–9", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ADD-3A": {
    version: 1,
    objective: "I can add and subtract two- and three-digit numbers and check with the opposite operation.",
    successCriteria: [
      "I can split numbers into hundreds, tens and ones to add or subtract.",
      "I can trade ten ones for a ten, or a ten for ten ones.",
      "I can check a subtraction with addition.",
    ],
    vocabulary: [
      { word: "partition", meaning: "split a number into parts, like hundreds, tens and ones" },
      { word: "regroup", meaning: "trade ten of one place for one of the next place, or the other way" },
      { word: "inverse", meaning: "the opposite operation that undoes it: subtraction undoes addition" },
    ],
    warmUp: {
      title: "Two-digit warm-up",
      steps: ["Revise Year 2: add and subtract two-digit numbers by splitting tens and ones.", "Students show answers on whiteboards and explain their split."],
      items: [q("Add 45 and 32.", "77 (40 + 30 + 5 + 2 = 77)"), q("Take 25 from 68.", "43 (68 − 25 = 43)")],
    },
    teach: {
      explain:
        "To add, we partition each number into hundreds, tens and ones, add the same places, and regroup when a place has ten or more: ten ones make a ten, ten tens make a hundred. To subtract, we can jump back along a number line in hundreds, tens and ones, or count on from the smaller number to the larger. Addition and subtraction are inverse operations: one undoes the other. That means we can check 523 − 248 = 275 by adding 275 + 248, and we can find an unknown in a number sentence by using the opposite operation.",
      workedExamples: [
        {
          problem: "Use MAB flats, longs and cubes to work out 246 + 135.",
          steps: ["Make 246 and 135 with the blocks.", "Ones: 6 + 5 = 11 cubes. Trade 10 cubes for a long, leaving 1 cube.", "Tens: 4 + 3 + 1 = 8 longs.", "Hundreds: 2 + 1 = 3 flats."],
          answer: "381 (246 + 135 = 381)",
        },
        {
          problem: "Draw an empty number line to work out 523 − 248.",
          steps: ["Mark 523 at the right end.", "Jump back 200: 523 − 200 = 323.", "Jump back 40: 323 − 40 = 283.", "Jump back 8: 283 − 8 = 275."],
          answer: "275 (523 − 248 = 275)",
        },
        {
          problem: "Find the unknown: 167 + n = 400.",
          steps: ["Subtraction undoes addition, so n is 400 take away 167.", "Count on from 167: 167 + 3 = 170, 170 + 30 = 200, 200 + 200 = 400.", "Add the jumps: 3 + 30 + 200 = 233."],
          answer: "233 (400 − 167 = 233)",
        },
      ],
    },
    guided: {
      title: "Together: show your strategy",
      steps: ["Work each one together on whiteboards.", "Ask two students to show different strategies.", "Check every subtraction by adding."],
      items: [
        q("Work out 356 + 127.", "483 (356 + 127 = 483)"),
        q("Work out 610 − 245.", "365 (610 − 245 = 365)"),
        q("Find the missing number: 58 + ? = 140", "82 (140 − 58 = 82)"),
        q("A school has 432 students. 158 are in the junior years. How many are in the other years?", "274 (432 − 158 = 274)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Choose a strategy for each one and show your working.", "Check two of your subtractions by adding."],
      items: [
        q("Work out 247 + 315.", "562 (247 + 315 = 562)"),
        q("Work out 508 − 134.", "374 (508 − 134 = 374)"),
        q("Work out 69 + 284.", "353 (69 + 284 = 353)"),
        q("Work out 900 − 375.", "525 (900 − 375 = 525)"),
        q("Find the missing number: 236 + ? = 500", "264 (500 − 236 = 264)"),
        q("Find the missing number: ? − 120 = 315", "435 (315 + 120 = 435)"),
        q("A Sydney ferry carried 386 people in the morning and 247 in the afternoon. How many altogether?", "633 (386 + 247 = 633)"),
        q("A book has 312 pages. Mia has read 178. How many pages are left?", "134 (312 − 178 = 134)"),
      ],
    },
    fastFinisher: {
      title: "Make 1000",
      steps: ["Find pairs of three-digit numbers that add to exactly 1000.", "Neither number may end in 0."],
      items: [q("Find two three-digit numbers that add to 1000, neither ending in 0.", "For example 456 and 544 (456 + 544 = 1000)")],
    },
    support:
      "Go back to MAB on a place value mat and add one place at a time, starting with the ones. Say the trade aloud: 'ten ones make one ten'. For subtraction, use a number line with the hundreds jumps already marked, and let the student count on from the smaller number.",
    resources: ["MAB and place value mats", "Blank number lines", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-3A": {
    version: 1,
    objective: "I can use my 3, 4, 5 and 10 times tables to multiply and divide.",
    successCriteria: [
      "I can skip count by 3s, 4s, 5s and 10s.",
      "I can show a multiplication as equal groups or an array.",
      "I can use a multiplication fact to find a division fact.",
    ],
    vocabulary: [
      { word: "array", meaning: "objects set out in equal rows and columns" },
      { word: "multiply", meaning: "find the total of equal groups" },
      { word: "divide", meaning: "share into equal groups, or find how many groups" },
      { word: "fact family", meaning: "the multiplications and divisions that use the same three numbers" },
    ],
    warmUp: {
      title: "Twos and groups",
      steps: ["Revise Year 2: count by 2s to 30 together, then back.", "Ask the two questions below."],
      items: [q("How many legs on 6 birds?", "12 (6 × 2 = 12)"), q("Share 16 pencils between 2 people. How many each?", "8 each (16 ÷ 2 = 8)")],
    },
    teach: {
      explain:
        "Multiplying is a quick way to add equal groups. 4 × 3 means 4 groups of 3. We can set the groups out as an array in rows. An array can be read both ways: 5 rows of 4 is the same total as 4 rows of 5. Every multiplication has matching divisions: if 5 × 4 = 20, then 20 ÷ 4 = 5 and 20 ÷ 5 = 4. Known facts help with new ones: the 4s are double the 2s, and the 5s are half the 10s.",
      workedExamples: [
        {
          problem: "Make 4 groups of 3 counters. How many counters are there?",
          steps: ["Put 3 counters on each of 4 plates.", "Skip count by 3s: 3, 6, 9, 12."],
          answer: "12 (4 × 3 = 12)",
        },
        {
          problem: "Draw an array of 5 rows of 4 dots. Write the multiplication and the two divisions it shows.",
          steps: ["Draw 5 rows with 4 dots in each row.", "Count by 4s: 4, 8, 12, 16, 20.", "Read it the other way: 4 columns of 5. So 20 ÷ 4 = 5 and 20 ÷ 5 = 4."],
          answer: "20 (5 × 4 = 20)",
        },
        {
          problem: "You know 10 × 6 = 60. Use it to find 5 × 6.",
          steps: ["5 is half of 10.", "So 5 × 6 is half of 60."],
          answer: "30 (60 ÷ 2 = 30)",
        },
      ],
    },
    guided: {
      title: "Together: groups and arrays",
      steps: ["Draw or build each one together.", "Write the number sentence under the drawing."],
      items: [
        q("How many wheels on 7 tricycles?", "21 (7 × 3 = 21)"),
        q("Find 8 × 4 by doubling 8 × 2.", "32 (8 × 2 = 16, 16 + 16 = 32)"),
        q("36 apples go into bags of 4. How many bags?", "9 bags (36 ÷ 4 = 9)"),
        q("Write the fact family for 6, 5 and 30.", "6 × 5 = 30, 5 × 6 = 30, 30 ÷ 5 = 6, 30 ÷ 6 = 5"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one.", "Draw an array or skip count if you get stuck."],
      items: [
        q("Work out 4 × 9.", "36 (4 × 9 = 36)"),
        q("Work out 3 × 8.", "24 (3 × 8 = 24)"),
        q("Work out 5 × 7.", "35 (5 × 7 = 35)"),
        q("Work out 10 × 12.", "120 (10 × 12 = 120)"),
        q("Share 27 stickers equally among 3 friends. How many each?", "9 each (27 ÷ 3 = 9)"),
        q("How many 5c coins make 45c?", "9 coins (45 ÷ 5 = 9)"),
        q("Pool entry costs $4 each. How much for 6 children?", "$24 (6 × 4 = 24)"),
        q("Find the missing number: ? × 4 = 28", "7 (28 ÷ 4 = 7)"),
      ],
    },
    fastFinisher: {
      title: "In both tables",
      steps: ["List the numbers under 50 that are in both the 3 times table and the 4 times table.", "What do you notice?"],
      items: [q("Numbers under 50 in both the 3s and the 4s", "12, 24, 36 and 48: they are the 12s (4 × 12 = 48)")],
    },
    support:
      "Use counters on plates for equal groups, then turn them into an array. Skip count aloud with a number line. Learn one table at a time, starting with the 10s and 5s, and link each new fact to one the student already knows.",
    resources: ["Counters and paper plates", "Grid paper for arrays", "Number lines to 50", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-FRAC-3A": {
    version: 1,
    objective: "I can find a half, third, quarter, fifth or tenth of a collection, and more than one part.",
    successCriteria: [
      "I can share a collection into equal parts.",
      "I can find one part by dividing.",
      "I can find two or more parts by multiplying one part.",
    ],
    vocabulary: [
      { word: "unit fraction", meaning: "one equal part of a whole, like 1/3 or 1/5" },
      { word: "denominator", meaning: "the bottom number: how many equal parts the whole is split into" },
      { word: "numerator", meaning: "the top number: how many parts we are talking about" },
      { word: "equal parts", meaning: "parts that are all the same size" },
    ],
    warmUp: {
      title: "Halves and quarters",
      steps: ["Revise Year 2: find a half and a quarter of a collection with counters.", "Ask the two questions below."],
      items: [q("Find half of 14.", "7 (14 ÷ 2 = 7)"), q("Find a quarter of 20.", "5 (20 ÷ 4 = 5)")],
    },
    teach: {
      explain:
        "A fraction of a collection means sharing the collection into equal parts. The denominator, the bottom number, tells us how many equal parts. To find 1/3 of a number, we share it into 3 equal groups, which is the same as dividing by 3. The numerator, the top number, tells us how many of those parts we want. To find 3/10 of 50, we find one tenth first, then take 3 of them. The more parts the whole is shared into, the smaller each part is, so 1/10 is smaller than 1/5. All the parts together make the whole: three thirds make one whole.",
      workedExamples: [
        {
          problem: "Share 15 counters into 3 equal groups. How many is 1/3 of 15?",
          steps: ["Deal the counters one at a time into 3 groups.", "Each group has 5 counters.", "One group is one third."],
          answer: "5 (15 ÷ 3 = 5)",
        },
        {
          problem: "Draw a strip split into 5 equal parts and share 20 dots along it. Find 1/5 of 20, then 2/5 of 20.",
          steps: ["Draw the strip and mark 5 equal parts.", "Share the 20 dots: each part gets 4.", "Two fifths is two parts: 4 + 4 = 8."],
          answer: "4 (20 ÷ 5 = 4); two fifths is 8",
        },
        {
          problem: "Find 3/10 of 50.",
          steps: ["One tenth first: 50 ÷ 10 = 5.", "Three tenths is three of those parts: 3 × 5 = 15."],
          answer: "15 (3 × 5 = 15)",
        },
      ],
    },
    guided: {
      title: "Together with counters and strips",
      steps: ["Share each collection with counters or on a drawn strip.", "Write the division under it."],
      items: [
        q("1/3 of 18 strawberries are eaten. How many is that?", "6 (18 ÷ 3 = 6)"),
        q("Find 1/4 of 28.", "7 (28 ÷ 4 = 7)"),
        q("Find 2/5 of 15.", "6 (15 ÷ 5 = 3, 2 × 3 = 6)"),
        q("Which part is bigger: 1/3 or 1/5 of the same pizza?", "1/3: fewer parts means each part is bigger"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one.", "Draw a strip or use counters if it helps."],
      items: [
        q("Find 1/2 of 18.", "9 (18 ÷ 2 = 9)"),
        q("Find 1/3 of 21.", "7 (21 ÷ 3 = 7)"),
        q("Find 1/5 of 40.", "8 (40 ÷ 5 = 8)"),
        q("Find 1/10 of 90.", "9 (90 ÷ 10 = 9)"),
        q("Find 3/4 of 16.", "12 (16 ÷ 4 = 4, 3 × 4 = 12)"),
        q("There are 30 students in a class. 1/10 of them walk to school. How many walk?", "3 (30 ÷ 10 = 3)"),
        q("2/5 of a box of 20 pencils are red. How many are red?", "8 (20 ÷ 5 = 4, 2 × 4 = 8)"),
        q("How many thirds make one whole?", "3: three thirds make one whole"),
      ],
    },
    fastFinisher: {
      title: "Work backwards",
      steps: ["Solve the puzzle.", "Write one like it for a partner."],
      items: [q("1/4 of a number is 6. What is the number?", "24 (6 × 4 = 24)")],
    },
    support:
      "Give the student counters and the right number of paper plates (3 plates for thirds). Deal the counters one at a time until they run out, then count one plate. Only move to drawn strips once they can explain why each plate must have the same number.",
    resources: ["Counters", "Paper plates or sharing mats", "Paper strips for folding into equal parts", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MONEY-3A": {
    version: 1,
    objective: "I can change dollars to cents and back, and work out change.",
    successCriteria: [
      "I know there are 100 cents in a dollar.",
      "I can write an amount in cents or in dollars and cents.",
      "I can count on to work out change.",
    ],
    vocabulary: [
      { word: "cent", meaning: "one hundredth of a dollar" },
      { word: "change", meaning: "the money you get back when you pay more than the price" },
      { word: "decimal point", meaning: "the dot that separates dollars from cents, as in $4.50" },
    ],
    warmUp: {
      title: "Whole dollar change",
      steps: ["Revise Year 2: change from notes in whole dollars.", "Students count on from the price to what was paid."],
      items: [q("A toy costs $7. You pay with a $10 note. What is the change?", "$3 ($10 − $7 = $3)"), q("A book costs $15. You pay with a $20 note. What is the change?", "$5 ($20 − $15 = $5)")],
    },
    teach: {
      explain:
        "There are 100 cents in one dollar. In $3.45 the number before the point is the dollars and the two digits after it are the cents, so $3.45 is 3 dollars and 45 cents, or 345 cents. When there are fewer than 10 cents we still write two digits, so 708 cents is $7.08. To work out change, count on from the price to the amount paid: first to the next whole dollar, then in dollars. Our coins are 5c, 10c, 20c, 50c, $1 and $2.",
      workedExamples: [
        {
          problem: "Use play coins and notes to show $3.45. How many cents is that?",
          steps: ["Put out three $1 coins, two 20c coins and one 5c coin.", "Each dollar is 100 cents: 3 × 100 = 300.", "The coins make 45 cents: 20 + 20 + 5 = 45."],
          answer: "345 cents (3 × 100 + 45 = 345)",
        },
        {
          problem: "Draw a number line from $6.20 to $10 to find the change from a $10 note.",
          steps: ["Jump to the next whole dollar: $6.20 + $0.80 = $7.", "Jump to $10: $7 + $3 = $10.", "Add the jumps."],
          answer: "$3.80 ($0.80 + $3 = $3.80)",
        },
        {
          problem: "Write 708 cents in dollars and cents.",
          steps: ["700 cents is 7 dollars.", "8 cents is left, written as 08 after the point."],
          answer: "$7.08 ($7 + $0.08 = $7.08)",
        },
      ],
    },
    guided: {
      title: "Together: shop counter",
      steps: ["Set up a pretend shop with price tags.", "Students pay with play money and count the change together."],
      items: [
        q("Write $2.95 in cents.", "295 cents (2 × 100 + 95 = 295)"),
        q("Write 160 cents in dollars and cents.", "$1.60 ($1 + $0.60 = $1.60)"),
        q("A pie costs $4.70. You pay with a $5 note. What is the change?", "30c ($5 − $4.70 = $0.30)"),
        q("Show $2.35 in two different ways with coins.", "For example $2, 20c, 10c and 5c; or $1, $1, 20c, 5c, 5c and 5c"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one.", "Use play money or a number line if it helps."],
      items: [
        q("Write $6.40 in cents.", "640 cents (6 × 100 + 40 = 640)"),
        q("Write 1250 cents in dollars and cents.", "$12.50 ($12 + $0.50 = $12.50)"),
        q("Which is more: $3.09 or 390 cents?", "390 cents, because $3.09 is only 309 cents"),
        q("A sausage sizzle costs $3.50. You pay with a $10 note. What is the change?", "$6.50 ($10 − $3.50 = $6.50)"),
        q("Two ice blocks cost $1.20 each. How much for both?", "$2.40 ($1.20 + $1.20 = $2.40)"),
        q("You have $5. A pen costs $2.75. How much do you have left?", "$2.25 ($5 − $2.75 = $2.25)"),
        q("How many 20c coins make $1?", "5 (5 × 20 = 100)"),
        q("What is the fewest coins you need to make 85c?", "4 coins: 50c, 20c, 10c and 5c"),
      ],
    },
    fastFinisher: {
      title: "Canteen order",
      steps: ["Menu: sandwich $4.20, juice $2.30, apple $0.90, muffin $2.50.", "Choose a lunch that costs less than $8. Work out the change from $10."],
      items: [q("One lunch under $8 and its change from $10", "For example sandwich, juice and apple ($4.20 + $2.30 + $0.90 = $7.40), change $2.60 ($10 − $7.40 = $2.60)")],
    },
    support:
      "Use real-looking play money. Swap a $1 coin for 100 cents' worth of smaller coins so the student sees the trade. For change, always count on from the price: coins up to the next dollar first, then dollars.",
    resources: ["Play money (coins and notes)", "Price tags or a pretend shop menu", "Blank number lines", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MEAS-3A": {
    version: 1,
    objective: "I can choose the right metric unit and change between metres, centimetres, kilograms, grams, litres and millilitres.",
    successCriteria: [
      "I can choose a sensible unit to measure something.",
      "I know 100 cm make 1 m, 1000 g make 1 kg and 1000 mL make 1 L.",
      "I can read a scale with labelled marks.",
    ],
    vocabulary: [
      { word: "metric", meaning: "our system of measuring, built on tens, hundreds and thousands" },
      { word: "estimate", meaning: "a careful guess using what you already know" },
      { word: "mass", meaning: "how heavy something is, measured in grams and kilograms" },
      { word: "capacity", meaning: "how much a container holds, measured in millilitres and litres" },
    ],
    warmUp: {
      title: "Dollars and cents",
      steps: ["Revise last lesson: 100 cents make a dollar.", "Tell students today's units work the same way: 100 centimetres make a metre."],
      items: [q("How many cents in $3?", "300 (3 × 100 = 300)"), q("Write 250 cents in dollars and cents.", "$2.50 ($2 + $0.50 = $2.50)")],
    },
    teach: {
      explain:
        "We measure length in millimetres, centimetres, metres and kilometres; mass in grams and kilograms; and capacity in millilitres and litres. Choose the unit that suits the size: a pencil in centimetres, a classroom in metres, a trip to the next town in kilometres. 10 mm make 1 cm, 100 cm make 1 m and 1000 m make 1 km. 1000 g make 1 kg and 1000 mL make 1 L. To change a bigger unit into a smaller one, multiply. To read a scale, work out what each small mark is worth before reading where the arrow points.",
      workedExamples: [
        {
          problem: "Measure a desk with a metre ruler. It is 1 metre and 20 centimetres long. How many centimetres is that?",
          steps: ["Line up the ruler with the end of the desk.", "One whole metre is 100 cm. Then 20 cm more."],
          answer: "120 cm (100 + 20 = 120)",
        },
        {
          problem: "Draw a jug marked every 250 mL up to 1 L. How many 250 mL cups would fill 2 L?",
          steps: ["Draw the jug with marks at 250, 500, 750 and 1000 mL.", "4 cups fill 1 L: 4 × 250 = 1000.", "2 L takes twice as many cups."],
          answer: "8 cups (2 × 4 = 8)",
        },
        {
          problem: "Change 3 kg 400 g to grams.",
          steps: ["Each kilogram is 1000 g: 3 × 1000 = 3000.", "Add the 400 g."],
          answer: "3400 g (3 × 1000 + 400 = 3400)",
        },
      ],
    },
    guided: {
      title: "Together: measure and change",
      steps: ["Pass round a ruler, a kitchen scale and a jug.", "Estimate first, then measure, then change the unit."],
      items: [
        q("Which unit would you use to measure the length of a bus: mm, cm, m or km?", "metres"),
        q("Change 5 m 60 cm to centimetres.", "560 cm (5 × 100 + 60 = 560)"),
        q("A bottle holds 1500 mL. Is that more or less than 2 L? By how much?", "less, by 500 mL (2 × 1000 − 1500 = 500)"),
        q("Estimate the mass of a loaf of bread: 70 g, 700 g or 7 kg?", "about 700 g"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one.", "Write the unit with every answer."],
      items: [
        q("Change 2 m 35 cm to centimetres.", "235 cm (2 × 100 + 35 = 235)"),
        q("Change 4000 g to kilograms.", "4 kg (4000 ÷ 1000 = 4)"),
        q("Change 12 cm to millimetres.", "120 mm (12 × 10 = 120)"),
        q("Change 2 L 500 mL to millilitres.", "2500 mL (2 × 1000 + 500 = 2500)"),
        q("Which unit would you use for the distance from Brisbane to the Gold Coast?", "kilometres"),
        q("A pencil is 14 cm long and a ruler is 30 cm. How much longer is the ruler?", "16 cm (30 − 14 = 16)"),
        q("A watermelon has a mass of 3 kg and a pumpkin 1500 g. Which is heavier, and by how much?", "the watermelon, by 1500 g (3000 − 1500 = 1500)"),
        q("A scale's arrow is halfway between 1 kg and 2 kg. What is the mass in grams?", "1500 g (1000 + 500 = 1500)"),
      ],
    },
    fastFinisher: {
      title: "Order the lengths",
      steps: ["Change every length to centimetres first.", "Then put them in order."],
      items: [q("Put in order, shortest first: 1 m 20 cm, 105 cm, 1 m 2 cm", "Shortest first: 1 m 2 cm (102 cm), 105 cm, 1 m 20 cm (120 cm)")],
    },
    support:
      "Keep real objects on the table: a metre ruler, a 1 kg bag of flour and a 1 L bottle. Before any changing, the student says the matching fact ('100 cm make a metre'). Use a place value chart to show that multiplying by 100 or 1000 moves the digits to the left.",
    resources: ["Metre rulers and 30 cm rulers", "Kitchen scale", "Measuring jugs (1 L)", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-TIME-3A": {
    version: 1,
    objective: "I can read the time to the minute and change between seconds, minutes, hours, days and weeks.",
    successCriteria: [
      "I know 60 seconds make a minute, 60 minutes an hour, 24 hours a day and 7 days a week.",
      "I can read an analogue clock to the nearest minute.",
      "I can work out how long an event takes.",
    ],
    vocabulary: [
      { word: "analogue clock", meaning: "a clock with hands" },
      { word: "digital time", meaning: "time written with numbers, like 3:12" },
      { word: "duration", meaning: "how long something lasts" },
    ],
    warmUp: {
      title: "Quarter hours and calendars",
      steps: ["Revise Year 2: show quarter past and quarter to on a clock.", "Use a calendar to count days."],
      items: [q("Show quarter past 4 on the clock and write it in digital time.", "4:15"), q("How many days is it from Monday to the next Thursday?", "3 days")],
    },
    teach: {
      explain:
        "The minute hand takes 60 minutes to go round the clock once, and the clock face has 60 small marks, one for each minute. Each number on the face is 5 minutes more than the one before, so to read the minutes, count by 5s to the last number the minute hand passed, then count on the small marks. The hour hand tells which hour we are in. To change a bigger unit into a smaller one, multiply: 60 seconds in a minute, 60 minutes in an hour, 24 hours in a day, 7 days in a week. To find how long something lasts, jump from the start time to the next hour, then on to the end.",
      workedExamples: [
        {
          problem: "On a geared clock, move the minute hand all the way round twice. How many minutes have passed?",
          steps: ["One full turn of the minute hand is 1 hour, which is 60 minutes.", "Two full turns is two hours."],
          answer: "120 minutes (2 × 60 = 120)",
        },
        {
          problem: "Draw a timeline. A movie starts at 2:40 and runs for 1 hour 35 minutes. When does it end?",
          steps: ["Draw a line and mark 2:40.", "Jump 1 hour to 3:40.", "Jump 20 minutes to 4:00, then 15 more minutes: 20 + 15 = 35."],
          answer: "4:15",
        },
        {
          problem: "Change 3 days to hours.",
          steps: ["Each day has 24 hours.", "Three days is three lots of 24."],
          answer: "72 hours (3 × 24 = 72)",
        },
      ],
    },
    guided: {
      title: "Together with clocks",
      steps: ["Each student has a clock to set.", "Read each time together, then write it in digital time."],
      items: [
        q("Change 5 minutes to seconds.", "300 seconds (5 × 60 = 300)"),
        q("The hour hand is just past 9 and the minute hand is 2 marks past the 7. What time is it?", "9:37 (7 × 5 + 2 = 37)"),
        q("Which is longer: 100 minutes or 2 hours?", "2 hours, because 2 × 60 = 120 minutes"),
        q("A sports camp lasts 3 weeks and 2 days. How many days is that?", "23 days (3 × 7 + 2 = 23)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one.", "Use your clock or a timeline if it helps."],
      items: [
        q("Change 4 weeks to days.", "28 days (4 × 7 = 28)"),
        q("Change 2 hours 15 minutes to minutes.", "135 minutes (2 × 60 + 15 = 135)"),
        q("Change 90 seconds to minutes and seconds.", "1 minute 30 seconds (60 + 30 = 90)"),
        q("Write 20 minutes to 6 in digital time.", "5:40"),
        q("Write 12 minutes past 3 in digital time.", "3:12"),
        q("School starts at 8:50 and recess starts at 11:00. How long is that?", "2 hours 10 minutes"),
        q("Choose the best estimate for brushing your teeth: 2 seconds, 2 minutes or 2 hours?", "2 minutes"),
        q("How many hours in 2 days?", "48 hours (2 × 24 = 48)"),
      ],
    },
    fastFinisher: {
      title: "School week",
      steps: ["A school day is 6 hours long.", "Work out the hours and the minutes in a five-day school week."],
      items: [q("Hours and minutes in a five-day school week of 6-hour days", "30 hours (5 × 6 = 30), which is 1800 minutes (30 × 60 = 1800)")],
    },
    support:
      "Use a geared clock so the hour hand moves with the minute hand. Count the minutes by 5s around the numbers, then single marks. For changing units, write the fact card (60 minutes = 1 hour) in front of the student and build the answer by repeated adding before multiplying.",
    resources: ["Geared clocks, one for each student", "A class calendar", "Blank timelines", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-CHANCE-3A": {
    version: 1,
    objective: "I can describe events as certain, likely, unlikely or impossible, and record a chance experiment.",
    successCriteria: [
      "I can use chance words and say why I chose them.",
      "I can record results in a tally chart.",
      "I know that results can change each time we do an experiment.",
    ],
    vocabulary: [
      { word: "certain", meaning: "it will definitely happen" },
      { word: "likely", meaning: "it will probably happen" },
      { word: "unlikely", meaning: "it probably will not happen" },
      { word: "impossible", meaning: "it can never happen" },
      { word: "outcome", meaning: "one thing that could happen, like heads when you toss a coin" },
    ],
    warmUp: {
      title: "Time facts",
      steps: ["Revise last lesson's units of time.", "Then ask: is it likely you will be asleep at 3 o'clock this afternoon? Take a few answers."],
      items: [q("Change 3 hours to minutes.", "180 minutes (3 × 60 = 180)"), q("Change 21 days to weeks.", "3 weeks (21 ÷ 7 = 3)")],
    },
    teach: {
      explain:
        "Chance words tell us how sure we are that something will happen. Certain means it will happen; impossible means it cannot. Likely means it will probably happen, and unlikely means it probably will not. When two outcomes have the same chance, like heads or tails, we say there is an even chance. We can test our thinking with an experiment: do the same thing many times and record each outcome with tally marks. Results change from one go to the next, so we look at what happens over many goes. Always give a reason for your chance word.",
      workedExamples: [
        {
          problem: "Put 7 red counters and 3 blue counters in a bag. Without looking, which colour is more likely to come out?",
          steps: ["Count the counters: 7 + 3 = 10.", "7 of the 10 are red and only 3 are blue.", "There are more red counters to pick."],
          answer: "red, because there are more red counters than blue",
        },
        {
          problem: "Draw a tally chart. Toss a coin 20 times and tally heads and tails. Our results: 12 heads, 8 tails. Is that what we expected?",
          steps: ["Draw two rows, heads and tails, and add a tally mark after each toss.", "Check the total: 12 + 8 = 20.", "We expected about 10 each; results vary, so 12 and 8 is close enough."],
          answer: "Yes, close: heads and tails have an even chance, but results vary",
        },
        {
          problem: "Choose a chance word: a dog will drive the school bus; you will roll an even number on a dice; it will rain somewhere in Australia this year.",
          steps: ["Dogs cannot drive, so the first is impossible.", "3 of the 6 numbers on a dice are even, so the second is an even chance.", "Australia is huge and it rains somewhere every year, so the third is certain."],
          answer: "impossible; an even chance; certain",
        },
      ],
    },
    guided: {
      title: "Together: chance line",
      steps: ["Draw a chance line on the board from impossible to certain.", "Read each event; students place it and give a reason."],
      items: [
        q("A magpie will swoop in spring somewhere in Australia.", "certain or very likely: magpies swoop every spring"),
        q("You will take a green counter from a bag of 10 red counters.", "impossible: there are no green counters"),
        q("It will snow in Darwin tomorrow.", "impossible or very unlikely: Darwin is hot all year"),
        q("A spinner has 3 blue parts and 1 yellow part, all the same size. Which is more likely to win?", "blue, because 3 of the 4 parts are blue"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Choose a chance word for each and write a reason.", "Then do the experiment at the end with a partner."],
      items: [
        q("Tomorrow will come after today.", "certain"),
        q("You will pull a blue sock from a drawer of 9 blue socks and 1 black sock.", "likely: 9 of the 10 are blue"),
        q("You will pull the black sock from that drawer.", "unlikely: only 1 of the 10 is black"),
        q("A kangaroo will hop into your classroom today.", "very unlikely"),
        q("You will roll a number less than 7 on a normal dice.", "certain: every number on a dice is 6 or less"),
        q("Make a spinner where red is likely but not certain.", "for example 3 red parts and 1 white part"),
        q("Roll a dice 12 times and tally the results. Did every number come up?", "results vary; any honest tally is correct"),
        q("Why might two groups doing the same experiment get different results?", "chance: each roll or toss can come out differently"),
      ],
    },
    fastFinisher: {
      title: "Bag designer",
      steps: ["Design a bag of 12 counters where blue is likely, red is unlikely and green is impossible.", "Explain your bag to a partner."],
      items: [q("A bag of 12 where blue is likely, red unlikely and green impossible", "for example 10 blue and 2 red, no green (10 + 2 = 12)")],
    },
    support:
      "Start with the two ends: certain and impossible, using real objects (a bag with only red counters). Then add likely and unlikely by changing the bag a few counters at a time. Let the student pull counters and tally before choosing a word.",
    resources: ["Counters in two or three colours and paper bags", "Coins and dice", "Paper spinners with a pencil and paper clip", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
