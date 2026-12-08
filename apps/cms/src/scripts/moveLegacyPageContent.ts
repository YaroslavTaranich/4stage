import {
  commitTransaction, createLocalReq, getPayload, initTransaction, killTransaction, type Payload,
} from "payload";

import type { Page, Proposal } from "../payload-types";
import config from "../payload.config";
import { moveLegacyPageFields, type PublishedProposals } from "./legacyPageFields";

async function movePage(
  payload: Payload, id: number, apply: boolean, proposals: PublishedProposals,
) {
  const { db } = payload;
  const req = await createLocalReq({}, payload);
  if (apply && !(await initTransaction(req))) {
    throw new Error("Не удалось открыть транзакцию переноса.");
  }

  try {
    // Work on stored documents and versions independently, without publishing an editor's draft.
    const page = await db.findOne<Page>({ collection: "pages", where: { id: { equals: id } }, req });
    const current = page && moveLegacyPageFields(page, id, proposals);
    const { docs } = await db.findVersions<Page>({
      collection: "pages", where: { parent: { equals: id } }, pagination: false, req,
    });
    const versions = docs.flatMap((entry) => {
      const version = moveLegacyPageFields(entry.version, id, proposals);
      return version ? [{
        id: entry.id,
        updatedAt: entry.updatedAt,
        version: { ...version, updatedAt: entry.version.updatedAt },
      }] : [];
    });
    if (apply) {
      if (page && current) {
        await db.updateOne({
          collection: "pages", id, data: { ...current, updatedAt: page.updatedAt }, req,
        });
      }
      for (const entry of versions) {
        // Keep writes sequential on the transaction connection.
        // eslint-disable-next-line no-await-in-loop
        await db.updateVersion({
          collection: "pages",
          id: entry.id,
          versionData: { version: entry.version, updatedAt: entry.updatedAt },
          req,
        });
      }
      await commitTransaction(req);
    }
    return { current: current ? 1 : 0, versions: versions.length };
  } catch (error) {
    if (apply) await killTransaction(req);
    throw error;
  }
}

async function moveLegacyPageContent(payload: Payload, apply: boolean) {
  const { docs: publishedProposals } = await payload.db.find<Pick<Proposal, "id" | "title" | "slug">>({
    collection: "proposals",
    where: { _status: { equals: "published" } },
    select: { id: true, title: true, slug: true },
    pagination: false,
  });
  const proposals = new Map(publishedProposals.map((proposal) => [proposal.id, proposal]));
  const { docs } = await payload.db.find<Pick<Page, "id">>({
    collection: "pages", select: { id: true }, pagination: false, sort: "id",
  });
  let pages = 0;
  let versions = 0;
  for (const { id } of docs) {
    // Keep each page and its versions in one transaction on a single connection.
    // eslint-disable-next-line no-await-in-loop
    const moved = await movePage(payload, id, apply, proposals);
    pages += moved.current;
    versions += moved.versions;
  }
  const action = apply ? "Перенесено" : "Подготовлено к переносу";
  payload.logger.info(`${action} страниц: ${pages}, версий: ${versions}.`);
}

if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
  throw new Error("Укажите DATABASE_URL и PAYLOAD_SECRET для целевой CMS.");
}

try {
  const payload = await getPayload({ config });
  await moveLegacyPageContent(payload, process.argv.includes("--apply"));
  await payload.destroy();
  // Payload's Postgres adapter keeps a checked-out client after destroy.
  process.exit(0);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`, () => process.exit(1));
}
