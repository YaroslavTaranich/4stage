import type { GlobalConfig } from "payload";

const heroActionsFields: GlobalConfig["fields"] = [
  {
    name: "label",
    type: "text",
    required: false,
    admin: {
      description: "Optional custom button label. If empty, page title will be used.",
    },
  },
  {
    name: "page",
    type: "relationship",
    relationTo: "pages",
    required: true,
  },
  {
    name: "style",
    type: "select",
    required: false,
    defaultValue: "secondary",
    options: [
      { label: "Primary", value: "primary" },
      { label: "Secondary", value: "secondary" },
    ],
  },
];

export const HomePage: GlobalConfig = {
  slug: "home-page",
  label: "Home Page",
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "layout",
      type: "blocks",
      required: true,
      blocks: [
        {
          slug: "hero",
          labels: {
            singular: "Hero Block",
            plural: "Hero Blocks",
          },
          fields: [
            {
              name: "eyebrow",
              type: "text",
              required: false,
            },
            {
              name: "title",
              type: "text",
              required: true,
            },
            {
              name: "description",
              type: "textarea",
              required: false,
            },
            {
              name: "actions",
              type: "array",
              labels: {
                singular: "Button",
                plural: "Buttons",
              },
              fields: heroActionsFields,
              required: false,
            },
          ],
        },
        {
          slug: "gallery",
          labels: {
            singular: "Gallery Block",
            plural: "Gallery Blocks",
          },
          fields: [
            {
              name: "title",
              type: "text",
              required: false,
            },
            {
              name: "category",
              type: "text",
              required: false,
            },
            {
              name: "context",
              type: "text",
              required: false,
            },
            {
              name: "variant",
              type: "text",
              required: false,
            },
            {
              name: "images",
              type: "relationship",
              relationTo: "media",
              hasMany: true,
              required: false,
            },
          ],
        },
        {
          slug: "cta",
          labels: {
            singular: "CTA Form Block",
            plural: "CTA Form Blocks",
          },
          fields: [
            {
              name: "title",
              type: "text",
              required: false,
            },
            {
              name: "description",
              type: "textarea",
              required: false,
            },
            {
              name: "intent",
              type: "text",
              required: false,
            },
            {
              name: "formVariant",
              type: "select",
              required: false,
              defaultValue: "short",
              options: [
                { label: "Короткая", value: "short" },
                { label: "Расширенная", value: "extended" },
              ],
            },
          ],
        },
        {
          slug: "services",
          labels: {
            singular: "Services Block",
            plural: "Services Blocks",
          },
          fields: [
            {
              name: "title",
              type: "text",
              required: true,
            },
            {
              name: "description",
              type: "textarea",
              required: false,
            },
            {
              name: "items",
              type: "array",
              required: false,
              labels: {
                singular: "Service Item",
                plural: "Service Items",
              },
              fields: [
                {
                  name: "title",
                  type: "text",
                  required: true,
                },
                {
                  name: "text",
                  type: "textarea",
                  required: true,
                },
              ],
            },
          ],
        },
        {
          slug: "stats",
          labels: {
            singular: "Stats Block",
            plural: "Stats Blocks",
          },
          fields: [
            {
              name: "items",
              type: "array",
              required: false,
              labels: {
                singular: "Stat Item",
                plural: "Stat Items",
              },
              fields: [
                {
                  name: "value",
                  type: "text",
                  required: true,
                },
                {
                  name: "text",
                  type: "textarea",
                  required: true,
                },
              ],
            },
          ],
        },
      ],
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
          blockType: "cta",
          title: "Рассчитать смету",
          description:
            "Опишите мероприятие максимально подробно, и мы подготовим предложение по оборудованию и стоимости.",
          intent: "estimate",
          formVariant: "extended",
        },
      ],
    },
  ],
};
