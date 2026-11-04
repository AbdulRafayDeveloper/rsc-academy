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
];
