import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, KeyRound, ShieldAlert } from "lucide-react";
import { getAdminSession, getConfiguredAdminEmail } from "@/lib/auth";
import { getSupabaseEnvStatus, type SupabaseEnvStatus } from "@/lib/env";
import { BrandWordmark } from "@/components/BrandWordmark";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

function formatEnvReason(
  reason: SupabaseEnvStatus["urlReason"] | SupabaseEnvStatus["keyReason"]
): string {
  switch (reason) {
    case "ok":
      return "✓";
    case "missing":
      return "(missing)";
    case "placeholder":
      return "(placeholder value)";
    case "invalid-protocol":
      return "(must start with https://)";
  }
}

export const metadata: Metadata = {
  title: "Owner Login",
};

export const dynamic = "force-dynamic";

interface AdminLoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const params = await searchParams;
  const session = await getAdminSession();

  if (session.status === "ok") {
    redirect("/admin");
  }

  const envStatus = getSupabaseEnvStatus();
  const adminEmailReady = Boolean(getConfiguredAdminEmail());
  const setupIncomplete = !envStatus.isConfigured || !adminEmailReady;

  const initialError =
    params.error === "unauthorized" || session.status === "forbidden"
      ? "Access denied. Only the configured owner account can access the SB Ultra Admin Panel."
      : undefined;

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:py-20">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748b] transition-colors hover:text-[#0f172a]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to SB Ultra</span>
      </Link>

      <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-8">
        <div className="mb-6 space-y-2 text-center">
          <div className="flex justify-center">
            <BrandWordmark href="" size="lg" />
          </div>
          <p className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
            <KeyRound className="h-3 w-3 text-[#2563eb]" aria-hidden="true" />
            <span>Private Owner Console</span>
          </p>
          <p className="text-sm text-[#64748b]">
            Sign in to add, edit, or delete hardware specification sheets.
          </p>
        </div>

        {setupIncomplete && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="font-semibold">Supabase Auth setup required</p>
                <p>
                  To unlock owner sign-in, copy{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                    .env.example
                  </code>{" "}
                  to{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                    .env.local
                  </code>{" "}
                  and configure:
                </p>
                <ul className="list-disc pl-4 font-mono text-[11px] space-y-0.5">
                  <li>
                    NEXT_PUBLIC_SUPABASE_URL {formatEnvReason(envStatus.urlReason)}
                  </li>
                  <li>
                    NEXT_PUBLIC_SUPABASE_ANON_KEY {formatEnvReason(envStatus.keyReason)}
                  </li>
                  <li>
                    ADMIN_EMAIL {!adminEmailReady ? "(missing)" : "✓"}
                  </li>
                </ul>
                <p>
                  Then run{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                    supabase/schema.sql
                  </code>{" "}
                  in your Supabase SQL Editor and create your single owner user
                  with public signups disabled.
                </p>
              </div>
            </div>
          </div>
        )}

        <AdminLoginForm disabled={setupIncomplete} initialError={initialError} />

        <p className="mt-6 border-t border-[#f1f5f9] pt-4 text-center text-[11px] text-[#64748b]">
          Authorized access only. Public registration is disabled.
        </p>
      </div>
    </div>
  );
}