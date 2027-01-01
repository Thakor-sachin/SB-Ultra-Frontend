import type { Metadata } from "next";
import { Mail, MessageSquareWarning, Building2 } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the SB Ultra editorial team for specification corrections, device requests, or partnership inquiries.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
        Contact
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
        Reach the SB Ultra team
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-[15px]">
        We welcome verified spec corrections, requests for upcoming smartphones
        or laptops, privacy inquiries, and advertising questions.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0f172a]">
            Editorial Email
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            General questions, press releases, and privacy requests.
          </p>
          <a
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            className="mt-3 inline-block text-sm font-semibold text-[#2563eb] hover:underline"
          >
            {SITE_CONFIG.contactEmail}
          </a>
        </div>

        <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
            <MessageSquareWarning className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0f172a]">
            Spec Corrections
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Include the device name, regional SKU, and an official manufacturer
            link so we can verify updates quickly.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-[#e2e8f0] bg-white p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0f172a]">
              Response Time
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Our team aims to respond to editorial and correction emails within
              2–3 business days. Please note that SB Ultra does not provide
              individual retail warranty support or sell hardware directly.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
