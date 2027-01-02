"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, Info, Ruler, Scale } from "lucide-react";
import {
  SPEC_CATEGORY_ORDER,
  formatDeviceWeight,
  getDevicePriceParts,
  getRegionVariantMeta,
} from "@/lib/device-utils";
import { getSpecCategoryMeta } from "@/lib/spec-categories";
import { DeviceSilhouette } from "@/components/DeviceSilhouette";
import { SpecCategoryIcon } from "@/components/SpecCategoryIcon";
import type { Device, SpecCategoryId } from "@/types/device";

interface SpecCardExperienceProps {
  device: Device;
  /** When true (on the home page), show a link to the dedicated full device SEO page. */
  showDetailLink?: boolean;
  /** Optional eyebrow label above the title. */
  eyebrow?: string;
  /** Use "h2" when embedded beneath another page H1 (e.g. home page featured spotlight). */
  headingLevel?: "h1" | "h2";
}

/**
 * Awaits programmatic smooth scrolling using Scroll method Promises where supported,
 * with a faithful scrollend + idle-timeout fallback for browsers that return undefined.
 */
function scrollIntoViewAsync(
  element: HTMLElement,
  options: ScrollIntoViewOptions
): Promise<void> {
  const result = element.scrollIntoView(options) as unknown;

  if (result instanceof Promise) {
    return result;
  }

  return new Promise((resolve) => {
    let timeoutId: ReturnType<typeof setTimeout>;

    const finish = () => {
      clearTimeout(timeoutId);
      window.removeEventListener("scrollend", finish);
      window.removeEventListener("scroll", onScroll);
      resolve();
    };

    const onScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(finish, 110);
    };

    window.addEventListener("scrollend", finish, { once: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    timeoutId = setTimeout(finish, 110);
  });
}

export function SpecCardExperience({
  device,
  showDetailLink = false,
  eyebrow,
  headingLevel = "h1",
}: SpecCardExperienceProps) {
  const TitleTag = headingLevel;
  const [highlightedId, setHighlightedId] = useState<SpecCategoryId | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const scrollOpIdRef = useRef(0);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const handleSpecClick = useCallback(
    async (
      event: React.MouseEvent<HTMLAnchorElement>,
      categoryId: SpecCategoryId
    ) => {
      event.preventDefault();
      const targetId = `spec-${categoryId}`;
      const sectionEl = document.getElementById(targetId);
      if (!sectionEl) return;

      const opId = ++scrollOpIdRef.current;
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
      setHighlightedId(null);

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      await scrollIntoViewAsync(sectionEl, {
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });

      // Ignore superseded scrolls if the user clicked another row rapidly.
      if (opId !== scrollOpIdRef.current) return;

      setHighlightedId(categoryId);
      const sectionTitle = getSpecCategoryMeta(categoryId, device.category).label;
      setAnnouncement(`Jumped to ${sectionTitle} specifications for ${device.name}.`);

      const headingEl = sectionEl.querySelector<HTMLElement>("h3");
      headingEl?.focus({ preventScroll: true });

      clearTimerRef.current = setTimeout(() => {
        if (opId === scrollOpIdRef.current) {
          setHighlightedId(null);
        }
      }, 2400);
    },
    [device.name, device.category]
  );

  const price = getDevicePriceParts(
    device.startingPriceInr,
    device.startingPriceUsd
  );
  const variantMeta = getRegionVariantMeta(device.region_variant);
  const skuNote = device.sku_note?.trim() || null;
  const releaseFormatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date(device.releaseDate));

  return (
    <div className="space-y-8">
      {/* Screen-reader live region for scroll completion updates */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Studio-grade spec-card hero */}
      <section
        aria-labelledby="hero-device-title"
        className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
      >
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8 lg:p-8">
          {/* Left: Studio visual */}
          <div className="lg:col-span-4 flex min-h-0 min-w-0 flex-col">
            <DeviceSilhouette device={device} />
          </div>

          {/* Right: Header + 6 interactive spec rows */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#2563eb]">
                    {eyebrow ?? (device.category === "laptop" ? "Laptop" : "Smartphone")}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${variantMeta.badgeClass}`}
                  >
                    {variantMeta.label}
                  </span>
                  <span className="text-xs font-medium text-[#64748b] tabular-nums">
                    Released {releaseFormatted}
                  </span>
                </div>

                <div className="text-right tabular-nums">
                  <span className="font-display text-lg font-bold text-[#0f172a]">
                    {price.primary}
                  </span>
                  {price.secondary && (
                    <span className="ml-2 text-xs font-medium text-[#64748b]">
                      {price.secondary}
                    </span>
                  )}
                </div>
              </div>

              <TitleTag
                id="hero-device-title"
                className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl"
              >
                <span className="text-[#475569] font-semibold">{device.brand}</span>{" "}
                {device.name}
              </TitleTag>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-[15px]">
                {device.tagline}
              </p>

              {skuNote && (
                <p
                  role="note"
                  className="mt-3 inline-flex max-w-2xl items-start gap-2 rounded-lg border border-slate-200/80 bg-[#f8fafc] px-3 py-1.5 text-xs leading-snug text-[#475569]"
                >
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <span>{skuNote}</span>
                </p>
              )}

              {/* Quick physical units bar */}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-[#475569] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Ruler className="h-3.5 w-3.5 text-[#64748b]" aria-hidden="true" />
                  {device.dimensions.heightMm} × {device.dimensions.widthMm} ×{" "}
                  {device.dimensions.thicknessMm} mm
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-[#64748b]" aria-hidden="true" />
                  {formatDeviceWeight(device.dimensions.weightG, device.category)}
                </span>
              </div>
            </div>

            {/* 6 interactive clickable spec rows */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                  Key Hardware — Click any row to jump to full specs
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SPEC_CATEGORY_ORDER.map((categoryId) => {
                  const meta = getSpecCategoryMeta(categoryId, device.category);
                  return (
                    <a
                      key={categoryId}
                      href={`#spec-${categoryId}`}
                      onClick={(e) => handleSpecClick(e, categoryId)}
                      className="group flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 transition-colors hover:border-[#2563eb]/50 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
                    >
                      <SpecCategoryIcon
                        categoryId={categoryId}
                        deviceCategory={device.category}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                          {meta.label}
                        </p>
                        <p className="truncate text-sm font-semibold text-[#0f172a] tabular-nums">
                          {device.highlights[categoryId]}
                        </p>
                      </div>
                      <ArrowDownRight
                        className="h-4 w-4 shrink-0 text-[#94a3b8] transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-[#2563eb]"
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </div>
            </div>

            {showDetailLink && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] pt-4">
                <p className="text-xs text-[#64748b]">
                  Verified against official manufacturer specifications.
                </p>
                <Link
                  href={`/device/${device.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563eb] transition-colors hover:text-[#1d4ed8]"
                >
                  <span>Open full spec page</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Detailed 2-column specification grid */}
      <section aria-labelledby="detailed-specs-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="detailed-specs-heading"
              className="font-display text-xl font-bold tracking-tight text-[#0f172a] sm:text-2xl"
            >
              Full Specifications
            </h2>
            <p className="text-sm text-[#64748b]">
              Structured hardware breakdown in global metric units.
            </p>
          </div>
          <p className="text-xs text-[#64748b] tabular-nums">
            Last updated {device.updatedAt}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-6">
          {SPEC_CATEGORY_ORDER.map((categoryId) => {
            const section = device.sections[categoryId];
            const meta = getSpecCategoryMeta(categoryId, device.category);
            const isHighlighted = highlightedId === categoryId;

            return (
              <article
                key={categoryId}
                id={`spec-${categoryId}`}
                className={`scroll-mt-24 rounded-2xl border bg-white p-5 transition-colors sm:p-6 ${
                  isHighlighted
                    ? "spec-section-highlighted"
                    : "border-[#e2e8f0] hover:border-[#cbd5e1]"
                }`}
              >
                <div className="flex items-start gap-3 border-b border-[#e2e8f0] pb-4">
                  <SpecCategoryIcon
                    categoryId={categoryId}
                    deviceCategory={device.category}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h3
                      tabIndex={-1}
                      className="font-display text-lg font-bold text-[#0f172a] focus:outline-none"
                    >
                      {meta.label}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748b]">
                      {section.summary}
                    </p>
                  </div>
                </div>

                <dl className="mt-2 divide-y divide-[#f1f5f9]">
                  {section.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-12 sm:gap-3"
                    >
                      <dt className="text-xs font-medium text-[#64748b] sm:col-span-5">
                        {spec.label}
                      </dt>
                      <dd className="text-sm font-medium text-[#0f172a] tabular-nums sm:col-span-7">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
