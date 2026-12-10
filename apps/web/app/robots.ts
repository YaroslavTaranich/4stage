import type { MetadataRoute } from "next";

function normalizeSiteUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export default function robots(): MetadataRoute.Robots {
  const siteUrl = normalizeSiteUrl(process.env.SITE_URL || "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: siteUrl ? `${siteUrl}/sitemap.xml` : undefined,
  };
}
