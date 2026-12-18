import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import CTAForm from "@4stage/widgets/CTAForm";

import { pageStoryLinks, rejectDemoLead, submitDemoLead } from "./fixtures";
import { fillAndSubmit, showRequiredErrors } from "./lead-interactions";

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
    await expect(await canvas.findByRole("alert"))
      .toHaveTextContent(/^Сервис временно недоступен\. Повторите отправку\.$/);
  },
};

export const ValidationError: StoryObj<typeof CTAForm> = {
  name: "Ошибки обязательных полей",
  async play({ canvasElement }) {
    await showRequiredErrors(canvasElement, false);
  },
};

export const IncompletePhone: StoryObj<typeof CTAForm> = {
  name: "Неполный номер",
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false, "8999123");
    const phone = canvas.getByRole("textbox", { name: /Телефон/ });
    await expect(phone).toHaveValue("+7 (999) 123");
    await expect(phone).toHaveAccessibleDescription("Введите номер полностью");
    await expect(phone).toHaveFocus();
  },
};

export const PhoneEditing: StoryObj<typeof CTAForm> = {
  name: "Вставка и правка телефона",
  async play({ canvasElement }) {
    const phone = within(canvasElement).getByRole<HTMLInputElement>("textbox", { name: /Телефон/ });

    await userEvent.click(phone);
    await userEvent.paste("8 (999) 123-45-67");
    await expect(phone).toHaveValue("+7 (999) 123-45-67");

    phone.setSelectionRange(10, 11);
    await userEvent.keyboard("{Backspace}");
    await expect(phone).toHaveValue("+7 (999) 134-56-7");
    await userEvent.keyboard("8");
    await expect(phone).toHaveValue("+7 (999) 183-45-67");
  },
};

export const Submitting: StoryObj<typeof CTAForm> = {
  args: { submitLead: () => new Promise<Response>(() => {}) },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false);
    await expect(canvas.getByRole("button", { name: "Отправляем..." })).toBeDisabled();
  },
};

export const Cooldown: StoryObj<typeof CTAForm> = {
  name: "Пауза между заявками",
  args: {
    submitLead: async () => new Response(null, { status: 429, headers: { "Retry-After": "245" } }),
  },
  async play({ canvasElement }) {
    const canvas = await fillAndSubmit(canvasElement, false);
    await expect(await canvas.findByRole("timer")).toHaveTextContent(/^4:0/);
    await expect(canvas.getByRole("button", { name: "Оставить заявку" })).toBeDisabled();
  },
};
