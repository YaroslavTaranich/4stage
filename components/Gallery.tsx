import Image from "next/image";

import type { SEOGalleryBlock } from "lib/api";
import { getGalleryImages } from "lib/images";

import styles from "./Gallery.module.css";

type GalleryProps = {
  category?: string;
  context?: string;
  title?: string;
  variant?: string;
};

export default function Gallery({
  category,
  context,
  title,
  variant,
}: GalleryProps) {
  // In MVP data model, "zvuk|svet|scena" can come from any of these fields.
  // We keep the caller contract minimal: `getGalleryImages()` only needs a single string.
  const images = getGalleryImages(category ?? "");

  return (
    <section className={styles.section}>
      {title ? <h2 className={styles.title}>{title}</h2> : null}

      <div className={styles.grid}>
        {images.length ? (
          images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className={styles.imageCard}
            >
              <Image
                src={img.url}
                alt={img.title}
                fill
                sizes="(max-width: 980px) 100vw, 320px"
                className={styles.image}
                loading="lazy"
              />
            </div>
          ))
        ) : (
          // Placeholder grid keeps SSG route stable even if assets are not wired yet.
          Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className={styles.placeholderCard}
              aria-hidden="true"
            />
          ))
        )}
      </div>
    </section>
  );
}

export type { SEOGalleryBlock };

