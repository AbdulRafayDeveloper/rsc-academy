"use client";
/**
 * Bulk import (M10.5): download template → upload CSV → row-level validation report →
 * nothing saved until every row is valid → import as drafts.
 */
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RotateCcw, UploadCloud } from "lucide-react";
import { Button, DemoTag, PageHeader } from "@/components/ui";
import { useDemoStore } from "@/lib/demo-db/store";
import { createQuestionsBulk, questionInputSchema, type QuestionInput } from "@/lib/services/content-workflow";
import { cn } from "@/lib/utils";
import type { DemoDB } from "@/types";

const HEADERS = ["year", "topic_id", "type", "difficulty", "marks", "prompt", "option_a", "option_b", "option_c", "option_d", "correct", "tolerance", "unit", "explanation"] as const;
type Row = Partial<Record<(typeof HEADERS)[number], string>>;

const VALID_ROWS: string[][] = [
  ["5", "t-y5-fractions", "single", "1", "1", "Which fraction is equal to one half?", "2/4", "2/3", "3/5", "1/3", "A", "", "", "2/4 simplifies to 1/2 when you divide top and bottom by 2."],
  ["4", "t-y4-multiply-divide", "numeric", "1", "1", "What is 9 × 6?", "", "", "", "", "54", "0", "", "9 lots of 6 make 54."],
  ["11plus", "t-11plus-geometry", "multiple", "2", "2", "Select ALL the shapes with exactly 4 sides.", "Rhombus", "Trapezium", "Pentagon", "Triangle", "A,B", "", "", "A rhombus and a trapezium are both quadrilaterals."],
];
const BAD_ROWS: string[][] = [
  ...VALID_ROWS.slice(0, 1),
  ["7", "t-y5-fractions", "single", "1", "1", "Year 7 is not in the MVP", "1", "2", "", "", "A", "", "", "Explanation here."],
  ["5", "t-y5-unknown", "numeric", "2", "1", "What is 12 × 12?", "", "", "", "", "", "0", "", "12 × 12 = 144."],
  ["4", "t-y4-shapes", "single", "2", "1", "Hi", "Square", "Square", "", "", "C", "", "", ""],
];

function toCsv(rows: string[][]) {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [HEADERS.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface Checked {
  rowNumber: number; // spreadsheet row (header = 1)
  raw: Row;
  input?: QuestionInput;
  errors: string[];
}

function letterToIndex(s: string) {
  const t = s.trim().toUpperCase();
  if (/^[A-F]$/.test(t)) return t.charCodeAt(0) - 65;
  if (/^\d+$/.test(t)) return Number(t) - 1;
  return -1;
}

function checkRows(rows: Row[], db: Pick<DemoDB, "topics" | "courses">): Checked[] {
  return rows.map((raw, i) => {
    const errors: string[] = [];
    const year = (raw.year ?? "").trim().toLowerCase().replace("+", "plus").replace("11plus", "11plus");
    const yearOk = ["3", "4", "5", "11plus"].includes(year);
    if (!yearOk) errors.push(`year: “${raw.year ?? ""}” must be 3, 4, 5 or 11plus`);
    const topic = db.topics.find((t) => t.id === (raw.topic_id ?? "").trim());
    if (!topic) errors.push(`topic_id: “${raw.topic_id ?? ""}” does not exist`);
    else if (yearOk && topic.courseId !== (year === "11plus" ? "c-11plus" : `c-y${year}`)) errors.push(`topic_id: belongs to a different year group`);
    const type = (raw.type ?? "").trim().toLowerCase();
    const options = [raw.option_a, raw.option_b, raw.option_c, raw.option_d].map((o) => (o ?? "").trim()).filter(Boolean);
    const correctRaw = (raw.correct ?? "").trim();
    const input: QuestionInput = {
      yearGroup: (yearOk ? year : "5") as QuestionInput["yearGroup"],
      topicId: (raw.topic_id ?? "").trim(),
      type: (type || "x") as QuestionInput["type"],
      difficulty: Number(raw.difficulty),
      marks: Number(raw.marks),
      prompt: raw.prompt ?? "",
      options: type === "numeric" ? [] : options,
      correct: type === "numeric" ? [] : correctRaw.split(/[,;\s]+/).filter(Boolean).map(letterToIndex),
      numericAnswer: type === "numeric" ? correctRaw.replace(/,/g, "") : undefined,
      tolerance: raw.tolerance?.trim() || "0",
      unit: raw.unit?.trim() || undefined,
      explanation: raw.explanation ?? "",
    };
    if (![1, 2, 3].includes(Number(raw.difficulty))) errors.push("difficulty: must be 1, 2 or 3");
    const r = questionInputSchema.safeParse(input);
    if (!r.success) {
      for (const iss of r.error.issues) {
        const field = String(iss.path[0] ?? "");
        const col = { yearGroup: "year", topicId: "topic_id", numericAnswer: "correct", correct: "correct", options: "option_a–d" }[field] ?? field;
        const msg = `${col}: ${iss.message}`;
        if (!errors.some((e) => e.startsWith(col + ":")) && !(field === "difficulty")) errors.push(msg);
      }
    }
    return { rowNumber: i + 2, raw, input: errors.length ? undefined : input, errors };
  });
}

type Step = "upload" | "report" | "done";

export default function ImportPage() {
  const db = useDemoStore((s) => s.db);
  const [step, setStep] = React.useState<Step>("upload");
  const [fileName, setFileName] = React.useState<string>();
  const [checked, setChecked] = React.useState<Checked[]>([]);
  const [fileError, setFileError] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  const [imported, setImported] = React.useState<string[]>([]);
  const [over, setOver] = React.useState(false);

  const invalid = checked.filter((c) => c.errors.length);
  const valid = checked.length > 0 && invalid.length === 0;

  const handleFile = async (file?: File) => {
    if (!file) return;
    setFileError(undefined);
    const name = file.name.toLowerCase();
    if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
      setFileError("XLSX upload is supported after the pilot. In Excel or Google Sheets choose File → Save as / Download → CSV, then upload the .csv here.");
      return;
    }
    if (!name.endsWith(".csv")) {
      setFileError(`“${file.name}” is not a CSV file. Download the template and save your sheet as .csv.`);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFileError("That file is larger than 2 MB. Split it into smaller files of up to about 2,000 rows.");
      return;
    }
    setBusy(true);
    try {
      const Papa = (await import("papaparse")).default;
      const text = await file.text();
      const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: "greedy", transformHeader: (h) => h.trim().toLowerCase() });
      const missing = HEADERS.filter((h) => !parsed.meta.fields?.includes(h) && !["tolerance", "unit", "option_c", "option_d"].includes(h));
      if (missing.length) {
        setFileError(`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Use the template so the headings match.`);
        return;
      }
      if (parsed.data.length === 0) {
        setFileError("The file has headings but no question rows.");
        return;
      }
      setFileName(file.name);
      setChecked(checkRows(parsed.data, db));
      setStep("report");
    } catch {
      setFileError("We could not read that file. Check it is a plain CSV.");
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const ids = await createQuestionsBulk(checked.map((c) => c.input!));
      setImported(ids);
      setStep("done");
      toast.success(`${ids.length} questions imported as drafts`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setStep("upload");
    setChecked([]);
    setFileName(undefined);
    setImported([]);
  };

  const steps: { key: Step | "template"; label: string }[] = [
    { key: "template", label: "Download template" },
    { key: "upload", label: "Upload CSV" },
    { key: "report", label: "Check rows" },
    { key: "done", label: "Import" },
  ];
  const stepIndex = step === "upload" ? 1 : step === "report" ? 2 : 3;

  return (
    <>
      <PageHeader
        title="Bulk Import"
        description="Add many questions at once from a spreadsheet. Every row is checked first; nothing is saved until all rows are valid."
      />
      <ol className="mb-10 flex flex-wrap gap-x-8 gap-y-2 border-b border-line pb-4 text-sm" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s.key} className={cn("flex items-center gap-2", i <= stepIndex ? "text-ink" : "text-slate")} aria-current={i === stepIndex ? "step" : undefined}>
            <span className={cn("grid size-7 place-items-center rounded-full text-xs font-bold tabular", i < stepIndex ? "bg-mint text-white" : i === stepIndex ? "bg-primary text-white" : "bg-lavender")}>
              {i < stepIndex ? "✓" : i + 1}
            </span>
            <span className="font-semibold">{s.label}</span>
          </li>
        ))}
      </ol>

      {step === "upload" && (
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <section>
            <h2 className="font-display text-xl font-bold text-ink">1. Get the template</h2>
            <p className="mt-1 text-sm text-slate">
              One question per row. <code>correct</code> is a letter for choice questions (A, or A,C for multiple choice) or the number for number answers.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => download("rsc-question-template.csv", toCsv(VALID_ROWS))}>
                <Download className="size-4" aria-hidden /> CSV template (3 example rows)
              </Button>
              <Button variant="ghost" onClick={() => download("rsc-questions-with-mistakes.csv", toCsv(BAD_ROWS))}>
                <Download className="size-4" aria-hidden /> Example with mistakes
              </Button>
            </div>
            <details className="mt-6 text-sm">
              <summary className="cursor-pointer font-semibold text-primary">Column guide and topic IDs</summary>
              <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 text-slate">
                <dt className="font-mono text-ink">year</dt>
                <dd>3, 4, 5 or 11plus</dd>
                <dt className="font-mono text-ink">type</dt>
                <dd>single, multiple or numeric</dd>
                <dt className="font-mono text-ink">difficulty</dt>
                <dd>1 easy, 2 medium, 3 hard</dd>
                <dt className="font-mono text-ink">tolerance</dt>
                <dd>numeric only, ± allowed (0 = exact)</dd>
              </dl>
              <ul className="mt-3 max-h-56 overflow-y-auto border-y border-line text-xs">
                {db.topics.map((t) => (
                  <li key={t.id} className="flex justify-between gap-2 border-b border-line py-1 last:border-0">
                    <code className="text-ink">{t.id}</code>
                    <span className="truncate text-slate">{t.title}</span>
                  </li>
                ))}
              </ul>
            </details>
          </section>
          <section>
            <h2 className="font-display text-xl font-bold text-ink">2. Upload your file</h2>
            <label
              htmlFor="csv-file"
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                handleFile(e.dataTransfer.files[0]);
              }}
              className={cn(
                "mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-staff)] border-2 border-dashed px-6 py-12 text-center",
                over ? "border-primary bg-primary-soft" : "border-line hover:border-primary",
                fileError && "border-danger bg-danger-soft/30",
              )}
            >
              <UploadCloud className="size-8 text-slate" aria-hidden />
              <span className="font-semibold text-ink">{busy ? "Reading file…" : "Drop your CSV here or choose a file"}</span>
              <span className="text-xs text-slate">.csv up to 2 MB · checked in your browser</span>
              <input id="csv-file" type="file" accept=".csv,.xlsx,.xls,text/csv" className="sr-only" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} aria-describedby={fileError ? "csv-err" : undefined} />
            </label>
            {fileError && (
              <p id="csv-err" role="alert" className="mt-3 flex gap-2 text-sm font-medium text-danger">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {fileError}
              </p>
            )}
            <p className="mt-3 flex items-center gap-2 text-xs text-slate">
              <FileSpreadsheet className="size-3.5" aria-hidden /> XLSX files: supported after the pilot. Save as CSV for now.
            </p>
          </section>
        </div>
      )}

      {step === "report" && (
        <section aria-labelledby="report-h">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="report-h" className="font-display text-xl font-bold text-ink">
                3. Check: {fileName}
              </h2>
              <p className={cn("mt-1 text-sm font-semibold", valid ? "text-mint-text" : "text-danger")} role="status">
                {valid
                  ? `All ${checked.length} rows are valid and ready to import.`
                  : `${invalid.length} of ${checked.length} rows have problems. Nothing has been saved. Fix the rows in your spreadsheet and upload again.`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={reset}>
                <RotateCcw className="size-4" aria-hidden /> Upload a different file
              </Button>
              <Button onClick={doImport} disabled={!valid} loading={busy}>
                Import {checked.length} as drafts
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-[var(--radius-staff)] border border-line bg-white">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="bg-lavender/70 text-left text-xs uppercase tracking-wide text-slate">
                <tr>
                  <th scope="col" className="px-3 py-2">Row</th>
                  <th scope="col" className="px-3 py-2">Result</th>
                  <th scope="col" className="px-3 py-2">Prompt</th>
                  <th scope="col" className="px-3 py-2">Problems</th>
                </tr>
              </thead>
              <tbody>
                {checked.map((c) => (
                  <tr key={c.rowNumber} className={cn("border-t border-line align-top", c.errors.length && "bg-danger-soft/30")}>
                    <td className="px-3 py-2 font-mono tabular">{c.rowNumber}</td>
                    <td className="px-3 py-2">
                      {c.errors.length ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-danger">
                          <AlertCircle className="size-4" aria-hidden /> Invalid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-mint-text">
                          <CheckCircle2 className="size-4" aria-hidden /> OK
                        </span>
                      )}
                    </td>
                    <td className="max-w-xs px-3 py-2 text-ink">
                      <span className="line-clamp-2">{c.raw.prompt || "—"}</span>
                    </td>
                    <td className="px-3 py-2">
                      {c.errors.length ? (
                        <ul className="list-disc pl-4 text-danger">
                          {c.errors.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-slate">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {step === "done" && (
        <section className="max-w-xl py-6">
          <CheckCircle2 className="size-10 text-mint-text" aria-hidden />
          <h2 className="mt-3 font-display text-2xl font-bold text-ink">{imported.length} questions imported as drafts</h2>
          <p className="mt-1 text-slate">
            {imported[0]} to {imported[imported.length - 1]}. They are not live: submit them for review from the Question Bank, and an approver will check them.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/studio/questions?status=draft">
              <Button>Open drafts in the Question Bank</Button>
            </Link>
            <Button variant="outline" onClick={reset}>
              Import another file
            </Button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-slate">
            <DemoTag /> Saved in this browser&apos;s demo data only.
          </p>
        </section>
      )}
    </>
  );
}
