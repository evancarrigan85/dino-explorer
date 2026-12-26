// One part of an animal in a round window: its head, its side, its tail, or the whole of it on its way (docs/VISIT.md, “The thread”). The same body as in the large picture, standing still, so it is painted once. As a shadow until one has found
// out what there is to find out there: that is the page's own way with those one has not met yet (Notebook.tsx).
import type { Sheet } from './draw';
import { askFor, extent, join, moverFor, solidOf, type One } from './crowd';
import { wake } from '../engine/pace';
import { BODIES, bonesOf, skullAt, type Body } from './body/plans';
import { pose3, type Now } from './body/pose';
import { paintAll, type Ask } from './body/paint';
export type PartOf = 'side' | 'tail' | 'nose' | 'nose again' | 'ferns' | 'beside';
/** what of it is in the window: a place on the body, in shares of its length, or on its head; how it holds itself; from where one looks; and how many pixels its length has when the window is one pixel wide */
const LOOKS: Record<PartOf, { N?: Partial<Now>; h: number; at: 'head' | 'side' | 'tail' | 'all'; k: number }> = {
  nose: { h: 0.55, at: 'head', k: 0.40 }, 'nose again': { h: Math.PI - 0.95, at: 'head', k: 0.50 }, ferns: { h: 0.2, at: 'head', k: 0.36, N: { feed: 1 } }, side: { h: 0.12, at: 'side', k: 0.80 }, tail: { h: 0.35, at: 'tail', k: 0.92 }, beside: { h: 0.3, at: 'all', k: 0.88, N: { go: 1, phase: 0.12 } } };
/** those painted already: the same window is on the slip, on the card and in the notebook, and it must be there at once when it flies from the one to the other */
const HAVE = new Map<string, HTMLCanvasElement>();
/** draws it on this canvas, always `px` wide, however large it is shown. It stays; what comes back stops it, if it has not come yet */
export function partOf(c: HTMLCanvasElement, s: Sheet, part: PartOf, px = 76): () => void { const body = solidOf(s), b: Body | undefined = body ? BODIES[body.id] : undefined; if (!body || !b) return () => {}; const g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), n = Math.round(px * dpr), L = LOOKS[part], m = moverFor(body, 7); c.width = c.height = n; const key = s.id + part + n, had = HAVE.get(key); if (had) { g.drawImage(had, 0, 0); c.dataset.drawn = 'true'; return () => {}; } let done = false, X = 0, Y = 0;
  const ask = (): Ask => { const a0 = askFor(s, body, { t: 2, S: 100, still: true, go: 0, dist: 0, u: -1, n: 0, seed: 7, m, sits: 0, scene: false }), a: Ask = { ...a0, N: { ...a0.N, ...L.N, ...(L.N?.go ? { feet: undefined } : {}), still: true }, V: { ...a0.V, h: L.h, up: 0.985, flat: 0.2 } }, ch = Math.cos(L.h), sh = Math.sin(L.h), on = (x: number, y: number, z: number): [number, number] => [x * ch - z * sh, y * a.V.up - (x * sh + z * ch) * a.V.flat]; let S = 0, u = 0, v = 0; const hip = b.spine[b.hip], front = b.fore ? b.spine[b.neck] : b.spine[Math.min(b.spine.length - 1, b.hip + 1)];
    if (L.at === 'head') { const M = pose3(b, a.N), i = bonesOf(b).indexOf('head') * 12, q = skullAt(b)(part === 'nose again' ? 0.52 : 0.28, 0.12); [u, v] = on(...[0, 1, 2].map(r => M[i + r * 4] * q[0] + M[i + r * 4 + 1] * q[1] + M[i + r * 4 + 2] * q[2] + M[i + r * 4 + 3]) as [number, number, number]); S = px * L.k / b.K; }
    else if (L.at === 'all') { const e = extent(a) ?? { l: -0.5, r: 0.5, up: 0.4, low: 0 }; S = px * L.k / Math.max(e.r - e.l, (e.up - e.low) * 1.15); u = (e.l + e.r) / 2; v = (e.up + e.low) / 2; }
    else if (L.at === 'side') { const top = Math.max(hip[1] + hip[3], front[1] + front[3]); S = px * L.k / top; [u, v] = on((hip[0] + front[0]) / 2, top * 0.5, 0); }
    else { const end = b.spine[0], l = Math.max(0.12, hip[0] - end[0]); S = px * L.k / Math.max(l, 0.6 * hip[1]); [u, v] = on((end[0] + hip[0]) / 2, (end[1] + hip[1]) / 2, 0); }
    X = px / 2 - u * S; Y = px / 2 + v * S; return { ...a, S, lit: 1.25, view: [-X - 2, -Y - 2, px - X + 2, px - Y + 2] }; };
  const me: One = { still: true, awake: () => !done, due: () => !done, ask, show: q => { if (!q || !q.body[2]) return; const [x0, y0, w, h, x, y, W, H] = q.body; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, px, px); g.drawImage(q.cv, x0, y0, w, h, X + x, Y + y, W, H); done = true; c.dataset.drawn = 'true'; const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d')!.drawImage(c, 0, 0); if (HAVE.size > 11) HAVE.delete(HAVE.keys().next().value!); HAVE.set(key, k); } };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) me.show(paintAll([ask()], true, dpr)[0], 0); /* (for less motion nothing comes in later) */ if (done) return () => {}; const leave = join(me); wake(); return leave; }
