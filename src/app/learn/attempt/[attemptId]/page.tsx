"use client";
import { useParams } from "next/navigation";
import { AttemptPlayer } from "@/components/learner/attempt-player";
import { useHydrated } from "@/lib/hooks";
import { KidLoading } from "@/components/learner/kid-ui";

export default function AttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const hydrated = useHydrated();
  if (!hydrated) return <KidLoading label="Opening your quiz" />;
  return <AttemptPlayer key={attemptId} attemptId={attemptId} />;
}
