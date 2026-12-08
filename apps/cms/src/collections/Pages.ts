import {
  APIError, type CollectionConfig, type PayloadRequest, type RelationshipField,
} from "payload";

import {
  bundleCataloguePanel, faqFields, legacyCTAFields, pageLayout, validatePageLayout,
} from "../blocks/pageBlocks";
import { configuredPageBundles, validatePageBundles } from "../blocks/makeSmetaBundles";

import { getPublicPageIndex, getPublicPages, isPageSegment } from "./publicPages";
import { visiblePageRedirects } from "./pageRedirects";
import { rememberPagePaths } from "./rememberPagePaths";

const seoFields: CollectionConfig["fields"] = [
  { name: "metaTitle", type: "text" },
  { name: "metaDescription", type: "textarea" },
  { name: "h1", type: "text", admin: { hidden: true } },
  { name: "ogTitle", type: "text", admin: { hidden: true } },
  { name: "ogDescription", type: "textarea", admin: { hidden: true } },
  { name: "canonicalUrl", type: "text", admin: { hidden: true } },
  { name: "robots", type: "text", admin: { hidden: true } },
  { name: "schema", type: "json", admin: { hidden: true } },
];

export const Pages: CollectionConfig = {
  slug: "pages",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "updatedAt"],
    components: {
      views: { list: { Component: "./components/PageTree#PageTree" } },
      edit: { UnpublishButton: "./components/PageUnpublishButton#PageUnpublishButton" },
    },
  },
  versions: {
    drafts: true,
  },
  access: {
    delete: ({ req }) => Boolean(req.user) && { siteRoot: { exists: false } },
    read: async ({ req }) => {
      if (req.user) return true;
      const pages = await getPublicPages(req);
      return {
        _status: { equals: "published" },
        id: { in: pages.map(({ id }) => id) },
      };
    },
  },
  endpoints: [{
    path: "/public-index",
    method: "get",
    handler: async (req) => {
      const index = await getPublicPageIndex(req);
      const { docs } = await req.payload.find({
        collection: "page-redirects", depth: 0, pagination: false, req, sort: "from",
      });
      const redirects = visiblePageRedirects(index.pages, docs);
      return Response.json(redirects.length ? { ...index, redirects } : index, {
        headers: { "Cache-Control": "no-store" },
      });
    },
  }],
  hooks: {
    beforeOperation: [({ args, context, operation }) => {
      if (operation === "update" || operation === "updateByID" || operation === "restoreVersion") {
        context.savingPageDraft = args.draft === true;
        context.unpublishingPage = "unpublishAllLocales" in args
          && String(args.unpublishAllLocales) === "true";
      }
    }],
    beforeChange: [async ({ context, data, originalDoc, req }) => {
      const slug = data.slug ?? originalDoc?.slug;
      const parentValue = data.parent === undefined ? originalDoc?.parent : data.parent;
      const isHome = (originalDoc?.siteRoot ?? data.siteRoot) === "home";
      if (isHome && (context.unpublishingPage || (
        data._status === "draft" && !context.savingPageDraft
      ))) {
        throw new APIError("Главную страницу нельзя снять с публикации.", 400);
      }
      if (isHome && parentValue != null) {
        throw new APIError("У главной страницы не может быть родителя.", 400);
      }
      if (isHome) data.siteRoot = "home";
      if (slug && !isPageSegment(slug, parentValue == null)) {
        throw new APIError("Адрес должен быть одним сегментом и не совпадать с системным адресом.", 400);
      }
      if (data._status === "published" || (
        data._status === undefined && originalDoc?._status === "published" && data.layout !== undefined
      )) {
        const layout = data.layout === undefined ? originalDoc?.layout : data.layout;
        validatePageLayout(layout);
        if (configuredPageBundles(layout).length > 0) {
          const previous = originalDoc?.id == null ? null : await req.payload.findByID({
            collection: "pages",
            id: originalDoc.id,
            depth: 0,
            draft: false,
            disableErrors: true,
            req,
            select: { layout: true, _status: true },
          });
          const previousLayout = previous?._status === "published" ? previous.layout : null;
          const legacy = isHome && !originalDoc
            ? await req.payload.findGlobal({ slug: "home-page", depth: 0, req })
            : null;
          await validatePageBundles(layout, legacy?.layout ?? previousLayout);
        }
      }
      if (data.parent === undefined) return data;

      const visited = new Set<number>(originalDoc ? [originalDoc.id] : []);
      let { parent } = data;
      while (parent != null) {
        const id: number = typeof parent === "object" ? parent.id : parent;
        if (visited.has(id)) {
          throw new APIError("Выбранная родительская страница образует цикл.", 400);
        }
        visited.add(id);

        // Each lookup provides the ID needed for the next ancestor.
        // eslint-disable-next-line no-await-in-loop
        const ancestor = await req.payload.findByID({
          collection: "pages",
          id,
          depth: 0,
          draft: true,
          disableErrors: true,
          overrideAccess: false,
          req,
          select: { parent: true, siteRoot: true },
        });
        if (!ancestor) {
          throw new APIError("Родительская страница не найдена.", 400);
        }
        if (ancestor.siteRoot === "home" && visited.size === (originalDoc ? 2 : 1)) {
          if (slug && !isPageSegment(slug, true)) {
            throw new APIError("Адрес совпадает с системным адресом.", 400);
          }
          data.parent = null;
        }
        parent = ancestor.parent;
      }

      return data;
    }, rememberPagePaths],
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "siteRoot",
      type: "select",
      options: ["home"],
      unique: true,
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { components: { afterInput: ["./components/PublishedPageLink#PublishedPageLink"] } },
    },
    {
      name: "parent",
      label: "Родительская страница",
      type: "relationship",
      relationTo: "pages",
      index: true,
      // Payload accepts null for an unset relationship but omits it from DefaultValue.
      defaultValue: (({ req }: { req: PayloadRequest }) => {
        const createPath = `${req.payload.config.routes.admin}/collections/pages/create`;
        const parent = req.query?.parent;
        if (req.pathname !== createPath || typeof parent !== "string" || !/^[1-9]\d*$/.test(parent)) {
          return null;
        }
        const id = Number(parent);
        return Number.isSafeInteger(id) ? id : null;
      }) as RelationshipField["defaultValue"],
      admin: {
        description: "Пустое поле размещает страницу под главной.",
      },
    },
    {
      name: "showBreadcrumbs",
      label: "Показывать хлебные крошки",
      type: "checkbox",
      defaultValue: false,
    },
    {
      name: "seo",
      type: "group",
      fields: seoFields,
    },
    bundleCataloguePanel,
    pageLayout,
    {
      name: "bottomCta",
      label: "Ранее сохранённая нижняя форма",
      type: "group",
      fields: legacyCTAFields,
      admin: {
        condition: (data) => {
          const form = data?.bottomCta;
          if (!form) return false;
          const { formVariant, title, intent, variant, description, buttonLabel } = form;
          return formVariant === "extended"
            || [title, intent, variant, description, buttonLabel].some(Boolean);
        },
      },
    },
    {
      name: "faq",
      label: "Ранее сохранённые вопросы и ответы",
      type: "array",
      fields: faqFields,
      admin: { condition: (data) => Boolean(data?.faq?.length) },
    },
    {
      name: "relatedPages",
      label: "Ранее сохранённые ссылки",
      type: "relationship",
      relationTo: "pages",
      hasMany: true,
      admin: { condition: (data) => Boolean(data?.relatedPages?.length) },
    },
  ],
};
