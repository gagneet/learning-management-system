// @featuretrace:lesson-plans — Year 4 Mathematics lesson plans (LP-9), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: MATHS_4_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/maths.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// Concrete → pictorial → abstract: worked example 1 uses objects, 2 a drawing, 3 numbers only. Every calculation's
// answer carries its number sentence ("13 (8 + 5 = 13)"); the content test re-does every sentence. Prompts never repeat
// a Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-9-content-year-4.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 4 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };

export const MATHS_4_PLANS: Record<string, LessonPlan> = {
  "MA-PV-4A": {
    version: 1,
    objective: "I can read and write decimals with tenths and hundredths.",
    successCriteria: [
      "I can show tenths and hundredths with blocks or on a grid.",
      "I can write a decimal from a place value chart, using zero as a place holder.",
      "I can say the value of each digit in a decimal like 3.48.",
    ],
    vocabulary: [
      { word: "tenth", meaning: "one of 10 equal parts of a whole" },
      { word: "hundredth", meaning: "one of 100 equal parts of a whole" },
      { word: "decimal point", meaning: "the dot that separates the whole numbers from the parts" },
      { word: "place holder", meaning: "a zero that keeps the other digits in their right places" },
    ],
    warmUp: {
      title: "Value of a digit",
      steps: [
        "Revise four-digit numbers from Year 3. Write 4685 on the board.",
        "Ask for the value of each digit. Students write it on their whiteboards.",
      ],
      items: [q("What is the 6 in 4685 worth?", "600 (6 × 100 = 600)"), q("What is 3 thousands, 2 tens and 7 ones?", "3027 (3000 + 20 + 7 = 3027)")],
    },
    teach: {
      explain:
        "Place value keeps going to the right of the ones. Split one whole into 10 equal parts and each part is a tenth. Split it into 100 equal parts and each part is a hundredth. The decimal point sits between the ones and the tenths. 0.3 is 3 tenths, and it is also 30 hundredths, because each tenth is 10 hundredths. When there are no tenths, we write a zero as a place holder: 6 and 8 hundredths is 6.08, not 6.8.",
      workedExamples: [
        {
          problem: "Use MAB: a flat is one whole, a long is one tenth, a mini cube is one hundredth. Show 2 flats, 3 longs and 5 mini cubes as a decimal.",
          steps: ["2 flats are 2 wholes. Write 2 in the ones place.", "3 longs are 3 tenths. Write 3 after the decimal point.", "5 mini cubes are 5 hundredths. Write 5 in the hundredths place."],
          answer: "2.35 (2 + 0.3 + 0.05 = 2.35)",
        },
        {
          problem: "Draw a 10 by 10 grid. Shade 47 small squares. What part of the grid is shaded, as a decimal?",
          steps: ["The grid is one whole, cut into 100 squares.", "Each square is one hundredth.", "47 squares are 47 hundredths: 4 full columns (tenths) and 7 more squares."],
          answer: "0.47 (47 ÷ 100 = 0.47)",
        },
        {
          problem: "Six and eight hundredths: write it as a decimal. Watch the tenths place.",
          steps: ["6 wholes go in the ones place.", "There are no tenths, so the tenths place gets a 0.", "8 hundredths go in the hundredths place."],
          answer: "6.08 (6 + 0.08 = 6.08)",
        },
      ],
    },
    guided: {
      title: "Together with a place value chart",
      steps: ["Draw ones | tenths | hundredths on the whiteboard.", "Put each number in the chart together before writing the decimal."],
      items: [
        q("Read 0.6 aloud in words.", "six tenths"),
        q("How many hundredths make 0.3?", "30 (0.3 × 100 = 30)"),
        q("3 ones, 0 tenths and 9 hundredths as a decimal", "3.09 (3 + 0.09 = 3.09)"),
        q("Which is bigger, 0.5 or 0.45?", "0.5: it is 50 hundredths, and 50 hundredths is more than 45 hundredths"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one. Draw a place value chart if it helps."],
      items: [
        q("Four tenths as a decimal", "0.4 (4 ÷ 10 = 0.4)"),
        q("Twenty-three hundredths as a decimal", "0.23 (23 ÷ 100 = 0.23)"),
        q("5 ones and 7 tenths as a decimal", "5.7 (5 + 0.7 = 5.7)"),
        q("2 ones and 4 hundredths as a decimal", "2.04 (2 + 0.04 = 2.04)"),
        q("What is the 8 in 3.48 worth?", "8 hundredths (0.08)"),
        q("What is the 6 in 6.15 worth?", "6 ones"),
        q("Order from smallest: 0.7, 0.07, 0.17", "0.07, 0.17, 0.7"),
        q("A ribbon is 1.25 m long. How many whole metres and how many hundredths of a metre?", "1 metre and 25 hundredths (1 + 0.25 = 1.25)"),
      ],
    },
    fastFinisher: {
      title: "Biggest and smallest",
      steps: ["Use the digits 3, 0 and 8 once each, with one digit before the decimal point.", "Make the largest and the smallest decimal you can."],
      items: [q("Largest and smallest decimal from 3, 0 and 8", "Largest 8.30, smallest 0.38")],
    },
    support:
      "Go back to MAB and a place value chart with ones, tenths and hundredths columns. Build the number, then write one digit per column. Say 'no tenths, so a zero' aloud when a column is empty. Keep to tenths until the student is sure.",
    resources: ["MAB (flats, longs and mini cubes)", "Place value charts with tenths and hundredths", "10 by 10 grids", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-FRAC-4A": {
    version: 1,
    objective: "I can find fractions that are equal, like 1/2 and 3/6.",
    successCriteria: [
      "I can show two equal fractions with strips or a drawing.",
      "I can multiply the numerator and the denominator by the same number.",
      "I can place equal fractions at the same point on a number line.",
    ],
    vocabulary: [
      { word: "numerator", meaning: "the top number: how many parts we have" },
      { word: "denominator", meaning: "the bottom number: how many equal parts make a whole" },
      { word: "equivalent", meaning: "equal in value, even if written differently" },
    ],
    warmUp: {
      title: "Fractions of a group",
      steps: ["Revise unit fractions of a collection from Year 3.", "Share counters into equal groups to check each answer."],
      items: [q("One quarter of 20 counters", "5 (20 ÷ 4 = 5)"), q("One fifth of 35 counters", "7 (35 ÷ 5 = 7)")],
    },
    teach: {
      explain:
        "Equivalent fractions are the same amount, written in different ways. If we cut every part of a whole into 2 smaller parts, there are twice as many parts and we have twice as many of them, so the amount does not change. That is why we multiply the numerator and the denominator by the same number. Equivalent fractions sit at the same point on a number line.",
      workedExamples: [
        {
          problem: "Use fraction strips. Lay the 1/2 strip down. How many quarter strips cover it exactly?",
          steps: ["Line up quarter strips under the half strip.", "Two quarter strips fit exactly.", "So one half is the same as two quarters."],
          answer: "2/4 (1 × 2 = 2, 2 × 2 = 4)",
        },
        {
          problem: "Draw a rectangle cut into thirds and shade 2/3. Now draw a line across the middle. What fraction is shaded now?",
          steps: ["The line cuts every third into 2 parts.", "Now there are 6 parts, and 4 of them are shaded.", "The shaded amount did not change."],
          answer: "4/6 (2 × 2 = 4, 3 × 2 = 6)",
        },
        {
          problem: "Find the missing number: 3/4 = n/12.",
          steps: ["What turns 4 into 12? 4 × 3 = 12.", "Do the same to the numerator.", "3 × 3 = 9."],
          answer: "9 (4 × 3 = 12, so 3 × 3 = 9)",
        },
      ],
    },
    guided: {
      title: "Together with fraction strips",
      steps: ["Check each answer with the strips.", "Say what the denominator was multiplied by."],
      items: [
        q("1/2 is how many sixths?", "3/6 (2 × 3 = 6, 1 × 3 = 3)"),
        q("2/5 is how many tenths?", "4/10 (5 × 2 = 10, 2 × 2 = 4)"),
        q("Is 2/3 equal to 6/9?", "Yes (2 × 3 = 6, 3 × 3 = 9)"),
        q("Write one fraction equal to 3/4.", "Any of 6/8, 9/12, 12/16: multiply top and bottom by the same number"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Find each missing number. Draw a strip if it helps."],
      items: [
        q("1/3 is how many twelfths?", "4/12 (3 × 4 = 12, 1 × 4 = 4)"),
        q("3/5 is how many fifteenths?", "9/15 (5 × 3 = 15, 3 × 3 = 9)"),
        q("Find the missing denominator: 1/4 = 3/n", "12 (1 × 3 = 3, 4 × 3 = 12)"),
        q("Find the missing denominator: 2/3 = 8/n", "12 (2 × 4 = 8, 3 × 4 = 12)"),
        q("Which is not equal to 1/2: 4/8, 5/10 or 3/5?", "3/5"),
        q("A number line from 0 to 1 is marked in eighths. Which mark is the same point as 3/4?", "6/8 (3 × 2 = 6, 4 × 2 = 8)"),
        q("Mia ate 2/4 of a pizza. Ari ate 4/8 of a pizza the same size. Who ate more?", "Neither: 2/4 and 4/8 are both one half"),
        q("4/5 is how many hundredths?", "80/100 (5 × 20 = 100, 4 × 20 = 80), which is 0.8"),
      ],
    },
    fastFinisher: {
      title: "Fraction families",
      steps: ["Write four fractions equal to 2/3.", "What pattern do the numerators and denominators make?"],
      items: [q("Four fractions equal to 2/3", "4/6, 6/9, 8/12, 10/15: the numerators go up in 2s and the denominators in 3s")],
    },
    support:
      "Use a fraction wall or paper strips the student folds: fold a strip in half, then in half again, and see that 1/2 lines up with 2/4. Keep to halves, quarters and eighths first, then thirds and sixths. Ask 'how many small parts fit in one big part?' before any multiplying.",
    resources: ["Fraction strips or a fraction wall", "Paper strips for folding", "Number lines from 0 to 1", "Counters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-4A": {
    version: 1,
    objective: "I can use facts I know to work out times tables to 10 × 10, and multiply by 10 and 100.",
    successCriteria: [
      "I can build a fact I don't know from one I do.",
      "I can use a multiplication fact to divide.",
      "I can explain what happens to the digits when I multiply by 10 or 100.",
    ],
    vocabulary: [
      { word: "array", meaning: "objects set out in equal rows and columns" },
      { word: "fact family", meaning: "a multiplication and the divisions that go with it" },
      { word: "place value", meaning: "the value a digit has because of where it sits" },
    ],
    warmUp: {
      title: "Quick facts",
      steps: ["Revise the 3, 4, 5 and 10 facts from Year 3.", "Call out a fact; students write the answer and the matching division."],
      items: [q("4 groups of 6", "24 (4 × 6 = 24)"), q("35 shared into 5 groups", "7 (35 ÷ 5 = 7)")],
    },
    teach: {
      explain:
        "We don't need to learn every fact on its own. We can build a fact from one we know: 7 × 6 is 7 × 5 and one more group of 7. 8 × 9 is 8 × 10 take away one 8. A fact also gives its divisions: 7 × 6 = 42, so 42 ÷ 6 = 7. When we multiply by 10, every digit moves one place to the left and a zero fills the ones place. When we multiply by 100, the digits move two places to the left.",
      workedExamples: [
        {
          problem: "Make an array of counters: 7 rows of 6. Use 7 × 5 to find 7 × 6.",
          steps: ["Cover the last column. 7 rows of 5 is 35.", "Uncover the column: one more counter in each of the 7 rows.", "35 and 7 more is 42."],
          answer: "42 (7 × 5 + 7 = 42)",
        },
        {
          problem: "Draw a place value chart and show what happens to 34 when we multiply it by 10.",
          steps: ["Write 3 in the tens and 4 in the ones.", "Move each digit one place to the left: 3 goes to the hundreds, 4 to the tens.", "Put a 0 in the empty ones place."],
          answer: "340 (34 × 10 = 340)",
        },
        {
          problem: "Find 8 × 9 using 8 × 10.",
          steps: ["8 × 10 is 80.", "That is one 8 too many.", "80 take away 8 is 72."],
          answer: "72 (8 × 10 − 8 = 72)",
        },
      ],
    },
    guided: {
      title: "Together on whiteboards",
      steps: ["Say which known fact helps.", "Write the answer and its number sentence, then hold up the board."],
      items: [
        q("Double 3 × 8 to find 6 × 8.", "48 (3 × 8 = 24, 24 + 24 = 48)"),
        q("Use 10 × 7 to find 9 × 7.", "63 (10 × 7 − 7 = 63)"),
        q("45 lots of 10", "450 (45 × 10 = 450)"),
        q("27 lots of 100", "2700 (27 × 100 = 2700)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one. Write the fact you used."],
      items: [
        q("7 × 7", "49 (7 × 7 = 49)"),
        q("4 × 9", "36 (4 × 9 = 36)"),
        q("6 × 9", "54 (6 × 9 = 54)"),
        q("56 ÷ 8", "7 (56 ÷ 8 = 7)"),
        q("63 × 10", "630 (63 × 10 = 630)"),
        q("18 × 100", "1800 (18 × 100 = 1800)"),
        q("A carton holds 10 eggs. How many eggs in 74 cartons?", "740 (74 × 10 = 740)"),
        q("The hall has 8 rows of 7 chairs. How many chairs?", "56 (8 × 7 = 56)"),
      ],
    },
    fastFinisher: {
      title: "Bigger numbers",
      steps: ["Solve each one.", "Explain your thinking to a partner."],
      items: [
        q("A school orders 100 boxes of 24 pencils. How many pencils?", "2400 (24 × 100 = 2400)"),
        q("Which is more: 36 × 10 or 4 × 100?", "4 × 100 (36 × 10 = 360, 4 × 100 = 400)"),
      ],
    },
    support:
      "Go back to arrays of counters. Find the nearest fact the student knows (× 2, × 5 or × 10) and add or take away one row. For × 10 and × 100, slide digit cards along a place value chart instead of 'adding a zero', so the student sees the digits move.",
    resources: ["Counters", "Place value charts and digit cards", "A multiplication grid to 10 × 10", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ADD-4A": {
    version: 1,
    objective: "I can round numbers to estimate, and use my estimate to check an answer.",
    successCriteria: [
      "I can round to the nearest ten or hundred.",
      "I can estimate a sum or difference by rounding first.",
      "I can tell if an answer is reasonable.",
    ],
    vocabulary: [
      { word: "round", meaning: "change a number to the nearest ten or hundred" },
      { word: "estimate", meaning: "a close answer worked out quickly" },
      { word: "reasonable", meaning: "close enough to the estimate to make sense" },
    ],
    warmUp: {
      title: "Add and take away",
      steps: ["Revise adding and subtracting three-digit numbers from Year 3.", "Students use any written method on their whiteboards."],
      items: [q("345 + 128", "473 (345 + 128 = 473)"), q("602 − 175", "427 (602 − 175 = 427)")],
    },
    teach: {
      explain:
        "To round to the nearest ten, look at the ones digit. To round to the nearest hundred, look at the tens digit. If it is 5 or more, round up; if it is less than 5, round down. Rounding lets us estimate: round each number, then add or subtract in our heads. If the exact answer is far from the estimate, we check our working.",
      workedExamples: [
        {
          problem: "On a metre ruler, mark 260 and 270 at each end. Put a counter on 267. Which ten is it closer to?",
          steps: ["Count the steps from 267 back to 260: 7.", "Count the steps from 267 on to 270: 3.", "3 steps is closer, so 267 rounds to 270."],
          answer: "270 (270 − 267 = 3, 267 − 260 = 7)",
        },
        {
          problem: "Draw a number line from 400 to 500. Mark 438. Round it to the nearest hundred.",
          steps: ["Mark the halfway point, 450.", "438 is before 450, so it is closer to 400.", "The tens digit is 3, which is less than 5: round down."],
          answer: "400 (438 − 400 = 38, 500 − 438 = 62)",
        },
        {
          problem: "Estimate 389 + 512 by rounding to the nearest hundred. Then check the exact answer.",
          steps: ["389 rounds to 400 and 512 rounds to 500.", "400 + 500 = 900.", "Exact: 389 + 512 = 901. It is close to 900, so it is reasonable."],
          answer: "About 900 (400 + 500 = 900); exact 901 (389 + 512 = 901)",
        },
      ],
    },
    guided: {
      title: "Together on whiteboards",
      steps: ["Say which digit decides the rounding.", "Write the estimate first, then decide."],
      items: [
        q("456 to the nearest ten", "460 (460 − 456 = 4)"),
        q("651 to the nearest hundred", "700 (700 − 651 = 49, 651 − 600 = 51)"),
        q("Estimate 198 + 304.", "About 500 (200 + 300 = 500)"),
        q("Jo worked out 612 take away 289 and got 423. Use an estimate to check.", "Not reasonable: about 300 (600 − 300 = 300); exact 323 (612 − 289 = 323)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Round or estimate each one. Show the rounded numbers."],
      items: [
        q("385 to the nearest ten", "390 (5 or more rounds up)"),
        q("723 to the nearest ten", "720 (723 − 720 = 3)"),
        q("849 to the nearest hundred", "800 (849 − 800 = 49)"),
        q("1250 to the nearest hundred", "1300 (5 or more rounds up)"),
        q("Estimate 412 + 289.", "About 700 (400 + 300 = 700)"),
        q("Estimate 905 − 398.", "About 500 (900 − 400 = 500)"),
        q("A farm sold 278 kg of apples on Saturday and 315 kg on Sunday. About how many kilograms in all?", "About 600 (300 + 300 = 600); exact 593 (278 + 315 = 593)"),
        q("Liam added 263 and 354 and got 517. Is that reasonable?", "No: 260 + 350 = 610, so 517 is too small; 263 + 354 = 617"),
      ],
    },
    fastFinisher: {
      title: "Rounding puzzle",
      steps: ["Find two three-digit numbers that both round to 500 (nearest hundred) and add to more than 1000."],
      items: [q("Two numbers that round to 500 and add to more than 1000", "For example 520 and 530 (520 + 530 = 1050)")],
    },
    support:
      "Use a number line with the two tens (or hundreds) at each end and the halfway point marked. The student places the number and asks 'which end is closer?'. Practise rounding to the nearest ten only, then move to hundreds.",
    resources: ["Metre rulers or blank number lines", "Counters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ALG-4A": {
    version: 1,
    objective: "I can find the missing number in an addition or subtraction equation.",
    successCriteria: [
      "I know both sides of an equals sign have the same value.",
      "I can undo addition with subtraction, and subtraction with addition.",
      "I can check my answer by putting it back in the equation.",
    ],
    vocabulary: [
      { word: "equation", meaning: "a number sentence with an equals sign" },
      { word: "unknown", meaning: "a missing number, shown as a letter or a box" },
      { word: "inverse", meaning: "the operation that undoes another one" },
    ],
    warmUp: {
      title: "Fact families",
      steps: ["Revise fact families with three-digit numbers from Year 3.", "Write 47 + 25 = 72. Students write the two subtractions that go with it."],
      items: [q("If 47 + 25 = 72, what is 72 − 25?", "47 (72 − 25 = 47)"), q("If 47 + 25 = 72, what is 72 − 47?", "25 (72 − 47 = 25)")],
    },
    teach: {
      explain:
        "An equals sign means both sides have the same value, like a balanced scale. A letter such as n stands for the number we don't know. To find it, undo what was done to it: if a number was added, subtract it; if a number was taken away, add it back. For 52 − n = 17, the missing number is the difference between 52 and 17. Always check by putting the number back in.",
      workedExamples: [
        {
          problem: "A balance scale has 18 cubes on one side. The other side has 11 cubes and a closed bag. The scale balances. How many cubes are in the bag?",
          steps: ["Both sides hold the same number of cubes.", "Take 11 cubes off each side.", "The bag balances what is left: 7 cubes."],
          answer: "7 (18 − 11 = 7)",
        },
        {
          problem: "Draw a bar model: a whole bar of 63, split into a part of 25 and a part n. Find n.",
          steps: ["The whole is 63. One part is 25.", "The missing part is the whole take away the part we know.", "Check: 25 + 38 = 63."],
          answer: "38 (63 − 25 = 38)",
        },
        {
          problem: "Find n: 52 − n = 17.",
          steps: ["Something was taken from 52 to leave 17.", "The part taken is the difference.", "Check: 52 − 35 = 17."],
          answer: "35 (52 − 17 = 35)",
        },
      ],
    },
    guided: {
      title: "Together with bar models",
      steps: ["Draw a bar model for each equation.", "Find n, then check it in the equation."],
      items: [
        q("n + 26 = 50", "24 (50 − 26 = 24)"),
        q("34 + n = 81", "47 (81 − 34 = 47)"),
        q("n − 15 = 40", "55 (40 + 15 = 55)"),
        q("90 − n = 62", "28 (90 − 62 = 28)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Find each unknown. Write the check."],
      items: [
        q("n + 38 = 75", "37 (75 − 38 = 37)"),
        q("46 + n = 100", "54 (100 − 46 = 54)"),
        q("n − 24 = 59", "83 (59 + 24 = 83)"),
        q("120 − n = 85", "35 (120 − 85 = 35)"),
        q("Find n: 65 = n + 27", "38 (65 − 27 = 38)"),
        q("Ava had some stickers. She was given 18 more and now has 53. How many did she have before?", "35 (53 − 18 = 35)"),
        q("A bus had 47 people on it. Some got off and 29 were left. How many got off?", "18 (47 − 29 = 18)"),
        q("Write an equation for 'a number plus 16 makes 40', then solve it.", "n + 16 = 40, so n is 24 (40 − 16 = 24)"),
      ],
    },
    fastFinisher: {
      title: "Two unknowns",
      steps: ["Use the first equation to find n, then use n to find m."],
      items: [q("n + n = 36 and m − n = 10. Find n and m.", "n is 18 (36 ÷ 2 = 18) and m is 28 (18 + 10 = 28)")],
    },
    support:
      "Use real objects: cubes under a cup on a balance scale, or a bar model the student draws. Say the equation as a story ('some cubes and 26 more make 50'). Keep numbers under 20 until the student can explain which operation undoes which.",
    resources: ["A balance scale or two plates", "Linking cubes and a paper bag or cup", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MEAS-4A": {
    version: 1,
    objective: "I can find the perimeter and the area of a rectangle.",
    successCriteria: [
      "I know perimeter is the distance around and area is the space inside.",
      "I can add the sides to find the perimeter.",
      "I can multiply rows by columns to find the area in square units.",
    ],
    vocabulary: [
      { word: "perimeter", meaning: "the total distance around the edge of a shape" },
      { word: "area", meaning: "how much flat space a shape covers" },
      { word: "square centimetre", meaning: "a square 1 cm long and 1 cm wide, used to measure area" },
    ],
    warmUp: {
      title: "Metric units",
      steps: ["Revise changing metric units from Year 3.", "Students write each answer on their whiteboards."],
      items: [q("3 metres in centimetres", "300 (3 × 100 = 300)"), q("2 kilograms in grams", "2000 (2 × 1000 = 2000)")],
    },
    teach: {
      explain:
        "Perimeter is the distance all the way around a shape. For a rectangle we add the four sides: length, width, length, width. Area is how much space is inside, counted in squares. A rectangle is rows of squares, so the area is the number of rows times the number of squares in each row. Perimeter is measured in cm or m; area in square cm or square metres.",
      workedExamples: [
        {
          problem: "Make a rectangle from square tiles, 5 tiles long and 3 tiles wide. What is its area?",
          steps: ["There are 3 rows.", "Each row has 5 tiles.", "3 rows of 5 tiles is 15 tiles."],
          answer: "15 square units (5 × 3 = 15)",
        },
        {
          problem: "Draw a rectangle 6 cm long and 4 cm wide on 1 cm grid paper. What is its perimeter?",
          steps: ["Trace around the edge with a finger.", "Add the sides: 6, then 4, then 6, then 4.", "6 + 4 + 6 + 4 = 20."],
          answer: "20 cm (6 + 4 + 6 + 4 = 20)",
        },
        {
          problem: "A garden bed is 9 m long and 5 m wide. Find its perimeter and its area.",
          steps: ["Perimeter: 9 + 5 + 9 + 5 = 28.", "Area: 5 rows of 9 square metres, 9 × 5 = 45."],
          answer: "28 m (9 + 5 + 9 + 5 = 28) and 45 square metres (9 × 5 = 45)",
        },
      ],
    },
    guided: {
      title: "Together on grid paper",
      steps: ["Draw each shape on grid paper.", "Decide first: is it perimeter or area?"],
      items: [
        q("Perimeter of a square with 7 cm sides", "28 cm (4 × 7 = 28)"),
        q("Area of a rectangle 8 cm by 3 cm", "24 square cm (8 × 3 = 24)"),
        q("A rectangle has an area of 30 square cm and a length of 6 cm. How wide is it?", "5 cm (30 ÷ 6 = 5)"),
        q("Perimeter of a rectangle 10 m by 2 m", "24 m (10 + 2 + 10 + 2 = 24)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each one. Write the units."],
      items: [
        q("Area of a 7 cm by 4 cm rectangle", "28 square cm (7 × 4 = 28)"),
        q("Perimeter of a 7 cm by 4 cm rectangle", "22 cm (7 + 4 + 7 + 4 = 22)"),
        q("Area of a square with 6 m sides", "36 square metres (6 × 6 = 36)"),
        q("A classroom rug is 3 m by 2 m. What is its area?", "6 square metres (3 × 2 = 6)"),
        q("How much fencing goes around a paddock 20 m long and 15 m wide?", "70 m (20 + 15 + 20 + 15 = 70)"),
        q("A rectangle has a perimeter of 18 cm and a length of 5 cm. How wide is it?", "4 cm (18 − 5 − 5 = 8, 8 ÷ 2 = 4)"),
        q("Draw two different rectangles with an area of 12 square cm.", "Any two of 1 by 12, 2 by 6, 3 by 4 (2 × 6 = 12, 3 × 4 = 12)"),
        q("Which has the bigger area: 5 m by 4 m, or 6 m by 3 m?", "5 m by 4 m (5 × 4 = 20, 6 × 3 = 18)"),
      ],
    },
    fastFinisher: {
      title: "Same perimeter, different area",
      steps: ["Draw every rectangle with whole-number sides and a perimeter of 20 cm.", "Which one has the largest area?"],
      items: [q("Largest area with a perimeter of 20 cm", "5 cm by 5 cm (5 × 5 = 25); next is 6 cm by 4 cm (6 × 4 = 24)")],
    },
    support:
      "Build the rectangle with square tiles. For perimeter, run a finger or a piece of string around the outside; for area, count the tiles row by row. Colour the outside edge and the inside squares in different colours so the student sees two different things being measured.",
    resources: ["Square tiles", "1 cm grid paper", "Rulers", "String", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-TIME-4A": {
    version: 1,
    objective: "I can work out how long something takes when it goes past midday.",
    successCriteria: [
      "I know am is before midday and pm is after midday.",
      "I can jump to the next hour, then to midday, then on.",
      "I can give a length of time in hours and minutes, or in minutes.",
    ],
    vocabulary: [
      { word: "am", meaning: "times from midnight to midday" },
      { word: "pm", meaning: "times from midday to midnight" },
      { word: "midday", meaning: "12 o'clock in the middle of the day" },
      { word: "duration", meaning: "how long something takes" },
    ],
    warmUp: {
      title: "Units of time",
      steps: ["Revise changing units of time from Year 3.", "Students write each answer on their whiteboards."],
      items: [q("2 hours in minutes", "120 (2 × 60 = 120)"), q("1 hour 20 minutes in minutes", "80 (60 + 20 = 80)")],
    },
    teach: {
      explain:
        "The day starts at midnight. Times from midnight to midday are am; times from midday to midnight are pm. To find how long something takes, jump in friendly steps on a timeline: first to the next o'clock, then whole hours to midday, then on to the end time. Add the jumps. We can give the answer in hours and minutes, or change it all to minutes: 1 hour is 60 minutes.",
      workedExamples: [
        {
          problem: "Use a geared clock. Start at 10:30 am and turn the hands to 1:15 pm. How long is it?",
          steps: ["10:30 am to 11:00 am is 30 minutes.", "11:00 am to midday is 60 minutes.", "Midday to 1:00 pm is 60 minutes, then 15 minutes to 1:15 pm.", "30 + 60 + 60 + 15 = 165."],
          answer: "165 minutes, or 2 h 45 min (30 + 60 + 60 + 15 = 165)",
        },
        {
          problem: "Draw a timeline from 11:20 am to 2:00 pm. How long is it?",
          steps: ["Jump 40 minutes to midday.", "Jump 2 hours to 2:00 pm.", "40 + 60 + 60 = 160."],
          answer: "160 minutes, or 2 h 40 min (40 + 60 + 60 = 160)",
        },
        {
          problem: "A movie starts at 11:45 am and runs for 1 hour 50 minutes. When does it finish?",
          steps: ["1 hour 50 minutes is 110 minutes (60 + 50 = 110).", "15 minutes takes us to midday. That leaves 95 minutes (110 − 15 = 95).", "95 minutes is 1 h 35 min after midday."],
          answer: "1:35 pm",
        },
      ],
    },
    guided: {
      title: "Together on timelines",
      steps: ["Draw a timeline and mark midday.", "Make the jumps together, then add them."],
      items: [
        q("How long from 9:40 am to 12:15 pm?", "155 minutes (20 + 60 + 60 + 15 = 155)"),
        q("Is breakfast at half past 7 am or pm?", "am"),
        q("How long from 11:50 am to 1:10 pm?", "80 minutes (10 + 60 + 10 = 80)"),
        q("Swimming starts at 10:15 am and lasts 2 hours. When does it end?", "12:15 pm"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Draw a timeline for each one. Show your jumps."],
      items: [
        q("How long from 8:45 am to 11:00 am?", "135 minutes (15 + 60 + 60 = 135)"),
        q("How long from 10:00 am to 3:30 pm?", "330 minutes, or 5 h 30 min (5 × 60 + 30 = 330)"),
        q("How long from 11:35 am to 12:20 pm?", "45 minutes (25 + 20 = 45)"),
        q("Lunch starts at 12:40 pm and ends at 1:25 pm. How long is lunch?", "45 minutes (20 + 25 = 45)"),
        q("A bushwalk starts at 9:30 am and takes 3 h 15 min. When does it end?", "12:45 pm"),
        q("A train leaves Central at 10:50 am and gets to Katoomba at 12:45 pm. How long is the trip?", "115 minutes (10 + 60 + 45 = 115)"),
        q("Write 'quarter to two in the afternoon' with am or pm.", "1:45 pm"),
        q("Which is longer: 9:15 am to 11:45 am, or 11:30 am to 1:50 pm?", "9:15 am to 11:45 am: 150 minutes (45 + 60 + 45 = 150), against 140 minutes (30 + 60 + 50 = 140)"),
      ],
    },
    fastFinisher: {
      title: "Plan a Saturday",
      steps: ["Soccer is from 9:45 am to 11:15 am. A picnic is from 12:30 pm to 1:10 pm.", "How many minutes is that altogether?"],
      items: [q("Soccer plus the picnic, in minutes", "130 minutes (90 + 40 = 130)")],
    },
    support:
      "Use a geared clock and a paper timeline with midday marked in red. Make only o'clock jumps at first (9:00 am to 2:00 pm), then add one half-hour jump. Write each jump on the timeline before adding them.",
    resources: ["Geared clocks", "Blank paper timelines", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ANG-4A": {
    version: 1,
    objective: "I can name angles by comparing them with a right angle, and find lines of symmetry.",
    successCriteria: [
      "I can tell if an angle is acute, right, obtuse, straight or reflex.",
      "I can use a right-angle tester to check.",
      "I can find the lines of symmetry in a shape or letter.",
    ],
    vocabulary: [
      { word: "angle", meaning: "the amount of turn between two arms that meet at a point" },
      { word: "right angle", meaning: "a quarter turn, like the corner of a page" },
      { word: "acute", meaning: "smaller than a right angle" },
      { word: "obtuse", meaning: "bigger than a right angle but smaller than a straight angle" },
      { word: "reflex", meaning: "bigger than a straight angle but less than a full turn" },
      { word: "revolution", meaning: "a full turn, all the way round" },
      { word: "line of symmetry", meaning: "a fold line where both halves match exactly" },
    ],
    warmUp: {
      title: "Sides and corners",
      steps: ["Revise 2D shapes from Year 2: show a shape, students write how many sides and corners.", "Ask which shapes have square corners."],
      items: [q("Sides on a hexagon", "6"), q("Which has square corners: a rectangle or a triangle?", "a rectangle")],
    },
    teach: {
      explain:
        "An angle is an amount of turn. We compare angles with a right angle, a quarter turn. Smaller than a right angle is acute. Between a right angle and a straight line is obtuse. Two right angles make a straight angle, a half turn. More than a straight angle is reflex, and a full turn is a revolution. A line of symmetry is a fold line: both halves match exactly.",
      workedExamples: [
        {
          problem: "Fold a piece of paper twice to make a right-angle tester. Use it on a clock face showing 2:00, 3:00 and 5:00.",
          steps: ["Put the corner of the tester where the hands meet.", "At 2:00 the gap is smaller than the tester; at 3:00 it fits exactly.", "At 5:00 the gap is bigger than the tester but less than a straight line."],
          answer: "2:00 acute, 3:00 right angle, 5:00 obtuse",
        },
        {
          problem: "Draw the capital letters H, E and N. Draw every line of symmetry you can find.",
          steps: ["H folds down the middle and across the middle.", "E folds only across the middle.", "N does not fold so the halves match."],
          answer: "H has 2 lines, E has 1 line, N has none",
        },
        {
          problem: "A regular hexagon has 6 equal sides. How many lines of symmetry does it have?",
          steps: ["Lines through opposite corners: 3.", "Lines through the middles of opposite sides: 3.", "3 + 3 = 6."],
          answer: "6 lines (3 + 3 = 6)",
        },
      ],
    },
    guided: {
      title: "Together with testers and mirrors",
      steps: ["Check each angle with the right-angle tester.", "Check each line of symmetry with a mirror or by folding."],
      items: [
        q("Clock hands at 4:00: what kind of angle?", "obtuse"),
        q("A turn of three quarters: what kind of angle?", "reflex"),
        q("Lines of symmetry in a rectangle that is not a square", "2: one across, one up and down"),
        q("Find a right angle in the room.", "Any square corner: a door, a desk, a book"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Name each angle or count the lines of symmetry. Draw if it helps."],
      items: [
        q("The angle at the bottom of the letter V", "acute"),
        q("The angle in the letter L", "a right angle"),
        q("A door opened just a little way", "acute"),
        q("Two right angles together make…", "a straight angle"),
        q("Lines of symmetry in a triangle with three equal sides", "3"),
        q("Does the letter Z have a line of symmetry?", "No"),
        q("How many right angles make a revolution?", "4 (1 + 1 + 1 + 1 = 4)"),
        q("Which letter has a line of symmetry: M, S or G?", "M"),
      ],
    },
    fastFinisher: {
      title: "Design a shape",
      steps: ["Draw a shape with exactly one line of symmetry and at least one obtuse angle.", "Mark the line of symmetry and the obtuse angle."],
      items: [q("A shape with one line of symmetry and an obtuse angle", "For example a kite or an arrowhead with a wide angle at the top")],
    },
    support:
      "Give the student a paper right-angle tester and let them sort real objects into 'smaller', 'fits' and 'bigger'. Name the groups acute, right and obtuse only after sorting. For symmetry, cut out the shape and fold it, or hold a small mirror on the line.",
    resources: ["Paper for right-angle testers", "A geared clock", "Small mirrors", "Cut-out shapes and letters", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
