// @featuretrace:lesson-plans — Year 5 Mathematics lesson plans (LP-10), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: MATHS_5_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/maths.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// Concrete → pictorial → abstract: worked example 1 uses objects (MAB, tiles, fraction strips, coins, a clock), 2 a drawing,
// 3 numbers only. Every calculation's answer carries its number sentence; the content test re-does every sentence.
// Remainders are written in words ("8 remainder 3 (7 × 8 + 3 = 59)"), never "= 8 r 3", so the sentence stays true.
// Prompts never repeat a Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-10-content-year-5.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 5 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };

export const MATHS_5_PLANS: Record<string, LessonPlan> = {
  "MA-DEC-5A": {
    version: 1,
    objective: "I can compare and order decimals with up to three decimal places.",
    successCriteria: [
      "I can say the value of each digit to thousandths.",
      "I can line up the decimal points and compare from the left.",
      "I know a longer decimal is not always a bigger number.",
    ],
    vocabulary: [
      { word: "tenth", meaning: "one of 10 equal parts of a whole: 0.1" },
      { word: "hundredth", meaning: "one of 100 equal parts of a whole: 0.01" },
      { word: "thousandth", meaning: "one of 1000 equal parts of a whole: 0.001" },
      { word: "place holder", meaning: "a zero that keeps the other digits in their places, as in 0.050" },
    ],
    warmUp: {
      title: "Tenths and hundredths",
      steps: [
        "Revise Year 4 decimals: write a decimal with tenths and hundredths on the board and read it together.",
        "Students write each decimal on their whiteboard and say the value of each digit.",
      ],
      items: [
        q("Write 7 tenths and 3 hundredths as a decimal.", "0.73 (0.7 + 0.03 = 0.73)"),
        q("Write 45 hundredths as a decimal.", "0.45 (45 ÷ 100 = 0.45)"),
      ],
    },
    teach: {
      explain:
        "Each place to the right of the decimal point is ten times smaller than the place before: tenths, then hundredths, then thousandths. To compare two decimals, line up the decimal points and compare digits from the left. The first place where the digits differ decides which number is larger. Writing zeros on the end does not change a decimal's value (0.8 is the same as 0.800), so it helps to give every number the same number of places before you compare. A decimal with more digits is not always larger: 0.8 is larger than 0.795.",
      workedExamples: [
        {
          problem: "Let the big MAB cube be one whole, so a flat is a tenth, a long is a hundredth and a small cube is a thousandth. Build 0.4 and 0.356. Which is larger?",
          steps: ["0.4 is 4 flats.", "0.356 is 3 flats, 5 longs and 6 small cubes.", "Compare the flats first: 4 flats is more than 3 flats, so we stop there."],
          answer: "The larger is 0.4, because 0.400 > 0.356",
        },
        {
          problem: "Draw a number line from 2.1 to 2.2 marked in hundredths. Mark 2.15 and 2.105. Which is smaller?",
          steps: ["Mark 2.11, 2.12 … 2.19 between the ends.", "2.15 sits halfway along.", "2.105 sits halfway between 2.10 and 2.11, much closer to 2.1."],
          answer: "The smaller is 2.105 (2.105 < 2.150)",
        },
        {
          problem: "Order from smallest to largest: 3.07, 3.7, 3.071, 3.017.",
          steps: ["Write each with three places: 3.070, 3.700, 3.071, 3.017.", "All have 3 ones. Compare tenths: only 3.700 has 7 tenths, so it is largest.", "Compare the rest by hundredths, then thousandths: 3.017, then 3.070, then 3.071."],
          answer: "Smallest first: 3.017, 3.07, 3.071, 3.7",
        },
      ],
    },
    guided: {
      title: "Together on a place value chart",
      steps: ["Write each number in the chart, lining up the decimal points.", "Fill empty places with zeros.", "Compare column by column from the left, out loud together."],
      items: [
        q("Which parcel is heavier: 1.25 kg or 1.205 kg?", "1.25 kg (1.250 > 1.205)"),
        q("Write 0.6 with three decimal places.", "0.600"),
        q("Order these swim times from fastest to slowest: 32.45 s, 32.5 s, 32.405 s.", "Fastest first: 32.405 s, 32.45 s, 32.5 s (the smallest time is the fastest)"),
        q("Write a decimal between 0.7 and 0.71.", "Any, for example 0.705 (0.700 < 0.705 < 0.710)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each question.", "Use the place value chart if you need it."],
      items: [
        q("Put < or > between 0.47 and 0.407.", "0.47 > 0.407"),
        q("Put < or > between 5.099 and 5.1.", "5.099 < 5.1"),
        q("Which ribbon is longer: 2.3 m or 2.298 m?", "2.3 m (2.300 > 2.298)"),
        q("Order from smallest: 0.9, 0.09, 0.909, 0.099.", "0.09, 0.099, 0.9, 0.909"),
        q("What is the value of the 6 in 4.316?", "6 thousandths (0.006)"),
        q("Write 2 ones, 4 tenths and 7 thousandths as a decimal.", "2.407 (2 + 0.4 + 0.007 = 2.407)"),
        q("Three long jumps measured 3.85 m, 3.805 m and 3.9 m. Which jump won?", "3.9 m (3.900 is the largest)"),
        q("Mia says 0.125 is bigger than 0.5 because it has more digits. Is she right?", "No: 0.5 is 0.500, and 5 tenths is more than 1 tenth"),
      ],
    },
    fastFinisher: {
      title: "Digit challenge",
      steps: ["Use the digits 3, 0 and 7 once each after '0.'.", "Make the largest and the smallest decimal you can."],
      items: [q("Largest and smallest decimal of the form 0.___ using 3, 0 and 7 once each", "Largest 0.730, smallest 0.037")],
    },
    support:
      "Use a place value chart with columns for ones, tenths, hundredths and thousandths. Have the student write each number in the chart and fill every empty place with a zero, so both numbers have the same number of digits. Then compare one column at a time from the left. Build the numbers with MAB if they still choose the longer number.",
    resources: ["Place value chart to thousandths", "MAB (base-ten blocks)", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-5A": {
    version: 1,
    objective: "I can find all the factors of a number and list its multiples.",
    successCriteria: ["I can find factor pairs by making arrays.", "I can tell if a number is a multiple of another.", "I know when I have found every factor."],
    vocabulary: [
      { word: "factor", meaning: "a whole number that divides another exactly, with no remainder" },
      { word: "factor pair", meaning: "two factors that multiply to make the number, like 3 and 6 for 18" },
      { word: "multiple", meaning: "the answer when a number is multiplied by a whole number; what you say when you skip count" },
      { word: "prime number", meaning: "a number with exactly two factors: 1 and itself" },
    ],
    warmUp: {
      title: "Fast facts",
      steps: ["Revise Year 4 facts to 10 × 10 and multiplying by 10 and 100.", "Call out facts; students write the answer and hold up their board."],
      items: [q("7 × 8", "56 (7 × 8 = 56)"), q("36 × 100", "3600 (36 × 100 = 3600)")],
    },
    teach: {
      explain:
        "A factor of a number divides it exactly. Factors come in pairs that multiply to make the number: 2 and 9 are a factor pair of 18. To find every factor, test 1, 2, 3 and so on in order, and stop when the pairs start to repeat. A multiple is what you get when you multiply a number by 1, 2, 3 …, the numbers you say when you skip count. Every number is a multiple of each of its factors: 18 is a multiple of 6 because 6 is a factor of 18.",
      workedExamples: [
        {
          problem: "Use 18 counters to make every rectangle (array) you can. What are the factors of 18?",
          steps: ["1 row of 18: 1 × 18 = 18.", "2 rows of 9: 2 × 9 = 18.", "3 rows of 6: 3 × 6 = 18.", "4 rows and 5 rows leave counters over. 6 rows of 3 is the 3 × 6 array turned around, so we stop."],
          answer: "6 factors: 1, 2, 3, 6, 9 and 18 (2 × 9 = 18, 3 × 6 = 18)",
        },
        {
          problem: "Draw a number line from 0 to 50 and jump in sevens. What are the first five multiples of 7?",
          steps: ["Start at 0 and draw jumps of 7.", "Write where each jump lands: 7, 14, 21, 28, 35."],
          answer: "7, 14, 21, 28 and 35 (5 × 7 = 35)",
        },
        {
          problem: "Find every factor pair of 36.",
          steps: ["Test 1, 2, 3, 4: they all divide 36.", "5 does not divide 36. 6 × 6 = 36 is a pair with the same number twice.", "The next test, 9, is already in a pair, so we stop."],
          answer: "9 factors (1 × 36 = 36, 2 × 18 = 36, 3 × 12 = 36, 4 × 9 = 36, 6 × 6 = 36)",
        },
      ],
    },
    guided: {
      title: "Together with arrays and whiteboards",
      steps: ["Build or draw an array for each factor question.", "Skip count together for the multiples."],
      items: [
        q("List all the factors of 24.", "8 factors: 1, 2, 3, 4, 6, 8, 12, 24 (1 × 24 = 24, 2 × 12 = 24, 3 × 8 = 24, 4 × 6 = 24)"),
        q("Write the first six multiples of 9.", "9, 18, 27, 36, 45, 54 (6 × 9 = 54)"),
        q("Is 72 a multiple of 8?", "Yes (8 × 9 = 72)"),
        q("Muffins come in packs of 6. Can you buy exactly 40 muffins?", "No: 6 × 6 = 36 and 6 × 7 = 42, so 40 is not a multiple of 6"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each question.", "Write the factor pairs or the multiplication that proves your answer."],
      items: [
        q("List all the factors of 15.", "1, 3, 5, 15 (1 × 15 = 15, 3 × 5 = 15)"),
        q("List all the factors of 32.", "1, 2, 4, 8, 16, 32 (1 × 32 = 32, 2 × 16 = 32, 4 × 8 = 32)"),
        q("Write the first five multiples of 11.", "11, 22, 33, 44, 55 (5 × 11 = 55)"),
        q("Is 5 a factor of 85?", "Yes (5 × 17 = 85)"),
        q("Is 3 a factor of 50?", "No: 3 × 16 = 48 and 3 × 17 = 51"),
        q("Which number is a multiple of both 4 and 6: 18, 24 or 30?", "24 (4 × 6 = 24)"),
        q("A number has the factor pair 7 and 8. What is the number?", "56 (7 × 8 = 56)"),
        q("Chairs go in rows of 12. Can 96 chairs be set out in full rows?", "Yes: 8 rows (12 × 8 = 96)"),
      ],
    },
    fastFinisher: {
      title: "Primes and common multiples",
      steps: ["Find the prime numbers in the range.", "Find the smallest number in all three times tables."],
      items: [
        q("Find every prime number between 20 and 40.", "23, 29, 31 and 37"),
        q("What is the smallest number that is a multiple of 4, 5 and 6?", "60 (4 × 15 = 60, 5 × 12 = 60, 6 × 10 = 60)"),
      ],
    },
    support:
      "Give the student counters or grid paper and let them build arrays. Work through 1, 2, 3 … in order and record each pair in a two-column table, so they can see when the pairs start to repeat. Keep a multiplication grid on the desk for checking. Start with numbers under 30.",
    resources: ["Counters", "1 cm grid paper", "Multiplication grid", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-FRAC-5A": {
    version: 1,
    objective: "I can add and subtract fractions that have the same denominator.",
    successCriteria: ["I know the denominator stays the same.", "I can add or subtract the numerators.", "I can write an answer more than one whole as a mixed numeral."],
    vocabulary: [
      { word: "numerator", meaning: "the top number: how many parts we have" },
      { word: "denominator", meaning: "the bottom number: how many equal parts make one whole" },
      { word: "mixed numeral", meaning: "a whole number and a fraction, like 1 2/5" },
    ],
    warmUp: {
      title: "Equivalent fractions",
      steps: ["Revise Year 4 equivalent fractions with the fraction wall.", "Students find the matching fraction and say how they multiplied."],
      items: [q("1/2 is the same as how many eighths?", "4/8 (1 × 4 = 4, 2 × 4 = 8)"), q("3/4 is the same as how many twelfths?", "9/12 (3 × 3 = 9, 4 × 3 = 12)")],
    },
    teach: {
      explain:
        "The denominator tells us the size of the parts. When two fractions have the same denominator, the parts are the same size, so we only add or take away the numerators. The denominator does not change: 3 eighths and 2 eighths make 5 eighths, just as 3 apples and 2 apples make 5 apples. If the answer has more parts than make one whole, write it as a mixed numeral: 7/5 is 5/5 and 2/5 more, so 1 2/5. To take a fraction from 1, first write 1 with the same denominator: 1 is 10/10 when taking away tenths, and 8/8 when taking away eighths.",
      workedExamples: [
        {
          problem: "With fraction strips cut into eighths, show 3/8 of a pizza and then add 4/8 more.",
          steps: ["Lay down 3 eighth pieces.", "Add 4 more eighth pieces.", "Count the eighth pieces: 7. The pieces are still eighths."],
          answer: "7/8 (3 + 4 = 7 eighths)",
        },
        {
          problem: "Draw a bar split into 6 equal parts. Shade 5/6, then cross out 2/6. What is left?",
          steps: ["Shade 5 of the 6 parts.", "Cross out 2 of the shaded parts.", "3 shaded parts are left."],
          answer: "3/6, which is the same as 1/2 (5 − 2 = 3 sixths)",
        },
        {
          problem: "Work out 4/5 + 3/5.",
          steps: ["Same denominator, so add the numerators: 4 + 3 = 7.", "7/5 is more than one whole, because 5/5 is one whole.", "7/5 is 1 whole and 2/5 more."],
          answer: "7/5, or 1 2/5 (4 + 3 = 7 fifths)",
        },
      ],
    },
    guided: {
      title: "Together with fraction strips",
      steps: ["Model each one with strips first.", "Then write the number sentence with fractions."],
      items: [
        q("Add 2/7 and 3/7.", "5/7 (2 + 3 = 5 sevenths)"),
        q("Take 5/12 from 11/12.", "6/12, or 1/2 (11 − 5 = 6 twelfths)"),
        q("Lena ate 3/8 of a pizza and Tom ate 2/8. How much did they eat together?", "5/8 (3 + 2 = 5 eighths)"),
        q("Work out 1 − 3/10.", "7/10 (1 is 10/10, and 10 − 3 = 7 tenths)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Write each answer as a fraction.", "Change an answer bigger than one whole to a mixed numeral."],
      items: [
        q("3/5 + 1/5", "4/5 (3 + 1 = 4 fifths)"),
        q("6/9 − 4/9", "2/9 (6 − 4 = 2 ninths)"),
        q("5/12 + 4/12", "9/12, or 3/4 (5 + 4 = 9 twelfths)"),
        q("7/10 − 7/10", "0 (7 − 7 = 0)"),
        q("5/6 + 4/6", "9/6, or 1 3/6, or 1 1/2 (5 + 4 = 9 sixths)"),
        q("A ribbon is 1 m long. Ava cuts off 4/10 of it. What fraction is left?", "6/10 (10 − 4 = 6 tenths)"),
        q("Jack walked 2/4 km to school and then 3/4 km to the park. How far did he walk altogether?", "5/4 km, or 1 1/4 km (2 + 3 = 5 quarters)"),
        q("Find the missing fraction: 4/8 + ? makes 7/8.", "3/8 (7 − 4 = 3 eighths)"),
      ],
    },
    fastFinisher: {
      title: "Make one whole",
      steps: ["Find pairs of fifths that make one whole.", "Try a pair with different denominators."],
      items: [
        q("Write three different pairs of fifths that add to 1.", "Any three, for example 1/5 and 4/5, 2/5 and 3/5, 5/5 and 0/5"),
        q("Add 1/3 and 1/6. (Hint: change the thirds to sixths first.)", "3/6, or 1/2 (1/3 is 2/6, and 2 + 1 = 3 sixths)"),
      ],
    },
    support:
      "Have the student say the denominator as a word: '3 eighths add 2 eighths'. That makes it like adding apples, and they stop adding the denominators. Use fraction strips for every question until they can explain why the denominator stays the same.",
    resources: ["Fraction strips or a fraction wall", "Paper strips for drawing bars", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-DEC-5B": {
    version: 1,
    objective: "I can find 10%, 25% and 50% of an amount.",
    successCriteria: ["I know per cent means out of 100.", "I can match 50%, 25% and 10% to 1/2, 1/4 and 1/10.", "I can use this to work out a discount."],
    vocabulary: [
      { word: "per cent (%)", meaning: "out of 100; 25% means 25 out of every 100" },
      { word: "percentage", meaning: "a part of an amount written as a number out of 100" },
      { word: "discount", meaning: "the amount taken off a price in a sale" },
    ],
    warmUp: {
      title: "Fractions and halves",
      steps: ["Revise the last lesson: add two fractions with the same denominator.", "Then halve some numbers quickly on whiteboards."],
      items: [q("3/10 + 4/10", "7/10 (3 + 4 = 7 tenths)"), q("Halve 86.", "43 (86 ÷ 2 = 43)")],
    },
    teach: {
      explain:
        "Per cent means 'out of 100'. A 10 by 10 grid has 100 squares, so shading 25 squares shades 25%. Three percentages match fractions we know: 50% is 1/2, 25% is 1/4 and 10% is 1/10. So to find 50% of an amount, halve it (divide by 2). To find 25%, divide by 4, or halve it and halve again. To find 10%, divide by 10. Shops use percentages in sales: '25% off' tells you how much of the price is taken away.",
      workedExamples: [
        {
          problem: "Share $20 in $1 coins into 4 equal piles. How much is 25% of $20?",
          steps: ["25% is 1/4, so we need one of 4 equal piles.", "Deal the coins into 4 piles, one at a time.", "Each pile has 5 coins."],
          answer: "$5 ($20 ÷ 4 = $5)",
        },
        {
          problem: "Draw a bar for an 80 km bike ride and split it into 10 equal parts. What is 10% of the ride?",
          steps: ["10% is 1/10, so one part of the bar.", "Each of the 10 parts is 80 ÷ 10 = 8 km."],
          answer: "8 km (80 ÷ 10 = 8)",
        },
        {
          problem: "Find 25% of 360.",
          steps: ["25% is 1/4: halve, then halve again.", "Half of 360: 360 ÷ 2 = 180.", "Half of 180: 180 ÷ 2 = 90."],
          answer: "90 (360 ÷ 4 = 90)",
        },
      ],
    },
    guided: {
      title: "Together: shop sale",
      steps: ["Read each problem together and name the fraction first.", "Write the division, then the answer."],
      items: [
        q("A $60 T-shirt is 50% off. How much do you save?", "$30 ($60 ÷ 2 = $30)"),
        q("10% of 250 students walk to school. How many walk?", "25 (250 ÷ 10 = 25)"),
        q("25% of 48 lollies are red. How many are red?", "12 (48 ÷ 4 = 12)"),
        q("Which is more: 10% of 90 or 25% of 40?", "25% of 40 (90 ÷ 10 = 9, 40 ÷ 4 = 10)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Name the fraction, then divide.", "Write the number sentence next to each answer."],
      items: [
        q("Find 50% of 140.", "70 (140 ÷ 2 = 70)"),
        q("Find 10% of 70.", "7 (70 ÷ 10 = 7)"),
        q("Find 25% of 120.", "30 (120 ÷ 4 = 30)"),
        q("Find 10% of $45.", "$4.50 ($45 ÷ 10 = $4.50)"),
        q("A $36 book is 25% off. How much is taken off?", "$9 ($36 ÷ 4 = $9)"),
        q("A school has 600 students and 10% ride a bike. How many ride?", "60 (600 ÷ 10 = 60)"),
        q("A 2 L jug is 50% full. How many millilitres are in it?", "1000 mL (2000 ÷ 2 = 1000)"),
        q("Runners cost $80 and are 25% off. What is the sale price?", "$60 ($80 ÷ 4 = $20, $80 − $20 = $60)"),
      ],
    },
    fastFinisher: {
      title: "Build other percentages",
      steps: ["Use the percentages you know to make new ones.", "Explain your method to a partner."],
      items: [
        q("Find 75% of 80 using 50% and 25%.", "60 (80 ÷ 2 = 40, 80 ÷ 4 = 20, 40 + 20 = 60)"),
        q("Find 5% of 120. (Hint: 5% is half of 10%.)", "6 (120 ÷ 10 = 12, 12 ÷ 2 = 6)"),
      ],
    },
    support:
      "Shade a 10 by 10 grid to show 50%, 25% and 10%, and stick it on the desk. For each question, the student first says the fraction ('25% is a quarter'), then divides. Use play money and amounts that divide easily (40, 80, 100) before moving to harder ones.",
    resources: ["10 by 10 grids", "Play money", "A shop catalogue page", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-5B": {
    version: 1,
    objective: "I can multiply by a two-digit number and decide what to do with a remainder.",
    successCriteria: [
      "I can split a two-digit number into tens and ones to multiply.",
      "I can divide and write the remainder.",
      "I can decide whether to round up, round down or share the remainder in a problem.",
    ],
    vocabulary: [
      { word: "area model", meaning: "a rectangle split into parts to show a multiplication" },
      { word: "partial product", meaning: "the answer to one part of a split multiplication" },
      { word: "remainder", meaning: "what is left over when a number does not divide exactly" },
    ],
    warmUp: {
      title: "Times by tens and hundreds",
      steps: ["Revise Year 4: multiply by 10 and 100 using a known fact.", "Students say the fact they used."],
      items: [q("40 × 7", "280 (4 × 7 = 28, 28 × 10 = 280)"), q("6 × 900", "5400 (6 × 9 = 54, 54 × 100 = 5400)")],
    },
    teach: {
      explain:
        "To multiply by a two-digit number, split it into tens and ones and multiply each part. For 24 × 13: 24 × 10 = 240 and 24 × 3 = 72, then add the partial products: 240 + 72 = 312. An area model keeps the parts tidy. When we divide, sometimes a number is left over: 47 ÷ 5 is 9 remainder 2, because 5 × 9 + 2 = 47. In a problem, the remainder needs a decision. Round up when everyone must be included (a bus for the last few students). Round down when only full groups count (full boxes). Share it when it can be split (dollars into cents).",
      workedExamples: [
        {
          problem: "Build 14 × 12 with MAB blocks on a grid, in the shape of a rectangle.",
          steps: ["Split 14 into 10 and 4, and 12 into 10 and 2.", "10 × 10 is one flat: 100. 10 × 2 is 2 longs: 20.", "4 × 10 is 4 longs: 40. 4 × 2 is 8 small cubes: 8.", "Add the parts."],
          answer: "168 (100 + 20 + 40 + 8 = 168)",
        },
        {
          problem: "Draw an area model for 26 × 15.",
          steps: ["Draw a rectangle. Split one side into 20 and 6, the other into 10 and 5.", "Fill each part: 20 × 10 = 200, 20 × 5 = 100, 6 × 10 = 60, 6 × 5 = 30.", "Add the four parts."],
          answer: "390 (200 + 100 + 60 + 30 = 390)",
        },
        {
          problem: "A bus holds 45 people. 160 students are going on camp. How many buses are needed?",
          steps: ["Divide: 45 × 3 = 135, and 160 − 135 = 25.", "3 buses leave 25 students behind, so round up.", "4 buses hold 45 × 4 = 180, enough for 160."],
          answer: "4 buses (160 ÷ 45 is 3 remainder 25)",
        },
      ],
    },
    guided: {
      title: "Together with area models",
      steps: ["Draw the area model or the division together.", "Decide together what the remainder means."],
      items: [
        q("32 × 14", "448 (320 + 128 = 448)"),
        q("Write 59 ÷ 7 with a remainder.", "8 remainder 3 (7 × 8 + 3 = 59)"),
        q("A carton holds 12 eggs. How many cartons can be filled with 100 eggs?", "8 full cartons (12 × 8 + 4 = 100); the 4 left over do not fill a carton"),
        q("27 × 21", "567 (540 + 27 = 567)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Show the partial products or the division.", "For a problem, write what you did with the remainder."],
      items: [
        q("23 × 15", "345 (230 + 115 = 345)"),
        q("41 × 12", "492 (410 + 82 = 492)"),
        q("56 × 13", "728 (560 + 168 = 728)"),
        q("Write 65 ÷ 8 with a remainder.", "8 remainder 1 (8 × 8 + 1 = 65)"),
        q("Write 125 ÷ 4 with a remainder.", "31 remainder 1 (4 × 31 + 1 = 125)"),
        q("A minibus seats 12. How many minibuses are needed for 75 players?", "7 (12 × 6 + 3 = 75: 6 full minibuses and 1 more for the last 3)"),
        q("$100 is shared equally among 8 friends in whole dollars. How much does each get, and how much is left?", "$12 each and $4 left (8 × 12 + 4 = 100)"),
        q("Tickets cost $18 each. How much do 24 tickets cost?", "$432 (360 + 72 = 432)"),
      ],
    },
    fastFinisher: {
      title: "Remainder puzzle",
      steps: ["Find a number that fits all the clues.", "Find another one."],
      items: [q("Find a two-digit number that leaves a remainder of 1 when divided by 2, by 3 and by 4.", "Any of 13, 25, 37, 49, 61, 73, 85, 97 (12 + 1 = 13)")],
    },
    support:
      "Go back to the area model on grid paper and let the student colour each part before multiplying it. Keep a multiplication grid on the desk so the facts are not the barrier. For remainders, share counters into groups and talk about what the leftover counters mean in the story.",
    resources: ["MAB (base-ten blocks)", "1 cm grid paper", "Counters", "Multiplication grid"],
    minutes: MINUTES,
  },

  "MA-ALG-5A": {
    version: 1,
    objective: "I can find a missing number in a multiplication or division sentence.",
    successCriteria: ["I can write the fact family for a multiplication.", "I can use division to find a missing factor.", "I can check my answer by putting it back in."],
    vocabulary: [
      { word: "unknown", meaning: "a number we do not know yet, shown by a box or a letter" },
      { word: "inverse", meaning: "the opposite operation that undoes another: ÷ undoes ×" },
      { word: "fact family", meaning: "the four × and ÷ facts made from the same three numbers" },
    ],
    warmUp: {
      title: "Missing numbers in + and −",
      steps: ["Revise Year 4: find the missing number in an addition or subtraction.", "Students say which operation they used to undo it."],
      items: [q("34 + □ makes 50. What is □?", "16 (50 − 34 = 16)"), q("□ − 25 leaves 40. What is □?", "65 (40 + 25 = 65)")],
    },
    teach: {
      explain:
        "Multiplication and division undo each other. One fact family is 6 × 7 = 42, 7 × 6 = 42, 42 ÷ 6 = 7 and 42 ÷ 7 = 6. When a number is missing, use another fact from the family. For □ × 8 = 72, ask '72 ÷ 8 is what?' For 63 ÷ □ = 9, ask '63 ÷ 9 is what?' For □ ÷ 4 = 12, multiply: 12 × 4. A letter can stand for the unknown too, as in n × 5 = 45. Always check by putting your answer back into the sentence.",
      workedExamples: [
        {
          problem: "24 counters are put into equal groups of 6. How many groups are there? Write it as □ × 6 = 24.",
          steps: ["Make groups of 6 counters until none are left.", "There are 4 groups.", "Check: put 4 in the box."],
          answer: "4 (4 × 6 = 24)",
        },
        {
          problem: "Draw an array to solve 7 × □ = 56.",
          steps: ["Draw 7 rows.", "Share 56 dots across the 7 rows: 56 ÷ 7 = 8 in each row.", "Check: put 8 in the box."],
          answer: "8 (7 × 8 = 56)",
        },
        {
          problem: "Solve n ÷ 6 = 9.",
          steps: ["n is shared into 6 groups of 9.", "Undo the division by multiplying: 9 × 6.", "Check: 54 ÷ 6 = 9."],
          answer: "54 (9 × 6 = 54)",
        },
      ],
    },
    guided: {
      title: "Together: undo it",
      steps: ["Say the fact family together.", "Choose the fact that finds the unknown, then check."],
      items: [
        q("□ × 9 = 63", "7 (63 ÷ 9 = 7)"),
        q("48 ÷ □ = 6", "8 (48 ÷ 6 = 8)"),
        q("k × 12 = 132", "11 (132 ÷ 12 = 11)"),
        q("Some pencils are shared among 5 students and each gets 7. Write a sentence with a letter for the unknown and solve it.", "p ÷ 5 = 7, so p is 35 (5 × 7 = 35)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Find each unknown.", "Check by putting it back into the sentence."],
      items: [
        q("□ × 8 = 64", "8 (64 ÷ 8 = 8)"),
        q("72 ÷ □ = 9", "8 (72 ÷ 9 = 8)"),
        q("6 × □ = 54", "9 (54 ÷ 6 = 9)"),
        q("□ ÷ 4 = 12", "48 (12 × 4 = 48)"),
        q("a × 7 = 84", "12 (84 ÷ 7 = 12)"),
        q("120 ÷ m = 10", "12 (120 ÷ 10 = 12)"),
        q("Tables seat 6 people and 54 people need seats. Solve t × 6 = 54.", "9 tables (54 ÷ 6 = 9)"),
        q("Write the fact family for 9 × 8 = 72.", "9 × 8 = 72, 8 × 9 = 72, 72 ÷ 9 = 8, 72 ÷ 8 = 9"),
      ],
    },
    fastFinisher: {
      title: "Balance it",
      steps: ["Find the unknown that makes both sides equal.", "Write one of your own for a partner."],
      items: [
        q("The same number twice: □ × □ makes 81. What is □?", "9 (9 × 9 = 81)"),
        q("Find △ when △ × 4 is the same as 2 × 18.", "9 (2 × 18 = 36, 36 ÷ 4 = 9)"),
      ],
    },
    support:
      "Use counters to build the array or groups the sentence describes, then count. Write the three numbers of the fact family in a triangle with the product at the top; covering the unknown shows whether to multiply or divide. Keep a multiplication grid on the desk.",
    resources: ["Counters", "Multiplication grid", "Fact family triangle cards", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MEAS-5A": {
    version: 1,
    objective: "I can solve perimeter and area problems for rectangles and squares.",
    successCriteria: ["I can tell whether a problem needs perimeter or area.", "I can find a missing side from the area or perimeter.", "I can split a shape into rectangles to find its area."],
    vocabulary: [
      { word: "perimeter", meaning: "the distance all the way around the outside of a shape" },
      { word: "area", meaning: "the amount of flat space inside a shape, measured in square units" },
      { word: "square metre (m²)", meaning: "the area of a square 1 m long and 1 m wide" },
      { word: "composite shape", meaning: "a shape made by joining two or more simple shapes" },
    ],
    warmUp: {
      title: "Rectangle refresh",
      steps: ["Revise Year 4: perimeter and area of one rectangle.", "Students sketch the rectangle and label its sides first."],
      items: [
        q("Perimeter of a rectangle 6 cm by 4 cm", "20 cm (6 + 4 + 6 + 4 = 20)"),
        q("Area of a rectangle 5 cm by 3 cm", "15 cm² (5 × 3 = 15)"),
      ],
    },
    teach: {
      explain:
        "Perimeter is the length of the edge: add all the sides, measured in cm or m. Area is the space inside: for a rectangle, multiply length by width, measured in cm² or m². Read a problem and ask: is this about the edge (fencing, a border, a path around) or the inside (turf, carpet, tiles, paint)? We can also work backwards. A square's side is its perimeter divided by 4. A rectangle's width is its area divided by its length. To find the area of an L-shape, split it into two rectangles, find each area and add them.",
      workedExamples: [
        {
          problem: "Make a rectangle 6 tiles long and 4 tiles wide with 1 cm square tiles. Find its area and its perimeter.",
          steps: ["Count the tiles in rows: 6 × 4 = 24 tiles, so 24 cm².", "Run a finger around the edge and add the sides: 6 + 4 + 6 + 4 = 20 cm."],
          answer: "24 cm² and 20 cm (6 × 4 = 24, 6 + 4 + 6 + 4 = 20)",
        },
        {
          problem: "Draw an L-shaped garden made of an 8 m by 3 m rectangle joined to a 4 m by 2 m rectangle. Find its area.",
          steps: ["Draw the two rectangles and label the sides.", "Big rectangle: 8 × 3 = 24 m².", "Small rectangle: 4 × 2 = 8 m².", "Add the two parts."],
          answer: "32 m² (24 + 8 = 32)",
        },
        {
          problem: "A rectangular pool cover has an area of 40 m² and is 8 m long. How wide is it, and what is its perimeter?",
          steps: ["Width: 40 ÷ 8 = 5 m.", "Perimeter: 8 + 5 + 8 + 5 = 26 m."],
          answer: "5 m wide, perimeter 26 m (40 ÷ 8 = 5, 8 + 5 + 8 + 5 = 26)",
        },
      ],
    },
    guided: {
      title: "Together: edge or inside?",
      steps: ["Sketch each shape and label it.", "Decide together: perimeter or area? Then solve."],
      items: [
        q("A square sandpit has sides of 3 m. Find its perimeter and its area.", "12 m and 9 m² (4 × 3 = 12, 3 × 3 = 9)"),
        q("A rectangle has a perimeter of 30 cm and a length of 9 cm. How wide is it?", "6 cm (30 ÷ 2 = 15, 15 − 9 = 6)"),
        q("Turf costs $8 a square metre. How much does it cost to turf a lawn 5 m by 4 m?", "$160 (5 × 4 = 20, 20 × 8 = 160)"),
        q("A paddock is 12 m by 7 m. Does fencing it need area or perimeter? How much fence?", "Perimeter: 38 m (12 + 7 + 12 + 7 = 38)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Sketch and label each shape.", "Write the unit with every answer: m, cm, m² or cm²."],
      items: [
        q("Find the area of a deck 14 m by 6 m.", "84 m² (14 × 6 = 84)"),
        q("Find the perimeter of the same deck, 14 m by 6 m.", "40 m (14 + 6 + 14 + 6 = 40)"),
        q("A square photo frame has a perimeter of 64 cm. How long is each side?", "16 cm (64 ÷ 4 = 16)"),
        q("A rectangle has an area of 54 cm² and a width of 6 cm. How long is it?", "9 cm (54 ÷ 6 = 9)"),
        q("One rug is 3 m by 4 m and another is 2 m by 6 m. Which covers more floor?", "Neither: both are 12 m² (3 × 4 = 12, 2 × 6 = 12)"),
        q("An L-shape is made of a 10 m by 4 m rectangle and a 3 m by 3 m square. Find its area.", "49 m² (40 + 9 = 49)"),
        q("A school garden is 20 m by 15 m. How long is a path that runs all the way around its edge?", "70 m (20 + 15 + 20 + 15 = 70)"),
        q("Pavers are 1 m by 1 m. How many cover a patio 7 m by 5 m?", "35 pavers (7 × 5 = 35)"),
      ],
    },
    fastFinisher: {
      title: "Same perimeter, different area",
      steps: ["Find rectangles with whole-metre sides and a perimeter of 24 m.", "Which one has the largest area?"],
      items: [
        q("Find two rectangles with whole-metre sides and a perimeter of 24 m. Which has the bigger area?", "For example 8 m by 4 m and 6 m by 6 m (8 × 4 = 32, 6 × 6 = 36): the square has the bigger area"),
      ],
    },
    support:
      "Build the shape with square tiles on grid paper. Perimeter is a walk around the fence, so trace the edge with a finger and count; area is covering the ground, so count the tiles. Label every side before working, and keep the two words on a card: edge = perimeter, inside = area.",
    resources: ["1 cm square tiles", "1 cm grid paper", "Rulers", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-TIME-5A": {
    version: 1,
    objective: "I can change between 12-hour time and 24-hour time.",
    successCriteria: ["I know 24-hour time counts the hours from midnight.", "I can add 12 to change a pm time to 24-hour time.", "I can read a 24-hour timetable."],
    vocabulary: [
      { word: "24-hour time", meaning: "time written with four digits from 00:00 to 23:59, with no am or pm" },
      { word: "am", meaning: "the hours from midnight to midday" },
      { word: "pm", meaning: "the hours from midday to midnight" },
      { word: "timetable", meaning: "a table showing when buses, trains or ferries leave and arrive" },
    ],
    warmUp: {
      title: "Across midday",
      steps: ["Revise Year 4: how long from a morning time to an afternoon time.", "Jump to midday first, then on to the end time."],
      items: [
        q("A movie starts at 11:15 am and ends at 1:05 pm. How long is it?", "1 hour 50 minutes (45 + 65 = 110 minutes)"),
        q("School starts at 8:50 am and lunch is at 12:30 pm. How long is that?", "3 hours 40 minutes (10 minutes to 9 o'clock, then 3 hours 30 minutes)"),
      ],
    },
    teach: {
      explain:
        "24-hour time counts the hours from midnight, so there is no need for am or pm. It always has four digits: two for the hour and two for the minutes. Midnight is 00:00 and midday is 12:00. Morning times keep their digits, with a zero in front if needed: 9:15 am is 09:15. For times after 1 pm, add 12 to the hour: 3:40 pm is 15:40, because 3 + 12 = 15. To change back, take 12 from any hour above 12 and write pm: 18:20 is 6:20 pm. Trains, buses, flights and ferries in Australia use 24-hour time on their timetables.",
      workedExamples: [
        {
          problem: "Set a geared clock to 4:20 pm. Write the time in 24-hour time.",
          steps: ["Show 4:20 on the clock. It is afternoon, so it is pm.", "Add 12 to the hour: 4 + 12 = 16.", "Keep the minutes the same."],
          answer: "16:20",
        },
        {
          problem: "Draw a 24-hour timeline from 00:00 to 24:00 and mark 7:45 am and 7:45 pm on it.",
          steps: ["Mark 00:00, 06:00, 12:00, 18:00 and 24:00.", "7:45 am is before midday, so it stays 07:45.", "7:45 pm is after midday: 7 + 12 = 19, so 19:45."],
          answer: "07:45 and 19:45 (7 + 12 = 19)",
        },
        {
          problem: "A flight lands at 21:35. What time is this in 12-hour time?",
          steps: ["21 is more than 12, so the time is pm.", "Take 12 from the hour: 21 − 12 = 9."],
          answer: "9:35 pm (21 − 12 = 9)",
        },
      ],
    },
    guided: {
      title: "Together with the clock and a timetable",
      steps: ["Show each time on the clock.", "Say 'before midday' or 'after midday', then write it in the other form."],
      items: [
        q("Write 6:05 am in 24-hour time.", "06:05"),
        q("Write 2:50 pm in 24-hour time.", "14:50 (2 + 12 = 14)"),
        q("The bus leaves at 17:25. Write it in 12-hour time.", "5:25 pm (17 − 12 = 5)"),
        q("Write midnight and midday in 24-hour time.", "Midnight is 00:00 and midday is 12:00"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Change each time to the other form.", "Write am or pm with every 12-hour time."],
      items: [
        q("Write 8:30 pm in 24-hour time.", "20:30 (8 + 12 = 20)"),
        q("Write 11:10 am in 24-hour time.", "11:10"),
        q("Write 12:45 pm in 24-hour time.", "12:45 (it is in the midday hour, so nothing is added)"),
        q("Write 23:15 in 12-hour time.", "11:15 pm (23 − 12 = 11)"),
        q("Write 00:30 in 12-hour time.", "12:30 am (half an hour after midnight)"),
        q("Write 15:05 in 12-hour time.", "3:05 pm (15 − 12 = 3)"),
        q("A ferry leaves Circular Quay at 16:40 and the trip takes 25 minutes. When does it arrive, in 24-hour time?", "17:05 (40 + 25 = 65 minutes past 16:00, which is 1 hour and 5 minutes)"),
        q("Which is later: 9:50 pm or 21:45?", "9:50 pm (it is 21:50)"),
      ],
    },
    fastFinisher: {
      title: "Timetable trip",
      steps: ["Work out the length of the trip from the timetable times.", "Write it in hours and minutes."],
      items: [q("A train leaves Melbourne at 19:40 and arrives in Albury at 23:05. How long is the trip?", "3 hours 25 minutes (19:40 to 22:40 is 3 hours, then 25 minutes more)")],
    },
    support:
      "Use a clock face with 13 to 24 written inside the 1 to 12. The student finds the 12-hour number and reads the 24-hour number beside it. Keep a card that says 'after midday: add 12; over 12: take 12 and write pm'. Work with on-the-hour times before adding minutes.",
    resources: ["A geared clock with 24-hour numbers", "A local bus, train or ferry timetable", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
