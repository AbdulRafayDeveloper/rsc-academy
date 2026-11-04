"use client";
import { cn } from "@/lib/utils";

export function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}

const LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];
const COLOURS = ["bg-danger", "bg-danger", "bg-amber", "bg-mint", "bg-mint-text"];

export function PasswordStrength({ password }: { password: string }) {
  const score = password ? passwordScore(password) : 0;
  return (
    <div className="mt-1" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", password && i < Math.max(1, score) ? COLOURS[score] : "bg-[#e6e5f1]")} />
        ))}
      </div>
      {password && (
        <p className="mt-1 text-[13px] text-slate">
          Password strength: <span className="font-semibold text-ink">{LABELS[score]}</span>
        </p>
      )}
    </div>
  );
}
