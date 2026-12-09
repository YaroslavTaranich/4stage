import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import CTAForm from "@4stage/widgets/CTAForm";

import { pageStoryLinks, rejectDemoLead, submitDemoLead } from "./fixtures";
import { fillAndSubmit } from "./lead-interactions";

export default {
  title: "Блоки/Короткая форма (Short CTA)",
  component: CTAForm,
  args: { page: "demo", expanded: false, submitLead: submitDemoLead, privacyPolicyHref: pageStoryLinks.policy },
} satisfies Meta<typeof CTAForm>;

export const Default: StoryObj<typeof CTAForm> = {
  async play({ canvasElement }) {
    const link = within(canvasElement).getByRole<HTMLAnchorElement>("link", {
      name: "политикой конфиденциальности",
    });
    const target = new URL(link.href);
    const catalog = new URL("./", canvasElement.ownerDocument.URL);
    await expect(target.pathname).toBe(catalog.pathname);
    await expect(target.searchParams.get("path")).toBe("/story/страницы-лейаут--policy");
  },
};
export const Success: StoryObj<typeof CTAForm> = {
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false);
    await expect(await canvas.findByRole("status")).toHaveTextContent("Заявка отправлена");
  },
};
export const Rejected: StoryObj<typeof CTAForm> = {
  args: { submitLead: rejectDemoLead },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false);
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Сервис временно недоступен");
  },
};

export const ValidationError: StoryObj<typeof CTAForm> = {
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false, "не телефон");
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Введите телефон");
  },
};

export const Submitting: StoryObj<typeof CTAForm> = {
  args: { submitLead: () => new Promise<Response>(() => {}) },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false);
    await expect(canvas.getByRole("button", { name: "Отправляем..." })).toBeDisabled();
  },
};
