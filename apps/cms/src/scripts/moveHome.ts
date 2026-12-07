import { randomUUID } from "node:crypto";

import { getPayload, type Payload } from "payload";

import { validatePageLayout } from "../blocks/pageBlocks";
import config from "../payload.config";

async function moveHome(payload: Payload, apply: boolean) {
  const { docs: [existing] } = await payload.find({
    collection: "pages",
    where: { siteRoot: { equals: "home" } },
    depth: 0,
    draft: false,
    limit: 1,
  });
  if (existing) {
    payload.logger.info(`Главная уже перенесена. ID страницы: ${existing.id}.`);
    return;
  }

  const { layout } = await payload.findGlobal({ slug: "home-page", depth: 0 });
  validatePageLayout(layout);
  payload.logger.info(`Главная: ${layout.length} блоков для переноса.`);
  if (!apply) return;

  const { totalDocs } = await payload.count({
    collection: "pages",
    where: { slug: { equals: "home-page" } },
  });
  const slug = totalDocs ? `home-page-${randomUUID()}` : "home-page";
  const page = await payload.create({
    collection: "pages",
    draft: false,
    data: { title: "Главная", slug, siteRoot: "home", layout, _status: "published" },
  });
  payload.logger.info(`Главная перенесена. ID страницы: ${page.id}.`);
}

if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
  throw new Error("Укажите DATABASE_URL и PAYLOAD_SECRET для целевой CMS.");
}

try {
  const payload = await getPayload({ config });
  await moveHome(payload, process.argv.includes("--apply"));
  await payload.destroy();
  // Payload's Postgres adapter keeps a checked-out client after destroy.
  process.exit(0);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`, () => process.exit(1));
}
