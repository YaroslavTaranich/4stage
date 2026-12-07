import "server-only";

import {
  getPublicPages, resolveFallbackPath, resolvePageLink, type PublicPage,
} from "./public-pages";

export type HomeHeroAction = {
  label: string;
  href: string;
  style: "primary" | "secondary";
};

export type HomeHeroBlock = {
  type: "hero";
  eyebrow?: string;
  title: string;
  description?: string;
  actions: HomeHeroAction[];
};

export type HomeGalleryImage = {
  url: string;
  alt?: string;
  title?: string;
};

export type HomeGalleryBlock = {
  type: "gallery";
  title?: string;
  category?: string;
  context?: string;
  variant?: string;
  images?: HomeGalleryImage[];
};

export type HomeCTABlock = {
  type: "cta";
  title?: string;
  description?: string;
  intent?: string;
  formVariant?: "short" | "extended";
};

export type HomeServicesItem = {
  title: string;
  text: string;
};

export type HomeServicesBlock = {
  type: "services";
  title: string;
  description?: string;
  items: HomeServicesItem[];
};

export type HomeStatsItem = {
  value: string;
  text: string;
};

export type HomeStatsBlock = {
  type: "stats";
  items: HomeStatsItem[];
};

export type HomePageBlock =
  | HomeHeroBlock
  | HomeGalleryBlock
  | HomeCTABlock
  | HomeServicesBlock
  | HomeStatsBlock;

export type HomePageData = {
  blocks: HomePageBlock[];
};

type Obj = Record<string, unknown>;

const DEFAULT_HERO_ACTIONS: HomeHeroAction[] = [
  { label: "Аренда звука", href: "/arenda-zvuka", style: "primary" },
  { label: "Аренда света", href: "/arenda-sveta", style: "secondary" },
  { label: "Аренда сцены", href: "/arenda-sceny", style: "secondary" },
];

const DEFAULT_HOME_PAGE: HomePageData = {
  blocks: [
    {
      type: "hero",
      eyebrow: "Технический продакшн",
      title: "4STAGE - оборудование и команда для мероприятий",
      description:
        "Помогаем провести событие без технических сбоев: звук, свет и сцена под ключ. Работаем прозрачно, быстро отвечаем и подбираем решение под бюджет площадки.",
      actions: DEFAULT_HERO_ACTIONS,
    },
    {
      type: "services",
      title: "Чем мы занимаемся",
      description:
        "4STAGE обеспечивает полный технический блок мероприятия: от первичной консультации до демонтажа после финала программы.",
      items: [
        {
          title: "Звук",
          text:
            "Акустические системы, микрофоны, пульты и настройка под формат события и акустику площадки.",
        },
        {
          title: "Свет",
          text:
            "Световые сцены для церемонии, банкета и шоу-программы: от архитектурной подсветки до динамических эффектов.",
        },
        {
          title: "Продакшн",
          text:
            "Доставка, монтаж, техподдержка на площадке и аккуратный демонтаж без нагрузки на вашу команду.",
        },
      ],
    },
    {
      type: "stats",
      items: [
        {
          value: "10+ лет",
          text: "Работы на площадках Москвы и области",
        },
        {
          value: "300+",
          text: "Мероприятий в год: свадьбы, корпоративы, концерты",
        },
        {
          value: "24/7",
          text: "Поддержка менеджера до и во время события",
        },
      ],
    },
    {
      type: "cta",
      title: "Рассчитать смету",
      description:
        "Опишите мероприятие максимально подробно, и мы подготовим предложение по оборудованию и стоимости.",
      intent: "estimate",
      formVariant: "extended",
    },
  ],
};

function asObj(value: unknown): Obj | null {
  if (!value || typeof value !== "object") return null;
  return value as Obj;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asStyle(value: unknown): "primary" | "secondary" {
  return value === "primary" ? "primary" : "secondary";
}

function asFormVariant(value: unknown): "short" | "extended" | undefined {
  return value === "extended" ? "extended" : value === "short" ? "short" : undefined;
}

function toAbsoluteUrl(url: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}

function getPayloadBaseUrl(): string {
  const value = process.env.PAYLOAD_URL?.trim();
  if (!value) {
    throw new Error("Missing required environment variable: PAYLOAD_URL");
  }
  return value;
}

function mapHeroActions(raw: unknown, pages: PublicPage[]): HomeHeroAction[] {
  if (!Array.isArray(raw) || !raw.length) {
    return DEFAULT_HERO_ACTIONS.flatMap((item) => {
      const href = resolveFallbackPath(pages, item.href);
      return href ? [{ ...item, href }] : [];
    });
  }

  return raw
    .map((item) => asObj(item))
    .map((item): HomeHeroAction | null => {
      const page = resolvePageLink(pages, item?.page);
      if (!page) return null;
      const customLabel = asString(item?.label);
      return {
        label: customLabel ?? page.title,
        href: page.path,
        style: asStyle(item?.style),
      };
    })
    .filter((item): item is HomeHeroAction => item !== null);
}

function mapGalleryImages(raw: unknown, payloadBaseUrl: string): HomeGalleryImage[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => asObj(item))
    .map((item): HomeGalleryImage | null => {
      const url = asString(item?.url);
      if (!url) return null;

      return {
        url: toAbsoluteUrl(url, payloadBaseUrl),
        alt: asString(item?.alt),
        title: asString(item?.title),
      };
    })
    .filter((item): item is HomeGalleryImage => item !== null);
}

function mapServicesItems(raw: unknown): HomeServicesItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => asObj(item))
    .map((item): HomeServicesItem | null => {
      const title = asString(item?.title);
      const text = asString(item?.text);
      if (!title || !text) return null;
      return { title, text };
    })
    .filter((item): item is HomeServicesItem => item !== null);
}

function mapStatsItems(raw: unknown): HomeStatsItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => asObj(item))
    .map((item): HomeStatsItem | null => {
      const value = asString(item?.value);
      const text = asString(item?.text);
      if (!value || !text) return null;
      return { value, text };
    })
    .filter((item): item is HomeStatsItem => item !== null);
}

function mapBlocks(raw: unknown, payloadBaseUrl: string, pages: PublicPage[]): HomePageBlock[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => asObj(item))
    .map((item): HomePageBlock | null => {
      const blockType = asString(item?.blockType)?.toLowerCase();
      if (blockType === "hero") {
        const title = asString(item?.title);
        if (!title) return null;

        return {
          type: "hero",
          eyebrow: asString(item?.eyebrow),
          title,
          description: asString(item?.description),
          actions: mapHeroActions(item?.actions, pages),
        };
      }

      if (blockType === "gallery") {
        const images = mapGalleryImages(item?.images, payloadBaseUrl);
        return {
          type: "gallery",
          title: asString(item?.title),
          category: asString(item?.category),
          context: asString(item?.context),
          variant: asString(item?.variant),
          images,
        };
      }

      if (blockType === "cta") {
        return {
          type: "cta",
          title: asString(item?.title),
          description: asString(item?.description),
          intent: asString(item?.intent),
          formVariant: asFormVariant(item?.formVariant),
        };
      }

      if (blockType === "services") {
        const title = asString(item?.title);
        if (!title) return null;

        const items = mapServicesItems(item?.items);
        const fallbackItems =
          DEFAULT_HOME_PAGE.blocks.find((block): block is HomeServicesBlock => block.type === "services")
            ?.items ?? [];

        return {
          type: "services",
          title,
          description: asString(item?.description),
          items: items.length ? items : fallbackItems,
        };
      }

      if (blockType === "stats") {
        const items = mapStatsItems(item?.items);
        const fallbackItems =
          DEFAULT_HOME_PAGE.blocks.find((block): block is HomeStatsBlock => block.type === "stats")
            ?.items ?? [];

        return {
          type: "stats",
          items: items.length ? items : fallbackItems,
        };
      }

      return null;
    })
    .filter((item): item is HomePageBlock => item !== null);
}

function fallbackHomePage(pages: PublicPage[]): HomePageData {
  return {
    blocks: DEFAULT_HOME_PAGE.blocks.map((block) => (
      block.type === "hero" ? { ...block, actions: mapHeroActions(undefined, pages) } : block
    )),
  };
}

async function fetchHomePageFromCMS(pages: PublicPage[]): Promise<HomePageData> {
  const baseUrl = getPayloadBaseUrl();
  const token = process.env.PAYLOAD_API_TOKEN?.trim();
  const endpoint = new URL("/api/globals/home-page?depth=2", baseUrl).toString();

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load home-page global: ${response.status} ${response.statusText}`);
  }

  const raw = (await response.json()) as unknown;
  const data = asObj(raw);
  const blocks = mapBlocks(data?.layout, baseUrl, pages);
  return blocks.length ? { blocks } : fallbackHomePage(pages);
}

export async function getHomePageData(): Promise<HomePageData> {
  const pages = await getPublicPages().catch(() => []);
  try {
    return await fetchHomePageFromCMS(pages);
  } catch {
    return fallbackHomePage(pages);
  }
}
