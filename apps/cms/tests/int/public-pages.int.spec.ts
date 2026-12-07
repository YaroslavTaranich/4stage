import type { PayloadRequest } from "payload";
import { describe, expect, it, vi } from "vitest";

import { Pages } from "../../src/collections/Pages";

const docs = [
  { id: 1, title: "Звук", slug: "zvuk", parent: null },
  { id: 2, title: "Свадьба", slug: "на-свадьбу", parent: 1 },
  { id: 3, title: "Скрытая ветка", slug: "hidden", parent: 99 },
  { id: 4, title: "Скрытый потомок", slug: "hidden-child", parent: 3 },
  { id: 5, title: "Цикл", slug: "cycle", parent: 6 },
  { id: 6, title: "Цикл", slug: "loop", parent: 5 },
];

function request() {
  const find = vi.fn(async () => ({ docs }));
  return { payload: { find } } as unknown as PayloadRequest;
}

describe("Published page hierarchy", () => {
  it("only exposes pages with a complete published ancestry to anonymous readers", async () => {
    const req = request();
    expect(await Pages.access?.read?.({ req })).toEqual({
      _status: { equals: "published" },
      id: { in: [1, 2] },
    });
    expect(req.payload.find).toHaveBeenCalledWith(expect.objectContaining({
      draft: false,
      overrideAccess: true,
      pagination: false,
      where: { _status: { equals: "published" } },
    }));
  });

  it("returns encoded nested paths without exposing incomplete branches", async () => {
    const endpoint = Pages.endpoints && Pages.endpoints.find(
      (item) => item.path === "/public-index",
    );
    if (!endpoint) throw new Error("Missing public page index");
    const result = await endpoint.handler(request());

    expect(await result.json()).toEqual({
      pages: [
        { id: 1, slug: "zvuk", title: "Звук", path: "/zvuk" },
        { id: 2, slug: "на-свадьбу", title: "Свадьба", path: "/zvuk/%D0%BD%D0%B0-%D1%81%D0%B2%D0%B0%D0%B4%D1%8C%D0%B1%D1%83" },
      ],
    });
  });
});
