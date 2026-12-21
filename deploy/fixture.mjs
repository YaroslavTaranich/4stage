// Disposable database only. Production migration and import are a separate step.
import { getPayload } from "payload";
import config from "./src/payload.config.ts";

if (process.env.SITE_URL !== "https://stage.localhost:38443" ||
    process.env.NODE_ENV !== "production" || !process.env.REHEARSAL_PASSWORD) {
  throw new Error("Expected a disposable loopback rehearsal");
}
const payload = await getPayload({ config });
if ((await payload.count({ collection: "pages" })).totalDocs) throw new Error("Expected no pages");
const headers = { Authorization: `Bearer ${process.env.FOURSTAGE_INTEGRATION_TOKEN}` };
const res = await fetch("http://smeta-manager:3000/api/integration/bundles", { headers });
if (!res.ok) throw new Error(`Integration returned ${res.status}`);
const { items } = await res.json();
const bundle = code => items.find(item => item.code === code).id;
await payload.create({
  collection: "pages",
  context: { seedHome: true },
  data: {
    title: "Локальная проверка",
    slug: "home",
    _status: "published",
    layout: [
      { blockType: "shortCta", bundleId: bundle("wedding_50_150_dj_basic") },
      { blockType: "leadForm", bundleId: bundle("backline_basic") },
    ],
  },
});
await payload.destroy();
process.exit(0);
