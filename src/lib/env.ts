export const DEVICE_IMAGES_BUCKET = "device-images";

type PublicSupabaseEnvKey =
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "NEXT_PUBLIC_SUPABASE_ANON_KEY";

/**
 * Strips whitespace and accidental matching wrapping quotes (e.g. "https://...").
 */
function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let value = raw.trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

/**
 * Reads a NEXT_PUBLIC_* variable dynamically from runtime `process.env` on the
 * server (Node / Edge) so Next.js/Webpack build-time DefinePlugin cannot freeze
 * a missing/stale value as `undefined` inside Server Components, Server Actions,
 * API routes, or Middleware. Falls back to the statically inlined value (needed
 * in browser bundles where runtime `process.env` is empty).
 */
function readPublicEnv(
  key: PublicSupabaseEnvKey,
  inlinedFallback: string | undefined
): string {
  if (typeof window === "undefined") {
    const runtimeEnv = process.env as Record<string, string | undefined>;
    const runtimeValue = cleanEnvValue(runtimeEnv[key]);
    if (runtimeValue) return runtimeValue;
  }
  return cleanEnvValue(inlinedFallback);
}

export interface SupabaseEnvStatus {
  hasUrl: boolean;
  hasKey: boolean;
  urlValid: boolean;
  keyValid: boolean;
  urlReason: "ok" | "missing" | "placeholder" | "invalid-protocol";
  keyReason: "ok" | "missing" | "placeholder";
  isConfigured: boolean;
  url: string | null;
  anonKey: string | null;
}

/**
 * Single source of truth for Supabase public config and diagnostic status.
 * Never returns secret values to client UI — callers should only render booleans/reasons.
 */
export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const url = readPublicEnv(
    "NEXT_PUBLIC_SUPABASE_URL",
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  const anonKey = readPublicEnv(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const hasUrl = url.length > 0;
  const hasKey = anonKey.length > 0;

  let urlReason: SupabaseEnvStatus["urlReason"] = "ok";
  if (!hasUrl) {
    urlReason = "missing";
  } else if (url.includes("your-project-ref") || url.includes("<")) {
    urlReason = "placeholder";
  } else if (!/^https?:\/\//i.test(url)) {
    urlReason = "invalid-protocol";
  }

  let keyReason: SupabaseEnvStatus["keyReason"] = "ok";
  if (!hasKey) {
    keyReason = "missing";
  } else if (anonKey.includes("your-supabase-anon-key") || anonKey.includes("<")) {
    keyReason = "placeholder";
  }

  const urlValid = urlReason === "ok";
  const keyValid = keyReason === "ok";
  const isConfigured = urlValid && keyValid;

  return {
    hasUrl,
    hasKey,
    urlValid,
    keyValid,
    urlReason,
    keyReason,
    isConfigured,
    url: isConfigured ? url : null,
    anonKey: isConfigured ? anonKey : null,
  };
}

/**
 * Checks whether the public Supabase credentials are configured and non-placeholder.
 * Safe to call in both server and client contexts (only checks NEXT_PUBLIC_* vars).
 */
export function isSupabaseConfigured(): boolean {
  return getSupabaseEnvStatus().isConfigured;
}

export function getSupabasePublicConfig(): { url: string; anonKey: string } | null {
  const status = getSupabaseEnvStatus();
  if (!status.isConfigured || !status.url || !status.anonKey) return null;
  return {
    url: status.url,
    anonKey: status.anonKey,
  };
}
