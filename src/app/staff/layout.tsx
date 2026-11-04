import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Staff sign-in",
  robots: { index: false, follow: false },
};

export default function StaffAuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
