/**
 * Year 5 Maths, built from the client's Curriculum Catalogue 2.0 and Complete Lesson Plans.
 * Structure (strands → modules → lessons) and lesson IDs follow the catalogue exactly.
 * Each lesson's `content` is pupil-facing lesson text (Markdown subset, see components/content/lesson-content.tsx),
 * generated from the lesson plan's objective and teaching example. DEMO CONTENT: needs academic review before release.
 */

export interface Y5Lesson {
  code: string; // catalogue lesson ID, e.g. BS-Y5-M05-L01
  title: string;
  objective: string;
  content: string;
  /** Generated lesson video (MP4 + WebVTT captions). Lessons without one use the demo placeholder. */
  video?: { url: string; captions: string; transcript: string };
}

export interface Y5Module {
  code: string; // catalogue module ID, e.g. BS-Y5-M05
  slug: string; // demo topic slug (kept stable so existing questions and quizzes stay attached)
  title: string;
  halfTerm: string;
  lessons: Y5Lesson[];
}

export interface Y5Strand {
  title: string;
  modules: Y5Module[];
}

export const Y5_MATHS: Y5Strand[] = [
  /* ------------------------------------------------------------------ */
  {
    title: "Number and place value",
    modules: [
      {
        code: "BS-Y5-M01",
        slug: "place-value",
        title: "Numbers to one million",
        halfTerm: "Autumn 1",
        lessons: [
          {
            code: "BS-Y5-M01-L01",
            video: {
              url: "/demo/videos/BS-Y5-M01-L01.mp4",
              captions: "/demo/videos/BS-Y5-M01-L01.vtt",
              transcript: `Hello! Today we're reading numbers all the way up to one million. Big numbers use the same columns as small ones. There are just more of them. The comma splits the number into two groups. Read the first group, then say thousand. Six hundred and four thousand. Then read the rest: eight hundred and ten. Look at the four. It's in the thousands column. So the four is worth four thousand. To order numbers, compare the biggest column first. Both start with six. Next, the ten thousands: zero and four. So six hundred and forty thousand, one hundred and eighty is larger. Now you try. What is the seven worth in three hundred and seventy-two thousand, five hundred and nineteen? Pause and have a go. The seven is in the ten thousands column, so it's worth seventy thousand. Brilliant!`,
            },
            title: "Build and order numbers to a million",
            objective: "I can build and order numbers to a million.",
            content: `## What you'll learn
I can build and order numbers up to one million.

## Remember
In 4,526 the 5 is worth **500**, because it is in the hundreds column.

## Learn
Big numbers use the same columns, just more of them. Read the number in two groups: the **thousands** group and the **ones** group.

| Hundred thousands | Ten thousands | Thousands | Hundreds | Tens | Ones |
| --- | --- | --- | --- | --- | --- |
| 6 | 0 | 4 | 8 | 1 | 0 |

**604,810** is read as *six hundred and four thousand, eight hundred and ten*.

The 4 is in the thousands column, so it is worth **4,000**.

> Tip: The comma splits the thousands from the ones. Read the part before the comma, say "thousand", then read the rest.

## Ordering numbers
To order numbers, compare the biggest column first. If those digits match, move one column to the right.

- 604,810 and 640,180: the hundred thousands match (6). The ten thousands are 0 and 4, so **640,180 is larger**.

## Try it together
What is the value of the 7 in 372,519?
The 7 is in the ten thousands column, so it is worth **70,000**.

## Your turn
1. Write *two hundred and fifty thousand and six* in digits.
2. What is the value of the 9 in 109,342?
3. Put these in order, smallest first: 98,700 · 907,800 · 97,800

## Check your answers
1. 250,006
2. 9,000
3. 97,800 · 98,700 · 907,800

## Key words
place value · digit · hundred thousands · ascending order`,
          },
          {
            code: "BS-Y5-M01-L02",
            title: "Round and count through zero",
            objective: "I can round and count through zero.",
            content: `## What you'll learn
I can round large numbers and count forwards and backwards through zero.

## Remember
To round to the nearest 10, look at the ones digit. 5 or more rounds **up**.

## Learn
### Rounding big numbers
Round **487,650** to the nearest 100,000.

1. It sits between 400,000 and 500,000.
2. Look at the next column, the ten thousands. It is **8**.
3. 8 is 5 or more, so round up.

487,650 rounds to **500,000**.

### Counting through zero
Numbers below zero are **negative**. On a number line they sit to the left of 0.

−3 · −2 · −1 · 0 · 1 · 2

−3 is further left than 2, so **−3 is smaller than 2**. From −3 to 2 is **5 steps**.

> Tip: Think of a thermometer. −3°C is colder than 2°C.

## Try it together
The temperature is 4°C. It falls by 6 degrees. Count back 6 from 4: 3, 2, 1, 0, −1, −2.
The new temperature is **−2°C**.

## Your turn
1. Round 362,415 to the nearest 10,000.
2. Round 2,465,000 to the nearest 100,000.
3. Start at 2 and count back 5. Where do you land?

## Check your answers
1. 360,000
2. 2,500,000
3. −3

## Key words
round · nearest · negative number · number line`,
          },
          {
            code: "BS-Y5-M01-L03",
            title: "Read Roman numerals and dates",
            objective: "I can read Roman numerals and dates.",
            content: `## What you'll learn
I can read Roman numerals, including years such as dates on buildings.

## Remember
I = 1, V = 5, X = 10.

## Learn
| I | V | X | L | C | D | M |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 5 | 10 | 50 | 100 | 500 | 1,000 |

Read Roman numerals **in groups**, from the largest value to the smallest, and add them up.

**MMXXVI**
- MM = 1,000 + 1,000 = 2,000
- XX = 10 + 10 = 20
- VI = 5 + 1 = 6

2,000 + 20 + 6 = **2026**

> Tip: A smaller symbol **before** a bigger one means subtract. IV = 4, IX = 9, XL = 40, XC = 90, CM = 900.

## Try it together
Read **MCMXC**: M = 1,000, CM = 900, XC = 90.
1,000 + 900 + 90 = **1990**

## Your turn
1. What is XLVII?
2. What year is MDCCC?
3. Write 2019 in Roman numerals.

## Check your answers
1. 47 (XL = 40, VII = 7)
2. 1800 (M = 1,000, D = 500, CCC = 300)
3. MMXIX

## Key words
Roman numerals · symbol · add · subtract`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Addition and subtraction",
    modules: [
      {
        code: "BS-Y5-M02",
        slug: "add-subtract",
        title: "Large numbers and checks",
        halfTerm: "Autumn 1",
        lessons: [
          {
            code: "BS-Y5-M02-L01",
            title: "Add and subtract large numbers formally",
            objective: "I can add and subtract large numbers formally.",
            content: `## What you'll learn
I can add and subtract numbers with more than four digits using columns.

## Remember
Line up the digits by place value: ones under ones, tens under tens.

## Learn
Add **58,467 + 34,798** in columns. Start with the ones.

| | TTh | Th | H | T | O |
| --- | --- | --- | --- | --- | --- |
| | 5 | 8 | 4 | 6 | 7 |
| + | 3 | 4 | 7 | 9 | 8 |
| = | 9 | 3 | 2 | 6 | 5 |

- Ones: 7 + 8 = 15. Write 5, carry 1.
- Tens: 6 + 9 + 1 = 16. Write 6, carry 1.
- Hundreds: 4 + 7 + 1 = 12. Write 2, carry 1.
- Thousands: 8 + 4 + 1 = 13. Write 3, carry 1.
- Ten thousands: 5 + 3 + 1 = 9.

58,467 + 34,798 = **93,265**

> Tip: Check with the inverse. 93,265 − 34,798 should give 58,467.

## Try it together
72,503 − 18,246. Exchange where the top digit is too small.
Ones: 3 − 6 needs an exchange, but there are 0 tens, so exchange 1 hundred for 10 tens first (5 hundreds become 4). Then move 1 ten to the ones: 13 − 6 = 7. Tens: 9 − 4 = 5. Hundreds: 4 − 2 = 2. Thousands: 2 − 8 needs an exchange, 12 − 8 = 4. Ten thousands: 6 − 1 = 5.
Answer: **54,257**

## Your turn
1. 46,385 + 27,519
2. 80,000 − 36,452
3. 125,640 + 48,375

## Check your answers
1. 73,904
2. 43,548
3. 174,015

## Key words
column method · carry · exchange · inverse`,
          },
          {
            code: "BS-Y5-M02-L02",
            title: "Calculate mentally with larger numbers",
            objective: "I can calculate mentally with larger numbers.",
            content: `## What you'll learn
I can add and subtract large numbers in my head using clever steps.

## Remember
9 + 6 = 15 can be done as 9 + 1 = 10, then 10 + 5 = 15.

## Learn
### Bridging through a round number
**19,999 + 6**
- 19,999 needs **1** to reach 20,000.
- 6 = 1 + 5
- 20,000 + 5 = **20,005**

### Round and adjust
**45,000 − 9,999**
- 9,999 is 1 less than 10,000.
- 45,000 − 10,000 = 35,000
- You took away 1 too many, so add it back: **35,001**

> Tip: Look for numbers close to a round number, such as 9,999 or 29,998. Round them, then adjust.

## Try it together
68,000 + 4,999: add 5,000 to get 73,000, then take 1 away. Answer: **72,999**

## Your turn
1. 39,997 + 8
2. 70,000 − 19,999
3. 125,000 + 49,999

## Check your answers
1. 40,005
2. 50,001
3. 174,999

## Key words
mental method · bridge · round and adjust`,
          },
          {
            code: "BS-Y5-M02-L03",
            title: "Select and check operations across several steps",
            objective: "I can select and check operations across several steps.",
            content: `## What you'll learn
I can solve word problems with more than one step and check my answer.

## Remember
"Rises", "more" and "gains" usually mean **add**. "Falls", "fewer" and "spends" usually mean **subtract**.

## Learn
A total of **58,467** rises by **34,798**, then falls by **4,000**. What is the new total?

1. **Rises** by 34,798, so add: 58,467 + 34,798 = 93,265
2. **Falls** by 4,000, so subtract: 93,265 − 4,000 = **89,265**

### Check it
Estimate first: 58,000 + 35,000 − 4,000 = 89,000. Our answer, 89,265, is close, so it is sensible.

> Tip: Write each step on its own line. It is easier to find a mistake.

## Try it together
A school raises £12,450 in spring and £8,300 in summer. It spends £6,500 on books. How much is left?
12,450 + 8,300 = 20,750, then 20,750 − 6,500 = **£14,250**

## Your turn
1. A stadium has 45,600 seats. 38,250 are sold on Friday and 6,900 more on Saturday. How many seats are still free?
2. A town had 72,400 people. 3,850 moved in and 1,200 moved out. How many people live there now?

## Check your answers
1. 38,250 + 6,900 = 45,150 sold, so 45,600 − 45,150 = **450** free
2. 72,400 + 3,850 − 1,200 = **75,050**

## Key words
multi-step · estimate · check`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Multiplication and division",
    modules: [
      {
        code: "BS-Y5-M03",
        slug: "multiply-divide",
        title: "Factors, multiples and prime numbers",
        halfTerm: "Autumn 2",
        lessons: [
          {
            code: "BS-Y5-M03-L01",
            title: "Find factors and common multiples",
            objective: "I can find factors and common multiples.",
            content: `## What you'll learn
I can find factors of a number and multiples that two numbers share.

## Remember
3 × 6 = 18, so 3 and 6 are **factors** of 18.

## Learn
### Factors come in pairs
Factors of **18**: 1 × 18, 2 × 9, 3 × 6, so 1, 2, 3, 6, 9, 18.
Factors of **24**: 1 × 24, 2 × 12, 3 × 8, 4 × 6, so 1, 2, 3, 4, 6, 8, 12, 24.

The factors in **both** lists are the **common factors**: **1, 2, 3 and 6**.

### Common multiples
Multiples of 4: 4, 8, **12**, 16, 20, **24**…
Multiples of 6: 6, **12**, 18, **24**…
12 and 24 are **common multiples** of 4 and 6.

> Tip: Find factors in pairs, starting from 1. Stop when the pairs start to repeat.

## Try it together
Common factors of 12 and 20?
12: 1, 2, 3, 4, 6, 12. 20: 1, 2, 4, 5, 10, 20. Common factors: **1, 2 and 4**.

## Your turn
1. List all the factors of 30.
2. What are the common factors of 16 and 24?
3. Find the first two common multiples of 3 and 5.

## Check your answers
1. 1, 2, 3, 5, 6, 10, 15, 30
2. 1, 2, 4, 8
3. 15 and 30

## Key words
factor · factor pair · multiple · common factor · common multiple`,
          },
          {
            code: "BS-Y5-M03-L02",
            title: "Classify prime and composite numbers",
            objective: "I can classify prime and composite numbers.",
            content: `## What you'll learn
I can tell whether a number is prime or composite.

## Remember
A factor divides into a number exactly, with no remainder.

## Learn
- A **prime number** has exactly **two** factors: 1 and itself.
- A **composite number** has **more than two** factors.
- 1 is neither prime nor composite: it has only one factor.

### Is 29 prime?
Check small factors: 29 ÷ 2, 29 ÷ 3 and 29 ÷ 5 all leave a remainder. 6 × 6 = 36 is already bigger than 29, so we can stop.
29 has only the factors 1 and 29, so **29 is prime**.

### Is 27 prime?
27 = 3 × 9, so it has the factors 1, 3, 9 and 27.
**27 is composite.**

> Tip: The prime numbers below 20 are 2, 3, 5, 7, 11, 13, 17 and 19. 2 is the only even prime.

## Try it together
Is 51 prime? 5 + 1 = 6, which divides by 3, so 51 divides by 3: 51 = 3 × 17. **Composite.**

## Your turn
1. Is 37 prime or composite?
2. Is 49 prime or composite?
3. List the prime numbers between 20 and 30.

## Check your answers
1. Prime
2. Composite (7 × 7)
3. 23 and 29

## Key words
prime · composite · factor`,
          },
          {
            code: "BS-Y5-M03-L03",
            title: "Use squares and cubes",
            objective: "I can use squares and cubes.",
            content: `## What you'll learn
I can find square and cube numbers and use the ² and ³ notation.

## Remember
5 × 5 = 25.

## Learn
### Square numbers
A square number is a number multiplied by **itself**. Picture a square array of dots.
**5² = 5 × 5 = 25**: an array 5 rows by 5 columns.

### Cube numbers
A cube number is a number multiplied by itself **three times**. Picture a cube built from small cubes.
**3³ = 3 × 3 × 3 = 27**: a cube 3 long, 3 wide and 3 tall.

| n | 1 | 2 | 3 | 4 | 5 | 10 |
| --- | --- | --- | --- | --- | --- | --- |
| n² | 1 | 4 | 9 | 16 | 25 | 100 |
| n³ | 1 | 8 | 27 | 64 | 125 | 1,000 |

> Tip: 3² is **not** 3 × 2. It means 3 × 3.

## Try it together
4² + 3² = 16 + 9 = **25**

## Your turn
1. What is 7²?
2. What is 2³?
3. What is 10³?
4. Which is bigger, 4³ or 8²?

## Check your answers
1. 49
2. 8
3. 1,000
4. They are equal: both are 64

## Key words
square number · cube number · squared (²) · cubed (³)`,
          },
        ],
      },
      {
        code: "BS-Y5-M04",
        slug: "written-methods",
        title: "Written methods, remainders and scaling",
        halfTerm: "Autumn 2",
        lessons: [
          {
            code: "BS-Y5-M04-L01",
            title: "Use long multiplication",
            objective: "I can use long multiplication.",
            content: `## What you'll learn
I can multiply a 3-digit number by a 2-digit number using long multiplication.

## Remember
246 × 2 = 492.

## Learn
Calculate **246 × 32**. Split 32 into **30 + 2** and find two partial products.

| | Th | H | T | O |
| --- | --- | --- | --- | --- |
| | | 2 | 4 | 6 |
| × | | | 3 | 2 |
| 246 × 2 | | 4 | 9 | 2 |
| 246 × 30 | 7 | 3 | 8 | 0 |
| Total | 7 | 8 | 7 | 2 |

- 246 × 2 = 492
- 246 × 30 = 7,380 (246 × 3 = 738, then × 10)
- 492 + 7,380 = **7,872**

> Tip: When you multiply by the tens digit, put a 0 in the ones column first.

## Try it together
135 × 24 = (135 × 20) + (135 × 4) = 2,700 + 540 = **3,240**

## Your turn
1. 312 × 21
2. 407 × 13
3. 258 × 36

## Check your answers
1. 6,552
2. 5,291
3. 9,288

## Key words
long multiplication · partial product · place holder`,
          },
          {
            code: "BS-Y5-M04-L02",
            title: "Use short division and interpret remainders",
            objective: "I can use short division and interpret remainders.",
            content: `## What you'll learn
I can divide using short division and decide what to do with a remainder.

## Remember
8 × 4 = 32 and 8 × 5 = 40.

## Learn
Divide **347 ÷ 8** with short division.
- 3 ÷ 8 = 0. Carry 3 to make 34.
- 34 ÷ 8 = 4 remainder 2. Carry 2 to make 27.
- 27 ÷ 8 = 3 remainder 3.

347 ÷ 8 = **43 remainder 3**

### What does the remainder mean?
347 toys are packed 8 to a box. 43 boxes hold 344 toys, and 3 are left over. To pack **all** the toys you need **44 boxes**.

> Tip: Read the question. Sometimes you round **up** (boxes, cars, trips). Sometimes you round **down** (how many tickets you can afford).

## Try it together
Tickets cost £6. How many can you buy with £50?
50 ÷ 6 = 8 remainder 2. You cannot buy part of a ticket, so **8 tickets**.

## Your turn
1. 125 ÷ 4
2. 50 children go on a trip. Each car takes 6 children. How many cars are needed?
3. 95 ÷ 7

## Check your answers
1. 31 remainder 1
2. 50 ÷ 6 = 8 remainder 2, so **9 cars**
3. 13 remainder 4

## Key words
short division · remainder · round up · round down`,
          },
          {
            code: "BS-Y5-M04-L03",
            title: "Scale with rates and powers of ten",
            objective: "I can scale with rates and powers of ten.",
            content: `## What you'll learn
I can multiply and divide by 10, 100 and 1,000, and scale amounts up and down.

## Remember
Multiplying by 10 makes each digit **ten times** bigger.

## Learn
Scale **2.45 kg** by ten.

| Tens | Ones | . | Tenths | Hundredths |
| --- | --- | --- | --- | --- |
| | 2 | . | 4 | 5 |
| 2 | 4 | . | 5 | |

Each digit moves **one place to the left**: 2.45 × 10 = **24.5 kg**.

- × 100: digits move two places left. 2.45 × 100 = 245
- ÷ 100: digits move two places right. 3,600 ÷ 100 = 36

### Rates
One pen costs 35p. Ten pens cost 35p × 10 = 350p = **£3.50**.

> Tip: The decimal point does not move. The digits move.

## Try it together
A recipe uses 0.6 kg of flour for 1 cake. For 100 cakes: 0.6 × 100 = **60 kg**.

## Your turn
1. 3.7 × 100
2. 4,500 ÷ 1,000
3. A bottle holds 1.25 litres. How much do 10 bottles hold?

## Check your answers
1. 370
2. 4.5
3. 12.5 litres

## Key words
scale · rate · multiply by 10, 100, 1,000 · place value`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Fractions",
    modules: [
      {
        code: "BS-Y5-M05",
        slug: "fractions",
        title: "Equivalence and operations",
        halfTerm: "Spring 1",
        lessons: [
          {
            code: "BS-Y5-M05-L01",
            video: {
              url: "/demo/videos/BS-Y5-M05-L01.mp4",
              captions: "/demo/videos/BS-Y5-M05-L01.vtt",
              transcript: `Hello! Today we're going to compare fractions. Here's our question. Which is larger: three quarters, or five eighths? The bottom numbers, the denominators, are different. Four and eight. Four times two makes eight, so let's change quarters into eighths. Whatever we do to the bottom, we do to the top. Three times two is six. Now both fractions are in eighths. Six eighths and five eighths. Six is more than five, so three quarters is larger than five eighths. Top tip: whatever you multiply the denominator by, multiply the numerator by the same number. Now you try. Which is larger: two fifths, or three tenths? Pause the video and have a go. Two fifths is four tenths, so two fifths is larger. Well done!`,
            },
            title: "Compare equivalent fractions",
            objective: "I can compare equivalent fractions.",
            content: `## What you'll learn
I can compare fractions by changing them to the same denominator.

## Remember
1/2 = 2/4. They are **equivalent**: the same amount.

## Learn
Which is larger, **3/4** or **5/8**?

The denominators are different, so make them the same. 4 × 2 = 8, so change quarters into eighths.

3/4 = (3 × 2) / (4 × 2) = **6/8**

Now compare: 6/8 and 5/8. Same denominator, so compare the numerators. 6 is more than 5.

**3/4 is larger than 5/8.**

> Tip: Whatever you multiply the denominator by, multiply the numerator by the same number.

## Try it together
Compare 2/3 and 7/12. 3 × 4 = 12, so 2/3 = 8/12. 8/12 is more than 7/12, so **2/3 is larger**.

## Your turn
1. Write two fractions equivalent to 3/5.
2. Which is larger, 3/10 or 2/5?
3. Simplify 4/6.

## Check your answers
1. For example 6/10 and 9/15
2. 2/5 = 4/10, so **2/5 is larger**
3. 2/3

## Key words
equivalent · numerator · denominator · simplify`,
          },
          {
            code: "BS-Y5-M05-L02",
            title: "Work with mixed and improper fractions",
            objective: "I can work with mixed and improper fractions.",
            content: `## What you'll learn
I can change improper fractions into mixed numbers and back again.

## Remember
4/4 is one whole.

## Learn
An **improper fraction** has a numerator bigger than its denominator, like **11/4**.
A **mixed number** has a whole number and a fraction, like **2¾**.

### 11/4 to a mixed number
On a number line counted in quarters: 4/4 = 1, 8/4 = 2, then 3 more quarters.
11 ÷ 4 = 2 remainder 3, so **11/4 = 2¾**.

### 2¾ back to an improper fraction
2 wholes = 8 quarters. 8 + 3 = 11, so **2¾ = 11/4**.

> Tip: Whole number × denominator, then add the numerator.

## Try it together
Change 2⅗ to an improper fraction: 2 × 5 = 10, 10 + 3 = 13, so **13/5**.

## Your turn
1. Change 17/3 to a mixed number.
2. Change 4½ to an improper fraction.
3. Which is larger, 9/4 or 2⅓?

## Check your answers
1. 5⅔
2. 9/2
3. 9/4 = 2¼ and ¼ is less than ⅓, so **2⅓ is larger**

## Key words
improper fraction · mixed number · whole`,
          },
          {
            code: "BS-Y5-M05-L03",
            title: "Calculate with fractions and whole numbers",
            objective: "I can calculate with fractions and whole numbers.",
            content: `## What you'll learn
I can multiply fractions and mixed numbers by a whole number.

## Remember
3 × 1/4 = 3/4: three lots of one quarter.

## Learn
Calculate **3 × 1¾**.

Split the mixed number: 1¾ = 1 + ¾.
- 3 × 1 = 3
- 3 × ¾ = 9/4 = 2¼
- 3 + 2¼ = **5¼**

So **3 × 1¾ = 5¼**.

> Tip: When you multiply a fraction by a whole number, multiply the **numerator** only. The denominator stays the same.

## Try it together
4 × 2/3 = 8/3. 8 ÷ 3 = 2 remainder 2, so **2⅔**.

## Your turn
1. 5 × 3/10
2. 2 × 1½
3. 4 × 2¼

## Check your answers
1. 15/10 = 1½
2. 3
3. 9

## Key words
multiply · mixed number · numerator`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Decimals and percentages",
    modules: [
      {
        code: "BS-Y5-M06",
        slug: "percentages",
        title: "Link fractions, decimals and percentages",
        halfTerm: "Spring 1",
        lessons: [
          {
            code: "BS-Y5-M06-L01",
            title: "Read and compare thousandths",
            objective: "I can read and compare thousandths.",
            content: `## What you'll learn
I can read decimals with three decimal places and compare them.

## Remember
0.1 is one tenth. 0.01 is one hundredth.

## Learn
The third decimal place is **thousandths**.

| Ones | . | Tenths | Hundredths | Thousandths |
| --- | --- | --- | --- | --- |
| 0 | . | 6 | 0 | 8 |
| 0 | . | 6 | 8 | 0 |

Compare **0.608** and **0.68**. Line up the decimal points. Write 0.68 as **0.680** so both have three places.

- Tenths: 6 and 6, the same.
- Hundredths: 0 and 8. 8 is bigger.

**0.680 is greater than 0.608.**

> Tip: A longer decimal is not always bigger. Compare column by column from the left.

## Try it together
Order 0.55, 0.5 and 0.505, smallest first. As thousandths: 0.550, 0.500, 0.505. Answer: **0.5, 0.505, 0.55**.

## Your turn
1. What is the value of the 7 in 3.217?
2. Which is greater, 0.45 or 0.405?
3. Order 1.2, 1.02, 1.202, smallest first.

## Check your answers
1. 7 thousandths (0.007)
2. 0.45
3. 1.02, 1.2, 1.202

## Key words
decimal · tenths · hundredths · thousandths · compare`,
          },
          {
            code: "BS-Y5-M06-L02",
            title: "Convert fractions and decimals and round",
            objective: "I can convert fractions and decimals and round.",
            content: `## What you'll learn
I can write decimals as fractions and round decimals to one decimal place.

## Remember
0.3 = 3/10.

## Learn
### Decimals to fractions
**0.47** is 4 tenths and 7 hundredths, which is 47 hundredths: **47/100**.

### Rounding to one decimal place
Round **0.47** to one decimal place. Look at the **hundredths** digit: 7.
7 is 5 or more, so round the tenths up: **0.47 ≈ 0.5**.

| Decimal | Fraction | To 1 d.p. |
| --- | --- | --- |
| 0.47 | 47/100 | 0.5 |
| 0.32 | 32/100 | 0.3 |
| 0.125 | 125/1000 = 1/8 | 0.1 |

> Tip: Rounding to one decimal place means "to the nearest tenth".

## Try it together
Round 2.36 to one decimal place. The hundredths digit is 6, so round up: **2.4**.

## Your turn
1. Write 0.09 as a fraction.
2. Write 3/4 as a decimal.
3. Round 7.849 to one decimal place.

## Check your answers
1. 9/100
2. 0.75
3. 7.8

## Key words
convert · decimal place · round · tenth`,
          },
          {
            code: "BS-Y5-M06-L03",
            title: "Solve problems with familiar percentages",
            objective: "I can solve problems with familiar percentages.",
            content: `## What you'll learn
I can find familiar percentages of amounts.

## Remember
Per cent means "out of 100". 50% = 50/100 = ½.

## Learn
Find **40% of 30**.

40% = 40/100 = **2/5**.
- 1/5 of 30 = 30 ÷ 5 = 6
- 2/5 of 30 = 6 × 2 = **12**

So **40% of 30 = 12**.

| Percentage | Fraction |
| --- | --- |
| 50% | ½ |
| 25% | ¼ |
| 75% | ¾ |
| 20% | 1/5 |
| 10% | 1/10 |

> Tip: To find 10%, divide by 10. Lots of other percentages can be built from 10%.

## Try it together
A £20 book has 10% off. 10% of £20 = £2, so the sale price is **£18**.

## Your turn
1. 25% of 60
2. 10% of 250
3. 75% of 80

## Check your answers
1. 15
2. 25
3. 60

## Key words
per cent · percentage · fraction of an amount`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Measurement",
    modules: [
      {
        code: "BS-Y5-M07",
        slug: "measurement",
        title: "Units, perimeter, area and volume",
        halfTerm: "Spring 2",
        lessons: [
          {
            code: "BS-Y5-M07-L01",
            title: "Convert metric and approximate imperial measures",
            objective: "I can convert metric and approximate imperial measures.",
            content: `## What you'll learn
I can convert between metric units and know rough imperial equivalents.

## Remember
1 km = 1,000 m.

## Learn
Convert **2.35 km** to metres. Multiply by 1,000: 2.35 × 1,000 = **2,350 m**.

| Metric facts | |
| --- | --- |
| 1 km = 1,000 m | 1 m = 100 cm |
| 1 kg = 1,000 g | 1 litre = 1,000 ml |

### Imperial units
Some older units are still used in the UK. We use **rough** equivalents:
- 1 inch ≈ 2.5 cm
- 1 pint ≈ 570 ml (a bit more than half a litre)
- 1 kg ≈ 2.2 pounds (lb)

> Tip: Bigger unit to smaller unit: multiply. Smaller unit to bigger unit: divide.

## Try it together
1,500 m in km: 1,500 ÷ 1,000 = **1.5 km**

## Your turn
1. Convert 4.2 kg to grams.
2. Convert 750 ml to litres.
3. About how many centimetres are in 12 inches?

## Check your answers
1. 4,200 g
2. 0.75 litres
3. About 30 cm

## Key words
convert · metric · imperial · approximately (≈)`,
          },
          {
            code: "BS-Y5-M07-L02",
            title: "Find perimeter and area",
            objective: "I can find perimeter and area.",
            content: `## What you'll learn
I can find the perimeter and area of rectangles.

## Remember
Perimeter is the distance **around** a shape. Area is the space **inside** it.

## Learn
A rectangle is **7 m** long and **4 m** wide.

**Area** = length × width = 7 × 4 = **28 m²**

**Perimeter** = add all four sides = 7 + 4 + 7 + 4 = **22 m**

> Tip: Area is measured in **square** units (m², cm²). Perimeter is a length (m, cm).

## Try it together
A square has sides of 6 cm.
Area = 6 × 6 = **36 cm²**. Perimeter = 6 × 4 = **24 cm**.

## Your turn
1. Find the area and perimeter of a rectangle 9 cm by 3 cm.
2. A rectangle has a perimeter of 20 cm and a length of 6 cm. How wide is it?
3. What is the area of that rectangle?

## Check your answers
1. Area 27 cm², perimeter 24 cm
2. 6 + 6 = 12, 20 − 12 = 8, 8 ÷ 2 = **4 cm**
3. 6 × 4 = **24 cm²**

## Key words
perimeter · area · square centimetres (cm²) · square metres (m²)`,
          },
          {
            code: "BS-Y5-M07-L03",
            title: "Estimate area, volume and capacity",
            objective: "I can estimate area, volume and capacity.",
            content: `## What you'll learn
I can estimate the area of curved shapes and find volume by counting cubes.

## Remember
Area can be found by counting squares on a grid.

## Learn
### Estimating area
A leaf is drawn on 1 cm squares.
- Count the **whole** squares: 14
- Count squares that are **about half** covered: 6, which make about 3 whole squares
- Ignore squares that are only a tiny bit covered

Estimated area ≈ 14 + 3 = **17 cm²**

### Volume
Volume is the space a solid takes up. Count **unit cubes** (1 cm³ each).
A cuboid 4 cubes long, 3 wide and 2 tall: 4 × 3 = 12 cubes in a layer, 2 layers = **24 cm³**.

> Tip: Capacity is how much a container holds. A 10 cm × 10 cm × 10 cm box holds **1 litre**.

## Try it together
A box is 5 cubes long, 2 wide and 3 tall. 5 × 2 = 10 per layer, 3 layers = **30 cm³**.

## Your turn
1. A shape covers 9 whole squares and 4 half squares. Estimate its area.
2. Find the volume of a cuboid 3 cm by 3 cm by 3 cm.
3. Which is more: a 1-litre bottle or a 500 ml carton?

## Check your answers
1. 9 + 2 = **11 cm²**
2. **27 cm³**
3. The 1-litre bottle (1,000 ml)

## Key words
estimate · volume · cubic centimetre (cm³) · capacity`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Statistics",
    modules: [
      {
        code: "BS-Y5-M08",
        slug: "statistics",
        title: "Line graphs and tables",
        halfTerm: "Spring 2",
        lessons: [
          {
            code: "BS-Y5-M08-L01",
            title: "Read and complete a timetable",
            objective: "I can read and complete a timetable.",
            content: `## What you'll learn
I can read a timetable and work out how long a journey takes.

## Remember
There are 60 minutes in 1 hour.

## Learn
Two trains leave at **09:25** and **10:05**. How long is the gap?

Count on to the next o'clock, then add the rest:
- 09:25 to 10:00 = **35 minutes**
- 10:00 to 10:05 = **5 minutes**
- 35 + 5 = **40 minutes**

| Stop | Bus A | Bus B |
| --- | --- | --- |
| Park | 08:50 | 09:20 |
| School | 09:15 | 09:45 |
| Library | 09:32 | 10:02 |

> Tip: Read **across** a row to follow one stop. Read **down** a column to follow one bus.

## Try it together
Bus A from Park to School: 08:50 to 09:00 is 10 minutes, then 15 more. **25 minutes**.

## Your turn
1. How long does Bus A take from School to Library?
2. How long does Bus A take from Park to Library?
3. You reach the School stop at 09:30. Which bus can you catch, and when does it reach the Library?

## Check your answers
1. 17 minutes
2. 42 minutes
3. Bus B at 09:45, reaching the Library at 10:02

## Key words
timetable · departure · arrival · duration`,
          },
          {
            code: "BS-Y5-M08-L02",
            title: "Interpret line graphs",
            objective: "I can interpret line graphs.",
            content: `## What you'll learn
I can read values from a line graph and describe how they change.

## Remember
Always read the **labels** and the **scale** on each axis first.

## Learn
A line graph shows the temperature in a garden during one day. The points on the graph are:

| Time | 9 am | 12 pm | 3 pm | 6 pm |
| --- | --- | --- | --- | --- |
| Temperature (°C) | 18 | 25 | 22 | 19 |

From 9 am to 12 pm the line **rises** from 18 to 25. The rise is 25 − 18 = **7 degrees**.
From 12 pm to 3 pm the line **falls** from 25 to 22: a fall of **3 degrees**.

> Tip: A line going up means the value is increasing. The steeper the line, the faster the change.

## Try it together
When was it warmest? The highest point is at **12 pm (25°C)**.

## Your turn
1. What was the temperature at 6 pm?
2. How much did it fall from 12 pm to 6 pm?
3. Between which two times did the temperature rise the most?

## Check your answers
1. 19°C
2. 6 degrees
3. 9 am to 12 pm (a rise of 7 degrees)

## Key words
line graph · axis · scale · rise · fall`,
          },
          {
            code: "BS-Y5-M08-L03",
            title: "Solve multi-step data comparisons",
            objective: "I can solve multi-step data comparisons.",
            content: `## What you'll learn
I can use information from a graph or table to solve problems with more than one step.

## Remember
Check the units: degrees, centimetres, pounds or people.

## Learn
A sunflower's height is shown on a line graph:

| Day | Monday | Wednesday | Friday |
| --- | --- | --- | --- |
| Height (cm) | 18 | 25 | 31 |

How much did it grow altogether from Monday to Friday?
- Monday to Wednesday: 25 − 18 = 7 cm
- Wednesday to Friday: 31 − 25 = 6 cm
- Total growth: 7 + 6 = **13 cm**

Check: 31 − 18 = 13 cm. Both ways give the same answer.

> Tip: Write down what each step finds. Then check the answer a second way.

## Try it together
A shop sold 120 ice creams in week 1 and 150 in week 2. Total: 120 + 150 = **270**. Difference: 150 − 120 = **30 more** in week 2.

## Your turn
Use the sunflower table.
1. On which part of the week did it grow more?
2. If it grows 6 cm more by next Monday, how tall will it be?
3. How much taller is it on Friday than on Monday?

## Check your answers
1. Monday to Wednesday (7 cm)
2. 37 cm
3. 13 cm

## Key words
data · difference · total · multi-step`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Geometry",
    modules: [
      {
        code: "BS-Y5-M09",
        slug: "shapes",
        title: "Angles, polygons and 3-D shapes",
        halfTerm: "Summer 1",
        lessons: [
          {
            code: "BS-Y5-M09-L01",
            title: "Measure and draw angles",
            objective: "I can measure and draw angles.",
            content: `## What you'll learn
I can measure and draw angles with a protractor and name the type of angle.

## Remember
A right angle is **90°**: a quarter turn.

## Learn
### Types of angle
| Acute | Right | Obtuse | Reflex |
| --- | --- | --- | --- |
| less than 90° | exactly 90° | between 90° and 180° | more than 180° |

### Drawing 110°
1. Draw a straight line. Mark a point at one end.
2. Put the centre of the protractor on the point, with 0° along the line.
3. Count round the scale that starts at 0 until you reach **110**. Make a mark.
4. Join the point to the mark with a ruler.

110° is more than 90° but less than 180°, so it is **obtuse**.

> Tip: Before you measure, estimate. If the angle looks smaller than a right angle, the answer must be less than 90°.

## Try it together
An angle measures 45°. It is less than 90°, so it is **acute**.

## Your turn
Name each angle: 1. 135° · 2. 90° · 3. 200° · 4. 30°

## Check your answers
1. Obtuse
2. Right angle
3. Reflex
4. Acute

## Key words
protractor · degrees (°) · acute · obtuse · reflex`,
          },
          {
            code: "BS-Y5-M09-L02",
            title: "Use facts around a point and on a line",
            objective: "I can use facts around a point and on a line.",
            content: `## What you'll learn
I can find missing angles on a straight line and around a point.

## Remember
A straight line is a half turn: **180°**. A full turn is **360°**.

## Learn
### Angles on a straight line add up to 180°
Two angles on a line are **65°** and an unknown angle.
180 − 65 = **115°**

### Angles around a point add up to 360°
Three angles around a point are 90°, 120° and x.
90 + 120 = 210, so x = 360 − 210 = **150°**

> Tip: Write the fact you are using first: "angles on a line add up to 180°".

## Try it together
Two angles on a line are 38° and a. a = 180 − 38 = **142°**

## Your turn
1. Angles on a line: 72° and b. Find b.
2. Angles around a point: 100°, 100°, 85° and c. Find c.
3. Two equal angles sit on a straight line. How big is each one?

## Check your answers
1. 108°
2. 75°
3. 90°

## Key words
straight line · angles around a point · missing angle · degrees`,
          },
          {
            code: "BS-Y5-M09-L03",
            title: "Classify polygons and identify represented solids",
            objective: "I can classify polygons and identify represented solids.",
            content: `## What you'll learn
I can tell regular and irregular polygons apart and name 3-D shapes from drawings.

## Remember
A polygon is a flat shape with straight sides.

## Learn
### Regular polygons
A **regular** polygon has all sides equal **and** all angles equal.
A shape with 6 equal sides and 6 equal angles is a **regular hexagon**.
A rectangle is **not** regular: its angles are equal, but its sides are not.

### 3-D shapes
| Shape | Faces | Edges | Vertices |
| --- | --- | --- | --- |
| Cuboid | 6 | 12 | 8 |
| Square-based pyramid | 5 | 8 | 5 |
| Triangular prism | 5 | 9 | 6 |

A drawing with 6 rectangular faces, 12 edges and 8 corners shows a **cuboid**.

> Tip: Vertices are the corners. Edges are where two faces meet.

## Try it together
A shape has 5 equal sides and 5 equal angles. It is a **regular pentagon**.

## Your turn
1. Is a square a regular polygon?
2. How many vertices does a triangular prism have?
3. A solid has a square base and 4 triangle faces. What is it?

## Check your answers
1. Yes: equal sides and equal angles
2. 6
3. A square-based pyramid

## Key words
polygon · regular · irregular · face · edge · vertex`,
          },
        ],
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    title: "Position and direction",
    modules: [
      {
        code: "BS-Y5-M10",
        slug: "position",
        title: "Reflection and translation",
        halfTerm: "Summer 2",
        lessons: [
          {
            code: "BS-Y5-M10-L01",
            title: "Translate in a grid",
            objective: "I can translate in a grid.",
            content: `## What you'll learn
I can translate (slide) a shape on a grid and write its new coordinates.

## Remember
Coordinates are written (across, up). (3, 2) means 3 across, 2 up.

## Learn
A triangle has corners at **A(1, 1)**, **B(4, 1)** and **C(1, 3)**.
Translate it **2 right and 3 up**: add 2 to each x and 3 to each y.

| Corner | Before | After |
| --- | --- | --- |
| A | (1, 1) | (3, 4) |
| B | (4, 1) | (6, 4) |
| C | (1, 3) | (3, 6) |

The triangle slides without turning or changing size.

> Tip: Right adds to x, left subtracts from x. Up adds to y, down subtracts from y.

## Try it together
Translate (5, 2) by 3 left and 1 up: (5 − 3, 2 + 1) = **(2, 3)**

## Your turn
1. Translate (2, 5) by 4 right.
2. Translate (6, 6) by 2 left and 3 down.
3. A point moved from (1, 2) to (5, 7). Describe the translation.

## Check your answers
1. (6, 5)
2. (4, 3)
3. 4 right and 5 up

## Key words
translate · coordinates · x-axis · y-axis`,
          },
          {
            code: "BS-Y5-M10-L02",
            title: "Reflect in a line",
            objective: "I can reflect in a line.",
            content: `## What you'll learn
I can reflect a point or shape in a mirror line.

## Remember
In a reflection, the image is the same distance from the mirror line as the original.

## Learn
Reflect the point **(2, 4)** in the line **x = 5**.

- The point is at x = 2. The mirror line is at x = 5.
- The point is **3 squares to the left** of the line.
- Its reflection is **3 squares to the right**: x = 5 + 3 = 8.
- A vertical mirror line does not change the y-coordinate.

The reflected point is **(8, 4)**.

> Tip: Count squares to the mirror line, then count the same number on the other side.

## Try it together
Reflect (3, 1) in x = 5. It is 2 to the left, so the image is 2 to the right: **(7, 1)**.

## Your turn
1. Reflect (6, 2) in the line x = 4.
2. Reflect (1, 1) in the line y = 3.
3. A point and its reflection in x = 5 are (4, 6) and (?, 6). What is the missing number?

## Check your answers
1. (2, 2)
2. (1, 5)
3. 6

## Key words
reflect · mirror line · image · coordinates`,
          },
          {
            code: "BS-Y5-M10-L03",
            title: "Check that the shape's dimensions stay the same",
            objective: "I can check that the shape's dimensions stay the same.",
            content: `## What you'll learn
I can show that a shape keeps its size and angles after a reflection or translation.

## Remember
A translation slides a shape. A reflection flips it in a mirror line.

## Learn
A triangle has sides **3 cm, 4 cm and 5 cm** and one right angle.

| | Original | After translation | After reflection |
| --- | --- | --- | --- |
| Side lengths | 3, 4, 5 cm | 3, 4, 5 cm | 3, 4, 5 cm |
| Right angle | yes | yes | yes |
| Faces the same way | yes | yes | no, it is flipped |

The sides and angles do not change, so the shape stays the **same size and shape**. Shapes like this are called **congruent**.

> Tip: Measure the sides of the original and the image with a ruler. If they match, the transformation was done correctly.

## Try it together
A rectangle 5 cm by 2 cm is reflected. Its image is **5 cm by 2 cm**, with four right angles.

## Your turn
True or false?
1. A translated shape gets bigger.
2. A reflected shape has the same angles as the original.
3. After a reflection, the shape may face the other way.

## Check your answers
1. False
2. True
3. True

## Key words
congruent · translation · reflection · side length`,
          },
        ],
      },
    ],
  },
];
