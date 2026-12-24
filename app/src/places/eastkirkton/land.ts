// East Kirkton as ground you could lie down on: the head of a quiet bay in a small black lake, a burnt tree that leans over it, one crusted corner that steams, and a wood of straight bare trunks behind. What is known of the
// place, and what is guessed, is in content/briefs/eastkirkton.json. The far hill, its fire, the lake’s face and the wet shore are painted by programs of their own (layers.ts); the plants are made in flora.ts.
// The big shape: the hill and its double in the water close into one dark lens, like an eye, and at dusk its lids are lined with fire.
import { COUNTRIES, rnd, sun, type Country } from '../../land/world';
const F = COUNTRIES.lake, cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, hump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));
/** how high the lake stands; which way the burning hill lies (radians from straight away from us, + to the right) */
export const LEVEL = -0.35, HILL = -0.86;
/** where the lake begins, for each x: a bay (at 2.6), and west of it the crusted point with the spring (at −9.6) */
export const bed = (x: number) => -0.3 + 2.0 * hump(x, 2.8, 3.6) - 1.5 * hump(x, -9.6, 2.6) + 0.9 * hump(x, -5.2, 1.9) - 2.4 * sm(9, 22, x) + 0.8 * hump(x, 11.5, 2.2) + 0.13 * Math.sin(x * 2.1 + 0.6) + 0.07 * Math.sin(x * 4.7 + 1) + 0.5 * Math.sin(x * 0.31) * sm(12, 20, Math.abs(x));
/** metres from the lake’s edge, more or less: + on land, − in the water. It is 130 metres to its sides and twice that to the foot of the hill */
/** the narrow tongue of land in the mouth of the bay, that the burnt tree stands on: water before it, water behind it */
const tongue = (x: number, z: number) => { const u = cl((x - 4.1) / 4.6); return 0.62 + 0.5 * u + 0.1 * Math.sin(x * 3.1) + 0.07 * Math.sin(x * 7 + 2) - Math.hypot(x < 4.1 ? (x - 4.1) * 1.1 : Math.max(0, x - 8.7), z + 0.5 - 0.25 * Math.sin(x * 0.9) + 0.35 * u); };
export const shore = (x: number, z: number) => { const a = Math.max(z - bed(x), tongue(x, z)), b = (Math.hypot((x + 60) / 160, (z + 170) / 191) - 1) * 170 + 3 * Math.sin(x * 0.07 + z * 0.05) + 1.2 * Math.sin(x * 0.23 - z * 0.19); return a > b + 4 ? a : b > a + 4 ? b : (a + b) / 2 + ((a - b) ** 2) / 16 + 1; };
const near = (x: number) => ((x % 1280) + 1920) % 1280 - 640;

/** the wood: trunks in threes and fives with real gaps, thick behind us and to the sides, nothing in the way of the hill */
const wood: [number, number, number, number][] = [], young: [number, number, number, number][] = [], dead: [number, number, number, number][] = [];
for (let i = -34; i < 24; i++) for (let j = -48; j < 13; j++) { const R = (k: number) => rnd(i + 40, j + 60, k), x = (i + 0.15 + 0.7 * R(1)) * 4.6, z = (j + 0.15 + 0.7 * R(2)) * 4.6, s = shore(x, z); if (s < 2.6 || s > 46) continue; const X = x - 6, Z = z - 4, far = Math.hypot(X, Z), az = Math.atan2(X, -Z); if (far < 7.5 && z > -4 || x > -5 && x < 0 && z > 0 && z < 8) continue; const clump = Math.sin(x * 0.21 + 2.1 * Math.sin(z * 0.13)) + Math.sin(z * 0.27 + 1.7 * Math.sin(x * 0.11 + 2)) + 0.9 * (R(3) - 0.5); if (clump < (z > 3 ? 0.05 : 0.35)) continue;
  if (Math.abs(az - HILL) < 0.36 && far > 30) { if (R(4) < 0.10) dead.push([x, z, 4 + 5 * R(5), R(6) * 6.28]); continue; }   // (where an older fire went through: a few black poles, so that the hill stands clear)
  (R(7) < 0.24 ? young : wood).push([x, z, R(7) < 0.24 ? 3.5 + 3 * R(5) : 9.5 + 5.5 * R(5), R(6) * 6.28]); }
// (and the few that make the picture, each on its own spot)
wood.push([13.6, 6.2, 14, 0.4], [1.0, 9.6, 14, 2.0], [11.4, 1.2, 12, 5.0], [12.9, 2.4, 13.5, 3.3], [-6.4, 7.8, 13, 3.0], [-9.4, 8.6, 11.5, 5.2], [-13.6, 2.4, 14, 0.9], [-15.2, 4.4, 12, 2.7], [4.6, 13.8, 13, 0.2]);
export const TREES = { wood, young, dead };
/** the landmark: x, z, how tall, which way round */
export const BURNT: [number, number, number, number] = [4.15, -0.42, 8, 0];
/** things strung along the water’s edge, `off` metres from it on the land side, in bunches with bare shore between */
const strand = (n: number, seed: number, off: [number, number], h: [number, number], from = -14, to = 13): [number, number, number, number][] => Array.from({ length: n }, (_, i): [number, number, number, number] => { const R = (k: number) => rnd(i, seed, k), knot = from + (to - from) * rnd(Math.floor(i / 5), seed, 9), x = knot + 1.5 * (R(1) + R(2) - 1); return [x, bed(x) + off[0] + (off[1] - off[0]) * R(3), h[0] + (h[1] - h[0]) * R(4) ** 2, R(5) * 6.28]; });
/** under the trees, near each trunk */
const under = (n: number, seed: number, r: number, h: [number, number]): [number, number, number, number][] => { const T = wood.filter(([x, z]) => Math.abs(x) < 26 && z > -12 && z < 24); return T.flatMap(([x, z], j) => Array.from({ length: n }, (_, i): [number, number, number, number] => { const R = (k: number) => rnd(i + j * 31, seed, k), a = R(1) * 6.28, d = 0.35 + r * R(2); return [x + Math.cos(a) * d, z + Math.sin(a) * d, h[0] + (h[1] - h[0]) * R(3), R(4) * 6.28]; })).filter(([x, z]) => shore(x, z) > 0.5); };
const bunch = (L: [number, number, number, number][]) => L.flatMap(([x, z, h, n], j) => Array.from({ length: n }, (_, i): [number, number, number, number] => { const a = i * 2.4 + j, d = 0.55 * h * Math.sqrt(i); return [x + Math.cos(a) * d, z + Math.sin(a) * d, h * (i ? 0.45 + 0.4 * rnd(i, j, 4) : 1), a * 1.7]; }));
const P = (kind: string, h: [number, number], col: string, alt: string, spots: [number, number, number, number][]) => ({ kind, per: 0, from: 0, to: 0, h, col, alt, spots });
export const land: Country = { ...F, packs: { soil: 'litter', green: 'litter' }, soil: ['#2e2622', '#5a4c3f'], rock: ['#2b2a30', '#57555a'], green: '#4b5a3a', bark: '#544a49', cover: 0.3, water: '#0b1016', river: LEVEL, lake: true, bed, wide: 6, hill: 0, peak: 0, step: 0, rough: 1, side: 0, moss: 0.12, wood: 0, wind: 0.4, ownWater: true,
  shape: (x0, z, h) => { const x = near(x0), s = shore(x, z), spring = hump(x, -9.6, 2.8) * hump(z, -0.2, 3); if (s < 0) return LEVEL - 0.012 - Math.min(1.6, (0.045 + 0.07 * sm(1, 6, -s) + 0.05 * spring) * -s) - 0.13 * hump(x, 3.0, 0.7) * hump(z, 0.35, 0.5) * sm(0, 0.35, -s); return LEVEL + 0.055 * Math.min(s, 7) + 0.24 * sm(1.4, 6, s) + (1.6 * sm(9, 40, s) + 5 * sm(40, 160, s)) * sm(-60, -10, z) + 0.2 * hump(x, 4.6, 1.6) * hump(z, -0.4, 1) * sm(0, 0.7, s) + h * (0.08 + 0.92 * sm(-70, -20, z)) * (0.25 + 0.75 * sm(4, 16, s)) * sm(0.5, 5, s) + 0.34 * spring * sm(0.1, 1.6, s) - 0.24 * sm(1.0, 0.72, Math.hypot(x + 9.95, z - 0.2)) - 3 * sm(-215, -260, z) - 3 * sm(-130, -165, x) * sm(-20, -50, z); },
  open: [[2, 3, 16]],
  plants: [
    P('burnt', [7, 9], '#2d2a2e', '#2c2a30', [BURNT]),
    P('pitus', [9, 15], '#5c7048', '#74794a', wood), P('sapling', [3, 7], '#5f7a50', '#7d8450', young), P('pole', [4, 9], '#1c1a1e', '#1c1a1e', [...dead, [12.6, -1.4, 5.5, 1], [-11.8, 6.8, 4.5, 2]]),
    { ...P('crust', [1, 5], '#a9a5a0', '#8d8f98', [[-9.5, -0.9, 3.6, 0]]) },
    P('seedfern', [0.2, 1.5], '#4d6e58', '#6b7d4a', bunch([[5.6, 5.3, 0.48, 3], [3.4, 4.7, 0.7, 3], [8.2, 3.6, 1.1, 5], [-4.6, 3.3, 1.2, 5], [2.2, 6.4, 0.8, 3], [10.2, 0.6, 1.2, 5], [-12.4, 1.0, 1.0, 5], [-7.0, 2.8, 0.9, 3], [6.0, 6.8, 1.1, 5], [-1.8, 7.9, 1.2, 5], [13.5, 2.5, 1.3, 5], [-17, 1.5, 1.2, 5], [9.2, 9.8, 1.2, 5], [-8.8, 8.5, 1.3, 5], [16, 5, 1.3, 5], [5.7, -0.75, 0.45, 3]])),
    P('down', [5, 8], '#544a49', '#544a49', [[9.4, 2.0, 5.5, 0.8], [-4.6, 9.2, 5.5, 0.4], [13.5, 3.4, 7, 2.2]]),
    P('horsetail', [0.4, 1.6], '#6c8a60', '#6c8a60', bunch([[8.4, -0.9, 1.0, 5], [12, -1.9, 1.3, 5], [-12.6, -1.6, 1.4, 5], [-14.2, -1.2, 1.1, 5], [-3.7, 0.4, 0.75, 3], [15, -3.2, 1.4, 5]])),
    P('shed', [0.2, 0.5], '#37302c', '#2b2828', [...under(3, 3, 2.4, [0.24, 0.49]), [3.3, 2.3, 0.3, 2.2], [5.6, 1.7, 0.38, 0.7], [0.2, 2.9, 0.28, 4.1], [-1.6, 1.9, 0.24, 5.4], [6.5, 3.4, 0.34, 1.9], [2.4, 3.9, 0.3, 3.0], [-4.2, 1.6, 0.3, 1.0]]),
    P('pebbles', [0.2, 0.7], '#6d6a70', '#6d6a70', strand(80, 11, [-0.45, 0.55], [0.24, 0.5])), P('pebbles', [0.2, 0.7], '#39373f', '#39373f', strand(70, 12, [-0.3, 0.9], [0.22, 0.5])), P('pebbles', [0.2, 0.7], '#8a7f78', '#8a7f78', strand(26, 13, [-0.35, 0.4], [0.2, 0.42])),
    P('coals', [0.2, 0.7], '#0d0c0f', '#0d0c0f', strand(80, 21, [0.16, 0.34], [0.22, 0.5])),
    P('stonetwigs', [0.3, 1], '#b3aea4', '#5a4a3c', [[3.35, 0.45, 0.5, 0.5], [2.95, 0.1, 0.42, 2.4]])],
  air: { ...F.air, sky: ['#141a3a', '#443a63'], fog: '#2b2846', glow: '#5e3a4a', sun: sun(HILL, 0.16), light: [1.3, 0.6, 0.26], shade: [0.24, 0.25, 0.4], thick: 0.006, low: 0.16, far: 0.0009, sat: 1.02, deep: 1.1, wet: 0.3, dust: 0, bloom: 0.9 } };
