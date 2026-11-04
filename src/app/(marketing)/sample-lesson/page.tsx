import type { Metadata } from "next";
import { Scribble } from "@/components/brand";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { SampleTaster } from "@/components/marketing/sample-taster";

export const metadata: Metadata = {
  title: "Free Sample Maths Lesson: Fractions Taster Quiz",
  description: "Try a free KS2 maths sample: a short fractions lesson and a 3-question taster quiz, marked instantly. No account needed.",
  alternates: { canonical: "/sample-lesson" },
};

export default function SampleLessonPage() {
  return (
    <>
      <section className="pb-10 pt-12 sm:pt-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <span className="inline-flex items-center rounded-full bg-sky-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0b5f86]">
            Preview
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-6xl">
            Try a lesson.{" "}
            <span className="relative inline-block italic text-primary">
              Free.
              <Scribble className="absolute -bottom-2 left-0" />
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate">
            A two-minute taste of a Year 3 to 5 fractions lesson, then three questions marked instantly, exactly as your child would see them.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <SampleTaster />
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Sample lesson", path: "/sample-lesson" }])} />
    </>
  );
}
