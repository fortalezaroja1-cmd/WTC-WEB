export function galleryUrl(src: string) {
  if (!src.startsWith("/api/galeria/")) return src;
  return src + (src.includes("?") ? "&" : "?") + "frame=studio4";
}
