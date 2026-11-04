import type { Metadata } from "next";
import { Mail, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/marketing/contact-form";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { Blob } from "@/components/marketing/mockups";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Questions about plans, 11+ mocks or your account? Contact the ${siteConfig.name} team. We usually reply within one working day.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <section className="relative overflow-hidden pb-24 pt-12 sm:pt-20">
      <Blob variant={1} color="var(--primary-soft)" className="absolute -left-40 bottom-0 w-[30rem]" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Contact</p>
          <h1 className="mt-3 font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-6xl">
            Ask us <span className="italic text-coral-text">anything</span>.
          </h1>
          <p className="mt-5 max-w-md text-lg text-slate">Real people, usually within one working day. Already a member? You can also raise a request from Help &amp; Support in your parent account.</p>
          <dl className="mt-10 space-y-6 border-t border-ink/15 pt-6">
            <div className="flex gap-3">
              <Mail className="mt-0.5 size-5 text-primary" aria-hidden />
              <div>
                <dt className="font-semibold text-ink">Email</dt>
                <dd className="text-slate">
                  <a className="underline underline-offset-4 hover:text-primary" href={`mailto:${siteConfig.supportEmail}`}>
                    {siteConfig.supportEmail}
                  </a>
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 size-5 text-mint-text" aria-hidden />
              <div>
                <dt className="font-semibold text-ink">Safeguarding concern</dt>
                <dd className="text-slate">
                  <a className="underline underline-offset-4 hover:text-primary" href={`mailto:${siteConfig.safeguardingContact}`}>
                    {siteConfig.safeguardingContact}
                  </a>
                </dd>
              </div>
            </div>
          </dl>
        </div>
        <div className="lg:pt-6">
          <ContactForm />
        </div>
      </div>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])} />
    </section>
  );
}
