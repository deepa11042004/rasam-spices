/**
 * Oversized pack photos that have been replaced by smaller copies.
 *
 * Saved product records still hold the old paths, so they are translated when
 * read. Nothing is written to the database. The original files are kept in
 * frontend/image-originals/.
 *
 * Optimised images are cached for seven days: when a photo changes, give the
 * new file a new name (-v3, -v4, ...) instead of overwriting it.
 */
const replacements: Record<string, string> = {
  "/images/products/jeera.png": "/images/products/jeera-v2.webp",
  "/images/products/jeera-back.png": "/images/products/jeera-back-v2.webp",
  "/images/products/red-chilli-powder.png": "/images/products/red-chilli-powder-v2.webp",
  "/images/products/red-chilli-powder-back.png": "/images/products/red-chilli-powder-back-v2.webp",
};

export function optimisedImageSrc(src: string): string {
  return replacements[src] ?? src;
}
