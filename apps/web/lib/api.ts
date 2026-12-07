import "server-only";

import { cache } from "react";
import { getPublicPages, resolvePageLink, type Breadcrumb } from "./public-pages";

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

export interface SEOPage extends Record<string, unknown> {
  slug: string
  path: string
  breadcrumbs?: Breadcrumb[]
  meta?: SEOPageMeta
  content?: SEOContentBlock[]
  bottom_cta?: SEOCTABlock | null
  faq?: SEOFAQItem[]
  relatedPages: RelatedPagesItem[]
  schema?: Record<string, unknown>
}

export type RelatedPagesItem = { href: string; title: string };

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

const getPage = cache(async (id: number): Promise<SEOPage | null> => {
  const pages = await getPublicPages();
  const entry = pages.find((page) => page.id === id);
  if (!entry) return null;
  const baseUrl = getRequiredEnv("PAYLOAD_URL");
  const token = getOptionalEnv("PAYLOAD_API_TOKEN");
  const endpoint = new URL(`/api/pages/${id}?depth=2&draft=false`, baseUrl).toString();
  const raw = await fetchJson(endpoint, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
  });
  const doc = asObj(raw);
  if (doc?._status !== "published" || doc.slug !== entry.slug) return null;

  const seo = asObj(doc.seo);
  const bottomCta = asObj(doc.bottomCta);
  const related = Array.isArray(doc.relatedPages) ? doc.relatedPages : [];

  return {
    slug: entry.slug,
    path: entry.path,
    breadcrumbs: entry.breadcrumbs,
    meta: {
      title: asString(seo?.metaTitle) ?? entry.title,
      description: asString(seo?.metaDescription),
      h1: asString(seo?.h1) ?? entry.title,
    },
    content: Array.isArray(doc.layout) ? doc.layout
      .map((block) => mapPayloadBlock(block, baseUrl))
      .filter((block): block is SEOContentBlock => block !== null) : [],
    bottom_cta: bottomCta
      ? {
        type: "cta",
        title: asString(bottomCta.title),
        intent: asString(bottomCta.intent),
        variant: asString(bottomCta.variant),
        formVariant: asFormVariant(bottomCta.formVariant),
      }
      : null,
    faq: mapPayloadFaq(doc.faq),
    relatedPages: related.flatMap((item) => {
      const page = resolvePageLink(pages, item);
      return page ? [{ href: page.path, title: page.title }] : [];
    }),
    schema: asObj(seo?.schema) ?? undefined,
  };
});

export async function resolveSeoPage(segments: string[]) {
  const path = `/${segments.map(encodeURIComponent).join("/")}`;
  const pages = await getPublicPages();
  const entry = pages.find((page) => page.path === path);
  if (entry) return { page: await getPage(entry.id) };

  // Existing landing pages used their globally unique slug as a flat URL.
  const previous = segments.length === 1 && pages.find((page) => page.slug === segments[0]);

  return previous ? { redirect: previous.path } : null;
}
