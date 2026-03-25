import "server-only";

import fs from "node:fs";
import path from "node:path";

export type GalleryImage = {
  // Public URL path, e.g. "/images/zvuk/1.svg"
  url: string;
  // Human-friendly title in format "(file name)".
  title: string;
};

export type GalleryType = "zvuk" | "svet" | "scena";

const MAX_IMAGES = 6;
const SUPPORTED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  // Used for local placeholders in this scaffold.
  "svg",
] as const;

type ImageExtension = (typeof SUPPORTED_EXTENSIONS)[number];

function normalizeType(value: string | undefined): string {
  if (!value) return "";
  return value.trim().toLowerCase();
}

function publicImagesDir(): string {
  return path.join(process.cwd(), "public", "images");
}

function imagesFromFolder(folder: GalleryType): GalleryImage[] {
  const absDir = path.join(publicImagesDir(), folder);
  if (!fs.existsSync(absDir)) return [];

  const images: GalleryImage[] = [];

  for (let idx = 1; idx <= MAX_IMAGES; idx++) {
    const filenameBase = String(idx);

    for (const ext of SUPPORTED_EXTENSIONS as readonly ImageExtension[]) {
      const filename = `${filenameBase}.${ext}`;
      const absPath = path.join(absDir, filename);
      if (!fs.existsSync(absPath)) continue;

      images.push({
        url: `/images/${folder}/${filename}`,
        title: filename,
      });
      break;
    }
  }

  return images;
}

const ALL_TYPES: GalleryType[] = ["zvuk", "svet", "scena"];

/**
 * Returns gallery images by a simple "type" mapping:
 * - if `type` matches one of: "zvuk" | "svet" | "scena" => returns only that folder
 * - otherwise => returns images from all folders
 */
export function getGalleryImages(type: string): GalleryImage[] {
  const normalized = normalizeType(type);
  const allowed = (ALL_TYPES as string[]).includes(normalized);

  if (allowed) {
    return imagesFromFolder(normalized as GalleryType);
  }

  // Type mismatch => return contents of all folders.
  return ALL_TYPES.flatMap((t) => imagesFromFolder(t));
}

