/**
 * Device mockups and illustrated product "objects", drawn in HTML/SVG (no screenshots,
 * no stock photos). Content shown is illustrative demo UI.
 */
import { Avatar, Mascot, DrawnArrow } from "@/components/brand";
import { cn } from "@/lib/utils";
import type { ProductType } from "@/types";

/* ---------------- Tablet showing the Learner Portal ---------------- */
export function TabletMockup({ className }: { className?: string }) {
  return (
    <div
      className={cn("relative aspect-[4/3] w-full rounded-[2.2rem] bg-ink p-3 shadow-[var(--shadow-float)]", className)}
      role="img"
      aria-label="Tablet showing the Learner Portal: a friendly greeting, a continue button and a quiz question with big answer tiles"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-sky-soft font-kid">
        <div className="flex items-center gap-2 px-4 pt-3">
          <Avatar id="fox" size={28} />
          <span className="text-[13px] font-bold text-ink">Hi, Ayaan!</span>
          <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-mint-text">Saved ✓</span>
        </div>
        <div className="mx-4 mt-2 rounded-2xl bg-white px-3 py-2">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate">Question 4 of 12</div>
          <div className="mt-0.5 text-[13px] font-bold leading-tight text-ink">What is 3/8 of 64?</div>
        </div>
        <div className="mx-4 mt-2 grid flex-1 grid-cols-2 gap-2 pb-3">
          {[
            { v: "16", c: "bg-sun-soft" },
            { v: "24", c: "bg-mint text-white ring-4 ring-mint/30" },
            { v: "32", c: "bg-coral-soft" },
            { v: "8", c: "bg-primary-soft" },
          ].map((t) => (
            <div key={t.v} className={cn("flex items-center justify-center rounded-2xl text-xl font-bold text-ink tabular", t.c)}>
              {t.v}
            </div>
          ))}
        </div>
      </div>
      <span className="absolute right-1 top-1/2 h-10 w-1 -translate-y-1/2 rounded-full bg-white/20" aria-hidden />
    </div>
  );
}

/* ---------------- Phone showing a parent's topic chart ---------------- */
export function PhoneMockup({ className }: { className?: string }) {
  const rows = [
    { t: "Number", v: 86, c: "bg-mint" },
    { t: "Algebra", v: 78, c: "bg-sky" },
    { t: "Geometry", v: 71, c: "bg-sky" },
    { t: "Fractions", v: 42, c: "bg-amber" },
  ];
  return (
    <div
      className={cn("relative aspect-[9/18.5] w-full rounded-[2rem] bg-ink p-2 shadow-[var(--shadow-float)]", className)}
      role="img"
      aria-label="Phone showing the parent dashboard: scores by topic, with Fractions marked as needing practice"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-white px-3 pt-5">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" aria-hidden />
        <div className="flex items-center gap-2">
          <Avatar id="fox" size={26} />
          <div className="leading-tight">
            <div className="text-[11px] font-bold text-ink">Ayaan · Year 5</div>
            <div className="text-[9px] text-slate">Latest mock: 74%</div>
          </div>
        </div>
        <div className="mt-3 text-[9px] font-bold uppercase tracking-wider text-slate">Scores by topic</div>
        <ul className="mt-1.5 space-y-2">
          {rows.map((r) => (
            <li key={r.t}>
              <div className="flex justify-between text-[10px] font-semibold text-ink">
                <span>{r.t}</span>
                <span className="tabular">{r.v}%</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-lavender">
                <div className={cn("h-full rounded-full", r.c)} style={{ width: `${r.v}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-xl bg-amber-soft px-2 py-1.5 text-[9px] font-semibold leading-snug text-amber-text">
          Revision added: “Fractions made simple” + quiz
        </div>
        <svg viewBox="0 0 100 34" className="mt-3 w-full" aria-hidden>
          <path d="M2 28 L25 22 L50 24 L75 12 L98 6" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
          {[
            [2, 28],
            [25, 22],
            [50, 24],
            [75, 12],
            [98, 6],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.4" fill="var(--primary)" />
          ))}
        </svg>
        <div className="text-center text-[8px] text-slate">Mock trend, last 8 weeks</div>
      </div>
    </div>
  );
}

/* ---------------- Handwritten annotation ---------------- */
export function Annotation({
  children,
  className,
  arrowClassName,
  rotate = -4,
}: {
  children: React.ReactNode;
  className?: string;
  arrowClassName?: string;
  rotate?: number;
}) {
  return (
    <div className={cn("pointer-events-none absolute flex items-start gap-1", className)} style={{ transform: `rotate(${rotate}deg)` }}>
      <span className="font-display text-[15px] font-semibold italic leading-tight text-ink sm:text-base">{children}</span>
      <DrawnArrow className={cn("mt-2 w-12 shrink-0", arrowClassName)} />
    </div>
  );
}

/* ---------------- Organic blobs ---------------- */
export function Blob({ className, color = "var(--coral)", variant = 1 }: { className?: string; color?: string; variant?: 1 | 2 | 3 }) {
  const d = {
    1: "M44.7,-63.5C57.2,-53.4,66.1,-39.5,71.1,-24.1C76.1,-8.7,77.2,8.2,71.4,22.1C65.6,36.1,52.8,47.1,38.7,56.8C24.6,66.5,9.2,75,-6.9,76.4C-23,77.8,-39.8,72.1,-51.7,61.2C-63.6,50.3,-70.6,34.2,-73.8,17.5C-77,0.8,-76.4,-16.5,-69.1,-30.4C-61.8,-44.4,-47.8,-55,-33.4,-64.6C-19,-74.2,-4.3,-82.8,9.6,-80.9C23.5,-79,32.2,-73.6,44.7,-63.5Z",
    2: "M39.9,-55.7C51.2,-47.1,59.6,-35.1,65.4,-21.2C71.2,-7.3,74.3,8.5,69.4,21.5C64.5,34.5,51.6,44.7,38,53.9C24.4,63.1,10.1,71.3,-4.9,77.9C-19.9,84.6,-35.6,89.8,-46.4,82.6C-57.2,75.4,-63.1,55.8,-67.9,38.5C-72.7,21.2,-76.4,6.3,-73.5,-7C-70.6,-20.3,-61.1,-32,-49.8,-40.6C-38.5,-49.2,-25.4,-54.8,-12.2,-60.4C1,-66,14.3,-71.7,25.4,-68.7C36.6,-65.7,28.6,-64.3,39.9,-55.7Z",
    3: "M52.1,-60.2C66.3,-49.9,75.8,-32.4,77.9,-14.6C80,3.2,74.6,21.3,64.6,35.9C54.6,50.5,40,61.6,23.4,68.1C6.8,74.6,-11.8,76.5,-27.3,70.4C-42.8,64.3,-55.2,50.2,-64.3,34.1C-73.4,18,-79.2,0,-75.6,-15.6C-72,-31.2,-59,-44.4,-44.6,-54.7C-30.2,-65,-15.1,-72.4,1.6,-74.3C18.3,-76.2,36.6,-72.5,52.1,-60.2Z",
  }[variant];
  return (
    <svg viewBox="-100 -100 200 200" className={cn("pointer-events-none", className)} aria-hidden>
      <path d={d} fill={color} />
    </svg>
  );
}

/* ---------------- Wave divider ---------------- */
export function Wave({ className, color = "var(--cream)", flip }: { className?: string; color?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className={cn("block h-10 w-full sm:h-16", flip && "rotate-180", className)} aria-hidden>
      <path d="M0 40c160 30 320 40 480 20S800 0 960 14s320 50 480 30V80H0z" fill={color} />
    </svg>
  );
}

/* ---------------- Illustrated product objects (shelf) ---------------- */
export function ProductObject({ type, className }: { type: ProductType; className?: string }) {
  switch (type) {
    case "workbook":
      return (
        <svg viewBox="0 0 120 140" className={cn("w-24", className)} aria-hidden>
          <rect x="18" y="14" width="80" height="112" rx="6" fill="var(--sun)" transform="rotate(-6 58 70)" />
          <rect x="24" y="12" width="80" height="112" rx="6" fill="#fff" stroke="var(--ink)" strokeWidth="3" />
          <rect x="24" y="12" width="14" height="112" rx="4" fill="var(--coral)" />
          <path d="M48 40h44M48 52h36M48 64h40" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          <text x="66" y="104" textAnchor="middle" fontFamily="var(--font-bricolage)" fontWeight="800" fontSize="20" fill="var(--primary)">½</text>
        </svg>
      );
    case "mock_pack":
      return (
        <svg viewBox="0 0 120 140" className={cn("w-24", className)} aria-hidden>
          <rect x="30" y="22" width="70" height="96" rx="5" fill="var(--primary-soft)" stroke="var(--ink)" strokeWidth="3" transform="rotate(8 65 70)" />
          <rect x="22" y="20" width="70" height="96" rx="5" fill="var(--sky-soft)" stroke="var(--ink)" strokeWidth="3" transform="rotate(-4 57 68)" />
          <rect x="16" y="22" width="70" height="96" rx="5" fill="#fff" stroke="var(--ink)" strokeWidth="3" />
          <circle cx="51" cy="62" r="20" fill="none" stroke="var(--primary)" strokeWidth="4" />
          <path d="M51 50v12l8 6" stroke="var(--coral)" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M30 98h42" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "course":
      return (
        <svg viewBox="0 0 140 130" className={cn("w-28", className)} aria-hidden>
          <rect x="10" y="16" width="120" height="80" rx="10" fill="var(--ink)" />
          <rect x="17" y="23" width="106" height="66" rx="6" fill="var(--primary)" />
          <path d="M62 44v24l20-12z" fill="var(--sun)" />
          <path d="M50 110h40M70 96v14" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "bundle":
      return (
        <svg viewBox="0 0 140 130" className={cn("w-28", className)} aria-hidden>
          <rect x="16" y="46" width="108" height="72" rx="8" fill="var(--coral)" stroke="var(--ink)" strokeWidth="3" />
          <rect x="10" y="34" width="120" height="22" rx="6" fill="var(--sun)" stroke="var(--ink)" strokeWidth="3" />
          <path d="M70 34v84" stroke="var(--ink)" strokeWidth="3" />
          <path d="M70 34c-14-22-36-18-30-4 4 8 22 6 30 4zm0 0c14-22 36-18 30-4-4 8-22 6-30 4z" fill="#fff" stroke="var(--ink)" strokeWidth="3" />
        </svg>
      );
    case "plan":
      return (
        <svg viewBox="0 0 130 130" className={cn("w-24", className)} aria-hidden>
          <rect x="14" y="22" width="102" height="94" rx="10" fill="#fff" stroke="var(--ink)" strokeWidth="3" />
          <rect x="14" y="22" width="102" height="26" rx="10" fill="var(--primary)" />
          <path d="M40 14v18M90 14v18" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
          {[0, 1, 2, 3].map((i) =>
            [0, 1, 2].map((j) => (
              <circle key={`${i}${j}`} cx={34 + i * 21} cy={66 + j * 18} r="5" fill={i === 1 && j === 1 ? "var(--coral)" : "var(--primary-soft)"} />
            )),
          )}
        </svg>
      );
  }
}

/* ---------------- Mascot peeking over an edge ---------------- */
export function PeekingMascot({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none overflow-hidden", className)} aria-hidden>
      <Mascot mood="wave" className="w-40 translate-y-6" />
    </div>
  );
}
