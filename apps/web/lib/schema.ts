import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";

import type { SEOPage } from "lib/api";
import type { FAQItem } from "lib/page-blocks";

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function toFaqItems(faq: FAQItem[]) {
  return faq.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: {
      "@type": "Answer",
      text: micromark(answer, { extensions: [gfm()], htmlExtensions: [gfmHtml()] }),
    },
  }));
}

export function createJsonLd(page: SEOPage, canonicalUrl: string): object[] {
  const result: object[] = [{
    "@context": "https://schema.org",
    "@type": "Service",
    name: asString(page.meta?.h1) ?? asString(page.meta?.title) ?? page.slug,
    description: asString(page.meta?.description),
    url: canonicalUrl,
  }];

  const mainEntity = toFaqItems(page.faq);
  if (mainEntity.length) {
    result.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity,
    });
  }

  return result;
}
