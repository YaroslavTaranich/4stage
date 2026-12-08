import type { PayloadRequest } from "payload";

type Breadcrumb = { title: string; href?: string };
export type PublicPage = {
  id: number;
  slug: string;
  title: string;
  path: string;
  breadcrumbs?: Breadcrumb[];
};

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

type PublicPageIndex = { pages: PublicPage[]; homeMigrated?: true };

export async function readPageRoutes(req: PayloadRequest) {
  const { docs } = await req.payload.find({
    collection: "pages",
    depth: 0,
    draft: false,
    overrideAccess: true,
    pagination: false,
    req,
    select: {
      parent: true, siteRoot: true, slug: true, title: true, _status: true, showBreadcrumbs: true,
    },
    sort: "id",
  });
  return docs;
}

export function buildPublicPageIndex(
  docs: Awaited<ReturnType<typeof readPageRoutes>>,
): PublicPageIndex {
  const byID = new Map(docs.map((page) => [page.id, {
    ...page,
    parentID: typeof page.parent === "object" ? page.parent?.id : page.parent,
  }]));
  const paths = new Map<number, string | null>();

  function resolvePath(id: number): string | null {
    if (paths.has(id)) return paths.get(id) ?? null;

    // Mark pending ancestors as unavailable so an invalid cycle stays hidden.
    paths.set(id, null);
    const page = byID.get(id);
    if (!page) return null;
    if (page.siteRoot === "home") {
      paths.set(id, "/");
      return "/";
    }

    const prefix = page.parentID == null ? "" : resolvePath(page.parentID);
    if (prefix == null) return null;
    const root = prefix === "" || prefix === "/";
    if (!page.slug || !isPageSegment(page.slug, root)) return null;

    const path = `${root ? "" : prefix}/${encodeURIComponent(page.slug)}`;
    paths.set(id, path);
    return path;
  }

  const pages = Array.from(byID.values()).flatMap((page) => {
    if (page._status !== "published") return [];
    const path = resolvePath(page.id);
    if (!path) return [];

    const { id, slug, title } = page;
    const entry: PublicPage = { id, slug, title: title || slug, path };
    if (page.siteRoot === "home" || !page.showBreadcrumbs) return [entry];

    const crumbs: Breadcrumb[] = [];
    let { parentID } = page;
    while (parentID != null) {
      const parent = byID.get(parentID);
      if (!parent || parent.siteRoot === "home") break;
      const href = parent._status === "published" ? resolvePath(parent.id) : null;
      const label = parent.title || parent.slug;
      crumbs.push(href ? { title: label, href } : { title: label });
      parentID = parent.parentID;
    }
    return [{ ...entry, breadcrumbs: crumbs.reverse() }];
  });
  return docs.some((page) => page.siteRoot === "home") ? { pages, homeMigrated: true } : { pages };
}

const requestIndexes = new WeakMap<PayloadRequest, Promise<PublicPageIndex>>();

export function getPublicPageIndex(req: PayloadRequest): Promise<PublicPageIndex> {
  const existing = requestIndexes.get(req);
  if (existing) return existing;

  const index = readPageRoutes(req).then(buildPublicPageIndex);
  requestIndexes.set(req, index);
  return index;
}

export async function getPublicPages(req: PayloadRequest) {
  return (await getPublicPageIndex(req)).pages;
}
