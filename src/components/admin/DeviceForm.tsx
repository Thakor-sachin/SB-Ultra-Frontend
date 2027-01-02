"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ImagePlus,
  Plus,
  Save,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createDeviceAction,
  updateDeviceAction,
  uploadDeviceImageAction,
} from "@/app/admin/actions";
import { SPEC_CATEGORY_ORDER } from "@/lib/device-utils";
import { getSpecCategoryMeta } from "@/lib/spec-categories";
import {
  AI_DRAFT_STORAGE_KEY,
  type AiExtractedDevice,
} from "@/lib/validation/ai-device";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  slugifyDeviceName,
} from "@/lib/validation/device";
import { AiDeviceModal } from "@/components/admin/AiDeviceModal";
import { SpecCategoryIcon } from "@/components/SpecCategoryIcon";
import type {
  Device,
  DeviceCategory,
  ReleaseStatus,
  SpecCategoryId,
  SpecEntry,
  SpecSection,
} from "@/types/device";

interface DeviceFormProps {
  mode: "create" | "edit";
  initialDevice?: Device;
  storageEnabled: boolean;
  autoOpenAi?: boolean;
  consumeAiDraft?: boolean;
}

const DEFAULT_HIGHLIGHTS: Record<SpecCategoryId, string> = {
  display: "",
  "chipset-ram": "",
  camera: "",
  battery: "",
  "os-storage": "",
  connectivity: "",
};

const UNIT_HINTS_BY_CATEGORY: Record<DeviceCategory, Record<SpecCategoryId, string>> = {
  smartphone: {
    display: "inches, Hz, nits, px",
    "chipset-ram": "nm, GHz, GB",
    camera: "MP, f/, mm, fps",
    battery: "mAh, Wh, W",
    "os-storage": "GB, TB, mm, g",
    connectivity: "Gbps, Wi-Fi, BT, USB-C",
  },
  laptop: {
    display: "inches, Hz, nits, px",
    "chipset-ram": "cores, GHz, TOPS",
    camera: "GB, TB, LPDDR5X, NVMe",
    battery: "Wh, W, USB-C PD",
    "os-storage": "Thunderbolt, HDMI, Wi-Fi, BT",
    connectivity: "OS, mm, kg, chassis",
  },
};

const HIGHLIGHT_PLACEHOLDERS_BY_CATEGORY: Record<
  DeviceCategory,
  Record<SpecCategoryId, string>
> = {
  smartphone: {
    display: 'e.g. 6.9" LTPO OLED, 120 Hz, 2,000 nits',
    "chipset-ram": "e.g. Apple A18 Pro (3 nm), 8 GB RAM",
    camera: "e.g. 48 MP + 48 MP + 12 MP (5x optical)",
    battery: "e.g. 4,685 mAh, 30 W wired / 25 W MagSafe",
    "os-storage": "e.g. iOS 18, 256 GB – 1 TB NVMe",
    connectivity: "e.g. 5G, Wi-Fi 7, BT 5.3, USB-C 10 Gbps",
  },
  laptop: {
    display: 'e.g. 14.2" Liquid Retina XDR, 120 Hz, 1,600 nits',
    "chipset-ram": "e.g. Apple M4 Pro (14-core CPU / 20-core GPU)",
    camera: "e.g. 24 GB unified LPDDR5X, 512 GB NVMe SSD",
    battery: "e.g. 72.4 Wh, 70 W USB-C / MagSafe 3",
    "os-storage": "e.g. 3× Thunderbolt 5, HDMI 2.1, Wi-Fi 6E, BT 5.3",
    connectivity: "e.g. macOS Sequoia, aluminum unibody, 1.6 kg",
  },
};

const DEFAULT_SPEC_LABELS_BY_CATEGORY: Record<
  DeviceCategory,
  Record<SpecCategoryId, string[]>
> = {
  smartphone: {
    display: ["Size & Type", "Resolution", "Refresh Rate", "Peak Brightness", "Protection"],
    "chipset-ram": ["SoC", "CPU", "GPU", "Memory"],
    camera: ["Primary", "Ultrawide", "Telephoto", "Front Camera", "Video"],
    battery: ["Capacity", "Wired Charging", "Wireless Charging"],
    "os-storage": ["Operating System", "Storage Options", "Expandable Storage"],
    connectivity: ["Cellular / I/O", "Wi-Fi", "Bluetooth & NFC", "USB Port"],
  },
  laptop: {
    display: ["Size & Type", "Resolution", "Refresh Rate", "Brightness", "Color Gamut"],
    "chipset-ram": ["Processor", "CPU Cores", "GPU", "NPU / AI Engine"],
    camera: ["Memory (RAM)", "Storage (SSD)", "Upgradability", "Webcam"],
    battery: ["Battery Capacity", "Charging Wattage", "Charger Type", "Rated Runtime"],
    "os-storage": ["Thunderbolt / USB-C", "USB-A / Video Ports", "Wi-Fi", "Bluetooth", "Audio & Card Reader"],
    connectivity: ["Operating System", "Chassis Material", "Keyboard & Trackpad", "Weight & Profile"],
  },
};

function createEmptySections(
  deviceCategory: DeviceCategory = "smartphone"
): Record<SpecCategoryId, SpecSection> {
  return SPEC_CATEGORY_ORDER.reduce(
    (acc, id) => {
      acc[id] = {
        id,
        title: getSpecCategoryMeta(id, deviceCategory).label,
        summary: "",
        specs: DEFAULT_SPEC_LABELS_BY_CATEGORY[deviceCategory][id].map((label) => ({
          label,
          value: "",
        })),
      };
      return acc;
    },
    {} as Record<SpecCategoryId, SpecSection>
  );
}

export function DeviceForm({
  mode,
  initialDevice,
  storageEnabled,
  autoOpenAi = false,
  consumeAiDraft = false,
}: DeviceFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialDevice?.name ?? "");
  const [brand, setBrand] = useState(initialDevice?.brand ?? "");
  const [category, setCategory] = useState<DeviceCategory>(
    initialDevice?.category ?? "smartphone"
  );
  const [slug, setSlug] = useState(initialDevice?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatus>(
    initialDevice?.releaseStatus ?? "released"
  );
  const [releaseDate, setReleaseDate] = useState(
    initialDevice?.releaseDate ?? new Date().toISOString().slice(0, 10)
  );
  const [startingPriceUsd, setStartingPriceUsd] = useState(
    initialDevice?.startingPriceUsd?.toString() ?? "999"
  );
  const [startingPriceInr, setStartingPriceInr] = useState(
    initialDevice?.startingPriceInr?.toString() ?? ""
  );
  const [regionVariant, setRegionVariant] = useState<string>(
    initialDevice?.region_variant?.trim() || "India"
  );
  const [skuNote, setSkuNote] = useState(initialDevice?.sku_note ?? "");
  const [featured, setFeatured] = useState(initialDevice?.featured ?? false);
  const [tagline, setTagline] = useState(initialDevice?.tagline ?? "");
  const [overview, setOverview] = useState(initialDevice?.overview ?? "");
  const [imageUrl, setImageUrl] = useState(initialDevice?.imageUrl ?? "");
  const [imageUrls, setImageUrls] = useState<string[]>(() => {
    const primary = initialDevice?.imageUrl?.trim();
    const seen = new Set<string>(primary ? [primary] : []);
    const extras: string[] = [];
    for (const raw of initialDevice?.imageUrls ?? []) {
      const trimmed = raw.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      extras.push(trimmed);
    }
    return extras;
  });
  const [finishName, setFinishName] = useState(
    initialDevice?.finishName ?? "Obsidian Black"
  );
  const [finishHex, setFinishHex] = useState(
    initialDevice?.finishHex ?? "#1e293b"
  );

  const [heightMm, setHeightMm] = useState(
    initialDevice?.dimensions.heightMm?.toString() ?? ""
  );
  const [widthMm, setWidthMm] = useState(
    initialDevice?.dimensions.widthMm?.toString() ?? ""
  );
  const [thicknessMm, setThicknessMm] = useState(
    initialDevice?.dimensions.thicknessMm?.toString() ?? ""
  );
  const [weightG, setWeightG] = useState(
    initialDevice?.dimensions.weightG?.toString() ?? ""
  );

  const [highlights, setHighlights] = useState<Record<SpecCategoryId, string>>(
    initialDevice ? { ...initialDevice.highlights } : { ...DEFAULT_HIGHLIGHTS }
  );
  const [sections, setSections] = useState<Record<SpecCategoryId, SpecSection>>(
    initialDevice
      ? structuredClone(initialDevice.sections)
      : createEmptySections("smartphone")
  );

  const [prosText, setProsText] = useState((initialDevice?.pros ?? []).join("\n"));
  const [consText, setConsText] = useState((initialDevice?.cons ?? []).join("\n"));
  const [amazonUrl, setAmazonUrl] = useState(
    initialDevice?.affiliateLinks?.amazonUrl ?? ""
  );
  const [flipkartUrl, setFlipkartUrl] = useState(
    initialDevice?.affiliateLinks?.flipkartUrl ?? ""
  );

  const [isUploading, setIsUploading] = useState(false);
  const [isGalleryUploading, setIsGalleryUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [galleryUploadError, setGalleryUploadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(autoOpenAi);
  const [aiBanner, setAiBanner] = useState<{ missingFields: string[] } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const applyAiDraft = useCallback(
    (draft: AiExtractedDevice, missingFields: string[]) => {
      const nextBrand = draft.brand ?? (mode === "edit" ? brand : "");
      const nextName = draft.name ?? (mode === "edit" ? name : "");

      setBrand(nextBrand);
      setName(nextName);
      if (draft.category) setCategory(draft.category);

      if (draft.slug) {
        setSlug(draft.slug);
        setSlugTouched(true);
      } else if (nextBrand && nextName && mode === "create") {
        setSlug(slugifyDeviceName(nextBrand, nextName));
      } else if (mode === "create") {
        setSlug("");
        setSlugTouched(false);
      }

      if (draft.releaseStatus) setReleaseStatus(draft.releaseStatus);
      setReleaseDate(
        draft.releaseDate ?? (mode === "edit" ? releaseDate : "")
      );
      setStartingPriceUsd(
        draft.startingPriceUsd !== null
          ? String(draft.startingPriceUsd)
          : mode === "edit"
          ? startingPriceUsd
          : ""
      );
      setStartingPriceInr(
        draft.startingPriceInr !== null
          ? String(draft.startingPriceInr)
          : mode === "edit"
          ? startingPriceInr
          : ""
      );

      // Never auto-feature or auto-publish from AI Mode.
      if (mode === "create") setFeatured(false);

      setTagline(draft.tagline ?? (mode === "edit" ? tagline : ""));
      setOverview(draft.overview ?? (mode === "edit" ? overview : ""));
      setFinishName(draft.finishName ?? (mode === "edit" ? finishName : ""));
      setFinishHex(draft.finishHex ?? (mode === "edit" ? finishHex : ""));

      setHeightMm(
        draft.dimensions.heightMm !== null
          ? String(draft.dimensions.heightMm)
          : mode === "edit"
          ? heightMm
          : ""
      );
      setWidthMm(
        draft.dimensions.widthMm !== null
          ? String(draft.dimensions.widthMm)
          : mode === "edit"
          ? widthMm
          : ""
      );
      setThicknessMm(
        draft.dimensions.thicknessMm !== null
          ? String(draft.dimensions.thicknessMm)
          : mode === "edit"
          ? thicknessMm
          : ""
      );
      setWeightG(
        draft.dimensions.weightG !== null
          ? String(draft.dimensions.weightG)
          : mode === "edit"
          ? weightG
          : ""
      );

      setHighlights((prev) =>
        SPEC_CATEGORY_ORDER.reduce(
          (acc, id) => {
            acc[id] = draft.highlights[id] ?? (mode === "edit" ? prev[id] : "");
            return acc;
          },
          {} as Record<SpecCategoryId, string>
        )
      );

      const effectiveCategory: DeviceCategory = draft.category ?? category;
      setSections((prev) =>
        SPEC_CATEGORY_ORDER.reduce(
          (acc, id) => {
            const incoming = draft.sections[id];
            const hasIncomingSpecs = incoming.specs.length > 0;
            const nextSpecs = hasIncomingSpecs
              ? incoming.specs.map((row) => ({ ...row }))
              : mode === "edit"
              ? prev[id].specs
              : [{ label: "", value: "" }];

            acc[id] = {
              id,
              title: getSpecCategoryMeta(id, effectiveCategory).label,
              summary:
                incoming.summary ?? (mode === "edit" ? prev[id].summary : ""),
              specs: nextSpecs,
            };
            return acc;
          },
          {} as Record<SpecCategoryId, SpecSection>
        )
      );

      if (draft.pros.length > 0 || mode === "create") {
        setProsText(draft.pros.join("\n"));
      }
      if (draft.cons.length > 0 || mode === "create") {
        setConsText(draft.cons.join("\n"));
      }

      setSubmitError(null);
      setFieldErrors({});
      setSuccessMsg(null);
      setAiBanner({ missingFields });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [
      mode,
      brand,
      name,
      category,
      releaseDate,
      startingPriceUsd,
      startingPriceInr,
      tagline,
      overview,
      finishName,
      finishHex,
      heightMm,
      widthMm,
      thicknessMm,
      weightG,
    ]
  );

  // Consume a draft transferred from the /admin AI Mode modal once on mount.
  const consumedRef = useRef(false);
  useEffect(() => {
    if (!consumeAiDraft || mode !== "create" || consumedRef.current) return;
    consumedRef.current = true;

    try {
      const raw = window.sessionStorage.getItem(AI_DRAFT_STORAGE_KEY);
      if (!raw) return;
      window.sessionStorage.removeItem(AI_DRAFT_STORAGE_KEY);

      const parsed = JSON.parse(raw) as {
        draft?: AiExtractedDevice;
        missingFields?: string[];
      };
      if (parsed?.draft) {
        applyAiDraft(parsed.draft, parsed.missingFields ?? []);
      }
    } catch {
      // Ignore malformed sessionStorage payload cleanly.
    }
  }, [consumeAiDraft, mode, applyAiDraft]);

  const handleCategoryChange = (nextCategory: DeviceCategory) => {
    setCategory(nextCategory);
    setSections((prev) =>
      SPEC_CATEGORY_ORDER.reduce(
        (acc, id) => {
          const current = prev[id];
          const allValuesEmpty = current.specs.every(
            (row) => row.value.trim().length === 0
          );
          acc[id] = {
            ...current,
            title: getSpecCategoryMeta(id, nextCategory).label,
            specs:
              mode === "create" && allValuesEmpty
                ? DEFAULT_SPEC_LABELS_BY_CATEGORY[nextCategory][id].map((label) => ({
                    label,
                    value: "",
                  }))
                : current.specs,
          };
          return acc;
        },
        {} as Record<SpecCategoryId, SpecSection>
      )
    );
  };

  const handleIdentityChange = (nextBrand: string, nextName: string) => {
    setBrand(nextBrand);
    setName(nextName);
    if (!slugTouched) {
      setSlug(slugifyDeviceName(nextBrand, nextName));
    }
  };

  const handleSpecRowChange = (
    catId: SpecCategoryId,
    index: number,
    key: keyof SpecEntry,
    value: string
  ) => {
    setSections((prev) => {
      const nextSpecs = [...prev[catId].specs];
      nextSpecs[index] = { ...nextSpecs[index], [key]: value };
      return {
        ...prev,
        [catId]: { ...prev[catId], specs: nextSpecs },
      };
    });
  };

  const handleAddSpecRow = (catId: SpecCategoryId) => {
    setSections((prev) => ({
      ...prev,
      [catId]: {
        ...prev[catId],
        specs: [...prev[catId].specs, { label: "", value: "" }],
      },
    }));
  };

  const handleRemoveSpecRow = (catId: SpecCategoryId, index: number) => {
    setSections((prev) => {
      const nextSpecs = prev[catId].specs.filter((_, i) => i !== index);
      return {
        ...prev,
        [catId]: {
          ...prev[catId],
          specs: nextSpecs.length > 0 ? nextSpecs : [{ label: "", value: "" }],
        },
      };
    });
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
      )
    ) {
      setUploadError("Please select a JPEG, PNG, WebP, or AVIF image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }

    if (!storageEnabled) {
      setUploadError(
        "Supabase Storage is not connected yet. Paste a local (/images/...) or HTTPS image URL below for dev previews."
      );
      return;
    }

    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const result = await uploadDeviceImageAction(fd);
      if (!result.ok || !result.data) {
        setUploadError(result.error ?? "Upload failed.");
      } else {
        setImageUrl(result.data.url);
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleGalleryUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setGalleryUploadError(null);

    if (!storageEnabled) {
      setGalleryUploadError(
        "Supabase Storage is not connected yet. Click '+ Add Image URL' to paste local (/images/...) or HTTPS URLs."
      );
      if (galleryFileInputRef.current) galleryFileInputRef.current.value = "";
      return;
    }

    const errors: string[] = [];
    const uploadedUrls: string[] = [];
    setIsGalleryUploading(true);

    try {
      for (const file of files) {
        if (
          !ALLOWED_IMAGE_MIME_TYPES.includes(
            file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
          )
        ) {
          errors.push(`${file.name}: unsupported format (use JPEG, PNG, WebP, or AVIF).`);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          errors.push(`${file.name}: exceeds 5 MB limit.`);
          continue;
        }

        const fd = new FormData();
        fd.append("file", file);
        const result = await uploadDeviceImageAction(fd);
        if (!result.ok || !result.data) {
          errors.push(`${file.name}: ${result.error ?? "Upload failed."}`);
        } else {
          uploadedUrls.push(result.data.url);
        }
      }

      if (uploadedUrls.length > 0) {
        setImageUrls((prev) => {
          const primary = imageUrl.trim();
          const seen = new Set<string>([
            ...(primary ? [primary] : []),
            ...prev.map((u) => u.trim()).filter(Boolean),
          ]);
          const next = [...prev];
          for (const url of uploadedUrls) {
            if (!seen.has(url)) {
              seen.add(url);
              next.push(url);
            }
          }
          return next;
        });
      }

      if (errors.length > 0) {
        setGalleryUploadError(errors.join(" "));
      }
    } finally {
      setIsGalleryUploading(false);
      if (galleryFileInputRef.current) {
        galleryFileInputRef.current.value = "";
      }
    }
  };

  const handleAddGalleryUrl = () => {
    setGalleryUploadError(null);
    setImageUrls((prev) => [...prev, ""]);
  };

  const handleGalleryUrlChange = (index: number, value: string) => {
    setImageUrls((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleMoveGalleryImage = (index: number, direction: -1 | 1) => {
    setImageUrls((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
    });
  };

  const handleSetAsPrimary = (index: number) => {
    const promoted = imageUrls[index]?.trim() ?? "";
    if (!promoted) return;
    const previousPrimary = imageUrl.trim();
    setImageUrl(promoted);
    setImageUrls((prev) => {
      const remaining = prev.filter((_, i) => i !== index);
      if (
        previousPrimary &&
        previousPrimary !== promoted &&
        !remaining.some((u) => u.trim() === previousPrimary)
      ) {
        return [previousPrimary, ...remaining];
      }
      return remaining;
    });
  };

  const handleRemoveGalleryImage = (index: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});
    setSuccessMsg(null);

    const cleanedSections = SPEC_CATEGORY_ORDER.reduce(
      (acc, id) => {
        const filteredSpecs = sections[id].specs
          .map((row) => ({
            label: row.label.trim(),
            value: row.value.trim(),
          }))
          .filter((row) => row.label.length > 0 && row.value.length > 0);

        acc[id] = {
          id,
          title: getSpecCategoryMeta(id, category).label,
          summary: sections[id].summary.trim(),
          specs: filteredSpecs,
        };
        return acc;
      },
      {} as Record<SpecCategoryId, SpecSection>
    );

    const payload = {
      slug: slug.trim().toLowerCase(),
      name: name.trim(),
      brand: brand.trim(),
      category,
      releaseStatus,
      releaseDate,
      startingPriceUsd: Number(startingPriceUsd || 0),
      startingPriceInr: startingPriceInr.trim()
        ? Number(startingPriceInr)
        : "",
      region_variant: regionVariant.trim() || "India",
      sku_note: skuNote.trim() || null,
      featured,
      tagline: tagline.trim(),
      imageUrl: imageUrl.trim(),
      imageUrls: (() => {
        const primary = imageUrl.trim();
        const seen = new Set<string>(primary ? [primary] : []);
        const cleaned: string[] = [];
        for (const raw of imageUrls) {
          const trimmed = raw.trim();
          if (!trimmed || seen.has(trimmed)) continue;
          seen.add(trimmed);
          cleaned.push(trimmed);
        }
        return cleaned;
      })(),
      overview: overview.trim(),
      finishName: finishName.trim() || "Obsidian Black",
      finishHex: finishHex.trim() || "#1e293b",
      dimensions: {
        heightMm: Number(heightMm || 0),
        widthMm: Number(widthMm || 0),
        thicknessMm: Number(thicknessMm || 0),
        weightG: Number(weightG || 0),
      },
      highlights: SPEC_CATEGORY_ORDER.reduce(
        (acc, id) => {
          acc[id] = highlights[id].trim();
          return acc;
        },
        {} as Record<SpecCategoryId, string>
      ),
      sections: cleanedSections,
      pros: prosText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      cons: consText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      affiliateLinks: {
        amazonUrl: amazonUrl.trim(),
        flipkartUrl: flipkartUrl.trim(),
      },
    };

    startTransition(async () => {
      const result =
        mode === "edit" && initialDevice
          ? await updateDeviceAction(initialDevice.id, payload)
          : await createDeviceAction(payload);

      if (!result.ok) {
        setSubmitError(result.error ?? "Failed to save device.");
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setSuccessMsg(
        mode === "edit"
          ? "Device updated successfully."
          : "Device created successfully."
      );
      router.push("/admin");
      router.refresh();
    });
  };

  const inputClass =
    "w-full rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-sm text-[#0f172a] placeholder:text-[#94a3b8] transition-colors focus:border-[#2563eb] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20";
  const labelClass =
    "block text-[11px] font-semibold uppercase tracking-wider text-[#475569] mb-1";

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 pb-24 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748b] hover:text-[#0f172a]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to catalog</span>
          </Link>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-3xl">
            {mode === "edit" ? `Edit ${initialDevice?.name ?? "Device"}` : "Add New Device"}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setAiModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-[#2563eb] transition-colors hover:border-[#2563eb] hover:bg-blue-100/70"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>AI Mode</span>
        </button>
      </div>

      {aiBanner && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">
                AI Mode populated this form — nothing has been saved or published yet.
              </p>
              <p className="text-xs text-blue-900">
                {aiBanner.missingFields.length > 0
                  ? `Unstated fields left blank (complete before publishing): ${aiBanner.missingFields.join(", ")}.`
                  : "Review every extracted spec carefully, add an image if needed, then click Publish Device."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAiBanner(null)}
            aria-label="Dismiss AI Mode notice"
            className="shrink-0 rounded-md p-1 text-blue-700 hover:bg-blue-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Feedback Alerts */}
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">{submitError}</p>
            {Object.keys(fieldErrors).length > 0 && (
              <ul className="list-disc pl-4 text-xs">
                {Object.entries(fieldErrors).map(([field, messages]) =>
                  messages?.length ? (
                    <li key={field}>
                      <span className="font-semibold">{field}:</span>{" "}
                      {messages.join(", ")}
                    </li>
                  ) : null
                )}
              </ul>
            )}
          </div>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1. Core Identity & Metadata */}
      <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#e2e8f0] pb-3">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            Core Details
          </h2>
          <p className="text-xs text-[#64748b]">
            Brand identity, routing slug, pricing, release status, and global dimensions.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="dev-brand" className={labelClass}>
              Brand *
            </label>
            <input
              id="dev-brand"
              required
              value={brand}
              onChange={(e) => handleIdentityChange(e.target.value, name)}
              placeholder="Apple"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dev-name" className={labelClass}>
              Device Name *
            </label>
            <input
              id="dev-name"
              required
              value={name}
              onChange={(e) => handleIdentityChange(brand, e.target.value)}
              placeholder="iPhone 17 Pro Max"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dev-category" className={labelClass}>
              Category *
            </label>
            <select
              id="dev-category"
              value={category}
              onChange={(e) =>
                handleCategoryChange(e.target.value as DeviceCategory)
              }
              className={inputClass}
            >
              <option value="smartphone">Smartphone</option>
              <option value="laptop">Laptop</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="dev-slug" className={labelClass}>
              URL Slug *
            </label>
            <div className="flex items-center rounded-lg border border-[#e2e8f0] bg-[#f8fafc] focus-within:border-[#2563eb] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563eb]/20">
              <span className="pl-3 text-xs font-mono text-[#64748b]">
                /device/
              </span>
              <input
                id="dev-slug"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                placeholder="apple-iphone-17-pro-max"
                className="w-full bg-transparent px-1 py-2 font-mono text-sm text-[#0f172a] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dev-status" className={labelClass}>
              Release Status *
            </label>
            <select
              id="dev-status"
              value={releaseStatus}
              onChange={(e) => setReleaseStatus(e.target.value as ReleaseStatus)}
              className={inputClass}
            >
              <option value="released">Released</option>
              <option value="upcoming">Upcoming</option>
              <option value="rumored">Rumored</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </div>

          <div>
            <label htmlFor="dev-release-date" className={labelClass}>
              Release Date *
            </label>
            <input
              id="dev-release-date"
              type="date"
              required
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="dev-price-usd" className={labelClass}>
              Starting Price (USD) *
            </label>
            <input
              id="dev-price-usd"
              type="number"
              min="0"
              required
              value={startingPriceUsd}
              onChange={(e) => setStartingPriceUsd(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="dev-price-inr" className={labelClass}>
              Starting Price (INR, optional)
            </label>
            <input
              id="dev-price-inr"
              type="number"
              min="0"
              value={startingPriceInr}
              onChange={(e) => setStartingPriceInr(e.target.value)}
              placeholder="144900"
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="dev-region-variant" className={labelClass}>
              Region / Variant
            </label>
            <select
              id="dev-region-variant"
              value={regionVariant}
              onChange={(e) => setRegionVariant(e.target.value)}
              className={inputClass}
            >
              <option value="India">India Variant</option>
              <option value="Global">Global Variant</option>
              <option value="SKU Varies">SKU Varies (India / Global)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="dev-sku-note" className={labelClass}>
              SKU / Regional Difference Note (optional)
            </label>
            <input
              id="dev-sku-note"
              value={skuNote}
              maxLength={280}
              onChange={(e) => setSkuNote(e.target.value)}
              placeholder="e.g., India model has 16GB RAM; global SKU also offers 32GB"
              className={inputClass}
            />
          </div>
        </div>

        {/* Dimensions & Finish */}
        <div className="grid gap-4 border-t border-[#f1f5f9] pt-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label htmlFor="dim-h" className={labelClass}>
              Height (mm)
            </label>
            <input
              id="dim-h"
              type="number"
              step="0.01"
              min="0"
              value={heightMm}
              onChange={(e) => setHeightMm(e.target.value)}
              placeholder="163.0"
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="dim-w" className={labelClass}>
              Width (mm)
            </label>
            <input
              id="dim-w"
              type="number"
              step="0.01"
              min="0"
              value={widthMm}
              onChange={(e) => setWidthMm(e.target.value)}
              placeholder="77.6"
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="dim-t" className={labelClass}>
              Thickness (mm)
            </label>
            <input
              id="dim-t"
              type="number"
              step="0.01"
              min="0"
              value={thicknessMm}
              onChange={(e) => setThicknessMm(e.target.value)}
              placeholder="8.25"
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="dim-g" className={labelClass}>
              {category === "laptop" ? "Weight (g · shown as kg)" : "Weight (g)"}
            </label>
            <input
              id="dim-g"
              type="number"
              step="1"
              min="0"
              value={weightG}
              onChange={(e) => setWeightG(e.target.value)}
              placeholder={category === "laptop" ? "1450" : "227"}
              className={`${inputClass} tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="dev-finish" className={labelClass}>
              Finish Name
            </label>
            <input
              id="dev-finish"
              value={finishName}
              onChange={(e) => setFinishName(e.target.value)}
              placeholder="Desert Titanium"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="dev-hex" className={labelClass}>
              Finish Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Pick finish color"
                value={/^#[0-9a-fA-F]{6}$/.test(finishHex) ? finishHex : "#1e293b"}
                onChange={(e) => setFinishHex(e.target.value)}
                className="h-9 w-10 cursor-pointer rounded-md border border-[#e2e8f0] bg-white p-0.5"
              />
              <input
                id="dev-hex"
                value={finishHex}
                onChange={(e) => setFinishHex(e.target.value)}
                className={`${inputClass} font-mono text-xs`}
              />
            </div>
          </div>
        </div>

        {/* Tagline, Overview & Featured Toggle */}
        <div className="space-y-4 border-t border-[#f1f5f9] pt-4">
          <div>
            <label htmlFor="dev-tagline" className={labelClass}>
              Short Tagline *
            </label>
            <input
              id="dev-tagline"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="One-line objective hardware summary displayed beneath the H1."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dev-overview" className={labelClass}>
              Short Original Editorial Overview * (AdSense thin-content safeguard)
            </label>
            <textarea
              id="dev-overview"
              required
              rows={3}
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              placeholder="2–3 crisp, original sentences summarizing hardware positioning, thermals, display, and key trade-offs..."
              className={inputClass}
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#0f172a]">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-[#cbd5e1] text-[#2563eb] focus:ring-[#2563eb]"
            />
            <span>Feature this device on the SB Ultra home page hero card</span>
          </label>
        </div>
      </section>

      {/* 2. Spec-Card Images & Multi-Image Gallery */}
      <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#e2e8f0] pb-3">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            Spec-Card Images &amp; Gallery
          </h2>
          <p className="text-xs text-[#64748b]">
            Uploaded securely to the Supabase Storage{" "}
            <code className="rounded bg-[#f1f5f9] px-1 py-0.5 font-mono text-[11px]">
              device-images
            </code>{" "}
            bucket (JPEG, PNG, WebP, or AVIF — max 5 MB). Image #1 is used on catalog cards; adding extra images enables the swipeable carousel on hero &amp; device pages.
          </p>
        </div>

        {/* Primary Image (#1) */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563eb]">
            Image #1 — Primary Image
          </p>
          <div className="grid gap-5 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-4">
              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-3">
                {imageUrl ? (
                  <>
                    <img
                      src={imageUrl}
                      alt="Primary spec-card preview"
                      className="block h-full w-full max-h-full max-w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      aria-label="Remove primary image"
                      className="absolute right-2 top-2 rounded-full border border-[#e2e8f0] bg-white p-1 text-[#64748b] shadow-xs hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <div className="text-center text-xs text-[#64748b]">
                    <ImagePlus className="mx-auto mb-1.5 h-6 w-6 text-[#94a3b8]" aria-hidden="true" />
                    <p>No primary image</p>
                    <p className="text-[11px] text-[#94a3b8]">Studio silhouette active</p>
                  </div>
                )}
              </div>
            </div>

            <div className="sm:col-span-8 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2 text-sm font-semibold text-[#0f172a] transition-colors hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>{isUploading ? "Uploading..." : "Upload Primary Image"}</span>
                </button>
                {!storageEnabled && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                    Local dev mode — paste URL below
                  </span>
                )}
              </div>

              {uploadError && (
                <p className="text-xs font-medium text-rose-600">{uploadError}</p>
              )}

              <div>
                <label htmlFor="dev-image-url" className={labelClass}>
                  Primary Image URL (auto-filled after upload or paste local / HTTPS URL)
                </label>
                <input
                  id="dev-image-url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /images/iphone-16-pro-max.webp"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Additional Gallery Images (#2+) */}
        <div className="space-y-4 border-t border-[#e2e8f0] pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0f172a]">
                Additional Gallery Images
              </h3>
              <p className="text-xs text-[#64748b]">
                Upload multiple angles at once or paste extra URLs to power the carousel.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={galleryFileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleGalleryUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={isGalleryUploading}
                onClick={() => galleryFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-1.5 text-xs font-semibold text-[#0f172a] transition-colors hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isGalleryUploading ? "Uploading..." : "Upload Multiple"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleAddGalleryUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-[#2563eb] transition-colors hover:border-[#2563eb] hover:bg-blue-100/70"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Image URL</span>
              </button>
            </div>
          </div>

          {galleryUploadError && (
            <p className="text-xs font-medium text-rose-600">{galleryUploadError}</p>
          )}

          {imageUrls.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-6 text-center text-xs text-[#64748b]">
              No additional gallery images yet. Single-image devices display cleanly with no carousel controls.
            </div>
          ) : (
            <div className="space-y-3">
              {imageUrls.map((url, idx) => {
                const trimmed = url.trim();
                const hasPreview =
                  trimmed.startsWith("https://") ||
                  trimmed.startsWith("http://") ||
                  trimmed.startsWith("/");

                return (
                  <div
                    key={`gallery-row-${idx}`}
                    className="flex flex-col gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md bg-white text-[11px] font-bold text-[#64748b] tabular-nums ring-1 ring-inset ring-[#e2e8f0]">
                        #{idx + 2}
                      </span>
                      <div className="relative flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#e2e8f0] bg-white p-1.5">
                        {hasPreview ? (
                          <img
                            src={trimmed}
                            alt={`Gallery image ${idx + 2}`}
                            className="block h-full w-full max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <ImagePlus
                            className="h-5 w-5 text-[#94a3b8]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <label htmlFor={`gallery-url-${idx}`} className="sr-only">
                        Gallery image {idx + 2} URL
                      </label>
                      <input
                        id={`gallery-url-${idx}`}
                        value={url}
                        onChange={(e) =>
                          handleGalleryUrlChange(idx, e.target.value)
                        }
                        placeholder="https://... or /images/device-side.webp"
                        className="w-full rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 font-mono text-xs text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                      <button
                        type="button"
                        disabled={!hasPreview}
                        onClick={() => handleSetAsPrimary(idx)}
                        title="Promote to Primary Image (#1)"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#475569] transition-colors hover:border-[#2563eb] hover:text-[#2563eb] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Star className="h-3 w-3" aria-hidden="true" />
                        <span>Set as Primary</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveGalleryImage(idx, -1)}
                        aria-label={`Move gallery image ${idx + 2} up`}
                        title="Move Up"
                        className="rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#64748b] transition-colors hover:border-[#cbd5e1] hover:text-[#0f172a] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === imageUrls.length - 1}
                        onClick={() => handleMoveGalleryImage(idx, 1)}
                        aria-label={`Move gallery image ${idx + 2} down`}
                        title="Move Down"
                        className="rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#64748b] transition-colors hover:border-[#cbd5e1] hover:text-[#0f172a] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryImage(idx)}
                        aria-label={`Remove gallery image ${idx + 2}`}
                        title="Remove"
                        className="rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#94a3b8] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. All 6 Core Spec Categories */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0f172a]">
            6 Core Specification Categories
          </h2>
          <p className="text-xs text-[#64748b]">
            Use consistent global metric units: mm, g, mAh, Wh, inches, W, MP, Hz, nits, GB/TB.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {SPEC_CATEGORY_ORDER.map((catId) => {
            const meta = getSpecCategoryMeta(catId, category);
            const section = sections[catId];
            const unitHint = UNIT_HINTS_BY_CATEGORY[category][catId];
            const highlightPlaceholder =
              HIGHLIGHT_PLACEHOLDERS_BY_CATEGORY[category][catId];

            return (
              <div
                key={catId}
                className="rounded-2xl border border-[#e2e8f0] bg-white p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#f1f5f9] pb-3">
                  <div className="flex items-center gap-2.5">
                    <SpecCategoryIcon
                      categoryId={catId}
                      deviceCategory={category}
                      size="md"
                    />
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0f172a]">
                        {meta.label}
                      </h3>
                      <p className="text-[11px] text-[#64748b]">
                        Units: {unitHint}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor={`hl-${catId}`} className={labelClass}>
                    {meta.label} Highlight *
                  </label>
                  <input
                    id={`hl-${catId}`}
                    required
                    value={highlights[catId]}
                    onChange={(e) =>
                      setHighlights((prev) => ({ ...prev, [catId]: e.target.value }))
                    }
                    placeholder={highlightPlaceholder}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor={`sum-${catId}`} className={labelClass}>
                    Section Summary
                  </label>
                  <input
                    id={`sum-${catId}`}
                    value={section.summary}
                    onChange={(e) =>
                      setSections((prev) => ({
                        ...prev,
                        [catId]: { ...prev[catId], summary: e.target.value },
                      }))
                    }
                    placeholder={`One-line subtitle for the ${meta.label} card`}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={labelClass}>Detailed Spec Rows</span>
                    <button
                      type="button"
                      onClick={() => handleAddSpecRow(catId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add row</span>
                    </button>
                  </div>

                  {section.specs.map((row, idx) => (
                    <div key={`${catId}-${idx}`} className="flex items-center gap-2">
                      <input
                        value={row.label}
                        onChange={(e) =>
                          handleSpecRowChange(catId, idx, "label", e.target.value)
                        }
                        placeholder="Label"
                        aria-label={`${meta.label} row ${idx + 1} label`}
                        className="w-2/5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-xs text-[#0f172a] focus:border-[#2563eb] focus:bg-white focus:outline-none"
                      />
                      <input
                        value={row.value}
                        onChange={(e) =>
                          handleSpecRowChange(catId, idx, "value", e.target.value)
                        }
                        placeholder="Value (with units)"
                        aria-label={`${meta.label} row ${idx + 1} value`}
                        className="w-3/5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-xs text-[#0f172a] tabular-nums focus:border-[#2563eb] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecRow(catId, idx)}
                        aria-label={`Remove ${meta.label} row ${idx + 1}`}
                        className="shrink-0 rounded-md p-1.5 text-[#94a3b8] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Pros, Cons & Affiliate Links */}
      <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#e2e8f0] pb-3">
          <h2 className="font-display text-lg font-bold text-[#0f172a]">
            Summary Points &amp; Affiliate Links
          </h2>
          <p className="text-xs text-[#64748b]">
            Enter one bullet per line for strengths and trade-offs. Outbound affiliate links automatically apply sponsored rel attributes.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="dev-pros" className={labelClass}>
              Hardware Strengths (one per line)
            </label>
            <textarea
              id="dev-pros"
              rows={3}
              value={prosText}
              onChange={(e) => setProsText(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="dev-cons" className={labelClass}>
              Trade-offs (one per line)
            </label>
            <textarea
              id="dev-cons"
              rows={3}
              value={consText}
              onChange={(e) => setConsText(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="dev-amazon" className={labelClass}>
              Amazon Affiliate URL
            </label>
            <input
              id="dev-amazon"
              type="url"
              value={amazonUrl}
              onChange={(e) => setAmazonUrl(e.target.value)}
              placeholder="https://www.amazon.com/..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="dev-flipkart" className={labelClass}>
              Flipkart Affiliate URL
            </label>
            <input
              id="dev-flipkart"
              type="url"
              value={flipkartUrl}
              onChange={(e) => setFlipkartUrl(e.target.value)}
              placeholder="https://www.flipkart.com/..."
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Sticky Action Bar */}
      <div className="sticky bottom-16 z-30 flex items-center justify-between gap-3 rounded-2xl border border-[#e2e8f0] bg-white/95 p-4 shadow-sm backdrop-blur-sm md:bottom-4">
        <Link
          href="/admin"
          className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#475569] hover:text-[#0f172a]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending || isUploading || isGalleryUploading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>
            {isPending
              ? "Saving..."
              : mode === "edit"
              ? "Save Changes"
              : "Publish Device"}
          </span>
        </button>
      </div>

      <AiDeviceModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onFillForm={applyAiDraft}
      />
    </form>
  );
}
