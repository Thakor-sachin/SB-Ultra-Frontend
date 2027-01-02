import { cache } from "react";
import { unstable_cache } from "next/cache";
import rawDevices from "../../data/devices.json";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type {
  AffiliateLinks,
  Device,
  DeviceCategory,
  DeviceDimensions,
  DeviceFilterOptions,
  DeviceRepository,
  ReleaseStatus,
  SpecCategoryId,
  SpecSection,
} from "@/types/device";

import {
  SPEC_CATEGORY_ORDER,
  formatDevicePrice,
  formatDeviceWeight,
  formatDimensionsSummary,
  formatInrPrice,
  formatUsdPrice,
  getDevicePriceParts,
  getRegionVariantMeta,
} from "@/lib/device-utils";

export {
  SPEC_CATEGORY_ORDER,
  formatDevicePrice,
  formatDeviceWeight,
  formatDimensionsSummary,
  formatInrPrice,
  formatUsdPrice,
  getDevicePriceParts,
  getRegionVariantMeta,
};

/** Shared Next.js cache tag invalidated on every Admin create/update/delete. */
export const DEVICES_CACHE_TAG = "devices";
const DEVICES_REVALIDATE_SECONDS = 60;

/** Database row shape returned from public.devices in Supabase. */
export interface SupabaseDeviceRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: DeviceCategory;
  release_status: ReleaseStatus;
  release_date: string;
  starting_price_usd: number;
  starting_price_inr: number | null;
  region_variant?: string | null;
  sku_note?: string | null;
  featured: boolean;
  tagline: string;
  image_url: string | null;
  image_urls?: string[] | null;
  overview: string;
  finish_name: string;
  finish_hex: string;
  dimensions: DeviceDimensions;
  highlights: Record<SpecCategoryId, string>;
  sections: Record<SpecCategoryId, SpecSection>;
  pros: string[];
  cons: string[];
  affiliate_links: AffiliateLinks | null;
  updated_at: string;
}

export function mapSupabaseRowToDevice(row: SupabaseDeviceRow): Device {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    category: row.category,
    releaseStatus: row.release_status ?? "released",
    releaseDate: row.release_date,
    startingPriceUsd: row.starting_price_usd,
    startingPriceInr: row.starting_price_inr ?? undefined,
    region_variant: row.region_variant?.trim() || "India",
    sku_note: row.sku_note?.trim() || null,
    featured: row.featured,
    tagline: row.tagline,
    imageUrl: row.image_url ?? undefined,
    imageUrls: Array.isArray(row.image_urls)
      ? row.image_urls.filter(
          (url): url is string => typeof url === "string" && url.trim().length > 0
        )
      : undefined,
    overview: row.overview,
    finishName: row.finish_name,
    finishHex: row.finish_hex,
    dimensions: row.dimensions,
    highlights: row.highlights,
    sections: row.sections,
    pros: Array.isArray(row.pros) ? row.pros : [],
    cons: Array.isArray(row.cons) ? row.cons : [],
    affiliateLinks: row.affiliate_links ?? undefined,
    updatedAt: row.updated_at ? row.updated_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

const localDevices = (rawDevices as unknown as Device[]).map((device) => ({
  ...device,
  releaseStatus: device.releaseStatus ?? "released",
}));

function matchesQuery(device: Device, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  const haystack = [
    device.name,
    device.brand,
    device.category,
    device.slug,
    device.tagline,
    device.overview,
    ...Object.values(device.highlights),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query);
}

function filterDevicesList(
  devices: Device[],
  filters?: DeviceFilterOptions
): Device[] {
  return devices.filter((device) => {
    if (filters?.featuredOnly && !device.featured) {
      return false;
    }
    if (
      filters?.category &&
      filters.category !== "all" &&
      device.category !== filters.category
    ) {
      return false;
    }
    if (filters?.query && !matchesQuery(device, filters.query)) {
      return false;
    }
    return true;
  });
}

function pickRelatedDevices(
  devices: Device[],
  current: Device,
  limit = 3
): Device[] {
  const sameCategory = devices.filter(
    (item) => item.slug !== current.slug && item.category === current.category
  );
  const others = devices.filter(
    (item) => item.slug !== current.slug && item.category !== current.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}

async function fetchAllDevicesFromSupabaseStrict(): Promise<Device[]> {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    throw new Error("Supabase is not configured");
  }

  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .order("featured", { ascending: false })
    .order("release_date", { ascending: false });

  if (error || !data) {
    throw new Error(error?.message ?? "Supabase returned no device rows");
  }

  return (data as SupabaseDeviceRow[]).map(mapSupabaseRowToDevice);
}

/**
 * Shared cross-request cache for public catalog reads.
 * Errors throw out so temporary outages/offline builds never poison the cache
 * with the JSON fallback.
 */
const getCachedSupabaseDevices = unstable_cache(
  fetchAllDevicesFromSupabaseStrict,
  ["sb-ultra-public-devices"],
  {
    tags: [DEVICES_CACHE_TAG],
    revalidate: DEVICES_REVALIDATE_SECONDS,
  }
);

/**
 * Deduplicates public device reads within a single React render pass
 * (e.g. generateMetadata + DeviceDetailPage + getRelatedDevices).
 */
const loadPublicDevices = cache(async (): Promise<Device[]> => {
  if (!isSupabaseConfigured()) {
    return localDevices;
  }

  try {
    return await getCachedSupabaseDevices();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(
      "[SB Ultra] Supabase fetch failed; falling back to local JSON:",
      message
    );
    return localDevices;
  }
});

const jsonDeviceRepository: DeviceRepository = {
  async getAllDevices(filters?: DeviceFilterOptions): Promise<Device[]> {
    return filterDevicesList(localDevices, filters);
  },

  async getDeviceBySlug(slug: string): Promise<Device | null> {
    return localDevices.find((device) => device.slug === slug) ?? null;
  },

  async getDeviceById(id: string): Promise<Device | null> {
    return localDevices.find((device) => device.id === id) ?? null;
  },

  async getFeaturedDevice(): Promise<Device | null> {
    return localDevices.find((device) => device.featured) ?? localDevices[0] ?? null;
  },

  async getAllSlugs(): Promise<string[]> {
    return localDevices.map((device) => device.slug);
  },

  async getRelatedDevices(device: Device, limit = 3): Promise<Device[]> {
    return pickRelatedDevices(localDevices, device, limit);
  },
};

const supabaseDeviceRepository: DeviceRepository = {
  async getAllDevices(filters?: DeviceFilterOptions): Promise<Device[]> {
    const devices = await loadPublicDevices();
    return filterDevicesList(devices, filters);
  },

  async getDeviceBySlug(slug: string): Promise<Device | null> {
    const devices = await loadPublicDevices();
    return devices.find((device) => device.slug === slug) ?? null;
  },

  async getDeviceById(id: string): Promise<Device | null> {
    // Admin edit lookups must always read the latest database row.
    const supabase = createSupabasePublicClient();
    if (!supabase) return jsonDeviceRepository.getDeviceById(id);

    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return null;
    }

    return data ? mapSupabaseRowToDevice(data as SupabaseDeviceRow) : null;
  },

  async getFeaturedDevice(): Promise<Device | null> {
    const devices = await loadPublicDevices();
    return devices.find((device) => device.featured) ?? devices[0] ?? null;
  },

  async getAllSlugs(): Promise<string[]> {
    const devices = await loadPublicDevices();
    return devices.map((device) => device.slug);
  },

  async getRelatedDevices(device: Device, limit = 3): Promise<Device[]> {
    const devices = await loadPublicDevices();
    return pickRelatedDevices(devices, device, limit);
  },
};

function getRepository(): DeviceRepository {
  return isSupabaseConfigured() ? supabaseDeviceRepository : jsonDeviceRepository;
}

export function getDataSourceMode(): "supabase" | "json" {
  return isSupabaseConfigured() ? "supabase" : "json";
}

export async function getAllDevices(
  filters?: DeviceFilterOptions
): Promise<Device[]> {
  return getRepository().getAllDevices(filters);
}

/** Bypasses the public cache for owner-only admin dashboard reads. */
export async function getAllDevicesUncached(
  filters?: DeviceFilterOptions
): Promise<Device[]> {
  if (!isSupabaseConfigured()) {
    return jsonDeviceRepository.getAllDevices(filters);
  }

  try {
    const devices = await fetchAllDevicesFromSupabaseStrict();
    return filterDevicesList(devices, filters);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(
      "[SB Ultra] Uncached Supabase fetch failed; falling back to local JSON:",
      message
    );
    return jsonDeviceRepository.getAllDevices(filters);
  }
}

export async function getDeviceBySlug(slug: string): Promise<Device | null> {
  return getRepository().getDeviceBySlug(slug);
}

export async function getDeviceById(id: string): Promise<Device | null> {
  return getRepository().getDeviceById(id);
}

export async function getFeaturedDevice(): Promise<Device | null> {
  return getRepository().getFeaturedDevice();
}

export async function getAllDeviceSlugs(): Promise<string[]> {
  return getRepository().getAllSlugs();
}

export async function getRelatedDevices(
  device: Device,
  limit = 3
): Promise<Device[]> {
  return getRepository().getRelatedDevices(device, limit);
}

export type {
  Device,
  DeviceCategory,
  DeviceFilterOptions,
  DeviceInput,
  ReleaseStatus,
  SpecCategoryId,
  SpecSection,
} from "@/types/device";
