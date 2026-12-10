import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Services from "@4stage/widgets/Services";

import { services } from "./fixtures";

export default {
  title: "Блоки/Карточки",
  component: Services,
  args: { block: services },
} satisfies Meta<typeof Services>;

export const Default: StoryObj<typeof Services> = {};
export const OneCard: StoryObj<typeof Services> = { args: { block: { ...services, items: services.items.slice(0, 1) } } };
