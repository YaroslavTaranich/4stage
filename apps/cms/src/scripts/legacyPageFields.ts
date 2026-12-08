import { createHash } from "node:crypto";

import type { Page } from "../payload-types";

type LegacyFields = Pick<Page, "layout" | "bottomCta" | "faq" | "relatedPages">;
type Block = NonNullable<Page["layout"]>[number];

function isFilled(value: string | null | undefined) {
  return Boolean(value?.trim());
}

export function moveLegacyPageFields(page: LegacyFields, pageID: number | string) {
  const { bottomCta, faq, relatedPages } = page;
  const layout: Block[] = [...(page.layout ?? [])];
  const changes: LegacyFields = { layout };
  // Match block IDs across the current document and older versions.
  const blockID = (field: string) => createHash("sha256")
    .update(`pages:${pageID}:${field}`).digest("hex").slice(0, 24);

  if (bottomCta) {
    const {
      title, description, buttonLabel, intent, formVariant, variant,
    } = bottomCta;
    const expanded = formVariant === "extended"
      || (formVariant !== "short" && (variant === "extended" || variant === "expanded"));
    if (expanded || [title, description, buttonLabel, intent, variant].some(isFilled)) {
      const id = blockID("bottomCta");
      layout.push(isFilled(intent)
        ? { ...bottomCta, id, blockType: "cta" }
        : {
          id, blockType: expanded ? "leadForm" : "shortCta", title, description, buttonLabel,
        });
      changes.bottomCta = {
        title: null,
        description: null,
        buttonLabel: null,
        intent: null,
        variant: null,
        formVariant: "short",
      };
    }
  }
  if (faq?.length) {
    layout.push({ id: blockID("faq"), blockType: "faq", items: faq });
    changes.faq = [];
  }
  if (relatedPages?.length) {
    layout.push({ id: blockID("relatedPages"), blockType: "links", pages: relatedPages });
    changes.relatedPages = [];
  }
  return layout.length > (page.layout?.length ?? 0) ? changes : null;
}
