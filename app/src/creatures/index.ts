// Draw a creature in a box, standing on its floor and filling its width, or at a scale given (px a metre) for a lineup at true size.
import type { Sheet } from './draw';
import { theropod } from './theropod';
import { quad, swimmer, serpent } from './beasts';
import { upright } from './upright';
import { fish, seaturtle } from './fish';
import { whale } from './whale';
import { reach, scaleIn } from './reach';
import { drawnAs } from './who';
export { reach, scaleIn } from './reach';
import { strideOf as stepOf } from './gait';
import { RIGS } from './rigs';
import { rigged, rigStride } from './rig';
export { ALL, CAST, castSheet, DRAWN, drawnAs, SHEETS } from './who';
/** the ground one of its strides covers, metres: from its sheet, else a rule of thumb */
export const strideM = (c: { name: string; len_m: number }) => { const s = drawnAs(c.name); return s ? strideOf(s) * c.len_m : Math.max(0.6, c.len_m * 0.45); };
export type { Sheet } from './draw';
const PLANS: Record<string, typeof theropod> = { theropod, quad, swimmer, serpent, upright, fish, shark: fish, seaturtle, whale };
const paint: typeof theropod = (c, s, x, y, S, L) => RIGS[s.id] ? rigged(c, s, RIGS[s.id], x, y, S, L) : PLANS[s.plan](c, s, x, y, S, L);   // (those with joints of their own: rigs.ts)
export function draw(c: CanvasRenderingContext2D, s: Sheet, o: { x: number; y: number; w: number; h: number; t: number; still?: boolean; ppm?: number; go?: number; phase?: number; dist?: number; nest?: number; bare?: boolean; seed?: number }) {
  const R = reach(s), S = scaleIn(s, o.w, o.h, o.ppm), x = o.x + (o.w - (R.f + R.b) * S) / 2 + R.b * S, y = s.plan === 'swimmer' && !o.ppm ? o.y + o.h * 0.48 + R.up * S / 2 : o.y + o.h * (o.ppm ? 0.95 : 0.9);
  if (!o.bare && s.plan !== 'swimmer' && s.plan !== 'serpent') { c.save(); c.fillStyle = 'rgba(40,26,20,.22)'; c.beginPath(); const m = s.plan === 'theropod' ? 0.02 : (R.f - R.b) / 2, w = s.plan === 'theropod' ? 0.27 : s.plan === 'quad' ? (s.body ?? 0.3) * 0.5 + (s.girth ?? 0.09) * 1.6 : (R.f + R.b) * 0.46; c.ellipse(x + S * (s.plan === 'quad' ? (s.body ?? 0.3) / 2 : m), y + S * 0.004, S * w, S * (s.plan === 'theropod' ? 0.022 : w * 0.085), 0, 0, 7); c.fill(); c.restore(); }
  paint(c, s, x, y, S, { t: o.t, still: o.still, go: o.still ? 0 : o.go, phase: o.phase, dist: o.dist, nest: o.nest, small: !!o.ppm });
}
export { walkAt, pace } from './gait';
export { carcass, canLie, type Dead } from './carcass';
export const strideOf = (s: Sheet) => RIGS[s.id] ? rigStride(s, RIGS[s.id]) : stepOf(s);
/** at a place and size of the caller's choosing (S: pixels to its length), with no ground or shadow */
export const drawAt = (c: CanvasRenderingContext2D, s: Sheet, x: number, y: number, S: number, L: Parameters<typeof theropod>[5]) => paint(c, s, x, y, S, L);
