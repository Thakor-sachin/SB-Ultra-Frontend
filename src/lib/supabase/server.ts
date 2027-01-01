import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "@/lib/env";

/**
 * Cookie-aware Supabase server client for authenticated Server Components
 * and Server Actions (uses the caller's session JWT so RLS applies properly).
 */
export async function createSupabaseServerClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where cookies cannot be mutated.
          // Middleware refreshes session cookies automatically.
        }
      },
    },
  });
}

/**
 * Stateless public read-only client for static generation (generateStaticParams)
 * and public catalog fetches that must not depend on request cookies.
 */
export function createSupabasePublicClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;

  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
