import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Hero from "@4stage/widgets/Hero";

import { hero, images } from "./fixtures";

export default {
  title: "Блоки/Первый экран",
  component: Hero,
  args: { block: hero, primary: true },
} satisfies Meta<typeof Hero>;

export const Default: StoryObj<typeof Hero> = {};
export const OneAction: StoryObj<typeof Hero> = { args: { block: { ...hero, actions: hero.actions.slice(0, 1) } } };
export const SecondaryHeading: StoryObj<typeof Hero> = {
  args: {
    primary: false,
    block: { ...hero, actions: [], title: "Техническое сопровождение мероприятий на открытых и закрытых площадках" },
  },
};

export const WithPhoto: StoryObj<typeof Hero> = { args: { block: { ...hero, image: images[1] } } };
