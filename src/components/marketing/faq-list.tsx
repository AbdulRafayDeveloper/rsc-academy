"use client";
import * as Accordion from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FaqItem } from "@/lib/marketing/faq";

/** Editorial FAQ list: large questions, smooth reveal, separated by rules only (no boxes). */
export function FaqList({ items, size = "lg", className }: { items: FaqItem[]; size?: "lg" | "md"; className?: string }) {
  return (
    <Accordion.Root type="multiple" className={cn("border-t border-ink/15", className)}>
      {items.map((it, i) => (
        <Accordion.Item key={it.q} value={`q${i}`} className="border-b border-ink/15">
          <Accordion.Header>
            <Accordion.Trigger className="group flex w-full cursor-pointer items-start justify-between gap-6 py-5 text-left">
              <span
                className={cn(
                  "font-display font-bold text-ink transition-colors group-hover:text-primary",
                  size === "lg" ? "text-xl sm:text-2xl" : "text-lg",
                )}
              >
                {it.q}
              </span>
              <Plus
                className="mt-1 size-6 shrink-0 text-coral-text transition-transform duration-300 group-data-[state=open]:rotate-45"
                aria-hidden
              />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="faq-content overflow-hidden">
            <p className="max-w-2xl pb-6 text-[17px] leading-relaxed text-slate">{it.a}</p>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
