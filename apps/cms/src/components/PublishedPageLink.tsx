import type { TextFieldServerProps } from "payload";

import { getPublicPages } from "../collections/publicPages";

export async function PublishedPageLink({
  collectionSlug, id, req,
}: TextFieldServerProps) {
  if (id == null || collectionSlug !== "pages") return null;
  const pathname = (await getPublicPages(req)).find((page) => page.id === Number(id))?.path;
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
