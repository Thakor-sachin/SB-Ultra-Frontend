import { formatDeviceWeight } from "@/lib/device-utils";
import { DeviceImageCarousel } from "@/components/DeviceImageCarousel";
import type { Device } from "@/types/device";

interface DeviceSilhouetteProps {
  device: Device;
  compact?: boolean;
  zoomOnHover?: boolean;
}

function hasValidImageUrl(url?: string): url is string {
  if (!url) return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("/")
  );
}

/**
 * Returns valid, deduplicated gallery image URLs with the primary `imageUrl` first.
 */
export function getDeviceGalleryImages(device: Device): string[] {
  const candidates = [
    device.imageUrl,
    ...(Array.isArray(device.imageUrls) ? device.imageUrls : []),
  ];
  const seen = new Set<string>();
  const images: string[] = [];

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const url = raw.trim();
    if (!hasValidImageUrl(url) || seen.has(url)) continue;
    seen.add(url);
    images.push(url);
  }

  return images;
}

/**
 * Studio-grade hardware visual frame.
 * - Compact catalog cards always render only the primary image with hover zoom.
 * - Detail/hero frames render a smooth native CSS Scroll Snap carousel when
 *   multiple images are present, and the exact single-image frame otherwise.
 */
export function DeviceSilhouette({
  device,
  compact = false,
  zoomOnHover = compact,
}: DeviceSilhouetteProps) {
  const isLaptop = device.category === "laptop";
  const galleryImages = getDeviceGalleryImages(device);
  const primaryImage = galleryImages[0];

  if (!compact && galleryImages.length > 1) {
    return (
      <DeviceImageCarousel
        images={galleryImages}
        altBase={`${device.brand} ${device.name}`}
        finishName={device.finishName}
        finishHex={device.finishHex}
        isLaptop={isLaptop}
      />
    );
  }

  const hoverZoomClass = zoomOnHover
    ? "transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
    : "";

  const framePaddingClass = compact
    ? isLaptop
      ? "aspect-[4/3] px-2 py-3 sm:px-2.5 sm:py-3.5"
      : "aspect-[4/3] p-3 sm:p-4"
    : isLaptop
    ? "h-[280px] gap-3 px-3 py-4 sm:h-[320px] sm:px-4 sm:py-5 lg:h-[360px]"
    : "h-[300px] gap-3 p-4 sm:h-[340px] sm:p-6 lg:h-[380px]";

  return (
    <div
      className={`relative flex w-full min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#e2e8f0] bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9] ${framePaddingClass}`}
    >
      <div className="relative z-10 flex h-full min-h-0 w-full min-w-0 flex-1 items-center justify-center overflow-hidden">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={`${device.brand} ${device.name}`}
            loading={compact ? "lazy" : "eager"}
            decoding="async"
            className={`block h-full w-full max-h-full max-w-full object-contain ${hoverZoomClass}`}
          />
        ) : (
          <>
            {/* Subtle studio floor shadow */}
            <div
              className="pointer-events-none absolute inset-x-10 bottom-2 h-4 rounded-full bg-slate-900/[0.06] blur-md"
              aria-hidden="true"
            />

            {isLaptop ? (
              <svg
                viewBox="0 0 280 180"
                className={`relative z-10 max-h-full w-full object-contain ${hoverZoomClass} ${
                  compact ? "max-w-[240px]" : "max-w-[320px]"
                }`}
                role="img"
                aria-label={`${device.brand} ${device.name} studio silhouette`}
              >
                <rect
                  x="38"
                  y="18"
                  width="204"
                  height="126"
                  rx="10"
                  fill={device.finishHex}
                  stroke="#334155"
                  strokeWidth="1.5"
                  strokeOpacity="0.35"
                />
                <rect x="45" y="25" width="190" height="112" rx="5" fill="#0f172a" />
                <path
                  d="M45 25 L165 25 L95 137 L45 137 Z"
                  fill="#ffffff"
                  fillOpacity="0.06"
                />
                <circle cx="140" cy="30.5" r="1.8" fill="#475569" />
                <text
                  x="140"
                  y="78"
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Inter, system-ui, sans-serif"
                  opacity="0.92"
                >
                  {device.brand.toUpperCase()}
                </text>
                <text
                  x="140"
                  y="95"
                  textAnchor="middle"
                  fill="#93c5fd"
                  fontSize="9"
                  fontWeight="500"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {device.dimensions.thicknessMm} mm · {formatDeviceWeight(device.dimensions.weightG, device.category)}
                </text>
                <path
                  d="M16 144 H264 L256 156 C255 157.5 253 158 251 158 H29 C27 158 25 157.5 24 156 Z"
                  fill={device.finishHex}
                  stroke="#334155"
                  strokeWidth="1.5"
                  strokeOpacity="0.35"
                />
                <rect
                  x="118"
                  y="144"
                  width="44"
                  height="3.5"
                  rx="1.5"
                  fill="#0f172a"
                  fillOpacity="0.22"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 180 240"
                className={`relative z-10 h-full max-h-full w-auto max-w-full ${hoverZoomClass}`}
                role="img"
                aria-label={`${device.brand} ${device.name} studio silhouette`}
              >
                <rect
                  x="34"
                  y="12"
                  width="112"
                  height="216"
                  rx="22"
                  fill={device.finishHex}
                  stroke="#334155"
                  strokeWidth="1.5"
                  strokeOpacity="0.35"
                />
                <rect x="39" y="17" width="102" height="206" rx="18" fill="#0f172a" />
                <path
                  d="M39 17 L110 17 L55 223 L39 223 Z"
                  fill="#ffffff"
                  fillOpacity="0.06"
                />
                <rect x="74" y="25" width="32" height="7" rx="3.5" fill="#1e293b" />
                <text
                  x="90"
                  y="112"
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  fontFamily="Inter, system-ui, sans-serif"
                  opacity="0.92"
                >
                  {device.brand.toUpperCase()}
                </text>
                <text
                  x="90"
                  y="130"
                  textAnchor="middle"
                  fill="#93c5fd"
                  fontSize="8.5"
                  fontWeight="500"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {device.dimensions.thicknessMm} mm
                </text>
                <text
                  x="90"
                  y="144"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8"
                  fontWeight="500"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {device.dimensions.weightG} g
                </text>
                <rect x="31.5" y="64" width="2.5" height="22" rx="1" fill="#64748b" />
                <rect x="31.5" y="92" width="2.5" height="22" rx="1" fill="#64748b" />
                <rect x="146" y="76" width="2.5" height="30" rx="1" fill="#64748b" />
              </svg>
            )}
          </>
        )}
      </div>

      {!compact && (
        <div className="relative z-10 shrink-0 flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-white px-3 py-1 text-xs font-medium text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <span
            className="h-2.5 w-2.5 rounded-full border border-slate-300"
            style={{ backgroundColor: device.finishHex }}
            aria-hidden="true"
          />
          <span>{device.finishName}</span>
        </div>
      )}
    </div>
  );
}
