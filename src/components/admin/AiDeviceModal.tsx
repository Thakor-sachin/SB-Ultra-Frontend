"use client";

import { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { SPEC_CATEGORY_ORDER, formatDeviceWeight } from "@/lib/device-utils";
import { getSpecCategoryMeta } from "@/lib/spec-categories";
import {
  countExtractedSpecs,
  type AiDeviceApiResponse,
  type AiExtractedDevice,
} from "@/lib/validation/ai-device";

interface AiDeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFillForm: (draft: AiExtractedDevice, missingFields: string[]) => void;
  fillButtonLabel?: string;
}

export function AiDeviceModal({
  isOpen,
  onClose,
  onFillForm,
  fillButtonLabel = "Fill Form",
}: AiDeviceModalProps) {
  const titleId = useId();
  const textareaId = useId();

  const [rawText, setRawText] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiDeviceApiResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isExtracting) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isExtracting, onClose]);

  if (!isOpen) return null;

  const trimmedLength = rawText.trim().length;
  const canExtract = trimmedLength >= 10 && !isExtracting;

  const handleExtract = async () => {
    setError(null);
    setResult(null);

    if (trimmedLength < 10) {
      setError("Paste at least 10 characters of raw device info first.");
      return;
    }

    setIsExtracting(true);
    try {
      const response = await fetch("/api/admin/ai-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });

      const payload = (await response.json().catch(() => null)) as
        | (AiDeviceApiResponse & { error?: undefined })
        | { error?: string }
        | null;

      if (!response.ok) {
        const message =
          payload && "error" in payload && payload.error
            ? payload.error
            : `Extraction failed (HTTP ${response.status}).`;
        setError(message);
        return;
      }

      if (!payload || !("draft" in payload)) {
        setError("Received an unexpected response from the server.");
        return;
      }

      setResult(payload);
    } catch {
      setError("Network error while contacting /api/admin/ai-device. Please try again.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFill = () => {
    if (!result) return;
    onFillForm(result.draft, result.missingFields);
    onClose();
  };

  const handleReset = () => {
    setRawText("");
    setError(null);
    setResult(null);
  };

  const extractedCount = result ? countExtractedSpecs(result.draft) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExtracting) {
          onClose();
        }
      }}
    >
      <div className="relative my-auto flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] bg-[#f8fafc] px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563eb] ring-1 ring-inset ring-blue-100">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id={titleId}
                className="font-display text-lg font-bold tracking-tight text-[#0f172a]"
              >
                AI Mode — Extract Device Specs
              </h2>
              <p className="mt-0.5 text-xs text-[#64748b]">
                Paste raw specs or a press release. Only stated facts are extracted; nothing is auto-published.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isExtracting}
            aria-label="Close AI Mode"
            className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-white hover:text-[#0f172a] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor={textareaId}
                className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
              >
                Raw Device Info
              </label>
              <div className="flex items-center gap-3 text-[11px] text-[#64748b] tabular-nums">
                <span>{rawText.length.toLocaleString("en-US")} / 50,000 chars</span>
                {rawText.length > 0 && !isExtracting && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-semibold text-[#64748b] hover:text-[#0f172a]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <textarea
              id={textareaId}
              rows={8}
              value={rawText}
              disabled={isExtracting}
              onChange={(e) => {
                setRawText(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                "Paste an official spec sheet, launch notes, or raw text here...\n\nExample:\nSamsung Galaxy S25 Ultra\n6.9-inch Dynamic LTPO AMOLED 2X, 120Hz, 2600 nits\nSnapdragon 8 Elite, 12GB RAM, 256GB / 512GB / 1TB\n200MP main, 50MP ultrawide, 50MP 5x telephoto, 10MP 3x\n5000mAh, 45W wired, 15W wireless\n162.8 x 77.6 x 8.2 mm, 218 g\nStarting at $1,299"
              }
              className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-sm leading-relaxed text-[#0f172a] placeholder:text-[#94a3b8] transition-colors focus:border-[#2563eb] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 disabled:opacity-60"
            />
          </div>

          {/* Extract Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#64748b]">
              Powered by server-side Gemini structured JSON output.
            </p>
            <button
              type="button"
              onClick={handleExtract}
              disabled={!canExtract}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f172a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Extracting Specs...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Extract Specs</span>
                </>
              )}
            </button>
          </div>

          {/* Error State */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {/* Extraction Preview */}
          {result && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    Specs Extracted ({extractedCount}{" "}
                    {extractedCount === 1 ? "row" : "rows"})
                  </span>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#64748b] ring-1 ring-inset ring-[#e2e8f0]">
                  {result.model}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-[#e2e8f0] bg-white p-3 text-xs sm:grid-cols-3">
                <div>
                  <dt className="font-medium text-[#64748b]">Brand / Model</dt>
                  <dd className="mt-0.5 font-semibold text-[#0f172a]">
                    {[result.draft.brand, result.draft.name]
                      .filter(Boolean)
                      .join(" ") || "Not stated"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#64748b]">Category</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-[#0f172a]">
                    {result.draft.category ?? "Not stated"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#64748b]">Release Date</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-[#0f172a]">
                    {result.draft.releaseDate ?? "Not stated"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#64748b]">Starting Price</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-[#0f172a]">
                    {result.draft.startingPriceUsd !== null
                      ? `$${result.draft.startingPriceUsd.toLocaleString("en-US")}`
                      : result.draft.startingPriceInr !== null
                      ? `₹${result.draft.startingPriceInr.toLocaleString("en-IN")}`
                      : "Not stated"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="font-medium text-[#64748b]">Dimensions &amp; Weight</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-[#0f172a]">
                    {[
                      result.draft.dimensions.heightMm !== null
                        ? `${result.draft.dimensions.heightMm} mm H`
                        : null,
                      result.draft.dimensions.widthMm !== null
                        ? `${result.draft.dimensions.widthMm} mm W`
                        : null,
                      result.draft.dimensions.thicknessMm !== null
                        ? `${result.draft.dimensions.thicknessMm} mm T`
                        : null,
                      result.draft.dimensions.weightG !== null
                        ? formatDeviceWeight(
                            result.draft.dimensions.weightG,
                            result.draft.category ?? "smartphone"
                          )
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Not stated"}
                  </dd>
                </div>
              </dl>

              {/* Category Row Counts */}
              <div className="flex flex-wrap gap-1.5">
                {SPEC_CATEGORY_ORDER.map((catId) => {
                  const count = result.draft.sections[catId].specs.length;
                  const meta = getSpecCategoryMeta(
                    catId,
                    result.draft.category ?? "smartphone"
                  );
                  return (
                    <span
                      key={catId}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
                        count > 0
                          ? "bg-white text-[#0f172a] ring-1 ring-inset ring-[#e2e8f0]"
                          : "bg-slate-100/80 text-[#94a3b8]"
                      }`}
                    >
                      <span>{meta.shortLabel}:</span>
                      <span>{count}</span>
                    </span>
                  );
                })}
              </div>

              {/* Missing / Unstated Fields Notice */}
              {result.missingFields.length > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Not stated in input ({result.missingFields.length}) — left blank to avoid invented specs:
                    </p>
                    <p className="mt-0.5 text-amber-800">
                      {result.missingFields.join(", ")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isExtracting}
            className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#475569] transition-colors hover:text-[#0f172a] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleFill}
            disabled={!result || isExtracting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{fillButtonLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
