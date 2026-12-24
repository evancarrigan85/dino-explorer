// The animals choose for themselves here, beside the page and not on it (diorama/behave.ts; asked by crowd.ts). A step takes a millisecond or two, and now and then thirty; on the page that was the stutter one saw. It works a second or so ahead
// of the clock. When the reader is one of the animals (diorama/you.ts) it keeps only a step or two ahead, so that the animal goes where the hand says.
import { breathe } from '../engine/pace';
import { fit, lay, type Lay, type Scene, type Walk } from '../diorama/scene';
import type { You } from '../diorama/you';
import { plain, stepsOf, type Plain } from './first';
import { DT, Words } from './steps';

export type Ask = { scene: Scene } | { from: number; to: number; run: number } | { be: number; t: number; run: number } | { leave: true } | { hand: 'sprint' | 'rest' | 'stand' | 'pounce' | 'another' | 'push' | 'tap'; with: unknown[] };
export type Answer = { walks: Plain[]; walkers: number[] } | { run: number; from: number; n: number; rows: Float32Array; words: (string | null)[]; told: ReturnType<You['told']> | null; near: { food: [number, number] | null; water: [number, number] | null } | null };
const send = (m: Answer, t: Transferable[] = []) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, t);
let L: Lay | null = null, W: Walk[] = [], M: Walk[] = [], you: You | null = null, want = { from: 0, to: -1, run: 0 }, at = 0, busy = false, beat = 0; const said = new Words(); let told = 1;
async function work() { if (busy || !L) return; busy = true; while (at <= want.to) { const run = want.run, from = at, n = Math.min(you ? 1 : 5, want.to - at + 1), rows = stepsOf(L, M, from, n, said); at += n;
    const words = said.list.slice(told); told = said.list.length; send({ run, from, n, rows, words, told: you ? you.told() : null, near: you && beat++ % 8 === 0 ? { food: you.nearest('food'), water: you.nearest('water') } : null }, [rows.buffer]); await breathe(); } busy = false; }
onmessage = (e: MessageEvent<Ask>) => { const q = e.data;
  if ('scene' in q) { L = lay(q.scene); W = fit(L); M = W.filter(w => w.minds); send({ walks: plain(W, M, L.scene), walkers: M[0]?.minds!.walkers || [] }); return; }
  if ('from' in q) { if (q.run !== want.run) at = q.from; want = q; }
  else if ('be' in q) { const w = M[q.be]; you = w.minds!.be(w.at!, q.t); want = { from: 0, to: -1, run: q.run }; at = Math.floor(q.t / DT + 1e-6); beat = 0; return; }
  else if ('leave' in q) { M[0]?.minds!.leave(); you = null; }
  else if (you) { const y = you as unknown as Record<string, (...a: unknown[]) => void>; y[q.hand](...q.with); }
  void work(); };
