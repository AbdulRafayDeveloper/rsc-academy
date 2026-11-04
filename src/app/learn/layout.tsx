import type { Metadata } from "next";
import { LearnerShell } from "@/components/learner/learner-shell";

export const metadata: Metadata = {
  title: { default: "My Learning", template: "%s | My Learning" },
  robots: { index: false, follow: false },
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <LearnerShell>{children}</LearnerShell>;
}
