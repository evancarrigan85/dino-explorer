// Laetoli, 3.66 million years ago, from the ground: who walks where, minute by minute, and what grows there. The walkers' own steps make the footprints (each print is where
// a foot of the body really came down), so the trail you see at the end is the walk you have just been on.
import { castSheet } from '../creatures';
import type { Sheet } from '../creatures/draw';
import { BODIES } from '../creatures/body/plans';
import { Mover } from '../creatures/body/mover';
import type { Now } from '../creatures/body/pose';
import { rgbOf, type Being, type Dab, type Print, type V3 } from './stage';
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const TURN = 132, WALK = 96, SUN: [number, number] = [-1.5, -0.55];
/** which foot: 0 one of ours, 1 a three-toed horse's, 2 round and heavy, 3 a bird's, 4 a hare's, 5 two halves, 6 a cat's or a hyena's */
type Foot = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type Act = 'feed' | 'alert' | 'look' | 'rest';
/** `way`: seconds, metres across (right is +), metres ahead, and what it does when it stands there */
export interface Actor { id: string; name: string; sheet: string; foot: Foot; print: [number, number]; deep: number; way: [number, number, number, Act?][] }
const V = 0.62, along = (x: number, z0: number, late: number, wob: number): Actor['way'] => Array.from({ length: 25 }, (_, i) => { const t = i * 5; return [t, x + wob * Math.sin(i * 0.55), z0 + Math.max(0, t - late) * V]; });
const herd = (id: string, name: string, sheet: string, foot: Foot, print: [number, number], deep: number, n: number, way: Actor['way'], wide: number): Actor[] => Array.from({ length: n }, (_, k) => ({ id: id + k, name, sheet, foot, print, deep, way: way.map(([t, x, z, a], i) => [Math.max(0, t + (i && i < way.length - 1 ? (hash(k, i, 1) - 0.5) * 5 : 0)), x + (hash(k, 2) - 0.5) * wide + (hash(k, i, 3) - 0.5) * 1.2, z + (hash(k, 4) - 0.5) * wide * 0.8 + (hash(k, i, 5) - 0.5) * 1.2, a]) }));
export const ACTORS: Actor[] = [
  { id: 'g1', name: 'Australopithecus afarensis', sheet: 'l-small', foot: 0, print: [0.185, 0.085], deep: 0.9, way: along(-0.62, 0, 0, 0.05) },
  { id: 'g2', name: 'Australopithecus afarensis', sheet: 'l-big', foot: 0, print: [0.225, 0.105], deep: 1, way: along(0.18, 1.1, 0, 0.05) },
  { id: 'g3', name: 'Australopithecus afarensis', sheet: 'l-mid', foot: 0, print: [0.205, 0.095], deep: 0.95, way: along(0.2, -1.7, 0, 0.05) },
  { id: 'mare', name: 'Three-toed horse', sheet: 'l-horse', foot: 1, print: [0.1, 0.09], deep: 0.95, way: [[0, 9, 31, 'feed'], [14, 8.4, 30.5], [26, 1.5, 28.4], [36, -5, 28], [48, -11, 31, 'feed'], [120, -13, 40, 'feed']] },
  { id: 'foal', name: 'Three-toed horse', sheet: 'l-foal', foot: 1, print: [0.075, 0.066], deep: 0.8, way: [[0, 10.6, 31.8], [15, 10, 31.6], [28, 2.4, 29.6], [38, -4, 29.4], [50, -9.4, 32.4], [120, -11.4, 41.5]] },
  ...herd('dik', 'Dik-dik', 'l-dikdik', 5, [0.035, 0.028], 0.7, 3, [[0, 7, 13, 'alert'], [9, 7, 13.5, 'alert'], [13, 12, 20], [40, 14, 25, 'feed'], [120, 13, 28, 'feed']], 3),
  ...herd('fowl', 'Guineafowl', 'l-fowl', 3, [0.075, 0.075], 0.75, 7, [[0, -4.5, 9, 'feed'], [6, -4.8, 10, 'feed'], [11, -7.5, 14], [40, -7, 24, 'feed'], [60, -8, 32], [120, -9, 40, 'feed']], 3.4),
  ...herd('hare', 'Hare', 'l-hare', 4, [0.06, 0.03], 0.7, 2, [[0, 3.2, 10, 'alert'], [7, 3.2, 10, 'alert'], [10, 9, 15], [60, 10, 18, 'feed'], [120, 11, 19, 'feed']], 2.4),
  ...herd('ant', 'Antelopes', 'l-antelope', 5, [0.085, 0.066], 0.9, 6, [[0, -24, 52, 'feed'], [30, -21, 55, 'feed'], [60, -14, 62], [90, -6, 70, 'feed'], [120, -4, 72, 'feed']], 13),
  { id: 'gir', name: 'Giraffe', sheet: 'l-giraffe', foot: 5, print: [0.2, 0.15], deep: 1, way: [[0, 20, 64, 'look'], [40, 19, 65, 'look'], [70, 12, 70], [120, 8, 76, 'look']] },
  { id: 'gir2', name: 'Giraffe', sheet: 'l-giraffe', foot: 5, print: [0.2, 0.15], deep: 1, way: [[0, 27, 71], [35, 25, 72, 'look'], [75, 17, 78], [120, 14, 84, 'look']] },
  { id: 'el', name: 'Elephants', sheet: 'l-elephant', foot: 2, print: [0.42, 0.38], deep: 1, way: [[0, -40, 92], [60, -20, 86], [120, 0, 92]] },
  { id: 'el2', name: 'Elephants', sheet: 'l-elephant-calf', foot: 2, print: [0.24, 0.22], deep: 1, way: [[0, -45, 91], [60, -25, 86], [120, -5, 91]] },
];
export const sheetOf = (id: string): Sheet => { const s = castSheet(id); if (!s) throw Error('no sheet ' + id); return s; };
/** where one is at a moment: its way, with the corners walked round */
function on(a: Actor, t: number): [number, number] { const at = (t: number) => { const w = a.way; if (t <= w[0][0]) return [w[0][1], w[0][2]]; for (let i = 1; i < w.length; i++) if (t < w[i][0]) { const u = (t - w[i - 1][0]) / Math.max(0.01, w[i][0] - w[i - 1][0]); return [w[i - 1][1] + (w[i][1] - w[i - 1][1]) * u, w[i - 1][2] + (w[i][2] - w[i - 1][2]) * u]; } const e = w[w.length - 1]; return [e[1], e[2]]; }; let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const p = at(t + k * 0.35); x += p[0] / 7; z += p[1] / 7; } return [x, -z]; }
interface Live { a: Actor; sheet: Sheet; m: Mover; h: number; still: number; act?: Act }
/** the whole scene, walked through in small steps, so that any moment comes out the same however it was reached */
export class Walk {
  t = 0; prints: Print[] = []; private L: Live[] = []; static STEP = 1 / 24;
  constructor() { this.reset(); }
  private reset() { this.t = 0; this.prints = []; this.L = ACTORS.map((a, i) => { const sheet = sheetOf(a.sheet), [x, z] = on(a, 0), [x1, z1] = on(a, 6); return { a, sheet, m: new Mover(BODIES[sheet.id], sheet.len, i * 1.7), h: Math.hypot(x1 - x, z1 - z) > 0.3 ? Math.atan2(z1 - z, x1 - x) : hash(i, 9) * 6.28, still: 0 }; }); for (const l of this.L) { const [x, z] = on(l.a, 0); l.m.to(x, z, l.h, Walk.STEP); } }
  private step() { this.t += Walk.STEP; const dt = Walk.STEP; for (const l of this.L) { const [x, z] = on(l.a, this.t), [x1, z1] = on(l.a, this.t + 0.5), v = Math.hypot(x1 - x, z1 - z) / 0.5, want = v > 0.08 ? Math.atan2(z1 - z, x1 - x) : l.h; let d = want - l.h; d = Math.atan2(Math.sin(d), Math.cos(d)); l.h += d * (1 - Math.exp(-dt * 3.2)); l.still = v < 0.08 ? l.still + dt : 0; if (v < 0.08) { let i = l.a.way.findIndex(w => w[0] > this.t); if (i < 0) i = l.a.way.length; l.act = l.a.way[Math.max(0, i - 1)][3]; }
      const was = l.m.feet.map(f => f.down); l.m.to(x, z, l.h, dt, want); if (l.m.go > 0.25) l.m.feet.forEach((f, i) => { if (f.down && !was[i]) { const [pl, pw] = l.a.print, u = l.a.foot === 0 ? 0.16 : 0; this.prints.push({ x: f.x - Math.cos(l.h) * pl * u, z: f.z - Math.sin(l.h) * pl * u, h: l.h + (l.a.foot === 0 ? (i % 2 ? -1 : 1) * 0.07 : 0), l: pl, w: pw, kind: l.a.foot, deep: l.a.deep * (0.86 + 0.14 * hash(f.x, f.z)), side: i % 2 ? -1 : 1 }); } }); } }
  /** go to a moment */
  to(t: number) { if (t < this.t - 1e-6) this.reset(); while (this.t + Walk.STEP <= t) this.step(); }
  beings(): Being[] { const t = this.t; return this.L.map((l, i) => { const [x, z] = on(l.a, t), e = sm(0.4, 1.6, l.still), more: Partial<Now> = { seed: i * 1.7 }; if (e) { const c = Math.sin(t * 0.35 + i * 2.1); if (l.act === 'feed') { more.feed = e * sm(-0.5, 0.1, c); more.alert = e * sm(-0.3, -0.7, c) * 0.8; } else if (l.act === 'alert') more.alert = e; else if (l.act === 'look') { more.alert = e * 0.4; more.look = 0.4 * Math.sin(t * 0.5 + i); } } return { sheet: l.sheet, x, z, h: l.h, N: l.m.now(t, more) }; }); }
  who(i: number) { return this.L[i].a; }
}
/** where the reader stands: a few steps behind the walkers and a little to one side, or at the eyes of the smallest of them */
export function leader(t: number): V3 { const [x, z] = on(ACTORS[1], Math.min(t, WALK)); return [x, 0, z]; }

const mixC = (a: string, b: string, u: number): V3 => { const p = rgbOf(a), q = rgbOf(b); return [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * u) as V3; };
/** thorn trees, bushes and grass, each built of separate strokes with a place of their own in the air, so that they turn as you walk by */
export function plants(): Dab[] {
  const D: Dab[] = [], clear = (x: number, z: number, r: number) => Math.abs(x) > 1.6 + r || z > 4;
  const limb = (p: V3, q: V3, w: number, c: V3, sway = 0) => D.push({ p, n: [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c, s: w, tall: 1, lean: 0, sway, kind: 2 });
  const tree = (x: number, z: number, H: number, k: number) => { const bark = mixC('#6d5a48', '#8f7a62', hash(k, 1)), lean = (hash(k, 2) - 0.5) * 0.8, f: V3 = [x + lean * 0.5, H * 0.42, z]; limb([x, 0, z], f, 0.045 * H, bark); const n = 5 + Math.floor(hash(k, 3) * 3); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + hash(k, i, 4), r = H * (0.26 + 0.3 * hash(k, i, 5)), top: V3 = [f[0] + Math.cos(a) * r + lean, H * (0.78 + 0.16 * hash(k, i, 6)), f[2] + Math.sin(a) * r], mid: V3 = [f[0] + (top[0] - f[0]) * 0.55, f[1] + (top[1] - f[1]) * 0.45, f[2] + (top[2] - f[2]) * 0.55]; limb(f, mid, 0.022 * H, bark); limb(mid, top, 0.013 * H, bark);
      const R = H * (0.24 + 0.1 * hash(k, i, 7)), m = Math.round(70 + H * 14); for (let j = 0; j < m; j++) { const b = hash(k * 31 + i, j, 1) * 6.28, u = Math.sqrt(hash(k * 31 + i, j, 2)), v = hash(k * 31 + i, j, 3), nx = Math.cos(b) * u, nz = Math.sin(b) * u, ny = (v - 0.35) * 0.42 * Math.sqrt(1 - u * u * 0.8); D.push({ p: [top[0] + nx * R, top[1] + ny * R, top[2] + nz * R], n: [nx * 0.7, 0.25 + ny * 2.2, nz * 0.7], c: mixC(hash(k, j, 8) > 0.5 ? '#6f7f45' : '#58693a', '#a39f58', hash(k, j, 9) * 0.8), s: H * (0.022 + 0.024 * hash(i, j, 4)), tall: 0.46, lean: (hash(i, j, 5) - 0.5) * 1.1, sway: 0.5, kind: 0 }); } } };
  const bush = (x: number, z: number, H: number, k: number) => { const n = Math.round(26 + H * 26); for (let i = 0; i < 5; i++) limb([x, 0, z], [x + (hash(k, i, 1) - 0.5) * H, H * 0.7, z + (hash(k, i, 2) - 0.5) * H], 0.014, mixC('#6d5a48', '#8f7a62', hash(k, i))); for (let j = 0; j < n; j++) { const a = hash(k, j, 3) * 6.28, u = Math.sqrt(hash(k, j, 4)), v = hash(k, j, 5), nx = Math.cos(a) * u, nz = Math.sin(a) * u, ny = v * Math.sqrt(1.05 - u * u); D.push({ p: [x + nx * H * 0.75, H * (0.2 + 0.85 * ny), z + nz * H * 0.75], n: [nx, ny + 0.2, nz], c: mixC('#5c6c3c', '#a0a05a', hash(k, j, 6)), s: H * (0.07 + 0.06 * hash(k, j, 7)), tall: 0.55, lean: (hash(k, j, 8) - 0.5) * 2, sway: 0.4, kind: 0 }); } };
  const grass = (x: number, z: number, H: number, k: number, n: number) => { for (let i = 0; i < n; i++) { const a = hash(k, i, 1) * 6.28, r = hash(k, i, 2) * H * 0.28, o = 0.25 + 0.75 * hash(k, i, 3); D.push({ p: [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], n: [Math.cos(a) * 0.34, 1, Math.sin(a) * 0.34], c: mixC(hash(k, i, 4) > 0.45 ? '#c0a862' : '#8a944f', '#e2d199', hash(k, i, 5) * 0.7), s: 0.0065 + 0.005 * hash(k, i, 6), tall: H * o, lean: H * 0.16, sway: 0.09 * H, kind: 1 }); } };
  // trees stand in loose groves with open ground between, thicker on the left; none in the walkers' way
  [[-9, 27, 5.2], [-13.5, 33, 6.3], [-17, 24, 4.6], [-22, 44, 6.8], [-31, 38, 5.4], [-12, 58, 6], [9.5, 43, 5.8], [15, 50, 6.6], [24, 58, 5.6], [31, 40, 6.2], [13, 86, 6.4], [-6.5, 92, 5.8], [-28, 74, 6.6], [40, 82, 6.8], [22, 104, 6.6], [-16, 112, 6.4], [6.5, 118, 7], [-44, 60, 6.2], [52, 60, 6], [-40, 104, 6.8], [34, 124, 7], [12, -12, 5.6], [-15, -14, 6]].forEach(([x, z, H], i) => tree(x, -z, H, i + 3));
  for (let i = 0; i < 64; i++) { const a = (hash(i, 1, 40) - 0.5) * 2, z = -14 + hash(i, 2, 40) * 130, x = a * (7 + Math.abs(z) * 0.5); if (Math.abs(x) > 3.4) bush(x, -z, 0.45 + 0.75 * hash(i, 3, 40), i + 60); }
  for (let i = 0; i < 1500; i++) { const c = Math.floor(i / 6), cx = (hash(c, 1, 50) - 0.5) * 46, cz = -9 + hash(c, 2, 50) * 92, x = cx + (hash(i, 1, 51) - 0.5) * 2.6, z = cz + (hash(i, 2, 51) - 0.5) * 2.6; if (clear(x, -z, 0) && Math.abs(x) > 1.5) grass(x, -z, 0.22 + 0.42 * hash(i, 3, 51), i + 400, Math.abs(x) < 12 && z < 60 ? 17 : 9); }
  return D; }
