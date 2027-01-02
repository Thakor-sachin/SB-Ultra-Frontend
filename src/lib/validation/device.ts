import { z } from "zod";
import type { SpecCategoryId } from "@/types/device";

export const SPEC_CATEGORY_IDS = [
  "display",
  "chipset-ram",
  "camera",
  "battery",
  "os-storage",
  "connectivity",
] as const satisfies readonly SpecCategoryId[];

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      return (
        val.startsWith("https://") ||
        val.startsWith("http://") ||
        val.startsWith("/")
      );
    },
    { message: "URL must start with https://, http://, or /" }
  );

const specEntrySchema = z.object({
  label: z.string().trim().min(1, "Spec label is required").max(80),
  value: z.string().trim().min(1, "Spec value is required").max(200),
});

const specSectionSchema = (expectedId: SpecCategoryId) =>
  z.object({
    id: z.literal(expectedId),
    title: z.string().trim().min(1).max(60),
    summary: z.string().trim().max(240).default(""),
    specs: z.array(specEntrySchema).min(1, "Add at least one spec row").max(25),
  });

export const devicePayloadSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(120)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
  name: z.string().trim().min(2, "Device name is required").max(120),
  brand: z.string().trim().min(1, "Brand is required").max(60),
  category: z.enum(["smartphone", "laptop"]),
  releaseStatus: z
    .enum(["released", "upcoming", "rumored", "discontinued"])
    .default("released"),
  releaseDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Release date must be YYYY-MM-DD"),
  startingPriceUsd: z.coerce.number().int().min(0).max(50000),
  startingPriceInr: z
    .union([z.coerce.number().int().min(0).max(5000000), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? undefined : v)),
  region_variant: z.string().trim().min(1).max(60).default("India"),
  sku_note: z
    .union([z.string().trim().max(280), z.null()])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  featured: z.boolean().default(false),
  tagline: z.string().trim().min(4, "Tagline is required").max(220),
  imageUrl: safeUrlSchema
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  imageUrls: z
    .array(safeUrlSchema)
    .max(20, "Maximum of 20 gallery images")
    .optional()
    .default([])
    .transform((urls) => {
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const raw of urls) {
        const trimmed = raw.trim();
        if (!trimmed || seen.has(trimmed)) continue;
        seen.add(trimmed);
        cleaned.push(trimmed);
      }
      return cleaned;
    }),
  overview: z
    .string()
    .trim()
    .min(20, "Editorial overview should be at least 20 characters")
    .max(2000),
  finishName: z.string().trim().min(1).max(60).default("Obsidian Black"),
  finishHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Finish hex must look like #2563eb"),
  dimensions: z.object({
    heightMm: z.coerce.number().min(0).max(1000),
    widthMm: z.coerce.number().min(0).max(1000),
    thicknessMm: z.coerce.number().min(0).max(200),
    weightG: z.coerce.number().min(0).max(20000),
  }),
  highlights: z.object({
    display: z.string().trim().min(1, "Display highlight is required").max(120),
    "chipset-ram": z
      .string()
      .trim()
      .min(1, "Chipset & RAM highlight is required")
      .max(120),
    camera: z.string().trim().min(1, "Camera highlight is required").max(120),
    battery: z.string().trim().min(1, "Battery highlight is required").max(120),
    "os-storage": z
      .string()
      .trim()
      .min(1, "OS & Storage highlight is required")
      .max(120),
    connectivity: z
      .string()
      .trim()
      .min(1, "Connectivity highlight is required")
      .max(120),
  }),
  sections: z.object({
    display: specSectionSchema("display"),
    "chipset-ram": specSectionSchema("chipset-ram"),
    camera: specSectionSchema("camera"),
    battery: specSectionSchema("battery"),
    "os-storage": specSectionSchema("os-storage"),
    connectivity: specSectionSchema("connectivity"),
  }),
  pros: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  cons: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  affiliateLinks: z
    .object({
      amazonUrl: safeUrlSchema
        .optional()
        .transform((v) => (v && v.length > 0 ? v : undefined)),
      flipkartUrl: safeUrlSchema
        .optional()
        .transform((v) => (v && v.length > 0 ? v : undefined)),
    })
    .optional(),
});

export type ValidatedDevicePayload = z.infer<typeof devicePayloadSchema>;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function slugifyDeviceName(brand: string, name: string): string {
  return `${brand} ${name}`
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
