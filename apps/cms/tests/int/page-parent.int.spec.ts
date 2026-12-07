import type { ListViewServerProps, PayloadRequest } from "payload";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Pages } from "../../src/collections/Pages";
import { PageTree } from "../../src/components/PageTree";
import { PrefillPageParent } from "../../src/components/PrefillPageParent";

const form = vi.hoisted(() => ({
  useDocumentInfo: vi.fn(),
  useField: vi.fn(),
  useSearchParams: vi.fn(),
}));

vi.mock("@payloadcms/ui", () => ({
  useDocumentInfo: form.useDocumentInfo,
  useField: form.useField,
}));

vi.mock("next/navigation", () => ({ useSearchParams: form.useSearchParams }));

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
    expect(parent?.querySelector('ul a[href="/admin/collections/pages/2"]')?.textContent)
      .toBe("Звук на свадьбу");
    expect(parent?.querySelector('a[href="/admin/collections/pages/create?parent=1"]'))
      .not.toBeNull();
    expect(html.querySelector('a[href="/admin/collections/pages/create"]')).not.toBeNull();
  });
});

describe("Child creation form", () => {
  const formElement = createElement(PrefillPageParent, { path: "parent" });

  beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("uses the parent from the creation link", () => {
    const setValue = vi.fn();
    form.useDocumentInfo.mockReturnValue({});
    form.useField.mockReturnValue({ value: null, setValue });
    form.useSearchParams.mockReturnValue(new URLSearchParams("parent=2"));

    const root = createRoot(document.createElement("div"));
    act(() => root.render(formElement));
    expect(setValue).toHaveBeenCalledExactlyOnceWith(2);
    act(() => root.unmount());
  });

  it("preserves the parent when editing an existing page", () => {
    const setValue = vi.fn();
    form.useDocumentInfo.mockReturnValue({ id: 1 });
    form.useField.mockReturnValue({ value: null, setValue });
    form.useSearchParams.mockReturnValue(new URLSearchParams("parent=2"));

    const root = createRoot(document.createElement("div"));
    act(() => root.render(formElement));
    expect(setValue).not.toHaveBeenCalled();
    act(() => root.unmount());
  });
});
