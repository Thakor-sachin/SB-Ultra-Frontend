export const DEVICE_IMAGES_BUCKET = "device-images";

/**
 * Checks whether the public Supabase credentials are configured and non-placeholder.
 * Safe to call in both server and client contexts (only checks NEXT_PUBLIC_* vars).
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) return false;
  if (
    url.includes("your-project-ref") ||
    anonKey.includes("your-supabase-anon-key") ||
    url.includes("<") ||
    anonKey.includes("<")
  ) {
    return false;
  }

  return /^https?:\/\//i.test(url);
}

export function getSupabasePublicConfig(): { url: string; anonKey: string } | null {
  if (!isSupabaseConfigured()) return null;
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
  };
}
