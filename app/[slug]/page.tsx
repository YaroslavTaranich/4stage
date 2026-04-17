import type { Metadata } from "next";
import { notFound } from "next/navigation";

import CTAForm from "components/CTAForm";
import FAQ from "components/FAQ";
import Gallery from "components/Gallery";
import Links from "components/Links";
import Section from "components/Section";
import {
  getLinksMap,
  getSeoPageBySlug,
  getSeoPages,
  type SEOContentBlock,
  type RelatedPagesItem,
  type SEOPage,
} from "lib/api";
import { createJsonLd } from "lib/schema";

import styles from "./page.module.css";

function normalizeSiteUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function getCanonical(siteUrl: string, slug: string): string {
  const base = normalizeSiteUrl(siteUrl);
  return `${base}/${encodeURIComponent(slug)}`;
}

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const seo = await getSeoPages();
  return seo.pages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const siteUrl = getRequiredEnv("SITE_URL");

  let page: SEOPage;
  try {
    page = await getSeoPageBySlug(params.slug);
  } catch {
    notFound();
  }

  const title = page.meta?.title ?? page.meta?.h1 ?? "4stage";
  const description = page.meta?.description;

  return {
    title,
    description,
    alternates: {
      canonical: getCanonical(siteUrl, params.slug),
    },
  };
}

export default async function Page({
  params,
}: {
  params: { slug: string };
}) {
  const siteUrl = getRequiredEnv("SITE_URL");

  let page: SEOPage;
  try {
    page = await getSeoPageBySlug(params.slug);
  } catch {
    notFound();
  }

  const contentBlocks = page.content ?? [];

  let relatedPages: RelatedPagesItem[] = [];
  try {
    const linksMap = await getLinksMap();
    const fromLinksApi = linksMap[params.slug] ?? [];
    if (fromLinksApi.length) {
      relatedPages = fromLinksApi;
    } else {
      relatedPages = (page.links?.relatedPages ??
        page.relatedPages ??
        []) as RelatedPagesItem[];
    }
  } catch {
    // Fallback to legacy in-page related links if /api/links is unavailable.
    relatedPages = (page.links?.relatedPages ??
      page.relatedPages ??
      []) as RelatedPagesItem[];
  }

  const bottomCta = page.bottom_cta ?? null;
  const canonical = getCanonical(siteUrl, params.slug);
  const jsonLd = createJsonLd(page, canonical);

  return (
    <main className={styles.root}>
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Технический продакшн</span>
        <h1 className={styles.title}>
          {page.meta?.h1 ?? page.meta?.title ?? page.slug}
        </h1>
        {page.meta?.description ? (
          <p className={styles.subtitle}>{page.meta.description}</p>
        ) : null}
      </section>

      {contentBlocks.map((block, idx) => {
        switch (block.type) {
          case "section":
            {
              const b = block as Extract<SEOContentBlock, { type: "section" }>;
              const h2 = typeof b.h2 === "string" ? b.h2 : undefined;
              const paragraphs = Array.isArray(b.paragraphs)
                ? b.paragraphs.filter(
                    (p): p is string => typeof p === "string"
                  )
                : [];
              return <Section key={idx} h2={h2} paragraphs={paragraphs} />;
            }
          case "gallery":
            {
              const b = block as Extract<SEOContentBlock, { type: "gallery" }>;
              const title = typeof b.title === "string" ? b.title : undefined;
              const category =
                typeof b.category === "string" ? b.category : undefined;
              const context =
                typeof b.context === "string" ? b.context : undefined;
              const variant =
                typeof b.variant === "string" ? b.variant : undefined;
              return (
                <Gallery
                  key={idx}
                  title={title}
                  category={category}
                  context={context}
                  variant={variant}
                />
              );
            }
          case "cta":
            {
              const b = block as Extract<SEOContentBlock, { type: "cta" }>;
              return (
                <section style={{ marginTop: 34 }} key={idx}>
                  <CTAForm
                    page={params.slug}
                    intent={b.intent ?? "estimate"}
                    title={b.title ?? "Получить консультацию"}
                    variant={b.variant}
                  />
                </section>
              );
            }
          default:
            return null;
        }
      })}

      {bottomCta?.type === "cta" ? (
        <section style={{ marginTop: 34 }}>
          <CTAForm
            page={params.slug}
            intent={bottomCta.intent ?? "estimate"}
            title={bottomCta.title ?? "Получить консультацию"}
            variant={bottomCta.variant}
          />
        </section>
      ) : null}

      <FAQ items={page.faq ?? []} />

      <section style={{ marginTop: 34 }}>
        <CTAForm
          page={params.slug}
          intent="estimate"
          title="Подробная заявка на расчет"
          expanded
        />
      </section>

      <Links related={relatedPages} />


      {jsonLd.map((item, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </main>
  );
}
