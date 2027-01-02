"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession, isAdminEmail } from "@/lib/auth";
import { DEVICES_CACHE_TAG } from "@/lib/devices";
import { DEVICE_IMAGES_BUCKET, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  devicePayloadSchema,
  type ValidatedDevicePayload,
} from "@/lib/validation/device";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  data?: T;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function payloadToRow(payload: ValidatedDevicePayload) {
  const primaryImageUrl = payload.imageUrl ?? null;
  const seenImages = new Set<string>(primaryImageUrl ? [primaryImageUrl] : []);
  const extraImageUrls = (payload.imageUrls ?? []).filter((raw) => {
    const url = raw.trim();
    if (!url || seenImages.has(url)) return false;
    if (
      !url.startsWith("https://") &&
      !url.startsWith("http://") &&
      !url.startsWith("/")
    ) {
      return false;
    }
    seenImages.add(url);
    return true;
  });

  return {
    slug: payload.slug,
    name: payload.name,
    brand: payload.brand,
    category: payload.category,
    release_status: payload.releaseStatus,
    release_date: payload.releaseDate,
    starting_price_usd: payload.startingPriceUsd,
    starting_price_inr: payload.startingPriceInr ?? null,
    region_variant: payload.region_variant?.trim() || "India",
    sku_note: payload.sku_note?.trim() || null,
    featured: payload.featured,
    tagline: payload.tagline,
    image_url: primaryImageUrl,
    image_urls: extraImageUrls,
    overview: payload.overview,
    finish_name: payload.finishName,
    finish_hex: payload.finishHex,
    dimensions: payload.dimensions,
    highlights: payload.highlights,
    sections: payload.sections,
    pros: payload.pros,
    cons: payload.cons,
    affiliate_links: payload.affiliateLinks ?? {},
  };
}

async function assertAdminMutationAccess() {
  const session = await getAdminSession();
  if (session.status !== "ok") {
    return {
      ok: false as const,
      error:
        session.status === "unconfigured"
          ? "Supabase and ADMIN_EMAIL are not configured in .env.local."
          : "Unauthorized. Please sign in with the owner account.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false as const, error: "Supabase client is unavailable." };
  }

  return { ok: true as const, supabase, user: session.user };
}

function revalidateDeviceRoutes(slug?: string, previousSlug?: string) {
  revalidateTag(DEVICES_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/device/${slug}`);
  if (previousSlug && previousSlug !== slug) {
    revalidatePath(`/device/${previousSlug}`);
  }
}

export async function signInAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and ADMIN_EMAIL to .env.local.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, error: "Please enter both email and password." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Unable to initialize authentication client." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { ok: false, error: "Invalid email or password." };
  }

  // Strictly enforce owner-only email server-side.
  if (!isAdminEmail(data.user.email)) {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "Access denied. This account is not authorized to manage SB Ultra.",
    };
  }

  redirect("/admin");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

export async function createDeviceAction(
  rawPayload: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  const auth = await assertAdminMutationAccess();
  if (!auth.ok) return auth;

  const parsed = devicePayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the validation errors before saving.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const row = payloadToRow(parsed.data);

  // If marking as featured, clear existing featured flags first.
  if (row.featured) {
    await auth.supabase
      .from("devices")
      .update({ featured: false })
      .eq("featured", true);
  }

  const { data, error } = await auth.supabase
    .from("devices")
    .insert(row)
    .select("id, slug")
    .single();

  if (error) {
    const message =
      error.code === "23505"
        ? `A device with slug "${row.slug}" already exists.`
        : error.message;
    return { ok: false, error: message };
  }

  revalidateDeviceRoutes(data.slug);
  return { ok: true, data: { id: data.id, slug: data.slug } };
}

export async function updateDeviceAction(
  id: string,
  rawPayload: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  const auth = await assertAdminMutationAccess();
  if (!auth.ok) return auth;

  if (!id || typeof id !== "string") {
    return { ok: false, error: "Invalid device ID." };
  }

  const parsed = devicePayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the validation errors before saving.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data: existing } = await auth.supabase
    .from("devices")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  const row = payloadToRow(parsed.data);

  if (row.featured) {
    await auth.supabase
      .from("devices")
      .update({ featured: false })
      .eq("featured", true)
      .neq("id", id);
  }

  const { data, error } = await auth.supabase
    .from("devices")
    .update(row)
    .eq("id", id)
    .select("id, slug")
    .single();

  if (error) {
    const message =
      error.code === "23505"
        ? `Another device already uses slug "${row.slug}".`
        : error.message;
    return { ok: false, error: message };
  }

  revalidateDeviceRoutes(data.slug, existing?.slug);
  return { ok: true, data: { id: data.id, slug: data.slug } };
}

export async function deleteDeviceAction(id: string): Promise<ActionResult> {
  const auth = await assertAdminMutationAccess();
  if (!auth.ok) return auth;

  if (!id || typeof id !== "string") {
    return { ok: false, error: "Invalid device ID." };
  }

  const { data: existing } = await auth.supabase
    .from("devices")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  const { error } = await auth.supabase.from("devices").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateDeviceRoutes(undefined, existing?.slug);
  return { ok: true };
}

export async function uploadDeviceImageAction(
  formData: FormData
): Promise<ActionResult<{ url: string; path: string }>> {
  const auth = await assertAdminMutationAccess();
  if (!auth.ok) return auth;

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "No image file provided." };
  }

  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return {
      ok: false,
      error: "Only JPEG, PNG, WebP, or AVIF images are allowed.",
    };
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Image size must be between 1 byte and 5 MB.",
    };
  }

  const ext = MIME_TO_EXT[file.type] ?? "webp";
  const filePath = `spec-cards/${crypto.randomUUID()}.${ext}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadError } = await auth.supabase.storage
    .from(DEVICE_IMAGES_BUCKET)
    .upload(filePath, buffer, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const {
    data: { publicUrl },
  } = auth.supabase.storage.from(DEVICE_IMAGES_BUCKET).getPublicUrl(filePath);

  return { ok: true, data: { url: publicUrl, path: filePath } };
}
