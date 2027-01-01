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
  if (typeof amount !== "number") return null;
  return `₹${amount.toLocaleString("en-IN")}`;
}
