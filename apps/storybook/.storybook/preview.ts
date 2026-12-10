import type { Preview } from "@storybook/nextjs-vite";

import "@4stage/ui/site.css";

const preview: Preview = {
  parameters: { layout: "padded", nextjs: { appDirectory: true } },
};

export default preview;
