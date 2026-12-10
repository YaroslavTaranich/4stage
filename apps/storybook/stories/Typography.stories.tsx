import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { ReactNode } from "react";

import Button from "@4stage/ui/Button";
import Field from "@4stage/ui/Field";
import Input from "@4stage/ui/Input";
import blockStyles from "@4stage/widgets/Blocks.module.css";

import styles from "./Typography.module.css";

export default { title: "UI-кит/Типографика" } satisfies Meta;

function Caption({ role, tokens, children }: { role: string; tokens: string; children: ReactNode }) {
  return (
    <div className={styles.caption}>
      <strong>{role}</strong>
      <p>{children}</p>
      <code>{tokens}</code>
    </div>
  );
}

export const Examples: StoryObj = {
  name: "Заголовки и структура страницы",
  render: () => (
    <main className={styles.catalog}>
      <header className={styles.sample}>
        <Caption role="H1 · Заголовок страницы" tokens="--heading-page / 700 (браузер) / --leading-heading">
          На каждой странице используйте один видимый H1 с её основной темой.
        </Caption>
        <h1>Аренда звукового оборудования для мероприятий</h1>
      </header>

      <section className={styles.sample} aria-labelledby="equipment-title">
        <Caption role="H2 · Заголовок секции" tokens="--section-title / 700 (браузер) / --leading-heading">
          Используйте для самостоятельного раздела страницы.
        </Caption>
        <h2 id="equipment-title">Состав комплекта</h2>
        <section className={styles.sample} aria-labelledby="outdoor-title">
          <Caption role="H3 · Заголовок подраздела" tokens="--text-19 / 700 (браузер) / --leading-heading">
            Используйте для подраздела или карточки внутри секции с H2.
          </Caption>
          <h3 id="outdoor-title">Акустика для открытой площадки</h3>
          <p>Поставим активные колонки и стойки, настроим микшерный пульт и проверим покрытие звуком до прихода гостей.</p>
        </section>
      </section>

      <section className={styles.sample} aria-labelledby="delivery-title">
        <Caption role="H2 · Следующая секция" tokens="--section-title / 700 (браузер) / --leading-heading">
          После подраздела можно вернуться к H2, чтобы начать новую секцию.
        </Caption>
        <h2 id="delivery-title">Доставка и монтаж</h2>
        <p>Подберём время доставки с учётом правил площадки и оставим запас на настройку и саундчек.</p>
      </section>

      <aside className={styles.sample} aria-label="Правила разметки заголовков">
        <p>Уровень заголовка задаёт его место в структуре, размер задаёт CSS. При углублении переходите на один уровень за раз. H4–H6 используйте только для более глубоких подразделов.</p>
        <p>В CMS первый экран задаёт H1 страницы. В блоке «Текст» заполните заголовок блока для H2, а его подразделы в Markdown начинайте с <code>###</code>.</p>
      </aside>
    </main>
  ),
};

export const TextStyles: StoryObj = {
  name: "Текст, ссылки и подписи",
  render: () => (
    <main className={styles.catalog}>
      <h1>Текст, ссылки и подписи</h1>
      <ul className={styles.specimens}>
        <li className={styles.sample}>
          <Caption role="Надзаголовок · span" tokens="--text-12 / --weight-700 / --leading-body">
            Короткая рубрика над H1 первого экрана.
          </Caption>
          <div><span className={blockStyles.eyebrow}>Технический продакшн</span></div>
        </li>
        <li className={styles.sample}>
          <Caption role="Вводный текст · p" tokens="--text-18 (на узком экране --text-16) / --weight-regular / --leading-body">
            Краткое описание услуги сразу под заголовком первого экрана.
          </Caption>
          <p className={blockStyles.subtitle}>Подберём звуковое и световое оборудование с учётом площадки, программы мероприятия и количества гостей.</p>
        </li>
        <li className={styles.sample}>
          <Caption role="Основной текст · p" tokens="--text-16 / --weight-regular / --leading-body">
            Абзацы в описаниях услуг и информационных блоках.
          </Caption>
          <p>Доставим комплект, смонтируем оборудование и настроим его до начала мероприятия. При необходимости техник останется на площадке до окончания программы.</p>
        </li>
        <li className={styles.sample}>
          <Caption role="Вспомогательный текст · p" tokens="--text-14 / --weight-regular / --leading-body">
            Короткое пояснение к показателю в блоке «Цифры».
          </Caption>
          <p className={blockStyles.statText}>мероприятий с техническим сопровождением за сезон</p>
        </li>
        <li className={styles.sample}>
          <Caption role="Подпись поля · label" tokens="--text-14 / --weight-regular / --leading-body">
            Название поля, которое остаётся видно при вводе.
          </Caption>
          <Field label="Название площадки"><Input placeholder="Например, концертный зал «Мир»" /></Field>
        </li>
        <li className={styles.sample}>
          <Caption role="Текстовая ссылка · a" tokens="Наследует размер, вес и интервал текста / --link-underline-thickness">
            Переход к связанному разделу или подробностям из текста.
          </Caption>
          <p>Посмотрите <a href="#delivery-example">условия доставки и монтажа оборудования</a> перед оформлением заявки.</p>
        </li>
        <li className={styles.sample}>
          <Caption role="Текст кнопки · button" tokens="--button-text-size или --button-text-size-compact / --button-weight / --leading-heading">
            Короткая подпись, которая говорит, что произойдёт при нажатии.
          </Caption>
          <div className={styles.buttons}>
            <Button>Оставить заявку</Button>
            <Button size="compact" variant="secondary">Закрыть</Button>
          </div>
        </li>
      </ul>
      <section className={styles.sample} id="delivery-example">
        <h2>Условия доставки</h2>
        <p>Время доставки и монтажа согласуем при подтверждении заявки.</p>
      </section>
    </main>
  ),
};
