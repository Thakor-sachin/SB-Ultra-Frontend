"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { deleteDeviceAction } from "@/app/admin/actions";
import { formatUsdPrice } from "@/lib/device-utils";
import {
  AI_DRAFT_STORAGE_KEY,
  type AiExtractedDevice,
} from "@/lib/validation/ai-device";
import { AiDeviceModal } from "@/components/admin/AiDeviceModal";
import type { Device, DeviceCategory } from "@/types/device";

interface AdminDashboardClientProps {
  initialDevices: Device[];
}

const STATUS_BADGE_MAP: Record<string, string> = {
  released: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  upcoming: "bg-blue-50 text-blue-700 ring-blue-200",
  rumored: "bg-amber-50 text-amber-700 ring-amber-200",
  discontinued: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function AdminDashboardClient({
  initialDevices,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | DeviceCategory>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleFillNewFormFromAi = (
    draft: AiExtractedDevice,
    missingFields: string[]
  ) => {
    try {
      window.sessionStorage.setItem(
        AI_DRAFT_STORAGE_KEY,
        JSON.stringify({ draft, missingFields })
      );
      router.push("/admin/new?fromAi=1");
    } catch {
      setFeedbackError(
        "Could not pass extracted specs to the form. Please open Add New Device and use AI Mode directly."
      );
    }
  };

  const stats = useMemo(() => {
    const smartphones = devices.filter((d) => d.category === "smartphone").length;
    const laptops = devices.filter((d) => d.category === "laptop").length;
    const featured = devices.filter((d) => d.featured).length;
    return { total: devices.length, smartphones, laptops, featured };
  }, [devices]);

  const filteredDevices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((device) => {
      if (category !== "all" && device.category !== category) return false;
      if (!q) return true;
      return `${device.name} ${device.brand} ${device.slug} ${device.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [devices, query, category]);

  const handleDelete = (device: Device) => {
    setFeedbackError(null);
    startTransition(async () => {
      const result = await deleteDeviceAction(device.id);
      if (!result.ok) {
        setFeedbackError(result.error ?? "Failed to delete device.");
        setConfirmDeleteId(null);
        return;
      }
      setDevices((prev) => prev.filter((item) => item.id !== device.id));
      setConfirmDeleteId(null);
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-3xl">
            Device Catalog Manager
          </h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Manage flagship smartphones, laptops, spec-card images, and 6-pillar specs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-[#2563eb] transition-colors hover:border-[#2563eb] hover:bg-blue-100/70"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>AI Mode</span>
          </button>

          <Link
            href="/admin/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add New Device</span>
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: "Total Devices", value: stats.total, accent: "text-[#0f172a]" },
          { label: "Smartphones", value: stats.smartphones, accent: "text-[#2563eb]" },
          { label: "Laptops", value: stats.laptops, accent: "text-indigo-600" },
          { label: "Featured Hero", value: stats.featured, accent: "text-emerald-600" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#e2e8f0] bg-white p-4"
          >
            <p className="text-xs font-medium text-[#64748b]">{stat.label}</p>
            <p className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${stat.accent}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {feedbackError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{feedbackError}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, brand, or slug..."
            aria-label="Search devices in admin catalog"
            className="w-full rounded-lg border border-[#e2e8f0] bg-[#f8fafc] py-2 pl-9 pr-3 text-sm text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
          />
        </div>

        <div className="inline-flex rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-1">
          {(
            [
              { value: "all", label: "All" },
              { value: "smartphone", label: "Smartphones" },
              { value: "laptop", label: "Laptops" },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setCategory(option.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === option.value
                  ? "bg-white text-[#2563eb] shadow-xs"
                  : "text-[#64748b] hover:text-[#0f172a]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Devices Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white">
        {filteredDevices.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-bold text-[#0f172a]">
              No devices match your filter
            </p>
            <p className="mt-1 text-sm text-[#64748b]">
              Add your first device or clear the current search filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] divide-y divide-[#e2e8f0] text-left">
              <thead className="bg-[#f8fafc]">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Device
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Category
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Starting Price
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Updated
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {filteredDevices.map((device) => {
                  const status = device.releaseStatus ?? "released";
                  const statusClass =
                    STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.released;
                  const confirming = confirmDeleteId === device.id;

                  return (
                    <tr
                      key={device.id}
                      className="transition-colors hover:bg-[#f8fafc]/70"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e2e8f0] bg-[#f8fafc]">
                            {device.imageUrl ? (
                              <img
                                src={device.imageUrl}
                                alt=""
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <span
                                className="h-5 w-5 rounded-md border border-slate-300"
                                style={{ backgroundColor: device.finishHex }}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-sm font-bold text-[#0f172a]">
                                {device.brand} {device.name}
                              </span>
                              {device.featured && (
                                <span
                                  title="Featured hero device"
                                  className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200"
                                >
                                  <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                                  Hero
                                </span>
                              )}
                            </div>
                            <p className="truncate font-mono text-[11px] text-[#64748b]">
                              /device/{device.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs font-medium capitalize text-[#475569]">
                        {device.category}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusClass}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-sm font-semibold text-[#0f172a] tabular-nums">
                        {formatUsdPrice(device.startingPriceUsd)}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-[#64748b] tabular-nums">
                        {device.updatedAt}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        {confirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs font-medium text-rose-700">
                              Delete?
                            </span>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDelete(device)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {isPending ? "..." : "Yes"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569] hover:text-[#0f172a]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <Link
                              href={`/device/${device.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="View live page"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#64748b] transition-colors hover:border-[#e2e8f0] hover:bg-white hover:text-[#0f172a]"
                            >
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                              href={`/admin/edit/${device.id}`}
                              title="Edit device"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 text-xs font-semibold text-[#0f172a] transition-colors hover:border-[#2563eb] hover:text-[#2563eb]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(device.id)}
                              title="Delete device"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#64748b] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AiDeviceModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onFillForm={handleFillNewFormFromAi}
        fillButtonLabel="Fill Form"
      />
    </div>
  );
}
