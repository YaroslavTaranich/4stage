import type { MetadataRoute } from "next";

import { getPublicPages } from "lib/public-pages";

export const dynamic = "force-dynamic";

function normalizeSiteUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = normalizeSiteUrl(process.env.SITE_URL || "");
  if (!siteUrl) return [];

  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl },
    { url: `${siteUrl}/privacy-policy` },
  ];

  try {
    const pages = await getPublicPages();
    return [...staticPages, ...pages.map((page) => ({ url: `${siteUrl}${page.path}` }))];
  } catch {
    return staticPages;
  }
}
