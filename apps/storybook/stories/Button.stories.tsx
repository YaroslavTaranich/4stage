import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Button from "@4stage/ui/Button";

export default { title: "UI-кит/Кнопка", component: Button } satisfies Meta<typeof Button>;

export const Default: StoryObj<typeof Button> = { args: { children: "Оставить заявку" } };
export const Disabled: StoryObj<typeof Button> = { args: { children: "Отправляем…", disabled: true } };
