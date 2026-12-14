import * as React from "react";
import { cn } from "@/lib/utils";

/** Inline box for a server error on the login screens (portal pages use toasts instead). */
export function FormAlert({ message, children, className }: { message?: string; children?: React.ReactNode; className?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={cn("border-l-4 border-danger bg-danger-soft px-4 py-3 text-sm text-danger", className)}>
      {message}
      {children}
    </p>
  );
}
