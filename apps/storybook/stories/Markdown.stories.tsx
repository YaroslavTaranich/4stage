import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Markdown from "@4stage/ui/Markdown";
import FAQ from "@4stage/widgets/FAQ";

import { composition } from "./fixtures";

export default { title: "UI-кит/Markdown", component: Markdown } satisfies Meta;

export const Examples: StoryObj<typeof Markdown> = {
  name: "Текст и список",
  args: { children: `## Состав комплекта\n\n${composition}` },
};

export const EquipmentTable: StoryObj<typeof Markdown> = {
  name: "Позиция и количество",
  args: {
    children: `## Состав комплекта

| Позиция | Количество |
| --- | ---: |
| Радиомикрофон | 2 |
| Активная колонка | 2 |
| Микшерный пульт с цифровой обработкой | 1 |
| Кабель XLR | 12 |`,
  },
};

export const WideTable: StoryObj<typeof Markdown> = {
  name: "Широкая таблица",
  args: {
    children: `## План монтажа

Порядок работ на площадке перед открытием дверей.

| Позиция | Количество | Зона | Доставка | Монтаж | Проверка |
| --- | ---: | --- | --- | --- | --- |
| Радиомикрофон | 2 | Сцена | 14:00 | 15:00 | 16:00 |
| Активная колонка | 2 | Партер | 14:00 | 14:30 | 16:00 |

После проверки техник передаст оборудование ведущему.`,
  },
};

export const Nested: StoryObj<typeof Markdown> = {
  name: "Внутри ответа FAQ",
  args: { children: composition, nested: true },
  render: ({ children }) => <FAQ items={[{ question: "Что входит в комплект?", answer: children }]} />,
};
