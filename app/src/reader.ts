// The reader's own height, which every page that sets them beside an animal shares.
export const KEY = 'beforeus.height';                         // as ENTRY_H in the classic view: the two views share the reader's height
export const YOU_DEFAULT = 140, YOU_MIN = 50, YOU_MAX = 230;
/** the reader's height in cm, and whether they gave it (else a ten-year-old's, about 140 cm, as the classic view takes) */
export function readerCm(): { cm: number; set: boolean } {
  try { const v = +(localStorage.getItem(KEY) || 0); if (v >= YOU_MIN && v <= YOU_MAX) return { cm: v, set: true }; } catch { /* no storage: the default */ }
  return { cm: YOU_DEFAULT, set: false };
}
/** a size as the card would say it, never rounded past two places: “13 m”, “1.64 m”, “3.5 cm”, “0.1 mm” */
export const sizeWords = (L: number) => L >= 1 ? +L.toFixed(2) + ' m' : L >= 0.01 ? +(L * 100).toFixed(1) + ' cm' : +(L * 1000).toFixed(2) + ' mm';
