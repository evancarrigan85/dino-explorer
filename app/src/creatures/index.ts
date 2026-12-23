// Draw a creature in a box, standing on its floor and filling its width, or at a scale given (px a metre) for a lineup at true size.
import type { Sheet } from './draw';
import { theropod } from './theropod';
import { quad, quadReach, swimmer, swimReach, serpent, serpentReach } from './beasts';
import { upright, uprightReach } from './upright';
import { fish, fishReach, seaturtle, seaturtleReach } from './fish';
import { whale, whaleReach } from './whale';
import { CAST, DRAWN } from './cast';
import { SHEETS } from './sheets';
import { strideOf as stepOf } from './gait';
import { RIGS } from './rigs';
import { rigged, rigReach, rigStride } from './rig';
export { SHEETS } from './sheets';
export { CAST, DRAWN } from './cast';
export const ALL = new Map([...SHEETS, ...CAST].map(s => [s.id, s]));
export const castSheet = (id: string): Sheet | undefined => ALL.get(id);
/** the sheet an animal of a scene is drawn from, if it has one */
export const drawnAs = (name: string): Sheet | undefined => ALL.get(DRAWN[name] || '');
/** the ground one of its strides covers, metres: from its sheet, else a rule of thumb */
export const strideM = (c: { name: string; len_m: number }) => { const s = drawnAs(c.name); return s ? strideOf(s) * c.len_m : Math.max(0.6, c.len_m * 0.45); };
export type { Sheet } from './draw';
const PLANS: Record<string, typeof theropod> = { theropod, quad, swimmer, serpent, upright, fish, shark: fish, seaturtle, whale };
const paint: typeof theropod = (c, s, x, y, S, L) => RIGS[s.id] ? rigged(c, s, RIGS[s.id], x, y, S, L) : PLANS[s.plan](c, s, x, y, S, L);   // (those with joints of their own: rigs.ts)
/** how far a creature reaches forward of its hip, behind it, and up: shares of its length */
export const reach = (s: Sheet): { f: number; b: number; up: number } => { if (RIGS[s.id]) return rigReach(RIGS[s.id]); if (s.plan === 'upright') return uprightReach(s); if (s.plan === 'quad') return quadReach(s); if (s.plan === 'swimmer') return swimReach(s); if (s.plan === 'whale') return whaleReach(s); if (s.plan === 'fish' || s.plan === 'shark') return fishReach(s); if (s.plan === 'seaturtle') return seaturtleReach(s); if (s.plan === 'serpent') return serpentReach(s); const nu = s.neckUp ?? 0.75, neck = s.neck ?? 0.12, H = s.nest ? 0.36 : s.hip, w = [s.bow ?? 0, (s.bow ?? 0) + (s.act ?? 0)], nx = (s.body ?? 0.2) + neck * Math.cos(nu), ny = neck * Math.sin(nu) + 0.02, b = (s.tail ?? 0.52) + (s.fan ?? 0) * (s.streamer ? 1.7 : 0.9), K = s.skull * (s.deep ?? 0.5) * (s.crest ? 1.6 : 0.8) + 0.05, tl = b;
  // (the head and the tail's tip, wherever the gesture carries them)
  const f = Math.max(...w.map(a => nx * Math.cos(a) + ny * Math.sin(a) + s.skull * Math.max(0.55, 0.9 * Math.cos(a * 0.8 + (s.tip ?? 0))))), up = Math.max(...w.map(a => Math.max(H * 1.05 - nx * Math.sin(a) + ny * Math.cos(a) + K - 0.02, H + tl * Math.sin(a) + (s.tailUp ?? 0.02) + 0.03 + (s.fan ?? 0) * (s.tailUp ? 0.9 : 0.3), H * 1.05 + 0.1 + (s.sail ?? 0))));
  return { f, b, up }; };
/** pixels to one length of the animal, in a box */
export const scaleIn = (s: Sheet, w: number, h: number, ppm?: number) => { const R = reach(s); return ppm ? ppm * s.len : Math.min(w * 0.9 / (R.f + R.b), h * 0.84 / R.up); };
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
