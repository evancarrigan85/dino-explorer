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
export const WALK = 96, SUN: [number, number] = [-1.5, -0.55];
/** which foot: 0 one of ours, 1 a three-toed horse's, 2 round and heavy, 3 a bird's, 4 a hare's, 5 two halves, 6 a cat's or a hyena's */
type Foot = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type Act = 'feed' | 'alert' | 'look' | 'rest';
/** `way`: seconds, metres across (right is +), metres ahead, and what it does when it stands there */
export interface Actor { id: string; name: string; sheet: string; foot: Foot; print: [number, number]; deep: number; way: [number, number, number, Act?][] }
// (about 0.8 metres a second, worked out from the prints: ruiz2022. North is straight ahead, for every walker: cherin2021)
const V = 0.8, LATE = 3.5, along = (x: number, z0: number, late: number): Actor['way'] => Array.from({ length: 32 }, (_, i) => { const t = (i - 3) * 5; return [t + late, x + 0.05 * Math.sin(i * 0.55), z0 + t * V]; });
// (a herd keeps its places as it goes: spread like the seeds of a sunflower, each a little to one side of its own spot, so nobody walks through anybody)
const herd = (id: string, name: string, sheet: string, foot: Foot, print: [number, number], deep: number, n: number, way: Actor['way'], wide: number): Actor[] => Array.from({ length: n }, (_, k) => { const R = wide * 0.62 * Math.sqrt((k + 0.4) / n), A = k * 2.4 + 0.7, j = wide * 0.07; return { id: id + k, name, sheet, foot, print, deep, way: way.map(([t, x, z, a], i) => [Math.max(0, t + (i && i < way.length - 1 ? (hash(k, i, 1) - 0.5) * 0.4 : 0)), x + R * Math.cos(A) + (hash(k, i, 3) - 0.5) * j, z + R * Math.sin(A) + (hash(k, i, 5) - 0.5) * j, a]) }; });
const AF = 'Australopithecus afarensis';
/** who is here: the animals whose prints are named from this same ash, and no others. The names are the scene file's (content/dioramas/laetoli.json) */
export const ACTORS: Actor[] = [
  { id: 'g1', name: AF, sheet: 'l-small', foot: 0, print: [0.18, 0.082], deep: 0.9, way: along(-0.42, 0.75, 0) },
  { id: 'g2', name: AF, sheet: 'l-lead', foot: 0, print: [0.215, 0.1], deep: 1, way: along(0.2, 1.6, 0) },
  { id: 'g3', name: AF, sheet: 'l-next', foot: 0, print: [0.215, 0.1], deep: 1, way: along(0.2, 1.6, LATE) },   // (the very same way, a few steps later: so its feet come down in the first one's prints)
  ...herd('hare', 'Hares', 'l-hare', 4, [0.06, 0.03], 0.7, 2, [[0, -2.7, 13.5, 'alert'], [7.5, -2.7, 13.5, 'alert'], [9.5, -8, 20], [30, -9, 23, 'feed'], [132, -10, 24, 'feed']], 1.6),
  ...herd('fowl', 'Guineafowl', 'l-fowl', 3, [0.075, 0.075], 0.75, 8, [[0, -5.4, 24, 'feed'], [17, -5, 25.5, 'feed'], [22, -10, 33], [40, -13, 38, 'feed'], [80, -11, 48], [132, -12, 52, 'feed']], 3.6),
  ...herd('dik', 'Tiny antelopes', 'l-dikdik', 5, [0.035, 0.028], 0.75, 6, [[0, -4.6, 36.5, 'feed'], [32, -4.6, 36.5, 'alert'], [38, -4.8, 37, 'alert'], [42.5, -12, 47], [62, -12, 50, 'feed'], [132, -14, 53, 'feed']], 3.8),
  { id: 'mare', name: 'Hipparion', sheet: 'l-horse', foot: 1, print: [0.1, 0.09], deep: 0.95, way: [[0, -30, 20, 'feed'], [46, -26, 24], [51.5, -9, 53], [57, -4.4, 70], [68, -12, 92, 'alert'], [84, -17.5, 85, 'feed'], [132, -19, 87, 'feed']] },
  { id: 'horse', name: 'Hipparion', sheet: 'l-horse', foot: 1, print: [0.1, 0.09], deep: 0.95, way: [[0, -33, 17, 'feed'], [46.5, -30, 20], [52.8, -11.4, 51], [58.4, -6.6, 68], [70, -13, 86, 'feed'], [90, -16, 80, 'alert'], [132, -17.5, 82, 'feed']] },
  { id: 'foal', name: 'Hipparion', sheet: 'l-foal', foot: 1, print: [0.075, 0.066], deep: 0.8, way: [[0, -31.7, 21.3, 'feed'], [46, -27.7, 25.3], [51.5, -10.7, 54.3], [57, -6.1, 71.3], [68, -13.7, 93.3, 'alert'], [84, -19.2, 86.3, 'feed'], [132, -20.7, 88.3, 'feed']] },
  ...herd('ant', 'Gazelle-sized antelopes', 'l-antelope', 5, [0.07, 0.055], 0.9, 6, [[0, 14, 66, 'feed'], [30, 13, 70, 'feed'], [54, 14, 74, 'alert'], [60, 21, 88], [92, 13, 104, 'feed'], [132, 10, 110, 'feed']], 11),
  { id: 'gir', name: 'Giraffes', sheet: 'l-giraffe', foot: 5, print: [0.2, 0.15], deep: 1, way: [[0, -13, 62, 'look'], [24, -13.5, 63, 'look'], [58, -20, 86], [78, -17, 108, 'look'], [132, -12, 122, 'look']] },
  { id: 'gir2', name: 'Giraffes', sheet: 'l-giraffe', foot: 5, print: [0.2, 0.15], deep: 1, way: [[0, -21, 70, 'look'], [30, -21, 71, 'look'], [66, -27, 92], [86, -22, 115, 'look'], [132, -19, 128, 'look']] },
  { id: 'rhi', name: 'Rhinoceros', sheet: 'l-rhino', foot: 1, print: [0.24, 0.23], deep: 1, way: [[0, -34, 66, 'feed'], [40, -31, 72, 'feed'], [90, -29, 92, 'feed'], [132, -24, 104, 'feed']] },
  { id: 'el', name: 'Elephant relatives', sheet: 'l-elephant', foot: 2, print: [0.42, 0.38], deep: 1, way: [[0, -62, 118], [66, -34, 126], [132, 2, 140]] },
  { id: 'el2', name: 'Elephant relatives', sheet: 'l-elephant-calf', foot: 2, print: [0.24, 0.22], deep: 1, way: [[0, -67, 116.5], [66, -39, 124.5], [132, -3.5, 138.5]] },
];
export const sheetOf = (id: string): Sheet => { const s = castSheet(id); if (!s) throw Error('no sheet ' + id); return s; };
/** where one is at a moment: its way, with the corners walked round */
function on(a: Actor, t: number): [number, number] { const at = (t: number) => { const w = a.way; if (t <= w[0][0]) return [w[0][1], w[0][2]]; for (let i = 1; i < w.length; i++) if (t < w[i][0]) { const u = (t - w[i - 1][0]) / Math.max(0.01, w[i][0] - w[i - 1][0]); return [w[i - 1][1] + (w[i][1] - w[i - 1][1]) * u, w[i - 1][2] + (w[i][2] - w[i - 1][2]) * u]; } const e = w[w.length - 1]; return [e[1], e[2]]; }; let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const p = at(t + k * 0.35); x += p[0] / 7; z += p[1] / 7; } return [x, -z]; }
interface Live { a: Actor; sheet: Sheet; m: Mover; h: number; still: number; act?: Act }
/** the whole scene, walked through in small steps, so that any moment comes out the same however it was reached */
export class Walk {
  t = 0; prints: Print[] = []; private L: Live[] = []; static STEP = 1 / 24;
  constructor() { this.reset(); }
  private static FROM = -9;   // (they were walking before we came; and the one behind sets out from the very spot the first set out from, on the same foot, so many seconds later)
  private static born = (a: Actor) => Walk.FROM + (a.id === 'g3' ? LATE : 0);
  private reset() { this.t = Walk.FROM; this.prints = []; this.L = ACTORS.map((a, i) => { const sheet = sheetOf(a.sheet), [x, z] = on(a, Walk.born(a)), [x1, z1] = on(a, Walk.born(a) + 6); return { a, sheet, m: new Mover(BODIES[sheet.id], sheet.len, a.foot === 0 ? 0.4 : i * 1.7), h: Math.hypot(x1 - x, z1 - z) > 0.3 ? Math.atan2(z1 - z, x1 - x) : hash(i, 9) * 6.28, still: 0 }; }); for (const l of this.L) { const [x, z] = on(l.a, Walk.born(l.a)); l.m.to(x, z, l.h, Walk.STEP); } }
  private step() { this.t += Walk.STEP; const dt = Walk.STEP; for (const l of this.L) { if (this.t < Walk.born(l.a) + Walk.STEP / 2) continue; const [x, z] = on(l.a, this.t), [x1, z1] = on(l.a, this.t + 0.5), v = Math.hypot(x1 - x, z1 - z) / 0.5, want = v > 0.08 ? Math.atan2(z1 - z, x1 - x) : l.h; let d = want - l.h; d = Math.atan2(Math.sin(d), Math.cos(d)); l.h += d * (1 - Math.exp(-dt * 3.2)); l.still = v < 0.08 ? l.still + dt : 0; if (v < 0.08) { let i = l.a.way.findIndex(w => w[0] > this.t); if (i < 0) i = l.a.way.length; l.act = l.a.way[Math.max(0, i - 1)][3]; }
      const was = l.m.feet.map(f => f.down); l.m.to(x, z, l.h, dt, want); if (l.m.go > 0.25) l.m.feet.forEach((f, i) => { if (f.down && !was[i]) { const [pl, pw] = l.a.print; if (l.a.id === 'g3') { const o = this.prints.find(q => q.kind === 0 && Math.hypot(q.x - f.x, q.z - f.z) < pl * 0.6); if (o) { o.trod = true; o.w = pw * 1.14; o.l = pl * 1.05; return; } } const u = l.a.foot === 0 ? 0.16 : 0; this.prints.push({ x: f.x - Math.cos(l.h) * pl * u, z: f.z - Math.sin(l.h) * pl * u, h: l.h + (l.a.foot === 0 ? (i % 2 ? -1 : 1) * 0.07 : 0), l: pl, w: pw, kind: l.a.foot, deep: l.a.deep * (0.86 + 0.14 * hash(f.x, f.z)), side: i % 2 ? -1 : 1 }); } }); } }
  /** go to a moment */
  to(t: number) { if (t < this.t - 1e-6) this.reset(); while (this.t + Walk.STEP <= t) this.step(); }
  beings(): Being[] { const t = this.t; return this.L.map((l, i) => { const [x, z] = on(l.a, t), e = sm(0.4, 1.6, l.still), more: Partial<Now> = { seed: i * 1.7 }; if (e) { const c = Math.sin(t * 0.35 + i * 2.1); if (l.act === 'feed') { more.feed = e * sm(-0.5, 0.1, c); more.alert = e * sm(-0.3, -0.7, c) * 0.8; } else if (l.act === 'alert') more.alert = e; else if (l.act === 'look') { more.alert = e * 0.4; more.look = 0.4 * Math.sin(t * 0.5 + i); } } if (l.a.foot === 0) { more.look = 0.5 * Math.sin(t * 0.31 + i * 2.3) * sm(-0.2, 0.5, Math.sin(t * 0.17 + i)); more.alert = 0.2; } return { sheet: l.sheet, name: l.a.name, x, z, h: l.h, N: l.m.now(t, more) }; }); }
}
/** where the first walker is, for the reader to follow; the reader stops when the walk is over */
export function leader(t: number): V3 { const [x, z] = on(ACTORS[1], Math.min(t, WALK)); return [x, 0, z]; }
/** how the reader is led, second by second: how far round the walkers to stand (0 is right behind them, and west of north is less), and how far to turn the head aside from
 *  them, so that what the line below speaks of stands clear of their backs. It opens in front, on their faces, and swings round behind */
const LOOK: [number, number, number][] = [[0, -2.55, 0], [4.5, -2.2, 0], [14, -0.42, 0], [27, -0.40, 0], [31, -0.30, -0.13], [40, -0.30, -0.13], [47, -0.52, -0.12], [54, -0.46, -0.13], [62, -0.36, -0.05], [92, -0.34, 0], [101, -0.26, 0.05], [118, -0.26, 0.05], [121, -0.05, 0], [132, -0.05, 0]];
export const led = (t: number): [number, number] => { for (let i = 1; i < LOOK.length; i++) if (t < LOOK[i][0]) { const a = LOOK[i - 1], b = LOOK[i], u = sm(a[0], b[0], t); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } const e = LOOK[LOOK.length - 1]; return [e[1], e[2]]; };

const mixC = (a: string, b: string, u: number): V3 => { const p = rgbOf(a), q = rgbOf(b); return [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * u) as V3; };
/** thorn trees, bushes and grass, each built of separate strokes with a place of their own in the air, so that they turn as you walk by */
// (open ground where something is to be seen: where the little antelopes stand, where the horses come through, and beside the walkers as they set out)
const CLEAR = [[-4.6, 36.5, 4.6], [-7, 30, 3], [-9, 51, 5], [-7, 58, 5], [-5, 66, 4.6]];
const makers = (D: Dab[]) => {
  const limb = (p: V3, q: V3, w: number, c: V3, sway = 0) => D.push({ p, n: [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c, s: w, tall: 1, lean: 0, sway, kind: 2 });
  const tree = (x: number, z: number, H: number, k: number) => { const bark = mixC('#6d5a48', '#8f7a62', hash(k, 1)), lean = (hash(k, 2) - 0.5) * 0.8, f: V3 = [x + lean * 0.5, H * 0.42, z]; limb([x, 0, z], f, 0.045 * H, bark); const n = 5 + Math.floor(hash(k, 3) * 3); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + hash(k, i, 4), r = H * (0.26 + 0.3 * hash(k, i, 5)), top: V3 = [f[0] + Math.cos(a) * r + lean, H * (0.78 + 0.16 * hash(k, i, 6)), f[2] + Math.sin(a) * r], mid: V3 = [f[0] + (top[0] - f[0]) * 0.55, f[1] + (top[1] - f[1]) * 0.45, f[2] + (top[2] - f[2]) * 0.55]; limb(f, mid, 0.022 * H, bark); limb(mid, top, 0.013 * H, bark);
      const R = H * (0.24 + 0.1 * hash(k, i, 7)), m = Math.round(70 + H * 14); for (let j = 0; j < m; j++) { const b = hash(k * 31 + i, j, 1) * 6.28, u = Math.sqrt(hash(k * 31 + i, j, 2)), v = hash(k * 31 + i, j, 3), nx = Math.cos(b) * u, nz = Math.sin(b) * u, ny = (v - 0.35) * 0.42 * Math.sqrt(1 - u * u * 0.8); D.push({ p: [top[0] + nx * R, top[1] + ny * R, top[2] + nz * R], n: [nx * 0.7, 0.25 + ny * 2.2, nz * 0.7], c: mixC(hash(k, j, 8) > 0.5 ? '#6f7f45' : '#58693a', '#a39f58', hash(k, j, 9) * 0.8), s: H * (0.022 + 0.024 * hash(i, j, 4)), tall: 0.46, lean: (hash(i, j, 5) - 0.5) * 1.1, sway: 0.5, kind: 0 }); } } };
  const bush = (x: number, z: number, H: number, k: number) => { const n = Math.round(26 + H * 26); for (let i = 0; i < 5; i++) limb([x, 0, z], [x + (hash(k, i, 1) - 0.5) * H, H * 0.7, z + (hash(k, i, 2) - 0.5) * H], 0.014, mixC('#6d5a48', '#8f7a62', hash(k, i))); for (let j = 0; j < n; j++) { const a = hash(k, j, 3) * 6.28, u = Math.sqrt(hash(k, j, 4)), v = hash(k, j, 5), nx = Math.cos(a) * u, nz = Math.sin(a) * u, ny = v * Math.sqrt(1.05 - u * u); D.push({ p: [x + nx * H * 0.75, H * (0.2 + 0.85 * ny), z + nz * H * 0.75], n: [nx, ny + 0.2, nz], c: mixC('#5c6c3c', '#a0a05a', hash(k, j, 6)), s: H * (0.07 + 0.06 * hash(k, j, 7)), tall: 0.55, lean: (hash(k, j, 8) - 0.5) * 2, sway: 0.4, kind: 0, broad: true }); } };
  const grass = (x: number, z: number, H: number, k: number, n: number) => { for (let i = 0; i < n; i++) { const a = hash(k, i, 1) * 6.28, r = hash(k, i, 2) * H * 0.28, o = 0.25 + 0.75 * hash(k, i, 3); D.push({ p: [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], n: [Math.cos(a) * 0.34, 1, Math.sin(a) * 0.34], c: mixC(hash(k, i, 4) > 0.45 ? '#c0a862' : '#8a944f', '#e2d199', hash(k, i, 5) * 0.7), s: 0.0065 + 0.005 * hash(k, i, 6), tall: H * o, lean: H * 0.16, sway: 0.09 * H, kind: 1 }); } };
  return { limb, tree, bush, grass }; };
export function plants(): Dab[] {
  const D: Dab[] = [], { tree, bush, grass } = makers(D);
  // trees stand in loose groves with open ground between, thicker on the left; none in the walkers' way
  [[-9, 27, 5.2], [-13.5, 33, 6.3], [-17, 24, 4.6], [-22, 44, 6.8], [-31, 38, 5.4], [-12, 58, 6], [9.5, 43, 5.8], [15, 50, 6.6], [24, 58, 5.6], [31, 40, 6.2], [13, 86, 6.4], [-6.5, 92, 5.8], [-28, 74, 6.6], [40, 82, 6.8], [22, 104, 6.6], [-16, 112, 6.4], [6.5, 118, 7], [-44, 60, 6.2], [52, 60, 6], [-40, 104, 6.8], [34, 124, 7], [-10, 134, 6.6], [-24, 138, 6], [-34, 128, 7], [9, 146, 6.4], [-3.5, 158, 6.8], [-18, 162, 6.2], [20, 150, 6.8], [-52, 96, 6.4], [-9.5, 74, 5.6], [12, -12, 5.6], [-15, -14, 6]].forEach(([x, z, H], i) => tree(x, -z, H, i + 3));
  // thickets of bushes with open ground between them, and some grass, but not much (genise2018: “poor grass cover”)
  for (let c = 0; c < 62; c++) { const cz = -12 + hash(c, 2, 40) * 168, side = hash(c, 1, 40) < 0.62 ? -1 : 1, cx = side * (5.2 + Math.pow(hash(c, 4, 40), 1.3) * (16 + Math.abs(cz) * 0.32)), n = 2 + Math.floor(hash(c, 5, 40) * 5); for (let i = 0; i < n; i++) { const x = cx + (hash(c, i, 41) - 0.5) * 4.6, z = cz + (hash(c, i, 42) - 0.5) * 4.6; if (Math.abs(x) > 3.6 && !CLEAR.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) && !(x > 2 && x < 9 && z < 14)) bush(x, -z, 0.4 + 0.95 * hash(c, i, 43), c * 7 + i + 60); } }
  for (let i = 0; i < 700; i++) { const c = Math.floor(i / 7), cx = (hash(c, 1, 50) - 0.5) * 44, cz = -9 + hash(c, 2, 50) * 118, x = cx + (hash(i, 1, 51) - 0.5) * 2.6, z = cz + (hash(i, 2, 51) - 0.5) * 2.6; if (Math.abs(x) > 1.6) grass(x, -z, 0.2 + 0.36 * hash(i, 3, 51), i + 400, Math.abs(x) < 12 ? 15 : 8); }
  return D; }

/** the dig, long after: the trench cleared down to the old ground (west and east side, north and south end, metres), dry grass and thorn trees round it, pegs and string along
 *  its edges, and a brush. The trail was cleared by hand (leakey1981); how the trench lay and what stood round it are this picture's */
export const DIG: [number, number, number, number] = [-1.75, 1.7, -98, -60];
export function digSite(): Dab[] { const D: Dab[] = [], { limb, tree, bush, grass } = makers(D), [w, e, n, s] = DIG, wood = rgbOf('#b98f5a'), line = rgbOf('#efe6d0');
  for (const x of [w - 0.16, e + 0.16]) for (let z = n; z <= s; z += 2) { limb([x, 0, z], [x + 0.02 * Math.sin(z), 0.34, z], 0.018, wood); if (z < s) limb([x, 0.29, z], [x, 0.28, z + 2], 0.0055, line); }
  for (let i = 0; i < 640; i++) { const x = (hash(i, 1, 70) - 0.5) * 46, z = n - 16 + hash(i, 2, 70) * 60; if (x > w - 0.35 && x < e + 0.35 && z > n - 0.3) continue; grass(x, z, 0.16 + 0.3 * hash(i, 3, 70), i + 900, Math.abs(x) < 9 ? 13 : 7); }
  [[-15, -112, 4.6], [-24, -124, 5], [17, -120, 4.8], [30, -134, 5.4], [-7, -146, 5], [8, -158, 5.4], [-40, -140, 5.4], [44, -150, 5.6]].forEach(([x, z, H], i) => tree(x, z, H, i + 90)); for (let i = 0; i < 16; i++) bush((hash(i, 1, 80) - 0.5) * 60, n - 6 - hash(i, 2, 80) * 40, 0.4 + 0.4 * hash(i, 3, 80), i + 700);
  // (the brush: a wooden handle and a row of bristles, laid down beside the prints)
  limb([0.86, 0.02, -78.3], [0.98, 0.035, -78.52], 0.022, wood); for (let i = 0; i < 26; i++) limb([0.80 + 0.055 * (i % 13) / 12, 0.02, -78.26 + 0.03 * (i % 13) / 12], [0.74 + 0.08 * (i % 13) / 12, 0.006, -78.14 + 0.03 * (i % 13) / 12], 0.007, rgbOf(i % 2 ? '#6b4a30' : '#8a6644'));
  return D; }
