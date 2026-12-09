import "server-only";

import {
  getPublicPages, resolveFallbackPath, resolvePageLink, type PublicPage,
} from "./public-pages";

interface SiteHeaderMenuItem {
  label: string
  href: string
}

export interface SiteHeaderConfig {
  logoUrl: string
  logoAlt: string
  logoWidth: number
  logoHeight: number
  menuItems: SiteHeaderMenuItem[]
  phoneText: string
  phoneHref: string
}

type Obj = Record<string, unknown>;

const DEFAULT_SITE_HEADER: SiteHeaderConfig = {
  logoUrl: "/logo_new.png",
  logoAlt: "4stage",
  logoWidth: 152,
  logoHeight: 38,
  menuItems: [
    { label: "Главная", href: "/" },
    { label: "Звук", href: "/arenda-zvuka" },
    { label: "Свет", href: "/arenda-sveta" },
    { label: "Сцена", href: "/arenda-sceny" },
  ],
  phoneText: "+7 (___) ___-__-__",
  phoneHref: "tel:+70000000000",
};

function asObj(value: unknown): Obj | null {
  if (!value || typeof value !== "object") return null;
  return value as Obj;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asPositiveNumber(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
  return Math.round(value);
}

function getPayloadBaseUrl(): string {
  const value = process.env.PAYLOAD_URL?.trim();
  if (!value) {
    throw new Error("Missing required environment variable: PAYLOAD_URL");
  }
  return value;
}

function toAbsoluteUrl(url: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(url)) return url;

  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}

function mapMenuItems(raw: unknown, pages: PublicPage[]): SiteHeaderMenuItem[] {
  if (!Array.isArray(raw) || !raw.length) {
    return DEFAULT_SITE_HEADER.menuItems.flatMap((item) => {
      const href = resolveFallbackPath(pages, item.href);
      return href ? [{ ...item, href }] : [];
    });
  }

  return raw
    .map((item) => asObj(item))
    .map((item): SiteHeaderMenuItem | null => {
      const customLabel = asString(item?.label);
      const page = resolvePageLink(pages, item?.page);
      return page ? { label: customLabel ?? page.title, href: page.path } : null;
    })
    .filter((item): item is SiteHeaderMenuItem => item !== null);
}

async function fetchSiteHeaderFromCMS(pages: PublicPage[]): Promise<SiteHeaderConfig> {
  const baseUrl = getPayloadBaseUrl();
  const token = process.env.PAYLOAD_API_TOKEN?.trim();
  const endpoint = new URL("/api/globals/site-header?depth=2", baseUrl).toString();

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load site-header global: ${response.status} ${response.statusText}`);
  }

  const raw = (await response.json()) as unknown;
  const data = asObj(raw);
  const logo = asObj(data?.logo);
  const cmsLogoUrl = asString(logo?.url);
  const mediaBaseUrl = process.env.PAYLOAD_PUBLIC_URL?.trim() || baseUrl;

  return {
    logoUrl: cmsLogoUrl ? toAbsoluteUrl(cmsLogoUrl, mediaBaseUrl) : DEFAULT_SITE_HEADER.logoUrl,
    logoAlt: asString(logo?.alt) ?? DEFAULT_SITE_HEADER.logoAlt,
    logoWidth: asPositiveNumber(data?.logoWidth) ?? DEFAULT_SITE_HEADER.logoWidth,
    logoHeight: asPositiveNumber(data?.logoHeight) ?? DEFAULT_SITE_HEADER.logoHeight,
    menuItems: mapMenuItems(data?.menuItems, pages),
    phoneText: asString(data?.phoneText) ?? DEFAULT_SITE_HEADER.phoneText,
    phoneHref: asString(data?.phoneHref) ?? DEFAULT_SITE_HEADER.phoneHref,
  };
}

export async function getSiteHeaderConfig(): Promise<SiteHeaderConfig> {
  const pages = await getPublicPages().catch(() => []);
  try {
    return await fetchSiteHeaderFromCMS(pages);
  } catch {
    return { ...DEFAULT_SITE_HEADER, menuItems: mapMenuItems(undefined, pages) };
  }
}
