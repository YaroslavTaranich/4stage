import type { GalleryImage } from "lib/page-blocks";
import { getGalleryImages } from "lib/images";

import GalleryClient from "./GalleryClient";

type GalleryProps = {
  category?: string;
  context?: string;
  title?: string;
  variant?: string;
  images?: GalleryImage[];
};

export default function Gallery({
  category,
  context,
  title,
  variant,
  images,
}: GalleryProps) {
  const hasCmsImages = Array.isArray(images) && images.length > 0;
  const normalizedImages = hasCmsImages
    ? images.map((img) => ({
      url: img.url,
      title: img.title ?? img.alt ?? "Галерея",
    }))
    : getGalleryImages(category ?? context ?? variant ?? "");

  return (
    <GalleryClient title={title} images={normalizedImages} unoptimized={hasCmsImages} />
  );
}
