import type { SEOGalleryBlock } from "lib/api";
import { getGalleryImages } from "lib/images";

import GalleryClient from "./GalleryClient";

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
  const images = getGalleryImages(category ?? context ?? variant ?? "");
  const normalizedImages = images.map((img) => ({ url: img.url, title: img.title }));

  return <GalleryClient title={title} images={normalizedImages} />;
}

export type { SEOGalleryBlock };
