import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Hero } from "@/components/marketing/home/hero";
import { PathSteps, ProblemFix, Shelf } from "@/components/marketing/home/story";
import { ForChildren, ForParents, MocksBand } from "@/components/marketing/home/audiences";
import { FaqTeaser, FinalCta, PricingTeaser, SafetyManifesto } from "@/components/marketing/home/closing";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.fullName} | Online Learning for Primary-Age Children` },
  description: siteConfig.description,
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
