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
  formatDimensionsSummary,
  formatInrPrice,
  formatUsdPrice,
} from "@/lib/device-utils";

export {
  SPEC_CATEGORY_ORDER,
  formatDimensionsSummary,
  formatInrPrice,
  formatUsdPrice,
};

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
  featured: boolean;
  tagline: string;
  image_url: string | null;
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
    featured: row.featured,
    tagline: row.tagline,
    imageUrl: row.image_url ?? undefined,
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
    const sameCategory = localDevices.filter(
      (item) => item.slug !== device.slug && item.category === device.category
    );
    const others = localDevices.filter(
      (item) => item.slug !== device.slug && item.category !== device.category
    );
    return [...sameCategory, ...others].slice(0, limit);
  },
};

const supabaseDeviceRepository: DeviceRepository = {
  async getAllDevices(filters?: DeviceFilterOptions): Promise<Device[]> {
    const supabase = createSupabasePublicClient();
    if (!supabase) return jsonDeviceRepository.getAllDevices(filters);

    let query = supabase
      .from("devices")
      .select("*")
      .order("featured", { ascending: false })
      .order("release_date", { ascending: false });

    if (filters?.featuredOnly) {
      query = query.eq("featured", true);
    }
    if (filters?.category && filters.category !== "all") {
      query = query.eq("category", filters.category);
    }

    const { data, error } = await query;
    if (error || !data) {
      console.warn(
        "[SB Ultra] Supabase fetch failed; falling back to local JSON:",
        error?.message
      );
      return jsonDeviceRepository.getAllDevices(filters);
    }

    const mapped = (data as SupabaseDeviceRow[]).map(mapSupabaseRowToDevice);
    return filters?.query
      ? filterDevicesList(mapped, { query: filters.query })
      : mapped;
  },

  async getDeviceBySlug(slug: string): Promise<Device | null> {
    const supabase = createSupabasePublicClient();
    if (!supabase) return jsonDeviceRepository.getDeviceBySlug(slug);

    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.warn(
        "[SB Ultra] Supabase getDeviceBySlug failed; falling back to JSON:",
        error.message
      );
      return jsonDeviceRepository.getDeviceBySlug(slug);
    }

    return data ? mapSupabaseRowToDevice(data as SupabaseDeviceRow) : null;
  },

  async getDeviceById(id: string): Promise<Device | null> {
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
    const supabase = createSupabasePublicClient();
    if (!supabase) return jsonDeviceRepository.getFeaturedDevice();

    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .order("featured", { ascending: false })
      .order("release_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return jsonDeviceRepository.getFeaturedDevice();
    }

    if (!data) {
      return jsonDeviceRepository.getFeaturedDevice();
    }

    return mapSupabaseRowToDevice(data as SupabaseDeviceRow);
  },

  async getAllSlugs(): Promise<string[]> {
    const supabase = createSupabasePublicClient();
    if (!supabase) return jsonDeviceRepository.getAllSlugs();

    const { data, error } = await supabase.from("devices").select("slug");
    if (error || !data) {
      return jsonDeviceRepository.getAllSlugs();
    }

    return (data as { slug: string }[]).map((row) => row.slug);
  },

  async getRelatedDevices(device: Device, limit = 3): Promise<Device[]> {
    const all = await this.getAllDevices();
    const sameCategory = all.filter(
      (item) => item.slug !== device.slug && item.category === device.category
    );
    const others = all.filter(
      (item) => item.slug !== device.slug && item.category !== device.category
    );
    return [...sameCategory, ...others].slice(0, limit);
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
