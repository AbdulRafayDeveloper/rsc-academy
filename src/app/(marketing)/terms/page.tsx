import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of Service (Draft)",
  description: `Draft terms for ${siteConfig.name}: accounts, purchases, subscriptions, cancellations, refunds and acceptable use.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      version={siteConfig.policyVersions.terms}
      intro="These draft terms describe how the academy works for families. They are a starting structure only and must be reviewed by a qualified lawyer before launch."
      sections={[
        { id: "about", title: "About these terms", body: <p>These terms apply when a parent or guardian creates an account and buys from {siteConfig.name}, provided by {siteConfig.parentBrand}. [Company details to be added.]</p> },
        {
          id: "accounts",
          title: "Accounts",
          body: (
            <ul>
              <li>Accounts are for parents and guardians aged 18 or over. You must verify your email before buying.</li>
              <li>You can add child profiles and you are responsible for their use of the service. Keep your password and your children&apos;s PINs private.</li>
              <li>After 5 incorrect PIN attempts a child profile locks until you reset it.</li>
            </ul>
          ),
        },
        {
          id: "purchases",
          title: "Purchases and access",
          body: (
            <ul>
              <li>Each product unlocks exactly what its description lists. Single items are lifetime access unless a fixed period is stated.</li>
              <li>Plans cover the number of child places you buy. Prices are in pounds sterling and include VAT.</li>
              <li>Payments are processed by Stripe. We do not store full card details.</li>
            </ul>
          ),
        },
        {
          id: "subscriptions",
          title: "Subscriptions, renewals and cancellation",
          body: (
            <ul>
              <li>Plans renew automatically each month or year until cancelled.</li>
              <li>You can cancel at any time; access continues until the end of the period you have paid for.</li>
              <li>If a renewal payment fails we will email you and allow a grace period (currently 7 days) before access is paused.</li>
            </ul>
          ),
        },
        {
          id: "refunds",
          title: "Refunds and your cancellation rights",
          body: <p>[Statutory cancellation rights for digital content under the Consumer Contracts Regulations to be drafted with legal advice.] If a refund is approved, access to the refunded item is removed immediately.</p>,
        },
        {
          id: "use",
          title: "Acceptable use",
          body: <p>Content is for your family&apos;s personal use. Please do not share accounts, redistribute videos or workbooks, or attempt to access other families&apos; data.</p>,
        },
        { id: "changes", title: "Changes to these terms", body: <p>We will tell you about important changes by email. Your consent record shows which version you accepted and when.</p> },
        { id: "contact", title: "Contact", body: <p>{siteConfig.supportEmail} (placeholder).</p> },
      ]}
    />
  );
}
