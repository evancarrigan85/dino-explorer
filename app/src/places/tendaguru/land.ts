// Tendaguru as ground you could walk on: a flat shore that runs from north to south, with the sea in the east (+x), a tidal channel that comes in across it, and everything that stands on it combed one way by the wind.
// What is known of the place, and what is guessed, is in content/briefs/tendaguru.json; the lie of it is told in docs/research/elements/tendaguru.md. North is -z.
import { rnd, sun, type Country, type V3 } from '../../land/world';
import { grow, type Make } from '../../land/shapes';
export const sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const wrap = (x: number) => ((x % 1280) + 1920) % 1280 - 640, g2 = (x: number, z: number, X: number, Z: number, a: number, b: number) => Math.exp(-(((x - X) / a) ** 2) - ((z - Z) / b) ** 2);
/** the middle of the channel: from the west, and out to the lagoon (the painter of the ground knows the same line, layers.ts) */
export const bed = (x: number) => { const q = wrap(x); return -30 * sm(-30, -190, q) + 7 * Math.sin((q + 4) * 0.058) * sm(-8, -46, q) - 5 * sm(20, 62, q); };
export const wideAt = (x: number) => 4.4 + 1.6 * sm(-90, -10, wrap(x)) + 26 * sm(34, 74, wrap(x)) ** 2;
/** the long bank of sand that keeps the big waves out of the lagoon: where its crest lies */
export const barAt = (z: number) => 146 + 10 * Math.cos(z * 0.011) + 4 * Math.sin(z * 0.043);
/** the great tree, on its rise. The rises: low backs of sand and clay, each with a tail drawn out behind it by the wind: x, z, how high, how long, how wide */
export const TREE: [number, number] = [-12, -17];
const RISES: [number, number, number, number, number][] = [[TREE[0] - 1, TREE[1], 1.7, 8, 5.5], [-36, -37, 1.5, 12, 6], [-62, -52, 1.7, 15, 8], [10, -44, 1.1, 9, 5], [-96, -78, 2, 22, 11], [-27, 25, 0.9, 8, 4.5], [-88, -8, 1.2, 14, 6], [30, -74, 1.2, 14, 7], [-150, -120, 2.2, 30, 16], [-40, -110, 1.6, 22, 11], [-130, 22, 1.5, 18, 9]];
/** small gutters that drain the flats into the channel: from (x, z) at the channel to (x, z) up on the flat */
const GUTS: [number, number, number, number, number][] = [[-24, -4, -29, -30, 1.1], [16, -4, 24, -36, 1.4], [6, 4, 22, 30, 1.2], [-52, 2, -40, 24, 1.1], [40, -8, 44, -60, 1.6]];
const gut = (x: number, z: number) => { let v = 0; for (const [a, b, c, d, w] of GUTS) { const X = c - a, Z = d - b, l = Math.hypot(X, Z), u = ((x - a) * X + (z - b) * Z) / (l * l), o = ((x - a) * Z - (z - b) * X) / l + 2.6 * Math.sin(u * 7 + a) * u + 0.8 * Math.sin(u * 19 + b); if (u > -0.1 && u < 1) v = Math.max(v, (1 - u) ** 0.6 * Math.exp(-((o / (w * (1.3 - 0.8 * Math.max(0, u)))) ** 2))); } return v; };
/** the pools: half salt, half fresh. x, z, how far across */
export const POOLS: [number, number, number][] = [[27, 17, 3.4], [-31, -24, 3], [14, -23, 3.6], [-19, 14, 2.4]];
/** how high the ground is, metres. High water stands at -0.15 and low water at -1.0 */
export const high = (x: number, z: number) => { const q = wrap(x), home = sm(520, 600, q), swell = 0.10 * Math.sin(x * 0.11 + 1.3 * Math.sin(z * 0.07)) + 0.08 * Math.sin(z * 0.17 + x * 0.043) + 0.05 * Math.sin(x * 0.31 - z * 0.23);
  const shore = 58 + 9 * Math.sin(z * 0.031) + 4 * Math.sin(z * 0.083 + 1), inland = 1.5 * sm(-60, -330, q) + 0.5 * sm(-60, -170, z), w = Math.abs(z - bed(x)) / wideAt(x), south = z > bed(x) ? 1 : 0;
  // (the flats: nearest the channel they lie lowest, so that the water leaves them last and the sky stays in them)
  let h = -0.42 + 0.50 * sm(7, 34, Math.abs(z - bed(x))) + (1 - south) * 0.12 * sm(1, 2.2, w) + inland + swell * (0.6 + 0.6 * sm(8, 40, Math.abs(z)));
  for (const [X, Z, H, L, W] of RISES) { const dx = q - X, l = dx < 0 ? L * 1.7 : L * 0.62; h += H * Math.exp(-((dx / l) ** 2) - ((z - Z - 0.12 * dx) / W) ** 2); }
  h -= 0.5 * gut(q, z); for (const [X, Z, r] of POOLS) h -= 0.38 * g2(q, z, X, Z, r, r * 0.8);
  // the channel: one bank steeper than the other, by turns
  const bend = 0.5 + 0.5 * Math.sin((q + 20) * 0.058 + (south ? 0 : Math.PI)), slump = 0.5 + 0.5 * Math.sin(q * 0.37 + 2 * Math.sin(q * 0.13)); h = h + (-1.75 - h) * (1 - sm(0.55 - 0.25 * bend, 1.0 + 1.15 * bend + 0.35 * slump, w + 0.06 * Math.sin(q * 0.47 + 1.9 * Math.sin(q * 0.23)) + 0.022 * Math.sin(q * 1.27 + 2.6 * Math.sin(q * 0.41))));
  // the lagoon, the bank of sand with its low places, and the open sea
  const out = sm(shore, shore + 34, q); h += (-1.9 - h) * out; const b = q - barAt(z), crest = 0.75 + 0.55 * Math.sin(z * 0.029 + 1) + 0.35 * Math.sin(z * 0.077); h += (crest + 1.9) * Math.exp(-((b / (b < 0 ? 15 : 9)) ** 2)) * out; h -= 5 * sm(10, 60, b);
  return h + (0.8 - h) * home; };

/** where they stand, the few and the far ones: in ones, threes and fives on the rises, all leaning the same way */
const near: [number, number, number, number][] = [[-37, -37, 9.5, 0.12], [-42.5, -34.5, 7, -0.2], [-33, -40.5, 6, 0.3], [-60, -50, 10.5, -0.1], [-66, -55, 8, 0.24], [-70, -49, 9, 0.05], [-57, -57, 6.4, -0.3], [-76, -56, 6, 0.1], [9.5, -44, 7.4, 0.1], [13, -47, 5, -0.2], [30, -74, 8.4, 0.15], [25, -78, 6.2, -0.1], [35, -72, 5, 0.2], [-26, 25.5, 7, 0.06]];
const far = (() => { const L: [number, number, number, number][] = []; for (let i = 0; i < 26; i++) { const X = 60 - 420 * rnd(i, 3, 1), Z = -86 - 230 * rnd(i, 3, 2) ** 1.2, n = [1, 3, 5, 3, 1][Math.floor(rnd(i, 3, 3) * 5)]; for (let k = 0; k < n; k++) L.push([X + 16 * (rnd(i, k, 4) - 0.5) * (k ? 1 : 0), Z + 12 * (rnd(i, k, 5) - 0.5) * (k ? 1 : 0), 6.5 + 7 * rnd(i, k, 6) * (k ? 0.7 : 1), 0.5 * (rnd(i, k, 7) - 0.5)]); } for (let k = 0; k < 14; k++) L.push([-150 - 190 * rnd(k, 5, 1), 30 - 70 * rnd(k, 5, 2), 7 + 6 * rnd(k, 5, 3), 0.4 * (rnd(k, 5, 4) - 0.5)]); return L; })();
/** low plants, only where it stays damp: round the pools and in the lee of the rises, in clumps with bare mud between them */
const low = (() => { const L: [number, number, number, number][] = [], ring = (X: number, Z: number, a: number, b: number, n: number, s: number) => { for (let i = 0; i < n; i++) { const c = Math.floor(rnd(i, s, 9) * 5), q = (c + 0.55 * (rnd(i, s, 1) - 0.5)) * 1.2566 + s, r = 1 + 0.45 * rnd(i, s, 2) ** 1.5, x = X + Math.cos(q) * a * r, z = Z + Math.sin(q) * b * r; if (high(x, z) > -0.12 && rnd(c, s, 8) > 0.25) L.push([x, z, 0.22 + 0.5 * rnd(i, s, 3) ** 1.6, rnd(i, s, 4) * 6.28]); } };
  POOLS.forEach(([X, Z, r], i) => ring(X, Z, r * 1.25, r * 1.05, 70, i + 1)); RISES.forEach(([X, Z, , l, w], i) => { ring(X - l * 0.5, Z, l * 0.95, w * 0.8, i < 5 ? 120 : 60, i + 11); }); return L; })();

const air: Country['air'] = { sky: ['#5f86a0', '#dfe6e0'], fog: '#c9d5d4', glow: '#ffe9c0', sun: sun(0.3, 1.2), light: [1.7, 1.5, 1.2], shade: [0.42, 0.50, 0.60], thick: 0.002, low: 0.20, far: 0.0011, sat: 1.02, deep: 1.1, wet: 0.6, rain: 0, dust: 0, bloom: 0.55 };
export const land: Country = { rock: ['#5a5648', '#8f8873'], soil: ['#58564a', '#a59d8b'], green: '#5d6f4a', cover: 0, packs: { soil: 'sand', green: 'litter' }, hill: 0, peak: 0, step: 0, rough: 0, river: -1.08, lake: true, own: true, limber: 0.075, water: '#2f5a55', moss: 0, bark: '#4b4338', wood: 0, wind: 0.8, side: 0, bed, wide: 7,
  open: [[0, 0, 9]], shape: high,
  plants: [
    { kind: 'swept', per: 0, from: 0, to: 0, h: [11, 13], col: '#1c302b', alt: '#40503a', spots: [[TREE[0], TREE[1], 12.5, 0]] },
    { kind: 'comb', per: 0, from: 0, to: 0, h: [5, 11], col: '#22382f', alt: '#43533c', spots: near },
    { kind: 'comb', per: 0, from: 0, to: 0, h: [5, 14], col: '#2b453f', alt: '#42564a', spots: far },
    { kind: 'fern', per: 0, from: 0, to: 0, h: [0.2, 0.75], col: '#33503f', alt: '#56693d', spots: low },
    { kind: 'legbone', per: 0, from: 0, to: 0, h: [0.3, 0.4], col: '#7a5a3a', spots: [[11, 7.4, 0.34, 0.5]] }],
  air };

const N = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
/** a conifer that the sea wind has bent all its life, a unit tall. Its trunk goes up and over towards -x; on the sea side it has only broken stubs; on the other its arms run out one above another, and what hangs from them
 *  streams like combed hair. (Leaves are given a large sway along the arm: the shiver runs down them as it runs down a flag) */
const swept = (M: Make, k: number, far: boolean, great: boolean) => { const R = (i: number, j = 0) => rnd(i + 1, k + (great ? 31 : 1), j + 17);
  const T: V3[] = great ? [[0.02, -0.03, 0], [0.012, 0.07, 0], [-0.012, 0.20, 0.012], [-0.065, 0.36, 0.02], [-0.155, 0.53, 0.008], [-0.27, 0.68, -0.012], [-0.41, 0.80, -0.01], [-0.57, 0.885, 0.01]] : [[0.01, -0.03, 0], [0, 0.10, 0], [-0.03, 0.27, 0.01 * k], [-0.10, 0.46, 0.02], [-0.21, 0.65, 0], [-0.36, 0.81, -0.01], [-0.52, 0.91, 0]], n = T.length, on = (f: number) => { const q = Math.min(n - 1.001, f * (n - 1)), i = Math.floor(q); return lerp(T[i], T[i + 1], q - i); }, thick = great ? 0.034 : 0.026;
  M.limb(T.map((p, i) => [p, thick * (1 - 0.86 * i / (n - 1)) * (i === 0 ? 1.7 : i === 1 ? 1.12 : 1)]), far ? 4 : 10, 0, 0.12, 0.8);
  // (its roots hold on to the side the wind comes from, and stand clear where the sand has gone from under them)
  if (!far) for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.42 + 0.3 * (R(i, 1) - 0.5), l = (0.09 + 0.10 * R(i, 2)) * (1 - 0.1 * Math.abs(i - 4)), c = Math.cos(a), s = Math.sin(a); M.limb([[[0.015 + c * 0.012, 0.055, s * 0.012], 0.013], [[0.015 + c * l * 0.4, 0.022 + 0.015 * R(i, 3), s * l * 0.4], 0.0095], [[0.015 + c * l, -0.02, s * l], 0.004]], 5, 0, 0, 0.6); }
  // (stubs, broken off, towards the sea)
  if (!far) for (let i = 0; i < 11; i++) { const f = 0.30 + 0.62 * i / 10, p = on(f), l = 0.03 + 0.055 * R(i, 4) ** 2; M.limb([[p, 0.0055], [[p[0] + l * 0.7, p[1] + l * (0.25 + 0.5 * R(i, 5)), p[2] + l * (R(i, 6) - 0.5)], 0.0035], [[p[0] + l * 0.95, p[1] + l * (0.7 + 0.6 * R(i, 5)), p[2] + l * (R(i, 6) - 0.5) * 1.4], 0.0012]], 4, 0, 0.05, 0.9); }
  const arms = great ? 15 : 9; for (let i = 0; i < arms; i++) { const u = i / (arms - 1), f = (great ? 0.40 : 0.36) + 0.60 * u, p = on(f), side = (i % 2 ? 1 : -1) * (0.10 + 0.34 * R(i, 7)) * (1 - 0.6 * u), l = (great ? 0.50 : 0.42) * (0.62 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.75 * u))) * (0.8 + 0.4 * R(i, 8)), up = 0.13 - 0.10 * R(i, 9);
    const A: V3[] = [p, [p[0] - l * 0.30, p[1] + l * up, p[2] + side * l * 0.55], [p[0] - l * 0.64, p[1] + l * (up * 1.25), p[2] + side * l * 0.85], [p[0] - l, p[1] + l * (up * 0.95), p[2] + side * l]], at = (v: number) => { const q = Math.min(2.999, v * 3), j = Math.floor(q); return lerp(A[j], A[j + 1], q - j); }; M.limb(A.map((q, j) => [q, (0.0085 - 0.0022 * j) * (great ? 1 : 0.9)]), far ? 3 : 5, 0.05, 0.25, 0.6);
    // the hair: tufts laid along each arm, lying close and low, longer towards its end
    const m = far ? 4 : great ? 15 : 10; for (let j = 0; j < m; j++) { const v = 0.14 + 0.86 * (j + 0.5 * R(i * 13 + j, 1)) / m, c = at(Math.min(1, v)), z = (far ? 0.26 : 0.165) * (0.75 + 0.5 * R(i * 13 + j, 2)) * (great ? 0.92 : 1); for (let e = 0; e < (far ? 1 : 3); e++) { const b = (e - 1) * 0.55 + 0.7 * (R(i * 13 + j, 3 + e) - 0.5), tilt = far ? 0.5 : R(i * 13 + j, 7 + e) * 2.4 - 1.2, d: V3 = N([-1, 0.12 - 0.30 * R(i * 13 + j, 10 + e), b]); M.leaf([c[0], c[1] + 0.012 * (e - 1), c[2]], d, N([0.25 * b, Math.sin(tilt), Math.cos(tilt)]), z, z * (far ? 0.62 : 0.36), 'needle', i + j + e, 0.8 + 2.4 * v * (0.4 + 0.6 * u), 0.45 + 0.5 * u, N([-0.15, 0.9, 0.5 * b]), 0.35, far ? 1 : 3); } } } };
grow('swept', (M, k, far) => swept(M, k, far, true)); grow('comb', (M, k, far) => swept(M, k, far, false));
/** the top of a big leg bone, standing in the mud where its owner sank: worn smooth, broken at the end, no flesh on it */
grow('legbone', (M, _k, far) => { const n = far ? 8 : 22, m = far ? 5 : 16, o = M.n; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const f = j / m, a = (i % n) / n * 6.2832, cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (f - 0.72) / 0.28) ** 2)), r = 0.34 * (1 + 0.42 * f * f) * (f > 0.72 ? cap * (1 + 0.10 * Math.sin(a * 2 + 1)) : 1), two = 1 + 0.16 * f * Math.cos(a * 2), y = f * 1.12 - 0.15 + 0.06 * f * Math.sin(a * 3 + 1) - (f > 0.9 ? 0.07 * Math.max(0, Math.cos(a - 1)) : 0); M.p([Math.cos(a) * r * two + 0.16 * f, y, Math.sin(a) * r * 0.78], N([Math.cos(a) * (1.2 - f), f * f * 1.3, Math.sin(a) * (1.2 - f)]), 0, 0, 3, 1, 0, 0.5 + 0.5 * f); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + n + 1; M.i.push(a, b, a + 1, a + 1, b, b + 1); } });
