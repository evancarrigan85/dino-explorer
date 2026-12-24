// Laetoli, 3.66 million years ago, from the ground: who walks where, minute by minute, and what grows there. The walkers' own steps make the footprints (each print is where
// a foot of the body really came down), so the trail you see at the end is the walk you have just been on.
import { castSheet } from '../creatures';
import type { Sheet } from '../creatures/draw';
import { BODIES } from '../creatures/body/plans';
import { Mover } from '../creatures/body/mover';
import type { Now } from '../creatures/body/pose';
import { rgbOf, type Being, type Dab, type Eye, type Print, type V3 } from './stage';
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const WALK = 96, SUN: [number, number] = [-1.5, -0.55];
/** which foot: 0 one of ours, 1 a three-toed horse's, 2 round and heavy, 3 a bird's, 4 a hare's, 5 two halves, 6 a cat's or a hyena's */
type Foot = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type Act = 'feed' | 'alert' | 'look' | 'browse';
/** `way`: seconds, metres across (right is +), metres ahead, and what it does when it stands there */
export interface Actor { id: string; name: string; sheet: string; foot: Foot; print: [number, number]; deep: number; way: [number, number, number, Act?][] }
// (about 0.8 metres a second, worked out from the prints: ruiz2022. North is straight ahead, for every walker: cherin2021)
const V = 0.8, LATE = 3.5, along = (x: number, z0: number, late: number): Actor['way'] => Array.from({ length: 32 }, (_, i) => { const t = (i - 3) * 5; return [t + late, x + 0.05 * Math.sin(i * 0.55), z0 + t * V]; });
// (a herd keeps its places as it goes: spread like the seeds of a sunflower, each a little to one side of its own spot, so nobody walks through anybody. `late`: each goes so many
// seconds after the one before it, so that they string out in single file as they run, and gather again where they stop)
const herd = (id: string, name: string, sheet: string, foot: Foot, print: [number, number], deep: number, n: number, way: Actor['way'], wide: number, late = 0): Actor[] => Array.from({ length: n }, (_, k) => { const R = wide * 0.62 * Math.sqrt((k + 0.4) / n), A = k * 2.4 + 0.7, j = wide * 0.07; return { id: id + k, name, sheet, foot, print, deep, way: way.map(([t, x, z, a], i) => [Math.max(0, t + (i && i < way.length - 1 ? k * late + (hash(k, i, 1) - 0.5) * 0.4 : 0)), x + R * Math.cos(A) + (hash(k, i, 3) - 0.5) * j, z + R * Math.sin(A) + (hash(k, i, 5) - 0.5) * j, a]) }; });
const AF = 'Australopithecus afarensis';
/** who is here: the animals whose prints are named from this same ash, and no others. The names are the scene file's (content/dioramas/laetoli.json) */
export const ACTORS: Actor[] = [
  // (the small one walks on the left of the others’ trail, where its prints are, and last: how far behind it was, nobody knows)
  { id: 'g1', name: AF, sheet: 'l-small', foot: 0, print: [0.18, 0.082], deep: 0.9, way: along(-0.3, -3.1, 0) },
  { id: 'g2', name: AF, sheet: 'l-lead', foot: 0, print: [0.215, 0.1], deep: 1, way: along(0.2, 1.6, 0) },
  { id: 'g3', name: AF, sheet: 'l-next', foot: 0, print: [0.215, 0.1], deep: 1, way: along(0.2, 1.6, LATE) },   // (the very same way, a few steps later: so its feet come down in the first one's prints)
  // the hares freeze first and then bolt; the guineafowl run on ahead in single file, stop to peck, and have to run again
  ...herd('hare', 'Hares', 'l-hare', 4, [0.06, 0.03], 0.7, 2, [[0, -3.2, 12.6, 'alert'], [7.5, -3.2, 12.6, 'alert'], [9.5, -8, 20], [30, -9, 23, 'feed'], [132, -10, 24, 'feed']], 1.6),
  ...herd('fowl', 'Guineafowl', 'l-fowl', 3, [0.075, 0.075], 0.75, 8, [[0, -0.1, 10.2, 'feed'], [0.7, -0.1, 10.2], [4.2, 2.1, 18.4, 'feed'], [9.4, 2.1, 18.4, 'alert'], [13.4, 6.4, 26.5, 'feed'], [21, 6.4, 26.5, 'alert'], [25, 13.5, 32, 'feed'], [60, 16, 38, 'feed'], [80, 19, 44], [132, 20, 50, 'feed']], 2, 0.28),
  // the tiny antelopes stand and stare until the walkers are near, then go off in zigzags
  ...herd('dik', 'Tiny antelopes', 'l-dikdik', 5, [0.035, 0.028], 0.75, 6, [[0, -6, 33, 'feed'], [28.6, -6, 33, 'alert'], [36, -6, 33, 'alert'], [37.2, -7.4, 37.4], [38.6, -12.4, 38.6], [40, -13, 43.4], [42, -19, 46], [62, -19, 50, 'feed'], [132, -21, 53, 'feed']], 3.8),
  // the horses come down out of the north in a hurry, see the walkers, stop short, and wheel away; the foal, which has crossed behind its mother as foals do, ends up on her far side
  { id: 'mare', name: 'Hipparion', sheet: 'l-horse', foot: 1, print: [0.1, 0.09], deep: 0.95, way: [[0, -27, 84, 'feed'], [46, -25.4, 81.4], [51, -15.4, 65.4], [55, -6.8, 51.8, 'alert'], [59.2, -6.8, 51.8, 'alert'], [61, -11, 46.6], [64, -21.5, 40], [68, -29, 38, 'alert'], [80, -31, 39, 'feed'], [132, -32, 41, 'feed']] },
  { id: 'horse', name: 'Hipparion', sheet: 'l-horse', foot: 1, print: [0.1, 0.09], deep: 0.95, way: [[0, -30.5, 88, 'feed'], [46.6, -28.4, 85], [52, -17.2, 67], [55.8, -9.8, 55, 'alert'], [59.6, -9.8, 55, 'alert'], [61.6, -14.6, 49.4], [64.8, -24.6, 43.6], [69, -32, 42.6, 'alert'], [90, -34.4, 43, 'feed'], [132, -35, 44, 'feed']] },
  { id: 'foal', name: 'Hipparion', sheet: 'l-foal', foot: 1, print: [0.075, 0.066], deep: 0.8, way: [[0, -29, 82, 'feed'], [46.2, -26.6, 79.4], [49, -20.6, 71.4], [52.4, -12, 62.6], [55.5, -9.3, 51.4, 'alert'], [58.9, -9.3, 51.4, 'alert'], [60.6, -13.2, 45.2], [63.7, -23.6, 38.2], [67.6, -31.4, 35.8, 'alert'], [80, -33.4, 36.6, 'feed'], [132, -34.4, 38.6, 'feed']] },
  ...herd('ant', 'Gazelle-sized antelopes', 'l-antelope', 5, [0.07, 0.055], 0.9, 6, [[0, 14, 66, 'feed'], [30, 13, 70, 'feed'], [54, 14, 74, 'alert'], [60, 21, 88], [92, 13, 104, 'feed'], [132, 10, 110, 'feed']], 11),
  { id: 'gir', name: 'Giraffes', sheet: 'l-giraffe', foot: 5, print: [0.2, 0.15], deep: 1, way: [[0, -9.6, 65.6, 'browse'], [84, -9.6, 65.6, 'look'], [90, -9.6, 65.6], [112, -15, 82, 'look'], [132, -16, 84, 'look']] },
  { id: 'gir2', name: 'Giraffes', sheet: 'l-giraffe', foot: 5, print: [0.2, 0.15], deep: 1, way: [[0, -6.6, 70.4, 'browse'], [79, -6.6, 70.4, 'look'], [87, -6.6, 70.4], [110, -11, 90, 'browse'], [132, -11, 90, 'browse']] },
  { id: 'rhi', name: 'Rhinoceros', sheet: 'l-rhino', foot: 1, print: [0.24, 0.23], deep: 1, way: [[0, -34, 66, 'feed'], [40, -31, 72, 'feed'], [90, -29, 92, 'feed'], [132, -24, 104, 'feed']] },
  { id: 'el', name: 'Elephant relatives', sheet: 'l-elephant', foot: 2, print: [0.42, 0.38], deep: 1, way: [[0, -62, 118], [66, -34, 126], [132, 2, 140]] },
  { id: 'el2', name: 'Elephant relatives', sheet: 'l-elephant-calf', foot: 2, print: [0.24, 0.22], deep: 1, way: [[0, -67, 116.5], [66, -39, 124.5], [132, -3.5, 138.5]] },
];
// The ash was trodden before the walkers came: the prints here were made over days and weeks, and at one spot 373 of 529 were the tiny antelopes' (masao2016). So their little
// trails lie everywhere, with a few of the bigger antelopes', the guineafowl's, the hares' and the horses' among them, softer than the fresh ones, and no two of them go the same way
const OLD: Print[] = (() => { const P: Print[] = [], trail = (who: 'dik' | 'ant' | 'fowl' | 'hare' | 'horse', x: number, ahead: number, way: number, n: number, k: number) => { let z = -ahead, h = -way; const step = { dik: 0.24, ant: 0.46, fowl: 0.23, hare: 0.78, horse: 0.6 }[who]; for (let i = 0; i < n; i++) { h += (hash(k, i, 91) - 0.5) * 0.16; x += Math.cos(h) * step; z += Math.sin(h) * step; const side = i % 2 ? -1 : 1, put = (on: number, off: number, l: number, w: number, kind: number, deep: number) => P.push({ x: x + Math.cos(h) * on - Math.sin(h) * off, z: z + Math.sin(h) * on + Math.cos(h) * off, h: h + (hash(k, i, 92) - 0.5) * 0.2, l, w, kind, deep: deep * (0.75 + 0.25 * hash(k, i, 93)), side });
      if (who === 'dik') put(0, side * 0.045, 0.038, 0.031, 5, 0.82); else if (who === 'ant') put(0, side * 0.07, 0.07, 0.056, 5, 0.72); else if (who === 'fowl') put(0, side * 0.03, 0.075, 0.075, 3, 0.6); else if (who === 'horse') put(0, side * 0.085, 0.105, 0.095, 1, 0.8); else { put(0, 0.012, 0.05, 0.026, 4, 0.55); put(0.13, -0.012, 0.05, 0.026, 4, 0.55); put(0.3, 0.05, 0.062, 0.03, 4, 0.6); put(0.31, -0.05, 0.062, 0.03, 4, 0.6); } } };
  // (a few by hand, where the reader first stands: one file of guineafowl right across the front, and the antelopes that went over them)
  trail('fowl', 1.75, -6.75, 2.72, 13, 1); trail('fowl', 1.6, -6.2, 2.62, 12, 2); trail('ant', 0.35, -7.4, 1.05, 9, 3); trail('dik', 1.9, -4.6, 2.95, 16, 4); trail('dik', -0.6, -6.4, 0.35, 15, 5); trail('hare', 2.6, -3.2, 2.5, 5, 6);
  // (and the one spot where nearly every print is theirs: where the walk goes by as the line says so)
  // (and a horse’s, from the reader’s feet to where the horses come and stand: three toes, as the line says)
  trail('horse', 1.95, 32, 1.83, 32, 7); trail('horse', 2.7, 32.6, 1.9, 30, 8);
  for (let i = 0; i < 11; i++) trail('dik', 2.7 - 0.5 * hash(i, 5, 95), 16.9 + 0.86 * i, 1.9 + 1.1 * hash(i, 6, 95), 13 + Math.floor(hash(i, 7, 95) * 5), i + 240);
  for (let i = 0; i < 26; i++) trail('dik', -1.6 + 4.4 * hash(i, 1, 95), 17.6 + 11 * hash(i, 2, 95), hash(i, 3, 95) * 6.28, 10 + Math.floor(hash(i, 4, 95) * 9), i + 200);
  for (let i = 0; i < 92; i++) { const q = hash(i, 1, 94), who = q < 0.66 ? 'dik' : q < 0.82 ? 'ant' : q < 0.93 ? 'fowl' : 'hare'; trail(who, (hash(i, 2, 94) - 0.5) * 13, -3 + hash(i, 3, 94) * 104, hash(i, 4, 94) * 6.28, 9 + Math.floor(hash(i, 5, 94) * 12), i + 20); } return P; })();
export const sheetOf = (id: string): Sheet => { const s = castSheet(id); if (!s) throw Error('no sheet ' + id); return s; };
/** where one is at a moment: its way, with the corners walked round */
function on(a: Actor, t: number): [number, number] { const at = (t: number) => { const w = a.way; if (t <= w[0][0]) return [w[0][1], w[0][2]]; for (let i = 1; i < w.length; i++) if (t < w[i][0]) { const u = (t - w[i - 1][0]) / Math.max(0.01, w[i][0] - w[i - 1][0]); return [w[i - 1][1] + (w[i][1] - w[i - 1][1]) * u, w[i - 1][2] + (w[i][2] - w[i - 1][2]) * u]; } const e = w[w.length - 1]; return [e[1], e[2]]; }; let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const p = at(t + k * 0.35); x += p[0] / 7; z += p[1] / 7; } return [x, -z]; }
const TURN = -0.98;   // (a head turns with the neck and the shoulders: how much of `look` a radian needs, and `look` counts to the left)
/** what each walker has its mind on, and when: an animal, the reader (`you`), or the ground at its feet (`down`). The small one looks at everything, the one behind watches where it puts
 *  its feet, and the leader looks ahead. That is ours: no footprint says where anybody looked */
const MIND: Record<string, [from: number, to: number, at: string][]> = {
  g1: [[-9, 3.6, 'you'], [5, 8.6, 'hare0'], [14.5, 19, 'down'], [20.5, 24, 'fowl2'], [29.4, 38.6, 'dik0'], [49.6, 62, 'mare'], [66, 72.5, 'gir'], [74, 80.5, 'you'], [84, 88, 'down'], [99, 103, 'you']],
  g2: [[9.8, 13, 'fowl0'], [31.5, 34.5, 'dik1'], [53, 59, 'horse'], [71, 75, 'gir2']], g3: [[12.6, 27.5, 'down'], [31, 36.4, 'dik2'], [50.6, 61, 'foal'], [68, 71, 'gir'], [82, 91, 'down']] };
interface Live { a: Actor; sheet: Sheet; m: Mover; h: number; still: number; act?: Act }
/** the whole scene, walked through in small steps, so that any moment comes out the same however it was reached */
export class Walk {
  t = 0; prints: Print[] = []; private L: Live[] = []; static STEP = 1 / 24;
  constructor() { this.reset(); }
  private static FROM = -12;   // (they were walking before we came; and the one behind sets out from the very spot the first set out from, on the same foot, so many seconds later)
  private static born = (a: Actor) => Walk.FROM + (a.id === 'g3' ? LATE : 0);
  private reset() { this.t = Walk.FROM; this.prints = [...OLD]; this.L = ACTORS.map((a, i) => { const sheet = sheetOf(a.sheet), [x, z] = on(a, Walk.born(a)), [x1, z1] = on(a, Walk.born(a) + 6); return { a, sheet, m: new Mover(BODIES[sheet.id], sheet.len, a.foot === 0 ? 0.4 : i * 1.7), h: Math.hypot(x1 - x, z1 - z) > 0.3 ? Math.atan2(z1 - z, x1 - x) : hash(i, 9) * 6.28, still: 0 }; }); for (const l of this.L) { const [x, z] = on(l.a, Walk.born(l.a)); l.m.to(x, z, l.h, Walk.STEP); } }
  private step() { this.t += Walk.STEP; const dt = Walk.STEP; for (const l of this.L) { if (this.t < Walk.born(l.a) + Walk.STEP / 2) continue; const [x, z] = on(l.a, this.t), [x1, z1] = on(l.a, this.t + 0.5), v = Math.hypot(x1 - x, z1 - z) / 0.5, want = v > 0.08 ? Math.atan2(z1 - z, x1 - x) : l.h; let d = want - l.h; d = Math.atan2(Math.sin(d), Math.cos(d)); l.h += d * (1 - Math.exp(-dt * 3.2)); l.still = v < 0.08 ? l.still + dt : 0; if (v < 0.08) { let i = l.a.way.findIndex(w => w[0] > this.t); if (i < 0) i = l.a.way.length; l.act = l.a.way[Math.max(0, i - 1)][3]; }
      const was = l.m.feet.map(f => f.down); l.m.to(x, z, l.h, dt, want); if (l.m.go > 0.25) l.m.feet.forEach((f, i) => { if (f.down && !was[i]) { const [pl, pw] = l.a.print; if (l.a.id === 'g3') { const o = this.prints.find(q => q.kind === 0 && Math.hypot(q.x - f.x, q.z - f.z) < pl * 0.6); if (o) { o.trod = true; o.w = pw * 1.14; o.l = pl * 1.05; return; } } const u = l.a.foot === 0 ? 0.16 : 0; this.prints.push({ x: f.x - Math.cos(l.h) * pl * u, z: f.z - Math.sin(l.h) * pl * u, h: l.h + (l.a.foot === 0 ? (i % 2 ? -1 : 1) * 0.07 : 0), l: pl, w: pw, kind: l.a.foot, deep: l.a.deep * (0.86 + 0.14 * hash(f.x, f.z)), side: i % 2 ? -1 : 1 }); } }); } }
  /** go to a moment */
  to(t: number) { if (t < this.t - 1e-6) this.reset(); while (this.t + Walk.STEP <= t) this.step(); }
  /** everybody, just now; `you`: where the reader stands, for whoever looks that way */
  beings(you: V3 = [0, 0, 0]): Being[] { const t = this.t; return this.L.map((l, i) => { const [x, z] = on(l.a, t), e = sm(0.4, 1.6, l.still), more: Partial<Now> = { seed: i * 1.7 }; if (e) { const c = Math.sin(t * 0.35 + i * 2.1); if (l.act === 'feed' || l.act === 'browse') { more.feed = e * sm(-0.5, 0.1, c); more.high = l.act === 'browse'; more.alert = e * sm(-0.3, -0.7, c) * 0.8; } else if (l.act === 'alert') more.alert = e; else if (l.act === 'look') { more.alert = e * 0.4; more.look = 0.4 * Math.sin(t * 0.5 + i); } }
      if (l.a.foot === 0) { more.alert = 0.2; more.look = 0; more.nod = 0; let free = 1; for (const [a, b, at] of MIND[l.a.id]) { const k = sm(a, a + 0.8, t) * (1 - sm(b - 0.9, b, t)); if (!k) continue; free -= k; if (at === 'down') { more.nod = -0.5 * k; continue; } const o = at === 'you' ? null : this.L.find(q => q.a.id === at)!.a, p = o ? on(o, t) : [you[0], you[2]], d = Math.atan2(p[1] - z, p[0] - x) - l.h; more.look = cl(TURN * Math.atan2(Math.sin(d), Math.cos(d)), -1.35, 1.35) * k; } more.look += 0.16 * free * Math.sin(t * 0.31 + i * 2.3); }
      return { sheet: l.sheet, name: l.a.name, x, z, h: l.h, N: l.m.now(t, more) }; }); }
}
/** where the first walker is, for the reader to follow; the reader stops when the walk is over */
export function leader(t: number): V3 { const [x, z] = on(ACTORS[1], Math.min(t, WALK)); return [x, 0, z]; }
/** where the reader stands, second by second: how far round the walkers (0 is right behind them, less is off to their right), how many metres back from the middle one, how far
 *  the head turns aside from them, and how far down it looks. The first row of each pair is a phone held upright, the second a wide screen */
const SEAT: [number, [number, number, number, number], [number, number, number, number]][] = [
  // the walk begins: the trail runs from the reader's feet to the three of them, and on to the leaning thorn
  [0, [-0.17, 6.1, -0.045, -0.18], [-0.28, 5.6, 0.05, -0.13]], [8, [-0.19, 5.9, -0.05, -0.18], [-0.26, 5.4, 0.05, -0.13]],
  // closer, to see one foot come down in another's print
  [14, [-0.17, 5.3, -0.06, -0.23], [-0.22, 4.4, 0.04, -0.19]], [26, [-0.17, 5.3, -0.06, -0.23], [-0.22, 4.4, 0.04, -0.19]],
  // back, and round to the left, where the antelopes stand; then the horses
  [31, [-0.2, 8, -0.1, -0.14], [-0.22, 6.4, -0.08, -0.11]], [40, [-0.2, 8, -0.1, -0.14], [-0.22, 6.4, -0.08, -0.11]], [45, [-0.2, 7.4, -0.06, -0.16], [-0.22, 6, -0.02, -0.12]],
  [51, [-0.2, 9, -0.15, -0.14], [-0.22, 7, -0.14, -0.1]], [60, [-0.2, 9, -0.15, -0.14], [-0.22, 7, -0.14, -0.1]],
  // out beside them, as they pass under the thorn where the giraffes feed
  [69, [-1.12, 11, 0.01, 0.1], [-1.05, 7.6, 0.03, 0.06]], [83, [-1.12, 11, 0.01, 0.1], [-1.05, 7.6, 0.03, 0.06]],
  // and behind them again, to stand and watch them go; the reader does not move again, so the prints that the ash covers are found, long after, in the same place on the page
  [95, [-0.2, 6, -0.04, -0.19], [-0.24, 5, 0.03, -0.14]], [104, [-0.08, 3.8, 0.0, -0.28], [-0.1, 3.8, 0.04, -0.23]], [132, [-0.08, 3.8, 0.0, -0.28], [-0.1, 3.8, 0.04, -0.23]]];
export const CHILD = 1.1;   // how high a child's eyes are: the reader's, everywhere in this scene
export function seat(t: number, wide: boolean): Eye { const k = wide ? 2 : 1, at = (j: number): number => { for (let i = 1; i < SEAT.length; i++) if (t < SEAT[i][0]) { const a = SEAT[i - 1], b = SEAT[i]; return a[k][j] + (b[k][j] - a[k][j]) * sm(a[0], b[0], t); } return SEAT[SEAT.length - 1][k][j]; };
  const [x, z] = on(ACTORS[2], Math.min(t, WALK)), a = at(0), r = at(1); return { at: [x - Math.sin(a) * r, CHILD, z + Math.cos(a) * r], yaw: a + at(2), pitch: at(3), fov: wide ? 0.82 : 1 }; }
/** and through the small one's eyes: on along the trail, with the others ahead; its head turns to whatever its mind is on (MIND), and tips back for the giraffes */
export function gaze(t: number, b: Being, wide: boolean): Eye { const step = (b.N.phase || 0) * Math.PI * 4; let yaw = 0.12, pitch = -0.1; for (const [from, to, at] of MIND.g1) { const k = sm(from - 0.4, from + 1.6, t) * (1 - sm(to - 1.6, to + 0.4, t)); if (!k || at === 'you') continue; if (at === 'down') { pitch -= 0.2 * k; continue; } const p = on(ACTORS.find(q => q.id === at)!, t); yaw += (cl(Math.atan2(p[0] - b.x, b.z - p[1]), -0.8, 0.8) - 0.12) * (at === 'hare0' ? 0.3 : 0.85) * k; if (at === 'gir') pitch += 0.2 * k; }
  return { at: [b.x + 0.012 * Math.sin(step / 2), 1.04 + 0.016 * Math.sin(step), b.z - 0.1], yaw, pitch, fov: wide ? 0.95 : 1.15 }; }

const mixC = (a: string, b: string, u: number): V3 => { const p = rgbOf(a), q = rgbOf(b); return [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * u) as V3; };
/** thorn trees, bushes and grass, each built of separate strokes with a place of their own in the air, so that they turn as you walk by */
// (open ground where something is to be seen: where the little antelopes stand, where the horses come through, and round the leaning thorn)
const CLEAR = [[-6, 33, 4.8], [-5, 27, 3], [-19, 71, 4], [-15, 65, 4], [-11.5, 59, 4], [-8.5, 54.5, 4.4], [-6, 50, 4.6], [-9, 43.5, 4], [-8, 62, 3.4], [-7.5, 68, 3.6], [-3.6, 13, 3]];
/** the leaning thorn: the one tree in this country you could draw from memory. The walkers make for it, pass under it, and leave it behind (where it stands is a guess) */
export const THORN: [number, number] = [-6.2, 60];
const makers = (D: Dab[]) => {
  const limb = (p: V3, q: V3, w: number, c: V3, sway = 0) => D.push({ p, n: [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c, s: w, tall: 1, lean: 0, sway, kind: 2 });
  const tree = (x: number, z: number, H: number, k: number) => { const bark = mixC('#6d5a48', '#8f7a62', hash(k, 1)), lean = (hash(k, 2) - 0.5) * 0.8, f: V3 = [x + lean * 0.5, H * 0.42, z]; limb([x, 0, z], f, 0.045 * H, bark); const n = 5 + Math.floor(hash(k, 3) * 3); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + hash(k, i, 4), r = H * (0.26 + 0.3 * hash(k, i, 5)), top: V3 = [f[0] + Math.cos(a) * r + lean, H * (0.78 + 0.16 * hash(k, i, 6)), f[2] + Math.sin(a) * r], mid: V3 = [f[0] + (top[0] - f[0]) * 0.55, f[1] + (top[1] - f[1]) * 0.45, f[2] + (top[2] - f[2]) * 0.55]; limb(f, mid, 0.022 * H, bark); limb(mid, top, 0.013 * H, bark);
      const R = H * (0.24 + 0.1 * hash(k, i, 7)), m = Math.round(70 + H * 14); for (let j = 0; j < m; j++) { const b = hash(k * 31 + i, j, 1) * 6.28, u = Math.sqrt(hash(k * 31 + i, j, 2)), v = hash(k * 31 + i, j, 3), nx = Math.cos(b) * u, nz = Math.sin(b) * u, ny = (v - 0.35) * 0.42 * Math.sqrt(1 - u * u * 0.8); D.push({ p: [top[0] + nx * R, top[1] + ny * R, top[2] + nz * R], n: [nx * 0.7, 0.25 + ny * 2.2, nz * 0.7], c: mixC(hash(k, j, 8) > 0.5 ? '#6f7f45' : '#58693a', '#a39f58', hash(k, j, 9) * 0.8), s: H * (0.022 + 0.024 * hash(i, j, 4)), tall: 0.46, lean: (hash(i, j, 5) - 0.5) * 1.1, sway: 0.5, kind: 0 }); } } };
  // an old thorn, bent over by the wind that blows from the left: a trunk that leans far out, one wide flat crown at the end of it, a second lower one that it threw up to balance, and a dead arm
  const thorn = (x: number, z: number, k: number) => { const at = (a: number, h: number, b = 0): V3 => [x + a, h, z + b], bark = mixC('#5f4d3e', '#8a745e', 0.4), old = mixC('#8f8274', '#b3a794', 0.5), arm = (P: V3[], w: number, c = bark) => { for (let i = 1; i < P.length; i++) limb(P[i - 1], P[i], w * (1 - 0.72 * (i - 1) / P.length), c); };
    arm([at(-0.5, 0, 0.1), at(0.05, 1.1), at(0.95, 2.35), at(2.15, 3.5, -0.1)], 0.36); arm([at(0.45, 0, -0.2), at(0.35, 0.9), at(0.95, 2.35)], 0.24); arm([at(2.15, 3.5, -0.1), at(3.5, 4.55, -0.4), at(4.9, 5.5, -0.7)], 0.2); arm([at(2.15, 3.5, -0.1), at(2.7, 4.9, 0.5), at(3.0, 6.0, 0.8)], 0.17); arm([at(3.5, 4.55, -0.4), at(5.4, 5.0, 0.4), at(6.7, 5.6, 0.7)], 0.13); arm([at(0.95, 2.35), at(0.45, 3.9, 0.3), at(-0.7, 4.95, 0.6)], 0.17); arm([at(0.45, 3.9, 0.3), at(0.8, 5.0, -0.3)], 0.1);
    arm([at(0.05, 1.1), at(-1.35, 1.95, -0.2), at(-2.2, 1.85, -0.3), at(-3.0, 2.35, -0.25)], 0.12, old); arm([at(-1.35, 1.95, -0.2), at(-1.75, 2.75, -0.1)], 0.05, old); arm([at(-2.2, 1.85, -0.3), at(-2.5, 1.35, -0.4)], 0.035, old);
    for (const [a, h, b, R, n] of [[5.1, 5.95, -0.7, 2.3, 330], [3.0, 6.45, 0.8, 1.9, 260], [6.9, 5.85, 0.7, 1.6, 200], [-0.8, 5.3, 0.6, 1.55, 200], [0.9, 5.45, -0.3, 1.05, 110]]) for (let j = 0; j < n; j++) { const q = hash(k + a, j, 1) * 6.28, u = Math.sqrt(hash(k + a, j, 2)), v = hash(k + a, j, 3), nx = Math.cos(q) * u, nz = Math.sin(q) * u, ny = (v - 0.3) * 0.36 * Math.sqrt(1 - u * u * 0.82); D.push({ p: [x + a + nx * R, h + ny * R, z + b + nz * R], n: [nx * 0.7, 0.25 + ny * 2.4, nz * 0.7], c: mixC(hash(k, j, 8) > 0.5 ? '#6c7c42' : '#525f36', '#a8a35c', hash(k, j, 9) * 0.8), s: 0.15 + 0.16 * hash(j, k, 4), tall: 0.46, lean: (hash(j, k, 5) - 0.5) * 1.1, sway: 0.5, kind: 0 }); } };
  const bush = (x: number, z: number, H: number, k: number) => { const n = Math.round(26 + H * 26); for (let i = 0; i < 5; i++) limb([x, 0, z], [x + (hash(k, i, 1) - 0.5) * H, H * 0.7, z + (hash(k, i, 2) - 0.5) * H], 0.014, mixC('#6d5a48', '#8f7a62', hash(k, i))); for (let j = 0; j < n; j++) { const a = hash(k, j, 3) * 6.28, u = Math.sqrt(hash(k, j, 4)), v = hash(k, j, 5), nx = Math.cos(a) * u, nz = Math.sin(a) * u, ny = v * Math.sqrt(1.05 - u * u); D.push({ p: [x + nx * H * 0.75, H * (0.2 + 0.85 * ny), z + nz * H * 0.75], n: [nx, ny + 0.2, nz], c: mixC('#5c6c3c', '#a0a05a', hash(k, j, 6)), s: H * (0.07 + 0.06 * hash(k, j, 7)), tall: 0.55, lean: (hash(k, j, 8) - 0.5) * 2, sway: 0.4, kind: 0, broad: true }); } };
  const grass = (x: number, z: number, H: number, k: number, n: number) => { for (let i = 0; i < n; i++) { const a = hash(k, i, 1) * 6.28, r = hash(k, i, 2) * H * 0.28, o = 0.25 + 0.75 * hash(k, i, 3); D.push({ p: [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], n: [Math.cos(a) * 0.34, 1, Math.sin(a) * 0.34], c: mixC(hash(k, i, 4) > 0.45 ? '#c0a862' : '#8a944f', '#e2d199', hash(k, i, 5) * 0.7), s: 0.0065 + 0.005 * hash(k, i, 6), tall: H * o, lean: H * 0.16, sway: 0.09 * H, kind: 1 }); } };
  return { limb, tree, thorn, bush, grass }; };
export function plants(): Dab[] {
  const D: Dab[] = [], { tree, thorn, bush, grass } = makers(D); thorn(THORN[0], -THORN[1], 5);
  // the others stand in loose groves with open ground between, thicker on the left and far off; none in the walkers' way. One close by on the right, never in the picture, throws its shade over the reader's feet
  [[8.6, -10.2, 5], [-19, 26, 5.2], [-24, 31, 5.8], [-22, 22, 4.6], [-27, 48, 6.8], [-36, 42, 5.4], [-26, 60, 6], [16, 36, 5.8], [21, 42, 6.6], [27, 58, 5.6], [33, 40, 6.2], [22, 88, 6.4], [-16, 98, 5.8], [-33, 78, 6.6], [40, 82, 6.8], [22, 104, 6.6], [-16, 112, 6.4], [6.5, 118, 7], [-44, 60, 6.2], [52, 60, 6], [-40, 104, 6.8], [34, 124, 7], [-10, 134, 6.6], [-24, 138, 6], [-34, 128, 7], [9, 146, 6.4], [-3.5, 158, 6.8], [-18, 162, 6.2], [20, 150, 6.8], [-52, 96, 6.4], [-20, 88, 5.6], [-15, -14, 6]].forEach(([x, z, H], i) => tree(x, -z, H, i + 3));
  // thickets of bushes with open ground between them, none where the reader walks beside the walkers, and some grass, but not much (genise2018: “poor grass cover”)
  for (let c = 0; c < 62; c++) { const cz = -12 + hash(c, 2, 40) * 168, side = hash(c, 1, 40) < 0.62 ? -1 : 1, cx = side * (5.2 + Math.pow(hash(c, 4, 40), 1.3) * (16 + Math.abs(cz) * 0.32)), n = 2 + Math.floor(hash(c, 5, 40) * 5); for (let i = 0; i < n; i++) { const x = cx + (hash(c, i, 41) - 0.5) * 4.6, z = cz + (hash(c, i, 42) - 0.5) * 4.6; if (Math.abs(x) > 3.6 && !CLEAR.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) && !(x > 2 && x < 9 && z < 14) && !(x > 0 && x < 14 && z > 38 && z < 80)) bush(x, -z, 0.4 + 0.95 * hash(c, i, 43), c * 7 + i + 60); } }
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
