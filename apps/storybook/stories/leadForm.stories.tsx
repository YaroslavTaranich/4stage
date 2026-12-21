import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import CTAForm from "@4stage/widgets/CTAForm";

import { pageStoryLinks, rejectDemoLead, submitDemoLead } from "./fixtures";
import { fillAndSubmit, showRequiredErrors } from "./lead-interactions";

export default {
  title: "Блоки/Подробная форма (CTA)",
  component: CTAForm,
  args: { page: "demo", expanded: true, submitLead: submitDemoLead, privacyPolicyHref: pageStoryLinks.policy },
} satisfies Meta<typeof CTAForm>;

export const Default: StoryObj<typeof CTAForm> = {
  args: { title: "Расскажите о вашем мероприятии" },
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
    const canvas = await fillAndSubmit(canvasElement, true);
    await expect(await canvas.findByRole("status")).toHaveTextContent("Заявка отправлена");
  },
};
export const Rejected: StoryObj<typeof CTAForm> = {
  args: { submitLead: rejectDemoLead },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, true);
    await expect(await canvas.findByRole("alert"))
      .toHaveTextContent(/^Сервис временно недоступен\. Повторите отправку\.$/);
  },
};

export const ValidationError: StoryObj<typeof CTAForm> = {
  name: "Ошибки обязательных полей",
  async play({ canvasElement }) {
    await showRequiredErrors(canvasElement, true);
  },
};

export const IncompletePhone: StoryObj<typeof CTAForm> = {
  name: "Неполный номер",
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, true, "8999123");
    const phone = canvas.getByRole("textbox", { name: /Телефон/ });
    await expect(phone).toHaveValue("+7 (999) 123");
    await expect(phone).toHaveAccessibleDescription("Введите номер полностью");
    await expect(phone).toHaveFocus();
  },
};

export const Submitting: StoryObj<typeof CTAForm> = {
  args: { submitLead: () => new Promise<Response>(() => {}) },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, true);
    await expect(canvas.getByRole("button", { name: "Отправляем..." })).toBeDisabled();
  },
};

export const Cooldown: StoryObj<typeof CTAForm> = {
  name: "Пауза между заявками",
  args: {
    submitLead: async () => new Response(null, { status: 429, headers: { "Retry-After": "245" } }),
  },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, true);
    await expect(await canvas.findByRole("timer")).toHaveTextContent(/^4:0/);
    await expect(canvas.getByRole("button", { name: "Оставить заявку" })).toBeDisabled();
  },
};
