import { getPayload } from "payload";
import config from "../payload.config.ts";
import { migrations } from "../migrations/index.ts";

if (process.env.NODE_ENV !== "production" || !process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
  throw new Error("Production database and Payload secret required");
}
const payload = await getPayload({ config });
const client = await payload.db.pool.connect();
try {
  await client.query("SELECT pg_advisory_lock(408612)");
  const { rows: [schema] } = await client.query(
    "SELECT to_regclass('public.payload_migrations') AS history, to_regclass('public.pages') AS pages",
  );
  if (schema.pages && !schema.history) throw new Error("Unversioned schema. Import into a clean database.");
  if (schema.history) {
    const { rows } = await client.query("SELECT name, batch FROM payload_migrations");
    if (rows.some(row => row.batch < 0 || !migrations.some(m => m.name === row.name))) {
      throw new Error("Development or newer schema detected. Refusing automatic migration.");
    }
  }
  await payload.db.migrate({ migrations });
  if (!(await payload.count({ collection: "users" })).totalDocs) {
    const email = process.env.INITIAL_ADMIN_EMAIL;
    const password = process.env.INITIAL_ADMIN_PASSWORD;
    if (!email || !password || password.length < 16) {
      throw new Error("Run migrate once with INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (16+ characters).");
    }
    await payload.create({ collection: "users", data: { email, password } });
  }
  console.log("Payload migrations and administrator verified");
} finally {
  await client.query("SELECT pg_advisory_unlock(408612)");
  client.release();
  await payload.destroy();
}
process.exit(0);
