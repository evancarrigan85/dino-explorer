// The reader's own height, which every page that sets them beside an animal shares.
export const KEY = 'beforeus.height';                         // as ENTRY_H in the classic view: the two views share the reader's height
export const YOU_DEFAULT = 140, YOU_MIN = 50, YOU_MAX = 230;
/** the reader's height in cm, and whether they gave it (else a ten-year-old's, about 140 cm, as the classic view takes) */
export function readerCm(): { cm: number; set: boolean } {
  try { const v = +(localStorage.getItem(KEY) || 0); if (v >= YOU_MIN && v <= YOU_MAX) return { cm: v, set: true }; } catch { /* no storage: the default */ }
  return { cm: YOU_DEFAULT, set: false };
}
