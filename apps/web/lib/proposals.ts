import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

type Item = { roleCode: string; roleName: string; baseQuantity: number; quantityMode: string };
export type PublishedBundle = { id: string; event_type?: string | null; items: Item[] };
export type ProposalSource = { id: number; path: string; title: string };
type PublishedProposal = ProposalSource & {
  priceFromRub?: number;
  reviewRider: boolean;
  publishedVersion: string;
  bundle: PublishedBundle;
};

type Offer = {
  bundleId: string;
  eventType?: string;
  items: Item[];
  proposal: {
    id: string;
    version: string;
    title: string;
    url: string;
    priceFromRub?: number;
    reviewRider: boolean;
  };
};

export function makeSmetaToken() {
  const token = process.env.FOURSTAGE_INTEGRATION_TOKEN;
  if (!token) throw new Error("Missing FOURSTAGE_INTEGRATION_TOKEN");
  return token;
}

function signature(payload: string) {
  return createHmac("sha256", makeSmetaToken()).update(`4stage-proposal:v1:${payload}`).digest();
}

export function signOffer(doc: PublishedProposal) {
  const siteUrl = process.env.SITE_URL;
  if (!siteUrl) throw new Error("Missing SITE_URL");
  const offer: Offer = {
    bundleId: doc.bundle.id,
    eventType: doc.bundle.event_type ?? undefined,
    items: doc.bundle.items,
    proposal: {
      id: String(doc.id),
      version: doc.publishedVersion,
      title: doc.title,
      url: new URL(doc.path, siteUrl).href,
      priceFromRub: doc.priceFromRub ?? undefined,
      reviewRider: doc.reviewRider === true,
    },
  };
  const payload = Buffer.from(JSON.stringify(offer)).toString("base64url");
  return `${payload}.${signature(payload).toString("base64url")}`;
}

export function verifyOffer(token: string): Offer | null {
  const [payload, digest, extra] = token.split(".");
  if (!payload || !digest || extra !== undefined) return null;
  const received = Buffer.from(digest, "base64url");
  const expected = signature(payload);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Offer;
}

export function formatStartingPrice(price: number) {
  return `от ${new Intl.NumberFormat("ru-RU").format(price)} ₽`;
}
