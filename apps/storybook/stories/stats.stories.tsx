import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Stats from "@4stage/widgets/Stats";

import { stats } from "./fixtures";

export default {
  title: "Блоки/Цифры",
  component: Stats,
  args: { block: stats },
} satisfies Meta<typeof Stats>;

export const Default: StoryObj<typeof Stats> = {};
export const OneIndicator: StoryObj<typeof Stats> = {
  args: { block: { items: [{ value: "Более 150 мероприятий", text: "Поддержали за один сезон на разных площадках" }] } },
};
