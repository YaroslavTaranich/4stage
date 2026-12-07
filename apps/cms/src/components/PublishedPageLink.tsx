import type { TextFieldServerProps } from "payload";

import { getPublicPages } from "../collections/publicPages";

export async function PublishedPageLink({
  collectionSlug, id, payload, req,
}: TextFieldServerProps) {
  if (id == null || (collectionSlug !== "pages" && collectionSlug !== "proposals")) return null;

  let pathname;
  if (collectionSlug === "pages") {
    pathname = (await getPublicPages(req)).find((page) => page.id === Number(id))?.path;
  } else {
    const { docs: [document] } = await payload.find({
      collection: "proposals",
      where: { id: { equals: id }, _status: { equals: "published" } },
      draft: false,
      depth: 0,
      limit: 1,
      select: { slug: true },
      overrideAccess: false,
      req,
    });
    if (document?.slug) pathname = `/proposals/${encodeURIComponent(document.slug)}`;
  }
  if (!pathname) return null;

  const siteUrl = process.env.SITE_URL?.trim() ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3300" : undefined);
  if (siteUrl && !URL.canParse(pathname, siteUrl)) return null;
  const url = siteUrl ? new URL(pathname, siteUrl) : undefined;
  if (url && url.protocol !== "http:" && url.protocol !== "https:") return null;

  return (
    <a href={url?.href ?? pathname} target="_blank" rel="noopener noreferrer">
      Открыть страницу на сайте ↗
    </a>
  );
}
