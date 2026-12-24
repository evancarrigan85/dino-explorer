// What each animal is doing with its body at this moment. behave.ts says where it goes and what it is about, ten times a second and beside the page; here that becomes steps, a turn of the head, a breath: the same movers and the same poses
// as everywhere else (creatures/body), written as one row of numbers for the chip. Nothing here draws.
// A row is ROW points of four numbers: where it stands and how long it is; which way it faces and how it is squeezed (camera.ts); lids, paleness, how far it is opened, a wound; the line, the ground, its tone, how wet; what is soft (eight), what
// swells (four), and then its bones, three each, in the order the baked file gives them, both sides of a pair together (so the half that is drawn in the mirror finds its own bones).
import { Mover } from '../../creatures/body/mover';
import { lidOf } from '../../creatures/body/paint';
import { pose3, restOn, type Now } from '../../creatures/body/pose';
import { SOFTLY, softNow } from '../../creatures/body/soft';
import { poseSwim, type Stroke } from '../../creatures/body/swim';
import { strideM } from '../../creatures';
import { beat } from '../../diorama/flight';
import { hash, type Pose } from '../../diorama/scene';
import { SWIMS, turned, WALKS } from '../camera';
import type { Near } from '../types';
import type { Kind } from './kinds';

export const ROW = 116, BONES = 25;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = (u: number) => { const x = cl(u); return x * x * (3 - 2 * x); }, BITE = 1.5, TOSS = 1.3, BACK = 2.4;
/** the order the bones lie in: first those in the middle, then the pairs, the right one before the left. `mid`: how many are in the middle */
export function slots(flip: number[]): { order: number[]; mid: number; slot: number[] } { const order = flip.map((_, i) => i).filter(i => flip[i] === i), mid = order.length; flip.forEach((j, i) => { if (j > i) order.push(i, j); }); const slot: number[] = []; order.forEach((b, i) => { slot[b] = i; }); return { order, mid, slot }; }
/** how a kind stands in its baked box: the lowest and the highest of it, shares of its length */
export interface Stands { low: number; high: number; order: number[] }

/** one animal, for as long as the scene is open */
export class Mind { readonly row = new Float32Array(ROW * 4); /** when it was last worked out */ t = NaN; private m: Mover | null = null; private M: Float32Array | undefined; private h = 0; private doing = ''; private bite = -9; private toss = -9; private seed: number;
  constructor(private i: number, private n: number, readonly k: Kind, private s: Stands) { this.seed = hash(i, n, 5) * 40; }
  /** one step along its way */
  private step(a: Near, p: Pose, h: number, X: number, Y: number, t: number, first: boolean) { const { k } = this; if (!k.walks) return; const to = turned(h, WALKS.flat), z = Y / WALKS.flat; if (first || !this.m) { this.m = new Mover(k.b, a.who.c.len_m, this.i * 7 + this.n); this.m.phase = p.phase; this.h = to; this.doing = ''; this.bite = this.toss = -9; this.m.to(X, z, to, 0, to); this.t = t; return; }
    const dt = t - this.t; if (dt <= 0) return; const turn = wrap(to - this.h), quick = (1.1 + 2.2 * (p.run || 0)) * cl(5 / (a.who.c.len_m + 2), 0.55, 2); this.h += Math.sign(turn) * Math.min(Math.abs(turn) * (1 - Math.exp(-dt / 0.22)), quick * dt); this.m.to(X, z, this.h, dt, this.h + turn); this.t = t;
    if ((p.doing || '') !== this.doing) { this.doing = p.doing || ''; if (this.doing === 'strike') this.bite = t; if (this.doing === 'butt') this.toss = t; } else if (this.doing === 'butt' && t - this.toss > TOSS * 1.15) this.toss = t; }
  /** where it was. One that remembers says so; one that does not is taken to have come straight on */
  private ago(a: Near, t: number, u: number, rot: number): [Pose, number, number, number] { const q = a.was(u); if (q) { const [X, Y] = a.put(q); return [q, rot - q.h, X, Y]; } const s = (t - u) * (a.p.gait || 0) * 0.75 * Math.pow(Math.max(0.4, a.who.c.len_m), 0.22); return [{ ...a.p, phase: a.p.phase - s / strideM(a.who.c) }, a.h, a.X - Math.cos(a.h) * s, a.Y - Math.sin(a.h) * s]; }
  /** `fresh`: the clock has jumped, or this very moment is asked for: its last steps are walked again, so that a moment looks the same however it was come to */
  set(a: Near, t: number, fresh: boolean, wind: number, rot: number) { const { k, row: R, s } = this, { p } = a, c = a.who.c, len = c.len_m, dead = p.dead; let N: Now & Stroke, h: number, low = WALKS, Z = a.Z, mid = 0;
    if (k.walks && dead) { const f = soft(dead.fall), to = Math.cos(a.h) < 0 ? Math.PI : 0, h0 = turned(a.h, WALKS.flat); N = { t: 1.3, still: true, go: 0, fallen: f, side: to ? 1 : -1, lie: 0.3 * f, gape: 0.35 * f }; h = h0 + wrap(to - h0) * f; mid = (k.b.spine[k.b.hip][0] + k.b.spine[k.b.neck][0]) / 2 * f; this.t = NaN; }
    else if (k.walks) { if (fresh || !(t - this.t <= 0.6 && t >= this.t)) { for (let i = 0; i <= 24; i++) { const u = Math.max(0, t - BACK + i * 0.1); if (i === 24) this.step(a, p, a.h, a.X, a.Y, t, false); else { const [q, g, X, Y] = this.ago(a, t, u, rot); this.step(a, q, g, X, Y, u, !i); } } } else this.step(a, p, a.h, a.X, a.Y, t, false);
      const sip = p.act === 'drink', feed = p.feed || 0, jolt = Math.sin(Math.PI * (p.jolt || 0)), bite = (t - this.bite) / BITE, toss = (t - this.toss) / TOSS, { seed } = this; h = this.h;
      N = this.m!.now(t, { seed, busy: p.busy, what: p.what, feed: sip ? 0 : feed, high: p.act === 'browse', drink: sip ? feed : 0, alert: Math.max(p.alert || 0, jolt), lie: p.lie, brace: Math.max(p.brace || 0, jolt * 0.7), gape: p.gape, hurt: p.hurt, nose: p.nose, hit: p.hit, flick: p.flick, strike: bite >= 0 && bite < 1 ? bite : 0, toss: toss >= 0 && toss < 1 ? toss : 0, call: p.call, shake: p.shake, look: p.turned != null ? p.turned : p.doing === 'watch' ? 0 : (p.alert || 0) * 0.8 * Math.sin(t * 0.5 + seed) }); }
    else { low = SWIMS; const was = this.ago(a, t, Math.max(0, t - 0.8), rot), turn = wrap(a.h - was[1]) / 0.8, { n: q, seed } = this; h = turned(a.h, low.flat); this.t = t;
      if (k.wings) { Z += p.alt; N = { t, go: 0.5, phase: t * 0.2 + q, seed, wing: beat(k.plan.fly!, t, seed, len), lean: cl(turn * 1.3, -0.6, 0.6) }; }
      else { const dry = c.zone !== 'water', go = dry ? 0 : Math.max(0.35, Math.min(1, p.gait || 0.6)); Z += len * low.up * (dry ? -s.low : -s.high * 0.55) - (dry ? 0 : (p.deep || 0) * 0.6); N = { t, seed, go, phase: dry ? 0.1 + 0.1 * Math.sin(q * 3) : p.phase * 0.8 + q * 0.37, gape: (p.gape || 0) * 0.6, lag: dry ? 0 : cl(turn * 0.6, -0.8, 0.8), lean: dry ? 0 : cl(turn * 0.3, -0.35, 0.35) }; } }
    const M = this.M = k.walks ? pose3(k.b, N, this.M) : poseSwim(k.b, N), gust = dead ? 0 : wind * (0.55 + 0.45 * Math.sin(t * 0.9 + a.X * 0.11)), q = softNow(k.b, gust > 0.02 ? { ...N, wind: { x: 0.94, z: 0.34, gust: Math.min(0.19, gust * 0.19) } } : N, M), ch = Math.cos(h), sh = Math.sin(h);
    R[0] = a.X - ch * mid * len; R[1] = a.Y - sh * mid * len * low.flat; R[2] = Z; R[3] = len; R[4] = ch; R[5] = sh; R[6] = low.flat; R[7] = low.up; R[8] = dead ? soft(dead.fall) : lidOf(k.sheet, k.b, N); R[9] = dead ? 0.34 * soft(dead.fall) + 0.42 * dead.old : 0; R[10] = dead ? soft(dead.k) : 0; R[11] = p.hurt || 0; R[13] = a.Z; R[14] = 0.94 + 0.12 * hash(this.i, this.n, 21); R[15] = hash(this.i, this.n, 22) - 0.5;
    SOFTLY.forEach((n, i) => { for (let j = 0; j < 4; j++) R[16 + i * 4 + j] = q[n][j]; }); if (dead) R.fill(0, 16, 48); s.order.forEach((b, i) => { R[48 + i] = q.swell[b] || 0; const o = (BONES + i * 3) * 4; for (let j = 0; j < 12; j++) R[o + j] = M[b * 12 + j]; }); }
  /** only where it is: for one so small that its steps are worked out every other time */
  move(a: Near) { if (a.p.dead || !this.k.walks) return; this.row[0] = a.X; this.row[1] = a.Y; this.row[2] = this.row[13] = a.Z; } }
/** how high its back is when it lies: a body that has fallen */
export const lies = (k: Kind) => k.walks ? restOn(k.b) : 0;
