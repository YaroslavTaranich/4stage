import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Markdown from "@4stage/ui/Markdown";
import Field from "@4stage/ui/Field";
import Input from "@4stage/ui/Input";
import Textarea from "@4stage/ui/Textarea";
import ConsentCheckbox from "@4stage/ui/ConsentCheckbox";

import { composition, pageStoryLinks } from "./fixtures";
import styles from "./Foundation.module.css";

const colors = ["bg", "surface", "surface-soft", "line", "text", "text-muted", "accent", "accent-strong", "color-error", "color-success"];

const meta = { title: "UI-кит/Основы" } satisfies Meta;
export default meta;

export const Palette: StoryObj = {
  render: () => (
    <div className={styles.palette}>
      {colors.map((name) => (
        <span key={name} className={styles.swatch} data-tone={name}>
          <code>--{name}</code>
        </span>
      ))}
    </div>
  ),
};

export const Spacing: StoryObj = {
  render: () => (
    <div className="siteProse">
      {["4", "8", "12", "16", "20", "24", "32", "64"].map((size) => (
        <div key={size} className={styles.spacingRow}>
          <div className={styles.spacingBar} data-size={size} />
          <code>--space-{size}</code>
        </div>
      ))}
    </div>
  ),
};

export const Typography: StoryObj = {
  render: () => (
    <div className="siteProse">
      <h1>Звук и свет для мероприятий</h1>
      <h2>Состав комплекта</h2>
      <h3>Акустика для открытой площадки</h3>
      <p>Доставим оборудование, смонтируем и настроим его к началу мероприятия.</p>
      <a href="#more">Подробнее о комплекте</a>
    </div>
  ),
};

export const MarkdownContent: StoryObj = { render: () => <Markdown>{composition}</Markdown> };

export const FormControls: StoryObj = {
  render: () => (
    <form className="siteProse">
      <Field label="Имя" required><Input placeholder="Иван" required /></Field>
      <Field label="Телефон" error="Введите телефон"><Input type="tel" aria-invalid /></Field>
      <Field label="Описание"><Textarea placeholder="Опишите мероприятие" /></Field>
      <ConsentCheckbox checked onChange={() => {}} privacyPolicyHref={pageStoryLinks.policy} />
    </form>
  ),
};
