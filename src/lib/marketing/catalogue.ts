/**
 * Server-side, static view of the catalogue for public (indexable) pages.
 * Built from the demo seed so prices/products match the demo store. Only "live" products.
 * Premium content (lesson bodies, questions) is never exposed here — titles only.
 */
import { buildSeed } from "@/lib/demo-db/seed";
import type { Course, Product, ProductType } from "@/types";

const SEED = buildSeed(Date.parse("2026-11-05T09:00:00.000Z"));

export const liveProducts: Product[] = SEED.products.filter((p) => p.status === "live");

export function productBySlug(slug: string): Product | undefined {
  return liveProducts.find((p) => p.slug === slug);
}

export function productById(id: string): Product | undefined {
  return liveProducts.find((p) => p.id === id);
}

export const TYPE_LABEL: Record<ProductType, string> = {
  plan: "Plans",
  course: "Courses",
  mock_pack: "Mock packs",
  workbook: "Workbooks",
  bundle: "Bundles",
};

export const TYPE_SINGULAR: Record<ProductType, string> = {
  plan: "Plan",
  course: "Course",
  mock_pack: "Mock pack",
  workbook: "Workbook",
  bundle: "Bundle",
};

export function accessLabel(p: Product): string {
  if (p.accessType === "subscription") return p.interval === "year" ? "Renews yearly · cancel any time" : "Renews monthly · cancel any time";
  if (p.accessType === "fixed_days") return `Access for ${p.fixedDays} days`;
  return "Lifetime access";
}

export function priceSuffix(p: Product): string {
  if (p.accessType === "subscription") return p.interval === "year" ? "/ year" : "/ month";
  return "one-off";
}

export interface CurriculumOutline {
  course: Course;
  strands: { title: string; topics: { title: string; lessons: string[] }[] }[];
  lessonCount: number;
}

/** Titles only: strands → topics → lesson titles. Never lesson content. */
export function curriculumFor(p: Product): CurriculumOutline[] {
  return p.unlocks.courseIds
    .map((cid) => SEED.courses.find((c) => c.id === cid))
    .filter((c): c is Course => !!c)
    .map((course) => {
      const strands = SEED.strands
        .filter((s) => s.courseId === course.id)
        .sort((a, b) => a.order - b.order)
        .map((s) => ({
          title: s.title,
          topics: SEED.topics
            .filter((t) => t.strandId === s.id)
            .map((t) => ({ title: t.title, lessons: SEED.lessons.filter((l) => l.topicId === t.id).map((l) => l.title) })),
        }));
      const lessonCount = SEED.lessons.filter((l) => l.courseId === course.id).length;
      return { course, strands, lessonCount };
    });
}

export function includedSummary(p: Product) {
  const assessments = p.unlocks.assessmentIds.map((id) => SEED.assessments.find((a) => a.id === id)).filter(Boolean);
  const mocks = assessments.filter((a) => a!.kind === "mock").length;
  const quizzes = assessments.filter((a) => a!.kind !== "mock").length;
  const workbooks = p.unlocks.workbookIds.map((id) => SEED.workbooks.find((w) => w.id === id)!).filter(Boolean);
  const lessons = SEED.lessons.filter((l) => p.unlocks.courseIds.includes(l.courseId)).length;
  return { courses: p.unlocks.courseIds.length, lessons, quizzes, mocks, workbooks };
}

export function yearLabel(p: Product): string {
  const ys = p.yearGroups.filter((y) => y <= 5);
  if (p.type === "mock_pack" || p.slug.includes("11-plus")) return "Year 5 · 11+";
  if (ys.length === 0) return "Year 6";
  if (ys.length === 1) return `Year ${ys[0]}`;
  return `Years ${ys[0]}–${ys[ys.length - 1]}`;
}

export const allCourses = SEED.courses;
export const allLessons = SEED.lessons;
export const allTopics = SEED.topics;
export const allStrands = SEED.strands;
export const allQuestions = SEED.questions;
