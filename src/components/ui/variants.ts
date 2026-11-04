/**
 * Server-safe style variants (no "use client"), so Server Components can style links as buttons.
 * Keep in sync with buttonVariants in ./index.tsx (identical classes).
 */
import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background,color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary-hover shadow-[0_6px_16px_-6px_rgb(61_59_190/0.6)]",
        secondary: "bg-primary-soft text-primary hover:bg-[#dedcff]",
        outline: "border border-line bg-white text-ink hover:border-primary hover:text-primary",
        ghost: "text-ink hover:bg-primary-soft hover:text-primary",
        coral: "bg-coral text-ink hover:bg-[#ff6a45]",
        danger: "bg-danger text-white hover:bg-[#b93030]",
        link: "text-primary underline-offset-4 hover:underline px-0 h-auto",
        dark: "bg-ink text-white hover:bg-[#25255c]",
      },
      size: {
        sm: "h-9 px-3 text-sm rounded-[var(--radius-staff)]",
        md: "h-11 px-5 text-[15px] rounded-xl",
        lg: "h-13 px-7 text-base rounded-2xl",
        kid: "min-h-14 px-8 text-xl rounded-3xl font-kid",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
