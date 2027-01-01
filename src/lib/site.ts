export const SITE_CONFIG = {
  name: "SB Ultra",
  wordmarkPrimary: "SB",
  wordmarkAccent: "ULTRA",
  domain: "https://sbultra.com",
  tagline: "Specs-first hardware intelligence for smartphones and laptops.",
  description:
    "No-fluff, visual-first hardware specifications for flagship smartphones and laptops. Global metric units, clean comparison grids, and original editorial overviews.",
  contactEmail: "editorial@sbultra.com",
  lastUpdated: "December 31, 2026",
} as const;

export const LEGAL_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
] as const;

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return SITE_CONFIG.domain;
}
