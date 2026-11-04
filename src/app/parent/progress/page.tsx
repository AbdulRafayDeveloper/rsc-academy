"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar } from "@/components/brand";
import { Button, EmptyState, ErrorState, PageHeader, PageSkeleton, TopicStatus } from "@/components/ui";
import { Sparkline } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { getFamilyProgress } from "@/lib/services/progress";

export default function ProgressIndex() {
  const { data, error, loading, reload } = useService(getFamilyProgress);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  return (
    <div>
      <PageHeader title="Progress Reports" description="Choose a child to see scores by topic, mock history and the revision we've set. Each child's report is separate." />
      {data.length === 0 ? (
        <EmptyState
          title="No children yet"
          action={
            <Link href="/parent/children?add=1">
              <Button>Add a child</Button>
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {data.map((k) => (
            <li key={k.child.id}>
              <Link href={`/parent/progress/${k.child.id}`} className="group grid gap-4 py-6 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-8">
                <Avatar id={k.child.avatarId} size={64} ring />
                <div>
                  <p className="font-display text-2xl font-bold text-ink group-hover:text-primary">{k.child.nickname}</p>
                  <p className="text-sm text-slate">
                    Year {k.child.yearGroup} · {k.attempts.length} tests · {k.lessonsCompleted} lessons done
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {k.weakTopics.slice(0, 2).map((t) => (
                      <span key={t.topic.id} className="flex items-center gap-1.5 text-sm text-ink">
                        <TopicStatus pct={t.pct} /> {t.topic.title}
                      </span>
                    ))}
                    {k.weakTopics.length === 0 && k.topicScores.length > 0 && <span className="text-sm text-mint-text">No weak topics right now</span>}
                  </div>
                </div>
                <Sparkline values={k.mockTrend.map((m) => m.pct).slice(-6)} />
                <ArrowRight className="hidden size-5 text-slate transition-transform group-hover:translate-x-1 group-hover:text-primary sm:block" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
