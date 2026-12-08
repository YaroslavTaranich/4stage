import "server-only";

import { cache } from "react";

export type Breadcrumb = { title: string; href?: string };

export type PublicPage = {
  id: number;
  slug: string;
  title: string;
  path: string;
  breadcrumbs?: Breadcrumb[];
};

export const getPublicPageIndex = cache(async () => {
  const baseUrl = process.env.PAYLOAD_URL?.trim();
  if (!baseUrl) throw new Error("Missing required environment variable: PAYLOAD_URL");

  const token = process.env.PAYLOAD_API_TOKEN?.trim();
  const response = await fetch(new URL("/api/pages/public-index", baseUrl), {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
  });
  if (!response.ok) throw new Error(`Failed to load public pages: ${response.status}`);

  return await response.json() as {
    pages: PublicPage[];
    homeMigrated?: true;
    redirects?: { from: string; to: string }[];
  };
});

export async function getPublicPages() {
  return (await getPublicPageIndex()).pages;
}

export function resolvePageLink(
  pages: PublicPage[],
  relationship: unknown,
): PublicPage | undefined {
  const id = relationship && typeof relationship === "object" && "id" in relationship
    ? relationship.id
    : relationship;
  return pages.find((page) => page.id === id);
}

export function resolveFallbackPath(pages: PublicPage[], href: string): string | undefined {
  if (href === "/") return href;
  return pages.find((page) => page.path !== "/" && `/${encodeURIComponent(page.slug)}` === href)?.path;
}
