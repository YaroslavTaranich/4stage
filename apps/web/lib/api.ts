import "server-only";

import { cache } from "react";
import {
  asObject, asText, mapBottomForm, mapFAQ, mapLinks, mapPageBlocks, type PageBlock, type FAQItem,
} from "./page-blocks";
import { getPublicPageIndex, getPublicPages, type Breadcrumb } from "./public-pages";

export interface SEOPageMeta {
  title?: string
  description?: string
  h1?: string
}

export interface SEOPage extends Record<string, unknown> {
  slug: string
  path: string
  breadcrumbs?: Breadcrumb[]
  meta?: SEOPageMeta
  blocks: PageBlock[]
  faq: FAQItem[]
  schema?: Record<string, unknown>
}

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
  const doc = asObject(raw);
  if (doc?._status !== "published" || doc.slug !== entry.slug) return null;

  const seo = asObject(doc.seo);
  const blocks = mapPageBlocks(doc.layout, baseUrl, pages);
  const bottomForm = mapBottomForm(doc.bottomCta);
  const legacyFAQ = mapFAQ(doc.faq);
  const legacyLinks = mapLinks(doc.relatedPages, pages);

  if (bottomForm) blocks.push(bottomForm);
  if (legacyFAQ.length) blocks.push({ type: "faq", items: legacyFAQ });
  if (legacyLinks.length) blocks.push({ type: "links", links: legacyLinks });

  return {
    slug: entry.slug,
    path: entry.path,
    breadcrumbs: entry.breadcrumbs,
    meta: {
      title: asText(seo?.metaTitle) ?? entry.title,
      description: asText(seo?.metaDescription),
      h1: asText(seo?.h1) ?? entry.title,
    },
    blocks,
    faq: blocks.flatMap((block) => (block.type === "faq" ? block.items : [])),
    schema: asObject(seo?.schema) ?? undefined,
  };
});

export async function resolveSeoPage(segments: string[]) {
  const path = `/${segments.map(encodeURIComponent).join("/")}`;
  const { pages, redirects } = await getPublicPageIndex();
  const entry = pages.find((page) => page.path === path);
  if (entry) return { page: await getPage(entry.id) };

  const saved = redirects?.find((redirect) => redirect.from === path);
  if (saved) return { redirect: saved.to };

  // Existing landing pages used their globally unique slug as a flat URL.
  const previous = segments.length === 1 && pages.find(
    (page) => page.path !== "/" && page.slug === segments[0],
  );

  return previous ? { redirect: previous.path } : null;
}
