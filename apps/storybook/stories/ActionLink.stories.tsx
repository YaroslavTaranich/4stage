import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import ActionLink from "@4stage/ui/ActionLink";

export default {
  title: "UI-кит/Ссылка-действие",
  component: ActionLink,
  args: { href: "#details", children: "Что входит в комплект" },
} satisfies Meta<typeof ActionLink>;

export const Primary: StoryObj<typeof ActionLink> = {};
export const Secondary: StoryObj<typeof ActionLink> = { args: { variant: "secondary" } };
