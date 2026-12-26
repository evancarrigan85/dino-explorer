// The piece of ground you play on (docs/VISIT.md): some twenty-four metres of the animal's own land where it lives its day (`its`), and round that as much again for whoever walks off: back to the water's edge or in among the trees, out to either side, and some way towards us. Real ground with real things on it. What stops you is what is there: the animal, a fallen trunk, a large stone. Whoever walks into one of
// them slides along it. At the back it ends where one sees that it ends, at the water; far out to the sides, where nobody has any business, the steps grow shorter, and nobody gets further. In metres, x along the way the animals go (0: where this one's own stretch begins), z towards us.
import { Field } from '../creatures/field';
import { growth, logAt, WIDE, type Country, type Ground } from '../land/world';
import type { Laid } from '../land/plants';
import { hash } from '../engine/hash';
import { Floor } from './floor';
import { cl, mix, sm } from './walk';
export type At = [x: number, z: number];
/** a fallen trunk: x, z a little nearer its roots than its middle, as the land lays it; along: which way its top points */
export interface Log { x: number; z: number; len: number; turn: number; y: number }
export interface Stone { x: number; z: number; r: number }
const C = 0.3, EASY = 1.6;
/** how thick a tree or a rock is where one could walk into it, as a share of its height (land/shapes.ts) */
const THICK: Record<string, number> = { giant: 0.055, snag: 0.06, pillar: 0.2, pile: 0.62, arch: 0.7, stump: 0.4 };
export class Glade { /** as far as you can walk */ readonly wide: At; readonly deep: At = [-26, 13]; /** the part of it that the animal keeps to, and where the ferns are thick */ readonly its: { wide: At; deep: At }; /** the trees and rocks further off */ private trees: Stone[] = []; private backs: number[] = []; readonly stones: Stone[] = []; log: Log | null = null; /** laid down for this picture and in no other */ readonly set: Laid[] = []; readonly ferns: [number, number, number][] = []; /** what is trodden down and eaten */ readonly floor: Floor; /** what a hand can pull up here, as the land calls it */ readonly green: 'fern' | 'grass' | 'bush' | null;
  /** the animal, as it stands: its own field, and where that is */
  beast: { f: Field; x: number; z: number; h: number } | null = null; private map: { d: Float32Array; k: string } | null = null; private n: number; private m: number;
  /** `from`: about where the visit begins, so that the trunk is in sight from there */
  constructor(readonly land: Country, readonly X0: number, readonly g: Pick<Ground, 'at'>, len: number, from: number) { const w = Math.max(12, len * 0.62 + 5); this.wide = [-w - 26, w + 26]; this.its = { wide: [-w, w], deep: [-4.9, 6] }; this.floor = new Floor(X0, this.its.wide, this.its.deep); this.green = (['fern', 'grass', 'bush'] as const).find(k => land.plants.some(p => p.kind === k)) ?? null; const all: Log[] = [];
    land.plants.forEach((p, i) => { for (let k = Math.floor((X0 - w - 32) / WIDE); k <= Math.floor((X0 + w + 32) / WIDE); k++) { const S = growth(land, g as Ground, i, k); for (let j = 0; j < S.length; j += 8) { const x = k * WIDE + S[j] - X0, z = S[j + 2], h = S[j + 3]; if (p.kind === 'log') all.push({ x, z, len: h, turn: S[j + 4], y: S[j + 1] }); else if (p.kind === 'stone') { if (h > 0.35 && z > -27 && z < 14) (z > -7 && z < 7 && Math.abs(x) < w + 8 ? this.stones : this.trees).push({ x, z, r: h * 0.62 }); } else if (p.h[1] > 3) { if (z > -27.5) this.trees.push({ x, z, r: h * (THICK[p.kind] ?? 0.03) + 0.04 }); } else if (/fern|frond|grass|bush|horsetail/.test(p.kind) && h > 0.3 && z > -4.2 && z < 1.6 && Math.abs(x) < w - 1) this.ferns.push([x, z, h]); } } });
    // (every land that has fallen trunks has one here: the land's own, or one laid down for the visit)
    const mine = all.find(l => this.reaches(l)); if (mine) this.log = mine; else if (land.plants.some(p => p.kind === 'log')) { /* on our side of the animal, where nobody has to pass it to come to it, and it is in nobody's way */ const s = 6.4, free = (l: Log) => ![0.05, 0.25, 0.45, 0.65, 0.85].some(f => { const [x, z, , r] = this.onLog(l, f); return this.stones.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r + 0.45); }), on = [4.9, 5.7, -4.6, -5.6, 6.5].map((d): Log => ({ x: from + d, z: 4.3, len: s, turn: d > 0 ? 0.16 : Math.PI - 0.16, y: 0 })), at = on.find(free) ?? on[0]; at.y = this.g.at(X0 + at.x, at.z) - 0.012 * s; this.log = at; this.set.push(['log', X0 + at.x, at.z, s, at.turn]); }
    this.bed(from); this.n = Math.ceil((this.its.wide[1] - this.its.wide[0]) / C) + 1; this.m = Math.ceil((this.its.deep[1] - this.its.deep[0]) / C) + 1; }
  /** how far back one can go there */
  back(x: number) { const mark = this.high(0, -17) + this.high(9, -21); if (mark !== this.mark) { this.mark = mark; this.backs = []; this.edges = []; } /* (the ground may be here later than whoever walks on it) */ const u = cl(x - this.wide[0], 0, this.wide[1] - this.wide[0]), i = Math.floor(u); return mix(this.edge(i), this.edge(i + 1), u - i); }
  /** the end of the ground without corners: somebody running along it is led round them, and not put back all at once */ private edge(i: number): number { if (this.edges[i] !== undefined) return this.edges[i]; let z = this.deep[0]; const n = Math.ceil(this.wide[1] - this.wide[0]); for (let j = Math.max(0, i - 16); j <= Math.min(n, i + 16); j++) z = Math.max(z, this.end(j) - 0.9 * Math.abs(i - j)); return this.edges[i] = z; } private edges: number[] = [];
  /** (where the water begins, or where it gets steep) */
  private end(i: number): number { const x = this.wide[0] + i; if (this.backs[i] !== undefined) return this.backs[i]; let z = this.its.deep[0], top = this.high(x, z); const wet = this.land.river == null ? -99 : this.land.river + 0.1; while (z > this.deep[0] && this.high(x, z - 0.9) > wet && Math.abs(this.high(x, z - 0.9) - this.high(x, z - 0.4)) < 0.5 && this.high(x, z - 0.5) > (top = Math.max(top, this.high(x, z))) - 0.3 /* (and nobody goes down behind the top of the bank, where one would not see them any more) */) z -= 0.25; return this.backs[i] = z; } private mark = NaN;
  /** is that the water's edge? */
  wet(x: number, z: number) { return this.land.river != null && z < this.back(x) + 1.6 && Array.from({ length: 14 }, (_, i) => this.high(x, z - 0.5 * i)).some(h => h < this.land.river! + 0.15); }
  /** the same place, if one can stand there; or the nearest on this ground */
  keep(x: number, z: number): At { x = cl(x, ...this.wide); return [x, cl(z, this.back(x), this.deep[1])]; }
  /** does the animal come here? */
  within(x: number, z: number) { const { wide, deep } = this.its; return x > wide[0] && x < wide[1] && z > deep[0] && z < deep[1]; }
  /** (in the cold it is tufts of grass; and in the desert, here and there a low bush) */
  /** where ferns grow, the ground of a visit is deep in them, in beds with ways between; but not where you begin, nor against the trunk. The same beds in the same place, always */
  private bed(from: number) { const what = this.green, dry = what === 'bush'; if (!what) return; const S = dry ? 1.5 : 0.62, [w0, w1] = this.its.wide; for (let i = 0; w0 + i * S < w1; i++) for (let j = 0; -4.6 + j * S < 5.6; j++) { const r = (k: number) => hash(i + Math.round(this.X0), j, k), x = w0 + (i + 0.9 * r(1)) * S, z = -4.6 + (j + 0.9 * r(2)) * S, X = x + this.X0, bed = Math.sin(X * 0.71 + 1.3 * Math.sin(z * 0.9)) + Math.sin(z * 1.23 + 0.6 * Math.sin(X * 0.53)) + 0.7 * (r(3) - 0.5); if (bed < (dry ? -0.9 : z > 2.2 ? 0.75 : 0.28) || Math.hypot((x - from) * 0.7, z - 3.9) < 1.5 || this.solid(x, z) < 0.3) continue; const h = what === 'grass' ? 0.3 + 0.2 * r(4) : 0.34 + 0.27 * r(4); this.set.push([what, X, z, h, r(5) * 6.283]); this.ferns.push([x, z, h]); } }
  /** the fern nearest to a place that is still whole */
  fern(x: number, z: number, most: number): [number, number, number] | null { let best: [number, number, number] | null = null, d = most; for (const f of this.ferns) { const l = Math.hypot(f[0] - x, f[1] - z); if (l < d && this.floor.eaten(f[0], f[1]) < 0.4) { d = l; best = f; } } return best; }
  /** may one climb it: does some of it lie on this ground? */
  private reaches(l: Log) { let n = 0; for (let f = 0.1; f < 0.95; f += 0.05) { const [x, z] = this.onLog(l, f); if (x > this.its.wide[0] + 2 && x < this.its.wide[1] - 2 && z > this.its.deep[0] + 0.6) n++; } return n > 8; }
  /** a place along a trunk, 0 at its roots and 1 at its top; its height above the ground there; how thick it is */
  onLog(l: Log, f: number): [x: number, z: number, y: number, r: number] { const a = (f - 0.42) * l.len, [y, r] = logAt(f); return [l.x + Math.cos(l.turn) * a, l.z + Math.sin(l.turn) * a, l.y + (y + r) * l.len, r * l.len]; }
  /** how far along it is nearest to a place, and how far off that is from its bark */
  alongLog(l: Log, x: number, z: number): [f: number, off: number, side: 1 | -1] { const c = Math.cos(l.turn), s = Math.sin(l.turn), dx = x - l.x, dz = z - l.z, f = cl((dx * c + dz * s) / l.len + 0.42), [lx, lz, , r] = this.onLog(l, f); return [f, Math.hypot(x - lx, z - lz) - r, -dx * s + dz * c >= 0 ? 1 : -1]; }
  /** and from what lies there: the trunk and the stones, where the animal cannot stand either */
  solid(x: number, z: number): number { let d = 9; if (this.log) d = this.alongLog(this.log, x, z)[1]; for (const s of this.stones) d = Math.min(d, Math.hypot(x - s.x, z - s.z) - s.r); if (z < -4 || z > 7 || Math.abs(x) > this.its.wide[1]) for (const s of this.trees) d = Math.min(d, Math.hypot(x - s.x, z - s.z) - s.r); return d; }
  /** how far a place is from the nearest thing one could walk into */
  near(x: number, z: number): number { return Math.min(this.beast ? this.by(x, z) : 9, this.solid(x, z)); }
  /** and from the animal alone */
  by(x: number, z: number): number { const b = this.beast; if (!b) return 9; const c = Math.cos(b.h), s = Math.sin(b.h), dx = x - b.x, dz = z - b.z; return b.f.at(dx * c + dz * s, -dx * s + dz * c); }
  off(x: number, z: number): At { const e = 0.05, a = this.near(x + e, z) - this.near(x - e, z), b = this.near(x, z + e) - this.near(x, z - e), l = Math.hypot(a, b); return l < 1e-5 ? [0, 1] : [a / l, b / l]; }
  /** the nearest place to this that is `r` clear of everything, and on this ground */
  out(x: number, z: number, r: number): At { for (let i = 0; i < 40; i++) { const d = this.near(x, z); if (d >= r) break; const [a, b] = this.off(x, z), k = Math.max(0.02, (r - d) * 0.9); x += a * k; z += b * k; } return this.keep(x, z); }
  /** how much of a step towards (dx, dz) there is here: all of it, and near the edge of this ground less and less */
  ease(x: number, z: number, dx: number, dz: number): number { const k = (room: number, by: number) => by <= 0 ? 1 : mix(1, sm(-0.05, EASY, room), by); return Math.min(k(this.wide[1] - x, dx), k(x - this.wide[0], -dx), k(this.deep[1] - z, dz), k(z - this.back(x), -dz)); }
  /** can one go straight from a to b? (near either end it may be as narrow as the end itself is) */
  clear(a: At, b: At, r: number): boolean { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.12), A = this.near(...a) - 0.02, B = this.near(...b) - 0.02; for (let i = 1; i < n; i++) { const u = i / n; if (this.near(mix(a[0], b[0], u), mix(a[1], b[1], u)) < Math.max(0.03, Math.min(r, A + u * l * 0.6, B + (1 - u) * l * 0.6))) return false; } return true; }
  private grid(): Float32Array { const b = this.beast, k = b ? [b.x, b.z].map(v => Math.round(v * 4)).join() + ',' + Math.round(b.h * 14) + ',' + b.f.c : ''; if (this.map?.k === k) return this.map.d; const d = this.map?.d ?? new Float32Array(this.n * this.m); for (let j = 0; j < this.m; j++) for (let i = 0; i < this.n; i++) d[j * this.n + i] = this.near(this.its.wide[0] + i * C, this.its.deep[0] + j * C); this.map = { d, k }; return d; }
  /** where to walk first, to come from a to b round whatever lies between: b itself, or a corner on the way */
  way(a: At, b0: At, r: number): At { const b = this.out(b0[0], b0[1], r); if (this.clear(a, b, r)) return b; const D = this.grid(), { n, m } = this, w0 = this.its.wide[0], d0 = this.its.deep[0], cell = (p: At) => [cl(Math.round((p[0] - w0) / C), 0, n - 1), cl(Math.round((p[1] - d0) / C), 0, m - 1)], [ai, aj] = cell(a), [bi, bj] = cell(b), from = new Int32Array(n * m).fill(-1), cost = new Float32Array(n * m).fill(1e9), at = (i: number): At => [w0 + (i % n) * C, d0 + Math.floor(i / n) * C];
    // (from b back to a, so that each cell knows where to go next)
    const end = aj * n + ai, start = bj * n + bi, open: number[][] = [], put = (i: number, c: number) => { const k = Math.floor((c + Math.hypot(at(i)[0] - a[0], at(i)[1] - a[1])) * 4); (open[k] ||= []).push(i); }; cost[start] = 0; put(start, 0);
    for (let k = 0; k < open.length; k++) { const L = open[k]; if (!L) continue; for (let q = 0; q < L.length; q++) { const i = L[q], x = i % n, y = Math.floor(i / n); if (i === end) { k = 1e9; break; } for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * n + X; if (!dx && !dy || X < 0 || Y < 0 || X >= n || Y >= m) continue; const w = D[j] < r && j !== end ? D[j] < r * 0.7 ? 1e6 : 3 : D[j] < r + 0.15 ? 1.4 : 1, c = cost[i] + Math.hypot(dx, dy) * C * w; if (c < cost[j] - 1e-6 && c < 1e5) { cost[j] = c; from[j] = i; put(j, c); } } } }
    if (from[end] < 0) return b; let i = end, best: At = at(from[end]); for (let k = 0; k < 60 && i >= 0; k++) { const p = i === start ? b : at(i); if (i !== end && this.clear(a, p, r)) best = p; else if (i !== end && k > 3) break; i = i === start ? -1 : from[i]; } return best; }
  /** how high the land is */
  high(x: number, z: number) { return this.g.at(this.X0 + x, z); }
}
