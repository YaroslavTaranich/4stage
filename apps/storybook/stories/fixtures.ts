import logo from "../../web/public/logo_new.png?url";

export const pageStoryLinks = {
  home: `./?path=/story/${encodeURIComponent("страницы-лейаут--home")}`,
  policy: `./?path=/story/${encodeURIComponent("страницы-лейаут--policy")}`,
};

const logoUrl = logo;
const firstImage = { url: logoUrl, alt: "Логотип 4stage", title: "Логотип 4stage" };

export const images = [
  {
    url: new URL("./assets/gallery/mixing-console.webp", import.meta.url).href,
    alt: "Цифровой микшерный пульт и кейсы с оборудованием перед сценой",
    title: "Звук · Пульт звукорежиссёра",
  },
  {
    url: new URL("./assets/gallery/stage-lighting.webp", import.meta.url).href,
    alt: "Янтарные и фиолетовые лучи прожекторов на алюминиевой ферме",
    title: "Свет · Сценические прожекторы",
  },
  {
    url: new URL("./assets/gallery/outdoor-stage.webp", import.meta.url).href,
    alt: "Уличная сцена с навесом, акустикой и барабанной установкой на закате",
    title: "Сцена · Площадка под открытым небом",
  },
];

export const hero = {
  eyebrow: "Технический продакшн",
  title: "Звук и свет для мероприятий",
  description: "Подберём оборудование под площадку и задачу.",
  actions: [
    { title: "Узнать стоимость", href: "#request", primary: true },
    { title: "Что входит в комплект", href: "#equipment", primary: false },
  ],
};

export const composition = `Комплект для выступления и фоновой музыки. Перед мероприятием мы смонтируем и настроим оборудование на площадке.

- Радиомикрофоны × 2
- Активные колонки × 2
- Микшерный пульт

[Перейти к форме заявки](#request)`;

export const services = {
  title: "Оборудование и услуги",
  description: "Монтаж и настройка на площадке.",
  items: [
    { title: "Звук", text: "Настроим **звук** под площадку.", image: firstImage, href: "#equipment" },
    { title: "Свет", text: "Подберём свет для сцены и зала." },
    { title: "Сцена", text: "Соберём сцену нужного размера." },
  ],
};

export const stats = {
  items: [
    { value: "12 лет", text: "Работаем на площадках" },
    { value: "150+", text: "Мероприятий за сезон" },
    { value: "24/7", text: "Поддержка в дни мероприятий" },
  ],
};

export const faq = [
  { question: "Что входит в стоимость?", answer: "В расчёте указываем оборудование, монтаж и доставку." },
  { question: "Можно ли изменить состав комплекта после заявки?", answer: "Да. Уточним площадку, время монтажа и требования к оборудованию.\n\n- Свяжемся по телефону.\n- Пришлём обновлённый расчёт." },
];

export const links = [
  { title: "Звук для свадьбы", href: "#equipment" },
  { title: "Аренда света и сценического оборудования для корпоративного мероприятия", href: "#services" },
];

export const header = {
  logoUrl,
  logoAlt: "4stage",
  logoWidth: 152,
  logoHeight: 38,
  menuItems: [{ label: "Главная", href: "/" }, { label: "Состав комплекта", href: "#equipment" }],
  phoneText: "+7 (000) 000-00-00",
  phoneHref: "tel:+70000000000",
};

export const submitDemoLead: typeof fetch = async () => new Response(null, { status: 204 });
export const rejectDemoLead: typeof fetch = async () =>
  Response.json({ ok: false, error: "Сервис временно недоступен. Повторите отправку." }, { status: 500 });
