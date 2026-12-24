// The animals choose for themselves here, beside the page and not on it (diorama/behave.ts; asked by crowd.ts). A step takes a millisecond or two, and now and then thirty; on the page that was the stutter one saw. It works a second or so ahead
// of the clock. When the reader is one of the animals (diorama/you.ts) it keeps only a step or two ahead, so that the animal goes where the hand says.
import { breathe } from '../engine/pace';
import { fit, lay, pose, type Cast, type Lay, type Scene, type Walk } from '../diorama/scene';
import type { You } from '../diorama/you';
import { DT, SIZE, Words, write } from './steps';

export type Ask = { scene: Scene } | { from: number; to: number; run: number } | { be: number; t: number; run: number } | { leave: true } | { hand: 'sprint' | 'rest' | 'stand' | 'pounce' | 'another' | 'push' | 'tap'; with: unknown[] };
/** a walk as plain numbers: the page makes its own out of it. `own`: what this one has that its page in the cast says otherwise (its size, its group’s home) */
export type Plain = Omit<Walk, 'c' | 'ok' | 'land' | 'minds' | 'sea' | 'day'> & { row: number; own: Partial<Cast> };
const apart = (c: Cast, page: Cast) => Object.fromEntries([...new Set([...Object.keys(c), ...Object.keys(page)])].filter(k => c[k as keyof Cast] !== page[k as keyof Cast]).map(k => [k, c[k as keyof Cast]]));
export type Answer = { walks: Plain[]; walkers: number[] } | { run: number; from: number; n: number; rows: Float32Array; words: (string | null)[]; told: ReturnType<You['told']> | null; near: { food: [number, number] | null; water: [number, number] | null } | null };
const send = (m: Answer, t: Transferable[] = []) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, t);
let L: Lay | null = null, W: Walk[] = [], M: Walk[] = [], you: You | null = null, want = { from: 0, to: -1, run: 0 }, at = 0, busy = false, beat = 0; const said = new Words(); let told = 1;
async function work() { if (busy || !L) return; busy = true; const G = L.solid; while (at <= want.to) { const run = want.run, from = at, n = Math.min(you ? 1 : 5, want.to - at + 1), rows = new Float32Array(n * M.length * SIZE);
    for (let s = 0; s < n; s++, at++) { const t = at * DT; M.forEach((w, i) => { const p = pose(w, t), z = G ? G.z(p.x, p.y) : 0; write(p, rows, (s * M.length + i) * SIZE, said, z, Math.max(0, -z)); }); }
    const words = said.list.slice(told); told = said.list.length; send({ run, from, n, rows, words, told: you ? you.told() : null, near: you && beat++ % 8 === 0 ? { food: you.nearest('food'), water: you.nearest('water') } : null }, [rows.buffer]); await breathe(); } busy = false; }
onmessage = (e: MessageEvent<Ask>) => { const q = e.data;
  if ('scene' in q) { L = lay(q.scene); W = fit(L); M = W.filter(w => w.minds); send({ walks: W.map(w => ({ k: w.k, i: w.i, cx: w.cx, cy: w.cy, a: w.a, b: w.b, tilt: w.tilt, period: w.period, round: w.round, t0: w.t0, alt: w.alt, still: w.still, lie: w.lie, at: w.at, row: M.indexOf(w), own: apart(w.c, L!.scene.cast[w.i % L!.scene.cast.length]) })), walkers: M[0]?.minds!.walkers || [] }); return; }
  if ('from' in q) { if (q.run !== want.run) at = q.from; want = q; }
  else if ('be' in q) { const w = M[q.be]; you = w.minds!.be(w.at!, q.t); want = { from: 0, to: -1, run: q.run }; at = Math.floor(q.t / DT + 1e-6); beat = 0; return; }
  else if ('leave' in q) { M[0]?.minds!.leave(); you = null; }
  else if (you) { const y = you as unknown as Record<string, (...a: unknown[]) => void>; y[q.hand](...q.with); }
  void work(); };
