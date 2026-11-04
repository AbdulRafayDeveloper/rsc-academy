import type { Product } from "@/types";

export const TYPE_LABEL: Record<Product["type"], string> = {
  plan: "Plan",
  course: "Course",
  mock_pack: "Mock pack",
  workbook: "Workbook",
  bundle: "Bundle",
};

export function accessLabel(p: Pick<Product, "accessType" | "fixedDays" | "interval">) {
  if (p.accessType === "lifetime") return "Lifetime";
  if (p.accessType === "fixed_days") return `${p.fixedDays} days`;
  return p.interval === "year" ? "Yearly subscription" : "Monthly subscription";
}
