// Step in its tracks (docs/GAMES.md; docs/VISIT.md, “Step in its tracks”): a trail of footprints that somebody left, and one goes along it as they did. A mark goes from print to print at the pace they went at; you keep up with it, print after print, and so your own legs
// find out whether it strolled, walked or ran. Nobody loses: whoever falls behind is waited for, and whoever walks off may come back. A scene has it by writing its trails down (content/play/<place>.json, `tracks`).
// The trails of people are walked beside, never in: nobody treads on them.
import { castSheet } from '../creatures/who';
import { BODIES } from '../creatures/body/plans';
import { Mover } from '../creatures/body/mover';
import type { Status } from '../types';
import type { At } from './glade';
import { FEET } from './feet';
import { STEP } from './step';
export interface Trail { id: string; /** whose it is, in a sentence: “the small walkers” */ name: string; hint: string; says: string; status: Status; from: string; /** said as one sets out */ starts: string; /** one goes beside it, and not in it: so many metres to its right (- is left) */ beside?: number;
  /** where it goes, metres, and how fast whoever made it went, metres a second */ way: At[]; /** and how many metres of it one goes along with them: the prints lead on */ to: number; pace: number; foot: typeof FEET[number]; /** how long and how wide a print is, metres */ print: At; /** how deep */ deep?: number;
  /** who made it: the body whose own steps put the prints down, and how far to the right of the way each went. `in`: trod in the prints of the one named there */ by: { sheet: string; side: number; scale?: number; back?: number; in?: number }[] }
export interface Print { x: number; z: number; h: number; l: number; w: number; deep: number; kind: number; /** a left one or a right one */ side: number; /** how far along the way */ s: number; by: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** a way with its corners walked round, measured: metres along it say where one is */
export class Path { private P: At[] = []; private S: number[] = [0]; readonly long: number;
  constructor(W: At[]) { const n = W.length, at = (i: number) => W[Math.max(0, Math.min(n - 1, i))], c = (a: number, b: number, d: number, e: number, u: number) => 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u); for (let i = 0; i + 1 < n; i++) for (let k = i ? 1 : 0; k <= 16; k++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], u = k / 16, p: At = [c(a[0], b[0], d[0], e[0], u), c(a[1], b[1], d[1], e[1], u)], q = this.P[this.P.length - 1]; if (q) this.S.push(this.S[this.S.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); this.P.push(p); } this.long = this.S[this.S.length - 1]; }
  /** where it is after `s` metres, and which way it goes there; `side`: so far to the right of it */
  at(s: number, side = 0): { x: number; z: number; h: number } { const S = this.S, q = Math.max(0, Math.min(this.long, s)); let i = 1; while (i < S.length - 1 && S[i] < q) i++; const a = this.P[i - 1], b = this.P[i], u = (q - S[i - 1]) / (S[i] - S[i - 1] || 1), h = Math.atan2(b[1] - a[1], b[0] - a[0]); return { x: a[0] + (b[0] - a[0]) * u - Math.sin(h) * side, z: a[1] + (b[1] - a[1]) * u + Math.cos(h) * side, h }; }
  /** how far along it somebody is, and how far off */
  near(x: number, z: number): [s: number, off: number] { let best = 0, d = 1e9; for (let i = 1; i < this.P.length; i++) { const a = this.P[i - 1], b = this.P[i], ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l)), q = Math.hypot(x - a[0] - ex * u, z - a[1] - ez * u); if (q < d) { d = q; best = this.S[i - 1] + Math.sqrt(l) * u; } } return [best, d]; } }
const PATHS = new WeakMap<Trail, Path>(), DONE = new WeakMap<Trail, Print[]>(); export const pathOf = (T: Trail) => { let p = PATHS.get(T); if (!p) PATHS.set(T, p = new Path(T.way)); return p; };
/** every print of a trail, in the order the feet came down. Each is where a foot of the body itself was set down as it went (creatures/body/mover.ts). Nothing, as long as a body is not there yet */
export function trailPrints(T: Trail): Print[] { const had = DONE.get(T); if (had) return had; const P = pathOf(T), L: Print[] = [], kind = FEET.indexOf(T.foot); for (const [n, b] of T.by.entries()) { const s = castSheet(b.sheet), B = s && BODIES[s.id]; if (!s || !B) return []; if (b.in !== undefined) { /* (the one behind trod in the first one's prints, and made them a little larger) */ for (const q of L) if (q.by === b.in) { q.w *= 1.14; q.l *= 1.05; } continue; }
    const k = b.scale ?? 1, m = new Mover(B, s.len * k, n * 1.7 + 0.4), d = 1 / 60, p0 = P.at(0, b.side); let was = m.feet.map(() => true); const lead = 3, from = { ...p0, x: p0.x - Math.cos(p0.h) * lead, z: p0.z - Math.sin(p0.h) * lead }; for (let g = -lead - (b.back ?? 0); g < P.long; g += T.pace * d) { const q = g < 0 ? { x: p0.x + (from.x - p0.x) * (-g / lead), z: p0.z + (from.z - p0.z) * (-g / lead), h: p0.h } : P.at(g, b.side); m.to(q.x, q.z, q.h, d); m.feet.forEach((f, i) => { if (f.down && !was[i] && g > -1) { const e = P.near(f.x, f.z); L.push({ x: f.x, z: f.z, h: wrap(q.h + (T.foot === 'foot' ? (i % 2 ? -1 : 1) * 0.07 : 0)), l: T.print[0] * k, w: T.print[1] * k, deep: T.deep ?? 1, kind, side: i % 2 ? -1 : 1, s: e[0], by: n }); } }); was = m.feet.map(f => f.down); } }
  L.sort((a, b) => a.s - b.s); DONE.set(T, L); return L; }
/** nearer than this to where a trail begins, and it begins; further off it than that, and it is over; so far ahead the mark goes, and then it waits; and how far before its end one has done it, metres */
export const BEGIN = 1.1, LEFT = 5, AHEAD = 2.4, END = 0.8;
export class Treading { on: Trail | null = null; /** where the mark is, and where you are, metres along */ s = 0; mine = 0; /** you go along it by yourself */ auto = false; /** how long you have kept up, and how long you were waited for, seconds */ kept = 0; waited = 0; private idle = 0; private left1: Trail | null = null; private set1 = false;
  constructor(readonly trails: Trail[]) {}
  /** the next print that is to be trodden: where the mark stands */
  mark(): Print | null { const T = this.on; if (!T) return null; const L = trailPrints(T); return L.find(p => p.by === 0 && p.s >= this.s) ?? L[L.length - 1] ?? null; }
  /** the place one goes to, along it: beside it where it is not to be trodden on */
  spot(T: Trail, s: number) { return pathOf(T).at(s, T.beside ?? 0); }
  /** a trail whose beginning is near, and whose prints are there to be seen */
  near(x: number, z: number, most: number): { T: Trail; l: number } | null { let best: { T: Trail; l: number } | null = null; for (const T of this.trails) { const p = this.spot(T, 0), l = Math.hypot(p.x - x, p.z - z); if (l < (best?.l ?? most) && trailPrints(T).length) best = { T, l }; } return best; }
  /** how fast one goes along it by oneself: as fast as the mark, and a little faster while it is ahead */
  speed(most: number) { const T = this.on!; return Math.max(0, Math.min(most, T.pace * (1 + 0.9 * (this.s - this.mine - 0.35)))); }
  stop() { this.left1 = this.on; this.on = null; this.auto = false; }
  /** one step. What has happened, if anything */
  step(x: number, z: number, v: number, free: boolean): '' | 'begins' | 'done' | 'left' { const T = this.on; if (this.left1) { const p = this.spot(this.left1, 0); if (Math.hypot(p.x - x, p.z - z) > BEGIN + 2) this.left1 = null; }
    if (!T) { if (!free) return ''; const n = this.near(x, z, BEGIN); if (!n || n.T === this.left1) return ''; this.on = n.T; this.s = 0.5; this.mine = 0; this.kept = this.waited = this.idle = 0; this.set1 = false; return 'begins'; }
    const P = pathOf(T), [s, off] = P.near(x, z), was = this.mine; /* (nobody is further along than they have walked) */ this.mine = Math.min(Math.max(s, 0), this.mine + 1.5); this.set1 ||= this.mine > 0.35; this.idle = v > 0.15 && Math.abs(this.mine - was) > 1e-5 ? 0 : this.idle + STEP; if (off > LEFT || this.idle > 14) { this.stop(); return 'left'; } if (this.mine > T.to - END) { this.stop(); return 'done'; }
    if (this.set1) { if (this.s - this.mine < AHEAD) { this.s = Math.min(T.to, this.s + T.pace * STEP); this.kept += STEP; } else this.waited += STEP; } return ''; } }
