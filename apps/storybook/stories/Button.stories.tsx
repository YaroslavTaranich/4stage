import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Button from "@4stage/ui/Button";

import styles from "./Foundation.module.css";

export default { title: "UI-кит/Кнопка", component: Button } satisfies Meta<typeof Button>;

export const Default: StoryObj<typeof Button> = { args: { children: "Оставить заявку" } };
export const Disabled: StoryObj<typeof Button> = { args: { children: "Отправляем…", disabled: true } };

export const Navigation: StoryObj<typeof Button> = {
  name: "Переход по ссылке",
  args: { children: "Узнать стоимость", href: "#request" },
  render: ({ children, variant, size, href }) => (
    <div className={styles.guide}>
      <div>
        <Button href={href ?? "#request"} variant={variant} size={size}>{children}</Button>
      </div>
      <section id="request">
        <h2>Оставить заявку</h2>
      </section>
    </div>
  ),
};

export const Variants: StoryObj<typeof Button> = {
  name: "Два вида и два размера",
  render: () => (
    <div className={styles.buttonExamples}>
      <section>
        <h2>Обычные</h2>
        <div className={styles.buttonRow}>
          <Button>Оставить заявку</Button>
          <Button variant="secondary">Закрыть</Button>
        </div>
      </section>
      <section>
        <h2>Компактные</h2>
        <div className={styles.buttonRow}>
          <Button size="compact">Оставить заявку</Button>
          <Button size="compact" variant="secondary">Закрыть</Button>
        </div>
      </section>
    </div>
  ),
};
