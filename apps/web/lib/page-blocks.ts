import type { PublishedBundle } from "./proposals";
import { resolvePageLink, type PublicPage } from "./public-pages";

export type PageLink = { href: string; title: string };
export type GalleryImage = { url: string; alt?: string; title?: string };
export type FAQItem = { question: string; answer: string };
export type HeroBlock = {
  type: "hero";
  title: string;
  image?: GalleryImage;
  eyebrow?: string;
  description?: string;
  actions: (PageLink & { primary: boolean })[];
};
type TextBlock = { type: "section"; h2?: string; markdown?: string };
type GalleryBlock = {
  type: "gallery";
  title?: string;
  images: GalleryImage[];
};
export type FormBlock = {
  type: "cta";
  title?: string;
  description?: string;
  buttonLabel?: string;
  blockId?: string;
  bundleId?: string;
  expanded: boolean;
};
export type ProposalBlock = {
  type: "proposalForm";
  publishedVersion: string;
  priceFromRub?: number;
  publicComposition?: string;
  reviewRider: boolean;
  bundle: PublishedBundle;
};
type Card = { title: string; text: string; image?: GalleryImage; href?: string };
type CardBlock = { type: "services"; title: string; description?: string; items: Card[] };
type StatsBlock = { type: "stats"; items: { value: string; text: string }[] };
type FAQBlock = { type: "faq"; title?: string; items: FAQItem[] };
type LinksBlock = { type: "links"; title?: string; links: PageLink[] };

export type PageBlock =
  | HeroBlock | TextBlock | GalleryBlock | FormBlock
  | CardBlock | StatsBlock | FAQBlock | LinksBlock | ProposalBlock;

export function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? value as Record<string, unknown> : null;
}

export function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function items(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function mapImage(raw: unknown, baseUrl: string): GalleryImage | undefined {
  const image = asObject(raw);
  const url = asText(image?.url);
  if (!url || !image) return undefined;
  try {
    return { url: new URL(url, baseUrl).href, alt: asText(image.alt), title: asText(image.title) };
  } catch {
    return undefined;
  }
}

function mapFAQ(raw: unknown): FAQItem[] {
  return items(raw).flatMap((value) => {
    const item = asObject(value);
    const question = asText(item?.question);
    const answer = asText(item?.answer);
    return question && answer ? [{ question, answer }] : [];
  });
}

function mapLinks(raw: unknown, pages: PublicPage[]): PageLink[] {
  return items(raw).flatMap((value) => {
    const page = resolvePageLink(pages, value);
    return page ? [{ title: page.title, href: page.path }] : [];
  });
}

export function mapPageBlocks(raw: unknown, baseUrl: string, pages: PublicPage[]): PageBlock[] {
  return items(raw).flatMap((value): PageBlock[] => {
    const block = asObject(value);
    if (!block) return [];
    const title = asText(block.title);

    switch (block.blockType) {
      case "hero":
        return title ? [{
          type: "hero",
          title,
          image: mapImage(block.image, baseUrl),
          eyebrow: asText(block.eyebrow),
          description: asText(block.description),
          actions: items(block.actions).flatMap((action) => {
            const item = asObject(action);
            const page = resolvePageLink(pages, item?.page);
            return page ? [{
              href: page.path,
              title: asText(item?.label) ?? page.title,
              primary: item?.style === "primary",
            }] : [];
          }),
        }] : [];

      case "section":
        return [{
          type: "section",
          h2: asText(block.h2),
          markdown: asText(block.markdown),
        }];

      case "gallery":
        return [{
          type: "gallery",
          title,
          images: items(block.images).flatMap((image) => {
            const mapped = mapImage(image, baseUrl);
            return mapped ? [mapped] : [];
          }),
        }];

      case "leadForm":
      case "shortCta":
        return [{
          type: "cta",
          title,
          description: asText(block.description),
          buttonLabel: asText(block.buttonLabel),
          blockId: typeof block.bundleId === "string" ? asText(block.id) : undefined,
          bundleId: asText(block.bundleId),
          expanded: block.blockType === "leadForm",
        }];

      case "proposalForm": {
        const bundle = asObject(block.bundle);
        const publishedVersion = asText(block.publishedVersion);
        if (!publishedVersion || !asText(bundle?.id) || !items(bundle?.items).length) return [];
        return [{
          type: "proposalForm",
          publishedVersion,
          publicComposition: asText(block.publicComposition),
          priceFromRub: typeof block.priceFromRub === "number" ? block.priceFromRub : undefined,
          reviewRider: block.reviewRider === true,
          bundle: bundle as PublishedBundle,
        }];
      }

      case "services":
        return title ? [{
          type: "services",
          title,
          description: asText(block.description),
          items: items(block.items).flatMap((item) => {
            const card = asObject(item);
            const name = asText(card?.title);
            const text = asText(card?.text);
            return name && text ? [{
              title: name,
              text,
              image: mapImage(card?.image, baseUrl),
              href: resolvePageLink(pages, card?.page)?.path,
            }] : [];
          }),
        }] : [];

      case "stats":
        return [{
          type: "stats",
          items: items(block.items).flatMap((item) => {
            const stat = asObject(item);
            const statValue = asText(stat?.value);
            const text = asText(stat?.text);
            return statValue && text ? [{ value: statValue, text }] : [];
          }),
        }];

      case "faq":
        return [{ type: "faq", title, items: mapFAQ(block.items) }];

      case "links":
        return [{ type: "links", title, links: mapLinks(block.pages, pages) }];

      default:
        return [];
    }
  });
}
