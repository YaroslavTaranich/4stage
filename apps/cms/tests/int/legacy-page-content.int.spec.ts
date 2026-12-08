import { describe, expect, it } from "vitest";

import { moveLegacyPageFields } from "../../src/scripts/legacyPageFields";

describe("Legacy page fields", () => {
  it("appends the previous footer content after existing blocks in display order", () => {
    const hero = { blockType: "hero", title: "Звук", id: "original-hero" } as const;
    const faq = [{ question: "Когда?", answer: "В субботу", id: "faq-row" }];
    const moved = moveLegacyPageFields({
      layout: [hero],
      bottomCta: { formVariant: "extended", title: "Оставить заявку" },
      faq,
      relatedPages: [3, 5],
    }, 1);

    expect(moved?.layout).toMatchObject([
      hero,
      { blockType: "leadForm", title: "Оставить заявку" },
      { blockType: "faq", items: faq },
      { blockType: "links", pages: [3, 5] },
    ]);
    expect(moved).toMatchObject({ faq: [], relatedPages: [], bottomCta: { title: null } });
    if (!moved) throw new Error("Missing migrated data");
    expect(moveLegacyPageFields(moved, 1)).toBeNull();
  });

  it("ignores the default empty short form", () => {
    expect(moveLegacyPageFields({ bottomCta: { formVariant: "short", title: " " } }, 1)).toBeNull();
  });

  it("keeps the original form type and intent where required", () => {
    expect(moveLegacyPageFields({
      bottomCta: { title: "Позвоните", formVariant: "short", variant: "expanded" },
    }, 1)?.layout).toMatchObject([{ blockType: "shortCta", title: "Позвоните" }]);
    expect(moveLegacyPageFields({
      bottomCta: { title: "Смета", variant: "expanded", intent: "equipment" },
    }, 1)?.layout).toMatchObject([{ blockType: "cta", variant: "expanded", intent: "equipment" }]);
  });

  it("replaces a proposal block in place with editable Markdown", () => {
    const proposals = new Map([
      [3, { title: "Звук [PRO]", slug: "sound-pro" }],
      [5, { title: "Свет", slug: "light" }],
    ]);
    expect(moveLegacyPageFields({
      layout: [
        { blockType: "proposals", id: "original-block", title: "Комплекты", proposals: [5, 3] },
        { blockType: "section", markdown: "Другой текст" },
      ],
    }, 1, proposals)?.layout).toMatchObject([
      {
        blockType: "section",
        id: "original-block",
        h2: "Комплекты",
        markdown: "- [Свет](/proposals/light)\n- [Звук \\[PRO\\]](/proposals/sound-pro)",
      },
      { blockType: "section", markdown: "Другой текст" },
    ]);
  });

  it("preserves references to unavailable proposals in the original block", () => {
    const proposals = new Map([[3, { title: "Звук", slug: "sound" }]]);
    expect(moveLegacyPageFields({
      layout: [{ blockType: "proposals", proposals: [3, 5] }],
    }, 1, proposals)).toBeNull();
  });
});
