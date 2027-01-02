"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  formatDimensionsSummary,
  getDevicePriceParts,
  getRegionVariantMeta,
} from "@/lib/device-utils";
import { DeviceSilhouette } from "@/components/DeviceSilhouette";
import { useCatalogSearch } from "@/components/CatalogSearchProvider";
import type { Device } from "@/types/device";

interface CatalogExplorerProps {
  devices: Device[];
}

export function CatalogExplorer({ devices }: CatalogExplorerProps) {
  const { category, query, clearFilters } = useCatalogSearch();

  const filteredDevices = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    return devices.filter((device) => {
      if (category !== "all" && device.category !== category) {
        return false;
      }
      if (tokens.length === 0) return true;

      const haystack = [
        device.name,
        device.brand,
        device.category,
        device.tagline,
        device.highlights.display,
        device.highlights["chipset-ram"],
        device.highlights.camera,
        device.highlights.battery,
        device.highlights["os-storage"],
        device.highlights.connectivity,
      ]
        .join(" ")
        .toLowerCase();

      return tokens.every((token) => haystack.includes(token));
    });
  }, [devices, category, query]);

  const hasActiveFilters = category !== "all" || query.trim().length > 0;
  const headingSuffix =
    category === "smartphone"
      ? "smartphones"
      : category === "laptop"
      ? "laptops"
      : filteredDevices.length === 1
      ? "device"
      : "devices";

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-heading"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-2 border-b border-[#e2e8f0] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="catalog-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#0f172a]"
          >
            Hardware Catalog
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            Filter smartphones and laptops by brand, chipset, display, or battery specs.
          </p>
        </div>

        <p
          className="shrink-0 text-xs font-medium text-[#64748b] tabular-nums"
          aria-live="polite"
        >
          Showing {filteredDevices.length}{" "}
          {category !== "all" && filteredDevices.length === 1
            ? category
            : headingSuffix}
          {query.trim() ? ` for “${query.trim()}”` : ""}
        </p>
      </div>

      {filteredDevices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-10 text-center">
          <p className="font-display text-base font-bold text-[#0f172a]">
            No matching devices found
          </p>
          <p className="mt-1 text-sm text-[#64748b]">
            Try clearing your search or switching back to all categories in the top bar.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => clearFilters({ syncUrl: true })}
              className="mt-4 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDevices.map((device) => {
            const price = getDevicePriceParts(
              device.startingPriceInr,
              device.startingPriceUsd
            );
            const variantMeta = getRegionVariantMeta(device.region_variant);

            return (
              <Link
                key={device.id}
                href={`/device/${device.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white p-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-lg hover:shadow-blue-500/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
              >
                <DeviceSilhouette device={device} compact />

                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb]">
                      {device.brand} · {device.category === "laptop" ? "Laptop" : "Smartphone"}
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

                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#0f172a] transition-colors group-hover:text-[#2563eb]">
                      {device.name}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${variantMeta.badgeClass}`}
                    >
                      {variantMeta.label}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#64748b] tabular-nums">
                    {formatDimensionsSummary(device)}
                  </p>

                  <dl className="mt-3 space-y-1.5 border-t border-[#f1f5f9] pt-3 text-xs">
                    {device.category === "laptop" ? (
                      <>
                        <div className="flex justify-between gap-2">
                          <dt className="shrink-0 text-[#64748b]">Display</dt>
                          <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                            {device.highlights.display}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="shrink-0 text-[#64748b]">Processor &amp; GPU</dt>
                          <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                            {device.highlights["chipset-ram"]}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="shrink-0 text-[#64748b]">RAM &amp; Storage</dt>
                          <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                            {device.highlights.camera}
                          </dd>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between gap-2">
                          <dt className="shrink-0 text-[#64748b]">Display</dt>
                          <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                            {device.highlights.display}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="shrink-0 text-[#64748b]">Chip</dt>
                          <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                            {device.highlights["chipset-ram"]}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="shrink-0 text-[#64748b]">Battery</dt>
                          <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                            {device.highlights.battery}
                          </dd>
                        </div>
                      </>
                    )}
                  </dl>

                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#2563eb]">
                    <span>View specifications</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
