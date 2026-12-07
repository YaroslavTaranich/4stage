import {
  APIError, type CollectionConfig, type PayloadRequest, type RelationshipField,
} from "payload";

import { getPublicPages, isPageSegment } from "./publicPages";

const seoFields: CollectionConfig["fields"] = [
  { name: "metaTitle", type: "text" },
  { name: "metaDescription", type: "textarea" },
  { name: "h1", type: "text" },
  { name: "ogTitle", type: "text" },
  { name: "ogDescription", type: "textarea" },
  { name: "canonicalUrl", type: "text" },
  { name: "robots", type: "text" },
  { name: "schema", type: "json" },
];

const ctaFields: CollectionConfig["fields"] = [
  { name: "title", type: "text" },
  { name: "intent", type: "text" },
  { name: "variant", type: "text" },
  {
    name: "formVariant",
    type: "select",
    required: false,
    defaultValue: "short",
    options: [
      { label: "Короткая", value: "short" },
      { label: "Расширенная", value: "extended" },
    ],
    admin: {
      description: "Вариант формы заявки для CTA-блока",
    },
  },
];

export const Pages: CollectionConfig = {
  slug: "pages",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "updatedAt"],
    components: { views: { list: { Component: "./components/PageTree#PageTree" } } },
  },
  versions: {
    drafts: true,
  },
  access: {
    read: async ({ req }) => {
      if (req.user) return true;
      const pages = await getPublicPages(req);
      return {
        _status: { equals: "published" },
        id: { in: pages.map(({ id }) => id) },
      };
    },
  },
  endpoints: [{
    path: "/public-index",
    method: "get",
    handler: async (req) => Response.json(
      { pages: await getPublicPages(req) },
      { headers: { "Cache-Control": "no-store" } },
    ),
  }],
  hooks: {
    beforeChange: [async ({ data, originalDoc, req }) => {
      const slug = data.slug ?? originalDoc?.slug;
      const parentValue = data.parent === undefined ? originalDoc?.parent : data.parent;
      if (slug && !isPageSegment(slug, parentValue == null)) {
        throw new APIError("Адрес должен быть одним сегментом и не совпадать с системным адресом.", 400);
      }
      if (data.parent === undefined) return data;

      const visited = new Set<number>(originalDoc ? [originalDoc.id] : []);
      let { parent } = data;
      while (parent != null) {
        const id: number = typeof parent === "object" ? parent.id : parent;
        if (visited.has(id)) {
          throw new APIError("Выбранная родительская страница образует цикл.", 400);
        }
        visited.add(id);

        // Each lookup provides the ID needed for the next ancestor.
        // eslint-disable-next-line no-await-in-loop
        const ancestor = await req.payload.findByID({
          collection: "pages",
          id,
          depth: 0,
          draft: true,
          disableErrors: true,
          overrideAccess: false,
          req,
          select: { parent: true },
        });
        if (!ancestor) {
          throw new APIError("Родительская страница не найдена.", 400);
        }
        parent = ancestor.parent;
      }

      return data;
    }],
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { components: { afterInput: ["./components/PublishedPageLink#PublishedPageLink"] } },
    },
    {
      name: "parent",
      label: "Родительская страница",
      type: "relationship",
      relationTo: "pages",
      index: true,
      // Payload accepts null for an unset relationship but omits it from DefaultValue.
      defaultValue: (({ req }: { req: PayloadRequest }) => {
        const createPath = `${req.payload.config.routes.admin}/collections/pages/create`;
        const parent = req.query?.parent;
        if (req.pathname !== createPath || typeof parent !== "string" || !/^[1-9]\d*$/.test(parent)) {
          return null;
        }
        const id = Number(parent);
        return Number.isSafeInteger(id) ? id : null;
      }) as RelationshipField["defaultValue"],
      admin: {
        description: "Пустое поле размещает страницу под главной.",
      },
    },
    {
      name: "showBreadcrumbs",
      label: "Показывать хлебные крошки",
      type: "checkbox",
      defaultValue: false,
    },
    {
      name: "seo",
      type: "group",
      fields: seoFields,
    },
    {
      name: "layout",
      type: "blocks",
      blocks: [
        {
          slug: "section",
          fields: [
            { name: "h2", type: "text" },
            {
              name: "paragraphs",
              type: "array",
              fields: [{ name: "text", type: "textarea", required: true }],
            },
          ],
        },
        {
          slug: "gallery",
          fields: [
            { name: "title", type: "text" },
            { name: "category", type: "text" },
            { name: "context", type: "text" },
            { name: "variant", type: "text" },
            {
              name: "images",
              type: "relationship",
              relationTo: "media",
              hasMany: true,
            },
          ],
        },
        {
          slug: "proposals",
          labels: { singular: "Предложения", plural: "Предложения" },
          fields: [
            { name: "title", label: "Заголовок", type: "text" },
            { name: "proposals", label: "Предложения", type: "relationship", relationTo: "proposals", hasMany: true, required: true },
          ],
        },
        {
          slug: "cta",
          fields: ctaFields,
        },
      ],
    },
    {
      name: "bottomCta",
      type: "group",
      fields: ctaFields,
    },
    {
      name: "faq",
      type: "array",
      fields: [
        { name: "question", type: "text", required: true },
        { name: "answer", type: "textarea", required: true },
      ],
    },
    {
      name: "relatedPages",
      type: "relationship",
      relationTo: "pages",
      hasMany: true,
    },
  ],
};
