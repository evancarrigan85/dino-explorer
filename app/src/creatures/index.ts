// Draw a creature in a box, standing on its floor and filling its width, or at a scale given (px a metre) for a lineup at true size.
import type { Sheet } from './draw';
import { theropod } from './theropod';
export { SHEETS } from './sheets';
export type { Sheet } from './draw';
const PLANS: Record<string, typeof theropod> = { theropod };
/** how far a creature reaches forward of its hip, behind it, and up: shares of its length */
export const reach = (s: Sheet) => { const f = (s.body ?? 0.2) + (s.neck ?? 0.12) * Math.cos(s.neckUp ?? 0.75) + s.skull * 0.9, b = (s.tail ?? 0.52) + (s.fan ?? 0) * (s.streamer ? 1.7 : 0.9); return { f, b, up: s.hip * 1.05 + (s.neck ?? 0.12) * Math.sin(s.neckUp ?? 0.75) + s.skull * (s.deep ?? 0.5) * (s.crest ? 1.6 : 0.8) + 0.05 }; };
export function draw(c: CanvasRenderingContext2D, s: Sheet, o: { x: number; y: number; w: number; h: number; t: number; still?: boolean; ppm?: number }) {
  const R = reach(s), pad = 0.05, S = o.ppm ? o.ppm * s.len : Math.min(o.w * (1 - pad * 2) / (R.f + R.b), o.h * 0.84 / R.up), x = o.x + (o.w - (R.f + R.b) * S) / 2 + R.b * S, y = o.y + o.h * (o.ppm ? 0.95 : 0.9);
  c.save(); c.fillStyle = 'rgba(40,26,20,.22)'; c.beginPath(); c.ellipse(x + S * 0.02, y + S * 0.004, S * 0.27, S * 0.022, 0, 0, 7); c.fill(); c.restore();
  PLANS[s.plan](c, s, x, y, S, { t: o.t, still: o.still });
}
