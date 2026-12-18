import type { Metadata } from "next";
import Breadcrumbs from "@4stage/widgets/Breadcrumbs";
import { notFound } from "next/navigation";

import PageBlocks from "components/PageBlocks";
import { resolveSeoPage } from "lib/api";
import { createJsonLd } from "lib/schema";

function normalizeSiteUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function getCanonical(siteUrl: string, path: string): string {
  const base = normalizeSiteUrl(siteUrl);
  return `${base}${path}`;
}

export const dynamic = "force-dynamic";

async function getPageForRoute(segments: string[]) {
  const page = await resolveSeoPage(segments);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const siteUrl = getRequiredEnv("SITE_URL");
  const { slug } = await params;

  const page = await getPageForRoute(slug);

  const title = page.meta?.title ?? page.meta?.h1 ?? "4stage";
  const description = page.meta?.description;

  return {
    title,
    description,
    alternates: {
      canonical: getCanonical(siteUrl, page.path),
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const siteUrl = getRequiredEnv("SITE_URL");
  const { slug } = await params;

  const page = await getPageForRoute(slug);
  const canonical = getCanonical(siteUrl, page.path);
  const jsonLd = createJsonLd(page, canonical);
  const hero = page.blocks.find((block) => block.type === "hero");
  const heading = hero?.type === "hero" ? hero.title : page.meta?.h1 ?? page.meta?.title ?? page.slug;

  return (
    <main>
      {page.breadcrumbs && <Breadcrumbs items={page.breadcrumbs} currentTitle={page.title} />}
      <PageBlocks
        blocks={page.blocks}
        source={page}
        page={slug.join("/")}
        fallbackHero={{
          type: "hero",
          title: heading,
          eyebrow: "Технический продакшн",
          description: page.meta?.description,
          actions: [],
        }}
      />

      {jsonLd.map((item, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }}
        />
      ))}
    </main>
  );
}
