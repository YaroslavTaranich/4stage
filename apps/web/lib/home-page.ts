import "server-only";

import { asObject, mapPageBlocks, type HeroBlock, type PageBlock } from "./page-blocks";
import { getPublicPages, resolveFallbackPath, type PublicPage } from "./public-pages";

type HomePageData = { blocks: PageBlock[] };

const DEFAULT_HERO_ACTIONS: HeroBlock["actions"] = [
  { title: "Аренда звука", href: "/arenda-zvuka", primary: true },
  { title: "Аренда света", href: "/arenda-sveta", primary: false },
  { title: "Аренда сцены", href: "/arenda-sceny", primary: false },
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
      expanded: true,
    },
  ],
};

function fallbackHomePage(pages: PublicPage[]): HomePageData {
  return {
    blocks: DEFAULT_HOME_PAGE.blocks.map((block) => (
      block.type === "hero" ? {
        ...block,
        actions: block.actions.flatMap((action) => {
          const href = resolveFallbackPath(pages, action.href);
          return href ? [{ ...action, href }] : [];
        }),
      } : block
    )),
  };
}

async function fetchHomePageFromCMS(pages: PublicPage[]): Promise<HomePageData> {
  const baseUrl = process.env.PAYLOAD_URL?.trim();
  if (!baseUrl) throw new Error("Missing required environment variable: PAYLOAD_URL");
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
  const data = asObject(raw);
  return Array.isArray(data?.layout)
    ? { blocks: mapPageBlocks(data.layout, baseUrl, pages) }
    : fallbackHomePage(pages);
}

export async function getHomePageData(): Promise<HomePageData> {
  const pages = await getPublicPages().catch(() => []);
  try {
    return await fetchHomePageFromCMS(pages);
  } catch {
    return fallbackHomePage(pages);
  }
}
