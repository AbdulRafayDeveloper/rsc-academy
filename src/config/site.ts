/**
 * Every brand string lives here so the brand can be changed in one place.
 * Brand (for now, per the client): "Raising Successful Children", short form "RSC".
 * Project name (discovery and project materials): "Raising Successful Children Online Academy".
 */
export const siteConfig = {
  name: "Raising Successful Children",
  shortName: "RSC",
  parentBrand: "Raising Successful Children",
  /** Full brand line for titles, logo and footers. */
  fullName: "Raising Successful Children",
  projectName: "Raising Successful Children Online Academy",
  tagline: "Maths that clicks, at home.",
  description:
    "An online learning platform that helps primary-age children build core skills, grow in confidence and prepare for secondary school.",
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
