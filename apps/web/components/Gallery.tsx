import type { GalleryImage } from "lib/page-blocks";

import GalleryClient from "./GalleryClient";

type GalleryProps = {
  title?: string;
  images: GalleryImage[];
};

export default function Gallery({ title, images }: GalleryProps) {
  const normalizedImages = images.map((img) => ({
    url: img.url,
    title: img.title ?? img.alt ?? "Галерея",
  }));

  return <GalleryClient title={title} images={normalizedImages} unoptimized />;
}
