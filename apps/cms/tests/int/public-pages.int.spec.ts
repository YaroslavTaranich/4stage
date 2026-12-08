import type { PayloadRequest } from "payload";
import { describe, expect, it, vi } from "vitest";

import { Pages } from "../../src/collections/Pages";

const docs = [
  { id: 1, title: "Звук", slug: "zvuk", parent: null, _status: "draft" },
  { id: 2, title: "Свадьба", slug: "на-свадьбу", parent: 1, _status: "published" },
  { id: 3, title: "Нет родителя", slug: "hidden", parent: 99, _status: "published" },
  { id: 4, title: "Черновик", slug: "draft-child", parent: 2, _status: "draft" },
  { id: 5, title: "Цикл", slug: "cycle", parent: 6, _status: "published" },
  { id: 6, title: "Цикл", slug: "loop", parent: 5, _status: "published" },
];

function request(rows: Array<(typeof docs)[number] & {
  siteRoot?: string;
  showBreadcrumbs?: boolean;
}> = docs, aliases: { from: string; page: number }[] = []) {
  const find = vi.fn(async ({ collection }: { collection: string }) => ({
    docs: collection === "page-redirects" ? aliases : rows,
  }));
  return { payload: { find } } as unknown as PayloadRequest;
}

async function publicIndex(req = request()) {
  const endpoint = Pages.endpoints && Pages.endpoints.find(
    (item) => item.path === "/public-index",
  );
  if (!endpoint) throw new Error("Missing public page index");
  return (await endpoint.handler(req)).json();
}

describe("Published page hierarchy", () => {
  it("lets anonymous readers open a published child of an unpublished parent", async () => {
    const req = request();
    expect(await Pages.access?.read?.({ req })).toEqual({
      _status: { equals: "published" },
      id: { in: [2] },
    });
    expect(req.payload.find).toHaveBeenCalledWith(expect.objectContaining({
      draft: false,
      overrideAccess: true,
      pagination: false,
    }));
  });

  it("keeps the unpublished parent in the URL while hiding its document", async () => {
    expect(await publicIndex()).toEqual({
      pages: [
        { id: 2, slug: "на-свадьбу", title: "Свадьба", path: "/zvuk/%D0%BD%D0%B0-%D1%81%D0%B2%D0%B0%D0%B4%D1%8C%D0%B1%D1%83" },
      ],
    });
  });

  it("only exposes redirects whose target has a public address", async () => {
    const req = request(docs, [
      { from: "/old-wedding", page: 2 },
      { from: "/old-unpublished", page: 1 },
    ]);
    const { redirects, pages } = await publicIndex(req);
    expect(redirects).toEqual([{ from: "/old-wedding", to: pages[0].path }]);
  });

  it.each([
    ["draft", { title: "Звук" }],
    ["published", { title: "Звук", href: "/zvuk" }],
  ])("returns breadcrumb labels and links for a %s ancestor", async (status, crumb) => {
    const req = request(docs.map((page) => {
      if (page.id === 1) return { ...page, _status: status };
      return { ...page, showBreadcrumbs: page.id === 2 };
    }));
    const { pages } = await publicIndex(req);
    expect(pages.find((page: { id: number }) => page.id === 2)?.breadcrumbs).toEqual([crumb]);
  });

  it.each(["published", "draft"])("uses a %s home as the root of child paths", async (status) => {
    const root = { id: 7, slug: "home-page", title: "Главная", parent: null, siteRoot: "home" };
    const { pages, homeMigrated } = await publicIndex(request([
      { ...root, _status: status },
      { ...docs[1], parent: root.id, showBreadcrumbs: true },
    ]));
    expect(homeMigrated).toBe(true);
    expect(pages.find((page: { id: number }) => page.id === root.id)?.path)
      .toBe(status === "published" ? "/" : undefined);
    expect(pages.find((page: { id: number }) => page.id === 2)).toMatchObject({
      path: "/%D0%BD%D0%B0-%D1%81%D0%B2%D0%B0%D0%B4%D1%8C%D0%B1%D1%83",
      breadcrumbs: [],
    });
  });
});
