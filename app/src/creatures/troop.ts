// The bodies of those who play (docs/VISIT.md): a child, or a dog, who goes where it is told, on feet of its own, looks at what it is given to look at, and does small things with its arms and its whole body, each of them begun at a moment
// and over by itself. It is the same body as on a family's page (party.ts), without the scenes: who is told what, and by whom, is play/visit.ts's.
import type { Sheet } from './draw';
import { MIEN } from './body/child';
import { BODIES, type Body } from './body/plans';
import { Mover } from './body/mover';
import type { Hands, Heft, Now } from './body/pose';
import type { V3 } from './body/sculpt';
import { slow, Spring } from '../engine/spring';
import { CH, dogNow, turning, type Chan, type Doing, type Who } from './party';
import { DOG_LONG } from './dogs';
import type { DogId, KidId } from './walkers';

const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a: number, b: number, u: number) => a + (b - a) * u, wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const during = (u: number, a: number, b: number, s = 0.25, z = s) => sm(a, a + s, u) * (1 - sm(b - z, b, u)), arc = (u: number, a: number, b: number) => u <= a || u >= b ? 0 : 4 * (u - a) * (b - u) / ((b - a) * (b - a));
/** what a child can be seen to do, by itself: how long each lasts, seconds (99: until it is told to stop) */
export type Trick = 'wave' | 'call' | 'hop' | 'stamp' | 'wings' | 'hips' | 'tip' | 'point' | 'hand' | 'roll' | 'laugh' | 'knees' | 'pick' | 'knock' | 'brush' | 'bow';
export const LONG: Record<Trick, number> = { wave: 1.5, call: 1.3, hop: 1.0, stamp: 1.6, wings: 2.2, hips: 99, tip: 1.8, point: 2.2, hand: 99, roll: 1.7, laugh: 1.4, knees: 99, pick: 1.0, knock: 0.55, brush: 1.5, bow: 1.9 };
interface Does { what: Trick; at: number; /** where to, for a hand held out or a finger that points: in the land, metres */ to?: V3; /** the little one's way of doing it: not quite right */ copy?: boolean; end: number }
type Pose1 = { R?: V3; L?: V3; pR?: V3; pL?: V3; k: number; ch: Partial<Record<Chan, number>>; hop?: number; lift?: [number, number]; shrug?: number; face?: Now['face'] };
/** how small a way round itself each needs, metres */
export const ROOM: Record<Who, number> = { big: 0.2, middle: 0.18, little: 0.16, stuart: 0.14, declan: 0.3 };

export class One { x = 0; z = 0; h = 0; v = 0; w = 0; /** how high its feet stand over the ground (on a trunk; in the air) */ y = 0; readonly b: Body; readonly m: Mover; readonly seed: number; readonly room: number; readonly dog: DogId | null; /** of a child, shares of its height: how high its shoulder is when it holds out a hand, and how far from there its palm comes, leaning a little after it */ readonly sho: number; readonly span: number;
  /** down on its haunches; a dog's `doing`; what it looks at, in the land; how much it is enjoying itself, 0 to 1; and at how wide a stance it stands */
  low = false; /** off the ground: its feet go along with it */ air = false; gaze: V3 | null = null; glad = 0.3; wide = 0; doing: Doing = 'stand'; side: 1 | -1 = 1; /** a fern it carries: how long */ holds: { size: number } | null = null; private does: Does | null = null; private was: Doing = 'stand'; private since: [number, number] = [-9, -9]; private last: Doing | '' = ''; private ch: Record<Chan, Spring>; private look: Spring; private nod: Spring; private arms: [number, number] = [0, 0]; private at: { R: V3; L: V3; pR?: V3; pL?: V3 } | null = null; private heft: { H: Heft; t: number } | null = null; private still = 0;
  constructor(readonly id: Who, readonly s: Sheet, readonly L: number) { const b = this.b = BODIES[s.id], i = ['big', 'middle', 'little', 'stuart', 'declan'].indexOf(id), k = slow(b.hind.at[1] * L); this.dog = id === 'stuart' || id === 'declan' ? id : null; this.seed = 3 + i * 2.7; this.room = ROOM[id]; this.m = new Mover(b, L, this.seed); this.m.light = true; { const p = b.person, d = (a: V3, c: V3) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); this.sho = p ? p.sho[1] + 0.03 : 0; this.span = p ? (d(p.sho, p.elb) + d(p.elb, p.wri) + d(p.wri, p.tip) * 0.55) * 0.995 + 0.036 : 0; } this.wide = id === 'little' ? 0.6 : 0;
    this.ch = Object.fromEntries(Object.entries(CH).map(([n, [part, hz]]) => [n, new Spring(0, part, k, hz * 1.35 / k)])) as Record<Chan, Spring>; this.look = new Spring(0, 'head', k, 1.7 / k); this.nod = new Spring(0, 'head', k, 1.5 / k); }
  get kid() { return this.id as KidId; }
  /** put down here, as if it had always stood here */
  put(x: number, z: number, h: number) { this.x = x; this.z = z; this.h = h; this.v = this.w = 0; this.m.to(x, z, h, 0); for (let i = 0; i < 8; i++) this.m.to(x, z, h, 1 / 60); }
  /** begins one of its tricks at `t`; the one before gives way to it */
  do(what: Trick, t: number, o: { to?: V3; copy?: boolean; long?: number } = {}) { if (this.dog) return; this.does = { what, at: t, to: o.to, copy: o.copy, end: t + (o.long ?? LONG[what] * (o.copy ? 1.15 : 1)) }; }
  /** and lets it be */
  rest(t: number, only?: Trick) { if (this.does && (!only || this.does.what === only)) this.does.end = Math.min(this.does.end, t + 0.3); }
  busy(t: number): Trick | null { return this.does && t < this.does.end ? this.does.what : null; }
  aim(to: V3) { if (this.does) this.does.to = to; }
  /** whether it is on the move */
  get goes() { return this.v > 0.08; }
  /** in its own frame, shares of its height */
  private mine(p: V3): V3 { const c = Math.cos(this.h), s = Math.sin(this.h), x = p[0] - this.x, z = p[2] - this.z; return [(x * c + z * s) / this.L, (p[1] - this.y) / this.L, (-x * s + z * c) / this.L]; }
  /** the middle of its right palm, in the land (its height over the ground it stands on). (A hand that is held out is where it is held, down on the heels too; one that hangs goes down with its owner) */
  palm(): V3 { const R = this.at?.R ?? [0.1, 0.45, 0.12], c = Math.cos(this.h), s = Math.sin(this.h), L = this.L; return [this.x + (R[0] * c - R[2] * s) * L, this.y + (R[1] - 0.23 * this.ch.squat.y * (1 - cl(this.arms[0]))) * L, this.z + (R[0] * s + R[2] * c) * L]; }
  /** what is carried is carried upright before one, whatever the legs do */
  private carried(out: Pose1): Pose1 { if (!this.holds || out.R) return out; const p = this.b.person!; return { ...out, R: [0.17, p.sho[1] - 0.16, 0.10], pR: [0.6, 0.6, -0.2], k: out.L ? out.k : 1 }; }
  private trick(t: number): Pose1 { return this.carried(this.trick0(t)); }
  private trick0(t: number): Pose1 { const D = this.does, out: Pose1 = { k: 0, ch: {} }; if (!D) return out; const q = t - D.at, Z = D.end - D.at; if (q > Z + 0.05) { this.does = null; return out; } const K = !!D.copy, on = during(q, 0, Z, 0.2, 0.3), p = this.b.person!, sh = p.sho[1], hip = this.b.hind.at[1], both = (f: (side: 1 | -1) => V3, d?: (side: 1 | -1) => V3) => { out.R = f(1); out.L = f(-1); out.pR = d?.(1); out.pL = d?.(-1); }; out.k = on;
    const jump = (a: number, up: number, deep: number) => { const s = Math.sqrt(8 * up / 9.8); out.hop = (out.hop ?? 0) + up / this.L * arc(q, a, a + s); out.ch.squat = Math.max(out.ch.squat ?? 0, deep * during(q, a - 0.3, a + 0.04, 0.2, 0.1), deep * 0.55 * during(q, a + s - 0.03, a + s + 0.4, 0.09, 0.3)); };
    switch (D.what) {
      case 'wave': out.R = [0.07, sh + 0.27 + (K ? 0.04 : 0), 0.2 + 0.055 * Math.sin(q * 13)]; out.pR = [0.05, 1, 0.25 * Math.sin(q * 13)]; out.ch.cant = -0.05 * on; if (K) { out.L = [0.07, sh + 0.24, -0.22 - 0.05 * Math.sin(q * 11)]; out.pL = [0, 1, 0]; } out.face = { smile: 0.8 * on, oh: 0.25 * on }; break;
      case 'call': { const m = p.kid?.marks; both(side => m ? [m.x + 0.47 * m.K, m.chin + (m.mouth + 0.03) * m.K, side * 0.27 * m.K] /* (either side of the mouth, wherever this face has it) */ : [0.10, 0.83, side * 0.055], side => [0.5, 0.35, -side * 0.5]); out.ch.up = 0.35 * on; out.ch.stoop = -0.05 * on; out.face = { oh: 0.9 * during(q, 0.2, 1.1, 0.12), brow: 0.4 * on, smile: 0.35 }; break; }
      case 'hop': jump(0.28, K ? 0.02 : 0.11, K ? 0.9 : 0.5); both(side => [0.12, sh + (K ? 0.2 : 0.02), side * (K ? 0.22 : 0.26)]); out.ch.laugh = 0.45 * on; break;
      case 'stamp': { out.lift = [0, 0]; const one = (i: 0 | 1, a: number, y: number) => { out.lift![i] += y * arc(q, a, a + 0.36); out.ch.squat = Math.max(out.ch.squat ?? 0, 0.16 * during(q, a + 0.32, a + 0.54, 0.05, 0.14)); }; for (let i = 0; i < (K ? 4 : 3); i++) one((i % 2) as 0 | 1, 0.12 + i * (K ? 0.3 : 0.4), K ? 0.05 : 0.12); both(side => [0.05, sh - 0.12, side * 0.25]); out.ch.wide = 0.8; break; }
      case 'wings': both(side => [0.03, sh + (K ? 0.05 * side + 0.02 : 0.01) + 0.08 * Math.sin(t * 6), side * (this.id === 'little' ? 0.31 : 0.35)], side => [0, 0.05, side]); out.ch.wide = 0.7; out.ch.cant = on * (K ? 0.16 * Math.sin(q * 5) : 0.1 * Math.sin(q * 3.4)); out.ch.laugh = 0.3 * on; break;
      case 'hips': both(side => K ? [0.075, hip + 0.055, side * 0.075] : [0.012, hip + 0.065, side * 0.108], side => K ? [0.4, -0.2, -side] : [0.75, -0.25, -side * 0.6]); out.ch.wide = 0.4; out.ch.stoop = -0.03 * on; break;
      case 'tip': out.k = 0; out.ch.tip = on * (K ? -0.95 : 0.95); out.ch.cant = K ? 0.2 * on : 0.03; break;
      case 'knees': both(side => [0.2, 0.33, side * 0.1]); out.k = on * 0.8; out.ch.stoop = 0.35 * on; break;
      /* down to the ground with both hands, a pull, and up with it */
      case 'pick': { const T = D.to ? this.mine(D.to) : [0.25, 0, 0] as V3, a = Math.min(0.24, Math.max(0.12, Math.hypot(T[0], T[2]))), g = Math.atan2(T[2], Math.max(0.05, T[0])), up = sm(0.42, 0.62, q / Z); both(side => [a * Math.cos(g), mix(0.2, 0.52, up), a * Math.sin(g) + side * 0.03], () => [0.4, -1, 0]); out.ch.squat = 0.75 * (1 - sm(0.45, 0.8, q / Z)); out.ch.stoop = 0.62 * (1 - sm(0.45, 0.8, q / Z)); out.face = { brow: 0.4, smile: 0.4 }; break; }
      /* knuckles on wood */
      case 'knock': { if (!D.to) break; const T = this.mine(D.to), hit = Math.max(during(q, 0.05, 0.24, 0.1, 0.09), during(q, 0.26, 0.4, 0.07, 0.07) * 0), d: V3 = [Math.max(0.08, T[0]), T[1] - sh, T[2] - 0.1], l = Math.hypot(...d) || 1, r = Math.min(0.42, l) * (0.72 + 0.28 * hit); out.R = [d[0] / l * r, sh + d[1] / l * r + 0.05 * (1 - hit), 0.1 + d[2] / l * r]; out.pR = [d[0] / l, d[1] / l, d[2] / l]; out.ch.stoop = cl(0.1 + (sh - T[1]) * 0.55, 0, 0.6); out.face = { smile: 0.6, brow: 0.3 }; break; }
      /* she remembers herself: dust off the knees */
      case 'brush': both(side => [0.12, 0.3 + 0.05 * Math.sin(q * 11 + side), side * 0.07], () => [0.2, -1, 0]); out.ch.stoop = 0.4 * on; break;
      /* a bow, as low as it goes, with both arms swept out behind like the tail of whoever bowed first */
      case 'bow': both(side => [-0.13, sh - 0.02, side * 0.24], side => [-0.8, 0.35, side * 0.4]); out.ch.stoop = 0.95 * on; out.ch.squat = 0.18 * on; out.ch.wide = 0.3; out.face = { smile: 0.8, brow: 0.3 }; break;
      case 'laugh': out.k = 0; out.ch.laugh = on; break;
      case 'roll': { out.k = 0; const e = during(q, 0, Z, 0.3, 0.3), a = Math.PI * cl((q / Z - 0.1) / 0.8), b = (q - 0.15) / 0.8; out.face = { gaze: [-0.5 * Math.cos(a) * e, 0.72 * (0.35 + 0.65 * Math.sin(a)) * e], brow: 0.55 * e, smile: 0.32 }; out.shrug = b > 0 && b < 1 ? 0.9 * Math.sin(Math.PI * b) ** 2 : 0; break; }
      case 'point': case 'hand': { if (!D.to) break; const T = this.mine(D.to), low = D.what === 'hand', from: V3 = [0, sh, 0.1], d: V3 = [Math.max(0.05, T[0]) - from[0], T[1] - from[1], T[2] - from[2]], l = Math.hypot(...d) || 1, r = Math.min(this.span + (low ? 0 : 0.04), Math.max(0.12, l - (low ? 0 : 0.02))); out.R = [from[0] + d[0] / l * r, from[1] + d[1] / l * r, from[2] + d[2] / l * r]; out.pR = [d[0] / l, d[1] / l + (low ? 0.05 : 0), d[2] / l]; out.ch.stoop = low ? cl(0.16 + (sh - T[1]) * 0.35, 0, 0.4) * on : 0; out.face = low ? { smile: 0.7, brow: 0.5 * on, oh: 0.15 * on } : undefined; break; } }
    return out; }
  /** lives one step: `want`, which way it means to go */
  live(t: number, d: number, want: number) { this.now1 = t; if (this.air) this.m.air(this.x, this.z, this.h, d); else this.m.to(this.x, this.z, this.h, d, want); this.still = this.v < 0.05 ? this.still + d : 0; const T = this.dog ? null : this.trick(t), c = T?.ch ?? {}, down = this.low ? 1 : 0;
    // (a child who has come to a stand after a run, if it is the little one, wobbles)
    const wob = this.id === 'little' && this.still > 0 && this.still < 1.5 ? 0.13 * Math.exp(-2.6 * this.still) * Math.sin(9 * this.still) : 0;
    if (!this.dog) for (const n in this.ch) { const k = n as Chan; if (k === 'kR' || k === 'kL') continue; this.ch[k].to(k === 'squat' ? Math.max(down * (this.goes ? 0.72 : 1), c.squat ?? 0) : k === 'stoop' ? (c.stoop ?? 0) + down * (this.goes ? 0.3 : 0.05) : k === 'wide' ? Math.max(this.wide, c.wide ?? 0, down * 0.6) : k === 'cant' ? (c.cant ?? 0) + wob : c[k] ?? 0, d); }
    let yaw = 0, up = this.dog ? 0 : -0.05; const g = this.gaze; if (g) { const y0 = this.y + this.L * (this.dog ? 0.7 : 0.87) * (1 - 0.42 * this.ch.squat.y), dx = g[0] - this.x, dz = g[2] - this.z, f = wrap(Math.atan2(dz, dx) - this.h), back = 1 - sm(1.9, 2.8, Math.abs(f)); yaw = cl(-f, -1.15, 1.15) * back; up = cl(Math.atan2(g[1] - y0, Math.max(Math.hypot(dx, dz), 0.35)), -0.85, 0.95) * back; } up += 0.35 * this.ch.up.y; this.look.to(yaw, d); this.nod.to(up, d);
    // (a hand comes up quickly and goes down more slowly; it is let go of one thing before it takes up another)
    if (T) { const go = (i: 0 | 1, to: number) => { this.arms[i] += (to - this.arms[i]) * (1 - Math.exp(-d / (to > this.arms[i] ? 0.09 : 0.13))); }, near = (a: V3, b: V3): V3 => { const k = 1 - Math.exp(-d / 0.05); return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }, k0 = this.at; go(0, T.R ? T.k : 0); go(1, T.L ? T.k : 0); if (T.R || T.L) this.at = { R: T.R ? k0 && this.arms[0] > 0.05 ? near(k0.R, T.R) : T.R : k0?.R ?? [0, 0.4, 0.1], L: T.L ? k0 && this.arms[1] > 0.05 ? near(k0.L, T.L) : T.L : k0?.L ?? [0, 0.4, -0.1], pR: T.pR ?? k0?.pR, pL: T.pL ?? k0?.pL }; this.shown = T; }
    if (this.dog) { const go = this.goes, w = this.doing, d1: Doing = this.v > 0.35 ? 'trot' : go && w !== 'back' ? 'stand' : w; if (d1 !== this.last) { this.was = this.last || d1; this.since = [this.since[1], t]; this.last = d1; } } }
  private shown: Pose1 = { k: 0, ch: {} }; private now1 = 0;
  /** how long the dog has been at what it does; 0 for a child */
  at1(t: number) { return t - this.since[1]; }
  /** has the dog done what is done once? */
  done(t: number) { return this.dog ? this.at1(t) > DOG_LONG[this.doing] : true; }
  /** as it stands and goes now */
  now(): Now { const t = this.now1, c = this.ch; if (this.dog) { const base: Partial<Now> = { go: this.m.go, look: this.look.y, nod: 0.35 * this.nod.y, still: false }, up = Math.max(0, this.nod.y), u = t - this.since[1], q = dogNow(this.dog, this.last as Doing || 'stand', u, t, base, this.side, up), k = sm(0, 0.42, u), o = k < 1 && this.was !== this.last ? turning(dogNow(this.dog, this.was, t - this.since[0], t, base, this.side, up), q, k) : q; return this.m.now(t, { seed: this.seed, ...o, still: false, ...(o.lift ? { lift: this.m.feet.map((f, i) => f.up + (o.lift![i] || 0)) } : {}) }); }
    const T = this.shown, l = cl(c.laugh.y), jig = l * Math.sin(t * 17 + this.seed), high = sm(0.34, 0.75, this.nod.y), wow = cl(high) * (1 - l), f = T.face, own = MIEN[this.kid] /* (each has a face of their own when nothing happens, as on the page: body/child.ts) */, quiet = 1 - Math.max(wow, l, f ? 0.7 : 0), face: Now['face'] = { smile: cl((own.smile * (0.9 + 0.12 * Math.sin(t * 0.21 + this.seed)) + 0.2 * this.glad) * (1 - 0.7 * wow) + 0.62 * l + (f?.smile ?? 0) * 0.42), oh: cl(Math.max(0.55 * wow + l * (0.62 + 0.2 * jig) + (f?.oh ?? 0), own.oh * quiet)), brow: cl(own.brow * quiet + 0.7 * wow + 0.3 * l + (f?.brow ?? 0), -1, 1), ...(f?.gaze ? { gaze: f.gaze } : {}) };
    const hands: Hands | null = (this.arms[0] > 0.01 || this.arms[1] > 0.01) && this.at ? { k: 0, exact: true, R: this.at.R, L: this.at.L, kR: cl(this.arms[0]), kL: cl(this.arms[1]), pR: this.at.pR, pL: this.at.pL } : null, lift = T.lift;
    const N = this.m.now(t, { seed: this.seed, still: false, look: this.look.y, nod: this.nod.y + 0.03 + 0.1 * l + 0.03 * jig, lid: 0.18 * l + Math.max(0, c.lid.y) /* (a laugh narrows the eyes; it does not shut them) */, stoop: c.stoop.y + 0.012 * jig, cant: c.cant.y, squat: cl(c.squat.y), sit: cl(c.sit.y), legs: c.legs.y, toes: cl(c.toes.y), lie: cl(c.lie.y), wide: cl(c.wide.y), moves: { tip: cl(c.tip.y, -1, 1) }, face, shrug: (T.shrug ?? 0) + 0.55 * l * (0.5 + 0.5 * Math.sin(t * 15 + this.seed)), ...(T.hop ? { hop: T.hop } : {}), ...(hands ? { hands } : {}), ...(lift ? { lift: this.m.feet.map((q, i) => q.up + (lift[i] || 0)) } : {}) });
    if (N.heft) N.heft = this.softly(N.heft, t); return N; }
  /** what a start and a stop do to the body comes in over a moment (party.ts has the same) */
  private softly(H: Heft, t: number): Heft { const o = this.heft, dt = o ? t - o.t : -1; if (!o || !(dt > 0 && dt < 0.3)) { this.heft = { H: dt === 0 && o ? o.H : H, t }; return this.heft.H; } const k = 1 - Math.exp(-dt / 0.075), q = (a: number, b: number) => mix(a, b, k), n = { ...H, push: q(o.H.push, H.push), nod: q(o.H.nod, H.nod), after: q(o.H.after ?? 0, H.after ?? 0), rise: H.rise.map((v, i) => q(o.H.rise[i] ?? v, v)), loose: H.loose.map((v, i) => q(o.H.loose[i] ?? v, v)) } as Heft; this.heft = { H: n, t }; return n; }
}
