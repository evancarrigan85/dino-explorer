// How a child is steered (docs/VISIT.md, “How it feels”). A wish, which way and how fast, becomes a heading and a speed; the feet are body/mover.ts's, as everywhere. It answers at the next step; it has weight all the same, for nobody turns
// on the spot at a run: the faster, the wider the turn, and whoever must turn right round slows down for it first. Everybody in the visit goes by this one law, the one you are and the ones their own natures move.
import type { KidId } from '../creatures/walkers';
/** metres a second: creeping, walking, running */
export const PACE: Record<KidId, { creep: number; walk: number; run: number }> = { little: { creep: 0.4, walk: 1.0, run: 2.2 }, middle: { creep: 0.45, walk: 1.2, run: 2.8 }, big: { creep: 0.5, walk: 1.3, run: 3.2 } };
/** which way (radians, as everywhere: 0 towards +x, growing towards us) and how fast, metres a second; `face`: how it wants to stand when it is not going anywhere */
export interface Wish { h: number; v: number }
export interface Going { x: number; z: number; h: number; v: number; /** how fast it is turning */ w: number }
/** metres a second, each second: off, and to a stop; how fast it turns, standing and running (radians a second); how soon a turn is under way, seconds */
export const LAW = { off: 8, stop: 11, turn: 10, bend: 6, soon: 0.045 };
export const wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; }, cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, u: number) => a + (b - a) * u, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** one step of `d` seconds. `top`: the fastest it can go; `law`: for a dog, who is quicker */
export function goes(g: Going, wish: Wish | null, face: number | null, d: number, top: number, law = LAW) { const to = wish ? wish.h : face, left = to === null ? 0 : wrap(to - g.h), fast = cl(g.v / top), most = mix(law.turn, law.bend, fast) * (wish ? 1 : 0.55), w = cl(left * 14, -most, most);
  g.w += (w - g.w) * (1 - Math.exp(-d / law.soon)); let by = g.w * d; if (to !== null && Math.abs(by) > Math.abs(left)) { by = left; g.w = left / d; if (Math.abs(left) < 1e-6) g.w = 0; } g.h = wrap(g.h + by);
  // (whoever has far to turn goes slowly till they have come round)
  const want = wish ? wish.v * Math.max(0, Math.cos(Math.min(Math.PI / 2, Math.abs(wrap(wish.h - g.h)) * 0.95))) : 0, a = want > g.v ? law.off : law.stop; g.v = want > g.v ? Math.min(want, g.v + a * d) : Math.max(want, g.v - a * d); return g; }
