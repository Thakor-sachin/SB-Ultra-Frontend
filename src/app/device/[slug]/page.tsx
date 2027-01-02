import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronRight, Minus } from "lucide-react";
import {
  formatDeviceWeight,
  formatDimensionsSummary,
  getAllDeviceSlugs,
  getDeviceBySlug,
  getDevicePriceParts,
  getRelatedDevices,
} from "@/lib/devices";
import { getSiteUrl, SITE_CONFIG } from "@/lib/site";
import { SpecCardExperience } from "@/components/SpecCardExperience";
import { AffiliateLinksBar } from "@/components/AffiliateLinks";
import { DeviceSilhouette } from "@/components/DeviceSilhouette";

interface DevicePageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = true;
export const revalidate = 60;

export async function generateStaticParams() {
  const slugs = await getAllDeviceSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: DevicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const device = await getDeviceBySlug(slug);

  if (!device) {
    return {
      title: "Device Not Found",
    };
  }

  const title = `${device.brand} ${device.name} Specs — Display, Chipset, Battery & Price`;
  const description = `${device.brand} ${device.name} full hardware specifications: ${device.highlights.display}, ${device.highlights["chipset-ram"]}, ${device.highlights.battery}, ${device.dimensions.thicknessMm} mm, ${formatDeviceWeight(device.dimensions.weightG, device.category)}.`;
  const canonicalUrl = `/device/${device.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      url: `${getSiteUrl()}${canonicalUrl}`,
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      siteName: SITE_CONFIG.name,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function DeviceDetailPage({ params }: DevicePageProps) {
  const { slug } = await params;
  const device = await getDeviceBySlug(slug);

  if (!device) {
    notFound();
  }

  const relatedDevices = await getRelatedDevices(device, 3);
  const categoryLabel =
    device.category === "laptop" ? "Laptops" : "Smartphones";
  const canonicalUrl = `${getSiteUrl()}/device/${device.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${device.brand} ${device.name}`,
    brand: {
      "@type": "Brand",
      name: device.brand,
    },
    category: device.category === "laptop" ? "Laptop" : "Smartphone",
    description: device.overview,
    url: canonicalUrl,
    releaseDate: device.releaseDate,
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: device.startingPriceUsd,
      availability: "https://schema.org/InStock",
      url: canonicalUrl,
    },
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Structured Data (safe JSON serialization) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-[#64748b]">
        <Link href="/" className="hover:text-[#0f172a]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#cbd5e1]" aria-hidden="true" />
        <Link
          href={`/?category=${device.category}#catalog`}
          className="hover:text-[#0f172a]"
        >
          {categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#cbd5e1]" aria-hidden="true" />
        <span className="truncate text-[#0f172a] font-semibold">
          {device.brand} {device.name}
        </span>
      </nav>

      {/* Studio hero + interactive 2-column spec grid */}
      <SpecCardExperience device={device} />

      {/* Affiliate check-price strip */}
      <AffiliateLinksBar
        links={device.affiliateLinks}
        deviceName={`${device.brand} ${device.name}`}
      />

      {/* Original Editorial Overview (helps avoid thin-content rejections) */}
      <section
        aria-labelledby="editorial-overview-heading"
        className="rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-7"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
          Editorial Overview
        </p>
        <h2
          id="editorial-overview-heading"
          className="mt-1 font-display text-xl font-bold text-[#0f172a] sm:text-2xl"
        >
          {device.brand} {device.name} at a glance
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#334155] sm:text-[15px]">
          {device.overview}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Hardware Strengths
            </h3>
            <ul className="mt-3 space-y-2">
              {device.pros.map((pro) => (
                <li key={pro} className="flex items-start gap-2 text-sm text-[#1e293b]">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Trade-offs to Consider
            </h3>
            <ul className="mt-3 space-y-2">
              {device.cons.map((con) => (
                <li key={con} className="flex items-start gap-2 text-sm text-[#334155]">
                  <Minus
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Related Devices */}
      {relatedDevices.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="related-heading"
              className="font-display text-xl font-bold text-[#0f172a]"
            >
              More Hardware Specs
            </h2>
            <Link
              href="/#catalog"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#2563eb] hover:text-[#1d4ed8]"
            >
              <span>Browse all</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedDevices.map((item) => {
              const price = getDevicePriceParts(
                item.startingPriceInr,
                item.startingPriceUsd
              );

              return (
                <Link
                  key={item.id}
                  href={`/device/${item.slug}`}
                  className="group rounded-2xl border border-[#e2e8f0] bg-white p-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-lg hover:shadow-blue-500/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
                >
                  <DeviceSilhouette device={item} compact />
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb]">
                      {item.brand}
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="font-display text-sm font-bold text-[#0f172a]">
                        {price.primary}
                      </span>
                      {price.secondary && (
                        <span className="ml-1 text-[11px] font-medium text-[#64748b]">
                          {price.secondary}
                        </span>
                      )}
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-bold text-[#0f172a] transition-colors group-hover:text-[#2563eb]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#64748b] tabular-nums">
                    {formatDimensionsSummary(item)}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
