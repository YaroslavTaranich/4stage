"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent, UIEvent } from "react";
import Image from "next/image";
import {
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
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const initialIndex = useRef(0);
  const mouseDrag = useRef<{ pointerId: number; x: number; left: number } | null>(null);

  const hasImages = images.length > 0;
  const hasActive = activeIndex !== null && hasImages;
  const currentIndex = Math.min(activeIndex ?? 0, images.length - 1);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < images.length - 1;

  useLayoutEffect(() => {
    const element = track.current;
    if (hasActive && element) {
      element.scrollTo({ left: initialIndex.current * element.clientWidth, behavior: "instant" });
    }
  }, [hasActive]);

  useEffect(() => {
    if (!hasActive) return undefined;
    const previous = opener.current;
    closeButton.current?.focus();
    return () => previous?.focus();
  }, [hasActive]);

  useEffect(() => {
    if (!hasActive) return undefined;

    function onKeyDown(event: KeyboardEvent) {
      switch (event.key) {
        case "Escape":
          setActiveIndex(null);
          break;
        case "Tab": {
          const controls = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])
            .filter((button) => button.getClientRects().length > 0);
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
          break;
        }
        case "ArrowRight":
        case "ArrowLeft":
          event.preventDefault();
          if (event.key === "ArrowRight" && canGoNext) goToPhoto(currentIndex + 1);
          if (event.key === "ArrowLeft" && canGoPrev) goToPhoto(currentIndex - 1);
          break;
        default:
          break;
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [hasActive, currentIndex, canGoNext, canGoPrev]);

  useEffect(() => {
    const element = track.current;
    if (!hasActive || !element) return undefined;
    disableBodyScroll(element, {
      reserveScrollBarGap: true,
      allowTouchMove: (target) => element.contains(target),
    });
    return () => {
      mouseDrag.current = null;
      enableBodyScroll(element);
    };
  }, [hasActive]);

  function goToPhoto(index: number) {
    const element = track.current;
    if (element) element.scrollTo({ left: index * element.clientWidth });
  }

  function syncPhoto(event: UIEvent<HTMLDivElement>) {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (!clientWidth) return;
    const index = Math.max(0, Math.min(images.length - 1, Math.round(scrollLeft / clientWidth)));
    setActiveIndex((previous) => previous === null ? null : index);
  }

  function startMouseDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 || images.length < 2) return;
    const element = event.currentTarget;
    mouseDrag.current = { pointerId: event.pointerId, x: event.clientX, left: element.scrollLeft };
    element.dataset.dragging = "true";
    element.setPointerCapture(event.pointerId);
  }

  function moveMouseDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = mouseDrag.current;
    if (drag?.pointerId === event.pointerId) {
      event.currentTarget.scrollLeft = drag.left + drag.x - event.clientX;
    }
  }

  function finishMouseDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = mouseDrag.current;
    if (drag?.pointerId !== event.pointerId) return;
    mouseDrag.current = null;

    const element = event.currentTarget;
    const width = element.clientWidth;
    const delta = element.scrollLeft - drag.left;
    let index = Math.round(drag.left / width);
    if (event.type === "pointerup" && Math.abs(delta) >= width * 0.18) index += Math.sign(delta);
    delete element.dataset.dragging;
    goToPhoto(Math.max(0, Math.min(images.length - 1, index)));
  }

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
                initialIndex.current = idx;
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

      {hasActive ? (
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
            onClick={(event) => {
              event.stopPropagation();
              setActiveIndex(null);
            }}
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
                  goToPhoto(currentIndex - 1);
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
                  goToPhoto(currentIndex + 1);
                }}
              >
                ›
              </button>
            </>
          ) : null}

          <div
            className={styles.lightboxTrack}
            ref={track}
            onClick={(event) => event.stopPropagation()}
            onScroll={syncPhoto}
            onPointerDown={startMouseDrag}
            onPointerMove={moveMouseDrag}
            onPointerUp={finishMouseDrag}
            onPointerCancel={finishMouseDrag}
            onLostPointerCapture={finishMouseDrag}
          >
            {images.map((image, index) => (
              <div key={`${image.url}-${index}`} className={styles.lightboxSlide} aria-hidden={index !== currentIndex}>
                <img
                  src={image.url}
                  alt={image.alt ?? image.title ?? "Галерея"}
                  title={image.title}
                  className={styles.lightboxImage}
                  loading={index === currentIndex ? "eager" : "lazy"}
                  draggable={false}
                />
              </div>
            ))}
          </div>

          {images.length > 1 ? (
            <div className={styles.pagination} role="status">
              <span className={styles.visuallyHidden}>{`Фото ${currentIndex + 1} из ${images.length}`}</span>
              {images.map((image, index) => (
                <span
                  key={`${image.url}-${index}`}
                  aria-hidden="true"
                  className={styles.dot}
                  data-current={index === currentIndex}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
