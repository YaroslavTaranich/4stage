import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import FAQ from "@4stage/widgets/FAQ";

import { faq } from "./fixtures";

export default { title: "Блоки/Вопросы и ответы", component: FAQ, args: { items: faq } } satisfies Meta<typeof FAQ>;

export const Default: StoryObj<typeof FAQ> = { name: "Закрытые вопросы" };
export const OneQuestion: StoryObj<typeof FAQ> = { name: "Один вопрос", args: { items: faq.slice(0, 1) } };
export const OpenAnswer: StoryObj<typeof FAQ> = {
  name: "Открытый ответ",
  async play({ canvasElement }) {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText(faq[1].question));
    await waitFor(() => expect(canvas.getByText("Пришлём обновлённый расчёт.")).toBeVisible());
  },
};

export const LongList: StoryObj<typeof FAQ> = {
  name: "Шесть вопросов",
  args: {
    items: [
      ...faq,
      {
        question: "За сколько времени нужно забронировать оборудование?",
        answer: "Лучше связаться заранее, чтобы мы успели проверить наличие оборудования и согласовать время монтажа.",
      },
      {
        question: "Можно ли арендовать звук для мероприятия на открытой площадке?",
        answer: "Да. Подберём комплект с учётом размеров площадки, электропитания и защиты от осадков.",
      },
      {
        question: "Будет ли техник на площадке во время мероприятия?",
        answer: "Сопровождение техника можно включить в заявку. Уточним, нужен ли он на весь день или только на монтаж и настройку.",
      },
      {
        question: "Как согласовать время доставки и монтажа?",
        answer: "Сообщите время доступа на площадку и начало программы. Мы предложим график доставки, монтажа и проверки звука.",
      },
    ],
  },
  async play({ canvasElement }) {
    const canvas = within(canvasElement);
    const firstAnswer = canvas.getByText(faq[0].answer);
    const secondAnswer = canvas.getByText("Пришлём обновлённый расчёт.");

    await userEvent.click(canvas.getByText(faq[0].question));
    await waitFor(() => expect(firstAnswer).toBeVisible());
    await userEvent.click(canvas.getByText(faq[1].question));
    await waitFor(() => expect(firstAnswer).not.toBeVisible());
    await waitFor(() => expect(secondAnswer).toBeVisible());
  },
};
