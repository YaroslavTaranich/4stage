import type { GalleryImage } from "lib/page-blocks";

import GalleryClient from "./GalleryClient";

type GalleryProps = {
  title?: string;
  images: GalleryImage[];
};

export default function Gallery({ title, images }: GalleryProps) {
  return <GalleryClient title={title} images={images} unoptimized />;
}
