import Link from "next/link";
import type { ListViewServerProps } from "payload";

import type { Page } from "../payload-types";

type TreePage = Pick<Page, "id" | "title" | "slug" | "parent" | "_status">;

export async function PageTree({
  payload, user, hasCreatePermission, newDocumentURL,
}: ListViewServerProps) {
  const { docs } = await payload.find({
    collection: "pages",
    depth: 0,
    draft: true,
    overrideAccess: false,
    pagination: false,
    user,
    select: { title: true, slug: true, parent: true, _status: true },
    sort: "title",
  });
  const adminURL = payload.config.routes.admin;
  const pages = new Map(docs.map((page) => [page.id, page]));
  const children = new Map<number | null, TreePage[]>();

  for (const page of docs) {
    const parent = typeof page.parent === "object" ? page.parent?.id : page.parent;
    const key = parent != null && pages.has(parent) ? parent : null;
    const siblings = children.get(key) ?? [];
    siblings.push(page);
    children.set(key, siblings);
  }

  const visited = new Set<number>();

  function addChildLink(page?: TreePage) {
    if (!hasCreatePermission) return null;
    const href = page ? `${newDocumentURL}?parent=${page.id}` : newDocumentURL;
    return (
      <Link href={href} aria-label={`Добавить страницу в раздел «${page?.title ?? "Главная"}»`}>
        ＋
      </Link>
    );
  }

  function renderPage(page: TreePage) {
    if (visited.has(page.id)) return null;
    visited.add(page.id);
    const nested = children.get(page.id);
    return (
      <li key={page.id}>
        <Link href={`${adminURL}/collections/pages/${page.id}`}>
          {page.title || page.slug || "Без названия"}
        </Link>
        {page.slug && <> · <code>/{page.slug}</code></>}
        {" · "}{page._status === "published" ? "Опубликовано" : "Черновик"}{" · "}
        {addChildLink(page)}
        {nested?.length ? <ul>{nested.map(renderPage)}</ul> : null}
      </li>
    );
  }

  const topLevel = (children.get(null) ?? []).map(renderPage);
  const detached = docs.filter((page) => !visited.has(page.id)).map(renderPage);

  return (
    <main className="gutter--left gutter--right">
      <h1>Страницы</h1>
      <ul>
        <li>
          <Link href={`${adminURL}/globals/home-page`}>Главная</Link>
          {" · "}<code>/</code>{" · "}{addChildLink()}
          <ul>{topLevel}{detached}</ul>
        </li>
      </ul>
    </main>
  );
}
