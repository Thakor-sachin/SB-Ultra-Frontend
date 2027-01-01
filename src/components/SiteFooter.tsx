import Link from "next/link";
import { BrandWordmark } from "@/components/BrandWordmark";
import { LEGAL_LINKS, SITE_CONFIG } from "@/lib/site";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#e2e8f0] bg-white pb-20 md:pb-0">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <BrandWordmark size="md" />
            <p className="max-w-sm text-sm leading-relaxed text-[#475569]">
              {SITE_CONFIG.tagline} Pure hardware data in globally readable
              metric units (mm, g, mAh, Wh, W, MP) paired with concise
              editorial overviews.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748b]">
              Catalog
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/#catalog"
                  className="text-[#475569] transition-colors hover:text-[#2563eb]"
                >
                  All Devices
                </Link>
              </li>
              <li>
                <Link
                  href="/?category=smartphone#catalog"
                  className="text-[#475569] transition-colors hover:text-[#2563eb]"
                >
                  Smartphones
                </Link>
              </li>
              <li>
                <Link
                  href="/?category=laptop#catalog"
                  className="text-[#475569] transition-colors hover:text-[#2563eb]"
                >
                  Laptops
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748b]">
              Trust &amp; Legal
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#475569] transition-colors hover:text-[#2563eb]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#e2e8f0] pt-6 text-xs text-[#64748b] sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {SITE_CONFIG.name} ({SITE_CONFIG.domain.replace("https://", "")}). All rights reserved.
          </p>
          <p>
            Specifications are verified from manufacturer disclosures. Some
            retailer links may earn an affiliate commission at no extra cost.
          </p>
        </div>
      </div>
    </footer>
  );
}
