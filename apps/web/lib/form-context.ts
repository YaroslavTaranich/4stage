import "server-only";

import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

import type { FormBlock } from "./page-blocks";
import type { ProposalSource } from "./proposals";

type Context = {
  blockId: string;
  pageId: string;
  pageUrl: string;
  formVariant: "short" | "extended";
  bundleId?: string;
};

export function secret() {
  const key = process.env.LEAD_SESSION_SECRET;
  if (!key || key.length < 32) throw new Error("Missing lead secret");
  return key;
}

function contextKey() {
  return createHmac("sha256", secret()).update("form-context:v1").digest();
}

export function sealForm(source: ProposalSource, block: FormBlock) {
  // Keep the page readable during configuration, but never guess a missing binding.
  if (!block.blockId || !process.env.SITE_URL || !process.env.FOURSTAGE_INTEGRATION_TOKEN ||
      (process.env.LEAD_SESSION_SECRET?.length ?? 0) < 32) return "";
  const context: Context = {
    blockId: block.blockId,
    pageId: String(source.id),
    pageUrl: new URL(source.path, process.env.SITE_URL).href,
    formVariant: block.expanded ? "extended" : "short",
    bundleId: block.bundleId,
  };
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", contextKey(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(context)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function openForm(token: string): Context | null {
  const key = contextKey();
  try {
    const raw = Buffer.from(token, "base64url");
    const cipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    cipher.setAuthTag(raw.subarray(12, 28));
    return JSON.parse(Buffer.concat([cipher.update(raw.subarray(28)), cipher.final()]).toString());
  } catch {
    return null;
  }
}
