import type { ListViewServerProps, PayloadRequest } from "payload";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { Pages } from "../../src/collections/Pages";
import { PageTree } from "../../src/components/PageTree";

function changeParent(parent: number | null, ancestors: Record<number, number | null>) {
  const findByID = vi.fn(async ({ id }: { id: number }) => (
    id in ancestors ? { id, parent: ancestors[id] } : null
  ),
  );
  const req = { payload: { findByID } } as unknown as PayloadRequest;
  const hook = Pages.hooks?.beforeChange?.[0];
  if (!hook) throw new Error("Missing page parent validation");
  return hook({
    collection: {} as Parameters<typeof hook>[0]["collection"],
    context: {},
    data: { parent },
    operation: "update",
    originalDoc: { id: 1 },
    req,
  });
}

describe("Page parent", () => {
  it("allows moving a page under another branch", async () => {
    await expect(changeParent(2, { 2: 3, 3: null })).resolves.toEqual({ parent: 2 });
  });

  it("allows moving a page to the root", async () => {
    await expect(changeParent(null, {})).resolves.toEqual({ parent: null });
  });

  it("prevents a page from becoming its own ancestor", async () => {
    await expect(changeParent(2, { 2: 3, 3: 1 })).rejects.toThrow("цикл");
  });

  it("rejects a parent that does not exist", async () => {
    await expect(changeParent(2, {})).rejects.toThrow("Родительская страница не найдена");
  });

  it("uses a separate slug key for each parent and the top level", async () => {
    const hook = Pages.hooks?.beforeChange?.[0];
    if (!hook) throw new Error("Missing page validation");
    const args: Parameters<typeof hook>[0] = {
      collection: {} as Parameters<typeof hook>[0]["collection"],
      context: {},
      data: { slug: "arenda" },
      operation: "update",
      originalDoc: { id: 1, parent: 8 },
      req: {} as PayloadRequest,
    };
    await expect(hook(args)).resolves.toMatchObject({ routeKey: "8:arenda" });
    await expect(hook({
      ...args, originalDoc: { id: 1, parent: 9 },
    })).resolves.toMatchObject({ routeKey: "9:arenda" });
    await expect(hook({
      ...args, originalDoc: { id: 1, parent: null },
    })).resolves.toMatchObject({ routeKey: "root:arenda" });
  });
});

describe("Home publication", () => {
  it.each([
    ["home", false, false],
    ["home", true, true],
    [null, false, true],
  ])("restricts unpublishing only for the home page (%s, draft save %s)", async (
    siteRoot, savingDraft, allowed,
  ) => {
    const hook = Pages.hooks?.beforeChange?.[0];
    if (!hook) throw new Error("Missing page validation");
    const context = { savingPageDraft: savingDraft };
    const result = hook({
      collection: {} as Parameters<typeof hook>[0]["collection"],
      context,
      data: { _status: "draft" },
      operation: "update",
      originalDoc: { id: 1, siteRoot, _status: "published" },
      req: { context } as unknown as PayloadRequest,
    });
    if (allowed) await expect(result).resolves.toMatchObject({ _status: "draft" });
    else await expect(result).rejects.toThrow("Главную страницу нельзя снять с публикации");
  });
});

describe("Page tree", () => {
  it("nests pages and links to the correct editor and child creation form", async () => {
    const find = vi.fn(async () => ({
      docs: [
        { id: 2, title: "Звук на свадьбу", slug: "sound-for-weddings", parent: 1, _status: "draft" },
        { id: 1, title: "Звук", slug: "sound", _status: "published" },
      ],
    }));
    const props = {
      payload: { find, config: { routes: { admin: "/admin" } } },
      hasCreatePermission: true,
      newDocumentURL: "/admin/collections/pages/create",
    } as unknown as ListViewServerProps;
    const html = document.createElement("div");
    html.innerHTML = renderToStaticMarkup(await PageTree(props));

    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: "pages",
      draft: true,
      overrideAccess: false,
      pagination: false,
    }));
    const parent = html.querySelector('a[href="/admin/collections/pages/1"]')?.closest("li");
    expect(parent?.querySelector('ul a[href="/admin/collections/pages/2"] span')?.textContent)
      .toBe("Звук на свадьбу");
    expect(parent?.querySelector('a[href="/admin/collections/pages/create?parent=1"]')
      ?.getAttribute("aria-label")).toBe("Добавить страницу в раздел «Звук»");
    expect(parent?.querySelector('[role="img"][aria-label="Опубликовано"]')).not.toBeNull();
    expect(parent?.querySelector('ul [role="img"][aria-label="Черновик"]')).not.toBeNull();
    expect(html.querySelector('a[href="/admin/collections/pages/create"]')).not.toBeNull();
  });
});

describe("Child creation form", () => {
  function defaultParent(pathname: string, parent?: string) {
    const field = Pages.fields.find((item) => "name" in item && item.name === "parent");
    const defaultValue = field && "defaultValue" in field && field.defaultValue;
    if (typeof defaultValue !== "function") throw new Error("Missing parent field default");
    const req = {
      pathname,
      query: parent ? { parent } : {},
      payload: { config: { routes: { admin: "/admin" } } },
    } as unknown as PayloadRequest;
    return defaultValue({ req, user: null });
  }

  it("uses the parent from the creation link", () => {
    expect(defaultParent("/admin/collections/pages/create", "2")).toBe(2);
  });

  it("ignores the query outside the create view", () => {
    expect(defaultParent("/admin/collections/pages/1", "2")).toBeNull();
    expect(defaultParent("/api/pages", "2")).toBeNull();
  });

  it("allows top-level creation and ignores invalid IDs", () => {
    expect(defaultParent("/admin/collections/pages/create")).toBeNull();
    expect(defaultParent("/admin/collections/pages/create", "bad")).toBeNull();
  });
});
