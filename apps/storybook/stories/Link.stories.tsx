import type { Meta, StoryObj } from "@storybook/nextjs-vite";

export default { title: "UI-кит/Ссылки" } satisfies Meta;

export const TextLink: StoryObj = {
  name: "Текстовая ссылка",
  render: () => (
    <div className="siteProse">
      <p>Подберём оборудование под формат мероприятия.</p>
      <a href="#details">Что входит в комплект</a>
      <section id="details">
        <h2>Состав комплекта</h2>
        <p>Колонки, радиомикрофоны и микшерный пульт.</p>
      </section>
    </div>
  ),
};
