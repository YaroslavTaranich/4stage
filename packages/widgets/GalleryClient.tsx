"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, TouchEvent } from "react";
import Image from "next/image";
import {
  clearAllBodyScrollLocks,
  disableBodyScroll,
  enableBodyScroll,
} from "body-scroll-lock";

import styles from "./Gallery.module.css";

type GalleryClientImage = {
  url: string;
  alt?: string;
  title?: string;
};

type GalleryClientProps = {
  title?: string;
  images: GalleryClientImage[];
  unoptimized?: boolean;
};

export default function GalleryClient({ title, images, unoptimized }: GalleryClientProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [settleOffsetX, setSettleOffsetX] = useState(0);
  const [, setIsSettling] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const lightboxInnerRef = useRef<HTMLDivElement | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasImages = images.length > 0;
  const hasActive = activeIndex !== null;
  const canGoPrev = hasActive && activeIndex > 0;
  const canGoNext = hasActive && activeIndex < images.length - 1;

  useEffect(() => {
    if (!hasActive) return undefined;
    const previous = opener.current;
    closeButton.current?.focus();
    return () => previous?.focus();
  }, [hasActive]);

  useEffect(() => {
    if (activeIndex === null) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "Tab") {
        const controls = dialog.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
        const first = controls?.[0];
        const last = controls?.[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      } else if (e.key === "ArrowRight" && canGoNext) {
        goNext();
      } else if (e.key === "ArrowLeft" && canGoPrev) {
        goPrev();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, canGoNext, canGoPrev]);

  useEffect(() => {
    if (activeIndex === null) return;
    const target = lightboxInnerRef.current;
    if (!target) return;

    disableBodyScroll(target, { reserveScrollBarGap: true });

    return () => {
      enableBodyScroll(target);
    };
  }, [activeIndex]);

  useEffect(() => () => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    clearAllBodyScrollLocks();
  }, []);

  function animateSettle(fromX: number) {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    setIsSettling(true);
    setSettleOffsetX(fromX);

    requestAnimationFrame(() => {
      setSettleOffsetX(0);
    });

    // Fallback: ensure controls recover even if transitionend does not fire.
    settleTimerRef.current = setTimeout(() => {
      setIsSettling(false);
    }, 320);
  }

  function goNext() {
    if (!canGoNext) return;
    setActiveIndex((prev) => (prev === null ? prev : prev + 1));
    animateSettle(52);
  }

  function goPrev() {
    if (!canGoPrev) return;
    setActiveIndex((prev) => (prev === null ? prev : prev - 1));
    animateSettle(-52);
  }

  function onTouchStart(e: TouchEvent<HTMLDivElement>) {
    if (images.length <= 1) return;

    const touch = e.changedTouches[0];
    setTouchStartX(touch.clientX);
    setTouchStartY(touch.clientY);
    setIsDragging(true);
    setDragOffsetX(0);
  }

  function onTouchMove(e: TouchEvent<HTMLDivElement>) {
    if (!isDragging || touchStartX === null || touchStartY === null) return;

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;

    if (Math.abs(deltaX) <= Math.abs(deltaY)) return;

    const draggingToPrev = deltaX > 0;
    const draggingToNext = deltaX < 0;
    const edgeBlocked = (!canGoPrev && draggingToPrev) || (!canGoNext && draggingToNext);

    setDragOffsetX(edgeBlocked ? deltaX * 0.28 : deltaX);
  }

  function onTouchEnd(e: TouchEvent<HTMLDivElement>) {
    if (touchStartX === null || touchStartY === null) return;

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    const width = lightboxInnerRef.current?.clientWidth ?? 0;
    const threshold = Math.max(56, width * 0.18);

    if (width > 0 && absX > threshold && absX > absY * 1.2) {
      const direction: -1 | 1 = deltaX < 0 ? 1 : -1;
      const allowed = (direction === 1 && canGoNext) || (direction === -1 && canGoPrev);

      if (allowed) {
        setActiveIndex((prev) => {
          if (prev === null) return prev;
          return direction === 1 ? prev + 1 : prev - 1;
        });
        animateSettle(direction === 1 ? 58 : -58);
      } else {
        animateSettle(deltaX * 0.18);
      }
    } else {
      animateSettle(dragOffsetX);
    }

    setIsDragging(false);
    setDragOffsetX(0);
    setTouchStartX(null);
    setTouchStartY(null);
  }

  const currentOffsetX = isDragging ? dragOffsetX : settleOffsetX;

  return (
    <section className={styles.section}>
      {title ? <h2 className={styles.title}>{title}</h2> : null}

      <div className={styles.grid}>
        {hasImages ? (
          images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              className={styles.imageButton}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setActiveIndex(idx);
              }}
              aria-label={`Открыть фото ${idx + 1}`}
              type="button"
            >
              <div className={styles.imageCard}>
                <Image
                  src={img.url}
                  alt={img.alt ?? img.title ?? "Галерея"}
                  title={img.title}
                  fill
                  sizes="(max-width: 980px) 100vw, 320px"
                  className={styles.image}
                  loading="lazy"
                  unoptimized={unoptimized}
                />
              </div>
            </button>
          ))
        ) : (
          Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={styles.placeholderCard} aria-hidden="true" />
          ))
        )}
      </div>

      {activeIndex !== null ? (
        <div
          className={styles.lightbox}
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Галерея"}
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            className={styles.closeButton}
            ref={closeButton}
            onClick={() => setActiveIndex(null)}
            aria-label="Закрыть"
          >
            ×
          </button>

          {images.length > 1 ? (
            <>
              <button
                type="button"
                className={styles.navButtonLeft}
                aria-label="Предыдущее фото"
                disabled={!canGoPrev}
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className={styles.navButtonRight}
                aria-label="Следующее фото"
                disabled={!canGoNext}
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
              >
                ›
              </button>
            </>
          ) : null}

          <div
            className={styles.lightboxInner}
            ref={lightboxInnerRef}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <div
              className={isDragging ? styles.lightboxDragging : styles.lightboxSingle}
              style={{ "--gallery-offset": `${currentOffsetX}px` } as CSSProperties}
              onTransitionEnd={() => {
                if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
                setIsSettling(false);
              }}
            >
              <img
                src={images[activeIndex].url}
                alt={images[activeIndex].alt ?? images[activeIndex].title ?? "Галерея"}
                title={images[activeIndex].title}
                className={styles.lightboxImage}
                draggable={false}
              />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
