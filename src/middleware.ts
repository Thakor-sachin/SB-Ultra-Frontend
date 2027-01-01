import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/env";

function isOwnerEmail(email: string | null | undefined): boolean {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured || !email) return false;
  return email.trim().toLowerCase() === configured;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isLoginRoute = pathname === "/admin/login";

  const supabaseConfig = getSupabasePublicConfig();
  const hasAdminEmail = Boolean(process.env.ADMIN_EMAIL?.trim());

  // Fail closed when Supabase or ADMIN_EMAIL is not configured yet.
  if (!supabaseConfig || !hasAdminEmail) {
    if (isLoginRoute) {
      return NextResponse.next();
    }
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseConfig.url,
    supabaseConfig.anonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // IMPORTANT: Use getUser() to verify the JWT with Supabase Auth server.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthorizedAdmin = Boolean(user && isOwnerEmail(user.email));

  if (isLoginRoute) {
    if (isAuthorizedAdmin) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return response;
  }

  // Protected /admin routes: redirect unauthenticated or non-admin users.
  if (!user) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (!isAuthorizedAdmin) {
    const deniedUrl = new URL("/admin/login?error=unauthorized", request.url);
    return NextResponse.redirect(deniedUrl);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
