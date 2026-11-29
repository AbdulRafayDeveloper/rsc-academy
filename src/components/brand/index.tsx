/**
 * Brand components: Logo, child Avatars, Fenn the mascot.
 * Original SVG artwork. (The brand agent may refine the drawings; keep the props stable.)
 */
import * as React from "react";
import type { AvatarId } from "@/types";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

/* ---------------- Logo ---------------- */
export function LogoMark({ className, mono }: { className?: string; mono?: "white" }) {
  const sun = mono ? "#fff" : "var(--sun)";
  const path = mono ? "#fff" : "var(--primary)";
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <circle cx="27" cy="13" r="7" fill={sun} />
      <path d="M5 33c6-1 9-5 12-10s6-9 13-9" fill="none" stroke={path} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M5 33h30" stroke={mono ? "#fff" : "var(--coral)"} strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, mono, compact }: { className?: string; mono?: "white"; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark mono={mono} />
      {!compact && (
        <span className={cn("flex flex-col leading-none", mono ? "text-white" : "text-ink")}>
          <span className="font-display text-[1.15rem] font-extrabold tracking-tight">{siteConfig.name}</span>
          <span className={cn("text-[10px] font-semibold uppercase tracking-[0.08em]", mono ? "text-white/70" : "text-slate")}>
            by {siteConfig.parentBrand}
          </span>
        </span>
      )}
      <span className="sr-only">{siteConfig.fullName}</span>
    </span>
  );
}

/* ---------------- Avatars ---------------- */
const AVATAR_BG: Record<AvatarId, string> = {
  fox: "#FFE6DD",
  panda: "#EEF0F5",
  owl: "#ECEBFF",
  lion: "#FFF3CF",
  rabbit: "#FDE8F0",
  turtle: "#DDF6EC",
  cat: "#F3E8FF",
  whale: "#DEF3FF",
};

export const AVATAR_LABEL: Record<AvatarId, string> = {
  fox: "Fox",
  panda: "Panda",
  owl: "Owl",
  lion: "Lion",
  rabbit: "Rabbit",
  turtle: "Turtle",
  cat: "Cat",
  whale: "Whale",
};

export const AVATAR_IDS = Object.keys(AVATAR_LABEL) as AvatarId[];

function AvatarArt({ id }: { id: AvatarId }) {
  const eye = (cx: number, cy: number) => <circle cx={cx} cy={cy} r="3.2" fill="#16163F" />;
  switch (id) {
    case "fox":
      return (
        <g>
          <path d="M18 22 26 44h48l8-22-16 10H34z" fill="#FF7A59" />
          <path d="M22 40c0 18 12 30 28 30s28-12 28-30c-8-6-18-8-28-8s-20 2-28 8z" fill="#FF7A59" />
          <path d="M34 56c4 8 10 12 16 12s12-4 16-12c-6 3-11 4-16 4s-10-1-16-4z" fill="#fff" />
          {eye(40, 50)}
          {eye(60, 50)}
          <circle cx="50" cy="60" r="3" fill="#16163F" />
        </g>
      );
    case "panda":
      return (
        <g>
          <circle cx="28" cy="30" r="9" fill="#16163F" />
          <circle cx="72" cy="30" r="9" fill="#16163F" />
          <circle cx="50" cy="52" r="26" fill="#fff" stroke="#e1e3ec" strokeWidth="2" />
          <ellipse cx="40" cy="50" rx="6" ry="8" fill="#16163F" transform="rotate(-20 40 50)" />
          <ellipse cx="60" cy="50" rx="6" ry="8" fill="#16163F" transform="rotate(20 60 50)" />
          <circle cx="41" cy="50" r="2" fill="#fff" />
          <circle cx="59" cy="50" r="2" fill="#fff" />
          <ellipse cx="50" cy="61" rx="4" ry="3" fill="#16163F" />
        </g>
      );
    case "owl":
      return (
        <g>
          <path d="M26 30 34 22l6 8h20l6-8 8 8v26c0 14-11 22-24 22S26 70 26 56z" fill="#3D3BBE" />
          <circle cx="40" cy="46" r="9" fill="#fff" />
          <circle cx="60" cy="46" r="9" fill="#fff" />
          {eye(40, 46)}
          {eye(60, 46)}
          <path d="M46 56h8l-4 6z" fill="#FFC83D" />
          <path d="M36 66c8 4 20 4 28 0" stroke="#ECEBFF" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "lion":
      return (
        <g>
          <circle cx="50" cy="50" r="30" fill="#F5A524" />
          <circle cx="50" cy="52" r="20" fill="#FFC83D" />
          {eye(43, 48)}
          {eye(57, 48)}
          <path d="M46 56h8l-4 4z" fill="#16163F" />
          <path d="M44 62c3 3 9 3 12 0" stroke="#16163F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case "rabbit":
      return (
        <g>
          <ellipse cx="38" cy="26" rx="7" ry="18" fill="#fff" stroke="#f3c6d6" strokeWidth="2" />
          <ellipse cx="62" cy="26" rx="7" ry="18" fill="#fff" stroke="#f3c6d6" strokeWidth="2" />
          <circle cx="50" cy="56" r="22" fill="#fff" stroke="#f3c6d6" strokeWidth="2" />
          {eye(42, 52)}
          {eye(58, 52)}
          <path d="M47 60h6l-3 3z" fill="#FF7A59" />
        </g>
      );
    case "turtle":
      return (
        <g>
          <circle cx="50" cy="34" r="12" fill="#22C08A" />
          {eye(45, 32)}
          {eye(55, 32)}
          <path d="M22 66c0-14 12-24 28-24s28 10 28 24z" fill="#0F7F5C" />
          <path d="M34 56h32M50 44v22" stroke="#22C08A" strokeWidth="3" />
        </g>
      );
    case "cat":
      return (
        <g>
          <path d="M26 30 30 52h40l4-22-14 10H40z" fill="#9b7bd6" />
          <circle cx="50" cy="54" r="22" fill="#9b7bd6" />
          <ellipse cx="42" cy="52" rx="3.5" ry="4.5" fill="#16163F" />
          <ellipse cx="58" cy="52" rx="3.5" ry="4.5" fill="#16163F" />
          <path d="M47 60h6l-3 3z" fill="#FFC1D6" />
          <path d="M30 60h10M60 60h10" stroke="#16163F" strokeWidth="1.5" />
        </g>
      );
    case "whale":
      return (
        <g>
          <path d="M18 56c0-14 14-24 32-24s30 8 32 20l8-8v18l-8-4c-4 10-16 16-32 16S18 68 18 56z" fill="#4CC3FF" />
          <path d="M26 62c8 6 30 8 46 0" fill="#DEF3FF" />
          {eye(36, 50)}
          <path d="M44 26c0-6 4-8 6-8m0 8c0-6-4-8-6-8" stroke="#4CC3FF" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

export function Avatar({
  id,
  size = 48,
  className,
  label,
  ring,
}: {
  id: AvatarId;
  size?: number;
  className?: string;
  label?: string;
  ring?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full", ring && "ring-4 ring-white shadow-[var(--shadow-lift)]", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <circle cx="50" cy="50" r="50" fill={AVATAR_BG[id]} />
      <AvatarArt id={id} />
    </svg>
  );
}

/* ---------------- Fenn the fox (mascot) ---------------- */
export function Mascot({ className, mood = "happy", title }: { className?: string; mood?: "happy" | "wave" | "think"; title?: string }) {
  return (
    <svg viewBox="0 0 160 170" className={cn("w-32", className)} role="img" aria-label={title ?? `${siteConfig.mascotName} the fox`}>
      {/* tail */}
      <path d="M118 128c22-4 34-22 30-40-10 10-22 12-34 14z" fill="#FF7A59" />
      <path d="M140 102c4 6 6 12 6 18-6 0-12-2-16-6z" fill="#fff" />
      {/* body */}
      <path d="M48 160c-2-34 10-58 32-58s34 24 32 58z" fill="#FF7A59" />
      <path d="M64 160c0-22 6-38 16-38s16 16 16 38z" fill="#FFF8EF" />
      {/* head */}
      <path d="M36 30 52 72h56l16-42-30 18H66z" fill="#FF7A59" />
      <path d="M44 66c0 26 16 42 36 42s36-16 36-42c-10-8-22-12-36-12s-26 4-36 12z" fill="#FF7A59" />
      <path d="M56 86c6 12 14 18 24 18s18-6 24-18c-8 4-16 6-24 6s-16-2-24-6z" fill="#fff" />
      <path d="M40 36l10 22 10-10z M120 36l-10 22-10-10z" fill="#16163F" opacity=".85" />
      {mood === "think" ? (
        <>
          <path d="M62 74c4-3 8-3 12 0M86 74c4-3 8-3 12 0" stroke="#16163F" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="66" cy="76" r="4.5" fill="#16163F" />
          <circle cx="94" cy="76" r="4.5" fill="#16163F" />
          <circle cx="67.5" cy="74.5" r="1.4" fill="#fff" />
          <circle cx="95.5" cy="74.5" r="1.4" fill="#fff" />
        </>
      )}
      <ellipse cx="80" cy="88" rx="5" ry="3.6" fill="#16163F" />
      <path d="M74 95c4 4 8 4 12 0" stroke="#16163F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="58" cy="88" r="5" fill="#FFB199" opacity=".7" />
      <circle cx="102" cy="88" r="5" fill="#FFB199" opacity=".7" />
      {/* arm */}
      {mood === "wave" ? (
        <path d="M108 118c10-6 16-16 18-28" stroke="#FF7A59" strokeWidth="11" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M108 122c6 6 8 14 6 22" stroke="#FF7A59" strokeWidth="11" strokeLinecap="round" fill="none" />
      )}
      <path d="M52 122c-6 6-8 14-6 22" stroke="#FF7A59" strokeWidth="11" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Hand-drawn underline (human touch). */
export function Scribble({ className, color = "var(--coral)" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 200 20" preserveAspectRatio="none" className={cn("h-3 w-full", className)} aria-hidden>
      <path d="M3 13C40 5 90 3 197 8M8 17c50-6 110-7 170-4" stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Hand-drawn circle around content. */
export function DrawnCircle({ className, color = "var(--coral)" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 220 90" preserveAspectRatio="none" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} aria-hidden>
      <path d="M30 18C70 2 170 4 205 26c20 14 4 44-50 54-60 11-140 4-148-26C1 30 40 10 120 8" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Small hand-drawn tick. */
export function DrawnTick({ className, color = "var(--mint-text)" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-6", className)} aria-hidden>
      <path d="M5 17c4 3 7 7 9 10 3-9 8-17 14-22" stroke={color} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Hand-drawn arrow for annotations. */
export function DrawnArrow({ className, color = "var(--ink)" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 80 50" className={cn("w-16", className)} aria-hidden>
      <path d="M4 8c20 2 44 10 62 32" stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M54 38l13 4-2-14" stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
