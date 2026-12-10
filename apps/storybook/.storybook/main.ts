import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/nextjs-vite";

const webDirectory = fileURLToPath(new URL("../../web", import.meta.url));

const config: StorybookConfig = {
  framework: {
    name: "@storybook/nextjs-vite",
    options: { nextConfigPath: fileURLToPath(new URL("../../web/next.config.js", import.meta.url)) },
  },
  stories: ["../stories/*.stories.tsx"],
  async viteFinal(config) {
    return {
      ...config,
      base: "./",
      css: { ...config.css, postcss: webDirectory },
    };
  },
};

export default config;
