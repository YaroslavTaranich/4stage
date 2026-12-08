import {
  ValidationError, type Block, type BlocksField, type Field, type UIField,
} from "payload";

import { bundleUUID } from "./bundleCatalogue";

export const bundleCataloguePanel: UIField = {
  name: "bundleCatalogue",
  type: "ui",
  admin: { components: { Field: "./components/PageBundleCatalogue#PageBundleCatalogue" } },
};

const actionFields: Field[] = [
  { name: "label", label: "Подпись", type: "text" },
  { name: "page", label: "Страница", type: "relationship", relationTo: "pages", required: true },
  {
    name: "style",
    label: "Вид кнопки",
    type: "select",
    defaultValue: "secondary",
    options: [
      { label: "Основная", value: "primary" },
      { label: "Дополнительная", value: "secondary" },
    ],
  },
];

const formCopy: Field[] = [
  { name: "title", label: "Заголовок", type: "text" },
  { name: "description", label: "Пояснение", type: "textarea" },
  { name: "buttonLabel", label: "Подпись кнопки", type: "text" },
];

export const legacyCTAFields: Field[] = [
  ...formCopy,
  { name: "intent", type: "text" },
  { name: "variant", type: "text" },
  {
    name: "formVariant",
    label: "Вариант формы",
    type: "select",
    defaultValue: "short",
    options: [
      { label: "Короткая", value: "short" },
      { label: "Расширенная", value: "extended" },
    ],
  },
];

export const faqFields: Field[] = [
  { name: "question", label: "Вопрос", type: "text", required: true },
  { name: "answer", label: "Ответ", type: "textarea", required: true },
];

const pageBlocks: Block[] = [
  {
    slug: "hero",
    labels: { singular: "Первый экран", plural: "Первые экраны" },
    fields: [
      { name: "eyebrow", label: "Надзаголовок", type: "text" },
      { name: "title", label: "Заголовок", type: "text", required: true },
      { name: "description", label: "Описание", type: "textarea" },
      { name: "actions", label: "Кнопки", type: "array", fields: actionFields },
    ],
  },
  {
    slug: "section",
    labels: { singular: "Текст", plural: "Текстовые секции" },
    fields: [
      { name: "h2", label: "Заголовок", type: "text" },
      {
        name: "markdown",
        label: "Текст",
        type: "textarea",
        admin: { description: "Поддерживает Markdown. Сюда можно вставить состав комплекта." },
      },
      {
        name: "paragraphs",
        label: "Ранее сохранённые абзацы",
        type: "array",
        admin: { condition: (data, siblingData) => Boolean(siblingData?.paragraphs?.length) },
        fields: [{ name: "text", label: "Абзац", type: "textarea", required: true }],
      },
    ],
  },
  {
    slug: "gallery",
    labels: { singular: "Галерея", plural: "Галереи" },
    fields: [
      { name: "title", label: "Заголовок", type: "text" },
      {
        name: "images",
        label: "Фотографии",
        type: "relationship",
        relationTo: "media",
        hasMany: true,
        required: true,
        filterOptions: { mimeType: { contains: "image/" } },
      },
      { name: "category", type: "text", admin: { hidden: true } },
      { name: "context", type: "text", admin: { hidden: true } },
      { name: "variant", type: "text", admin: { hidden: true } },
    ],
  },
  {
    slug: "services",
    labels: { singular: "Карточки", plural: "Карточки" },
    fields: [
      { name: "title", label: "Заголовок", type: "text", required: true },
      { name: "description", label: "Описание", type: "textarea" },
      {
        name: "items",
        label: "Карточки",
        type: "array",
        fields: [
          { name: "title", label: "Название", type: "text", required: true },
          { name: "text", label: "Описание", type: "textarea", required: true },
          { name: "image", label: "Иконка или изображение", type: "upload", relationTo: "media" },
          { name: "page", label: "Ссылка на страницу", type: "relationship", relationTo: "pages" },
        ],
      },
    ],
  },
  {
    slug: "stats",
    labels: { singular: "Цифры", plural: "Цифры" },
    fields: [{
      name: "items",
      label: "Показатели",
      type: "array",
      fields: [
        { name: "value", label: "Значение", type: "text", required: true },
        { name: "text", label: "Подпись", type: "textarea", required: true },
      ],
    }],
  },
  {
    slug: "leadForm",
    labels: { singular: "CTA", plural: "CTA" },
    fields: [
      ...formCopy,
      {
        name: "bundleId",
        label: "ID комплекта",
        type: "text",
        access: { read: ({ req }) => Boolean(req.user) },
        admin: { description: "Вставьте UUID из справочника или оставьте поле пустым." },
        hooks: {
          beforeValidate: [({ value }) => (
            typeof value === "string" ? value.trim().toLowerCase() : value
          )],
        },
        validate: (value: string | null | undefined) =>
          !value?.trim() || bundleUUID.test(value.trim()) || "Укажите UUID комплекта.",
      },
    ],
  },
  { slug: "shortCta", labels: { singular: "Short CTA", plural: "Short CTA" }, fields: formCopy },
  {
    slug: "faq",
    labels: { singular: "Вопросы и ответы", plural: "Вопросы и ответы" },
    fields: [
      { name: "title", label: "Заголовок", type: "text" },
      { name: "items", label: "Вопросы и ответы", type: "array", fields: faqFields },
    ],
  },
  {
    slug: "links",
    labels: { singular: "Ссылки на страницы", plural: "Ссылки на страницы" },
    fields: [
      { name: "title", label: "Заголовок", type: "text" },
      { name: "pages", label: "Страницы", type: "relationship", relationTo: "pages", hasMany: true },
    ],
  },
  {
    slug: "cta",
    labels: { singular: "Ранее добавленная форма", plural: "Ранее добавленные формы" },
    fields: legacyCTAFields,
  },
  {
    slug: "proposals",
    labels: { singular: "Ранее добавленные предложения", plural: "Ранее добавленные предложения" },
    fields: [
      { name: "title", label: "Заголовок", type: "text" },
      { name: "proposals", label: "Предложения", type: "relationship", relationTo: "proposals", hasMany: true, required: true },
    ],
  },
];

export const pageLayout: BlocksField = {
  name: "layout",
  label: "Блоки страницы",
  type: "blocks",
  blocks: pageBlocks,
  filterOptions: ({ siblingData }) => {
    const layout = siblingData && typeof siblingData === "object" && "layout" in siblingData
      ? siblingData.layout : undefined;
    const current: Array<{ blockType?: string }> = Array.isArray(layout) ? layout : [];
    return pageBlocks
      .map(({ slug }) => slug)
      .filter((slug) => (slug !== "cta" && slug !== "proposals")
        || current.some((block) => block.blockType === slug));
  },
};

function hasText(value: unknown): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasItems(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

type LayoutBlock = Record<string, unknown> & { blockType?: string; title?: string };

const filledBlock: Record<string, (block: LayoutBlock) => boolean> = {
  hero: ({ title }) => hasText(title),
  section: ({ markdown, paragraphs }) => hasText(markdown) || hasItems(paragraphs),
  gallery: ({ images }) => Array.isArray(images) && images.some((image) => image != null),
  services: ({ items }) => hasItems(items),
  stats: ({ items }) => hasItems(items),
  faq: ({ items }) => hasItems(items),
  links: ({ pages }) => hasItems(pages),
  proposals: ({ proposals }) => hasItems(proposals),
  cta: () => true,
  leadForm: () => true,
  shortCta: () => true,
};

export function validatePageLayout(value: unknown) {
  const blocks: LayoutBlock[] = Array.isArray(value) ? value : [];
  if (!blocks.length) {
    throw new ValidationError({
      errors: [{ path: "layout", message: "Добавьте хотя бы один заполненный блок." }],
    });
  }

  const empty = blocks.findIndex((block) => !filledBlock[block?.blockType ?? ""]?.(block));
  if (empty >= 0) {
    const gallery = blocks[empty]?.blockType === "gallery";
    throw new ValidationError({
      errors: [gallery ? {
        path: `layout.${empty}.images`,
        message: "Добавьте хотя бы одну фотографию.",
      } : {
        path: "layout",
        message: `Заполните или удалите блок №${empty + 1}.`,
      }],
    });
  }
}
