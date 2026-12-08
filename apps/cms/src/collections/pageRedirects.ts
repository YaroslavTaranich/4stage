import type { PublicPage } from "./publicPages";

type Alias = { from: string; page: number };

export function changedPageAliases(before: PublicPage[], after: PublicPage[]): Alias[] {
  const afterByID = new Map(after.map((page) => [page.id, page.path]));
  const beforePaths = new Set(before.map((page) => page.path));
  return before.flatMap(({ id, path, slug }) => {
    const newPath = afterByID.get(id);
    if (!newPath || newPath === path || path === "/") return [];
    const flat = `/${encodeURIComponent(slug)}`;
    const aliases: Alias[] = [{ from: path, page: id }];
    if (!beforePaths.has(flat)) aliases.push({ from: flat, page: id });
    return aliases;
  });
}

export function visiblePageRedirects(
  pages: PublicPage[],
  aliases: { from: string; page: number | { id: number } | null }[],
) {
  const byID = new Map(pages.map((page) => [page.id, page.path]));
  const paths = new Set(byID.values());
  return aliases.flatMap(({ from, page }) => {
    const id = typeof page === "number" ? page : page?.id;
    const to = id == null ? undefined : byID.get(id);
    return to && !paths.has(from) ? [{ from, to }] : [];
  });
}
