import { z } from "zod";
import { SPEC_CATEGORY_IDS, slugifyDeviceName } from "@/lib/validation/device";
import type { DeviceCategory, SpecCategoryId } from "@/types/device";

export const AI_DRAFT_STORAGE_KEY = "sb-ultra-ai-device-draft";

export const AI_SECTION_TITLES: Record<SpecCategoryId, string> = {
  display: "Display",
  "chipset-ram": "Chipset & RAM",
  camera: "Camera",
  battery: "Battery",
  "os-storage": "OS & Storage",
  connectivity: "Connectivity",
};

export const LAPTOP_AI_SECTION_TITLES: Record<SpecCategoryId, string> = {
  display: "Display",
  "chipset-ram": "Processor & GPU",
  camera: "RAM & Storage",
  battery: "Battery & Charging",
  "os-storage": "Ports & Connectivity",
  connectivity: "OS & Build",
};

export function getAiSectionTitle(
  id: SpecCategoryId,
  category?: DeviceCategory | null
): string {
  return category === "laptop"
    ? LAPTOP_AI_SECTION_TITLES[id]
    : AI_SECTION_TITLES[id];
}

export const aiDeviceRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(10, "Paste at least 10 characters of device info before extracting.")
    .max(50000, "Input is too long. Please keep raw device info under 50,000 characters."),
});

const nullableShortString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const nullableNumber = (min: number, max: number) =>
  z
    .number()
    .finite()
    .min(min)
    .max(max)
    .nullable();

const aiSpecEntrySchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(200),
});

const aiSpecSectionSchema = (expectedId: SpecCategoryId) =>
  z.object({
    id: z.literal(expectedId).catch(expectedId),
    title: z.string().trim().max(60).catch(AI_SECTION_TITLES[expectedId]),
    summary: nullableShortString(240).catch(null),
    specs: z.array(aiSpecEntrySchema).max(25).catch([]),
  });

export const aiExtractedDeviceSchema = z.object({
  slug: nullableShortString(120),
  name: nullableShortString(120),
  brand: nullableShortString(60),
  category: z.enum(["smartphone", "laptop"]).nullable(),
  releaseStatus: z
    .enum(["released", "upcoming", "rumored", "discontinued"])
    .nullable(),
  releaseDate: nullableShortString(20),
  startingPriceUsd: nullableNumber(0, 50000),
  startingPriceInr: nullableNumber(0, 5000000),
  featured: z.boolean().default(false),
  tagline: nullableShortString(220),
  overview: nullableShortString(2000),
  finishName: nullableShortString(60),
  finishHex: nullableShortString(20),
  dimensions: z.object({
    heightMm: nullableNumber(0, 1000),
    widthMm: nullableNumber(0, 1000),
    thicknessMm: nullableNumber(0, 200),
    weightG: nullableNumber(0, 20000),
  }),
  highlights: z.object({
    display: nullableShortString(120),
    "chipset-ram": nullableShortString(120),
    camera: nullableShortString(120),
    battery: nullableShortString(120),
    "os-storage": nullableShortString(120),
    connectivity: nullableShortString(120),
  }),
  sections: z.object({
    display: aiSpecSectionSchema("display"),
    "chipset-ram": aiSpecSectionSchema("chipset-ram"),
    camera: aiSpecSectionSchema("camera"),
    battery: aiSpecSectionSchema("battery"),
    "os-storage": aiSpecSectionSchema("os-storage"),
    connectivity: aiSpecSectionSchema("connectivity"),
  }),
  pros: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  cons: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
});

export type AiExtractedDevice = z.infer<typeof aiExtractedDeviceSchema>;

export interface AiDeviceApiResponse {
  draft: AiExtractedDevice;
  missingFields: string[];
  model: string;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

/**
 * Normalizes an extracted draft strictly without inventing missing values.
 */
export function normalizeAiExtractedDevice(
  raw: AiExtractedDevice
): AiExtractedDevice {
  const brand = raw.brand;
  const name = raw.name;

  let slug: string | null = raw.slug ? raw.slug.toLowerCase().trim() : null;
  if (slug && !SLUG_REGEX.test(slug)) {
    slug = slug
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 120);
  }
  if (!slug && brand && name) {
    const generated = slugifyDeviceName(brand, name);
    slug = generated.length >= 2 ? generated : null;
  }

  const releaseDate =
    raw.releaseDate && DATE_REGEX.test(raw.releaseDate) ? raw.releaseDate : null;
  const finishHex =
    raw.finishHex && HEX_REGEX.test(raw.finishHex)
      ? raw.finishHex.toLowerCase()
      : null;

  const startingPriceUsd =
    typeof raw.startingPriceUsd === "number"
      ? Math.round(raw.startingPriceUsd)
      : null;
  const startingPriceInr =
    typeof raw.startingPriceInr === "number"
      ? Math.round(raw.startingPriceInr)
      : null;

  const sections = SPEC_CATEGORY_IDS.reduce(
    (acc, id) => {
      const section = raw.sections[id];
      acc[id] = {
        id,
        title: getAiSectionTitle(id, raw.category),
        summary: section.summary,
        specs: section.specs
          .map((row) => ({
            label: row.label.trim(),
            value: row.value.trim(),
          }))
          .filter((row) => row.label.length > 0 && row.value.length > 0),
      };
      return acc;
    },
    {} as AiExtractedDevice["sections"]
  );

  return {
    ...raw,
    slug,
    brand,
    name,
    releaseDate,
    startingPriceUsd,
    startingPriceInr,
    featured: false, // Never auto-feature an AI-extracted draft.
    finishHex,
    sections,
    pros: raw.pros.map((item) => item.trim()).filter(Boolean),
    cons: raw.cons.map((item) => item.trim()).filter(Boolean),
  };
}

/**
 * Lists required DeviceForm fields that were not present in the source text
 * so the owner can fill or verify them before publishing.
 */
export function getMissingDeviceFields(draft: AiExtractedDevice): string[] {
  const missing: string[] = [];

  if (!draft.brand) missing.push("Brand");
  if (!draft.name) missing.push("Device Name");
  if (!draft.slug) missing.push("URL Slug");
  if (!draft.category) missing.push("Category");
  if (!draft.releaseStatus) missing.push("Release Status");
  if (!draft.releaseDate) missing.push("Release Date (YYYY-MM-DD)");
  if (draft.startingPriceUsd === null) missing.push("Starting Price (USD)");
  if (!draft.tagline) missing.push("Short Tagline");
  if (!draft.overview || draft.overview.length < 20) {
    missing.push("Editorial Overview");
  }
  if (!draft.finishHex) missing.push("Finish Color (#RRGGBB)");

  if (draft.dimensions.heightMm === null) missing.push("Height (mm)");
  if (draft.dimensions.widthMm === null) missing.push("Width (mm)");
  if (draft.dimensions.thicknessMm === null) missing.push("Thickness (mm)");
  if (draft.dimensions.weightG === null) missing.push("Weight (g)");

  for (const id of SPEC_CATEGORY_IDS) {
    const label = getAiSectionTitle(id, draft.category);
    if (!draft.highlights[id]) {
      missing.push(`${label} Highlight`);
    }
    if (draft.sections[id].specs.length === 0) {
      missing.push(`${label} Spec Rows`);
    }
  }

  return missing;
}

export function countExtractedSpecs(draft: AiExtractedDevice): number {
  return SPEC_CATEGORY_IDS.reduce(
    (total, id) => total + draft.sections[id].specs.length,
    0
  );
}

const nullableStringSchema = (description: string) => ({
  type: ["string", "null"],
  description,
});

const nullableNumberSchema = (description: string) => ({
  type: ["number", "null"],
  description,
});

const specSectionJsonSchema = (id: SpecCategoryId, descriptionLabel: string) => ({
  type: "object",
  properties: {
    id: { type: "string", enum: [id] },
    title: {
      type: "string",
      description: `Category title matching ${descriptionLabel}.`,
    },
    summary: nullableStringSchema(
      `One-line factual summary of stated ${descriptionLabel} specs, or null if none were stated.`
    ),
    specs: {
      type: "array",
      description: `Only ${descriptionLabel} specs explicitly stated in the input. Empty array if none stated.`,
      items: {
        type: "object",
        properties: {
          label: { type: "string", description: "Concise spec name." },
          value: {
            type: "string",
            description:
              "Exact stated value using metric/standard units (mm, g, kg for laptops, mAh, Wh for laptops, inches, W, MP, Hz, nits, GB, TB).",
          },
        },
        required: ["label", "value"],
        additionalProperties: false,
      },
    },
  },
  required: ["id", "title", "summary", "specs"],
  additionalProperties: false,
});

/**
 * Standard JSON Schema passed to Gemini `generationConfig.responseJsonSchema`.
 * Mirrors `devicePayloadSchema` with nullable fields so unstated specs stay null.
 */
export const GEMINI_DEVICE_JSON_SCHEMA = {
  type: "object",
  properties: {
    slug: nullableStringSchema(
      "Lowercase hyphenated slug combining brand and name (e.g. 'samsung-galaxy-s25-ultra'), or null if brand/name missing."
    ),
    name: nullableStringSchema("Model name without repeating the brand, or null if unstated."),
    brand: nullableStringSchema("Manufacturer brand name, or null if unstated."),
    category: {
      type: ["string", "null"],
      enum: ["smartphone", "laptop", null],
      description: "Device category based on the input, or null if unclear.",
    },
    releaseStatus: {
      type: ["string", "null"],
      enum: ["released", "upcoming", "rumored", "discontinued", null],
      description: "Only if explicitly stated or clearly indicated; otherwise null.",
    },
    releaseDate: nullableStringSchema(
      "Exact release/launch date formatted as YYYY-MM-DD, or null if exact full date is not stated."
    ),
    startingPriceUsd: nullableNumberSchema(
      "Integer USD starting price if explicitly stated; null otherwise. Do not convert currencies."
    ),
    startingPriceInr: nullableNumberSchema(
      "Integer INR starting price if explicitly stated; null otherwise. Do not convert currencies."
    ),
    featured: {
      type: "boolean",
      description: "Always false.",
    },
    tagline: nullableStringSchema(
      "Crisp objective one-line summary using ONLY stated specs (max 220 chars), or null if insufficient facts."
    ),
    overview: nullableStringSchema(
      "2-3 crisp, original, objective sentences summarizing ONLY the specs explicitly stated in the input (no invented details or hype), or null if insufficient facts."
    ),
    finishName: nullableStringSchema("Color/finish name if stated, or null."),
    finishHex: nullableStringSchema(
      "Hex code like #1e293b ONLY if a hex color code is explicitly stated in the input; otherwise null."
    ),
    dimensions: {
      type: "object",
      properties: {
        heightMm: nullableNumberSchema("Height in mm if stated, else null."),
        widthMm: nullableNumberSchema("Width in mm if stated, else null."),
        thicknessMm: nullableNumberSchema("Thickness/depth in mm if stated, else null."),
        weightG: nullableNumberSchema(
          "Weight in grams if stated (if laptop weight is explicitly stated in kg, convert accurately: 1 kg = 1000 g), else null."
        ),
      },
      required: ["heightMm", "widthMm", "thicknessMm", "weightG"],
      additionalProperties: false,
    },
    highlights: {
      type: "object",
      properties: {
        display: nullableStringSchema(
          "Short Display highlight (size, panel, resolution, refresh rate, brightness) strictly from stated specs, or null."
        ),
        "chipset-ram": nullableStringSchema(
          "Smartphones: Chipset & RAM highlight. Laptops: Processor & GPU highlight (CPU + integrated/dedicated graphics). Strictly from stated specs, or null."
        ),
        camera: nullableStringSchema(
          "Smartphones: Camera highlight. Laptops: RAM & Storage highlight (memory type/capacity + SSD capacity). Strictly from stated specs, or null."
        ),
        battery: nullableStringSchema(
          "Smartphones: Battery (mAh, W). Laptops: Battery & Charging (Wh + charger wattage). Strictly from stated specs, or null."
        ),
        "os-storage": nullableStringSchema(
          "Smartphones: OS & Storage. Laptops: Ports & Connectivity (USB-C/Thunderbolt, HDMI, Wi-Fi, Bluetooth). Strictly from stated specs, or null."
        ),
        connectivity: nullableStringSchema(
          "Smartphones: Connectivity. Laptops: OS & Build (operating system + chassis/weight in kg). Strictly from stated specs, or null."
        ),
      },
      required: [
        "display",
        "chipset-ram",
        "camera",
        "battery",
        "os-storage",
        "connectivity",
      ],
      additionalProperties: false,
    },
    sections: {
      type: "object",
      properties: {
        display: specSectionJsonSchema("display", "Display"),
        "chipset-ram": specSectionJsonSchema(
          "chipset-ram",
          "Chipset & RAM (smartphones) / Processor & GPU (laptops)"
        ),
        camera: specSectionJsonSchema(
          "camera",
          "Camera (smartphones) / RAM & Storage (laptops)"
        ),
        battery: specSectionJsonSchema(
          "battery",
          "Battery (smartphones, mAh/W) / Battery & Charging (laptops, Wh/W)"
        ),
        "os-storage": specSectionJsonSchema(
          "os-storage",
          "OS & Storage (smartphones) / Ports & Connectivity (laptops)"
        ),
        connectivity: specSectionJsonSchema(
          "connectivity",
          "Connectivity (smartphones) / OS & Build (laptops, with kg weight)"
        ),
      },
      required: [
        "display",
        "chipset-ram",
        "camera",
        "battery",
        "os-storage",
        "connectivity",
      ],
      additionalProperties: false,
    },
    pros: {
      type: "array",
      description:
        "Up to 6 factual hardware strengths strictly supported by stated specs. Empty array if too sparse.",
      items: { type: "string" },
    },
    cons: {
      type: "array",
      description:
        "Up to 6 factual trade-offs or limitations strictly supported by stated specs. Empty array if none stated.",
      items: { type: "string" },
    },
  },
  required: [
    "slug",
    "name",
    "brand",
    "category",
    "releaseStatus",
    "releaseDate",
    "startingPriceUsd",
    "startingPriceInr",
    "featured",
    "tagline",
    "overview",
    "finishName",
    "finishHex",
    "dimensions",
    "highlights",
    "sections",
    "pros",
    "cons",
  ],
  additionalProperties: false,
} as const;
