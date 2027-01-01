import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How SB Ultra handles visitor privacy, cookies, analytics, affiliate links, and Google AdSense advertising disclosures.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
        Legal
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs text-[#64748b]">
        Last updated: {SITE_CONFIG.lastUpdated}
      </p>

      <div className="mt-8 space-y-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 text-sm leading-relaxed text-[#334155] sm:p-8">
        <p>
          At <strong>{SITE_CONFIG.name}</strong> ({SITE_CONFIG.domain}), we
          respect your privacy. This policy explains what information may be
          collected when you visit our website and how it is used.
        </p>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            1. Information we collect
          </h2>
          <p>
            You can browse hardware specifications on SB Ultra without creating
            an account. Standard server logs (such as anonymized IP address,
            browser type, referring page, and timestamp) may be recorded by our
            hosting provider to keep the service reliable and secure. If you
            email us directly, we only use your message and email address to
            respond to your inquiry.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            2. Cookies &amp; Google AdSense
          </h2>
          <p>
            Third-party vendors, including Google, may use cookies to serve ads
            based on a visitor&apos;s prior visits to this website or other
            websites. Google&apos;s use of advertising cookies enables it and
            its partners to serve ads to users based on their visit to SB Ultra
            and/or other sites on the Internet.
          </p>
          <p>
            Users may opt out of personalized advertising by visiting Google Ads
            Settings or{" "}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#2563eb] hover:underline"
            >
              aboutads.info
            </a>
            . You can also control or disable cookies through your browser
            preferences.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            3. Affiliate links
          </h2>
          <p>
            SB Ultra participates in retail affiliate programs such as Amazon
            and Flipkart. Clicking an outbound retailer link may place a
            referral cookie on that retailer&apos;s domain to attribute
            qualifying purchases. These programs operate under each
            retailer&apos;s own privacy policy.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            4. Contact regarding privacy
          </h2>
          <p>
            If you have questions about this policy or wish to exercise your
            data protection rights (including GDPR or CCPA requests), please
            contact us at{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#2563eb] hover:underline"
            >
              {SITE_CONFIG.contactEmail}
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
