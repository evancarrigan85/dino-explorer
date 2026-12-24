// The steps of the animals, as rows of numbers. What they decide is worked out ten times a second (diorama/behave.ts); here a whole crowd's step is laid in one row, to go from the worker to the page for nothing, and a moment between two
// steps is read out of the two. No page and no chip in it, so app/scripts/core.mjs can hold it to the animals themselves.
import type { Pose } from '../diorama/scene';

export const DT = 0.1;
/** read between two steps; which of them an animal has at all is a bit each in `mask` */
const NUM = ['x', 'y', 'h', 'phase', 'alt', 'gait', 'feed', 'alert', 'lie', 'brace', 'run', 'gape', 'hurt', 'nose', 'call', 'turned', 'flick', 'hit', 'jolt', 'shake', 'busy'] as const;
/** words, by their number in a list both sides keep */
const WORDS = ['doing', 'whom', 'act', 'want', 'meal', 'what'] as const;
const N = NUM.length, SAW = 16;   // (from `flick` on they run up and begin again: between the end and the beginning is nothing to be read)
/** numbers to an animal: those, the mask, the switches, the words, a body’s three, the ground under it and the water it stands in */
export const SIZE = N + 2 + WORDS.length + 3 + 2, MASK = N, FLAG = N + 1, WORD = N + 2, DEAD = WORD + WORDS.length, LAND = DEAD + 3;
/** which of them count or name something, and must come through whole (first.ts): the mask, the switches, the words */
export const WHOLE = [MASK, FLAG, ...WORDS.map((_, i) => WORD + i)];
export class Words { list: (string | null)[] = [null]; private at = new Map<string | null, number>([[null, 0]]); to(s: string | null): number { let n = this.at.get(s); if (n === undefined) this.at.set(s, n = this.list.push(s) - 1); return n; } add(more: (string | null)[]) { for (const s of more) this.to(s); } }

export function write(p: Pose, to: Float32Array, o: number, W: Words, z: number, wade: number) { let m = 0; for (let i = 0; i < N; i++) { const v = p[NUM[i]]; if (v !== undefined) { m |= 1 << i; to[o + i] = v; } else to[o + i] = 0; } to[o + MASK] = m;
  let words = 0; WORDS.forEach((k, i) => { const s = p[k]; if (s !== undefined) { words |= 1 << i; to[o + WORD + i] = W.to(s); } else to[o + WORD + i] = 0; }); to[o + FLAG] = (p.still ? 1 : 0) | (p.rest ? 2 : 0) | (p.dead ? 4 : 0) | (p.holds ? 8 : 0) | words << 4;
  to[o + DEAD] = p.dead?.k ?? 0; to[o + DEAD + 1] = p.dead?.fall ?? 0; to[o + DEAD + 2] = p.dead?.old ?? 0; to[o + LAND] = z; to[o + LAND + 1] = wade; }
const TAU = Math.PI * 2, swing = (a: number, b: number, f: number) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return a + d * f; };
/** the moment `f` (0 to 1) of the way from one step to the next */
export function read(A: Float32Array, a: number, B: Float32Array, b: number, f: number, W: Words): Pose { const p = {} as Record<string, unknown>, m = A[a + MASK] | B[b + MASK], g = A[a + FLAG];
  for (let i = 0; i < N; i++) if (m & 1 << i) { const u = A[a + i], v = B[b + i]; p[NUM[i]] = i === 2 ? swing(u, v, f) : i >= SAW && Math.abs(v - u) > 0.5 ? u : u + (v - u) * f; }
  for (let i = 0; i < WORDS.length; i++) if (g >> 4 & 1 << i) p[WORDS[i]] = W.list[A[a + WORD + i]]; p.still = !!(g & 1); p.rest = !!(g & 2); if (g & 8) p.holds = true;
  if (g & 4 || B[b + FLAG] & 4) { const was = g & 4 ? f : 1, at = (k: number) => A[a + DEAD + k] * (1 - was) + B[b + DEAD + k] * was; p.dead = { k: at(0), fall: g & 4 ? at(1) : B[b + DEAD + 1] * f, old: at(2) }; } return p as unknown as Pose; }
export const between = (A: Float32Array, a: number, B: Float32Array, b: number, f: number, k: number) => A[a + k] + (B[b + k] - A[a + k]) * f;
