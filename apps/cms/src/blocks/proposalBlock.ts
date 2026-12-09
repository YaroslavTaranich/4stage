import { randomUUID } from "node:crypto";

import { ValidationError, type Block } from "payload";

import { bundleUUID } from "./bundleCatalogue";

export const proposalBlock: Block = {
  slug: "proposalForm",
  labels: { singular: "Форма по комплекту", plural: "Формы по комплекту" },
  fields: [
    {
      name: "priceFromRub",
      label: "Цена от, ₽",
      type: "number",
      min: 0,
      max: 999999999,
      admin: { description: "Подставляется при импорте состава. Можно изменить вручную." },
      validate: (value: number | null | undefined) =>
        value == null || (Number.isInteger(value) && value >= 0 && value <= 999999999) ||
        "Укажите целую цену от 0 до 999 999 999 ₽.",
    },
    { name: "reviewRider", label: "Бэклайн с уточнением райдера", type: "checkbox" },
    {
      name: "bundle",
      label: "Комплект Make Smeta",
      type: "json",
      required: true,
      admin: { components: { Field: "./components/BundlePicker#BundlePicker" } },
    },
    {
      name: "publicComposition",
      label: "Текст состава на сайте",
      type: "textarea",
      maxLength: 10000,
      admin: {
        components: { Field: "./components/MarkdownField#MarkdownField" },
        description: "Маркированный список Markdown. Начинайте каждую позицию с «- ». Пустое поле показывает исходный состав комплекта.",
      },
    },
    { name: "publishedVersion", type: "text", admin: { hidden: true } },
  ],
};

export function publishProposalBlocks(layout: unknown): void {
  if (!Array.isArray(layout)) return;
  layout.forEach((block, index) => {
    if (block?.blockType !== "proposalForm") return;
    const { bundle } = block;
    if (typeof bundle?.id !== "string" || !bundleUUID.test(bundle.id) ||
        !Array.isArray(bundle.items) || bundle.items.length < 1 || bundle.items.length > 200) {
      throw new ValidationError({
        errors: [{
          path: `layout.${index}.bundle`,
          message: "Выберите комплект из Make Smeta с 1–200 позициями.",
        }],
      });
    }
    block.publishedVersion = randomUUID();
  });
}
