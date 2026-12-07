import type { CollectionConfig } from "payload";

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
  },
  versions: {
    drafts: true,
  },
  access: {
    read: () => true,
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
