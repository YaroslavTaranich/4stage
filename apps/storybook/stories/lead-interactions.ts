import { userEvent, within } from "storybook/test";

export async function fillAndSubmit(canvasElement: HTMLElement, expanded: boolean, phone = "+70000000000") {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByRole("textbox", { name: /Имя/ }), "Тест");
  await userEvent.type(canvas.getByRole("textbox", { name: /Телефон/ }), phone);
  if (expanded) await userEvent.type(canvas.getByRole("textbox", { name: /Описание мероприятия/ }), "Демо-заявка");
  await userEvent.click(canvas.getByRole("checkbox"));
  await userEvent.click(canvas.getByRole("button", { name: "Оставить заявку" }));
  return canvas;
}
