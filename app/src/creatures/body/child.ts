// The children who walk along (docs/PARTY.md): a big one, a middle one and a little one, made to be told apart by their outline alone. No real child is described here.
// What changes as a child grows is what is built here: the head is a quarter of a toddler's height and a sixth of a ten-year-old's; the eyes sit lower and the chin is smaller the younger the face; the legs
// are short at first and long later; a toddler has a round front, a hollow back, no waist and hardly any neck. A girl and a boy are built alike at this age: hair, brows and lashes say which (paint.ts).
// Each is a set of skins laid one over another, as clothes are: arms, legs and head; a T-shirt, open at its hem, its neck and its sleeves; shorts with two trouser legs; socks, shoes; hair in locks and a hat, which are drawn by hair.ts.
// For the cold: a quilted jacket to the wrists with a collar of soft fur, long trousers and boots, in place of the shirt, the shorts and the shoes.
// Lengths are shares of the standing height: x forward from the hips, y up, z to its right. On the head: shares of the head's own height, u forward, v up from the chin (0) to the crown (1), w out.
import type { Sheet } from '../draw';
import type { Dress } from '../cast';
import type { Body } from './plans';
import type { HatName } from './hair';
import type { Lump, Rod, V3 } from './sculpt';
import { HATS_AT, TAILS } from './worn';
/** cloth and what is under it, for the painter: a T-shirt, shorts, a sock, a hair bobble; a winter jacket, its trousers, its fur and its boots. (Of what has a hem the spare number says how far inside it a point lies: below 0 there is no cloth) */
export const SHIRT = 27, SHORTS = 28, SOCK = 29, BOBBLE = 30, JACKET = 33, TROUSERS = 34, FURRY = 35, BOOT = 36;
/** and for indoors and for best: a knitted jumper, a tartan waistcoat, velvet, thick tights, a roll-neck of white wool, dark trousers, tartan ones, flat shoes, a white cotton collar */
export const KNIT = 40, PLAID = 41, VELVET = 42, TIGHTS = 43, WOOL = 44, LONGS = 45, PLAIDS = 46, FLATS = 47, COTTON = 48;
export type Who = NonNullable<Sheet['child']>['who'];
/** K: the head, chin to crown. hip, sho: how high. out: how far out the shoulder's joint is. w, f, b: half as wide, how far forward and how far back, at the hips, the waist, the ribs, the chest and the shoulders. young: 0 the face of a child of eight, 1 of two */
export interface Size { K: number; hip: number; sho: number; out: number; arm: number; w: number[]; f: number[]; b: number[]; neck: number; thigh: number; knee: number; calf: number; ankle: number; upper: number; elbow: number; fore: number; wrist: number; hipZ: number; footZ: number; foot: number; step: number; wide: number; bow: number; young: number; sleeve: number; hem: number; leg: number }
export const SIZE: Record<Who, Size> = {
  big: { K: 0.172, hip: 0.497, sho: 0.796, out: 0.087, arm: 0.42, w: [0.079, 0.07, 0.069, 0.076, 0.079], f: [0.05, 0.048, 0.05, 0.057, 0.052], b: [0.06, 0.046, 0.041, 0.05, 0.054], neck: 0.0285, thigh: 0.0415, knee: 0.0275, calf: 0.026, ankle: 0.0172, upper: 0.021, elbow: 0.0184, fore: 0.018, wrist: 0.0122, hipZ: 0.044, footZ: 0.05, foot: 0.15, step: 0.42, wide: 0, bow: 0, young: 0, sleeve: 0.092, hem: 0.045, leg: 0.7 },
  middle: { K: 0.197, hip: 0.462, sho: 0.774, out: 0.084, arm: 0.405, w: [0.078, 0.071, 0.071, 0.077, 0.079], f: [0.052, 0.053, 0.056, 0.06, 0.053], b: [0.058, 0.046, 0.042, 0.051, 0.054], neck: 0.0265, thigh: 0.0415, knee: 0.0315, calf: 0.0255, ankle: 0.018, upper: 0.0205, elbow: 0.019, fore: 0.0184, wrist: 0.0126, hipZ: 0.044, footZ: 0.052, foot: 0.155, step: 0.4, wide: 0.02, bow: 0, young: 0.45, sleeve: 0.1, hem: 0.05, leg: 0.74 },
  little: { K: 0.25, hip: 0.395, sho: 0.724, out: 0.089, arm: 0.36, w: [0.085, 0.083, 0.083, 0.083, 0.08], f: [0.058, 0.0655, 0.0665, 0.061, 0.0535], b: [0.068, 0.052, 0.047, 0.054, 0.055], neck: 0.032, thigh: 0.049, knee: 0.036, calf: 0.034, ankle: 0.025, upper: 0.0268, elbow: 0.023, fore: 0.0242, wrist: 0.0172, hipZ: 0.052, footZ: 0.09, foot: 0.152, step: 0.36, wide: 0.2, bow: -0.015, young: 1, sleeve: 0.098, hem: 0.03, leg: 0.72 } };
/** the arms are modelled held out from the sides, so that a sleeve is not melted into the ribs */
export const DOWN: V3 = [0, -0.77, 0.638];
/** how far apart the seams of the quilted jacket are */
export const QUILT = 0.056;
export const mix = (a: number, b: number, u: number) => a + (b - a) * u, mixV = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)], on = (p: V3, l: number): V3 => [p[0] + DOWN[0] * l, p[1] + DOWN[1] * l, p[2] + DOWN[2] * l];
export const rod = (a: V3, b: V3, ra: number, rb: number, bone: string, k = 0.012, o: Partial<Rod> = {}): Rod => ({ kind: 'rod', both: true, a, b, ra, rb, bone, k, ...o }), lump = (c: V3, r: V3, bone: string, k = 0.02, o: Partial<Lump> = {}): Lump => ({ kind: 'lump', both: true, c, r, bone, k, ...o }), one = { both: false } as const;
/** what the painter is told of a child's face and clothes, in its own lengths: the chin and how high the head is, where the mouth, the eyes and the brows are, the shoulder and the sleeve */
export interface Marks { x: number; chin: number; K: number; mouth: number; eye: number; brow: number; seam: number; sho: number; sleeve: number; top: number; waist: number; young: number; who: number; arm: number; /** how far out the side of the skull is */ side: number }
export interface Kid { who: Who; hair: string; mask: boolean; winter: boolean; dress: Dress; hat: HatName; marks: Marks; tail: { root: V3; long: number } | null }

export function childOf(s: Sheet): Body {
  const { who, hair, hat = 'none' } = s.child!, dress = s.child!.dress ?? 'shirt', winter = dress === 'winter', Z = SIZE[who], { K, hip, sho: sh, young: a } = Z, top = 1 - K * 0.985, nx = 0.012 + 0.006 * a, up = (u: number) => mix(hip, sh, u);
  const row = (y: number, x: number, i: number): [number, number, number, number, number] => [x, y, Z.b[i], Z.f[i], Z.w[i]];
  const spine = [row(hip - 0.012, 0, 0), row(hip + 0.05, 0.004, 1), row(up(0.38), 0.006, 2), row(up(0.64), 0.002, 3), row(up(0.86), -0.004, 4), [-0.004, sh + 0.004, 0.046, 0.038, Z.w[4] * 0.74], [nx * 0.45, Math.min(sh + 0.034, top + K * 0.06), Z.neck * 1.12, Z.neck * 1.05, Z.neck * 1.16], [nx, top + K * 0.22, Z.neck, Z.neck, Z.neck]] as Body['spine'];
  const bone = (hip - 0.045) * 0.5, fl = Z.foot, hind: Body['hind'] = { at: [0, hip - 0.004, Z.hipZ], mid: [0.006, hip - 0.004 - bone, mix(Z.hipZ, Z.footZ, 0.5)], low: [-0.004, 0.042, Z.footZ], ball: [fl * 0.5, 0.0155, Z.footZ + 0.005 + 0.007 * a], r: [Z.thigh, Z.knee, Z.calf, Z.ankle, 0.0145], foot: 'sole', toe: fl * 0.3 };
  const sho: V3 = [-0.006, sh - 0.022, Z.out], elb = on(sho, Z.arm * 0.42), wri = on(elb, Z.arm * 0.355), tip = on(wri, Z.arm * 0.225), eye = 0.455 - 0.04 * a, H = (u: number, v: number, w: number): V3 => [nx + (u + 0.1) * K, top + v * K, w * K];
  const T = TAILS[hair]?.(a, hat !== 'none'), tail = T ? { root: H(...T.root), long: T.long * K } : null;
  const pts = [['head', H(-0.05, 0.6, 0), K * (hair === 'curls' || hair === 'mop' ? 0.72 : 0.62)], ...HATS_AT[hat].flatMap(([p, r]) => p[2] ? [] : [['head', H(...p), K * r]]), ['armR', elb, 0.05], ['armL', [elb[0], elb[1], -elb[2]], 0.05], ['palmR', tip, 0.05], ['palmL', [tip[0], tip[1], -tip[2]], 0.05], ['s0', [0, hip - 0.1, 0], 0.14], ...(T?.at || []).flatMap(p => [1, -1].map(z => ['head', H(p[0], p[1], p[2] * z), K * 0.3])), ...(tail ? [1, -1].map(z => ['head', [tail.root[0], tail.root[1], tail.root[2] * z], tail.long]) : [])] as [string, V3, number][];
  return { id: s.id, spine, hip: 0, neck: 5, K, pitch: 0, box: 2.15, skull: [[-0.4, 0.6, 0, 0.3], [0.1, 0.76, -0.1, 0.36], [0.44, 0.5, -0.1, 0.26]], jaw: [[0, 0, 0, 0], [0.1, 0, 0, 0]], hinge: [0.14, 0.0], eye: [0.350 - 0.012 * a, eye - 0.22, 0.140 + 0.006 * a, 0.088 + 0.008 * a], nose: [0.5, 0.08, 0], hind, step: hip * Z.step,
    person: { sho, elb, wri, tip, tool: undefined, bow: s.bow ?? Z.bow, pts, shapes: [], head: [], coat: true, wide: Z.wide, kid: { who, hair, mask: !!s.mask, winter, dress, hat, tail, marks: { x: nx + 0.1 * K, chin: top, K, mouth: 0.185 - 0.012 * a, eye, brow: eye + 0.150 - 0.012 * a, seam: Z.w[4] + (winter ? 0.031 : 0.0215), sho: sho[1], sleeve: dress === 'shirt' ? Z.sleeve : Z.arm * 0.76, top: sh, waist: hip, young: a, who: who === 'big' ? 0 : who === 'middle' ? 1 : 2, arm: Z.arm, side: 0.348 + 0.098 * a - 0.044 * a * a } } } }; }
