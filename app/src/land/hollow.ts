// The shape of a footprint (play/feet.ts names them): one for the picture of it on a card (land/things.ts) and for the ground (land/prints.ts).
/** how deep a print is at a place of it: x ahead, y to the right, both -1 to 1 at its rim. The same words for the picture of one on a card (land/things.ts) and for the chip */
export const HOLLOW = (kind: number, x: number, y: number, side: number): number => { const e = (cx: number, cy: number, rx: number, ry: number) => Math.hypot((x - cx) / rx, (y - cy) / ry), soft = (d: number, w = 0.28) => { const u = Math.max(0, Math.min(1, (1 - d) / w)); return u * u * (3 - 2 * u); }, top = (...L: number[]) => Math.max(...L);
  if (kind === 0) { const s = y * side; y = s; return top(soft(e(-0.62, 0, 0.36, 0.56)), 0.62 * soft(e(-0.12, 0.16, 0.52, 0.44), 0.5), 0.9 * soft(e(0.34, 0, 0.36, 0.74), 0.4), soft(e(0.74, -0.42, 0.24, 0.27), 0.5), ...[0, 1, 2, 3].map(i => 0.7 * soft(e(0.78 - 0.09 * i * i * 0.6, -0.06 + 0.24 * i, 0.15, 0.13), 0.7))); }
  if (kind === 1) return top(soft(e(0.1, 0, 0.84, 0.56)), 0.75 * soft(e(-0.22, -0.78, 0.34, 0.17), 0.6), 0.75 * soft(e(-0.22, 0.78, 0.34, 0.17), 0.6));
  if (kind === 2) return top(0.9 * soft(e(-0.08, 0, 0.88, 0.9), 0.2), ...[-1, 0, 1].map(i => soft(e(0.76 - 0.14 * i * i, 0.42 * i, 0.2, 0.2), 0.7)));
  if (kind === 3) return top(...[-0.75, 0, 0.75].map(a => { const c = Math.cos(a), s = Math.sin(a), u = (x + 0.45) * c + y * s, v = -(x + 0.45) * s + y * c; return soft(Math.hypot((u - 0.62) / 0.7, v / 0.13), 0.7); }), 0.8 * soft(e(-0.62, 0, 0.3, 0.14), 0.7));
  if (kind === 4) return top(soft(e(0, -0.46, 0.94, 0.38), 0.4), soft(e(0, 0.46, 0.94, 0.38), 0.4));
  return top(soft(e(-0.3, 0, 0.5, 0.6), 0.5), ...[-1, -0.35, 0.35, 1].map(i => soft(e(0.52 - 0.18 * i * i, 0.6 * i, 0.27, 0.19), 0.6))); };
