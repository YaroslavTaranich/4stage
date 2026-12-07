import "server-only";

export interface SEOAPIResponse {
  pages: SEOPage[]
}

export interface SEOPageMeta {
  title?: string
  description?: string
  h1?: string
}

export type SEOContentBlock =
  | SEOSectionBlock
  | SEOGalleryBlock
  | SEOProposalBlock
  | SEOCTABlock
  | (Record<string, unknown> & { type: string });

export interface SEOSectionBlock extends Record<string, unknown> {
  type: "section"
  h2?: string
  paragraphs?: string[]
}

export interface SEOGalleryBlock extends Record<string, unknown> {
  type: "gallery"
  category?: string
  context?: string
  title?: string
  variant?: string
  images?: Array<{ url: string; alt?: string; title?: string }>
}

export interface SEOProposalBlock extends Record<string, unknown> {
  type: "proposals"
  title?: string
  proposals: Array<{ slug: string; title: string }>
}

export interface SEOCTABlock extends Record<string, unknown> {
  type: "cta"
  intent?: string
  title?: string
  variant?: string
  formVariant?: "short" | "extended"
}

export interface SEOFAQItem extends Record<string, unknown> {
  question?: string
  answer?: string
  q?: string
  a?: string
}

export interface SEOPageLinks extends Record<string, unknown> {
  relatedPages?: Array<string | { slug: string; title?: string }>
}

export interface SEOPage extends Record<string, unknown> {
  slug: string
  meta?: SEOPageMeta
  content?: SEOContentBlock[]
  bottom_cta?: SEOCTABlock | null
  faq?: SEOFAQItem[]
  links?: SEOPageLinks
  relatedPages?: SEOPageLinks["relatedPages"]
  schema?: Record<string, unknown>
}

export interface APILinkItem {
  slug: string
  title?: string
}

export type RelatedPagesItem = string | { slug: string; title?: string };

type Obj = Record<string, unknown>;

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}. Set it before running the app.`);
  }
  return value;
}

function getOptionalEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function asObj(value: unknown): Obj | null {
  if (!value || typeof value !== "object") return null;
  return value as Obj;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asFormVariant(value: unknown): "short" | "extended" | undefined {
  const raw = asString(value)?.toLowerCase();
  if (raw === "short" || raw === "extended") return raw;
  return undefined;
}

async function fetchJson(endpoint: string, init?: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(endpoint, init);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Network error while fetching content from "${endpoint}". Message: ${msg}`);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Request failed: ${res.status} ${res.statusText}${body ? ` - ${body}` : ""}`);
  }

  return (await res.json()) as unknown;
}

function mapPayloadRelated(raw: unknown): RelatedPagesItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item): RelatedPagesItem | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Obj;
      const slug = asString(obj.slug);
      if (!slug) return null;
      const title = asString(obj.title);
      return title ? { slug, title } : slug;
    })
    .filter((item): item is RelatedPagesItem => item !== null);
}

function toAbsoluteUrl(url: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}

function mapPayloadBlock(raw: unknown, payloadBaseUrl: string): SEOContentBlock | null {
  const obj = asObj(raw);
  if (!obj) return null;

  const blockType = asString(obj.blockType)?.toLowerCase() ?? "";

  if (blockType === "section") {
    const rawParagraphs = Array.isArray(obj.paragraphs) ? obj.paragraphs : [];
    const paragraphs = rawParagraphs
      .map((item) => asObj(item))
      .map((item) => asString(item?.text))
      .filter((item): item is string => Boolean(item));

    return {
      type: "section",
      h2: asString(obj.h2),
      paragraphs,
    };
  }

  if (blockType === "proposals") {
    const proposals = Array.isArray(obj.proposals) ? obj.proposals : [];
    return {
      type: "proposals",
      title: asString(obj.title),
      proposals: proposals.flatMap((value: unknown) => {
        const proposal = asObj(value);
        const slug = asString(proposal?.slug);
        const title = asString(proposal?.title);
        return slug && title && proposal?._status === "published"
          ? [{ slug, title }]
          : [];
      }),
    };
  }

  if (blockType === "gallery") {
    const images = Array.isArray(obj.images)
      ? obj.images
        .map((image) => asObj(image))
        .map((image) => {
          const url = asString(image?.url);
          if (!url) return null;
          const mapped: { url: string; alt?: string; title?: string } = {
            url: toAbsoluteUrl(url, payloadBaseUrl),
          };
          const alt = asString(image?.alt);
          const title = asString(image?.title);
          if (alt) mapped.alt = alt;
          if (title) mapped.title = title;
          return mapped;
        })
        .filter((image): image is { url: string; alt?: string; title?: string } => image !== null)
      : [];

    return {
      type: "gallery",
      title: asString(obj.title),
      category: asString(obj.category),
      context: asString(obj.context),
      variant: asString(obj.variant),
      images,
    };
  }

  if (blockType === "cta") {
    return {
      type: "cta",
      intent: asString(obj.intent),
      title: asString(obj.title),
      variant: asString(obj.variant),
      formVariant: asFormVariant(obj.formVariant),
    };
  }

  return null;
}

function mapPayloadFaq(raw: unknown): SEOFAQItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => asObj(item))
    .map((item) => ({
      question: asString(item?.question),
      answer: asString(item?.answer),
    }))
    .filter((item) => item.question && item.answer);
}

function parsePayloadPagesResponse(raw: unknown, payloadBaseUrl: string): SEOAPIResponse {
  const obj = asObj(raw);
  const docs = Array.isArray(obj?.docs) ? obj.docs : null;

  if (!docs) {
    throw new Error("Unexpected Payload response shape. Expected { docs: [...] }.");
  }

  const pages = docs
    .map((doc) => asObj(doc))
    .filter((doc): doc is Obj => doc !== null)
    .map((doc): SEOPage | null => {
      const slug = asString(doc.slug);
      if (!slug) return null;

      const seo = asObj(doc.seo);
      const title = asString(doc.title) ?? slug;
      const relatedPages = mapPayloadRelated(doc.relatedPages);
      const bottomCtaObj = asObj(doc.bottomCta);

      return {
        slug,
        meta: {
          title: asString(seo?.metaTitle) ?? title,
          description: asString(seo?.metaDescription),
          h1: asString(seo?.h1) ?? title,
        },
        content: Array.isArray(doc.layout)
          ? doc.layout
            .map((block) => mapPayloadBlock(block, payloadBaseUrl))
            .filter((block): block is SEOContentBlock => block !== null)
          : [],
        bottom_cta: bottomCtaObj
          ? {
            type: "cta",
            title: asString(bottomCtaObj.title),
            intent: asString(bottomCtaObj.intent),
            variant: asString(bottomCtaObj.variant),
            formVariant: asFormVariant(bottomCtaObj.formVariant),
          }
          : null,
        faq: mapPayloadFaq(doc.faq),
        relatedPages,
        links: relatedPages.length ? { relatedPages } : undefined,
        schema: asObj(seo?.schema) ?? undefined,
      };
    })
    .filter((page): page is SEOPage => page !== null);

  return { pages };
}

async function getPayloadPages(): Promise<SEOAPIResponse> {
  const baseUrl = getRequiredEnv("PAYLOAD_URL");
  const token = getOptionalEnv("PAYLOAD_API_TOKEN");
  const endpoint = new URL("/api/pages?depth=2&limit=200&where[_status][equals]=published", baseUrl).toString();

  const raw = await fetchJson(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
    next: { revalidate: 60 },
  });

  return parsePayloadPagesResponse(raw, baseUrl);
}

export async function getSeoPages(): Promise<SEOAPIResponse> {
  return getPayloadPages();
}

export async function getLinksMap(): Promise<Record<string, APILinkItem[]>> {
  const seo = await getSeoPages();
  return seo.pages.reduce<Record<string, APILinkItem[]>>((acc, page) => {
    const related = (page.links?.relatedPages ?? page.relatedPages ?? [])
      .map((item) => {
        if (typeof item === "string") return { slug: item };
        return item?.slug ? { slug: item.slug, title: item.title } : null;
      })
      .filter((item): item is APILinkItem => item !== null);

    acc[page.slug] = related;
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
