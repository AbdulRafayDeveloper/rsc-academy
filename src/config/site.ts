/**
 * Every brand string lives here so the final name
 * ("Raising Successful Children" vs "Access with Ease") can be swapped in one place.
 */
export const siteConfig = {
  name: "RSC Digital Academy",
  shortName: "RSC Academy",
  parentBrand: "Raising Successful Children",
  tagline: "Maths that clicks, at home.",
  description:
    "Online KS2 maths for Years 3 to 5 and 11+ maths preparation. Buy just one workbook, a mock pack or a full plan. Auto-marked tests, topic-by-topic progress for parents.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  demoMode: (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true") === "true",
  supportEmail: "support@example.com", // placeholder — see docs/OPEN_ITEMS.md
  safeguardingContact: "safeguarding@example.com", // placeholder
  pilotLine: "Pilot with families starting December 2026",
  policyVersions: { terms: "2026-11-draft", privacy: "2026-11-draft" },
  mascotName: "Fenn",
  currency: "GBP",
  locale: "en-GB",
} as const;

export type SiteConfig = typeof siteConfig;
