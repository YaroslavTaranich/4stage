import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Links from "@4stage/widgets/Links";

import { links } from "./fixtures";

export default { title: "Блоки/Ссылки на страницы", component: Links, args: { related: links } } satisfies Meta<typeof Links>;

export const Default: StoryObj<typeof Links> = {};
export const SingleLink: StoryObj<typeof Links> = { args: { related: links.slice(1) } };
