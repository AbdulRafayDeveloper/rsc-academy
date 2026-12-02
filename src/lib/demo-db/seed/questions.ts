/**
 * Original seed questions (demo content, written for this prototype).
 * topicId must match a topic generated in content.ts: `t-${courseKey}-${topicSlug}`.
 * Every answer is double-checked by tests/unit/seed-questions.test.ts.
 */
import type { QuestionType, YearGroup } from "@/types";

export interface SeedQuestion {
  id: string;
  topicId: string;
  yearGroup: YearGroup | "11plus";
  type: QuestionType;
  difficulty: 1 | 2 | 3;
  marks: number;
  prompt: string;
  options?: string[];
  correct?: number[]; // indexes
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  explanation: string;
  /** optional machine check used by the unit test for numeric questions */
  check?: () => number;
}

let n = 0;
const qid = () => `Q-${(++n).toString().padStart(4, "0")}`;

const single = (
  topicId: string,
  yearGroup: SeedQuestion["yearGroup"],
  difficulty: 1 | 2 | 3,
  prompt: string,
  options: string[],
  correct: number,
  explanation: string,
): SeedQuestion => ({ id: qid(), topicId, yearGroup, type: "single", difficulty, marks: 1, prompt, options, correct: [correct], explanation });

const multiple = (
  topicId: string,
  yearGroup: SeedQuestion["yearGroup"],
  difficulty: 1 | 2 | 3,
  prompt: string,
  options: string[],
  correct: number[],
  explanation: string,
): SeedQuestion => ({ id: qid(), topicId, yearGroup, type: "multiple", difficulty, marks: 2, prompt, options, correct, explanation });

const numeric = (
  topicId: string,
  yearGroup: SeedQuestion["yearGroup"],
  difficulty: 1 | 2 | 3,
  prompt: string,
  answer: number,
  explanation: string,
  check?: () => number,
  extra: { tolerance?: number; unit?: string } = {},
): SeedQuestion => ({ id: qid(), topicId, yearGroup, type: "numeric", difficulty, marks: 1, prompt, numericAnswer: answer, tolerance: extra.tolerance ?? 0, unit: extra.unit, explanation, check });

export const seedQuestions: SeedQuestion[] = [
  /* ---------------- Year 3 ---------------- */
  single("t-y3-place-value", 3, 1, "What is the value of the 4 in 347?", ["4", "40", "400", "4000"], 1, "The 4 is in the tens column, so it is worth 4 tens = 40."),
  numeric("t-y3-place-value", 3, 1, "What number is 10 more than 586?", 596, "Adding 10 changes the tens digit: 8 tens becomes 9 tens, so 596.", () => 586 + 10),
  numeric("t-y3-add-subtract", 3, 1, "Work out 245 + 132.", 377, "Add ones (5+2=7), tens (4+3=7), hundreds (2+1=3): 377.", () => 245 + 132),
  numeric("t-y3-add-subtract", 3, 2, "Work out 503 − 167.", 336, "Exchange carefully: 503 − 167 = 336. Check: 336 + 167 = 503.", () => 503 - 167),
  numeric("t-y3-multiply-divide", 3, 1, "What is 8 × 4?", 32, "8 lots of 4: 4, 8, 12, 16, 20, 24, 28, 32.", () => 8 * 4),
  single("t-y3-multiply-divide", 3, 2, "Which of these is in the 3 times table?", ["14", "20", "27", "31"], 2, "27 = 3 × 9, so it is in the 3 times table."),
  single("t-y3-fractions", 3, 1, "A pizza is cut into 4 equal slices. One slice is what fraction?", ["1/2", "1/3", "1/4", "4/1"], 2, "One out of four equal parts is one quarter, 1/4."),
  numeric("t-y3-fractions", 3, 2, "What is 1/3 of 18?", 6, "Divide 18 into 3 equal groups: 18 ÷ 3 = 6.", () => 18 / 3),
  numeric("t-y3-measurement", 3, 1, "How many centimetres are in 1 metre?", 100, "1 m = 100 cm.", () => 100),
  numeric("t-y3-measurement", 3, 2, "A rectangle is 5 cm long and 3 cm wide. What is its perimeter in cm?", 16, "Perimeter = 5 + 3 + 5 + 3 = 16 cm.", () => 2 * (5 + 3), { unit: "cm" }),
  single("t-y3-shapes", 3, 1, "How many sides does a pentagon have?", ["4", "5", "6", "8"], 1, "‘Penta’ means five, so a pentagon has 5 sides."),
  single("t-y3-statistics", 3, 1, "In a tally chart, what does ‘𝍸’ (four lines crossed by a fifth) stand for?", ["4", "5", "6", "10"], 1, "Four lines with a line across make a gate of 5."),

  /* ---------------- Year 4 ---------------- */
  single("t-y4-place-value", 4, 1, "Round 3,476 to the nearest hundred.", ["3,400", "3,500", "3,480", "4,000"], 1, "Look at the tens digit, 7. It is 5 or more, so round up to 3,500."),
  single("t-y4-place-value", 4, 2, "What is 14 in Roman numerals?", ["XIV", "XVI", "IVX", "XIIII"], 0, "X = 10 and IV = 4, so 14 = XIV."),
  numeric("t-y4-multiply-divide", 4, 1, "What is 7 × 8?", 56, "7 × 8 = 56. A handy rhyme: 5, 6, 7, 8 → 56 = 7 × 8.", () => 7 * 8),
  numeric("t-y4-multiply-divide", 4, 2, "Work out 243 × 3.", 729, "200 × 3 = 600, 40 × 3 = 120, 3 × 3 = 9; 600 + 120 + 9 = 729.", () => 243 * 3),
  numeric("t-y4-fractions-decimals", 4, 1, "Write 7/10 as a decimal.", 0.7, "7 tenths is written 0.7.", () => 7 / 10),
  single("t-y4-fractions-decimals", 4, 2, "Which fraction is equivalent to 2/3?", ["4/6", "3/4", "2/6", "6/8"], 0, "Multiply top and bottom by 2: 2/3 = 4/6."),
  numeric("t-y4-measurement", 4, 2, "How many minutes are there in 2 hours 15 minutes?", 135, "2 hours = 120 minutes, plus 15 = 135.", () => 2 * 60 + 15),
  numeric("t-y4-measurement", 4, 2, "A square has sides of 6 cm. What is its area in cm²?", 36, "Area = 6 × 6 = 36 cm².", () => 6 * 6, { unit: "cm²" }),
  multiple("t-y4-shapes", 4, 2, "Select ALL the shapes that have at least one right angle.", ["Square", "Rectangle", "Equilateral triangle", "Regular hexagon"], [0, 1], "Squares and rectangles have four right angles. Equilateral triangles have 60° angles; regular hexagons have 120° angles."),
  single("t-y4-position", 4, 2, "A point at (2, 3) moves 3 right. Where is it now?", ["(5, 3)", "(2, 6)", "(5, 6)", "(−1, 3)"], 0, "Moving right changes the x-coordinate: 2 + 3 = 5, so (5, 3)."),

  /* ---------------- Year 5 ---------------- */
  single("t-y5-place-value", 5, 1, "What is the value of the 6 in 4,620,153?", ["6,000", "60,000", "600,000", "6,000,000"], 2, "The 6 is in the hundred thousands column: 600,000."),
  numeric("t-y5-multiply-divide", 5, 2, "Work out 36 × 24.", 864, "36 × 20 = 720 and 36 × 4 = 144; 720 + 144 = 864.", () => 36 * 24),
  multiple("t-y5-multiply-divide", 5, 2, "Select ALL the prime numbers.", ["21", "23", "27", "29"], [1, 3], "23 and 29 have exactly two factors. 21 = 3 × 7 and 27 = 3 × 9."),
  numeric("t-y5-fractions", 5, 2, "Work out 2/5 + 1/5. Give your answer as a decimal.", 0.6, "2/5 + 1/5 = 3/5, and 3/5 = 0.6.", () => 3 / 5),
  single("t-y5-fractions", 5, 2, "Which is the largest?", ["3/4", "0.7", "65%", "2/3"], 0, "3/4 = 0.75, 0.7, 65% = 0.65, 2/3 ≈ 0.667. So 3/4 is largest."),
  numeric("t-y5-fractions", 5, 3, "What is 3/8 of 64?", 24, "64 ÷ 8 = 8, then 8 × 3 = 24.", () => (64 / 8) * 3),
  numeric("t-y5-percentages", 5, 2, "What is 25% of 140?", 35, "25% is one quarter: 140 ÷ 4 = 35.", () => 140 * 0.25),
  numeric("t-y5-measurement", 5, 2, "Convert 3.5 kg into grams.", 3500, "1 kg = 1,000 g, so 3.5 kg = 3,500 g.", () => 3.5 * 1000, { unit: "g" }),
  numeric("t-y5-shapes", 5, 2, "Two angles on a straight line are 65° and x°. What is x?", 115, "Angles on a straight line add up to 180°: 180 − 65 = 115.", () => 180 - 65, { unit: "°" }),
  single("t-y5-statistics", 5, 1, "A line graph is best for showing…", ["favourite colours", "temperature over a day", "number of pets per child", "shoe sizes in a class"], 1, "Line graphs show how something changes over time, like temperature."),

  /* ---------------- 11+ ---------------- */
  numeric("t-11plus-number", "11plus", 2, "What is 15% of 260?", 39, "10% = 26, 5% = 13; 26 + 13 = 39.", () => 260 * 0.15),
  numeric("t-11plus-number", "11plus", 3, "What is the lowest common multiple of 6 and 8?", 24, "Multiples of 8: 8, 16, 24. 24 is also a multiple of 6.", () => 24),
  numeric("t-11plus-fractions", "11plus", 2, "Work out 3/4 − 1/3. Give your answer as a decimal to 2 decimal places.", 0.42, "3/4 − 1/3 = 9/12 − 4/12 = 5/12 ≈ 0.42.", () => Math.round((5 / 12) * 100) / 100, { tolerance: 0.005 }),
  single("t-11plus-fractions", "11plus", 2, "Simplify 18/24.", ["3/4", "2/3", "9/12", "6/8"], 0, "Divide top and bottom by 6: 18/24 = 3/4."),
  numeric("t-11plus-fractions", "11plus", 3, "A jacket costs £60. It is reduced by 1/5. What is the new price in pounds?", 48, "1/5 of 60 = 12, so 60 − 12 = £48.", () => 60 - 60 / 5, { unit: "£" }),
  numeric("t-11plus-algebra", "11plus", 2, "If 3n + 4 = 19, what is n?", 5, "3n = 19 − 4 = 15, so n = 15 ÷ 3 = 5.", () => (19 - 4) / 3),
  single("t-11plus-algebra", "11plus", 3, "What is the next term? 2, 5, 10, 17, 26, …", ["35", "37", "36", "33"], 1, "The differences go 3, 5, 7, 9, so next is +11: 26 + 11 = 37."),
  numeric("t-11plus-ratio", "11plus", 2, "Share £40 in the ratio 3 : 5. How much is the larger share in pounds?", 25, "8 parts = £40, so 1 part = £5, and 5 parts = £25.", () => (40 / 8) * 5, { unit: "£" }),
  numeric("t-11plus-geometry", "11plus", 2, "What is the area of a triangle with base 10 cm and height 7 cm (in cm²)?", 35, "Area = ½ × base × height = ½ × 10 × 7 = 35 cm².", () => 0.5 * 10 * 7, { unit: "cm²" }),
  multiple("t-11plus-geometry", "11plus", 3, "Select ALL the shapes whose interior angles add up to 360°.", ["Triangle", "Square", "Kite", "Pentagon"], [1, 2], "All quadrilaterals (like squares and kites) have angles adding to 360°. A triangle has 180°, a pentagon 540°."),
  numeric("t-11plus-word-problems", "11plus", 3, "A train leaves at 09:47 and arrives at 11:15. How many minutes is the journey?", 88, "09:47 → 10:00 is 13 min, 10:00 → 11:15 is 75 min; 13 + 75 = 88.", () => 13 + 75),
  numeric("t-11plus-word-problems", "11plus", 2, "Pens cost 45p each. How many pens can you buy with £5?", 11, "£5 = 500p. 500 ÷ 45 = 11 remainder 5, so 11 pens.", () => Math.floor(500 / 45)),
  single("t-11plus-data", "11plus", 2, "What is the mean of 4, 7, 9 and 12?", ["7", "8", "9", "32"], 1, "Total = 32, divided by 4 numbers = 8."),

  /* ======== Appended set (keep appending below; never insert above) ======== */

  /* ---------------- Year 3 (more) ---------------- */
  single("t-y3-shapes", 3, 1, "Which shape has 4 equal sides and 4 right angles?", ["Rectangle", "Square", "Triangle", "Circle"], 1, "A square has 4 equal sides and 4 right angles. A rectangle has right angles but its sides are not all equal."),
  multiple("t-y3-shapes", 3, 2, "Select ALL the 3D shapes.", ["Cube", "Circle", "Cylinder", "Square"], [0, 2], "Cubes and cylinders are solid shapes you can hold. Circles and squares are flat 2D shapes."),
  numeric("t-y3-statistics", 3, 1, "A bar chart shows 7 children like apples and 5 like bananas. How many more children like apples?", 2, "Find the difference: 7 − 5 = 2.", () => 7 - 5),
  single("t-y3-statistics", 3, 2, "In a pictogram, one circle stands for 2 children. How many children do 4 circles show?", ["4", "6", "8", "10"], 2, "Each circle is 2 children, so 4 circles are 4 × 2 = 8 children."),
  numeric("t-y3-place-value", 3, 1, "What number is 100 less than 432?", 332, "Taking away 100 changes the hundreds digit: 4 hundreds becomes 3 hundreds, so 332.", () => 432 - 100),
  numeric("t-y3-add-subtract", 3, 3, "Sam has 128 stickers. He gets 47 more. How many does he have now?", 175, "128 + 47: add the ones (8 + 7 = 15, carry 1), then the tens (2 + 4 + 1 = 7), then hundreds: 175.", () => 128 + 47),
  numeric("t-y3-multiply-divide", 3, 1, "Share 24 sweets equally between 4 friends. How many does each friend get?", 6, "24 ÷ 4 = 6, because 4 × 6 = 24.", () => 24 / 4),
  single("t-y3-fractions", 3, 2, "Which fraction is the biggest?", ["1/2", "1/5", "1/8", "1/10"], 0, "When the top number is 1, fewer equal parts means each part is bigger. 1/2 is the biggest."),
  numeric("t-y3-measurement", 3, 2, "Ella has £2 and spends 75p. How much change does she get, in pence?", 125, "£2 = 200p, and 200 − 75 = 125p.", () => 200 - 75, { unit: "p" }),

  /* ---------------- Year 4 (more) ---------------- */
  single("t-y4-shapes", 4, 1, "An angle smaller than a right angle is called…", ["acute", "obtuse", "reflex", "straight"], 0, "Acute angles are smaller than a right angle (less than 90°)."),
  multiple("t-y4-shapes", 4, 2, "Select ALL the triangles that always have at least two equal sides.", ["Equilateral", "Isosceles", "Scalene", "Right-angled scalene"], [0, 1], "Equilateral triangles have three equal sides and isosceles triangles have two. Scalene triangles have no equal sides."),
  single("t-y4-position", 4, 1, "Which point is 2 squares left of (5, 4)?", ["(3, 4)", "(7, 4)", "(5, 2)", "(5, 6)"], 0, "Moving left makes the x-coordinate smaller: 5 − 2 = 3, so (3, 4)."),
  numeric("t-y4-position", 4, 2, "A point at (1, 2) is translated 4 squares up. What is its new y-coordinate?", 6, "Moving up changes the y-coordinate: 2 + 4 = 6.", () => 2 + 4),
  numeric("t-y4-place-value", 4, 1, "What is 1,000 more than 6,275?", 7275, "Adding 1,000 changes the thousands digit: 6 becomes 7, so 7,275.", () => 6275 + 1000),
  multiple("t-y4-place-value", 4, 3, "Select ALL the numbers that round to 5,000 to the nearest thousand.", ["4,499", "4,500", "5,321", "5,500"], [1, 2], "Look at the hundreds digit. 4,500 rounds up to 5,000 and 5,321 rounds down to 5,000. 4,499 rounds to 4,000 and 5,500 rounds to 6,000."),
  numeric("t-y4-multiply-divide", 4, 2, "Work out 96 ÷ 4.", 24, "Halve twice: 96 ÷ 2 = 48, 48 ÷ 2 = 24.", () => 96 / 4),
  numeric("t-y4-fractions-decimals", 4, 2, "Write 35 hundredths as a decimal.", 0.35, "35 hundredths is 3 tenths and 5 hundredths: 0.35.", () => 35 / 100, { tolerance: 0.0001 }),
  numeric("t-y4-measurement", 4, 2, "Convert 4.5 km into metres.", 4500, "1 km = 1,000 m, so 4.5 km = 4,500 m.", () => 4.5 * 1000, { unit: "m" }),

  /* ---------------- Year 5 (more) ---------------- */
  numeric("t-y5-place-value", 5, 2, "The temperature is 3°C and falls by 8 degrees. What is the new temperature in °C?", -5, "Count down 8 from 3: 3 → 0 is 3 steps, 5 more steps takes you to −5.", () => 3 - 8),
  single("t-y5-place-value", 5, 2, "Round 2,465,000 to the nearest hundred thousand.", ["2,400,000", "2,500,000", "2,460,000", "3,000,000"], 1, "Look at the ten thousands digit, 6. It is 5 or more, so round up to 2,500,000."),
  single("t-y5-percentages", 5, 1, "Which is the same as 40%?", ["4/10", "0.04", "4/100", "1/40"], 0, "40% means 40 out of 100, which simplifies to 4/10 (or 0.4)."),
  numeric("t-y5-percentages", 5, 2, "A book costs £20. It has 10% off. What is the sale price, in pounds?", 18, "10% of £20 is £2, and £20 − £2 = £18.", () => 20 - 20 * 0.1, { unit: "£" }),
  single("t-y5-measurement", 5, 2, "Roughly how many centimetres are in 1 inch?", ["1.5", "2.5", "5", "10"], 1, "1 inch is about 2.5 cm (2.54 cm to be exact)."),
  numeric("t-y5-measurement", 5, 2, "A cuboid is 4 cm long, 3 cm wide and 2 cm tall. What is its volume in cm³?", 24, "Volume = length × width × height = 4 × 3 × 2 = 24 cm³.", () => 4 * 3 * 2, { unit: "cm³" }),
  numeric("t-y5-shapes", 5, 2, "Three angles around a point are 90°, 120° and x°. What is x?", 150, "Angles around a point add up to 360°: 360 − 90 − 120 = 150.", () => 360 - 90 - 120, { unit: "°" }),
  single("t-y5-shapes", 5, 1, "An angle of 210° is…", ["acute", "obtuse", "reflex", "a right angle"], 2, "Reflex angles are bigger than 180°, so 210° is reflex."),
  numeric("t-y5-statistics", 5, 2, "A bus leaves at 14:35 and arrives at 15:10. How many minutes is the journey?", 35, "14:35 → 15:00 is 25 minutes, then 10 more minutes: 35.", () => 25 + 10),
  single("t-y5-statistics", 5, 1, "A line graph shows a plant was 4 cm tall on Monday and 10 cm on Friday. How much did it grow?", ["4 cm", "6 cm", "10 cm", "14 cm"], 1, "Growth is the difference: 10 − 4 = 6 cm."),
  numeric("t-y5-multiply-divide", 5, 3, "Work out 1,248 ÷ 6.", 208, "Short division: 12 ÷ 6 = 2, 4 ÷ 6 = 0 r 4, 48 ÷ 6 = 8. So 208.", () => 1248 / 6),

  /* ---------------- 11+ (more) ---------------- */
  numeric("t-11plus-ratio", "11plus", 2, "A recipe for 4 people uses 300 g of flour. How much flour is needed for 6 people, in grams?", 450, "300 ÷ 4 = 75 g per person, and 75 × 6 = 450 g.", () => (300 / 4) * 6, { unit: "g" }),
  single("t-11plus-ratio", "11plus", 2, "3 pens cost £1.20. How much do 5 pens cost?", ["£1.80", "£2.00", "£2.40", "£6.00"], 1, "One pen costs £1.20 ÷ 3 = 40p, so 5 pens cost 5 × 40p = £2.00."),
  numeric("t-11plus-data", "11plus", 2, "What is the median of 3, 9, 4, 7, 12?", 7, "Put them in order: 3, 4, 7, 9, 12. The middle number is 7.", () => [3, 9, 4, 7, 12].sort((a, b) => a - b)[2]),
  single("t-11plus-data", "11plus", 2, "In a pie chart, a sector of 90° shows what fraction of the whole?", ["1/2", "1/3", "1/4", "1/6"], 2, "A whole pie chart is 360°, and 90/360 = 1/4."),
  numeric("t-11plus-number", "11plus", 2, "What is the highest common factor of 18 and 30?", 6, "Factors of 18: 1, 2, 3, 6, 9, 18. Factors of 30: 1, 2, 3, 5, 6, 10, 15, 30. The highest shared one is 6.", () => 6),
  multiple("t-11plus-number", "11plus", 2, "Select ALL the square numbers.", ["36", "48", "64", "90"], [0, 2], "36 = 6 × 6 and 64 = 8 × 8. 48 and 90 are not square numbers."),
  numeric("t-11plus-algebra", "11plus", 2, "If 2x − 7 = 11, what is x?", 9, "Add 7 to both sides: 2x = 18, then divide by 2: x = 9.", () => (11 + 7) / 2),
  single("t-11plus-algebra", "11plus", 3, "Which rule gives the nth term of 4, 7, 10, 13, …?", ["3n + 1", "n + 3", "4n", "3n + 4"], 0, "The sequence goes up by 3, so start with 3n. When n = 1, 3n = 3, and we need 4, so add 1: 3n + 1."),
  numeric("t-11plus-geometry", "11plus", 3, "How many degrees is each interior angle of a regular hexagon?", 120, "Interior angles of a hexagon add up to (6 − 2) × 180 = 720°, and 720 ÷ 6 = 120°.", () => ((6 - 2) * 180) / 6, { unit: "°" }),
  numeric("t-11plus-geometry", "11plus", 3, "An L-shape is a 6 cm × 4 cm rectangle with a 2 cm × 2 cm square cut from one corner. What is its area in cm²?", 20, "Whole rectangle = 24 cm², minus the 4 cm² square = 20 cm².", () => 6 * 4 - 2 * 2, { unit: "cm²" }),
  numeric("t-11plus-word-problems", "11plus", 1, "A cinema ticket costs £7.50. How much do 4 tickets cost, in pounds?", 30, "£7.50 × 4 = £30 (two tickets are £15, so four are £30).", () => 7.5 * 4, { unit: "£" }),
  numeric("t-11plus-word-problems", "11plus", 2, "Amy runs 2.4 km on Monday and 3.75 km on Tuesday. How far does she run altogether, in km?", 6.15, "Line up the decimal points: 2.40 + 3.75 = 6.15 km.", () => 2.4 + 3.75, { tolerance: 0.001, unit: "km" }),
  numeric("t-11plus-fractions", "11plus", 1, "What is 2/3 of 45?", 30, "45 ÷ 3 = 15, then 15 × 2 = 30.", () => (45 / 3) * 2),

  /* ---------------- Year 5: modules added from the client catalogue (appended so earlier IDs never shift) ---------------- */
  numeric("t-y5-add-subtract", 5, 2, "Work out 46,385 + 27,519.", 73904, "Add in columns from the ones, carrying when a column makes 10 or more: 73,904.", () => 46385 + 27519),
  numeric("t-y5-add-subtract", 5, 2, "Work out 80,000 − 36,452.", 43548, "Exchange across the zeros, then subtract column by column: 43,548. Check: 43,548 + 36,452 = 80,000.", () => 80000 - 36452),
  single("t-y5-add-subtract", 5, 3, "A town had 72,400 people. 3,850 moved in and 1,200 moved out. How many people live there now?", ["74,250", "75,050", "77,450", "69,750"], 1, "Add the people who moved in, then subtract those who left: 72,400 + 3,850 − 1,200 = 75,050."),
  numeric("t-y5-written-methods", 5, 2, "Work out 246 × 32.", 7872, "246 × 2 = 492 and 246 × 30 = 7,380. 492 + 7,380 = 7,872.", () => 246 * 32),
  single("t-y5-written-methods", 5, 2, "347 toys are packed 8 to a box. How many boxes are needed to pack them all?", ["42", "43", "44", "45"], 2, "347 ÷ 8 = 43 remainder 3. The 3 leftover toys need one more box, so 44 boxes."),
  numeric("t-y5-written-methods", 5, 1, "Work out 2.45 × 100.", 245, "Multiplying by 100 moves each digit two places to the left: 245.", () => 2.45 * 100, { tolerance: 0.001 }),
  single("t-y5-position", 5, 1, "Translate the point (1, 3) 2 squares right and 3 squares up. Where does it land?", ["(3, 6)", "(4, 5)", "(3, 0)", "(−1, 6)"], 0, "Add 2 to the x-coordinate and 3 to the y-coordinate: (1 + 2, 3 + 3) = (3, 6)."),
  single("t-y5-position", 5, 2, "Reflect the point (2, 4) in the line x = 5. What is its image?", ["(8, 4)", "(2, 6)", "(7, 4)", "(5, 4)"], 0, "(2, 4) is 3 squares left of x = 5, so its image is 3 squares right: (8, 4)."),
  multiple("t-y5-position", 5, 2, "Select ALL the things that stay the same when a shape is reflected.", ["its side lengths", "its angles", "the way it faces", "its size"], [0, 1, 3], "A reflection keeps the size, side lengths and angles. It flips the shape, so the way it faces can change."),
];
