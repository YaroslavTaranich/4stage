import { createHash } from "node:crypto";

import type { Page, Proposal } from "../payload-types";

type LegacyFields = Pick<Page, "layout" | "bottomCta" | "faq" | "relatedPages">;
type Block = NonNullable<Page["layout"]>[number];
export type PublishedProposals = ReadonlyMap<number, Pick<Proposal, "title" | "slug">>;

function isFilled(value: string | null | undefined) {
  return Boolean(value?.trim());
}

export function moveLegacyPageFields(
  page: LegacyFields,
  pageID: number | string,
  proposals: PublishedProposals = new Map(),
) {
  const { bottomCta, faq, relatedPages } = page;
  let convertedProposals = false;
  const layout = (page.layout ?? []).map((block): Block => {
    if (block.blockType !== "proposals" || !block.proposals?.length) return block;

    const links = block.proposals.flatMap((reference) => {
      const proposal = proposals.get(typeof reference === "number" ? reference : reference.id);
      if (!proposal?.title?.trim() || !proposal.slug?.trim()) return [];
      const label = proposal.title.trim().replace(/\s+/g, " ")
        .replace(/[\\[\]*_`!<>&~]/g, "\\$&");
      return [`- [${label}](/proposals/${encodeURIComponent(proposal.slug)})`];
    });
    if (links.length !== block.proposals.length) return block;

    convertedProposals = true;
    return {
      blockType: "section",
      id: block.id,
      blockName: block.blockName,
      h2: block.title?.trim() || "Похожие страницы",
      markdown: links.join("\n"),
    };
  });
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
  return convertedProposals || layout.length > (page.layout?.length ?? 0) ? changes : null;
}
