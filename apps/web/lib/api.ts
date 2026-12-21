import { createHmac } from "node:crypto";
import "server-only";

import { cache } from "react";
import {
  asObject, asText, mapPageBlocks, type PageBlock, type FAQItem,
} from "./page-blocks";
import { getPublicPages, type Breadcrumb } from "./public-pages";

export interface SEOPageMeta {
  title?: string
  description?: string
  h1?: string
}

export interface SEOPage extends Record<string, unknown> {
  id: number
  title: string
  slug: string
  path: string
  breadcrumbs?: Breadcrumb[]
  meta?: SEOPageMeta
  blocks: PageBlock[]
  faq: FAQItem[]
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
  const key = process.env.FOURSTAGE_INTEGRATION_TOKEN;
  const raw = await fetchJson(endpoint, {
    redirect: "error",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(key ? { "x-form-reader": createHmac("sha256", key).update("4stage:read-form:v1").digest("base64url") } : {}),
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
  });
  const doc = asObject(raw);
  if (doc?._status !== "published" || doc.slug !== entry.slug) return null;

  const seo = asObject(doc.seo);
  const blocks = mapPageBlocks(doc.layout, getOptionalEnv("PAYLOAD_PUBLIC_URL") ?? baseUrl, pages);

  return {
    id: entry.id,
    title: entry.title,
    slug: entry.slug,
    path: entry.path,
    breadcrumbs: entry.breadcrumbs,
    meta: {
      title: asText(seo?.metaTitle) ?? entry.title,
      description: asText(seo?.metaDescription),
      h1: entry.title,
    },
    blocks,
    faq: blocks.flatMap((block) => (block.type === "faq" ? block.items : [])),
  };
});

export async function resolveSeoPage(segments: string[]) {
  const path = `/${segments.map(encodeURIComponent).join("/")}`;
  const pages = await getPublicPages();
  const entry = pages.find((page) => page.path === path);
  return entry ? getPage(entry.id) : null;
}
