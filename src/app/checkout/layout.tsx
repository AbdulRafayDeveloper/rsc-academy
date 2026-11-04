import type { Metadata } from "next";
import { CheckoutFrame } from "@/components/parent/checkout-frame";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <CheckoutFrame>{children}</CheckoutFrame>;
}
