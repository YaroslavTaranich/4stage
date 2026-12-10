import { describe, expect, it } from "vitest";

import { Pages } from "../../src/collections/Pages";

function layout(config: Pick<typeof Pages, "fields">) {
  const field = config.fields.find((item) => item.type === "blocks" && item.name === "layout");
  if (field?.type !== "blocks") throw new Error("Missing page layout");
  return field;
}

describe("Page block catalogue", () => {
  it("offers the current blocks in the shared pages collection", () => {
    const slugs = (config: Pick<typeof Pages, "fields">) =>
      layout(config).blocks.map((block) => block.slug);

    expect(slugs(Pages)).toEqual([
      "hero", "section", "gallery", "services", "stats", "leadForm", "shortCta", "faq", "links",
      "proposalForm",
    ]);
  });

  it("requires a bundle and versions the snapshot when publishing a proposal page", async () => {
    const hook = Pages.hooks?.beforeChange?.[0];
    if (!hook) throw new Error("Missing publication validation");
    const block = { blockType: "proposalForm" };
    const args: Parameters<typeof hook>[0] = {
      collection: {} as Parameters<typeof hook>[0]["collection"],
      context: {},
      data: { _status: "published", layout: [block] },
      operation: "create",
      req: {} as Parameters<typeof hook>[0]["req"],
    };

    await expect(hook(args)).rejects.toMatchObject({
      data: { errors: [{ path: "layout.0.bundle" }] },
    });
    await expect(hook({ ...args, data: { ...args.data, _status: "draft" } })).resolves.toMatchObject({
      layout: [block],
    });

    const bundle = {
      id: "69d478c0-9577-44bc-8380-7786458537ae",
      items: [{ roleName: "Микрофон" }],
    };
    await expect(hook({
      ...args,
      data: { ...args.data, layout: [{ ...block, bundle, publishedVersion: "previous" }] },
    })).resolves.toMatchObject({
      layout: [{ bundle, publishedVersion: expect.stringMatching(/^[\da-f-]{36}$/i) }],
    });
  });

  it("rejects publishing a page without filled blocks", async () => {
    const hook = Pages.hooks?.beforeChange?.[0];
    if (!hook) throw new Error("Missing publication validation");
    const args: Parameters<typeof hook>[0] = {
      collection: {} as Parameters<typeof hook>[0]["collection"],
      context: {},
      data: { _status: "published", layout: [] },
      operation: "create",
      req: {} as Parameters<typeof hook>[0]["req"],
    };

    await expect(hook(args)).rejects.toThrow();
    await expect(hook({ ...args, data: { _status: "draft", layout: [] } })).resolves.toEqual({
      _status: "draft", layout: [],
    });
  });

  it("requires a photo in each added gallery only when publishing", async () => {
    const hook = Pages.hooks?.beforeChange?.[0];
    if (!hook) throw new Error("Missing publication validation");
    const text = { blockType: "section", markdown: "Описание" };
    const gallery = { blockType: "gallery", category: "zvuk", images: [] };
    const args: Parameters<typeof hook>[0] = {
      collection: {} as Parameters<typeof hook>[0]["collection"],
      context: {},
      data: { _status: "published", layout: [text, gallery] },
      operation: "create",
      req: {} as Parameters<typeof hook>[0]["req"],
    };

    await expect(hook(args)).rejects.toMatchObject({
      data: { errors: [{ path: "layout.1.images", message: "Добавьте хотя бы одну фотографию." }] },
    });
    await expect(hook({ ...args, data: { ...args.data, _status: "draft" } })).resolves.toMatchObject({
      layout: [text, gallery],
    });
    await expect(hook({
      ...args,
      data: { ...args.data, layout: [text, { ...gallery, images: [42] }] },
    })).resolves.toMatchObject({ _status: "published" });
    await expect(hook({
      ...args,
      data: { ...args.data, layout: [text] },
    })).resolves.toMatchObject({ _status: "published" });
  });
});
