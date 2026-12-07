import type { Metadata } from "next";
import { notFound } from "next/navigation";

import PageBlocks from "components/PageBlocks";
import { resolveSeoPage } from "lib/api";
import { getHomePageData } from "lib/home-page";
import { getPublicPageIndex } from "lib/public-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { homeMigrated } = await getPublicPageIndex();
  if (!homeMigrated) return {};
  const resolved = await resolveSeoPage([]);
  const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
  return {
    title: resolved?.page?.meta?.title,
    description: resolved?.page?.meta?.description,
    alternates: siteUrl ? { canonical: `${siteUrl}/` } : undefined,
  };
}

export default async function HomePage() {
  const { homeMigrated } = await getPublicPageIndex();
  const resolved = homeMigrated ? (await resolveSeoPage([]))?.page : null;
  const page = homeMigrated ? resolved : await getHomePageData();
  if (!page) notFound();

  return (
    <main>
      <PageBlocks
        blocks={page.blocks}
        page="home"
        fallbackHero={{
          type: "hero",
          title: resolved?.meta?.h1 ?? "4stage",
          actions: [],
        }}
      />
    </main>
  );
}
