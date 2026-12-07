import type { GlobalConfig } from "payload";

import { validatePageBundles } from "../blocks/makeSmetaBundles";
import { bundleCataloguePanel, pageLayout, validatePageLayout } from "../blocks/pageBlocks";

export const HomePage: GlobalConfig = {
  slug: "home-page",
  label: "Home Page",
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [async ({ data, originalDoc }) => {
      const layout = data.layout === undefined ? originalDoc?.layout : data.layout;
      validatePageLayout(layout);
      await validatePageBundles(layout, originalDoc?.layout);
      return data;
    }],
  },
  fields: [
    bundleCataloguePanel,
    {
      ...pageLayout,
      required: true,
      defaultValue: [
        {
          blockType: "hero",
          eyebrow: "Технический продакшн",
          title: "4STAGE - оборудование и команда для мероприятий",
          description:
            "Помогаем провести событие без технических сбоев: звук, свет и сцена под ключ. Работаем прозрачно, быстро отвечаем и подбираем решение под бюджет площадки.",
          actions: [],
        },
        {
          blockType: "services",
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
          blockType: "stats",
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
          blockType: "leadForm",
          title: "Рассчитать смету",
          description:
            "Опишите мероприятие максимально подробно, и мы подготовим предложение по оборудованию и стоимости.",
        },
      ],
    },
  ],
};
