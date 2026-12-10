import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import Gallery from "@4stage/widgets/Gallery";

import { images } from "./fixtures";

export default {
  title: "Блоки/Галерея",
  component: Gallery,
  args: { title: "Галерея", images },
} satisfies Meta<typeof Gallery>;

export const Default: StoryObj<typeof Gallery> = {};
export const SingleImage: StoryObj<typeof Gallery> = { args: { images: images.slice(0, 1) } };
export const Keyboard: StoryObj<typeof Gallery> = {
  async play({ canvasElement }) {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    const dialog = canvas.getByRole("dialog");
    await expect(within(dialog).getByRole("img", { name: images[0].alt })).toBeVisible();
    await userEvent.keyboard("{ArrowRight}");
    await expect(within(dialog).getByRole("img", { name: images[1].alt })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};
