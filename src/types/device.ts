export type DeviceCategory = "smartphone" | "laptop";

export type ReleaseStatus = "released" | "upcoming" | "rumored" | "discontinued";

export type RegionVariant = "India" | "Global" | "SKU Varies" | (string & {});

export type SpecCategoryId =
  | "display"
  | "chipset-ram"
  | "camera"
  | "battery"
  | "os-storage"
  | "connectivity";

export interface SpecEntry {
  label: string;
  value: string;
}

export interface SpecSection {
  id: SpecCategoryId;
  title: string;
  summary: string;
  specs: SpecEntry[];
}

export interface AffiliateLinks {
  amazonUrl?: string;
  flipkartUrl?: string;
}

export interface DeviceDimensions {
  heightMm: number;
  widthMm: number;
  thicknessMm: number;
  weightG: number;
}

export interface Device {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: DeviceCategory;
  releaseStatus?: ReleaseStatus;
  releaseDate: string;
  startingPriceUsd: number;
  startingPriceInr?: number;
  region_variant?: RegionVariant;
  sku_note?: string | null;
  featured: boolean;
  tagline: string;
  /** Optional spec-card hero image (Supabase Storage URL or local /images path). */
  imageUrl?: string;
  /** Optional additional gallery image URLs for the multi-image carousel. */
  imageUrls?: string[];
  /** Short original editorial overview to avoid thin content & support AdSense eligibility. */
  overview: string;
  /** Accent tint used purely for the studio hardware silhouette card visual. */
  finishName: string;
  finishHex: string;
  dimensions: DeviceDimensions;
  highlights: Record<SpecCategoryId, string>;
  sections: Record<SpecCategoryId, SpecSection>;
  pros: string[];
  cons: string[];
  affiliateLinks?: AffiliateLinks;
  updatedAt: string;
}

export type DeviceInput = Omit<Device, "id" | "updatedAt"> & {
  id?: string;
};

export interface DeviceFilterOptions {
  category?: DeviceCategory | "all";
  query?: string;
  featuredOnly?: boolean;
}

/**
 * Abstraction interface for the catalog repository.
 * Uses Supabase when .env.local keys are configured and falls back seamlessly
 * to local JSON (data/devices.json) during local frontend testing.
 */
export interface DeviceRepository {
  getAllDevices(filters?: DeviceFilterOptions): Promise<Device[]>;
  getDeviceBySlug(slug: string): Promise<Device | null>;
  getDeviceById(id: string): Promise<Device | null>;
  getFeaturedDevice(): Promise<Device | null>;
  getAllSlugs(): Promise<string[]>;
  getRelatedDevices(device: Device, limit?: number): Promise<Device[]>;
}
