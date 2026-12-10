import { expect, userEvent, within } from "storybook/test";

export async function showRequiredErrors(canvasElement: HTMLElement, expanded: boolean) {
  const canvas = within(canvasElement);
  const name = canvas.getByRole("textbox", { name: /Имя/ });
  const phone = canvas.getByRole("textbox", { name: /Телефон/ });

  await userEvent.click(canvas.getByRole("button", { name: "Оставить заявку" }));
  await expect(name).toHaveAccessibleDescription("Введите имя");
  await expect(name).toHaveFocus();
  await expect(phone).toHaveAccessibleDescription("Введите телефон");
  await expect(canvas.getByRole("checkbox")).toHaveAccessibleDescription(
    "Необходимо дать согласие на обработку персональных данных"
  );
  if (expanded) {
    await expect(canvas.getByRole("textbox", { name: /Описание мероприятия/ }))
      .toHaveAccessibleDescription("Опишите мероприятие");
  }
}

export async function fillAndSubmit(canvasElement: HTMLElement, expanded: boolean, phone = "+79991234567") {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByRole("textbox", { name: /Имя/ }), "Тест");
  await userEvent.type(canvas.getByRole("textbox", { name: /Телефон/ }), phone);
  if (expanded) await userEvent.type(canvas.getByRole("textbox", { name: /Описание мероприятия/ }), "Демо-заявка");
  await userEvent.click(canvas.getByRole("checkbox"));
  await userEvent.click(canvas.getByRole("button", { name: "Оставить заявку" }));
  return canvas;
}
