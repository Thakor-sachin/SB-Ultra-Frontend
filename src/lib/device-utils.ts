import type { Device, DeviceCategory, SpecCategoryId } from "@/types/device";

export const SPEC_CATEGORY_ORDER: SpecCategoryId[] = [
  "display",
  "chipset-ram",
  "camera",
  "battery",
  "os-storage",
  "connectivity",
];

/**
 * Formats device weight cleanly:
 * - Smartphones always display in grams (e.g. "227 g").
 * - Laptops >= 1000 g display in kilograms (e.g. "1.45 kg").
 * - String inputs that already include "kg" are preserved as entered.
 */
export function formatDeviceWeight(
  weight: number | string,
  category: DeviceCategory = "smartphone"
): string {
  if (typeof weight === "string") {
    const trimmed = weight.trim();
    if (!trimmed) return "—";
    if (/\bkg\b/i.test(trimmed)) return trimmed;
    const numeric = Number(trimmed.replace(/[^\d.]/g, ""));
    if (!Number.isFinite(numeric)) return trimmed;
    return formatDeviceWeight(numeric, category);
  }

  if (!Number.isFinite(weight)) return "—";
  if (category === "laptop" && weight >= 1000) {
    const kg = Number((weight / 1000).toFixed(2));
    return `${kg} kg`;
  }
  return `${weight.toLocaleString("en-US")} g`;
}

export function formatDimensionsSummary(device: Device): string {
  const { heightMm, widthMm, thicknessMm, weightG } = device.dimensions;
  return `${heightMm} × ${widthMm} × ${thicknessMm} mm · ${formatDeviceWeight(
    weightG,
    device.category
  )}`;
}

export function formatUsdPrice(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

export function formatInrPrice(amount?: number): string | null {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return null;
  return `₹${amount.toLocaleString("en-IN")}`;
}

export interface DevicePriceDisplay {
  primary: string;
  secondary: string | null;
}

/**
 * Formats device pricing with INR as primary and USD secondary in parentheses:
 * e.g. "₹1,34,999" and "($1,599)". Gracefully falls back when only one exists.
 */
export function getDevicePriceParts(
  priceInr?: number | null,
  priceUsd?: number | null
): DevicePriceDisplay {
  const inr =
    typeof priceInr === "number" && Number.isFinite(priceInr) && priceInr > 0
      ? formatInrPrice(priceInr)
      : null;
  const usd =
    typeof priceUsd === "number" && Number.isFinite(priceUsd) && priceUsd > 0
      ? formatUsdPrice(priceUsd)
      : null;

  if (inr && usd) {
    return { primary: inr, secondary: `(${usd})` };
  }
  if (inr) {
    return { primary: inr, secondary: null };
  }
  if (usd) {
    return { primary: usd, secondary: null };
  }
  return { primary: "—", secondary: null };
}

export function formatDevicePrice(
  priceInr?: number | null,
  priceUsd?: number | null
): string {
  const { primary, secondary } = getDevicePriceParts(priceInr, priceUsd);
  return secondary ? `${primary} ${secondary}` : primary;
}

export interface RegionVariantMeta {
  value: string;
  label: string;
  badgeClass: string;
}

export function getRegionVariantMeta(variant?: string | null): RegionVariantMeta {
  const normalized = (variant ?? "India").trim() || "India";

  if (normalized === "India") {
    return {
      value: "India",
      label: "India Variant",
      badgeClass: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80",
    };
  }
  if (normalized === "Global") {
    return {
      value: "Global",
      label: "Global Variant",
      badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80",
    };
  }
  if (normalized === "SKU Varies") {
    return {
      value: "SKU Varies",
      label: "SKU Varies",
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    };
  }

  return {
    value: normalized,
    label: normalized,
    badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  };
}
