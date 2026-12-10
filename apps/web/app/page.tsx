import type { Metadata } from "next";
import { notFound } from "next/navigation";

import PageBlocks from "components/PageBlocks";
import { resolveSeoPage } from "lib/api";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await resolveSeoPage([]);
  if (!page) return {};
  const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
  return {
    title: page.meta?.title,
    description: page.meta?.description,
    alternates: siteUrl ? { canonical: `${siteUrl}/` } : undefined,
  };
}

export default async function HomePage() {
  const page = await resolveSeoPage([]);
  if (!page) notFound();

  return (
    <main>
      <PageBlocks
        blocks={page.blocks}
        source={page}
        page="home"
        fallbackHero={{
          type: "hero",
          title: page.meta?.h1 ?? "4stage",
          actions: [],
        }}
      />
    </main>
  );
}
