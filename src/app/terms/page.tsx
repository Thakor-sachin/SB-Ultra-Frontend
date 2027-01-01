import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and conditions governing the use of SB Ultra hardware specification pages and external links.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
        Legal
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
        Terms &amp; Conditions
      </h1>
      <p className="mt-2 text-xs text-[#64748b]">
        Last updated: {SITE_CONFIG.lastUpdated}
      </p>

      <div className="mt-8 space-y-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 text-sm leading-relaxed text-[#334155] sm:p-8">
        <p>
          By accessing and using <strong>{SITE_CONFIG.name}</strong> (
          {SITE_CONFIG.domain}), you agree to be bound by these Terms &amp;
          Conditions. If you do not agree, please discontinue use of the site.
        </p>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            1. Specification accuracy
          </h2>
          <p>
            We strive to keep all hardware specifications, dimensions, prices,
            and overviews accurate and up to date. However, manufacturers may
            revise regional SKUs, firmware features, or pricing without notice.
            Specifications are provided &ldquo;as is&rdquo; for informational
            purposes — always confirm final configurations with the retailer or
            manufacturer before purchasing.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            2. Intellectual property
          </h2>
          <p>
            Original site design, layout, structured compilation, and editorial
            overviews are the property of SB Ultra. All product names, brands,
            and trademarks belong to their respective owners and are used purely
            for factual identification.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            3. Third-party links &amp; disclosures
          </h2>
          <p>
            Our pages may include links to external websites, including retail
            affiliate partners such as Amazon and Flipkart. SB Ultra does not
            control and is not responsible for third-party content, pricing,
            shipping, or warranty terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            4. Limitation of liability
          </h2>
          <p>
            To the fullest extent permitted by law, SB Ultra shall not be liable
            for any direct, indirect, or incidental damages arising from your
            reliance on hardware data or external links on this site.
          </p>
        </section>

        <p className="border-t border-[#e2e8f0] pt-4 text-xs text-[#64748b]">
          Questions about these terms can be sent via our{" "}
          <Link href="/contact" className="font-semibold text-[#2563eb] hover:underline">
            Contact page
          </Link>
          .
        </p>
      </div>
    </article>
  );
}
