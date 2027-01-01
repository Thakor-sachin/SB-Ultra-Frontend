import { Suspense } from "react";
import { getAllDevices, getFeaturedDevice } from "@/lib/devices";
import { SpecCardExperience } from "@/components/SpecCardExperience";
import { CatalogExplorer } from "@/components/CatalogExplorer";

export const revalidate = 60;

export default async function HomePage() {
  const [featuredDevice, allDevices] = await Promise.all([
    getFeaturedDevice(),
    getAllDevices(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Studio-grade featured spec-card hero + interactive 2-col spec grid */}
      {featuredDevice && (
        <SpecCardExperience
          device={featuredDevice}
          eyebrow="Featured Spec Sheet"
          showDetailLink
        />
      )}

      {/* Brief editorial overview strip (prevents thin content & sets tone) */}
      <section
        aria-label="About SB Ultra specifications"
        className="rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-6"
      >
        <div className="grid gap-4 md:grid-cols-12 md:items-center">
          <div className="md:col-span-8 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
              Editorial Standard
            </p>
            <h2 className="font-display text-lg font-bold text-[#0f172a]">
              Pure hardware specifications, formatted for fast global comparison
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              Every SB Ultra sheet organizes core hardware into six standard
              categories — Display, Chipset &amp; RAM, Camera, Battery, OS &amp;
              Storage, and Connectivity — using consistent metric units (mm, g,
              mAh, Wh, inches, W, MP) alongside concise original context.
            </p>
          </div>
          <div className="md:col-span-4 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-2 py-3">
              <p className="font-display text-lg font-extrabold text-[#0f172a] tabular-nums">
                {allDevices.length}
              </p>
              <p className="text-[11px] font-medium text-[#64748b]">Devices</p>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-2 py-3">
              <p className="font-display text-lg font-extrabold text-[#0f172a] tabular-nums">
                6
              </p>
              <p className="text-[11px] font-medium text-[#64748b]">Core Pillars</p>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-2 py-3">
              <p className="font-display text-lg font-extrabold text-[#2563eb]">
                SI
              </p>
              <p className="text-[11px] font-medium text-[#64748b]">Metric Units</p>
            </div>
          </div>
        </div>
      </section>

      {/* Live Search & Category Catalog */}
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-8 text-sm text-[#64748b]">
            Loading hardware catalog...
          </div>
        }
      >
        <CatalogExplorer devices={allDevices} />
      </Suspense>
    </div>
  );
}
