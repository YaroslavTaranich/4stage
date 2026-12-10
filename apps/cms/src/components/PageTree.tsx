import Link from "next/link";
import type { ListViewServerProps } from "payload";

import type { Page } from "../payload-types";
import styles from "./PageTree.module.css";

type TreePage = Pick<Page, "id" | "title" | "slug" | "parent" | "_status" | "siteRoot">;

function PageStatus({ published }: { published: boolean }) {
  const label = published ? "Опубликовано" : "Черновик";
  return (
    <span
      className={published ? styles.published : styles.draft}
      role="img"
      aria-label={label}
      title={label}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        {published ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8 12 2.7 2.7L16 9.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <path
            d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V4.5a1 1 0 0 1 1-1ZM14 4v4h4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </span>
  );
}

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
    select: { title: true, slug: true, parent: true, _status: true, siteRoot: true },
    sort: "title",
  });
  const adminURL = payload.config.routes.admin;
  const home = docs.find((page) => page.siteRoot === "home");
  const pages = new Map(docs.map((page) => [page.id, page]));
  const children = new Map<number | null, TreePage[]>();

  for (const page of docs) {
    if (page.id === home?.id) continue;
    const parent = typeof page.parent === "object" ? page.parent?.id : page.parent;
    const key = parent != null && parent !== home?.id && pages.has(parent) ? parent : null;
    const siblings = children.get(key) ?? [];
    siblings.push(page);
    children.set(key, siblings);
  }

  const visited = new Set<number>(home ? [home.id] : []);

  function renderRow(page?: TreePage, path = "/") {
    const title = page ? page.title || page.slug || "Без названия" : "Главная";
    const addURL = page && page.siteRoot !== "home"
      ? `${newDocumentURL}?parent=${page.id}`
      : newDocumentURL;
    const pathId = `page-tree-path-${page?.id ?? "home"}`;
    return (
      <div className={styles.row}>
        {page ? (
          <Link
            className={styles.pageLink}
            href={`${adminURL}/collections/pages/${page.id}`}
            aria-label={title}
            aria-describedby={path ? pathId : undefined}
          >
            <span className={styles.name}>{title}</span>
            {path && <code id={pathId} className={styles.path}>{path}</code>}
          </Link>
        ) : (
          <div className={styles.pageLink}>
            <span className={styles.name}>Разделы сайта</span>
            <span className={styles.path}>Главная пока не настроена</span>
          </div>
        )}
        <div className={styles.actions}>
          {page && <PageStatus published={page._status === "published"} />}
          {hasCreatePermission && (
            <Link
              className={styles.addButton}
              href={addURL}
              aria-label={`Добавить страницу в раздел «${title}»`}
              title="Добавить дочернюю страницу"
            >
              <span aria-hidden="true">+</span>
            </Link>
          )}
        </div>
      </div>
    );
  }

  function renderPage(page: TreePage, prefix = "") {
    if (visited.has(page.id)) return null;
    visited.add(page.id);
    const nested = children.get(page.id);
    const path = page.slug ? `${prefix}/${encodeURIComponent(page.slug)}` : "";
    return (
      <li key={page.id}>
        {renderRow(page, path)}
        {nested?.length ? (
          <ul className={styles.branch}>{nested.map((child) => renderPage(child, path))}</ul>
        ) : null}
      </li>
    );
  }

  const topLevel = (children.get(null) ?? []).map((page) => renderPage(page));
  const detached = docs.filter((page) => !visited.has(page.id)).map((page) => renderPage(page));

  return (
    <main className="gutter--left gutter--right">
      <h1 className={styles.heading}>Страницы</h1>
      <ul className={styles.tree}>
        <li>
          {renderRow(home)}
          {topLevel.length + detached.length > 0 && (
            <ul className={styles.branch}>{topLevel}{detached}</ul>
          )}
        </li>
      </ul>
    </main>
  );
}
