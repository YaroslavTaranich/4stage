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
});
