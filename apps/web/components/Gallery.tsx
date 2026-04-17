import type { SEOGalleryBlock } from "lib/api";
import { getGalleryImages } from "lib/images";

import GalleryClient from "./GalleryClient";

type GalleryProps = {
  category?: string;
  context?: string;
  title?: string;
  variant?: string;
  images?: Array<{ url: string; alt?: string; title?: string }>;
};

export default function Gallery({
  category,
  context,
  title,
  variant,
  images,
}: GalleryProps) {
  const hasCmsImages = Array.isArray(images) && images.length > 0;
  const fallbackImages = getGalleryImages(category ?? context ?? variant ?? "");
  const normalizedImages = hasCmsImages
    ? images.map((img) => ({
        url: img.url,
        title: img.title ?? img.alt ?? "Галерея",
      }))
    : fallbackImages.map((img) => ({ url: img.url, title: img.title }));

  return <GalleryClient title={title} images={normalizedImages} />;
}

export type { SEOGalleryBlock };
