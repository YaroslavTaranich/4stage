import { createHmac, timingSafeEqual } from "node:crypto";
import {
  ValidationError, type Block, type BlocksField, type Field, type UIField,
} from "payload";

import { bundleUUID } from "./bundleCatalogue";
import { proposalBlock } from "./proposalBlock";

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

function isFormReader(headers: Headers) {
  const key = process.env.FOURSTAGE_INTEGRATION_TOKEN;
  const proof = headers.get("x-form-reader");
  if (!key || !proof) return false;
  const expected = createHmac("sha256", key).update("4stage:read-form:v1").digest();
  const received = Buffer.from(proof, "base64url");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

const formCopy: Field[] = [
  { name: "title", label: "Заголовок", type: "text" },
  { name: "description", label: "Пояснение", type: "textarea" },
  { name: "buttonLabel", label: "Подпись кнопки", type: "text" },
  {
    name: "bundleId",
    label: "ID комплекта",
    type: "text",
    access: { read: ({ req }) => Boolean(req.user) || isFormReader(req.headers) },
    admin: { description: "Вставьте UUID из справочника или оставьте поле пустым." },
    hooks: {
      afterRead: [({ value, req }) => (isFormReader(req.headers) ? value ?? "" : value)],
      beforeValidate: [({ value }) => (
        typeof value === "string" ? value.trim().toLowerCase() : value
      )],
    },
    validate: (value: string | null | undefined) =>
      !value?.trim() || bundleUUID.test(value.trim()) || "Укажите UUID комплекта.",
  },
];

const markdownEditor = { Field: "./components/MarkdownField#MarkdownField" };

const faqFields: Field[] = [
  { name: "question", label: "Вопрос", type: "text", required: true },
  {
    name: "answer",
    label: "Ответ",
    type: "textarea",
    required: true,
    admin: {
      components: markdownEditor,
      description: "Поддерживает Markdown. Можно добавлять списки, ссылки и выделение.",
    },
  },
];

const pageBlocks: Block[] = [
  {
    slug: "hero",
    labels: { singular: "Первый экран", plural: "Первые экраны" },
    fields: [
      { name: "image", label: "Фото первого экрана", type: "upload", relationTo: "media" },
      { name: "eyebrow", label: "Надзаголовок", type: "text" },
      { name: "title", label: "Заголовок", type: "text", required: true },
      { name: "description", label: "Описание", type: "textarea" },
      {
        name: "actions",
        label: "Кнопки",
        type: "array",
        labels: { singular: "Кнопка", plural: "Кнопки" },
        fields: actionFields,
      },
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
        admin: {
          components: markdownEditor,
          description: "Поддерживает Markdown. Сюда можно вставить состав комплекта.",
        },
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
        labels: { singular: "Карточку", plural: "Карточки" },
        fields: [
          { name: "title", label: "Название", type: "text", required: true },
          {
            name: "text",
            label: "Описание",
            type: "textarea",
            required: true,
            admin: {
              components: markdownEditor,
              description: "Поддерживает Markdown. Можно вставить состав комплекта.",
            },
          },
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
      labels: { singular: "Показатель", plural: "Показатели" },
      fields: [
        { name: "value", label: "Значение", type: "text", required: true },
        { name: "text", label: "Подпись", type: "textarea", required: true },
      ],
    }],
  },
  {
    slug: "leadForm",
    labels: { singular: "Подробная форма (CTA)", plural: "Подробные формы (CTA)" },
    fields: formCopy,
  },
  {
    slug: "shortCta",
    labels: { singular: "Короткая форма (Short CTA)", plural: "Короткие формы (Short CTA)" },
    fields: formCopy,
  },
  {
    slug: "faq",
    labels: { singular: "Вопросы и ответы", plural: "Вопросы и ответы" },
    fields: [
      { name: "title", label: "Заголовок", type: "text" },
      {
        name: "items",
        type: "array",
        label: "Вопросы и ответы",
        labels: { singular: "Вопрос", plural: "Вопросы и ответы" },
        fields: faqFields,
      },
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
  proposalBlock,
];

export const pageLayout: BlocksField = {
  name: "layout",
  label: "Блоки страницы",
  labels: { singular: "Блок", plural: "Блоки страницы" },
  type: "blocks",
  blocks: pageBlocks,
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
  section: ({ markdown }) => hasText(markdown),
  gallery: ({ images }) => Array.isArray(images) && images.some((image) => image != null),
  services: ({ items }) => hasItems(items),
  stats: ({ items }) => hasItems(items),
  faq: ({ items }) => hasItems(items),
  links: ({ pages }) => hasItems(pages),
  leadForm: () => true,
  shortCta: () => true,
  proposalForm: () => true,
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
