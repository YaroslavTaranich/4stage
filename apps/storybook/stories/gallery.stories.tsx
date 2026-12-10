import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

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
    canvas.getByRole<HTMLButtonElement>("button", { name: "Открыть фото 1" }).focus();
    await userEvent.keyboard("{Enter}");
    const dialog = canvas.getByRole("dialog");
    const firstPhoto = within(dialog).getByRole<HTMLImageElement>("img", { name: images[0].alt });
    await waitFor(() => expect(firstPhoto.naturalWidth).toBeGreaterThan(0));
    await userEvent.keyboard("{ArrowRight}");
    await within(dialog).findByRole("img", { name: images[1].alt });
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const MobileSwipe: StoryObj<typeof Gallery> = {
  name: "Мобильная галерея · свайпы",
  globals: { viewport: { value: "320-568", isRotated: false } },
  async play({ canvasElement }) {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Открыть фото 1" }));
    const viewer = within(canvas.getByRole("dialog"));
    await expect(viewer.getByRole("status")).toHaveTextContent("Фото 1 из 3");
    await expect(viewer.queryByRole("button", { name: "Следующее фото" })).not.toBeInTheDocument();
  },
};
