"use client";

import { useEffect, useState } from "react";
import { useConfig, useField } from "@payloadcms/ui";
import type { JSONFieldClientProps } from "payload";

import styles from "./ProposalEditor.module.css";

type BundleSummary = { id: string; name: string; version: number };
type BundleItem = {
  roleCode: string;
  roleName: string;
  baseQuantity: number;
  quantityMode: string;
};
type Bundle = BundleSummary & { items: BundleItem[]; priceFromRub?: number | null };
type BundlePage = { items: BundleSummary[]; page: number; hasNext: boolean };

function itemText(item: BundleItem) {
  return item.quantityMode === "fixed" ? `${item.roleName} × ${item.baseQuantity}` : item.roleName;
}

function compositionText(bundle: Bundle) {
  return bundle.items.map((item) => `- ${itemText(item)}`).join("\n");
}

function ItemList({ items, previous }: { items: BundleItem[]; previous?: BundleItem[] }) {
  const previousByRole = new Map(previous?.map((item) => [item.roleCode, item]));
  const currentRoles = new Set(items.map((item) => item.roleCode));
  return (
    <ul>
      {items.map((item) => {
        const old = previousByRole.get(item.roleCode);
        return (
          <li key={item.roleCode}>
            {item.roleName} · {item.baseQuantity}
            {item.quantityMode !== "fixed" && " (уточняется при расчёте)"}
            {previous && !old && " · добавлена"}
            {old && JSON.stringify(old) !== JSON.stringify(item) && " · изменена"}
          </li>
        );
      })}
      {previous?.filter((item) => !currentRoles.has(item.roleCode)).map((item) => (
        <li key={item.roleCode}>{item.roleName} · удалена</li>
      ))}
    </ul>
  );
}

export function BundlePicker({ path, readOnly }: JSONFieldClientProps) {
  const { config } = useConfig();
  const { value, setValue, showError, errorMessage } = useField<Bundle>({ path });
  const { value: price, setValue: setPrice } = useField<number | null>({ path: "priceFromRub" });
  const { value: copy, setValue: setCopy } = useField<string | null>({ path: "publicComposition" });
  const endpoint = `${config.routes.api}/proposals/make-smeta-bundles`;
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState<BundlePage>();
  const [details, setDetails] = useState<Record<string, Bundle | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const response = await fetch(`${endpoint}?page=${page}`, { signal });
        if (!response.ok) throw new Error("Bundle list failed");
        const result = await response.json() as BundlePage;
        if (signal.aborted) return;
        setList(result);
        setLoading(false);
        let cursor = 0;
        const loadDetails = async () => {
          const entry = result.items[cursor];
          cursor += 1;
          if (!entry || signal.aborted) return;
          let bundle: Bundle | null = null;
          try {
            const detail = await fetch(`${endpoint}?id=${encodeURIComponent(entry.id)}`, { signal });
            if (detail.ok) bundle = await detail.json() as Bundle;
          } catch {
            // An unavailable bundle can be retried without losing the saved snapshot.
          }
          if (signal.aborted) return;
          setDetails((current) => ({ ...current, [entry.id]: bundle }));
          await loadDetails();
        };

        await Promise.all(result.items.slice(0, 4).map(() => loadDetails()));
      } catch {
        if (signal.aborted) return;
        setError("Не удалось загрузить комплекты Make Smeta.");
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [endpoint, page, attempt]);

  function loadPage(next: number) {
    setList(undefined);
    setDetails({});
    setError("");
    setLoading(true);
    setPage(next);
    setAttempt((current) => current + 1);
  }

  async function update(entry: BundleSummary) {
    setUpdating(true);
    try {
      const response = await fetch(`${endpoint}?id=${encodeURIComponent(entry.id)}`);
      if (!response.ok) throw new Error("Bundle refresh failed");
      const bundle = await response.json() as Bundle;
      if (!bundle.items.length) {
        setNotice("В этом комплекте нет позиций для расчёта.");
        return;
      }
      if (price == null || price === value?.priceFromRub) setPrice(bundle.priceFromRub ?? null);
      setValue(bundle);
      setDetails((current) => ({ ...current, [entry.id]: bundle }));
      setNotice(`Состав для расчёта обновлён: ${bundle.name}`);
    } catch {
      setNotice("Не удалось обновить состав. Попробуйте ещё раз.");
    } finally {
      setUpdating(false);
    }
  }

  function insert(bundle: Bundle) {
    const markdown = compositionText(bundle);
    const current = copy?.trimEnd() ?? "";
    if (`\n\n${current}\n\n`.includes(`\n\n${markdown}\n\n`)) {
      setNotice("Этот список уже есть в редакторе.");
      return;
    }
    const next = [current, markdown].filter(Boolean).join("\n\n");
    if (next.length > 10000) {
      setNotice("Список не помещается. Сократите текст в редакторе.");
      return;
    }
    setCopy(next);
    setNotice(`В редактор вставлен комплект «${bundle.name}».`);
  }

  const showSaved = value?.items && !list?.items.some((entry) => entry.id === value.id);
  const rows = [...(showSaved ? [value] : []), ...(list?.items ?? [])];

  return (
    <fieldset className={styles.picker} disabled={readOnly}>
      <legend>Комплекты Make Smeta</legend>
      {rows.map((entry) => {
        const saved = value?.id === entry.id;
        const live = details[entry.id];
        const bundle = live ?? (saved && value.items ? value : null);

        return (
          <div className={styles.bundleRow} key={entry.id}>
            <details className={styles.bundleDetails}>
              <summary>
                <span>{entry.name}</span>
                {bundle && <small>{bundle.items.length} поз.</small>}
                {saved && <small>Для расчёта</small>}
              </summary>
              <div className={styles.positions}>
                {bundle && (
                  <ItemList items={bundle.items} previous={saved ? value.items : undefined} />
                )}
                {live === null && <p>Не удалось загрузить актуальный состав.</p>}
                {!bundle && live === undefined && <p>Загружаем состав…</p>}
              </div>
            </details>
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.action}
                disabled={updating}
                aria-label={saved ? `Обновить комплект: ${entry.name}` : `Выбрать комплект: ${entry.name}`}
                onClick={() => update(entry)}
              >
                {saved ? "Обновить" : "Выбрать"}
              </button>
              <button
                type="button"
                className={styles.primaryAction}
                disabled={!bundle?.items.length}
                aria-label={`Вставить в Markdown: ${entry.name}`}
                onClick={() => bundle && insert(bundle)}
              >
                Вставить
              </button>
            </div>
          </div>
        );
      })}
      {(loading || updating || notice) && (
        <p className={styles.notice} role="status">
          {(loading && "Загружаем комплекты…") || (updating && "Обновляем состав…") || notice}
        </p>
      )}
      {list && !rows.length && <p>Активных комплектов нет.</p>}
      {(list && (list.page > 1 || list.hasNext)) && (
        <nav className={styles.pagination} aria-label="Страницы комплектов">
          <button type="button" className={styles.action} disabled={page === 1} onClick={() => loadPage(page - 1)}>
            Назад
          </button>
          <span>{page}</span>
          <button
            type="button"
            className={styles.action}
            disabled={!list.hasNext}
            onClick={() => loadPage(page + 1)}
          >
            Далее
          </button>
        </nav>
      )}
      {(error || showError) && <p role="alert">{error || errorMessage}</p>}
      {(error || Object.values(details).some((bundle) => bundle === null)) && (
        <button type="button" className={styles.action} onClick={() => loadPage(page)}>Повторить загрузку</button>
      )}
    </fieldset>
  );
}
