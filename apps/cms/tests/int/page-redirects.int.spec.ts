import { describe, expect, it } from "vitest";

import { changedPageAliases, visiblePageRedirects } from "../../src/collections/pageRedirects";

const parent = { id: 2, slug: "sound", title: "Звук", path: "/sound" };
const child = { id: 3, slug: "wedding", title: "Свадьба", path: "/sound/wedding" };

describe("Page redirects", () => {
  it("remembers a moved branch and the existing flat alias of its child", () => {
    expect(changedPageAliases(
      [parent, child],
      [
        { ...parent, slug: "audio", path: "/audio" },
        { ...child, path: "/audio/wedding" },
      ],
    )).toEqual([
      { from: "/sound", page: 2 },
      { from: "/sound/wedding", page: 3 },
      { from: "/wedding", page: 3 },
    ]);
  });

  it("preserves the prior flat address when a nested page is renamed", () => {
    expect(changedPageAliases(
      [parent, child],
      [parent, { ...child, slug: "events", path: "/sound/events" }],
    )).toEqual([
      { from: "/sound/wedding", page: 3 },
      { from: "/wedding", page: 3 },
    ]);
  });

  it("ignores unpublishing a parent if no public address changed", () => {
    expect(changedPageAliases([parent, child], [child])).toEqual([]);
  });

  it("resolves aliases directly to the latest published path and gives live paths priority", () => {
    expect(visiblePageRedirects(
      [parent, { ...child, path: "/audio/events" }],
      [
        { from: "/sound", page: 3 },
        { from: "/sound/wedding", page: 3 },
        { from: "/wedding", page: 3 },
        { from: "/private", page: 4 },
      ],
    )).toEqual([
      { from: "/sound/wedding", to: "/audio/events" },
      { from: "/wedding", to: "/audio/events" },
    ]);
  });
});
