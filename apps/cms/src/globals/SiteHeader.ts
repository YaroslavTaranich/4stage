import type { GlobalConfig } from "payload";

export const SiteHeader: GlobalConfig = {
  slug: "site-header",
  label: "Шапка сайта",
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "logo",
      label: "Логотип",
      type: "relationship",
      relationTo: "media",
      required: false,
    },
    {
      name: "logoWidth",
      label: "Ширина логотипа",
      type: "number",
      required: false,
      min: 1,
      admin: {
        description: "Ширина в пикселях, например 152.",
      },
    },
    {
      name: "logoHeight",
      label: "Высота логотипа",
      type: "number",
      required: false,
      min: 1,
      admin: {
        description: "Высота в пикселях, например 38.",
      },
    },
    {
      name: "menuItems",
      label: "Пункты меню",
      type: "array",
      labels: {
        singular: "Пункт меню",
        plural: "Пункты меню",
      },
      admin: {
        description: "Выберите страницы и перетащите пункты в нужном порядке. На сайте видны ссылки на опубликованные страницы. Если таких ссылок нет, в шапке остаётся только логотип.",
      },
      fields: [
        {
          name: "label",
          label: "Подпись",
          type: "text",
          required: false,
          admin: {
            description: "Если поле пустое, в меню используется название страницы.",
          },
        },
        {
          name: "page",
          label: "Страница",
          type: "relationship",
          relationTo: "pages",
          required: true,
        },
      ],
    },
    {
      name: "phoneText",
      label: "Номер телефона для показа",
      type: "text",
      required: false,
    },
    {
      name: "phoneHref",
      label: "Ссылка для звонка",
      type: "text",
      required: false,
      admin: {
        description: "Например, tel:+70000000000.",
      },
    },
  ],
};
