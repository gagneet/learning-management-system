// @featuretrace:lesson-plans — Year 6 Mathematics lesson plans (LP-11), one per Skill Map step, written for AetherLearn.
// Layer: domain
// Data flow: MATHS_6_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)
// Related: lib/curriculum/plans/index.ts
//          lib/curriculum/maths.ts
// Tests: tests/api/lesson-plan-content.test.ts
//
// Concrete → pictorial → abstract: worked example 1 uses objects, 2 a drawing, 3 numbers only. Every calculation's
// answer carries its number sentence ("106° (180 − 74 = 106)"); the content test re-does every sentence. Brackets and
// degree signs are kept out of the sentences themselves, because the checker reads plain numbers only. Prompts never
// repeat a Quick Check question. Not yet reviewed by a teacher (see tasks/archive/lessons/LP-11-content-year-6.md).
import type { LessonPlan, PracticeItem } from "../lesson-plan";

const q = (prompt: string, answer: string): PracticeItem => ({ prompt, answer });
/** 45-minute Year 6 lesson. */
const MINUTES = { warmUp: 5, teach: 12, guided: 10, independent: 13, check: 5 };

export const MATHS_6_PLANS: Record<string, LessonPlan> = {
  "MA-INT-6A": {
    version: 1,
    objective: "I can use negative numbers on a number line to work out rises and falls.",
    successCriteria: [
      "I can place negative and positive numbers on a number line.",
      "I can count up or down across zero.",
      "I can use negative numbers for temperatures, heights below sea level and money owed.",
    ],
    vocabulary: [
      { word: "negative number", meaning: "a number less than zero, written with a minus sign, like −4" },
      { word: "positive number", meaning: "a number greater than zero" },
      { word: "integer", meaning: "a whole number that can be positive, negative or zero" },
      { word: "sea level", meaning: "the height of the sea, used as zero when we measure heights" },
    ],
    warmUp: {
      title: "Count back on a number line",
      steps: [
        "This is the first Year 6 step and there is no step below it, so revise counting back from Year 5.",
        "Count back by 3 together from 20 to 2. Ask: what would come next if we kept going?",
      ],
      items: [q("Start at 14 and count back 9.", "5 (14 − 9 = 5)"), q("Start at 30 and count back 30.", "0 (30 − 30 = 0)")],
    },
    teach: {
      explain:
        "Numbers keep going below zero. Numbers below zero are negative and we write them with a minus sign: −1, −2, −3. On a number line they sit to the left of zero; on a thermometer they sit below zero. The further from zero, the smaller a negative number is, so −8 is colder than −2. To find a fall, count down; to find a rise, count up. When we cross zero, count to zero first, then keep going.",
      workedExamples: [
        {
          problem: "Use a classroom thermometer card. At 4 pm it is 3°C at Thredbo. By midnight it falls 7 degrees. What is the temperature at midnight?",
          steps: [
            "Put a finger on 3 on the thermometer card.",
            "Count down 3 degrees to reach 0.",
            "That leaves 4 more degrees to fall. Count down 4 below zero.",
          ],
          answer: "−4°C (3 − 7 = −4)",
        },
        {
          problem: "Draw a number line from −10 to 10. Start at −6 and jump 9 to the right. Where do you land?",
          steps: ["Draw the line and mark zero in the middle.", "From −6, jump 6 to reach 0.", "Jump the 3 that are left to reach 3."],
          answer: "3 (−6 + 9 = 3)",
        },
        {
          problem: "Kati Thanda–Lake Eyre is about 15 metres below sea level. A hill nearby is 40 metres above sea level. How far is it from the lake to the top of the hill?",
          steps: ["Below sea level is negative: −15. Above is positive: 40.", "From −15 up to 0 is 15. From 0 up to 40 is 40.", "Add the two parts: 15 + 40 = 55."],
          answer: "55 metres (15 + 40 = 55)",
        },
      ],
    },
    guided: {
      title: "Together on the class number line",
      steps: ["Read each problem aloud.", "One student moves the peg on the class number line while everyone writes the answer on a whiteboard.", "Say the number sentence together."],
      items: [
        q("Start at −3 and go up 7.", "4 (−3 + 7 = 4)"),
        q("Start at 2 and go down 6.", "−4 (2 − 6 = −4)"),
        q("Which is colder, −9°C or −5°C?", "−9°C (it is further below zero)"),
        q("A lift is on level −2. It goes up 5 levels. Which level is it on now?", "level 3 (−2 + 5 = 3)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Draw a number line for each one if it helps.", "Write the number sentence with your answer."],
      items: [
        q("Start at 5 and go down 11.", "−6 (5 − 11 = −6)"),
        q("Start at −12 and go up 4.", "−8 (−12 + 4 = −8)"),
        q("Put in order, coldest first: 3°C, −7°C, 0°C, −1°C", "−7°C, −1°C, 0°C, 3°C"),
        q("Hobart is 4°C. Casey Station in Antarctica is 19 degrees colder. What is the temperature at Casey?", "−15°C (4 − 19 = −15)"),
        q("Jai owes his sister $12, so his balance is −$12. He earns $20 mowing. What is his balance now?", "$8 (−12 + 20 = 8)"),
        q("How many degrees is it from −8°C up to 6°C?", "14 degrees (8 + 6 = 14)"),
        q("A diver is at −18 metres. She rises 7 metres. How deep is she now?", "−11 metres (−18 + 7 = −11)"),
        q("Which integer is halfway between −10 and 2?", "−4 (−10 + 6 = −4, and −4 + 6 = 2)"),
      ],
    },
    fastFinisher: {
      title: "Temperature table",
      steps: ["Find the coldest and warmest overnight temperatures for three Australian towns from a weather page or the table your tutor gives you.", "Work out the difference for each town and write the number sentence."],
      items: [q("Overnight it was −6°C at Perisher and the next afternoon 11°C. By how many degrees did it rise?", "17 degrees (6 + 11 = 17)")],
    },
    support:
      "Use a vertical number line or thermometer card, because up and down is easier than left and right. Cross zero in two jumps: first to zero, then the rest. Keep to numbers between −10 and 10 until the student can say each jump aloud.",
    resources: ["Thermometer cards or a vertical number line from −20 to 20", "A class number line with a peg", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MUL-6A": {
    version: 1,
    objective: "I can tell prime, composite and square numbers apart.",
    successCriteria: [
      "I know a prime number has exactly two factors: 1 and itself.",
      "I can show a composite number has more than two factors.",
      "I can find a square number and write it with a small 2, like 6².",
    ],
    vocabulary: [
      { word: "factor", meaning: "a number that divides into another with no remainder" },
      { word: "prime number", meaning: "a number with exactly two factors, 1 and itself" },
      { word: "composite number", meaning: "a number with more than two factors" },
      { word: "square number", meaning: "a number made by multiplying a whole number by itself" },
    ],
    warmUp: {
      title: "Quick multiplying",
      steps: ["Revise the step below (Year 5): multiply by a two-digit number and think about remainders.", "Students work on whiteboards and show their answer on the count of three."],
      items: [q("Work out 14 × 12.", "168 (14 × 12 = 168)"), q("29 students go in cars that take 4 each. How many cars?", "8 cars (7 × 4 + 1 = 29, so one more car for the last student)")],
    },
    teach: {
      explain:
        "Every whole number bigger than 1 is either prime or composite. A prime number has exactly two factors: 1 and itself. A composite number has more. The number 1 is neither, because it has only one factor. To test a number, try dividing it by 2, 3, 5 and 7. If one of them goes in exactly, the number is composite. A square number is a number times itself. We can draw it as a square array, and we write 6 × 6 as 6².",
      workedExamples: [
        {
          problem: "Take 13 square tiles. How many different rectangles can you make with all of them?",
          steps: ["Try 2 rows: one tile is left over.", "Try 3, 4, 5 and 6 rows: there is always a tile left over.", "The only rectangle is one long row of 13."],
          answer: "13 is prime (1 × 13 = 13 is the only rectangle)",
        },
        {
          problem: "Draw a square array on grid paper with 6 squares along each side. How many squares are there?",
          steps: ["Draw 6 rows of 6 squares.", "Count the rows in sixes: 6, 12, 18, 24, 30, 36.", "The array is a square, so 36 is a square number."],
          answer: "36 (6 × 6 = 36)",
        },
        {
          problem: "Is 51 prime or composite?",
          steps: ["51 is odd, so 2 does not go in.", "Add the digits: 5 + 1 = 6. 6 is in the 3 times table, so 3 goes in.", "51 ÷ 3 = 17."],
          answer: "51 is composite (3 × 17 = 51)",
        },
      ],
    },
    guided: {
      title: "Sort the numbers together",
      steps: ["Write each number on the board.", "The group tries 2, 3, 5 and 7, then votes: prime or composite?", "Whoever finds a factor writes the number sentence."],
      items: [
        q("Prime or composite: 37", "prime (only 1 × 37 = 37)"),
        q("Prime or composite: 57", "composite (3 × 19 = 57)"),
        q("Find 9².", "81 (9 × 9 = 81)"),
        q("Is 1 prime, composite or neither?", "neither (it has only one factor)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Answer each question.", "Show the factor or the multiplication that proves your answer."],
      items: [
        q("Prime or composite: 43", "prime (only 1 × 43 = 43)"),
        q("Prime or composite: 91", "composite (7 × 13 = 91)"),
        q("Find 11².", "121 (11 × 11 = 121)"),
        q("List all the prime numbers between 20 and 40.", "23, 29, 31, 37"),
        q("Write 64 as a square number.", "8² (8 × 8 = 64)"),
        q("Which square number is between 50 and 60?", "no square number: 7² is 49 and 8² is 64 (7 × 7 = 49, 8 × 8 = 64)"),
        q("Why is every even number bigger than 2 composite?", "2 is a factor of it, so it has more than two factors"),
        q("Write 30 as a product of prime numbers.", "2 × 3 × 5 = 30"),
      ],
    },
    fastFinisher: {
      title: "Sum of two primes",
      steps: ["Write each even number from 10 to 30 as the sum of two prime numbers.", "Find a number that can be done in more than one way."],
      items: [q("Write 24 as the sum of two primes in two ways.", "5 + 19 = 24 and 7 + 17 = 24 (also 11 + 13 = 24)")],
    },
    support:
      "Give the student square tiles or counters and let them build rectangles: a number that makes only one rectangle is prime. Keep a printed multiplication grid on the desk for testing factors. For squares, build the array and count it before writing the small 2.",
    resources: ["Square tiles or counters", "Grid paper", "A multiplication grid to 12 × 12", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-FRAC-6A": {
    version: 1,
    objective: "I can add and subtract fractions when one denominator is a multiple of the other.",
    successCriteria: [
      "I can find an equivalent fraction with the bigger denominator.",
      "I can add or subtract once the denominators match.",
      "I can change an answer bigger than 1 into a mixed number.",
    ],
    vocabulary: [
      { word: "denominator", meaning: "the bottom number of a fraction: how many equal parts make a whole" },
      { word: "numerator", meaning: "the top number of a fraction: how many parts we have" },
      { word: "equivalent fractions", meaning: "fractions that are the same amount, like 1/2 and 2/4" },
      { word: "mixed number", meaning: "a whole number and a fraction together, like 1 and 1/4" },
    ],
    warmUp: {
      title: "Same denominators",
      steps: ["Revise the step below (Year 5): add and subtract fractions that share a denominator.", "Ask: what stays the same and what changes?"],
      items: [q("2/7 + 3/7", "5/7"), q("9/10 − 4/10", "5/10, which is the same as 1/2")],
    },
    teach: {
      explain:
        "We can only add or subtract fractions when the parts are the same size, so the denominators must match. When one denominator is a multiple of the other, change only the fraction with the smaller denominator. Ask: what do I multiply the small denominator by to get the big one? Multiply the numerator by the same number. Then add or subtract the numerators and keep the denominator. If the answer is more than a whole, write it as a mixed number.",
      workedExamples: [
        {
          problem: "Use fraction strips. Put 1/2 and 1/8 end to end. How much is that altogether?",
          steps: ["Lay eighths under the half: 4 eighths fit exactly, so 1/2 is 4/8.", "Add the 1/8: 4 eighths and 1 eighth.", "Count the eighths: 5."],
          answer: "5/8",
        },
        {
          problem: "Draw a rectangle cut into 12 equal parts. Shade 1/4 of it, then shade 5/12 more. What fraction is shaded?",
          steps: ["1/4 of 12 parts is 3 parts, so 1/4 is 3/12.", "Shade 3 parts, then 5 more parts.", "8 of the 12 parts are shaded. That is also 2/3."],
          answer: "8/12, which simplifies to 2/3",
        },
        {
          problem: "Work out 7/10 − 2/5.",
          steps: ["5 × 2 gives 10, so change fifths into tenths.", "2/5 is 4/10.", "7/10 take away 4/10 leaves 3/10."],
          answer: "3/10",
        },
      ],
    },
    guided: {
      title: "Together with fraction strips",
      steps: ["Build each one with fraction strips first.", "Then write it on whiteboards: change the fraction, then add or subtract."],
      items: [
        q("1/3 + 4/9", "7/9 (1/3 is 3/9)"),
        q("5/6 − 1/3", "3/6, which simplifies to 1/2 (1/3 is 2/6)"),
        q("3/4 + 5/8", "11/8, which is 1 and 3/8 (3/4 is 6/8)"),
        q("Which is bigger, 3/5 or 7/10?", "7/10 (3/5 is 6/10)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Change one fraction so the denominators match.", "Simplify or write a mixed number where you can."],
      items: [
        q("1/4 + 3/16", "7/16 (1/4 is 4/16)"),
        q("2/3 − 5/12", "3/12, which simplifies to 1/4 (2/3 is 8/12)"),
        q("4/5 + 7/10", "15/10, which is 1 and 1/2 (4/5 is 8/10)"),
        q("11/12 − 1/6", "9/12, which simplifies to 3/4 (1/6 is 2/12)"),
        q("Lena ate 1/3 of a pizza and Ari ate 1/6. What fraction did they eat altogether?", "3/6, which is 1/2 (1/3 is 2/6)"),
        q("A jug holds 3/4 of a litre of water. Mia pours out 3/8 of a litre. How much is left?", "3/8 of a litre (3/4 is 6/8)"),
        q("Riya walked 1/2 km to the bus and 7/10 km from the bus to school. How far did she walk?", "12/10 km, which is 1 and 1/5 km (1/2 is 5/10)"),
        q("Fill the gap: 1/4 + ?/8 = 7/8", "5/8 (1/4 is 2/8)"),
      ],
    },
    fastFinisher: {
      title: "Three fractions",
      steps: ["Add three fractions where the largest denominator is a multiple of both others.", "Make one of your own for a friend."],
      items: [q("1/2 + 1/4 + 1/8", "7/8 (4/8 and 2/8 and 1/8)")],
    },
    support:
      "Keep a fraction wall in front of the student and let them line up the two fractions before they write anything. Start with halves, quarters and eighths, where the pieces are easy to see. Say aloud: what did I multiply the bottom by? Do the same to the top.",
    resources: ["Fraction strips or a printed fraction wall", "Grid paper", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-DEC-6A": {
    version: 1,
    objective: "I can add and subtract decimals and multiply or divide them by 10, 100 and 1000.",
    successCriteria: [
      "I can line up the decimal points before I add or subtract.",
      "I can move digits left to multiply and right to divide by 10, 100 or 1000.",
      "I can check an answer with an estimate.",
    ],
    vocabulary: [
      { word: "decimal point", meaning: "the dot that separates the whole numbers from the parts" },
      { word: "tenths", meaning: "the first place after the decimal point" },
      { word: "hundredths", meaning: "the second place after the decimal point" },
      { word: "estimate", meaning: "a close guess worked out with easy numbers" },
    ],
    warmUp: {
      title: "Percent in your head",
      steps: ["Revise the step below (Year 5): find 10%, 25% and 50% of an amount.", "Students write answers on whiteboards; ask how they did it."],
      items: [q("Find 10% of $70.", "$7 (70 ÷ 10 = 7)"), q("Find 25% of 48.", "12 (48 ÷ 4 = 12)")],
    },
    teach: {
      explain:
        "To add or subtract decimals, line up the decimal points so tenths sit under tenths and hundredths under hundredths. Put in a zero if a number has fewer places. Then work as with whole numbers and keep the point in line. To multiply by 10, 100 or 1000, every digit moves 1, 2 or 3 places to the left, because each is worth more. To divide, every digit moves to the right. The decimal point does not move; the digits do. Estimate first so you know if the answer is sensible.",
      workedExamples: [
        {
          problem: "Use coins and notes. A sandwich costs $3.45 and a juice costs $2.80. How much is that altogether?",
          steps: ["Make $3.45 and $2.80 with coins and notes.", "Put the dollars together: $5. Put the cents together: 45c and 80c is $1.25.", "Estimate first: about $3 + $3 = $6."],
          answer: "$6.25 ($3.45 + $2.80 = $6.25)",
        },
        {
          problem: "Draw a place value chart with thousands, hundreds, tens, ones, tenths and hundredths. Show 4.37 × 100.",
          steps: ["Write 4, 3 and 7 in the ones, tenths and hundredths columns.", "Multiplying by 100 moves every digit two places to the left.", "Now 4 is in the hundreds, 3 in the tens and 7 in the ones."],
          answer: "437 (4.37 × 100 = 437)",
        },
        {
          problem: "Work out 12.6 − 4.85.",
          steps: ["Line up the points and write 12.6 as 12.60.", "Subtract the hundredths, then the tenths, then the ones, trading where needed.", "Estimate: 13 − 5 is about 8, so 7.75 makes sense."],
          answer: "7.75 (12.6 − 4.85 = 7.75)",
        },
      ],
    },
    guided: {
      title: "Together on the place value chart",
      steps: ["Estimate each one together first.", "Students work it on whiteboards; one student shows it on the class place value chart."],
      items: [
        q("3.75 + 2.6", "6.35 (3.75 + 2.6 = 6.35)"),
        q("10 − 3.42", "6.58 (10 − 3.42 = 6.58)"),
        q("0.56 × 1000", "560 (0.56 × 1000 = 560)"),
        q("83 ÷ 100", "0.83 (83 ÷ 100 = 0.83)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Estimate, then work it out.", "Write the number sentence with your answer."],
      items: [
        q("7.08 + 4.95", "12.03 (7.08 + 4.95 = 12.03)"),
        q("15.2 − 6.74", "8.46 (15.2 − 6.74 = 8.46)"),
        q("2.305 × 10", "23.05 (2.305 × 10 = 23.05)"),
        q("4.6 × 1000", "4600 (4.6 × 1000 = 4600)"),
        q("9 ÷ 100", "0.09 (9 ÷ 100 = 0.09)"),
        q("A 1.5 m plank has 0.36 m cut off. How long is the plank now?", "1.14 m (1.5 − 0.36 = 1.14)"),
        q("One pen costs $1.85. How much do 10 pens cost?", "$18.50 ($1.85 × 10 = $18.50)"),
        q("100 stickers cost $7. How much is one sticker?", "7c ($7 ÷ 100 = $0.07)"),
      ],
    },
    fastFinisher: {
      title: "Shopping budget",
      steps: ["You have $20. Choose three items from the canteen menu your tutor gives you.", "Find the total and the change."],
      items: [q("$4.60 + $3.95 + $7.25. How much change from $20?", "$4.20 ($4.60 + $3.95 + $7.25 = $15.80, $20 − $15.80 = $4.20)")],
    },
    support:
      "Have the student write each number in a place value chart before adding, with zeros filled in. For × and ÷ by powers of 10, slide digit cards along a printed chart while the decimal point card stays still. Use money for tenths and hundredths: 10c and 1c.",
    resources: ["Coins and notes (play money)", "A printed place value chart and digit cards", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-DEC-6B": {
    version: 1,
    objective: "I can find a fraction or a percentage of an amount, including discounts.",
    successCriteria: [
      "I can find a fraction of an amount by dividing, then multiplying.",
      "I can find any percentage by starting from 10% or 1%.",
      "I can work out a sale price after a discount.",
    ],
    vocabulary: [
      { word: "percentage", meaning: "a number out of 100, written with %" },
      { word: "discount", meaning: "the amount taken off a price" },
      { word: "sale price", meaning: "the price after the discount is taken off" },
    ],
    warmUp: {
      title: "Easy percentages",
      steps: ["Revise the step before (Year 6): multiply and divide decimals by 10 and 100.", "Then link it: 10% means divide by 10."],
      items: [q("Work out 360 ÷ 10.", "36 (360 ÷ 10 = 36)"), q("Find 50% of $9.", "$4.50 ($9 ÷ 2 = $4.50)")],
    },
    teach: {
      explain:
        "To find a fraction of an amount, divide by the denominator to find one part, then multiply by the numerator. A percentage is a fraction out of 100. Find 10% by dividing by 10, then build what you need: 30% is three lots of 10%, 5% is half of 10%, 15% is 10% and 5%. For a discount, find the percentage, then take it away from the price.",
      workedExamples: [
        {
          problem: "Use 24 counters. Find 3/8 of them.",
          steps: ["Share the 24 counters into 8 equal groups: 3 in each.", "Take 3 of the groups.", "Count them: 3, 6, 9."],
          answer: "9 (24 ÷ 8 = 3, 3 × 3 = 9)",
        },
        {
          problem: "Draw a bar model to find 30% of $60.",
          steps: ["Draw a bar for $60 and split it into 10 equal parts. Each part is 10%.", "Each part is $6.", "Shade 3 parts for 30%."],
          answer: "$18 ($60 ÷ 10 = $6, $6 × 3 = $18)",
        },
        {
          problem: "A jacket costs $45. It is 20% off. What is the sale price?",
          steps: ["10% of $45 is $4.50.", "20% is double that: $9.", "Take the discount off the price."],
          answer: "$36 ($45 ÷ 10 = $4.50, $4.50 × 2 = $9, $45 − $9 = $36)",
        },
      ],
    },
    guided: {
      title: "Together with bar models",
      steps: ["Draw a bar model for each one together.", "Students write the number sentences on whiteboards."],
      items: [
        q("Find 2/5 of 35.", "14 (35 ÷ 5 = 7, 7 × 2 = 14)"),
        q("Find 15% of $80.", "$12 ($80 ÷ 10 = $8, $8 ÷ 2 = $4, $8 + $4 = $12)"),
        q("Find 5/6 of 48 kg.", "40 kg (48 ÷ 6 = 8, 8 × 5 = 40)"),
        q("A $120 bike is 25% off. What is the sale price?", "$90 ($120 ÷ 4 = $30, $120 − $30 = $90)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Draw a bar model if it helps.", "Show the number sentences."],
      items: [
        q("Find 7/10 of 250.", "175 (250 ÷ 10 = 25, 25 × 7 = 175)"),
        q("Find 2/3 of 96.", "64 (96 ÷ 3 = 32, 32 × 2 = 64)"),
        q("Find 60% of 45.", "27 (45 ÷ 10 = 4.5, 4.5 × 6 = 27)"),
        q("Find 35% of $200.", "$70 ($200 ÷ 10 = $20, $20 × 3 = $60, $60 + $10 = $70)"),
        q("A school has 640 students. 3/4 of them walk or ride to school. How many is that?", "480 (640 ÷ 4 = 160, 160 × 3 = 480)"),
        q("A $28 cricket ball is 10% off. What is the sale price?", "$25.20 ($28 ÷ 10 = $2.80, $28 − $2.80 = $25.20)"),
        q("Ella scored 18 out of 25 on a quiz. What percentage is that?", "72% (18 × 4 = 72, 25 × 4 = 100)"),
        q("Which is more: 3/5 of 40 or 70% of 30?", "3/5 of 40 (40 ÷ 5 × 3 = 24, 30 ÷ 10 × 7 = 21)"),
      ],
    },
    fastFinisher: {
      title: "Better deal",
      steps: ["Shop A sells headphones for $80 with 25% off. Shop B sells them for $70 with 10% off.", "Which is cheaper, and by how much?"],
      items: [q("Which shop is cheaper, and by how much?", "Shop A by $3 ($80 − $20 = $60, $70 − $7 = $63, $63 − $60 = $3)")],
    },
    support:
      "Always start from 10% and build on it, writing each step. For fractions, use counters for amounts under 50 so the student can share them into groups. Say: divide by the bottom, multiply by the top.",
    resources: ["Counters", "Grid paper for bar models", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ALG-6A": {
    version: 1,
    objective: "I can use brackets and the order of operations to work out a calculation.",
    successCriteria: [
      "I work out brackets first.",
      "I do × and ÷ before + and −, from left to right.",
      "I can add brackets to make a calculation give a target answer.",
    ],
    vocabulary: [
      { word: "brackets", meaning: "( ) around part of a calculation that is worked out first" },
      { word: "order of operations", meaning: "the agreed order for working out a calculation" },
      { word: "operation", meaning: "+, −, × or ÷" },
    ],
    warmUp: {
      title: "Find the unknown",
      steps: ["Revise the step below (Year 5): find an unknown using × and ÷.", "Students write the unknown and the fact they used."],
      items: [q("7 × n = 56", "n = 8 (7 × 8 = 56)"), q("k ÷ 6 = 9", "k = 54 (6 × 9 = 54)")],
    },
    teach: {
      explain:
        "Everyone in the world works out a calculation in the same order, so we all get the same answer. First, work out anything in brackets. Next, do multiplication and division, from left to right. Last, do addition and subtraction, from left to right. Brackets change the order: they tell us to do that part first. Rewrite the calculation after each step so you can see what is left.",
      workedExamples: [
        {
          problem: "Use counters. Mia buys 3 packets of 4 stickers and gets 5 loose stickers. Write it as one calculation and work it out.",
          steps: ["Make 3 groups of 4 counters, then add 5 loose counters.", "The calculation is 3 × 4 + 5. The groups (×) come first: 12.", "Then add the 5 loose ones."],
          answer: "17 (3 × 4 + 5 = 17)",
        },
        {
          problem: "Draw an array with 3 rows. Each row has 2 red dots and 5 blue dots. Write a calculation with brackets for the number of dots.",
          steps: ["Each row has 2 + 5 dots, so the calculation is (2 + 5) × 3.", "Brackets first: 2 + 5 = 7.", "Then 7 × 3 = 21."],
          answer: "21 (7 × 3 = 21)",
        },
        {
          problem: "Work out 40 − 12 ÷ 4 + 2 × 3.",
          steps: ["No brackets. Do ÷ and × first: 12 ÷ 4 = 3 and 2 × 3 = 6.", "Rewrite: 40 − 3 + 6.", "Left to right: 40 − 3 = 37, then 37 + 6 = 43."],
          answer: "43 (40 − 12 ÷ 4 + 2 × 3 = 43)",
        },
      ],
    },
    guided: {
      title: "Together: one step at a time",
      steps: ["A student says which part comes first.", "Everyone rewrites the calculation after each step on whiteboards."],
      items: [
        q("9 + 16 ÷ 4", "13 (16 ÷ 4 = 4, 9 + 4 = 13)"),
        q("(15 − 6) × 4", "36 (15 − 6 = 9, 9 × 4 = 36)"),
        q("50 − 4 × 6 + 3", "29 (4 × 6 = 24, 50 − 24 + 3 = 29)"),
        q("Put brackets in 2 + 3 × 4 so the answer is 20.", "(2 + 3) × 4 (2 + 3 = 5, 5 × 4 = 20)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Rewrite after each step.", "Write the answer with its number sentences."],
      items: [
        q("18 − 3 × 5", "3 (3 × 5 = 15, 18 − 15 = 3)"),
        q("24 ÷ 6 + 2 × 7", "18 (24 ÷ 6 = 4, 2 × 7 = 14, 4 + 14 = 18)"),
        q("(9 + 11) ÷ 5", "4 (9 + 11 = 20, 20 ÷ 5 = 4)"),
        q("100 − (30 + 45)", "25 (30 + 45 = 75, 100 − 75 = 25)"),
        q("6 × (8 − 3) + 2", "32 (8 − 3 = 5, 6 × 5 = 30, 30 + 2 = 32)"),
        q("36 ÷ (4 + 5) × 2", "8 (4 + 5 = 9, 36 ÷ 9 = 4, 4 × 2 = 8)"),
        q("Put brackets in 20 − 8 ÷ 4 so the answer is 3.", "(20 − 8) ÷ 4 (20 − 8 = 12, 12 ÷ 4 = 3)"),
        q("Tickets cost $12 for an adult and $7 for a child. Write and work out the cost for 2 adults and 3 children.", "$45 (2 × 12 + 3 × 7 = 45)"),
      ],
    },
    fastFinisher: {
      title: "Make the target",
      steps: ["Use the numbers 2, 4, 5 and 8 once each, with any operations and brackets.", "Make as many of the numbers from 1 to 20 as you can."],
      items: [q("Use 2, 4, 5 and 8 once each to make 1.", "one way: 8 − 5 − 4 + 2 = 1")],
    },
    support:
      "Give the student a strip of card with B, × ÷, + − written on it as a reminder of the order. Have them underline the part they will work out first, then rewrite the whole line underneath. Start with only two operations before mixing three.",
    resources: ["Counters", "Order of operations reminder card", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-MEAS-6A": {
    version: 1,
    objective: "I can convert between metric units, including measurements with decimals.",
    successCriteria: [
      "I know how many millimetres, centimetres and metres are in the next unit up.",
      "I multiply to change to a smaller unit and divide to change to a bigger unit.",
      "I can use a decimal in my answer, like 2.4 kg.",
    ],
    vocabulary: [
      { word: "metric units", meaning: "units built on 10s, 100s and 1000s, like metres, grams and litres" },
      { word: "convert", meaning: "change a measurement into another unit without changing its size" },
      { word: "kilo", meaning: "a thousand, as in kilometre and kilogram" },
      { word: "milli", meaning: "one thousandth, as in millimetre and millilitre" },
    ],
    warmUp: {
      title: "Paddock perimeter",
      steps: ["Revise the step below (Year 5): perimeter and area of rectangles.", "Draw a rectangular garden bed 8 m by 5 m on the board."],
      items: [q("Find the perimeter of the garden bed.", "26 m (8 + 5 + 8 + 5 = 26)"), q("Find the area of the garden bed.", "40 square metres (8 × 5 = 40)")],
    },
    teach: {
      explain:
        "Metric units go up in tens, hundreds and thousands. 10 mm make 1 cm, 100 cm make 1 m and 1000 m make 1 km. 1000 g make 1 kg and 1000 mL make 1 L. To change to a smaller unit, there will be more of them, so multiply. To change to a bigger unit, there will be fewer, so divide. Multiplying or dividing by 10, 100 or 1000 moves the digits, just like last lesson.",
      workedExamples: [
        {
          problem: "Use a tape measure. A ribbon is 1.35 m long. How long is it in centimetres?",
          steps: ["Lay the ribbon along the tape: it passes 1 m and stops at 35 cm more.", "Metres to centimetres is a smaller unit, so multiply by 100.", "Check on the tape: 100 cm and 35 cm."],
          answer: "135 cm (1.35 × 100 = 135)",
        },
        {
          problem: "Draw a measuring jug marked in millilitres up to 2000 mL. Shade 1.75 L. How many millilitres is that?",
          steps: ["1 L is 1000 mL, so 2 L is the top mark.", "1.75 L is 1 L and three quarters of a litre: 1000 mL and 750 mL.", "Litres to millilitres: multiply by 1000."],
          answer: "1750 mL (1.75 × 1000 = 1750)",
        },
        {
          problem: "A bag of potatoes has a mass of 4250 g. Write the mass in kilograms.",
          steps: ["Grams to kilograms is a bigger unit, so divide.", "There are 1000 g in 1 kg, so divide by 1000.", "Every digit moves three places to the right."],
          answer: "4.25 kg (4250 ÷ 1000 = 4.25)",
        },
      ],
    },
    guided: {
      title: "Together: bigger or smaller?",
      steps: ["For each one, the group says: smaller unit (multiply) or bigger unit (divide)?", "Then work it out on whiteboards."],
      items: [
        q("Change 2.4 cm to millimetres.", "24 mm (2.4 × 10 = 24)"),
        q("Change 850 m to kilometres.", "0.85 km (850 ÷ 1000 = 0.85)"),
        q("Change 0.6 kg to grams.", "600 g (0.6 × 1000 = 600)"),
        q("Change 375 cm to metres.", "3.75 m (375 ÷ 100 = 3.75)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Decide: multiply or divide?", "Write the number sentence with your answer."],
      items: [
        q("Change 7.2 km to metres.", "7200 m (7.2 × 1000 = 7200)"),
        q("Change 1250 mL to litres.", "1.25 L (1250 ÷ 1000 = 1.25)"),
        q("Change 46 mm to centimetres.", "4.6 cm (46 ÷ 10 = 4.6)"),
        q("Change 0.08 m to centimetres.", "8 cm (0.08 × 100 = 8)"),
        q("A suitcase can hold up to 23 kg. Max's case is 21 500 g. Is it under the limit, and by how much?", "yes, by 1.5 kg (21500 ÷ 1000 = 21.5, 23 − 21.5 = 1.5)"),
        q("A recipe needs 0.75 L of milk. How many 250 mL cups is that?", "3 cups (0.75 × 1000 = 750, 750 ÷ 250 = 3)"),
        q("The school fun run is 2.5 km. Ava has run 1800 m. How much further does she have to run?", "700 m (2.5 × 1000 = 2500, 2500 − 1800 = 700)"),
        q("Put in order, shortest first: 1.2 m, 95 cm, 1050 mm", "95 cm, 1050 mm, 1.2 m (95 cm, 105 cm and 120 cm)"),
      ],
    },
    fastFinisher: {
      title: "Lunchbox mass",
      steps: ["List five things in a lunchbox with a sensible mass in grams.", "Find the total in grams, then in kilograms."],
      items: [q("An apple 180 g, a sandwich 220 g and a water bottle 650 g. Total in kilograms?", "1.05 kg (180 + 220 + 650 = 1050, 1050 ÷ 1000 = 1.05)")],
    },
    support:
      "Keep a conversion strip on the desk showing mm, cm, m, km with ×10, ×100, ×1000 arrows between them. Ask first: will there be more or fewer of the new unit? Use real objects: a 1 L jug, a 1 kg bag of flour, a metre ruler.",
    resources: ["Tape measures or metre rulers", "A 1 L measuring jug", "Kitchen scales", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },

  "MA-ANG-6A": {
    version: 1,
    objective: "I can find a missing angle on a straight line, around a point and opposite another angle.",
    successCriteria: [
      "I know angles on a straight line add up to 180 degrees.",
      "I know angles around a point add up to 360 degrees.",
      "I know vertically opposite angles are equal.",
    ],
    vocabulary: [
      { word: "degree", meaning: "the unit for measuring the size of a turn, written °" },
      { word: "straight angle", meaning: "a half turn, 180°" },
      { word: "angles at a point", meaning: "angles that meet at one point and make a full turn, 360°" },
      { word: "vertically opposite", meaning: "the angles across from each other where two straight lines cross" },
    ],
    warmUp: {
      title: "Name the angle",
      steps: [
        "Revise the step below (Year 4): acute, right, obtuse and reflex angles.",
        "Show angles with two pencils. Students call out the name and guess the size in degrees.",
      ],
      items: [q("What do we call an angle of 90°?", "a right angle"), q("Is 135° acute, obtuse or reflex?", "obtuse (between 90° and 180°)")],
    },
    teach: {
      explain:
        "A straight line is a half turn, 180°. If two or more angles sit together on a straight line, they add up to 180°, so a missing angle is 180 take away the others. A full turn around a point is 360°, so a missing angle there is 360 take away the others. When two straight lines cross, the angles opposite each other are equal. Always check: does the answer look about right on the drawing?",
      workedExamples: [
        {
          problem: "Lay a ruler flat on paper. Put a pencil on the ruler so it makes a 65° angle with it, and check with a protractor. What is the angle on the other side of the pencil?",
          steps: ["The ruler is a straight line, so the two angles add up to 180°.", "One angle is 65°.", "180 take away 65. Measure with the protractor to check."],
          answer: "115° (180 − 65 = 115)",
        },
        {
          problem: "Draw a point with three angles around it: 90°, 140° and a missing angle. Find the missing angle.",
          steps: ["Angles around a point add up to 360°.", "Add the two you know: 90 + 140 = 230.", "Take that from 360."],
          answer: "130° (360 − 90 − 140 = 130)",
        },
        {
          problem: "Three angles sit on a straight line: 48°, 67° and a. Find a.",
          steps: ["The three angles add up to 180°.", "48 + 67 = 115.", "180 − 115 = 65."],
          answer: "65° (180 − 48 − 67 = 65)",
        },
      ],
    },
    guided: {
      title: "Together: sketch, then calculate",
      steps: ["Sketch each one together on whiteboards.", "Say which rule we use: straight line, point or vertically opposite.", "Write the number sentence."],
      items: [
        q("On a straight line, one angle is 37°. Find the other.", "143° (180 − 37 = 143)"),
        q("Four angles meet at a point. Three are 90°, 90° and 125°. Find the fourth.", "55° (360 − 90 − 90 − 125 = 55)"),
        q("Two straight lines cross. One angle is 52°. What is the angle vertically opposite it?", "52° (vertically opposite angles are equal)"),
        q("In the same diagram, find the angle next to the 52° angle.", "128° (180 − 52 = 128)"),
      ],
    },
    independent: {
      title: "On your own",
      steps: ["Sketch each one and label the angles you know.", "Write the rule and the number sentence."],
      items: [
        q("On a straight line, one angle is 158°. Find the other.", "22° (180 − 158 = 22)"),
        q("Three angles on a straight line are 25°, 90° and b. Find b.", "65° (180 − 25 − 90 = 65)"),
        q("Two angles at a point are 200° and c. Find c.", "160° (360 − 200 = 160)"),
        q("Three angles at a point are 115°, 115° and d. Find d.", "130° (360 − 115 − 115 = 130)"),
        q("Two straight lines cross and one angle is 71°. Find all three other angles.", "71°, 109° and 109° (180 − 71 = 109)"),
        q("Two equal angles sit on a straight line. How big is each one?", "90° (180 ÷ 2 = 90)"),
        q("A pizza is cut into 8 equal slices from the centre. What angle is each slice at the point?", "45° (360 ÷ 8 = 45)"),
        q("Five equal angles meet at a point. How big is each?", "72° (360 ÷ 5 = 72)"),
      ],
    },
    fastFinisher: {
      title: "Clock angles",
      steps: ["The hands of a clock make an angle. Each hour mark is 30° apart (360 ÷ 12 = 30).", "Find the smaller angle between the hands at 3:00, 4:00 and 5:00."],
      items: [q("What is the smaller angle between the hands at 5:00?", "150° (5 × 30 = 150)")],
    },
    support:
      "Give the student a paper semicircle (180°) and a paper circle (360°) to place over the diagram, so they can see the whole that the angles share. Let them check each answer with a protractor. Start with one missing angle on a straight line before moving to points.",
    resources: ["Protractors", "Rulers", "Paper semicircles and circles", "Mini whiteboards and markers"],
    minutes: MINUTES,
  },
};
