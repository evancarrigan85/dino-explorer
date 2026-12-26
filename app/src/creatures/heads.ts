// The heads of those who walk along, in the round windows of the button and the sheet (Walkers.tsx, “Who's coming?”): the walker's own body, seen near. It comes with what makes a family's page live (alive.ts); the page keeps the
// round place for each from the first, of the same size, so that nothing moves when they arrive (docs/SMOOTH.md).
import type { Sheet } from './draw';
import { draw } from './index';
import { askFor, hash, join, moverFor, solidOf, type One } from './crowd';
import { lean } from '../engine/ease';
import { wake } from '../engine/pace';
import { BODIES, bonesOf, skullAt } from './body/plans';
import { pose3 } from './body/pose';
import { owe, type DogId, type KidId } from './walkers';

type Who = KidId | DogId;
/** the same walker in the same colours: a sheet's id says only what shape it is (look.ts), so a shirt changed must not bring back the head in the old one */
const same = (who: Who, s: Sheet) => [who, s.id, s.tone, s.mark, s.hide, s.child?.key].join();
/** which way each of them looks in its little picture, so that five in a row are five people and not a pattern */
const FACING: Record<Who, number> = { big: 1.0, middle: 2.1, little: 1.45, stuart: 0.75, declan: 2.45 };
const LAST = new Map<string, HTMLCanvasElement>();   // (the last head drawn of each look, so that the sheet opens with the faces already in it)
/** a head on this canvas, `px` wide. It breathes, blinks and glances about; it holds still for people who ask for less motion, and on a device that is hard put to it (engine/ease.ts), whose strength goes to the big picture. The last picture stays till the next is ready. What comes back stops it */
export function headOf(c: HTMLCanvasElement, s: Sheet, who: Who, px: number): () => void { const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), N = Math.round(px * dpr), body = solidOf(s), b = body && BODIES[body.id], seed = hash(who.length, who.charCodeAt(0), who.charCodeAt(1)) * 40, dog = who === 'stuart' || who === 'declan'; if (c.width !== N) { c.width = N; c.height = N; const k = LAST.get(same(who, s)); if (k) g.drawImage(k, 0, 0, N, N); }
    if (!body || !b) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, px, px); const k = dog ? 1 : 4.4; g.translate(px / 2, 0); g.scale(k, k); draw(g, s, { x: -px / 2, y: dog ? 0 : px * 0.02, w: px, h: px, t: 2, still: true, bare: true }); c.dataset.drawn = 'true'; return () => {}; }
    const m = moverFor(body, seed), hat = s.child?.hat && s.child.hat !== 'none', S = px * (dog ? 0.54 : hat ? 0.47 : 0.58) / b.K, at = skullAt(b)(dog ? 0.3 : -0.04, dog ? 0.22 : 0.3), i = bonesOf(b).indexOf('head') * 12; let last = -1, seen = true, done = false, X = 0, Y = 0;
    const me: One = { still, awake: () => seen && !((still || lean()) && done), due: now => { const f = Math.floor(now * 10 / 1000); if (!me.awake() || f === last) return false; last = f; return true; },
      ask: now => { const t = still ? 2 : now / 1000, a = askFor(s, body, { t, S, still, go: 0, dist: 0, u: -1, n: 0, seed, m, sits: 0, scene: false }), Q = { ...a.N, ...(still ? {} : { look: 0.5 * Math.sin(t * 0.41 + seed) * Math.max(0, Math.sin(t * 0.13 + seed * 2)) }) }, V = { ...a.V, h: FACING[who], up: 0.985, flat: 0.17, sun: [-0.45, 0.5] as [number, number] }, M = pose3(b, { ...Q, look: 0 }), [x, y, z] = [0, 1, 2].map(r => (M[i + r * 4] * at[0] + M[i + r * 4 + 1] * at[1] + M[i + r * 4 + 2] * at[2] + M[i + r * 4 + 3]) * S), ch = Math.cos(V.h), sh = Math.sin(V.h); X = px / 2 - (x * ch - z * sh); Y = px * (dog ? 0.42 : hat ? 0.50 : 0.44) - ((x * sh + z * ch) * V.flat - y * V.up); return { ...a, N: Q, V, lit: dog ? 1.25 : 1.5, ink: 0.7, view: [-X - 2, -Y - 2, px - X + 2, px - Y + 2] }; },
      show: q => { if (!q || !q.body[2]) return; const [a, d, w, h, x, y, W, H] = q.body; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, px, px); g.drawImage(q.cv, a, d, w, h, X + x, Y + y, W, H); done = true; c.dataset.drawn = 'true'; paid(); const k = LAST.get(same(who, s)); if (!k || k === c || k.width <= N || !k.isConnected) LAST.set(same(who, s), c); } };
    const paid = owe(me), leave = join(me), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (!seen) paid(); wake(); }); io.observe(c); wake(); return () => { paid(); leave(); io.disconnect(); }; }
