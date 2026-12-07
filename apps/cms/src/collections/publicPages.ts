import type { PayloadRequest } from "payload";

type PublicPage = { id: number; slug: string; title: string; path: string };

const reservedRoots = new Set([
  "_next", "api", "privacy-policy", "proposals", "robots.txt", "sitemap.xml",
  "logo_new.png", "logo512.svg",
]);

export function isPageSegment(slug: string, root: boolean): boolean {
  return Boolean(slug.trim())
    && slug === slug.trim()
    && slug !== "." && slug !== ".."
    && !/[\\/]/.test(slug)
    && (!root || !reservedRoots.has(slug.toLowerCase()));
}

async function loadPublicPages(req: PayloadRequest): Promise<PublicPage[]> {
  const { docs } = await req.payload.find({
    collection: "pages",
    depth: 0,
    draft: false,
    overrideAccess: true,
    pagination: false,
    req,
    select: { parent: true, slug: true, title: true, _status: true },
    sort: "id",
  });
  const byID = new Map(docs.map((page) => [page.id, page]));
  const paths = new Map<number, string | null>();

  function resolvePath(id: number): string | null {
    if (paths.has(id)) return paths.get(id) ?? null;

    // Mark pending ancestors as unavailable so an invalid cycle stays hidden.
    paths.set(id, null);
    const page = byID.get(id);
    if (!page) return null;

    const parent = typeof page.parent === "object" ? page.parent?.id : page.parent;
    if (!page.slug || !isPageSegment(page.slug, parent == null)) return null;
    const prefix = parent == null ? "" : resolvePath(parent);
    if (prefix == null) return null;

    const path = `${prefix}/${encodeURIComponent(page.slug)}`;
    paths.set(id, path);
    return path;
  }

  // An unpublished ancestor still supplies its URL segment.
  return docs.flatMap(({ id, slug, title, _status }) => {
    if (_status !== "published") return [];
    const path = resolvePath(id);
    return path ? [{ id, slug, title: title || slug, path }] : [];
  });
}

const requestIndexes = new WeakMap<PayloadRequest, Promise<PublicPage[]>>();

export function getPublicPages(req: PayloadRequest): Promise<PublicPage[]> {
  const existing = requestIndexes.get(req);
  if (existing) return existing;

  const index = loadPublicPages(req);
  requestIndexes.set(req, index);
  return index;
}
