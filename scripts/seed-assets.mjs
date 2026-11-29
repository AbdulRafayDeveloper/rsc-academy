#!/usr/bin/env node
/**
 * Generates demo assets (no extra dependencies):
 *  - 4 sample PDF workbooks  → public/demo/workbooks/*.pdf
 *  - WebVTT captions         → public/demo/lesson.vtt
 *  - placeholder lesson video → public/demo/lesson.mp4 (only if ffmpeg is on PATH)
 * Run: npm run seed:assets
 */
import { mkdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const demoDir = join(root, "public", "demo");
const wbDir = join(demoDir, "workbooks");
mkdirSync(wbDir, { recursive: true });

/* ------------------------------------------------------------------ */
/* Minimal PDF writer: A4 pages, Helvetica / Helvetica-Bold, colours   */
/* ------------------------------------------------------------------ */
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)").replace(/[^\x20-\x7E]/g, "-");

function pageStream(ops) {
  // ops: { text, x, y, size, bold, color:[r,g,b] } | { rect:[x,y,w,h], color } | { line:[x1,y1,x2,y2], color, width }
  const out = [];
  for (const o of ops) {
    if (o.rect) {
      out.push(`${o.color.join(" ")} rg ${o.rect.join(" ")} re f`);
    } else if (o.line) {
      out.push(`${o.color.join(" ")} RG ${o.width ?? 1} w ${o.line[0]} ${o.line[1]} m ${o.line[2]} ${o.line[3]} l S`);
    } else if (o.circle) {
      const [cx, cy, r] = o.circle;
      const k = 0.5523 * r;
      out.push(
        `${o.color.join(" ")} rg ${cx + r} ${cy} m ` +
          `${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ` +
          `${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ` +
          `${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ` +
          `${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c f`,
      );
    } else {
      const font = o.bold ? "F2" : "F1";
      out.push(`BT ${(o.color ?? [0.086, 0.086, 0.247]).join(" ")} rg /${font} ${o.size ?? 12} Tf ${o.x} ${o.y} Td (${esc(o.text)}) Tj ET`);
    }
  }
  return out.join("\n");
}

function buildPdf(pages) {
  const objs = [];
  const add = (body) => {
    objs.push(body);
    return objs.length;
  };
  const catalogId = add(null);
  const pagesId = add(null);
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const pageIds = [];
  for (const ops of pages) {
    const stream = pageStream(ops);
    const contentId = add(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    pageIds.push(
      add(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${contentId} 0 R >>`,
      ),
    );
  }
  objs[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [];
  objs.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (pdf += `${o.toString().padStart(10, "0")} 00000 n \n`));
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

const INDIGO = [0.239, 0.231, 0.745];
const INK = [0.086, 0.086, 0.247];
const CORAL = [1, 0.478, 0.349];
const SUN = [1, 0.784, 0.239];
const CREAM = [1, 0.973, 0.937];
const SLATE = [0.357, 0.373, 0.478];
const LINE = [0.894, 0.89, 0.941];

function header(title, label) {
  return [
    { rect: [0, 792, 595, 50], color: INDIGO },
    { circle: [555, 817, 10], color: SUN },
    { text: "BrightSteps by Raising Successful Children", x: 40, y: 811, size: 14, bold: true, color: [1, 1, 1] },
    { text: `${title}  |  ${label}`, x: 230, y: 811, size: 10, color: [1, 1, 1] },
    { text: "Demo workbook - sample content for the prototype. Please do not distribute.", x: 40, y: 30, size: 8, color: SLATE },
  ];
}

function workbookPdf({ title, year, intro, questions }) {
  const cover = [
    { rect: [0, 0, 595, 842], color: CREAM },
    { circle: [470, 640, 110], color: SUN },
    { circle: [80, 120, 70], color: CORAL },
    { line: [60, 520, 300, 560], color: INDIGO, width: 6 },
    { line: [60, 500, 360, 500], color: CORAL, width: 6 },
    { text: "BrightSteps", x: 60, y: 720, size: 18, bold: true, color: INDIGO },
    { text: "by Raising Successful Children", x: 60, y: 700, size: 11, color: SLATE },
    { text: title, x: 60, y: 440, size: 28, bold: true, color: INK },
    { text: year, x: 60, y: 410, size: 14, color: SLATE },
    { text: intro, x: 60, y: 370, size: 11, color: INK },
    { text: "Name (nickname is fine): ____________________", x: 60, y: 300, size: 12, color: INK },
    { text: "Demo workbook - generated for the clickable prototype", x: 60, y: 60, size: 9, color: SLATE },
  ];
  const qPage = [...header(title, "Practice")];
  qPage.push({ text: "Practice questions", x: 40, y: 750, size: 20, bold: true, color: INK });
  qPage.push({ text: "Show your working in the space below each question.", x: 40, y: 728, size: 11, color: SLATE });
  questions.forEach((q, i) => {
    const y = 690 - i * 105;
    qPage.push({ text: `${i + 1}.`, x: 40, y, size: 14, bold: true, color: CORAL });
    qPage.push({ text: q.q, x: 64, y, size: 13, color: INK });
    qPage.push({ line: [64, y - 70, 555, y - 70], color: LINE, width: 1 });
  });
  const aPage = [...header(title, "Answers")];
  aPage.push({ text: "Answers", x: 40, y: 750, size: 20, bold: true, color: INK });
  aPage.push({ text: "For grown-ups: check together and talk about any mistakes.", x: 40, y: 728, size: 11, color: SLATE });
  questions.forEach((q, i) => {
    const y = 690 - i * 48;
    aPage.push({ text: `${i + 1}.  ${q.a}`, x: 40, y, size: 13, bold: true, color: INDIGO });
    aPage.push({ text: q.why, x: 64, y: y - 18, size: 10, color: SLATE });
  });
  return buildPdf([cover, qPage, aPage]);
}

const workbooks = [
  {
    file: "year-3-place-value.pdf",
    title: "Year 3 Place Value",
    year: "Year 3 Maths - Number and place value",
    intro: "Hundreds, tens and ones: build confidence with numbers up to 1,000.",
    questions: [
      { q: "What is the value of the 6 in 362?", a: "60", why: "The 6 is in the tens column." },
      { q: "Write the number that is 10 more than 495.", a: "505", why: "9 tens + 1 ten = 10 tens, so exchange for a hundred." },
      { q: "Order from smallest: 403, 340, 430, 304.", a: "304, 340, 403, 430", why: "Compare hundreds first, then tens." },
      { q: "What is 100 less than 718?", a: "618", why: "Only the hundreds digit changes." },
      { q: "Partition 586 into hundreds, tens and ones.", a: "500 + 80 + 6", why: "Each digit has its own value." },
      { q: "Count on in 50s from 250: 250, 300, __, __", a: "350, 400", why: "Add 50 each time." },
    ],
  },
  {
    file: "year-4-times-tables.pdf",
    title: "Year 4 Times Tables",
    year: "Year 4 Maths - Multiplication and division",
    intro: "All the times tables up to 12 x 12, with quick practice.",
    questions: [
      { q: "7 x 8 = ?", a: "56", why: "5, 6, 7, 8: 56 = 7 x 8." },
      { q: "9 x 6 = ?", a: "54", why: "10 x 6 = 60, take away 6." },
      { q: "12 x 11 = ?", a: "132", why: "12 x 10 = 120, plus 12." },
      { q: "63 / 7 = ?", a: "9", why: "7 x 9 = 63." },
      { q: "How many 8s are in 96?", a: "12", why: "8 x 12 = 96." },
      { q: "243 x 3 = ?", a: "729", why: "600 + 120 + 9." },
    ],
  },
  {
    file: "year-5-fractions.pdf",
    title: "Year 5 Fractions",
    year: "Year 5 Maths - Fractions, decimals and percentages",
    intro: "Compare, add and find fractions of amounts.",
    questions: [
      { q: "Which is larger: 3/5 or 4/7?", a: "3/5", why: "3/5 = 21/35 and 4/7 = 20/35." },
      { q: "2/9 + 5/9 = ?", a: "7/9", why: "Same denominator: add the numerators." },
      { q: "What is 3/8 of 64?", a: "24", why: "64 / 8 = 8, then 8 x 3." },
      { q: "Write 7/4 as a mixed number.", a: "1 3/4", why: "4 quarters make 1 whole, 3 quarters left." },
      { q: "Write 0.6 as a fraction in its simplest form.", a: "3/5", why: "6/10 simplifies to 3/5." },
      { q: "What is 25% of 140?", a: "35", why: "25% is one quarter." },
    ],
  },
  {
    file: "11-plus-mixed-reasoning.pdf",
    title: "11+ Mixed Reasoning",
    year: "11+ Maths - mixed exam-style practice",
    intro: "Exam-style questions across number, algebra, ratio and geometry.",
    questions: [
      { q: "What is 15% of 260?", a: "39", why: "10% = 26 and 5% = 13." },
      { q: "If 3n + 4 = 19, what is n?", a: "5", why: "3n = 15, so n = 5." },
      { q: "Share 40 pounds in the ratio 3 : 5. Larger share?", a: "25 pounds", why: "8 parts = 40, 1 part = 5." },
      { q: "Next term: 2, 5, 10, 17, 26, ...", a: "37", why: "Differences 3, 5, 7, 9, 11." },
      { q: "Area of a triangle, base 10 cm, height 7 cm?", a: "35 cm2", why: "Half of base x height." },
      { q: "Train 09:47 to 11:15. How many minutes?", a: "88", why: "13 + 75 minutes." },
    ],
  },
];

for (const wb of workbooks) {
  const buf = workbookPdf(wb);
  writeFileSync(join(wbDir, wb.file), buf);
  console.log(`✓ PDF  public/demo/workbooks/${wb.file} (${(buf.length / 1024).toFixed(1)} KB)`);
}

/* ------------------------------------------------------------------ */
/* WebVTT captions (~60 s generic lesson)                              */
/* ------------------------------------------------------------------ */
const cues = [
  ["00:00:00.000", "00:00:05.000", "Hello! Welcome to your maths lesson."],
  ["00:00:05.000", "00:00:11.000", "Today we're going to look at one idea, step by step."],
  ["00:00:11.000", "00:00:18.000", "First, let's look at an example together."],
  ["00:00:18.000", "00:00:25.000", "Read the question carefully. What is it asking us to find?"],
  ["00:00:25.000", "00:00:32.000", "Now we write down what we know, and pick a method."],
  ["00:00:32.000", "00:00:39.000", "Let's work it out. Take your time, there's no rush."],
  ["00:00:39.000", "00:00:46.000", "Great! Now check: does the answer make sense?"],
  ["00:00:46.000", "00:00:53.000", "Your turn. Pause the video and try the next one on your own."],
  ["00:00:53.000", "00:01:00.000", "When you're ready, press \"Mark as done\" and try the quiz. Well done!"],
];
const vtt = "WEBVTT\n\n" + cues.map(([a, b, t], i) => `${i + 1}\n${a} --> ${b}\n${t}\n`).join("\n");
writeFileSync(join(demoDir, "lesson.vtt"), vtt);
console.log("✓ VTT  public/demo/lesson.vtt");

/* ------------------------------------------------------------------ */
/* Placeholder video via ffmpeg (optional)                             */
/* ------------------------------------------------------------------ */
const mp4 = join(demoDir, "lesson.mp4");
const probe = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
if (probe.status === 0) {
  const args = [
    "-y",
    "-f", "lavfi", "-i", "color=c=0x3D3BBE:s=1280x720:d=24:r=24",
    "-f", "lavfi", "-i", "sine=frequency=220:duration=24:sample_rate=44100",
    "-filter:a", "volume=0.05",
    "-vf", "drawbox=x=880:y=120:w=240:h=240:color=0xFFC83D@1:t=fill,drawbox=x=0:y=620:w=1280:h=24:color=0xFF7A59@1:t=fill",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "32",
    "-c:a", "aac", "-b:a", "48k", "-shortest", "-movflags", "+faststart",
    mp4,
  ];
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status === 0 && existsSync(mp4)) console.log(`✓ MP4  public/demo/lesson.mp4 (${(statSync(mp4).size / 1024).toFixed(0)} KB)`);
  else console.log("! ffmpeg failed to create lesson.mp4; the learner player will use its simulated fallback.\n" + (r.stderr ?? "").split("\n").slice(-4).join("\n"));
} else {
  console.log("! ffmpeg not found on PATH: skipped lesson.mp4. The learner video player uses a simulated fallback.");
}
