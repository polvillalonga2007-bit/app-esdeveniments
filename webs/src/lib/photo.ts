/** URL d'Unsplash amb mida i format adequats. Els ids són "photo-...". */
export function unsplash(id: string, w: number, h?: number) {
  const p = new URLSearchParams({ auto: "format", fit: "crop", w: String(w), q: "72" });
  if (h) p.set("h", String(h));
  return `https://images.unsplash.com/${id}?${p.toString()}`;
}

/** URL de Pexels (llicència lliure). Els ids són "pexels:12345". */
export function pexels(id: string, w: number) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
}

const isPexels = (src: string) => src.startsWith("pexels:");

export function srcSet(src: string, widths = [640, 960, 1400, 2000]) {
  if (isPexels(src)) return widths.map((w) => `${pexels(src.slice(7), w)} ${w}w`).join(", ");
  if (!src.startsWith("photo-")) return undefined;
  return widths.map((w) => `${unsplash(src, w)} ${w}w`).join(", ");
}

export function photoUrl(src: string, w = 1400) {
  if (isPexels(src)) return pexels(src.slice(7), w);
  return src.startsWith("photo-") ? unsplash(src, w) : src;
}
