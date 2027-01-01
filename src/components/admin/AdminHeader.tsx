import Link from "next/link";
import { ArrowUpRight, LogOut, Plus, ShieldCheck } from "lucide-react";
import { signOutAction } from "@/app/admin/actions";

interface AdminHeaderProps {
  userEmail: string;
  dataSourceMode: "supabase" | "json";
  showAddButton?: boolean;
}

export function AdminHeader({
  userEmail,
  dataSourceMode,
  showAddButton = true,
}: AdminHeaderProps) {
  return (
    <div className="border-b border-[#e2e8f0] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563eb]"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Owner Admin</span>
          </Link>
          <span className="text-xs font-medium text-[#64748b]">
            {userEmail}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              dataSourceMode === "supabase"
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                : "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
            }`}
          >
            {dataSourceMode === "supabase" ? "Supabase Live" : "JSON Fallback"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:border-[#cbd5e1] hover:text-[#0f172a]"
          >
            <span>View site</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          {showAddButton && (
            <Link
              href="/admin/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Device</span>
            </Link>
          )}

          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
