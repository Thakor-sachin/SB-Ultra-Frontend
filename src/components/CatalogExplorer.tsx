"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { formatDimensionsSummary, formatUsdPrice } from "@/lib/device-utils";
import { DeviceSilhouette } from "@/components/DeviceSilhouette";
import type { Device, DeviceCategory } from "@/types/device";

interface CatalogExplorerProps {
  devices: Device[];
}

type CategoryFilter = "all" | DeviceCategory;

const FILTER_OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "smartphone", label: "Smartphones" },
  { value: "laptop", label: "Laptops" },
];

export function CatalogExplorer({ devices }: CatalogExplorerProps) {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("category");
  const parsedParam: CategoryFilter =
    initialParam === "smartphone" || initialParam === "laptop"
      ? initialParam
      : "all";

  const [category, setCategory] = useState<CategoryFilter>(parsedParam);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setCategory(parsedParam);
  }, [parsedParam]);

  const filteredDevices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((device) => {
      if (category !== "all" && device.category !== category) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        device.name,
        device.brand,
        device.category,
        device.tagline,
        ...Object.values(device.highlights),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [devices, category, query]);

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-heading"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-4 border-b border-[#e2e8f0] pb-5 md:flex-row md:items-end md:justify-between">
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

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Category filters */}
          <div
            role="group"
            aria-label="Filter devices by category"
            className="inline-flex rounded-full border border-[#e2e8f0] bg-white p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = category === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCategory(option.value)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#2563eb] text-white"
                      : "text-[#475569] hover:text-[#0f172a]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Live search input */}
          <div className="relative w-full sm:w-64">
            <label htmlFor="catalog-search" className="sr-only">
              Search smartphones and laptops
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search model, chip, 120 Hz..."
              className="w-full rounded-full border border-[#e2e8f0] bg-white py-2 pl-9 pr-8 text-sm text-[#0f172a] placeholder:text-[#94a3b8] transition-colors focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs font-medium text-[#64748b] tabular-nums" aria-live="polite">
        Showing {filteredDevices.length}{" "}
        {filteredDevices.length === 1 ? "device" : "devices"}
      </p>

      {filteredDevices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-10 text-center">
          <p className="font-display text-base font-bold text-[#0f172a]">
            No matching devices found
          </p>
          <p className="mt-1 text-sm text-[#64748b]">
            Try clearing your search or switching back to All categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="mt-4 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDevices.map((device) => (
            <Link
              key={device.id}
              href={`/device/${device.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white p-4 transition-colors hover:border-[#2563eb]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
            >
              <DeviceSilhouette device={device} compact />

              <div className="mt-4 flex flex-1 flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb]">
                    {device.brand} · {device.category === "laptop" ? "Laptop" : "Smartphone"}
                  </span>
                  <span className="font-display text-sm font-bold text-[#0f172a] tabular-nums">
                    {formatUsdPrice(device.startingPriceUsd)}
                  </span>
                </div>

                <h3 className="mt-1 font-display text-lg font-bold text-[#0f172a] transition-colors group-hover:text-[#2563eb]">
                  {device.name}
                </h3>

                <p className="mt-1 text-xs text-[#64748b] tabular-nums">
                  {formatDimensionsSummary(device)}
                </p>

                <dl className="mt-3 space-y-1.5 border-t border-[#f1f5f9] pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#64748b]">Display</dt>
                    <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                      {device.highlights.display}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#64748b]">Chip</dt>
                    <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                      {device.highlights["chipset-ram"]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#64748b]">Battery</dt>
                    <dd className="truncate font-medium text-[#0f172a] tabular-nums">
                      {device.highlights.battery}
                    </dd>
                  </div>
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
          ))}
        </div>
      )}
    </section>
  );
}
