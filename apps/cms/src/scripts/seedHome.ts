import { getPayload } from "payload";

import config from "../payload.config";

if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
  throw new Error("Укажите DATABASE_URL и PAYLOAD_SECRET для целевой CMS.");
}

try {
  const payload = await getPayload({ config });
  const { docs: [existing] } = await payload.find({
    collection: "pages",
    depth: 0,
    draft: false,
    limit: 1,
    where: { siteRoot: { equals: "home" } },
  });
  const home = existing ?? await payload.create({
    collection: "pages",
    context: { seedHome: true },
    data: {
      title: "Главная",
      slug: "home",
      _status: "published",
      layout: [{ blockType: "hero", title: "4stage" }],
    },
  });
  payload.logger.info(`Главная страница: /admin/collections/pages/${home.id}`);
  await payload.destroy();
  // Payload's Postgres adapter keeps a checked-out client after destroy.
  process.exit(0);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`, () => process.exit(1));
}
