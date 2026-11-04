/**
 * Learning library seed: courses → strands → topics → lessons, workbooks,
 * questions (from questions.ts), assessments and revision rules.
 * IDs are stable so the rest of the seed and tests can refer to them.
 */
import type {
  Assessment,
  AssessmentSettings,
  Course,
  Lesson,
  Question,
  RevisionRule,
  Strand,
  Topic,
  Workbook,
  YearGroup,
} from "@/types";
import { seedQuestions } from "./questions";

export const SEED_EPOCH = "2026-09-01T09:00:00.000Z";
const TEACHER = "staff-teacher";
const SHOLA = "staff-shola";

type CourseKey = "y3" | "y4" | "y5" | "11plus";

interface TopicSpec {
  slug: string;
  title: string;
  lessons: string[];
}
interface StrandSpec {
  title: string;
  topics: TopicSpec[];
}

/** UK National Curriculum strands (KS2) + 11+ course. */
const MAP: Record<CourseKey, { title: string; year: YearGroup | "11plus"; colour: Course["colour"]; description: string; strands: StrandSpec[] }> = {
  y3: {
    title: "Year 3 Maths",
    year: 3,
    colour: "sky",
    description: "Build strong foundations: place value to 1,000, column methods, times tables, simple fractions and measuring.",
    strands: [
      { title: "Number and place value", topics: [{ slug: "place-value", title: "Place value to 1,000", lessons: ["Hundreds, tens and ones", "Counting in 50s and 100s", "Comparing and ordering numbers"] }] },
      { title: "Addition and subtraction", topics: [{ slug: "add-subtract", title: "Column addition and subtraction", lessons: ["Adding 3-digit numbers", "Subtracting with exchange", "Checking with the inverse"] }] },
      { title: "Multiplication and division", topics: [{ slug: "multiply-divide", title: "3, 4 and 8 times tables", lessons: ["The 3 times table", "The 4 and 8 times tables", "Dividing with tables facts"] }] },
      { title: "Fractions", topics: [{ slug: "fractions", title: "Unit and non-unit fractions", lessons: ["What is a fraction?", "Fractions of amounts", "Comparing fractions"] }] },
      { title: "Measurement", topics: [{ slug: "measurement", title: "Length, perimeter and money", lessons: ["Measuring in cm and m", "Finding the perimeter", "Adding money"] }] },
      { title: "Geometry: properties of shapes", topics: [{ slug: "shapes", title: "2D and 3D shapes", lessons: ["Naming 2D shapes", "Right angles", "3D shapes around us"] }] },
      { title: "Statistics", topics: [{ slug: "statistics", title: "Tables and charts", lessons: ["Tally charts", "Bar charts", "Reading pictograms"] }] },
    ],
  },
  y4: {
    title: "Year 4 Maths",
    year: 4,
    colour: "mint",
    description: "Numbers to 10,000, all times tables to 12 × 12, decimals, area and coordinates.",
    strands: [
      { title: "Number and place value", topics: [{ slug: "place-value", title: "Place value to 10,000", lessons: ["Thousands", "Rounding to 10, 100 and 1,000", "Roman numerals"] }] },
      { title: "Multiplication and division", topics: [{ slug: "multiply-divide", title: "Times tables to 12 × 12", lessons: ["The 7 times table", "Multiplying 3-digit by 1-digit", "Short division"] }] },
      { title: "Fractions (including decimals)", topics: [{ slug: "fractions-decimals", title: "Fractions and decimals", lessons: ["Equivalent fractions", "Tenths and hundredths", "Decimals on a number line"] }] },
      { title: "Measurement", topics: [{ slug: "measurement", title: "Time, area and conversions", lessons: ["Converting units of time", "Area by counting squares", "Converting lengths"] }] },
      { title: "Geometry: properties of shapes", topics: [{ slug: "shapes", title: "Angles and polygons", lessons: ["Acute and obtuse angles", "Classifying triangles", "Lines of symmetry"] }] },
      { title: "Geometry: position and direction", topics: [{ slug: "position", title: "Coordinates", lessons: ["Plotting coordinates", "Translations", "Drawing polygons on a grid"] }] },
    ],
  },
  y5: {
    title: "Year 5 Maths",
    year: 5,
    colour: "coral",
    description: "Numbers to a million, long multiplication, fractions, decimals and percentages, angles and converting units.",
    strands: [
      { title: "Number and place value", topics: [{ slug: "place-value", title: "Numbers to 1,000,000", lessons: ["Reading large numbers", "Negative numbers", "Rounding large numbers"] }] },
      { title: "Multiplication and division", topics: [{ slug: "multiply-divide", title: "Long multiplication and primes", lessons: ["Factors and multiples", "Prime numbers", "Long multiplication"] }] },
      {
        title: "Fractions (including decimals and percentages)",
        topics: [
          { slug: "fractions", title: "Fractions", lessons: ["Comparing fractions", "Adding fractions", "Fractions of amounts", "Improper fractions and mixed numbers"] },
          { slug: "percentages", title: "Percentages", lessons: ["What is a percentage?", "Percentages of amounts", "Fractions, decimals, percentages"] },
        ],
      },
      { title: "Measurement", topics: [{ slug: "measurement", title: "Converting units", lessons: ["Metric units", "Volume", "Imperial units"] }] },
      { title: "Geometry: properties of shapes", topics: [{ slug: "shapes", title: "Angles", lessons: ["Measuring angles", "Angles on a straight line", "Angles around a point"] }] },
      { title: "Statistics", topics: [{ slug: "statistics", title: "Line graphs and tables", lessons: ["Reading line graphs", "Timetables", "Two-way tables"] }] },
    ],
  },
  "11plus": {
    title: "11+ Maths Made Easy",
    year: "11plus",
    colour: "primary",
    description: "Mixed reasoning, word problems and exam technique for 11+ maths papers, with three timed mock exams.",
    strands: [
      { title: "Number", topics: [{ slug: "number", title: "Number and percentages", lessons: ["Mental maths shortcuts", "Percentages in one step", "LCM and HCF"] }] },
      { title: "Fractions", topics: [{ slug: "fractions", title: "Fractions under exam conditions", lessons: ["Simplifying fast", "Adding unlike fractions", "Fraction word problems", "Revision: fractions made simple"] }] },
      { title: "Algebra", topics: [{ slug: "algebra", title: "Algebra and sequences", lessons: ["Solving one-step equations", "Two-step equations", "Spotting sequences"] }] },
      { title: "Ratio and proportion", topics: [{ slug: "ratio", title: "Ratio and proportion", lessons: ["Sharing in a ratio", "Scaling recipes", "Best buys"] }] },
      { title: "Geometry", topics: [{ slug: "geometry", title: "Area, angles and shapes", lessons: ["Area of triangles", "Angles in polygons", "Compound shapes"] }] },
      { title: "Statistics", topics: [{ slug: "data", title: "Averages and data", lessons: ["Mean, median and mode", "Reading pie charts", "Data word problems"] }] },
      { title: "Exam technique", topics: [{ slug: "word-problems", title: "Word problems and timing", lessons: ["Reading the question twice", "Time problems", "Checking your answers"] }] },
    ],
  },
};

const quiz = (o: Partial<AssessmentSettings> = {}): AssessmentSettings => ({
  attemptLimit: 3,
  passMarkPct: 60,
  reveal: "after_submit",
  randomise: false,
  partialCredit: true,
  ...o,
});

function transcriptFor(title: string, topic: string) {
  return `Hello! I'm your teacher. In this lesson, "${title}", we're looking at ${topic.toLowerCase()}. First, we'll look at an example together. Then you'll try one on your own. Take your time, pause the video whenever you need to, and remember: mistakes help us learn. When you're ready, press "Mark as done" and try the quiz.`;
}

export function buildContent() {
  const courses: Course[] = [];
  const strands: Strand[] = [];
  const topics: Topic[] = [];
  const lessons: Lesson[] = [];

  (Object.keys(MAP) as CourseKey[]).forEach((key) => {
    const spec = MAP[key];
    const courseId = `c-${key}`;
    const course: Course = {
      id: courseId,
      slug: key === "11plus" ? "11-plus-maths-made-easy" : `year-${key.slice(1)}-maths`,
      title: spec.title,
      yearGroup: spec.year,
      subject: "Maths",
      description: spec.description,
      colour: spec.colour,
      strandIds: [],
      status: "published",
    };
    spec.strands.forEach((s, si) => {
      const strandId = `s-${key}-${si + 1}`;
      const strand: Strand = { id: strandId, courseId, title: s.title, order: si, topicIds: [] };
      s.topics.forEach((t, ti) => {
        const topicId = `t-${key}-${t.slug}`;
        const topic: Topic = { id: topicId, strandId, courseId, title: t.title, slug: t.slug, order: ti, lessonIds: [] };
        t.lessons.forEach((lt, li) => {
          const lessonId = `l-${key}-${t.slug}-${li + 1}`;
          lessons.push({
            id: lessonId,
            topicId,
            courseId,
            title: lt,
            summary: `A short, friendly video on ${lt.toLowerCase()}, with a worked example and one to try.`,
            durationMin: 4 + ((si + li) % 5),
            order: li,
            videoUrl: "/demo/lesson.mp4",
            captionsUrl: "/demo/lesson.vtt",
            transcript: transcriptFor(lt, t.title),
            isRevision: lt.toLowerCase().startsWith("revision") || undefined,
            status: "published",
            version: 1,
            authorId: li % 2 === 0 ? TEACHER : SHOLA,
          });
          topic.lessonIds.push(lessonId);
        });
        topics.push(topic);
        strand.topicIds.push(topicId);
      });
      strands.push(strand);
      course.strandIds.push(strandId);
    });
    courses.push(course);
  });

  /* ---- Questions ---- */
  const questions: Question[] = seedQuestions.map((q, i) => ({
    id: q.id,
    yearGroup: q.yearGroup,
    topicId: q.topicId,
    type: q.type,
    difficulty: q.difficulty,
    marks: q.marks,
    status: "published",
    authorId: i % 3 === 0 ? SHOLA : TEACHER,
    currentVersion: 1,
    publishedVersion: 1,
    createdAt: SEED_EPOCH,
    versions: [
      {
        version: 1,
        prompt: q.prompt,
        options: q.options ?? [],
        correct: q.correct ?? [],
        numericAnswer: q.numericAnswer,
        tolerance: q.tolerance,
        unit: q.unit,
        explanation: q.explanation,
        editedBy: i % 3 === 0 ? SHOLA : TEACHER,
        editedAt: SEED_EPOCH,
      },
    ],
  }));

  const byTopic = (topicId: string) => questions.filter((q) => q.topicId === topicId);
  const byCourse = (key: CourseKey) => questions.filter((q) => q.topicId.startsWith(`t-${key}-`));
  const refs = (qs: Question[]) => qs.map((q) => ({ questionId: q.id, version: 1 }));

  const assessments: Assessment[] = [];
  const mk = (a: Omit<Assessment, "status" | "authorId" | "currentVersion" | "publishedVersion" | "versions">, qs: Question[], settings: AssessmentSettings) => {
    assessments.push({
      ...a,
      status: "published",
      authorId: SHOLA,
      currentVersion: 1,
      publishedVersion: 1,
      versions: [{ version: 1, questionRefs: refs(qs), settings, editedBy: SHOLA, editedAt: SEED_EPOCH }],
    });
  };

  // Diagnostics per year group
  (["y3", "y4", "y5"] as const).forEach((k) => {
    mk(
      { id: `a-diag-${k}`, kind: "diagnostic", title: `${MAP[k].title}: Starting Point Check`, description: "A short check across every strand so we know where to begin.", yearGroup: MAP[k].year, courseId: `c-${k}`, topicIds: topics.filter((t) => t.courseId === `c-${k}`).map((t) => t.id) },
      byCourse(k),
      quiz({ attemptLimit: 2, reveal: "after_final_attempt" }),
    );
  });

  // Two topic quizzes per topic (+ a revision quiz)
  topics.forEach((t) => {
    const qs = byTopic(t.id);
    if (qs.length === 0) return;
    const year = courses.find((c) => c.id === t.courseId)!.yearGroup;
    mk({ id: `a-quiz-${t.id.slice(2)}-1`, kind: "quiz", title: `${t.title}: Quick Quiz`, description: `Practise ${t.title.toLowerCase()}.`, yearGroup: year, courseId: t.courseId, topicIds: [t.id] }, qs, quiz());
    mk({ id: `a-quiz-${t.id.slice(2)}-2`, kind: "quiz", title: `${t.title}: Challenge`, description: `A trickier set on ${t.title.toLowerCase()}.`, yearGroup: year, courseId: t.courseId, topicIds: [t.id] }, [...qs].reverse(), quiz({ randomise: true, timeLimitMin: 10 }));
    mk({ id: `a-rev-${t.id.slice(2)}`, kind: "quiz", title: `Revision: ${t.title}`, description: `A gentle revision quiz for ${t.title.toLowerCase()}.`, yearGroup: year, courseId: t.courseId, topicIds: [t.id], isRevision: true }, qs, quiz({ attemptLimit: 5 }));
  });

  // Timed 11+ mocks
  const elevenPlus = byCourse("11plus");
  const elevenTopics = topics.filter((t) => t.courseId === "c-11plus").map((t) => t.id);
  mk({ id: "a-mock-45", kind: "mock", title: "11+ Mock Exam A (45 minutes)", description: "A full-length timed paper in exam conditions.", yearGroup: "11plus", courseId: "c-11plus", topicIds: elevenTopics }, elevenPlus, quiz({ timeLimitMin: 45, attemptLimit: 2, reveal: "after_final_attempt", partialCredit: false }));
  mk({ id: "a-mock-20", kind: "mock", title: "11+ Mock Exam B (20 minutes)", description: "A shorter timed paper to build speed.", yearGroup: "11plus", courseId: "c-11plus", topicIds: elevenTopics }, [...elevenPlus].reverse(), quiz({ timeLimitMin: 20, attemptLimit: 2, reveal: "after_submit", randomise: true }));
  mk({ id: "a-mock-demo", kind: "mock", title: "Demo Mock (3 minutes)", description: "A 3-minute mock so you can see the timer, autosave and auto-submit quickly.", yearGroup: "11plus", courseId: "c-11plus", topicIds: elevenTopics }, elevenPlus.slice(0, 6), quiz({ timeLimitMin: 3, attemptLimit: 99, reveal: "after_submit" }));

  /* ---- Workbooks ---- */
  const workbooks: Workbook[] = [
    { id: "wb-y3-place-value", title: "Year 3 Place Value Workbook", yearGroup: 3, topicIds: ["t-y3-place-value"], fileUrl: "/demo/workbooks/year-3-place-value.pdf", pages: 3, sizeKb: 4 },
    { id: "wb-y4-times-tables", title: "Year 4 Times Tables Workbook", yearGroup: 4, topicIds: ["t-y4-multiply-divide"], fileUrl: "/demo/workbooks/year-4-times-tables.pdf", pages: 3, sizeKb: 4 },
    { id: "wb-y5-fractions", title: "Year 5 Fractions Workbook", yearGroup: 5, topicIds: ["t-y5-fractions"], fileUrl: "/demo/workbooks/year-5-fractions.pdf", pages: 3, sizeKb: 4 },
    { id: "wb-11plus-reasoning", title: "11+ Mixed Reasoning Workbook", yearGroup: "11plus", topicIds: elevenTopics, fileUrl: "/demo/workbooks/11-plus-mixed-reasoning.pdf", pages: 3, sizeKb: 4 },
  ];
  // Link workbooks to first lesson of their main topic
  workbooks.forEach((w) => {
    const l = lessons.find((x) => x.topicId === w.topicIds[0]);
    if (l) l.workbookId = w.id;
  });

  /* ---- Revision rules: one per topic ---- */
  const revisionRules: RevisionRule[] = topics
    .filter((t) => assessments.some((a) => a.id === `a-rev-${t.id.slice(2)}`))
    .map((t) => {
      const revLesson = lessons.filter((l) => l.topicId === t.id);
      const lesson = revLesson.find((l) => l.isRevision) ?? revLesson[0];
      return {
        id: `rr-${t.id.slice(2)}`,
        topicId: t.id,
        active: true,
        currentVersion: 1,
        versions: [{ version: 1, thresholdPct: 60, lessonIds: lesson ? [lesson.id] : [], assessmentIds: [`a-rev-${t.id.slice(2)}`], editedBy: "staff-super", editedAt: SEED_EPOCH }],
      };
    });

  return { courses, strands, topics, lessons, questions, assessments, workbooks, revisionRules };
}
