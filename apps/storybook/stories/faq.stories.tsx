import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import FAQ from "@4stage/widgets/FAQ";

import { faq } from "./fixtures";

export default { title: "Блоки/Вопросы и ответы", component: FAQ, args: { items: faq } } satisfies Meta<typeof FAQ>;

export const Default: StoryObj<typeof FAQ> = {};
export const OneQuestion: StoryObj<typeof FAQ> = { args: { items: faq.slice(0, 1) } };
export const OpenAnswer: StoryObj<typeof FAQ> = {
  async play({ canvasElement }) {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText(faq[1].question));
    await expect(canvas.getByText("Пришлём обновлённый расчёт.")).toBeVisible();
  },
};
