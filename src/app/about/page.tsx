import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about SB Ultra's editorial philosophy, metric-unit hardware spec sheets, and verification process.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
        About {SITE_CONFIG.name}
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
        No-fluff hardware specifications, built for clarity.
      </h1>

      <div className="mt-8 space-y-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 text-sm leading-relaxed text-[#334155] sm:p-8 sm:text-[15px]">
        <p>
          <strong>SB Ultra</strong> ({SITE_CONFIG.domain}) is an independent,
          specs-first consumer technology reference covering flagship smartphones
          and laptops. We built SB Ultra for readers who want exact hardware
          facts — screen technology, silicon architecture, optical zoom ranges,
          watt-hour and mAh capacities, port bandwidth, and physical weight —
          without marketing filler.
        </p>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0f172a]">
            How we format data
          </h2>
          <p>
            Every device profile is organized into six consistent pillars:
            Display, Chipset &amp; RAM, Camera, Battery, OS &amp; Storage, and
            Connectivity. All measurements use globally readable units (mm, g,
            mAh, Wh, inches, W, MP, Hz, and nits) so readers anywhere in the
            world can compare models side by side accurately.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0f172a]">
            Editorial independence &amp; funding
          </h2>
          <p>
            Device specifications are compiled from official manufacturer data
            sheets and regulatory filings. To keep SB Ultra free to read, select
            pages may display clearly separated advertising (such as Google
            AdSense) and affiliate retailer links (such as Amazon and Flipkart).
            Affiliate partnerships never alter hardware specifications or
            editorial assessments.
          </p>
        </section>

        <p className="border-t border-[#e2e8f0] pt-4 text-xs text-[#64748b]">
          Spot a spec discrepancy? Let us know on our{" "}
          <Link href="/contact" className="font-semibold text-[#2563eb] hover:underline">
            Contact page
          </Link>
          .
        </p>
      </div>
    </article>
  );
}
