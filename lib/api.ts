import "server-only";

export interface SEOAPIResponse {
  pages: SEOPage[];
}

export interface SEOPageMeta {
  title?: string;
  description?: string;
  h1?: string;
}

export type SEOContentBlock =
  | SEOSectionBlock
  | SEOGalleryBlock
  | SEOCTABlock
  | (Record<string, unknown> & { type: string });

export interface SEOSectionBlock extends Record<string, unknown> {
  type: "section";
  h2?: string;
  // Plan mentions "paragraphs[]", so keep that as the canonical name.
  paragraphs?: string[];
}

export interface SEOGalleryBlock extends Record<string, unknown> {
  type: "gallery";
  category?: string;
  context?: string;
  title?: string;
  variant?: string;
}

export interface SEOCTABlock extends Record<string, unknown> {
  type: "cta";
  intent?: string;
  title?: string;
  variant?: string;
}

export interface SEOFAQItem extends Record<string, unknown> {
  question?: string;
  answer?: string;
  // Backward-compatible aliases.
  q?: string;
  a?: string;
}

export interface SEOPageLinks extends Record<string, unknown> {
  relatedPages?: Array<string | { slug: string; title?: string }>;
}

export interface SEOPage extends Record<string, unknown> {
  slug: string;
  meta?: SEOPageMeta;
  content?: SEOContentBlock[];
  bottom_cta?: SEOCTABlock | null;
  faq?: SEOFAQItem[];
  links?: SEOPageLinks;
  // Some APIs may return related pages at the top-level.
  relatedPages?: SEOPageLinks["relatedPages"];
  schema?: Record<string, unknown>;
}

export interface APILinkItem {
  slug: string;
  title?: string;
}

export interface APILinksEntry {
  slug: string;
  related: APILinkItem[];
}

export type RelatedPagesItem = string | { slug: string; title?: string };

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Set it before running the Next.js build.`
    );
  }
  return value;
}

function parseSeoAPIResponse(raw: unknown): SEOAPIResponse {
  const obj = raw as { pages?: unknown; data?: { pages?: unknown } } | null;

  const pagesRaw =
    obj && Array.isArray(obj.pages)
      ? obj.pages
      : obj?.data && Array.isArray(obj.data.pages)
        ? obj.data.pages
        : null;

  if (!pagesRaw) {
    throw new Error(
      `Unexpected /api/seo-pages response shape. Expected { pages: [...] }.`
    );
  }

  const pages: SEOPage[] = pagesRaw.map((p: unknown, idx: number) => {
    const pageObj = p as Partial<SEOPage> | null;
    if (!pageObj || typeof pageObj.slug !== "string") {
      throw new Error(
        `Invalid SEO page at index ${idx}: missing string "slug".`
      );
    }
    return pageObj as SEOPage;
  });

  return { pages };
}

function parseLinksResponse(raw: unknown): APILinksEntry[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Unexpected /api/links response shape. Expected an array.`);
  }

  return raw
    .map((item): APILinksEntry | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as { slug?: unknown; related?: unknown };
      if (typeof obj.slug !== "string" || !Array.isArray(obj.related)) return null;

      const related = obj.related
        .map((r): APILinkItem | null => {
          if (!r || typeof r !== "object") return null;
          const rel = r as { slug?: unknown; title?: unknown };
          if (typeof rel.slug !== "string") return null;
          return {
            slug: rel.slug,
            title: typeof rel.title === "string" ? rel.title : undefined,
          };
        })
        .filter((r): r is APILinkItem => r !== null);

      return { slug: obj.slug, related };
    })
    .filter((entry): entry is APILinksEntry => entry !== null);
}

export async function getSeoPages(): Promise<SEOAPIResponse> {
  const baseUrl = getRequiredEnv("EXTERNAL_API_BASE_URL");

  // "/api/seo-pages" is absolute to the base.
  let endpoint: string;
  try {
    endpoint = new URL("/api/seo-pages", baseUrl).toString();
  } catch {
    throw new Error(
      `Invalid EXTERNAL_API_BASE_URL value: "${baseUrl}". ` +
        `It must include protocol (e.g. "https://example.com").`
    );
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      // Request fresh data while keeping the route compatible with static generation.
      cache: "no-cache",
    });
  } catch (err) {
    const cause =
      err instanceof Error
        ? err.cause
        : // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (err as any)?.cause;
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Network error while fetching SEO pages from "${endpoint}". ` +
        `Message: ${msg}` +
        (cause ? ` Cause: ${String(cause)}` : "")
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Failed to fetch SEO pages: ${res.status} ${res.statusText}` +
        (body ? ` - ${body}` : "")
    );
  }

  const json = (await res.json()) as unknown;
  return parseSeoAPIResponse(json);
}

export async function getLinksMap(): Promise<Record<string, APILinkItem[]>> {
  const baseUrl = getRequiredEnv("EXTERNAL_API_BASE_URL");

  let endpoint: string;
  try {
    endpoint = new URL("/api/links", baseUrl).toString();
  } catch {
    throw new Error(
      `Invalid EXTERNAL_API_BASE_URL value: "${baseUrl}". ` +
        `It must include protocol (e.g. "https://example.com").`
    );
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-cache",
    });
  } catch (err) {
    const cause =
      err instanceof Error
        ? err.cause
        : // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (err as any)?.cause;
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Network error while fetching links from "${endpoint}". ` +
        `Message: ${msg}` +
        (cause ? ` Cause: ${String(cause)}` : "")
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Failed to fetch links: ${res.status} ${res.statusText}` +
        (body ? ` - ${body}` : "")
    );
  }

  const json = (await res.json()) as unknown;
  const parsed = parseLinksResponse(json);

  return parsed.reduce<Record<string, APILinkItem[]>>((acc, entry) => {
    acc[entry.slug] = entry.related;
    return acc;
  }, {});
}

export async function getSeoPageBySlug(slug: string): Promise<SEOPage> {
  const seoPages = await getSeoPages();
  const page = seoPages.pages.find((p) => p.slug === slug);

  if (!page) {
    throw new Error(`SEO page not found for slug: "${slug}".`);
  }

  return page;
}
