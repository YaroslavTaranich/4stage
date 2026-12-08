import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { APIError, type CollectionBeforeChangeHook } from "payload";

import { changedPageAliases } from "./pageRedirects";
import { buildPublicPageIndex, isPageSegment, readPageRoutes } from "./publicPages";

export const rememberPagePaths: CollectionBeforeChangeHook = async ({
  context, data, operation, originalDoc, req,
}) => {
  if (operation !== "update" || (data.slug === undefined && data.parent === undefined)) return;
  if (context.savingPageDraft && data._status !== "published") return;

  const { payload } = req;
  const db = payload.db as Pick<PostgresAdapter, "sessions" | "execute">;
  const transactionID = await req.transactionID;
  const transaction = transactionID == null ? undefined : db.sessions[transactionID];
  if (!transaction) throw new APIError("Не удалось начать транзакцию изменения адреса.", 500);

  // Serialize URL edits so consecutive moves record the intermediate path of each child.
  await db.execute({ db: transaction.db, raw: "SELECT pg_advisory_xact_lock(48304, 1)" });
  const routes = await readPageRoutes(req);
  const current = routes.find(({ id }) => id === originalDoc.id);
  if (!current) return;

  const slug = data.slug ?? current.slug;
  const parent = data.parent === undefined ? current.parent : data.parent;
  const parentID = typeof parent === "object" ? parent?.id : parent;
  const currentParent = typeof current.parent === "object" ? current.parent?.id : current.parent;
  if (slug === current.slug && (parentID ?? null) === (currentParent ?? null)) return;

  const { pages: before } = buildPublicPageIndex(routes);
  const { pages: after } = buildPublicPageIndex(routes.map((page) => (
    page.id === current.id ? { ...page, slug, parent } : page
  )));
  const aliases = changedPageAliases(before, after)
    .filter(({ from }) => from.indexOf("/", 1) !== -1 || isPageSegment(from.slice(1), true));
  if (!aliases.length) return;

  const canonicalPaths = new Set(before.map(({ path }) => path));
  const { docs } = await payload.find({
    collection: "page-redirects",
    depth: 0,
    pagination: false,
    req,
    where: { from: { in: aliases.map(({ from }) => from) } },
  });
  const existing = new Map(docs.map((entry) => [entry.from, entry]));

  for (const { from, page } of aliases) {
    const alias = existing.get(from);
    if (!alias) {
      // eslint-disable-next-line no-await-in-loop
      await payload.create({ collection: "page-redirects", data: { from, page }, req });
    } else if (alias.page !== page && canonicalPaths.has(from)) {
      // A formerly active address belongs to the page that most recently used it directly.
      // eslint-disable-next-line no-await-in-loop
      await payload.update({ collection: "page-redirects", id: alias.id, data: { page }, req });
    }
  }
};
