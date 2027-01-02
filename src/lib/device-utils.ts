import type { Device, SpecCategoryId } from "@/types/device";

export const SPEC_CATEGORY_ORDER: SpecCategoryId[] = [
  "display",
  "chipset-ram",
  "camera",
  "battery",
  "os-storage",
  "connectivity",
];

export function formatDimensionsSummary(device: Device): string {
  const { heightMm, widthMm, thicknessMm, weightG } = device.dimensions;
  return `${heightMm} × ${widthMm} × ${thicknessMm} mm · ${weightG.toLocaleString("en-US")} g`;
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
