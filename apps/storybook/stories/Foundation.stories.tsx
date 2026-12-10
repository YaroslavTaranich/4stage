import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import tokenSource from "../../../packages/ui/tokens.css?raw";

import styles from "./Foundation.module.css";

const groups = {
  foundation: "Фоны, текст и границы",
  interaction: "Акценты, кнопки и состояния",
  media: "Галерея и медиа",
};

const coreColors = new Set(["--bg", "--surface", "--surface-soft", "--line", "--text", "--text-muted", "--accent", "--accent-strong"]);

const colors = Array.from(tokenSource.matchAll(/^(?:[ \t]+)(--[\w-]+): ([^;]+);/gm), ([, name, value]) => ({
  name,
  value,
})).filter(({ name }) => coreColors.has(name) || name.startsWith("--color-"));

function colorGroup(name: string): keyof typeof groups {
  if (/photo|gallery|media|overlay|dialog/.test(name)) return "media";
  if (/accent|button|focus|control|error|success|placeholder|link|hero|glow/.test(name)) return "interaction";
  return "foundation";
}

const swatchesCss = colors.map(({ name }) =>
  `.${styles.sample}[data-palette-token="${name}"] { background-color: var(${name}); }`
).join("\n");

const radii = [
  ["control", "Поля и кнопки"],
  ["card", "Карточки и фото"],
  ["section", "Секции и диалоги"],
  ["pill", "Круглые элементы и метки"],
];

const meta = { title: "UI-кит/Основы" } satisfies Meta;
export default meta;

export const Palette: StoryObj = {
  name: "Палитра",
  render: () => (
    <div className={styles.guide}>
      <style>{swatchesCss}</style>
      {Object.entries(groups).map(([group, label]) => (
        <section key={group}>
          <h2>{label}</h2>
          <ul className={styles.palette}>
            {colors.filter(({ name }) => colorGroup(name) === group).map(({ name, value }) => (
              <li key={name} className={styles.swatch}>
                <span className={styles.sample} data-palette-token={name} aria-hidden="true" />
                <code className={styles.tokenName}>{name}</code>
                <span className={styles.tokenValue}>{value}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ),
};

export const Radii: StoryObj = {
  name: "Скругления",
  render: () => (
    <ul className={styles.palette}>
      {radii.map(([name, label]) => (
        <li key={name} className={styles.swatch}>
          <span className={styles.radiusSample} data-radius={name} aria-hidden="true" />
          <code className={styles.tokenName}>--radius-{name}</code>
          <span className={styles.tokenValue}>{label}</span>
        </li>
      ))}
    </ul>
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
