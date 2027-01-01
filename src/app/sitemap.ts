import type { MetadataRoute } from "next";
import { getAllDevices } from "@/lib/devices";
import { getSiteUrl, LEGAL_LINKS } from "@/lib/site";

export const revalidate = 3600;

function toValidDate(input?: string): Date {
  if (!input) return new Date();
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const devices = await getAllDevices();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...LEGAL_LINKS.map((link) => ({
      url: `${siteUrl}${link.href}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];

  const deviceRoutes: MetadataRoute.Sitemap = devices.map((device) => ({
    url: `${siteUrl}/device/${device.slug}`,
    lastModified: toValidDate(device.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...deviceRoutes];
}
