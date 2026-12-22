// Draw a creature in a box, standing on its floor and filling its width, or at a scale given (px a metre) for a lineup at true size.
import type { Sheet } from './draw';
import { theropod } from './theropod';
import { quad, quadReach, swimmer, swimReach, serpent, serpentReach } from './beasts';
export { SHEETS } from './sheets';
export type { Sheet } from './draw';
const PLANS: Record<string, typeof theropod> = { theropod, quad, swimmer, serpent };
/** how far a creature reaches forward of its hip, behind it, and up: shares of its length */
export const reach = (s: Sheet): { f: number; b: number; up: number } => { if (s.plan === 'quad') return quadReach(s); if (s.plan === 'swimmer') return swimReach(s); if (s.plan === 'serpent') return serpentReach(s); const f = (s.body ?? 0.2) + (s.neck ?? 0.12) * Math.cos(s.neckUp ?? 0.75) + s.skull * 0.9, b = (s.tail ?? 0.52) + (s.fan ?? 0) * (s.streamer ? 1.7 : 0.9); return { f, b, up: s.hip * 1.05 + (s.neck ?? 0.12) * Math.sin(s.neckUp ?? 0.75) + s.skull * (s.deep ?? 0.5) * (s.crest ? 1.6 : 0.8) + 0.05 + (s.sail ? Math.max(0, s.sail - 0.06) : 0) }; };
export function draw(c: CanvasRenderingContext2D, s: Sheet, o: { x: number; y: number; w: number; h: number; t: number; still?: boolean; ppm?: number }) {
  const R = reach(s), pad = 0.05, S = o.ppm ? o.ppm * s.len : Math.min(o.w * (1 - pad * 2) / (R.f + R.b), o.h * 0.84 / R.up), x = o.x + (o.w - (R.f + R.b) * S) / 2 + R.b * S, y = s.plan === 'swimmer' && !o.ppm ? o.y + o.h * 0.48 + R.up * S / 2 : o.y + o.h * (o.ppm ? 0.95 : 0.9);
  if (s.plan !== 'swimmer' && !(s.plan === 'serpent' && !s.coils)) { c.save(); c.fillStyle = 'rgba(40,26,20,.22)'; c.beginPath(); const m = s.plan === 'theropod' ? 0.02 : (R.f - R.b) / 2, w = s.plan === 'theropod' ? 0.27 : s.plan === 'quad' ? (s.body ?? 0.3) * 0.5 + (s.girth ?? 0.09) * 1.6 : (R.f + R.b) * 0.46; c.ellipse(x + S * (s.plan === 'quad' ? (s.body ?? 0.3) / 2 : m), y + S * 0.004, S * w, S * (s.plan === 'theropod' ? 0.022 : w * 0.085), 0, 0, 7); c.fill(); c.restore(); }
  PLANS[s.plan](c, s, x, y, S, { t: o.t, still: o.still });
}
