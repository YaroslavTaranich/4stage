import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Field from "@4stage/ui/Field";
import Input from "@4stage/ui/Input";
import Textarea from "@4stage/ui/Textarea";
import ConsentCheckbox from "@4stage/ui/ConsentCheckbox";

import { pageStoryLinks } from "./fixtures";

export default { title: "UI-кит/Поля формы" } satisfies Meta;

export const Examples: StoryObj = {
  name: "Примеры полей",
  render: () => (
    <form className="siteProse">
      <Field label="Имя" required><Input placeholder="Иван" required /></Field>
      <Field label="Телефон" error="Введите телефон"><Input type="tel" aria-invalid /></Field>
      <Field label="Описание"><Textarea placeholder="Опишите мероприятие" /></Field>
      <ConsentCheckbox checked onChange={() => {}} privacyPolicyHref={pageStoryLinks.policy} />
    </form>
  ),
};
