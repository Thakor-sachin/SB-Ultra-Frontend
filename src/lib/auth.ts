import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Server-side ONLY check against ADMIN_EMAIL (never exposed in NEXT_PUBLIC_*).
 */
export function getConfiguredAdminEmail(): string | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !email.includes("@")) return null;
  return email;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const adminEmail = getConfiguredAdminEmail();
  if (!adminEmail || !email) return false;
  return email.trim().toLowerCase() === adminEmail;
}

export type AdminSessionResult =
  | { status: "ok"; user: User }
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "forbidden"; email: string };

/**
 * Validates the current Supabase Auth user directly against the Auth server
 * via getUser() (never trusts getSession() cookies alone).
 */
export async function getAdminSession(): Promise<AdminSessionResult> {
  if (!isSupabaseConfigured() || !getConfiguredAdminEmail()) {
    return { status: "unconfigured" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { status: "unconfigured" };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { status: "unauthenticated" };
  }

  if (!isAdminEmail(user.email)) {
    return { status: "forbidden", email: user.email ?? "unknown" };
  }

  return { status: "ok", user };
}

/**
 * Defense-in-depth guard for protected /admin Server Components.
 * Fails closed and redirects non-admin or unauthenticated visitors to /admin/login.
 */
export async function requireAdminUser(): Promise<User> {
  const session = await getAdminSession();
  if (session.status !== "ok") {
    redirect(
      session.status === "forbidden"
        ? "/admin/login?error=unauthorized"
        : "/admin/login"
    );
  }
  return session.user;
}
