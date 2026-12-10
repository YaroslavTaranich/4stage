import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Section from "@4stage/widgets/Section";

import { composition } from "./fixtures";

export default {
  title: "Блоки/Текст",
  component: Section,
  args: { h2: "Комплект для свадьбы", markdown: composition },
} satisfies Meta<typeof Section>;

export const Default: StoryObj<typeof Section> = {};
export const NoHeading: StoryObj<typeof Section> = { args: { h2: undefined } };
