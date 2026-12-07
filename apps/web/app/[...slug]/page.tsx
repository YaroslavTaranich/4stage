import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import CTAForm from "components/CTAForm";
import FAQ from "components/FAQ";
import Gallery from "components/Gallery";
import Links from "components/Links";
import Section from "components/Section";
import {
  resolveSeoPage,
  type SEOContentBlock,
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

function getCanonical(siteUrl: string, path: string): string {
  const base = normalizeSiteUrl(siteUrl);
  return `${base}${path}`;
}

function isExtendedForm(
  formVariant: string | undefined,
  legacyVariant: string | undefined
): boolean {
  if (formVariant === "extended") return true;
  if (formVariant === "short") return false;
  return legacyVariant === "expanded" || legacyVariant === "extended";
}

export const dynamic = "force-dynamic";

async function getPageForRoute(segments: string[]) {
  const resolved = await resolveSeoPage(segments);
  if (resolved?.redirect) permanentRedirect(resolved.redirect);
  if (!resolved?.page) notFound();
  return resolved.page;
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
  const contentBlocks = page.content ?? [];
  const bottomCta = page.bottom_cta ?? null;
  const canonical = getCanonical(siteUrl, page.path);
  const jsonLd = createJsonLd(page, canonical);
  const heading = page.meta?.h1 ?? page.meta?.title ?? page.slug;

  return (
    <main className={styles.root}>
      {page.breadcrumbs && (
        <nav className={styles.breadcrumbs} aria-label="Хлебные крошки">
          <ol>
            <li><Link href="/">Главная</Link></li>
            {page.breadcrumbs.map((crumb, index) => (
              <li key={`${index}-${crumb.title}`}>
                <span aria-hidden="true">/</span>
                {crumb.href ? <Link href={crumb.href}>{crumb.title}</Link> : crumb.title}
              </li>
            ))}
            <li>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{heading}</span>
            </li>
          </ol>
        </nav>
      )}
      <section className={styles.hero}>
        <span className={styles.eyebrow}>Технический продакшн</span>
        <h1 className={styles.title}>{heading}</h1>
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
                  page={slug.join("/")}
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
            page={slug.join("/")}
            intent={bottomCta.intent ?? "estimate"}
            title={bottomCta.title ?? "Получить консультацию"}
            variant={bottomCta.variant}
            expanded={isExtendedForm(bottomCta.formVariant, bottomCta.variant)}
          />
        </section>
      ) : null}

      <FAQ items={page.faq ?? []} />

      <Links related={page.relatedPages} />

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
