// @featuretrace:lesson-plans — Year 2 Mathematics lesson plans (LP-7), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: MATHS_2_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/maths.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// Concrete → pictorial → abstract: worked example 1 uses objects, 2 a drawing, 3 numbers only. Every calculation's
// answer carries its number sentence ("13 (8 + 5 = 13)"); the content test re-does every sentence. Prompts never repeat
// a Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-7-content-year-2.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 30-minute Year 2 lesson. */
const MINUTES = { warmUp: 5, teach: 8, guided: 6, independent: 8, check: 3 };

export const MATHS_2_PLANS: Record<string, LessonPlan> = {
  "MA-PV-2A": {
    version: 1,
    objective: "I can read, make and order numbers to 1000 using hundreds, tens and ones.",
    successCriteria: [
      "I can make a three-digit number with hundreds, tens and ones.",
      "I can say what each digit is worth, and what a zero is doing.",
      "I can put three-digit numbers in order.",
    ],
    vocabulary: [
      { word: "hundred", meaning: "ten tens; a flat in base-ten blocks" },
      { word: "digit", meaning: "one of the symbols 0 to 9 that we use to write numbers" },
      { word: "value", meaning: "what a digit is worth because of its place" },
      { word: "place holder", meaning: "a zero that keeps the other digits in their places" },
    ],
    warmUp: {
      title: "Tens and ones",
      steps: [
        "Revise tens and ones from Year 1: show bundles of ten sticks and loose sticks; students say the number.",
        "Count in tens from 60 to 150 together, then back from 150 to 90.",
      ],
      items: [q("4 tens and 6 ones", "46 (40 + 6 = 46)"), q("How many tens in 90?", "9 (9 × 10 = 90)")],
    },
    teach: {
      explain:
        "Ten ones make a ten, and ten tens make a hundred. In a three-digit number the first digit tells us the hundreds, the next the tens and the last the ones. A zero holds a place when there are no tens or no ones: 405 has no tens. To order numbers, compare the hundreds first; if they are the same, compare the tens, then the ones. We can also rename a number: 1 hundred is the same as 10 tens.",
      workedExamples: [
        {
          problem: "Make 243 with base-ten blocks: hundreds are flats, tens are longs and ones are little cubes.",
          steps: ["Put out 2 flats for 2 hundreds.", "Put out 4 longs for 4 tens.", "Put out 3 little cubes for 3 ones.", "Count: 100, 200, 210, 220, 230, 240, 241, 242, 243."],
          answer: "243 (2 × 100 + 4 × 10 + 3 = 243)",
        },
        {
          problem: "Draw 308 with squares for hundreds, sticks for tens and dots for ones.",
          steps: ["Draw 3 squares for 3 hundreds.", "There are 0 tens, so draw no sticks.", "Draw 8 dots for 8 ones.", "The zero tells us there are no tens. Without it we would read 38."],
          answer: "3 hundreds, 0 tens and 8 ones (3 × 100 + 8 = 308)",
        },
        {
          problem: "Which is bigger, 574 or 547?",
          steps: ["Both have 5 hundreds.", "Compare the tens: 7 tens and 4 tens. 7 tens is more.", "So 574 is bigger."],
          answer: "574 (574 = 500 + 70 + 4 and 547 = 500 + 40 + 7)",
        },
      ],
    },
    guided: {
      title: "Together with blocks and whiteboards",
      steps: ["Build each number with blocks together.", "Students write the answer on their whiteboard and hold it up.", "Check by counting the blocks."],
      items: [
        q("Show 6 flats, 2 longs and 9 little cubes. What number is it?", "629 (600 + 20 + 9 = 629)"),
        q("What is the 7 worth in 375?", "70 (7 × 10 = 70)"),
        q("Write five hundred and six in numerals.", "506 (500 + 6 = 506)"),
        q("Put in order, smallest first: 812, 281, 218", "218, 281, 812"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one. Draw squares, sticks and dots if it helps."],
      items: [
        q("Write the number: 4 hundreds, 2 tens and 7 ones.", "427 (400 + 20 + 7 = 427)"),
        q("What is the 5 worth in 158?", "50 (5 × 10 = 50)"),
        q("What is the 9 worth in 912?", "900 (9 × 100 = 900)"),
        q("Write seven hundred and forty in numerals.", "740 (700 + 40 = 740)"),
        q("Which is smaller, 690 or 609?", "609 (both have 6 hundreds; 0 tens is less than 9 tens)"),
        q("Put in order, biggest first: 355, 535, 553", "553, 535, 355"),
        q("What number is 10 more than 395?", "405 (395 + 10 = 405)"),
        q("Fill the gap: 264 = 2 hundreds, ___ tens and 4 ones", "6 (200 + 60 + 4 = 264)"),
      ],
    },
    fastFinisher: {
      title: "Digit cards",
      steps: ["Use the digit cards 3, 0 and 8 once each.", "Make every three-digit number you can, then order them."],
      items: [
        q("Make the biggest and the smallest three-digit number with 3, 0 and 8.", "biggest 830, smallest 308 (a number cannot start with 0)"),
        q("Rename 352 as 2 hundreds, how many tens and 2 ones?", "15 tens (200 + 150 + 2 = 352)"),
      ],
    },
    support:
      "Use base-ten blocks and a place value mat with three columns: hundreds, tens, ones. Build the number first, then write each digit under its column. For a zero, point to the empty column and say 'no tens'. Stay with numbers up to 300 until the student is sure.",
    resources: ["Base-ten blocks (flats, longs, little cubes)", "Place value mats (hundreds, tens, ones)", "Digit cards 0–9", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ADD-2A": {
    version: 1,
    objective: "I can add and subtract two-digit numbers by splitting them into tens and ones.",
    successCriteria: ["I can split a number into tens and ones.", "I can add the tens, then the ones, then put them back together.", "I can jump back in tens and ones on a number line to subtract."],
    vocabulary: [
      { word: "split", meaning: "break a number into tens and ones, like 47 into 40 and 7" },
      { word: "jump", meaning: "a move along a number line" },
      { word: "difference", meaning: "how far apart two numbers are; the answer to a take-away" },
    ],
    warmUp: {
      title: "Facts to 20",
      steps: [
        "Revise adding and subtracting within 20 from Year 1. Call out a fact; students write the answer on a whiteboard.",
        "Ask for the turn-around and the take-away facts that go with it.",
      ],
      items: [q("8 + 7", "15 (8 + 7 = 15)"), q("16 − 9", "7 (16 − 9 = 7)")],
    },
    teach: {
      explain:
        "Two-digit numbers are tens and ones. To add, split both numbers, add the tens, add the ones, then put the two parts together. If the ones make more than ten, that extra ten joins the tens. To subtract, start at the bigger number on a number line and jump back the tens first, then the ones. Always check: does the answer make sense?",
      workedExamples: [
        {
          problem: "Make 34 and 25 with bundles of ten sticks and loose sticks. How many altogether?",
          steps: ["34 is 3 bundles and 4 sticks. 25 is 2 bundles and 5 sticks.", "Put the bundles together: 30 + 20 = 50.", "Put the loose sticks together: 4 + 5 = 9.", "50 and 9 make 59."],
          answer: "59 (34 + 25 = 59)",
        },
        {
          problem: "Draw a number line to work out 63 − 28.",
          steps: ["Mark 63 at the right end.", "28 is 20 and 8. Jump back 20 to 43.", "Jump back 3 to 40, then 5 more to 35."],
          answer: "35 (63 − 28 = 35)",
        },
        {
          problem: "Work out 47 + 38 by splitting.",
          steps: ["Tens: 40 + 30 = 70.", "Ones: 7 + 8 = 15.", "Put them together: 70 + 15 = 85."],
          answer: "85 (47 + 38 = 85)",
        },
      ],
    },
    guided: {
      title: "Together on whiteboards",
      steps: ["Split each number together and say the tens and ones.", "Students write the sum or difference and hold up their board.", "One student shows the jumps on the class number line."],
      items: [
        q("Add 41 and 35.", "76 (41 + 35 = 76)"),
        q("Take 24 from 58.", "34 (58 − 24 = 34)"),
        q("Add 36 and 28.", "64 (36 + 28 = 64)"),
        q("Take 19 from 50.", "31 (50 − 19 = 31)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Split the numbers or draw a number line.", "Write a number sentence for each answer."],
      items: [
        q("32 + 45", "77 (32 + 45 = 77)"),
        q("64 + 23", "87 (64 + 23 = 87)"),
        q("29 + 48", "77 (29 + 48 = 77)"),
        q("86 − 42", "44 (86 − 42 = 44)"),
        q("75 − 38", "37 (75 − 38 = 37)"),
        q("90 − 46", "44 (90 − 46 = 44)"),
        q("A class has 26 girls and 27 boys. How many children altogether?", "53 (26 + 27 = 53)"),
        q("A school bus holds 48 people. 19 have got on. How many more seats are there?", "29 (48 − 19 = 29)"),
      ],
    },
    fastFinisher: {
      title: "Missing digits",
      steps: ["Find the missing digit so the sentence is true.", "Make up a missing-digit puzzle for a friend."],
      items: [q("3_ + 24 makes 59. What is the missing digit?", "5 (35 + 24 = 59)"), q("7_ − 31 leaves 45. What is the missing digit?", "6 (76 − 31 = 45)")],
    },
    support:
      "Use bundles of ten sticks or base-ten longs and little cubes. Build both numbers, push the tens together and the ones together, and count the tens first. For take-away, build only the bigger number and remove the tens, then the ones. Start with no regrouping (like 43 + 25) before sums whose ones make more than ten.",
    resources: ["Bundles of ten sticks and loose sticks, or base-ten blocks", "A class number line to 100", "Blank number lines", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-2A": {
    version: 1,
    objective: "I can use equal groups and rows to multiply and divide, and I know my twos.",
    successCriteria: ["I can make equal groups and rows (an array).", "I can write a times sentence for groups I can see.", "I can share or group to divide, and use doubles for the twos."],
    vocabulary: [
      { word: "equal groups", meaning: "groups that all have the same number in them" },
      { word: "array", meaning: "things set out in equal rows" },
      { word: "times", meaning: "groups of; 3 × 2 means 3 groups of 2" },
      { word: "divide", meaning: "share into equal groups, or find how many groups" },
    ],
    warmUp: {
      title: "Skip count in 2s, 5s and 10s",
      steps: [
        "Revise equal groups from Year 1: show 4 plates with 5 counters each and skip count 5, 10, 15, 20.",
        "Count in 2s from 0 to 20 and back. Clap on each number.",
      ],
      items: [q("3 groups of 5", "15 (5 + 5 + 5 = 15)"), q("Count in 2s: 12, 14, 16, …", "18 (16 + 2 = 18)")],
    },
    teach: {
      explain:
        "Times means groups of. 4 × 3 means 4 groups of 3, which we can add: 3 + 3 + 3 + 3. An array is the same idea set out in rows. Dividing goes the other way: we share a number into equal groups, or find how many groups we can make. For the twos, double the number: 6 × 2 is double 6. Halving goes back: half of 12 is 6, so 12 ÷ 2 = 6.",
      workedExamples: [
        {
          problem: "Set out counters in 4 rows of 3. How many counters?",
          steps: ["Make 4 rows with 3 counters in each row.", "Count the rows in threes: 3, 6, 9, 12.", "Write it as an adding sentence and a times sentence."],
          answer: "12 (3 + 3 + 3 + 3 = 12, 4 × 3 = 12)",
        },
        {
          problem: "Draw 18 dots. Circle them in groups of 2. How many groups?",
          steps: ["Draw the 18 dots in two long rows of 9.", "Circle each pair, one dot from each row.", "Count the circles: 9."],
          answer: "9 groups (18 ÷ 2 = 9, 9 × 2 = 18)",
        },
        {
          problem: "Use a double to find 8 × 2.",
          steps: ["8 × 2 is 8 groups of 2, which is the same as 2 groups of 8.", "Double 8 is 16."],
          answer: "16 (8 + 8 = 16, 8 × 2 = 16)",
        },
      ],
    },
    guided: {
      title: "Together with counters",
      steps: ["Build each one with counters together.", "Say the times sentence, then write it on a whiteboard."],
      items: [
        q("Make 5 rows of 2 counters. How many?", "10 (5 × 2 = 10)"),
        q("Share 14 counters onto 2 plates. How many on each plate?", "7 (14 ÷ 2 = 7)"),
        q("Make 3 groups of 4. How many?", "12 (3 × 4 = 12)"),
        q("Put 15 counters into rows of 5. How many rows?", "3 (15 ÷ 5 = 3)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Draw groups or an array if it helps.", "Write a times or a sharing sentence for each answer."],
      items: [
        q("Six bikes are in the rack. Each bike has 2 wheels. How many wheels?", "12 (6 × 2 = 12)"),
        q("Double 9", "18 (9 + 9 = 18)"),
        q("There are 14 socks. How many pairs?", "7 (14 ÷ 2 = 7)"),
        q("Draw an array with 2 rows of 6. How many altogether?", "12 (2 × 6 = 12)"),
        q("4 kookaburras sit on a branch. How many legs?", "8 (4 × 2 = 8)"),
        q("Half of 20", "10 (20 ÷ 2 = 10)"),
        q("Share 25 oranges equally into 5 bags. How many in each bag?", "5 (25 ÷ 5 = 5)"),
        q("Write the times sentence: 2 + 2 + 2 + 2 + 2 + 2 + 2", "7 × 2 = 14 (2 + 2 + 2 + 2 + 2 + 2 + 2 = 14)"),
      ],
    },
    fastFinisher: {
      title: "Many arrays",
      steps: ["Find every array you can make with exactly 12 counters.", "Write a times sentence for each one."],
      items: [q("Find three different arrays for 12.", "for example 2 rows of 6, 3 rows of 4, 1 row of 12 (2 × 6 = 12, 3 × 4 = 12, 1 × 12 = 12)")],
    },
    support:
      "Use counters on paper plates for groups, and an egg carton for rows. Keep to groups of 2, 5 and 10 at first. Say 'groups of' out loud before 'times'. For dividing, give the whole amount and the plates, and share one at a time until none are left.",
    resources: ["Counters", "Paper plates", "Egg cartons (12 cups)", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-FRAC-2A": {
    version: 1,
    objective: "I can find one half and one quarter of a group, and I know a quarter is half of a half.",
    successCriteria: ["I can share a group into 2 or 4 equal parts.", "I know one half is 1 of 2 equal parts and one quarter is 1 of 4 equal parts.", "I can halve and halve again to find a quarter."],
    vocabulary: [
      { word: "half", meaning: "one of 2 equal parts; written 1/2" },
      { word: "quarter", meaning: "one of 4 equal parts; written 1/4" },
      { word: "eighth", meaning: "one of 8 equal parts; half of a quarter" },
      { word: "equal", meaning: "the same size or the same number" },
    ],
    warmUp: {
      title: "Share it fairly",
      steps: [
        "Revise equal groups from Year 1: give each pair of students 10 counters to share between them. Is it fair?",
        "Ask: can 7 counters be shared fairly between 2? What is left over?",
      ],
      items: [q("Share 10 counters between 2 people.", "5 each (10 ÷ 2 = 5)"), q("Share 8 counters between 4 people.", "2 each (8 ÷ 4 = 2)")],
    },
    teach: {
      explain:
        "A half is one of 2 equal parts. A quarter is one of 4 equal parts. The parts must be the same size: if they are not equal, they are not halves or quarters. To find half of a group, share it into 2 equal groups. To find a quarter, share it into 4 equal groups, or halve it and then halve again. Halving a quarter gives an eighth.",
      workedExamples: [
        {
          problem: "Share 12 counters onto 2 plates. How many is one half?",
          steps: ["Put one counter on each plate, then another, until all 12 are used.", "Each plate has 6 counters.", "One plate is one half."],
          answer: "6 (12 ÷ 2 = 6)",
        },
        {
          problem: "Draw 16 dots. Split them into 4 equal groups. How many is one quarter?",
          steps: ["Draw the 16 dots in 4 rows of 4.", "Draw a ring around each row.", "Each ring holds 4 dots, and one ring is one quarter."],
          answer: "4 (16 ÷ 4 = 4)",
        },
        {
          problem: "Find one quarter of 40 by halving twice.",
          steps: ["Half of 40 is 20.", "Half of 20 is 10.", "Halving twice makes 4 equal parts, so one quarter is 10."],
          answer: "10 (40 ÷ 2 = 20, 20 ÷ 2 = 10)",
        },
      ],
    },
    guided: {
      title: "Together with counters and paper strips",
      steps: ["Fold a paper strip in half, then in half again. Open it: how many parts? Are they equal?", "Share counters for each question together and write the answer."],
      items: [
        q("Half of 18 counters", "9 (18 ÷ 2 = 9)"),
        q("A quarter of 12 counters", "3 (12 ÷ 4 = 3)"),
        q("A pizza is cut into 4 pieces, one big and three small. Is each piece a quarter?", "No: the pieces are not equal"),
        q("Half of 30", "15 (30 ÷ 2 = 15)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Use counters or draw dots and ring them.", "Write a sharing sentence for each answer."],
      items: [
        q("Half of 10", "5 (10 ÷ 2 = 5)"),
        q("Half of 26", "13 (26 ÷ 2 = 13)"),
        q("A quarter of 4", "1 (4 ÷ 4 = 1)"),
        q("A quarter of 24", "6 (24 ÷ 4 = 6)"),
        q("Sam has 20 grapes and eats half. How many does he eat?", "10 (20 ÷ 2 = 10)"),
        q("A box of 8 muffins is shared between 4 friends. What fraction of the box does each friend get, and how many muffins is that?", "one quarter, 2 muffins (8 ÷ 4 = 2)"),
        q("Colour one quarter of a strip of 8 squares. How many squares do you colour?", "2 (8 ÷ 4 = 2)"),
        q("Which is more: half of 12 or a quarter of 12?", "half of 12 (12 ÷ 2 = 6, 12 ÷ 4 = 3)"),
      ],
    },
    fastFinisher: {
      title: "Halve again",
      steps: ["Fold a paper strip in half three times. How many parts?", "Use halving to find an eighth of a group."],
      items: [q("Find one eighth of 16 by halving three times.", "2 (16 ÷ 2 = 8, 8 ÷ 2 = 4, 4 ÷ 2 = 2)")],
    },
    support:
      "Use counters and paper plates: 2 plates for halves, 4 for quarters. Share one counter at a time onto each plate in turn. Before saying the answer, check that every plate has the same number. Begin with groups of 4, 8 and 12.",
    resources: ["Counters", "Paper plates", "Paper strips for folding", "Coloured pencils", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MONEY-2A": {
    version: 1,
    objective: "I can work out the change when I pay for something with a note.",
    successCriteria: ["I can name the Australian notes and the $1 and $2 coins.", "I can count on from the price to the note I paid with.", "I can write a take-away sentence for the change."],
    vocabulary: [
      { word: "note", meaning: "paper-like money: $5, $10, $20, $50 and $100" },
      { word: "change", meaning: "the money you get back when you pay more than the price" },
      { word: "count on", meaning: "start at the price and count up to the amount paid" },
    ],
    warmUp: {
      title: "Adding prices",
      steps: [
        "Revise adding small amounts from Year 1: hold up two price tags in cents and ask for the total.",
        "Show the $5, $10, $20 and $50 notes. Students say the value of each.",
      ],
      items: [q("Add 30c and 25c.", "55c (30 + 25 = 55)"), q("Add 40c and 50c.", "90c (40 + 50 = 90)")],
    },
    teach: {
      explain:
        "When we pay with more money than the price, the shop gives back change. Change is the difference between what we paid and the price. One way is to count on from the price to the amount we paid, keeping track of how much we counted. Another way is to take the price away from what we paid. Both give the same answer, so we can use one to check the other.",
      workedExamples: [
        {
          problem: "A book costs $7. Pay with a play $10 note. Count on with $1 coins to find the change.",
          steps: ["Start at the price: $7.", "Put down a $1 coin for each count: 8, 9, 10.", "We put down 3 coins."],
          answer: "$3 ($10 − $7 = $3)",
        },
        {
          problem: "A cap costs $13. You pay with $20. Draw a number line from 13 to 20 to find the change.",
          steps: ["Mark 13 and 20 on the line.", "Jump 7 from 13 to 20.", "The jump is the change."],
          answer: "$7 ($20 − $13 = $7)",
        },
        {
          problem: "A kite costs $35. You pay with a $50 note. How much change?",
          steps: ["Count on from 35 to 40: that is 5.", "Count on from 40 to 50: that is 10.", "5 and 10 make 15."],
          answer: "$15 ($50 − $35 = $15)",
        },
      ],
    },
    guided: {
      title: "Shop together",
      steps: ["Set up a class shop with whole-dollar price tags.", "One student pays with a play note; the group counts on to find the change.", "Everyone writes the take-away sentence."],
      items: [
        q("A drink bottle costs $8. Pay with $10.", "$2 ($10 − $8 = $2)"),
        q("A puzzle costs $16. Pay with $20.", "$4 ($20 − $16 = $4)"),
        q("A ball costs $4. Pay with a $5 note.", "$1 ($5 − $4 = $1)"),
        q("A lunch box costs $11. Pay with a $20 note.", "$9 ($20 − $11 = $9)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Count on or take away to find the change.", "Write a number sentence for each answer."],
      items: [
        q("A pen costs $3. Pay with $10.", "$7 ($10 − $3 = $7)"),
        q("A book costs $15. Pay with $20.", "$5 ($20 − $15 = $5)"),
        q("A shirt costs $18. Pay with $20.", "$2 ($20 − $18 = $2)"),
        q("A game costs $25. Pay with $50.", "$25 ($50 − $25 = $25)"),
        q("A sausage sizzle lunch costs $5. Pay with $20.", "$15 ($20 − $5 = $15)"),
        q("A koala toy costs $42. Pay with $50.", "$8 ($50 − $42 = $8)"),
        q("Ava buys a $6 sandwich and a $3 juice. She pays with $10. What is her change?", "$1 ($6 + $3 = $9, $10 − $9 = $1)"),
        q("Leo pays with $20 and gets $4 change. What did his toy cost?", "$16 ($20 − $4 = $16)"),
      ],
    },
    fastFinisher: {
      title: "Which note?",
      steps: ["Choose the smallest note that pays for each price, then work out the change."],
      items: [q("Pay for a $27 hat with the smallest note that is enough.", "a $50 note, $23 change ($50 − $27 = $23)")],
    },
    support:
      "Use play notes and $1 coins. Put the item with its price tag down, then count on aloud from the price, placing a $1 coin for each count until you reach the note's value. Count the coins: that is the change. Keep to $5 and $10 notes until the student is sure.",
    resources: ["Play Australian notes ($5, $10, $20, $50) and $1 and $2 coins", "Whole-dollar price tags and small items for a shop", "Blank number lines", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-PAT-2A": {
    version: 1,
    objective: "I can continue a number pattern that goes up or down by the same amount each time.",
    successCriteria: ["I can find the rule by finding the jump between numbers.", "I can tell if a pattern grows or shrinks.", "I can find a missing number in a pattern."],
    vocabulary: [
      { word: "rule", meaning: "what happens each time, like add 3 or take away 4" },
      { word: "grow", meaning: "get bigger each time" },
      { word: "shrink", meaning: "get smaller each time" },
      { word: "term", meaning: "one number in a pattern" },
    ],
    warmUp: {
      title: "Skip count",
      steps: [
        "Revise skip counting from Year 1: count in 2s to 30, in 5s to 60, then in 10s back from 100.",
        "Ask: is each of these patterns getting bigger or smaller?",
      ],
      items: [q("35, 40, 45, …", "50 (45 + 5 = 50)"), q("100, 90, 80, …", "70 (80 − 10 = 70)")],
    },
    teach: {
      explain:
        "A number pattern can grow or shrink by the same amount each time. To find the rule, look at two numbers next to each other and work out the jump. Check the jump is the same all the way along. If the numbers get bigger, the rule is add; if they get smaller, the rule is take away. Use the rule to find the next term, or a missing term in the middle.",
      workedExamples: [
        {
          problem: "Build towers of 3, 6 and 9 cubes. How many cubes are in the next tower?",
          steps: ["Each tower has 3 more cubes than the one before.", "The pattern grows. The rule is add 3.", "9 and 3 more is 12."],
          answer: "12 (9 + 3 = 12)",
        },
        {
          problem: "Draw a number line and show the jumps: 30, 26, 22, … What comes next?",
          steps: ["Each jump goes back 4.", "The pattern shrinks. The rule is take away 4.", "Jump back 4 from 22."],
          answer: "18 (22 − 4 = 18)",
        },
        {
          problem: "Find the missing term: 14, __, 24, 29",
          steps: ["From 24 to 29 is a jump of 5, so the rule is add 5.", "Add 5 to 14."],
          answer: "19 (14 + 5 = 19, 19 + 5 = 24)",
        },
      ],
    },
    guided: {
      title: "Together on the hundreds chart",
      steps: ["Say the pattern together and find the jump.", "Students write the rule and the next term on their whiteboard.", "Check on the hundreds chart."],
      items: [
        q("6, 9, 12, 15, …", "18 (15 + 3 = 18)"),
        q("50, 46, 42, …", "38 (42 − 4 = 38)"),
        q("Is this pattern growing or shrinking? 41, 36, 31, 26", "shrinking: take away 5 (41 − 5 = 36)"),
        q("Find the missing term: 8, 12, __, 20", "16 (12 + 4 = 16)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Write the rule, then the next term.", "Draw jumps on a number line if it helps."],
      items: [
        q("2, 5, 8, 11, …", "14 (11 + 3 = 14)"),
        q("13, 23, 33, …", "43 (33 + 10 = 43)"),
        q("45, 40, 35, …", "30 (35 − 5 = 30)"),
        q("24, 21, 18, …", "15 (18 − 3 = 15)"),
        q("3, 7, 11, 15, …", "19 (15 + 4 = 19)"),
        q("Find the missing term: 70, __, 50, 40", "60 (70 − 10 = 60)"),
        q("Find the missing term: 12, 14, __, 18", "16 (14 + 2 = 16)"),
        q("A frog starts on 1 and jumps 4 each time: 1, 5, 9, … Does it land on 21?", "yes (1, 5, 9, 13, 17, 21; 17 + 4 = 21)"),
      ],
    },
    fastFinisher: {
      title: "Make your own",
      steps: ["Make a pattern that shrinks by 6, starting at 60.", "Write the first six terms and the rule."],
      items: [q("Start at 60 and take away 6 each time. Write six terms.", "60, 54, 48, 42, 36, 30 (36 − 6 = 30)")],
    },
    support:
      "Use a hundreds chart and a counter. Move the counter from one term to the next and count the squares jumped; that is the rule. For shrinking patterns, say 'back' with each jump. Begin with jumps of 2, 5 and 10 before 3 and 4.",
    resources: ["A hundreds chart for each student", "Counters", "Connecting cubes", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-TIME-2A": {
    version: 1,
    objective: "I can read quarter past and quarter to on a clock, and count the days between dates on a calendar.",
    successCriteria: ["I can show o'clock, half past, quarter past and quarter to on a clock.", "I know a quarter of an hour is 15 minutes.", "I can count the days between two dates on a calendar."],
    vocabulary: [
      { word: "quarter past", meaning: "15 minutes after the hour; the long hand points to 3" },
      { word: "quarter to", meaning: "15 minutes before the next hour; the long hand points to 9" },
      { word: "analogue clock", meaning: "a clock with a face and hands" },
      { word: "date", meaning: "the number of the day in a month, like 14 March" },
    ],
    warmUp: {
      title: "Days, weeks and months",
      steps: [
        "Revise days, weeks and months from Year 1: say the days of the week together, then the months of the year.",
        "Ask: what is today's date? What day will it be tomorrow?",
      ],
      items: [q("How many days are in 2 weeks?", "14 (7 + 7 = 14)"), q("What month comes after June?", "July")],
    },
    teach: {
      explain:
        "On an analogue clock the short hand shows the hour and the long hand shows the minutes. An hour has 60 minutes. A quarter of an hour is 15 minutes. At quarter past, the long hand points to 3, a quarter of the way round. At quarter to, the long hand points to 9: there is a quarter of an hour left until the next hour. On a calendar, to count the days between two dates, count the jumps from the first date to the second, not the squares.",
      workedExamples: [
        {
          problem: "Make quarter past 4 on a paper plate clock. Where do the hands point?",
          steps: ["Turn the long hand a quarter of the way round, from 12 to 3.", "The short hand has moved a little past 4.", "We say quarter past 4. A digital clock shows 4:15."],
          answer: "long hand on 3, short hand just past 4",
        },
        {
          problem: "Draw a clock showing quarter to 11.",
          steps: ["Quarter to means a quarter of an hour before 11.", "Draw the long hand pointing to 9.", "Draw the short hand nearly at 11, just before it. A digital clock shows 10:45."],
          answer: "long hand on 9, short hand nearly at 11",
        },
        {
          problem: "On the calendar, it is 9 May. The school cross country is on 23 May. How many days away is it?",
          steps: ["Count on from 9 to 23.", "From 9 to 16 is one week, 7 days. From 16 to 23 is another week.", "Two weeks is 14 days."],
          answer: "14 days (23 − 9 = 14, 7 + 7 = 14)",
        },
      ],
    },
    guided: {
      title: "Together with clocks and a calendar",
      steps: ["Everyone shows each time on their own paper plate clock and holds it up.", "Use the class calendar for the date questions."],
      items: [
        q("Show quarter past 10. Where is the long hand?", "on 3"),
        q("Show quarter to 2. Where is the long hand?", "on 9"),
        q("How many quarters of an hour make an hour?", "4 (15 + 15 + 15 + 15 = 60)"),
        q("Today is 3 June. A library visit is on 10 June. How many days away?", "7 days (10 − 3 = 7)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Draw hands on the clock faces, or write the time.", "Use the calendar page for the date questions."],
      items: [
        q("Draw quarter past 6.", "long hand on 3, short hand just past 6"),
        q("Draw quarter to 3.", "long hand on 9, short hand nearly at 3"),
        q("The long hand is on 6 and the short hand is halfway between 1 and 2. What time is it?", "half past 1"),
        q("The long hand is on 9 and the short hand is nearly at 8. What time is it?", "quarter to 8"),
        q("How many minutes from 2 o'clock to quarter past 2?", "15 minutes (60 ÷ 4 = 15)"),
        q("Swimming is on 12 August. Today is 4 August. How many days to wait?", "8 days (12 − 4 = 8)"),
        q("A holiday starts on 21 September. How many days later is 30 September?", "9 days (30 − 21 = 9)"),
        q("Look at this month's calendar. What day of the week is the 1st?", "read from the calendar"),
      ],
    },
    fastFinisher: {
      title: "My day",
      steps: ["Draw three clocks for three things you do on a school day.", "Use o'clock, half past, quarter past or quarter to."],
    },
    support:
      "Use a geared clock or a paper plate clock with the quarters shaded in four colours. Move only the long hand first and say 'o'clock, quarter past, half past, quarter to' as it passes 12, 3, 6 and 9. For dates, put a counter on the first date and count each jump aloud to the second.",
    resources: ["Paper plate clocks or geared clocks", "A class calendar and a calendar page for each student", "Counters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ANG-2A": {
    version: 1,
    objective: "I can sort shapes by how many sides and corners they have.",
    successCriteria: ["I can count the sides and corners of a shape.", "I can name triangles, quadrilaterals, pentagons, hexagons and octagons.", "I can sort shapes and say my rule, using words like straight, curved and opposite."],
    vocabulary: [
      { word: "side", meaning: "a straight edge of a flat shape" },
      { word: "corner", meaning: "where two sides meet" },
      { word: "quadrilateral", meaning: "any flat shape with 4 straight sides" },
      { word: "curved", meaning: "bent, not straight, like the edge of a circle" },
      { word: "opposite", meaning: "across from each other" },
    ],
    warmUp: {
      title: "Shape hunt",
      steps: [
        "Revise naming shapes from Foundation: hold up a circle, triangle, square and rectangle. Students name each one.",
        "Find a shape in the room and describe where it is: above, below, next to, behind.",
      ],
    },
    teach: {
      explain:
        "Flat shapes are named by how many sides they have. A triangle has 3 sides, a quadrilateral has 4, a pentagon has 5, a hexagon has 6 and an octagon has 8. The number of corners is always the same as the number of sides. Squares and rectangles are both quadrilaterals. A circle has one curved edge and no corners. When we sort shapes, we choose a rule, like 'has 4 sides', and check every shape against it.",
      workedExamples: [
        {
          problem: "Make a closed shape with 5 paddle pop sticks. What shape is it?",
          steps: ["Join the 5 sticks end to end until the shape is closed.", "Count the sticks: 5 sides.", "Count where the sticks meet: 5 corners."],
          answer: "a pentagon: 5 sides and 5 corners",
        },
        {
          problem: "Draw a hexagon on dot paper. Count its sides and corners.",
          steps: ["Join 6 dots with straight lines, going round, back to the start.", "Count the lines: 6 sides.", "Put a tick at each corner as you count: 6 corners."],
          answer: "a hexagon: 6 sides and 6 corners",
        },
        {
          problem: "Sort these shapes into 'has 4 sides' and 'does not': square, triangle, rectangle, circle, kite.",
          steps: ["Count the sides of each shape.", "Square, rectangle and kite have 4 sides each.", "Triangle has 3; circle has a curved edge and no corners."],
          answer: "has 4 sides: square, rectangle, kite. Does not: triangle, circle",
        },
      ],
    },
    guided: {
      title: "Together with pattern blocks",
      steps: ["Each student picks a pattern block. Count its sides and corners together.", "Sort the blocks into groups and say the rule."],
      items: [
        q("How many corners does a hexagon have?", "6"),
        q("Name a shape with 4 sides where opposite sides are the same length.", "a rectangle or a square"),
        q("Which shape has no corners?", "a circle"),
        q("How many sides do two triangles have altogether?", "6 (3 + 3 = 6)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Count, draw or name each shape.", "Write the number of sides and corners."],
      items: [
        q("Count the corners of a pentagon.", "5"),
        q("I have 8 sides and 8 corners. What am I?", "an octagon"),
        q("I have 4 sides and 4 corners, and all my sides are the same length. What am I?", "a square"),
        q("Draw a quadrilateral that is not a square or a rectangle.", "for example a kite or a trapezium"),
        q("Which has more sides, a pentagon or a hexagon? How many more?", "a hexagon, 1 more (6 − 5 = 1)"),
        q("A stop sign is an octagon. How many corners does it have?", "8"),
        q("How many sides do three squares have altogether?", "12 (4 + 4 + 4 = 12)"),
        q("Sort: triangle, octagon, square, circle. Which have straight sides only?", "triangle, octagon, square"),
      ],
    },
    fastFinisher: {
      title: "Mystery shapes",
      steps: ["Write a mystery shape clue for a friend using sides, corners and the words straight, curved or opposite."],
      items: [q("I have 6 straight sides. Two of my sides are opposite each other and the same length. Can I be a hexagon?", "yes")],
    },
    support:
      "Give the student real shapes or pattern blocks. Run a finger along each side and put a counter on each side as it is counted, then on each corner. Write the number on a sticky note on the shape before naming it. Begin with triangles and squares.",
    resources: ["Pattern blocks", "Paddle pop sticks", "Dot paper", "Counters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
