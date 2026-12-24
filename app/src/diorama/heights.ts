// The land as heights and colours: how each point of the ground is made (its height, its soil, what grows and lies on it), worked out from the scene alone. No drawing happens
// here, so it can be done beside the page (land.worker.ts) as well as on it, and comes out the same either way. terrain.ts lights it and lays it down.
import { hash, type Lay } from './scene';
import { palOf, vn, height, duneAt, bed, type Pal } from './lands';

export const N = 224; const TAU = Math.PI * 2;   // the land is worked out on a square of N by N points round the view, and again when the view leaves it
export const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// How a point of the land is made: its height above the water beside it (below 0: the bed), its colour, and what lies on it.
interface Ground { w: number; hill: number; c: [number, number, number]; plants: number; ang: number; rip: number; stone: number; rock: number; fx: number; fy: number; leaf: [number, number, number]; lw: number }
const G: Ground = { w: 0, hill: 0, c: [0, 0, 0], plants: 0, ang: 0, rip: 0, stone: 0, rock: 0, fx: 0, fy: 0, leaf: [0, 0, 0], lw: 0 };
const HEX = new Map<string, [number, number, number]>(), hex = (h: string) => { let c = HEX.get(h); if (!c) HEX.set(h, c = rgb(h)); return c; };
const mix3 = (a: number[], b: number[], u: number) => { for (let i = 0; i < 3; i++) G.c[i] = lerp(a[i], b[i], u); };
type Cols = Record<keyof Pal, [number, number, number]>;
// pointed heaps of layered rock (stromatolites) that stand up from the floor: ringed, lit on one side, dark at the foot
function cones(L: Lay, C: Cols, x: number, y: number) { L.cones.forEach(([cx, cy, cw, ch], i) => { const D = Math.hypot(x - cx, y - cy), R = cw / 2 * (0.88 + 0.26 * vn((x - cx) / cw * 3 + i * 5, (y - cy) / cw * 3, 467)); if (D > R * 1.25) return; const u = D / R; if (u > 1) { mix3(G.c, C.rust2, 0.35 * (1.25 - u) * 4); return; }
  const ring = 0.5 + 0.5 * Math.cos(u * 17 + 1.5 * vn(x, y, 469)); G.w += ch * Math.pow(1 - u, 0.85) + 0.05 * ring; mix3(C.tan3, C.tan2, 0.25 + 0.6 * ring); mix3(G.c, C.green, 0.3 * (1 - u)); G.plants = 0; G.stone = 0; G.rip = 0; G.ang = Math.atan2(y - cy, x - cx) + Math.PI / 2; }); }
export function groundAt(L: Lay, C: Cols, x: number, y: number): Ground {
  const land = L.scene.land || 'sand', s = L.at(x, y), over = L.surface(x, y), roll = vn(x / 31 + 9, y / 31 + 4, 401) - 0.5, small = vn(x / 7 + 2, y / 7 + 8, 403) - 0.5;
  G.lw = 0; G.fx = s.fx; G.fy = s.fy; G.plants = 0; G.rip = 0; G.stone = 0; G.rock = 0; G.ang = s.fx || s.fy ? Math.atan2(s.fy, s.fx) : (vn(x / 14, y / 14, 405) - 0.5) * 3; G.hill = height(L, x, y);
  if (land === 'reef') { const d = L.reef(x, y) + 2.2 * (vn(x / 3.4, y / 3.4, 181) - 0.5) + 0.9 * (vn(x / 0.9, y / 0.9, 183) - 0.5), rim = sm(0, 1, d) * (1 - sm(2, 4.4, d)), lump = vn(x / 0.8 + 5, y / 0.8 + 7, 189);
    G.w = d > 0 ? -0.9 + 0.5 * rim * (0.4 + 0.9 * lump) + 0.25 * small : -0.9 - 9 * sm(0, 1, Math.min(1, -d / 10)) - Math.max(0, -d - 10) * 0.05; G.hill = 0;
    const v = 0.5 + roll + 0.5 * small; mix3(C.sand1, C.sand2, Math.max(0, Math.min(1, v))); const sl = sm(-0.5, -3, d), pat = vn(x / 1.1 + 13, y / 1.1 + 31, 411); mix3(G.c, pat > 0.5 ? C.green : C.rust, (0.2 + 0.5 * sl) * sm(0.35, 0.6, vn(x / 0.55, y / 0.55, 413))); if (rim > 0.05) { const k = lump > 0.6 ? C.tan : lump > 0.42 ? C.rust3 : C.rust2; mix3(G.c, k, Math.min(1, rim * 1.2)); }
    const grove = sm(0.56, 0.7, vn(x / 3.1 + 40, y / 3.1 + 12, 195)) * sm(1, 3, d); G.plants = grove * 0.9; G.rip = d > 2 ? 0.5 * (1 - grove) : 0; G.stone = d < 0 && d > -6 ? 0.8 * (1 + d / 6) : 0.25;
    // the domes: rounded heads of sponge that stand up from the reef, grown in low rings, some split into lobes
    L.domes.forEach(([dx, dy, dw], i) => { const ux = x - dx, uy = y - dy, D = Math.hypot(ux, uy); if (D > dw) return; const a = Math.atan2(uy, ux), R = dw / 2 * (0.8 + 0.24 * vn(Math.cos(a) * 1.8 + i * 3, Math.sin(a) * 1.8 + 5, 203)), u = D / R; if (u > 1.25) return; if (u > 1) { G.plants *= sm(1, 1.25, u); G.w -= 0.12 * (1 - sm(1, 1.25, u)); return; }
      const ring = 0.5 + 0.5 * Math.cos(u * R * 21 + 2 * vn(ux * 2, uy * 2, 205)), warm = i % 3; G.w = Math.min(-0.12, G.w + 0.75 * Math.min(1, dw / 1.6) * Math.sqrt(1 - u * u) + 0.06 * ring); mix3(warm === 0 ? C.rust2 : warm === 1 ? C.tan3 : C.green, warm === 0 ? C.rust3 : warm === 1 ? C.tan2 : C.green2, 0.2 + 0.8 * ring); if (u > 0.86) mix3(G.c, [40, 44, 46], (u - 0.86) * 5); G.plants = 0; G.stone = 0; G.rip = 0; G.ang = a + Math.PI / 2; }); return G; }
  // a shallow sea over sand: the bottom shows, in long banks and ripples, with dark patches of sea plants; outside the bank's edge it slopes gently into blue
  if (land === 'shoals') { const d = L.reef(x, y) + 9 * (vn(x / 17, y / 17, 181) - 0.5) + 3 * (vn(x / 5, y / 5, 183) - 0.5), bank = vn(x / 26 + 0.5 * y / 26, y / 9 - 0.4 * x / 26, 431); G.w = -0.35 - 1.1 * (1 - sm(0.3, 0.75, bank)) - 7 * sm(3, -26, d) - Math.max(0, -d - 26) * 0.05; G.hill = 0; mix3(C.sand3, C.sand2, Math.max(0, Math.min(1, 0.25 + bank * 0.8 + small * 0.5))); G.ang = 0.5 + 1.2 * (vn(x / 30, y / 30, 433) - 0.5); G.rip = 0.95;
    G.plants = 0.95 * sm(0.58, 0.7, 0.7 * vn(x / 10 + 40, y / 7 + 12, 195) + 0.3 * vn(x / 2.6, y / 2.6, 197)) * sm(-6, 6, d) * (L.scene.green ?? 1); G.stone = 0.1; cones(L, C, x, y); return G; }
  // a platform of pale rock under water a hand or two deep, its floor in patches: an egg box of small cones, wide dips with sharp ridges, crystal crusts; bare dark rock where the shore is
  if (land === 'platform') { const shore = over === 'rock', d = L.pools.length ? 0 : 1, big = vn(x / 19 + 2, y / 19 + 5, 435); void d; G.w = -0.5 - 0.7 * big - 0.2 * small; G.hill = 0; mix3(C.sand3, C.sand2, Math.max(0, Math.min(1, 0.3 + 0.7 * big + small))); G.ang = (vn(x / 13, y / 13, 437) - 0.5) * 4; G.rip = 0.35;
    if (over === 'eggbox') { const X = x * 0.52 + 0.9 * vn(x / 5, y / 5, 439), Y = y * 0.52 + 0.9 * vn(x / 5 + 9, y / 5, 441), a = X + Y * 0.5, b = Y * 0.866, i = Math.round(a), j = Math.round(b), q = Math.hypot(a - i, b - j) * 2, h = 0.75 + 0.5 * hash(i, j, 443); G.w = -0.42 + 0.95 * h * Math.pow(Math.max(0, 1 - q), 0.8); mix3(C.wet, C.tan2, Math.max(0, 1 - q * 1.1) * 0.9 + 0.1); mix3(G.c, C.green, 0.35 * Math.max(0, 1 - q)); G.rip = 0; }
    else if (over === 'swales') { const u = Math.abs(((x * 0.17 + 1.6 * vn(x / 14, y / 8, 445)) % 1 + 1) % 1 - 0.5) * 2, v = Math.abs(((y * 0.13 + 1.6 * vn(x / 9 + 5, y / 13, 447)) % 1 + 1) % 1 - 0.5) * 2, m = Math.max(u, v); G.w = -0.9 + 0.8 * Math.pow(m, 6); mix3(C.sand3, C.sand2, m); mix3(G.c, C.green2, 0.35 * (1 - m)); G.rip = 0; }
    else if (over === 'crystals') { G.w = -0.05 + 0.1 * small + 0.12 * vn(x / 1.2, y / 1.2, 449); mix3(C.sand2, [250, 246, 236], 0.55 * vn(x / 0.9, y / 0.9, 451)); G.stone = 0.5; G.rip = 0; }
    else if (shore) { G.rock = 1; const st = vn(x / 7 + 3, y / 7, 453); G.w = 0.4 + 1.7 * sm(0.35, 0.5, st) + 1.2 * sm(0.55, 0.68, st) + 0.3 * small; mix3(C.rust2, C.rust, st + small); G.ang = 0.9; G.rip = 0; }
    cones(L, C, x, y); return G; }
  // the bottom of a deep sea: soft mud, nearly level, dark films of microbes on it, here and there a broken block
  if (land === 'floor') { const film = Math.max(over === 'mat' ? 1 : 0, sm(0.55, 0.68, 0.65 * vn(x / 11 + 3, y / 8 + 7, 455) + 0.35 * vn(x / 3, y / 3, 457))) * (L.scene.green ?? 1); G.w = 1.2 + 0.9 * roll + 0.3 * small + 0.1 * (vn(x / 1.7, y / 1.7, 459) - 0.5); mix3(C.sand3, C.sand2, Math.max(0, Math.min(1, 0.5 + roll + 0.8 * small))); if (film > 0) { mix3(G.c, C.green, 0.72 * film); G.w += 0.1 * film * (0.5 + vn(x / 0.8 + y / 2.2, y / 0.9, 461)); } G.ang = 0.3 + (vn(x / 16, y / 16, 463) - 0.5) * 2; G.rip = 0; G.stone = 0.25;
    if (over === 'rock') { G.rock = 0.9; G.w += 1.6 * vn(x / 5, y / 5, 465) + 0.8; mix3(C.rust, C.rust3, 0.5 + small); } cones(L, C, x, y); return G; }
  // the open sea: no bottom in sight; long swells, and paler water where the plankton is thick
  if (land === 'sea') { G.w = -30; G.hill = 0; G.ang = 0.35 + 0.5 * roll; const pale = sm(0.52, 0.78, 0.6 * vn(x / 23 + 4, y / 13 + 2, 421) + 0.4 * vn(x / 7 + y / 9, y / 6, 423)); mix3(C.deep, C.shoal, pale); return G; }
  if (s.k === 'water') { const { bar, deep } = bed(L, s, x, y); G.w = -deep; mix3(C.wet, C.sand1, 0.35 + 0.5 * bar); G.rip = 0.5; if (over === 'floating') G.plants = 1; return G; }
  // dry land climbs from the water: a wet lip, a low step cut by past floods, then ground that rolls
  const d = Math.max(0, s.shore), far = Math.min(1, d / 26), step = sm(0.3, 0.7, vn(x / 19 + 6, y / 19 + 1, 407)), bank = s.k === 'sandbank' || s.k === 'bar';
  G.w = 0.05 + (bank ? 0.045 * Math.min(d, 18) : 0.07 * Math.min(d, 7) + step * 0.55 * sm(1.4, 3.4, d) + 0.5 * sm(9, 15, d + 7 * small)) + (roll * 1.7 + small * 0.34) * far * (land === 'swamp' ? 0.35 : 1);
  const sw = L.swales.length ? L.swale(x, y) : null; if (sw) { G.w = lerp(0.1, Math.max(0.5, G.w), sm(0.35, 1, sw.u)); G.fx = sw.fx; G.fy = sw.fy; G.ang = Math.atan2(sw.fy, sw.fx); G.rip = 0.8 * (1 - sw.u); }
  else if (d > 0 && !L.swales.length) G.w = Math.max(0.04, G.w);
  const v = Math.max(0, Math.min(1, 0.5 + 0.9 * roll + 0.7 * small)); mix3(C.sand3, C.sand2, v);
  const wetU = 1 - sm(0.4, 2.6 + 2 * small, d);
  if (land === 'dunes' && over !== 'clay') { const D = L.dune!, { f } = duneAt(L, x, y), w = Math.atan2(D.uy, D.ux); G.ang = f > D.steep ? w : w + Math.PI / 2; G.w = Math.max(G.w, 0.05 + 0.08 * d);
    if (f > D.steep || over === 'slide') { mix3(C.sand3, C.sand1, 0.4 + small); G.rip = 0; } else if (f < D.flat) { mix3(C.sand3, C.rust, 0.35 + small); G.rip = 0.45; G.stone = 0.18; G.plants = 0.36 * sm(0.45, 0.7, vn(x / 12 + 5, y / 12 + 3, 409)); } else { mix3(C.sand1, C.sand2, 0.35 + roll + 0.5 * (f - D.flat) / (D.steep - D.flat)); G.rip = 1; } }
  else if (over === 'rock') { G.rock = 1; mix3(C.rust, C.rust3, 0.4 + small + roll); G.w += 0.9; G.ang = Math.atan2(0.8, 0.6); }
  else if (over === 'gravel') { G.stone = 1; mix3(C.sand2, C.wet, 0.4 + small); }
  else if (over === 'clay') { G.rip = -1; mix3(C.wet, C.sand2, 0.45 + small); G.w = Math.min(G.w, 0.2 + 0.03 * d); }
  else if (over === 'tar') { const skin = vn(x / 2.6 + 4, y / 2, 471), sky = vn(x / 2.8 + 8, y / 1.5 + 0.3 * vn(x / 2, y / 2, 475), 477); mix3([15, 13, 15], [44, 35, 31], sm(0.4, 0.8, skin)); mix3(G.c, [150, 164, 178], 0.7 * sm(0.62, 0.72, sky)); G.w = 0.03; G.rip = 0; G.stone = 0; G.ang = 0.12 * (vn(x / 5, y / 5, 473) - 0.5); return G; }   // (still and glossy: broad patches of the sky lie level on it)
  else if (over === 'marsh') { G.w = 0.1 + 0.62 * (vn(x / 3.4 + 51, y / 2.6 + 23, 81) - 0.56) * -1; mix3(C.wet, C.sand3, 0.4 + small); G.plants = 0.75 * sm(0.4, 0.62, vn(x / 2.4 + 9, y / 2.4 + 2, 83)); }
  else if (bank || over === 'sandy') { mix3(C.tan3, C.tan2, 0.55 + roll + small); G.ang = L.biomes.length ? 0.5 * (vn(x / 26, y / 9, 485) - 0.5) : G.ang + Math.PI / 2; G.rip = L.biomes.length ? 0.15 : 0.45; if (s.k === 'sandbank') G.stone = 0.25; }
  else if (land === 'sand') { const red = s.k === 'west' ? sm(0.55, 0.7, vn(x / 28 + 7, y / 28 + 3, 17)) : 0; if (red) mix3(G.c, C.rust, red * 0.7); G.rip = sw ? 0.8 : 0.55 * (1 - far) + 0.2; G.stone = 0.5 * sm(0.5, 0.75, vn(x / 16 + 3, y / 16 + 9, 19)); if (d < 9) G.ang += Math.PI / 2;
    const f = 0.62 * vn(x / 13 + 31, y / 13 + 17, 5) + 0.38 * vn(x / 3.6 + 5, y / 3.6 + 11, 7); G.plants = sm(0.46, 0.6, f) * (1 - sm(3, 3 + 24 * Math.max(0, f - 0.42), d)) * (sw ? 0.2 : 1); }
  else if (land === 'plain') { const red = sm(0.55, 0.72, vn(x / 30 + 7, y / 22 + 2, 165)); mix3(G.c, C.rust, red * 0.6); G.plants = 0.7 * sm(0.4, 0.66, 0.6 * vn(x / 17 + 3, y / 11 + 9, 161) + 0.4 * vn(x / 3.6, y / 3, 163)); G.ang = 0.35 * (vn(x / 40, y / 40, 167) - 0.5); G.rip = 0.3; G.stone = 0.12; }
  else { const wet = land === 'swamp', p = 0.6 * vn(x / (wet ? 7 : 19) + 31, y / (wet ? 7 : 19) + 17, 5) + 0.4 * vn(x / (wet ? 2.2 : 5) + 5, y / (wet ? 2.2 : 5) + 11, 7); G.plants = sm(0.36, 0.6, p) * sm(wet ? 0.3 : 1.2, wet ? 1.4 : 5, d) * (sw ? 0.15 : 1); G.ang = (vn(x / 9, y / 9, 9) - 0.5) * 5; }
  // the stretches of country laid over it, each with its own soil, plants and height
  if (L.biomes.length && !over) for (const [q, w] of L.country(x, y)) { const b = q.b, cl = b.clump_m || 9, n = 0.6 * vn(x / cl + 21, y / cl + 37, 481) + 0.4 * vn(x / (cl * 0.27) + 5, y / (cl * 0.27) + 9, 483), s0 = hex(b.soil[0]), s1 = hex(b.soil[1]); for (let i = 0; i < 3; i++) G.c[i] = lerp(G.c[i], lerp(s0[i], s1[i], v), w);
    // (covering all of it, the plants close over; covering little, they stand in clumps)
    G.plants = lerp(G.plants, b.plants * sm(0.62 - 0.6 * b.plants, 0.84 - 0.55 * b.plants, n), w) * (d < 1.4 ? sm(0.3, 1.4, d) : 1); G.stone = lerp(G.stone, b.stone || 0, w); G.rip = lerp(G.rip, b.rip || 0, w); G.rock = Math.max(G.rock * (1 - w), (b.rock || 0) * w);
    if (b.lift_m) { const up = b.lift_m, face = 4 * w * (1 - w); G.w += up * w * Math.min(1, d / 6); if (up / (b.edge_m ?? 4) > 0.55) { G.rock = Math.max(G.rock, face * 0.9); G.plants *= 1 - 0.8 * face; } }
    if (b.leaf) { const l = hex(b.leaf); for (let i = 0; i < 3; i++) G.leaf[i] = G.lw > 0 ? lerp(G.leaf[i], l[i], w) : l[i]; G.lw = Math.max(G.lw, w); } }
  G.plants *= L.scene.green ?? 1; if (wetU > 0 && !G.rock) mix3(G.c, C.wet, 0.8 * wetU); return G; }

/** a square of land, `n` points a side: h the heights (with the hills, without them, and the current), c the colour and the plants, k which way strokes lie, ripples, stones and rock, lf the leaves */
export interface Land { n: number; h: Float32Array; c: Uint8Array; k: Uint8Array; lf: Uint8Array }
/** the land of a square whose corner is at x, y and whose side is `span` metres. `run(ms)` works for that long and gives it back once it is done */
export function making(L: Lay, x: number, y: number, span: number, N: number): { run(ms: number): Land | null } { let row = 0; const P = palOf(L), C = Object.fromEntries(Object.entries(P).filter(e => e[1][0] === '#').map(e => [e[0], rgb(e[1])])) as Cols;
  const h = new Float32Array(N * N * 4), c = new Uint8Array(N * N * 4), k = new Uint8Array(N * N * 4), lf = new Uint8Array(N * N * 4), st = span / N, fin = (a: number) => { const u = a / TAU + 0.5; return Math.round((u - Math.floor(u)) * 255); };
  const run = (ms: number): Land | null => { const t0 = performance.now(); for (; row < N; row++) { if (performance.now() - t0 > ms) return null; const j = row; for (let i = 0; i < N; i++) { const g = groundAt(L, C, x + (i + 0.5) * st, y + (j + 0.5) * st), o = (j * N + i) * 4; h[o] = g.w + g.hill; h[o + 1] = g.w; h[o + 2] = g.fx; h[o + 3] = g.fy;
    for (let q = 0; q < 3; q++) c[o + q] = Math.max(0, Math.min(255, g.c[q])); c[o + 3] = 255 * Math.max(0, Math.min(1, g.plants)); k[o] = fin(g.ang); k[o + 1] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, g.rip))); k[o + 2] = 255 * Math.min(1, g.stone); k[o + 3] = 255 * g.rock; for (let q = 0; q < 3; q++) lf[o + q] = g.leaf[q]; lf[o + 3] = 255 * g.lw; } }
  // where one ground meets another the strokes follow the edge, as a painter's would (they had crossed it, all lying flat, and a pool of tar had a saw-toothed rim)
  { const v = new Float32Array(N * N); for (let o = 0; o < N * N; o++) { const a = c[o * 4 + 3] / 255, u = 0.8 * sm(0.25, 0.75, a); v[o] = (0.4 * c[o * 4] + 0.5 * c[o * 4 + 1] + 0.1 * c[o * 4 + 2]) / 255 * (1 - 0.5 * u) + 0.25 * u + (h[o * 4 + 1] < 0 && L.scene.land !== 'sea' ? 0.3 : 0); }
    const gx = new Float32Array(N * N), gy = new Float32Array(N * N); for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const o = j * N + i; let X = 0, Y = 0; for (let q = -2; q <= 2; q++) { const w = 3 - Math.abs(q); X += w * (v[o + q * N + 2] + v[o + q * N + 1] - v[o + q * N - 1] - v[o + q * N - 2]); Y += w * (v[o + 2 * N + q] + v[o + N + q] - v[o - N + q] - v[o - 2 * N + q]); } gx[o] = X / 18; gy[o] = Y / 18; }
    for (let o = 0; o < N * N; o++) { const m = Math.hypot(gx[o], gy[o]), e = sm(0.045, 0.13, m); if (e <= 0) continue; const was = (k[o * 4] / 255 - 0.5) * TAU; let tx = -gy[o] / m, ty = gx[o] / m; if (tx * Math.cos(was) + ty * Math.sin(was) < 0) { tx = -tx; ty = -ty; } k[o * 4] = fin(Math.atan2(lerp(Math.sin(was), ty, e), lerp(Math.cos(was), tx, e))); } }
    return { n: N, h, c, k, lf }; };
  return { run }; }
