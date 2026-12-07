import type { Metadata } from "next";
import Link from "next/link";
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

function isExtendedForm(
  formVariant: string | undefined,
  legacyVariant: string | undefined
): boolean {
  if (formVariant === "extended") return true;
  if (formVariant === "short") return false;
  return legacyVariant === "expanded" || legacyVariant === "extended";
}

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  try {
    const seo = await getSeoPages();
    return seo.pages.map((p) => ({ slug: p.slug }));
  } catch {
    // Allow build to proceed even if CMS/external API is unavailable.
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const siteUrl = getRequiredEnv("SITE_URL");
  const { slug } = await params;

  let page: SEOPage;
  try {
    page = await getSeoPageBySlug(slug);
  } catch {
    notFound();
  }

  const title = page.meta?.title ?? page.meta?.h1 ?? "4stage";
  const description = page.meta?.description;

  return {
    title,
    description,
    alternates: {
      canonical: getCanonical(siteUrl, slug),
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const siteUrl = getRequiredEnv("SITE_URL");
  const { slug } = await params;

  let page: SEOPage;
  try {
    page = await getSeoPageBySlug(slug);
  } catch {
    notFound();
  }

  const contentBlocks = page.content ?? [];

  let relatedPages = (page.links?.relatedPages ??
    page.relatedPages ??
    []) as RelatedPagesItem[];

  if (!relatedPages.length) {
    try {
      const linksMap = await getLinksMap();
      relatedPages = linksMap[slug] ?? [];
    } catch {
      // Keep the empty state if related links cannot be resolved.
    }
  }

  const bottomCta = page.bottom_cta ?? null;
  const canonical = getCanonical(siteUrl, slug);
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
            const images = Array.isArray(b.images)
              ? b.images
                .filter(
                  (
                    image
                  ): image is {
                    url: string;
                    alt?: string;
                    title?: string;
                  } =>
                    Boolean(
                      image &&
                            typeof image === "object" &&
                            typeof image.url === "string"
                    )
                )
                .map((image) => ({
                  url: image.url,
                  alt:
                        typeof image.alt === "string" ? image.alt : undefined,
                  title:
                        typeof image.title === "string"
                          ? image.title
                          : undefined,
                }))
              : [];
            return (
              <Gallery
                key={idx}
                title={title}
                category={category}
                context={context}
                variant={variant}
                images={images}
              />
            );
          }
          case "proposals": {
            const b = block as Extract<SEOContentBlock, { type: "proposals" }>;
            if (!b.proposals.length) return null;
            return (
              <section key={idx}>
                {b.title && <h2>{b.title}</h2>}
                <ul>
                  {b.proposals.map((proposal) => (
                    <li key={proposal.slug}>
                      <Link href={`/proposals/${encodeURIComponent(proposal.slug)}`}>{proposal.title}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          }
          case "cta":
          {
            const b = block as Extract<SEOContentBlock, { type: "cta" }>;
            return (
              <section style={{ marginTop: 34 }} key={idx}>
                <CTAForm
                  page={slug}
                  intent={b.intent ?? "estimate"}
                  title={b.title ?? "Получить консультацию"}
                  variant={b.variant}
                  expanded={isExtendedForm(b.formVariant, b.variant)}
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
            page={slug}
            intent={bottomCta.intent ?? "estimate"}
            title={bottomCta.title ?? "Получить консультацию"}
            variant={bottomCta.variant}
            expanded={isExtendedForm(bottomCta.formVariant, bottomCta.variant)}
          />
        </section>
      ) : null}

      <FAQ items={page.faq ?? []} />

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
