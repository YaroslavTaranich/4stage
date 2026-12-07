import { randomUUID } from "node:crypto";

import { APIError, type CollectionConfig } from "payload";

export const Proposals: CollectionConfig = {
  slug: "proposals",
  labels: { singular: "Предложение", plural: "Предложения" },
  admin: { useAsTitle: "title" },
  versions: { drafts: true },
  access: {
    read: ({ req }) => Boolean(req.user) || { _status: { equals: "published" } },
  },
  endpoints: [{
    path: "/make-smeta-bundles",
    method: "get",
    handler: async (req) => {
      if (!req.user) return new Response(null, { status: 401 });
      const params = new URL(req.url ?? "", "http://localhost").searchParams;
      const id = params.get("id");
      const page = params.get("page") ?? "1";
      if ((id && !/^[\da-f-]{36}$/i.test(id)) || !/^\d{1,6}$/.test(page)) {
        return new Response(null, { status: 400 });
      }

      try {
        const base = process.env.MAKE_SMETA_URL;
        const token = process.env.FOURSTAGE_INTEGRATION_TOKEN;
        if (!base || !token) throw new Error("Missing Make Smeta configuration");
        const path = id ? `/${id}` : `?page=${page}`;
        const upstream = await fetch(new URL(`/api/integration/bundles${path}`, base), {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(8000),
        });
        if (upstream.status === 404) return new Response(null, { status: 404 });
        if (!upstream.ok) throw new Error("Make Smeta request failed");
        return Response.json(await upstream.json(), { headers: { "Cache-Control": "no-store" } });
      } catch {
        return Response.json({ error: "Make Smeta недоступна" }, { status: 503 });
      }
    },
  }],
  hooks: {
    beforeChange: [({ data, originalDoc }) => {
      if ((data._status ?? originalDoc?._status) !== "published") return data;
      const bundle = data.bundle ?? originalDoc?.bundle;
      const items = bundle?.items;
      if (!bundle?.id || !Array.isArray(items) || !items.length || items.length > 200) {
        throw new APIError("Выберите комплект из Make Smeta с 1–200 позициями.", 400);
      }
      return { ...data, publishedVersion: randomUUID() };
    }],
  },
  fields: [
    { name: "title", label: "Название", type: "text", required: true, maxLength: 500 },
    {
      name: "slug",
      label: "Адрес",
      type: "text",
      required: true,
      unique: true,
      admin: { components: { afterInput: ["./components/PublishedPageLink#PublishedPageLink"] } },
      validate: (value: string | null | undefined) =>
        (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value ?? "") && (value?.length ?? 0) <= 120) ||
        "Используйте до 120 строчных латинских букв, цифр и дефисов.",
    },
    { name: "description", label: "Описание", type: "textarea", required: true },
    { name: "cover", label: "Обложка", type: "upload", relationTo: "media", required: true },
    { name: "photos", label: "Фотографии", type: "upload", relationTo: "media", hasMany: true },
    {
      name: "priceFromRub",
      label: "Цена от, ₽",
      type: "number",
      min: 0,
      max: 999999999,
      admin: { description: "Подставляется при импорте состава. Можно изменить вручную." },
      validate: (value: number | null | undefined) =>
        value == null || (Number.isInteger(value) && value >= 0 && value <= 999999999) ||
        "Укажите целую цену от 0 до 999 999 999 ₽.",
    },
    { name: "reviewRider", label: "Бэклайн с уточнением райдера", type: "checkbox" },
    {
      name: "bundle",
      label: "Комплект Make Smeta",
      type: "json",
      required: true,
      admin: { components: { Field: "./components/BundlePicker#BundlePicker" } },
    },
    {
      name: "publicComposition",
      label: "Текст состава на сайте",
      type: "textarea",
      maxLength: 10000,
      admin: {
        components: { Field: "./components/CompositionEditor#CompositionEditor" },
        description: "Маркированный список Markdown. Начинайте каждую позицию с «- ». Пустое поле показывает исходный состав.",
      },
    },
    { name: "publishedVersion", type: "text", admin: { hidden: true } },
  ],
};
