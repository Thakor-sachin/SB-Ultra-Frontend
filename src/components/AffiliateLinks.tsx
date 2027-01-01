import { ExternalLink } from "lucide-react";
import type { AffiliateLinks } from "@/types/device";

interface AffiliateLinksBarProps {
  links?: AffiliateLinks;
  deviceName: string;
}

export function AffiliateLinksBar({
  links,
  deviceName,
}: AffiliateLinksBarProps) {
  if (!links?.amazonUrl && !links?.flipkartUrl) {
    return null;
  }

  return (
    <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748b]">
            Check Current Price
          </p>
          <p className="mt-0.5 text-sm text-[#475569]">
            Affiliate links for {deviceName}. Commissions support independent spec sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {links.amazonUrl && (
            <a
              href={links.amazonUrl}
              target="_blank"
              rel="noopener noreferrer nofollow sponsored"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
            >
              <span>Amazon</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          {links.flipkartUrl && (
            <a
              href={links.flipkartUrl}
              target="_blank"
              rel="noopener noreferrer nofollow sponsored"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2 text-sm font-semibold text-[#0f172a] transition-colors hover:border-[#cbd5e1] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
            >
              <span>Flipkart</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#64748b]" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
