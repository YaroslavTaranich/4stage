"use client";

import { useEffect, useRef, useState } from "react";
import type { TouchEvent } from "react";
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
  const lightboxInnerRef = useRef<HTMLDivElement | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasImages = images.length > 0;
  const hasActive = activeIndex !== null;
  const canGoPrev = hasActive && activeIndex > 0;
  const canGoNext = hasActive && activeIndex < images.length - 1;

  useEffect(() => {
    if (activeIndex === null) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveIndex(null);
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
              onClick={() => setActiveIndex(idx)}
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
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            className={styles.closeButton}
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
              className={styles.lightboxSingle}
              style={{
                transform: `translateX(${currentOffsetX}px)`,
                transition: isDragging ? "none" : "transform 240ms cubic-bezier(0.22, 0.61, 0.36, 1)",
              }}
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
