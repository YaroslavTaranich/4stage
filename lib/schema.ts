import type { SEOFAQItem, SEOPage } from "lib/api";

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function toFaqItems(faq: SEOFAQItem[] | undefined) {
  if (!faq?.length) return [];

  return faq
    .map((item) => {
      const question = asString(item.question) ?? asString(item.q);
      const answer = asString(item.answer) ?? asString(item.a);
      if (!question || !answer) return null;
      return {
        "@type": "Question",
        name: question,
        acceptedAnswer: {
          "@type": "Answer",
          text: answer,
        },
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export function createJsonLd(page: SEOPage, canonicalUrl: string): object[] {
  const result: object[] = [];

  if (page.schema && typeof page.schema === "object") {
    result.push({
      "@context": "https://schema.org",
      ...page.schema,
    });
  } else {
    result.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: asString(page.meta?.h1) ?? asString(page.meta?.title) ?? page.slug,
      description: asString(page.meta?.description),
      url: canonicalUrl,
    });
  }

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
