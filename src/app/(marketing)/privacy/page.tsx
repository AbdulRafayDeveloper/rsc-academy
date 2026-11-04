import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Notice (Draft)",
  description: `How ${siteConfig.name} protects families' and children's data under the UK GDPR, the Data Protection Act 2018 and the ICO Children's Code.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy notice"
      version={siteConfig.policyVersions.privacy}
      intro={`This draft explains what ${siteConfig.name} collects, why, and the choices you have. It has been written around the UK GDPR, the Data Protection Act 2018 and the ICO Age Appropriate Design Code (the Children's Code). It must be reviewed by a qualified lawyer before launch.`}
      sections={[
        {
          id: "who",
          title: "Who we are",
          body: (
            <p>
              {siteConfig.name} is provided by {siteConfig.parentBrand} (the data controller). Contact: {siteConfig.supportEmail} (placeholder).
              [Registered company details and ICO registration number to be added.]
            </p>
          ),
        },
        {
          id: "parents",
          title: "Information about parents",
          body: (
            <ul>
              <li>Name, email address and a securely hashed password.</li>
              <li>Purchases, subscriptions and receipts. Card payments are handled by Stripe; we never store full card numbers (only the card brand and last four digits).</li>
              <li>Your consent record: which version of these terms and this notice you accepted, and when.</li>
              <li>Support requests you send us, and your email preferences.</li>
            </ul>
          ),
        },
        {
          id: "children",
          title: "Information about children (data minimisation)",
          body: (
            <>
              <p>We collect the minimum needed to teach and report progress:</p>
              <ul>
                <li>A first name or nickname, year group and the animal picture they choose.</li>
                <li>A 4-digit PIN, stored only in hashed form.</li>
                <li>Learning records: lessons completed, quiz and mock answers, scores by topic and revision suggestions.</li>
                <li>A log of child sign-ins, visible to the parent.</li>
              </ul>
              <p>We never ask for a child&apos;s surname, school, photo or email address. Children have no public profile and cannot message anyone.</p>
            </>
          ),
        },
        {
          id: "why",
          title: "Why we use it (lawful bases)",
          body: (
            <ul>
              <li>To provide the service you bought (contract).</li>
              <li>To keep accounts secure, prevent fraud and keep audit records of staff actions (legitimate interests, legal obligation).</li>
              <li>To send service emails such as receipts, payment reminders and, if you opt in, a weekly progress summary (contract / consent).</li>
            </ul>
          ),
        },
        {
          id: "childrens-code",
          title: "How we apply the Children's Code",
          body: (
            <ul>
              <li>High privacy by default: no public profiles, no social features, no chat.</li>
              <li>No profiling of children for marketing, no nudge techniques, no streaks, points or leaderboards.</li>
              <li>
                <strong>No tracking or analytics scripts on learner pages.</strong> Children&apos;s learning data is never shared with marketing or CRM
                tools.
              </li>
              <li>Parental controls are visible to the child in plain language (“Ask a grown-up”).</li>
              <li>Weekly summaries go to the parent only, never to the child.</li>
            </ul>
          ),
        },
        {
          id: "sharing",
          title: "Who we share it with",
          body: (
            <p>
              Only processors that help us run the service, under contract: payments (Stripe), video hosting, secure file storage and email delivery.
              [Final list of processors and their locations to be confirmed.] We do not sell data.
            </p>
          ),
        },
        {
          id: "retention",
          title: "How long we keep it",
          body: <p>[Retention periods to be confirmed with legal advice.] Financial records are kept as required by UK law. Backups are taken daily and restores are tested.</p>,
        },
        {
          id: "rights",
          title: "Your rights",
          body: (
            <p>
              You can access, correct, export or delete your family&apos;s data. Use “Request data export” or “Request data deletion” in Account
              Settings, or email us. You can also complain to the Information Commissioner&apos;s Office (ico.org.uk).
            </p>
          ),
        },
        {
          id: "cookies",
          title: "Cookies and local storage",
          body: <p>We use only what is needed to keep you signed in and remember a family code on a child&apos;s device. No advertising cookies.</p>,
        },
      ]}
    />
  );
}
