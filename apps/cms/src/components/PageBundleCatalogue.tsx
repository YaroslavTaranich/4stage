"use client";

import { useConfig } from "@payloadcms/ui";
import { useEffect, useId, useState } from "react";

import { compositionText, type Bundle, type BundlePage } from "../blocks/bundleCatalogue";
import styles from "./ProposalEditor.module.css";

export function PageBundleCatalogue() {
  const { config } = useConfig();
  const endpoint = `${config.routes.api}/proposals/make-smeta-bundles`;
  const selectId = useId();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState<BundlePage>();
  const [selected, setSelected] = useState("");
  const [bundle, setBundle] = useState<Bundle>();
  const [listError, setListError] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [notice, setNotice] = useState("");
  const [manualCopy, setManualCopy] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    fetch(`${endpoint}?page=${page}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Bundle list failed");
        const result = await response.json() as BundlePage;
        if (!controller.signal.aborted) {
          setList(result);
          setSelected((id) => (result.items.some((item) => item.id === id) ? id : ""));
        }
      })
      .catch(() => { if (!controller.signal.aborted) setListError(true); });
    return () => controller.abort();
  }, [open, endpoint, page, attempt]);

  useEffect(() => {
    if (!open || !selected) return undefined;
    const controller = new AbortController();
    fetch(`${endpoint}?id=${encodeURIComponent(selected)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Bundle detail failed");
        const result = await response.json() as Bundle;
        if (!controller.signal.aborted) setBundle(result);
      })
      .catch(() => { if (!controller.signal.aborted) setDetailError(true); });
    return () => controller.abort();
  }, [open, endpoint, selected, attempt]);

  function selectBundle(id: string) {
    setSelected(id);
    setBundle(undefined);
    setDetailError(false);
    setNotice("");
    setManualCopy("");
  }

  function goToPage(next: number) {
    setPage(next);
    setList(undefined);
    selectBundle("");
  }

  async function copy(value: string, confirmation: string) {
    setNotice("");
    setManualCopy("");
    try {
      await navigator.clipboard.writeText(value);
      setNotice(confirmation);
    } catch {
      setManualCopy(value);
      setNotice("Выделите и скопируйте значение вручную.");
    }
  }

  const details = bundle?.id === selected ? bundle : undefined;
  const markdown = details ? compositionText(details.items) : "";

  return (
    <details className={styles.catalogue} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Справочник комплектов Make Smeta</summary>
      <div className={styles.catalogueBody}>
        {!list && !listError && <p role="status">Загружаем комплекты…</p>}
        {listError && <p role="alert">Не удалось загрузить комплекты Make Smeta.</p>}
        {list && list.items.length === 0 && <p>Активных комплектов нет.</p>}
        {list && list.items.length > 0 && (
          <div className={styles.catalogueSelect}>
            <label htmlFor={selectId}>Комплект</label>
            <select
              id={selectId}
              value={selected}
              onChange={(event) => selectBundle(event.target.value)}
            >
              <option value="">Выберите комплект</option>
              {list.items.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.name}</option>
              ))}
            </select>
          </div>
        )}
        {list && (page > 1 || list.hasNext) && (
          <nav className={styles.pagination} aria-label="Страницы комплектов">
            <button type="button" className={styles.action} disabled={page === 1} onClick={() => goToPage(page - 1)}>
              Назад
            </button>
            <span>{page}</span>
            <button
              type="button"
              className={styles.action}
              disabled={!list.hasNext}
              onClick={() => goToPage(page + 1)}
            >
              Далее
            </button>
          </nav>
        )}
        {selected && (
          <>
            {detailError && <p role="alert">Не удалось загрузить состав комплекта.</p>}
            {!details && !detailError && <p role="status">Загружаем состав…</p>}
            {details && (
              details.items.length ? (
                <ul>
                  {details.items.map((item) => (
                    <li key={item.roleCode}>
                      {item.roleName}
                      {item.quantityMode === "fixed" ? ` × ${item.baseQuantity}` : ""}
                    </li>
                  ))}
                </ul>
              ) : <p>В комплекте нет позиций.</p>
            )}
            <div className={styles.catalogueActions}>
              <button
                type="button"
                className={styles.primaryAction}
                disabled={!markdown}
                onClick={() => copy(markdown, "Состав скопирован. Вставьте его в блок «Текст».")}
              >
                Скопировать состав в Markdown
              </button>
              <button
                type="button"
                className={styles.action}
                onClick={() => copy(selected, "ID скопирован. Вставьте его в поле «ID комплекта» в CTA.")}
              >
                Скопировать ID комплекта
              </button>
            </div>
          </>
        )}
        {(listError || detailError) && (
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              setListError(false);
              setDetailError(false);
              setAttempt((value) => value + 1);
            }}
          >
            Повторить загрузку
          </button>
        )}
        {notice && <p role="status">{notice}</p>}
        {manualCopy && (
          <textarea
            aria-label="Значение для копирования"
            value={manualCopy}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
        )}
      </div>
    </details>
  );
}
