import {
  APIError, type CollectionConfig, type PayloadRequest, type RelationshipField,
} from "payload";

import { bundleCataloguePanel, pageLayout, validatePageLayout } from "../blocks/pageBlocks";
import {
  bundleCatalogueEndpoint, configuredPageBundles, validatePageBundles,
} from "../blocks/makeSmetaBundles";
import { publishProposalBlocks } from "../blocks/proposalBlock";

import { getPublicPageIndex, getPublicPages, isPageSegment } from "./publicPages";

const seoFields: CollectionConfig["fields"] = [
  { name: "metaTitle", label: "Заголовок для поиска", type: "text" },
  { name: "metaDescription", label: "Описание для поиска", type: "textarea" },
];

export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: "Страница", plural: "Страницы" },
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
    handler: async (req) => Response.json(await getPublicPageIndex(req), {
      headers: { "Cache-Control": "no-store" },
    }),
  }, bundleCatalogueEndpoint],
  hooks: {
    afterError: [({ result }) => {
      if (!result?.errors.some(({ data }) => (
        Array.isArray(data?.errors) && data.errors.some((error) => error?.path === "routeKey")
      ))) return undefined;
      const message = "Этот адрес уже занят в выбранном разделе.";
      return {
        response: { errors: [{ message, data: { errors: [{ path: "slug", message }] } }] },
      };
    }],
    beforeOperation: [({ args, context, operation }) => {
      if (operation === "update" || operation === "updateByID" || operation === "restoreVersion") {
        context.savingPageDraft = args.draft === true;
        context.unpublishingPage = "unpublishAllLocales" in args
          && String(args.unpublishAllLocales) === "true";
      }
    }],
    beforeChange: [async ({ context, data, operation, originalDoc, req }) => {
      const slug = data.slug ?? originalDoc?.slug;
      const parentValue = data.parent === undefined ? originalDoc?.parent : data.parent;
      const isHome = originalDoc?.siteRoot === "home" || (operation === "create" && context.seedHome);
      if (isHome && (context.unpublishingPage || (
        data._status === "draft" && !context.savingPageDraft
      ))) {
        throw new APIError("Главную страницу нельзя снять с публикации.", 400);
      }
      if (isHome && parentValue != null) {
        throw new APIError("У главной страницы не может быть родителя.", 400);
      }
      if (isHome) data.siteRoot = "home";
      else delete data.siteRoot;
      if (slug && !isPageSegment(slug, parentValue == null)) {
        throw new APIError("Адрес должен быть одним сегментом и не совпадать с системным адресом.", 400);
      }
      if (data._status === "published" || (
        data._status === undefined && originalDoc?._status === "published" && data.layout !== undefined
      )) {
        const layout = data.layout === undefined ? originalDoc?.layout : data.layout;
        validatePageLayout(layout);
        if (data.layout !== undefined) publishProposalBlocks(data.layout);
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
          await validatePageBundles(layout, previous?._status === "published" ? previous.layout : null);
        }
      }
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

      const effectiveParent = data.parent === undefined ? parentValue : data.parent;
      const parentID = typeof effectiveParent === "object" ? effectiveParent?.id : effectiveParent;
      if (isHome) data.routeKey = "/";
      else if (slug) data.routeKey = `${parentID ?? "root"}:${slug}`;
      else delete data.routeKey;
      return data;
    }],
  },
  fields: [
    { name: "title", label: "Название", type: "text", required: true },
    {
      name: "routeKey",
      type: "text",
      unique: true,
      admin: { hidden: true },
      access: { read: () => false },
    },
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
      label: "Сегмент адреса",
      type: "text",
      required: true,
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
      label: "SEO",
      type: "group",
      fields: seoFields,
    },
    bundleCataloguePanel,
    pageLayout,
  ],
};
