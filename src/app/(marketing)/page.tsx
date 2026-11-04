import type { Metadata } from "next";
import { Hero } from "@/components/marketing/home/hero";
import { PathSteps, ProblemFix, Shelf } from "@/components/marketing/home/story";
import { ForChildren, ForParents, MocksBand } from "@/components/marketing/home/audiences";
import { FaqTeaser, FinalCta, PricingTeaser, SafetyManifesto } from "@/components/marketing/home/closing";

export const metadata: Metadata = {
  title: { absolute: "RSC Digital Academy | KS2 Maths & 11+ Maths Practice Online (UK)" },
  description:
    "Online KS2 maths for Years 3 to 5 and 11+ maths mock tests with auto-marking. Buy one workbook, a mock pack, a course or a family plan. Topic-by-topic progress for parents.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <ProblemFix />
      <Shelf />
      <PathSteps />
      <ForChildren />
      <ForParents />
      <MocksBand />
      <SafetyManifesto />
      <PricingTeaser />
      <FaqTeaser />
      <FinalCta />
    </>
  );
}
