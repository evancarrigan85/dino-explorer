// What stands behind a scene seen from the side (sky, water, floor, cliff) is painted from many thousands of strokes, once for a view. When the view moves it used to be painted again for every
// step of the finger. A moving picture has it painted a little larger than the screen instead, and slid; pinched, it is stretched, and painted again when the hand rests.
import type { View } from './draw';
import { at } from './side';
/** many soft dots of one colour: in a still picture each by itself, in a moving one gathered into five strengths, five fills where there were hundreds. `u` 0 to 1 is how strong, from `lo` to `hi` */
export function dots(c: CanvasRenderingContext2D, live: boolean, lo: number, hi: number) { const B: (Path2D | undefined)[] = []; return { dot(x: number, y: number, r: number, u: number) { if (!live) { c.globalAlpha = lo + (hi - lo) * u; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); return; } const p = B[Math.min(4, Math.floor(u * 5))] ||= new Path2D(); p.moveTo(x + r, y); p.arc(x, y, r, 0, 6.2832); }, done() { B.forEach((p, i) => { if (!p) return; c.globalAlpha = lo + (hi - lo) * (i + 0.5) / 5; c.fill(p); }); c.globalAlpha = 1; } }; }
const EDGE = 80; let kept: View | null = null, of: unknown = null, ppm = 0, changed = -1e9;
/** the view to paint the still things for: `v` itself for a still picture, else the larger one that holds it */
export function steady(v: View, scene: unknown, live: boolean): View { if (!live) return v; const now = performance.now(); if (of !== scene) { of = scene; kept = null; ppm = v.ppm; changed = -1e9; } if (ppm !== v.ppm) { ppm = v.ppm; changed = now; }
  const k = kept; if (k && k.dpr === v.dpr && k.w === v.w + 2 * EDGE && k.h === v.h + 2 * EDGE && (k.ppm === v.ppm || now - changed < 220)) { const z = v.ppm / k.ppm, [x, y] = at(v, k.cx, k.cy); if (z < 1.6 && Math.abs(x - v.w / 2) <= k.w * z / 2 - v.w / 2 && Math.abs(y - v.h / 2) <= k.h * z / 2 - v.h / 2) return k; }
  return kept = { ...v, w: v.w + 2 * EDGE, h: v.h + 2 * EDGE }; }
/** put a picture painted for the view `k` where it belongs in `v` */
export function put(c: CanvasRenderingContext2D, q: HTMLCanvasElement, v: View, k: View) { if (k === v) { c.drawImage(q, 0, 0, v.w, v.h); return; } const z = v.ppm / k.ppm, [x, y] = at(v, k.cx, k.cy), snap = (a: number) => Math.round(a * v.dpr) / v.dpr; c.drawImage(q, snap(x - k.w * z / 2), snap(y - k.h * z / 2), k.w * z, k.h * z); }
