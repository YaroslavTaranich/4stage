import type { MetadataRoute } from "next";

import { getSeoPages } from "lib/api";

function normalizeSiteUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = normalizeSiteUrl(process.env.SITE_URL || "");
  if (!siteUrl) return [];

  const seo = await getSeoPages();

  return seo.pages.map((page) => ({
    url: `${siteUrl}/${encodeURIComponent(page.slug)}`,
  }));
}
