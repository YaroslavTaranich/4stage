import "server-only";

import { randomUUID } from "node:crypto";
import { Pool } from "pg";

let pool: Pool | undefined;
function storage() {
  if (!process.env.LEAD_DATABASE_URL) throw new Error("Missing lead storage");
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.LEAD_DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 2000,
      statement_timeout: 3000,
    });
    pool.on("error", () => process.emitWarning("Lead storage connection closed"));
  }
  return pool;
}

type Decision = "accepted" | "conflict" | { wait: number } | { owner: string };

export async function reserve(key: string, id: string, fingerprint: string): Promise<Decision> {
  const client = await storage().connect();
  try {
    await client.query("BEGIN");
    // Serialize only this browser. Never hold the lock while calling Make Smeta.
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [key]);
    await client.query(`DELETE FROM lead_guard.attempt WHERE ctid IN (
      SELECT ctid FROM lead_guard.attempt WHERE started_at < now() - interval '1 day'
      LIMIT 100 FOR UPDATE SKIP LOCKED)`);
    const { rows: [same] } = await client.query(`
      SELECT accepted, fingerprint, ceil(extract(epoch FROM retry_at - now()))::int AS wait
      FROM lead_guard.attempt WHERE session_key=$1 AND request_id=$2`, [key, id]);
    let result: Decision;
    if (same && same.fingerprint !== fingerprint) result = "conflict";
    else if (same?.accepted) result = "accepted";
    else if (same?.wait > 0) result = { wait: same.wait };
    else {
      const { rows: [recent] } = await client.query(`
        SELECT ceil(extract(epoch FROM started_at + interval '300 seconds' - now()))::int AS wait
        FROM lead_guard.attempt WHERE session_key=$1 AND request_id<>$2
        ORDER BY started_at DESC LIMIT 1`, [key, id]);
      if (recent?.wait > 0) result = { wait: recent.wait };
      else {
        const owner = randomUUID();
        await client.query(`
          INSERT INTO lead_guard.attempt(session_key, request_id, fingerprint, owner)
          VALUES ($1,$2,$3,$4)
          ON CONFLICT (session_key, request_id) DO UPDATE
          SET owner=$4, retry_at=now() + interval '25 seconds'`, [key, id, fingerprint, owner]);
        result = { owner };
      }
    }
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function finish(key: string, id: string, owner: string, status: number) {
  const sql = status === 400 || status === 409
    ? "DELETE FROM lead_guard.attempt"
    : `UPDATE lead_guard.attempt SET accepted=${status === 200 ? "true" : "false"},
       retry_at=now() + interval '3 seconds'`;
  await storage().query(`${sql} WHERE session_key=$1 AND request_id=$2 AND owner=$3`, [key, id, owner]);
}
