type GalleryImage = { url: string; alt?: string; title?: string };

import GalleryClient from "./GalleryClient";

type GalleryProps = {
  title?: string;
  images: GalleryImage[];
};

export default function Gallery({ title, images }: GalleryProps) {
  return <GalleryClient title={title} images={images} unoptimized />;
}
