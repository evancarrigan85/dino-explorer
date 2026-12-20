// The diorama's ground and its animals' places, worked out from the scene file alone (content/dioramas/<id>.json, exported with its
// brief's decisions as app/public/data/dioramas.json). Nothing here draws: a manner of drawing (draw.ts) asks this file what kind of
// ground lies at a point and where each animal is at a clock time, so the picture and the checks read one answer.
//
// Everything is a function of the scene and the clock: no chance (CLAUDE.md rule 5). Variety comes from `hash`, of an index or a place.
// Lengths are metres, x east and y north from the middle of the scene; angles are radians, 0 = east, turning towards north.

export type Status = 'documented' | 'inferred' | 'imagined';
export type Zone = 'air' | 'bank' | 'edge' | 'sand' | 'water';
export type GroundKind = 'water' | 'sandbank' | 'bar' | 'west' | 'east';
export interface Part { id: string; from: string; says: string; look: string; centreline?: number[][]; width_m?: number[]; outline?: number[][]; at?: number[][]; tall_m?: number; crown_m?: number }
export interface Cast { name: string; len_m: number; len_is?: 'wingspan'; zone: Zone; home: [number, number]; says: string; n?: number; from?: string; from_above?: string; note?: string;
  sz?: { k: string; a: number; b?: number; m?: string } | null; basis?: { k: string; text: string } | null; sil?: string | null }
export interface Decision { says: string; status: Status; why: string; layer: string; refs: string[] }
export interface Scene { id: string; site: string; name: string; where: string; when: string; t: number; caption: string; at: [number, number]; world_m: { w: number; h: number };
  light: { from: string; sun_from: string; shadow: number }; ground: Part[]; never: string[]; cast: Cast[]; behaviour: { from: string; together: string; rules: string[] };
  decisions: Record<string, Decision>; refs: Record<string, { a: string; y: number; t: string; j: string; d: string }> }

const TAU = Math.PI * 2;
// a fixed scramble of whole numbers into [0, 1): the same numbers always give the same answer
export const hash = (a: number, b = 0, c = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

// a smooth curve through points (Catmull–Rom), `per` steps a span; closed for an outline
const smooth = (pts: number[][], per: number, closed: boolean) => {
  const n = pts.length, out: number[][] = [], at = (i: number) => closed ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < per; k++) { const u = k / per, u2 = u * u, u3 = u2 * u; out.push(p1.map((_, d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * u3))); } }
  if (!closed) out.push(pts[n - 1].slice()); return out; };
const inside = (poly: number[][], x: number, y: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

export interface Lay {
  scene: Scene;
  mid: number[][];              // the river's middle line: [x, y, half width], every few metres, south to north
  west: number[][]; east: number[][];   // its two banks
  bank: number[][]; bar: number[][];    // the sandbank island and the bar joined to the east bank, as smooth outlines
  trees: number[][]; logs: number[][];
  sun: [number, number];        // which way a shadow falls, as a unit vector, times the scene's shadow length per metre of height
  near(x: number, y: number): { i: number; d: number; side: number; half: number; fx: number; fy: number };
  kind(x: number, y: number): GroundKind;
  wet(x: number, y: number): number;    // how far inside the water, in metres from its nearest edge (bank, island or bar); below 0 on land
  status(partId: string): Status;
}

export function lay(scene: Scene): Lay {
  const part = (id: string) => scene.ground.find(g => g.id === id), riv = part('river')!;
  const mid = smooth(riv.centreline!.map((p, i) => [p[0], p[1], riv.width_m![i] / 2]), 24, false);
  const dir = (i: number) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const west: number[][] = [], east: number[][] = [];
  for (let i = 0; i < mid.length; i++) { const [fx, fy] = dir(i), p = mid[i]; west.push([p[0] - fy * p[2], p[1] + fx * p[2]]); east.push([p[0] + fy * p[2], p[1] - fx * p[2]]); }
  const bank = part('sandbank') ? smooth(part('sandbank')!.outline!, 10, true) : [], bar = part('pointbar') ? smooth(part('pointbar')!.outline!, 10, true) : [];
  const near = (x: number, y: number) => { let bi = 0, bd = Infinity; for (let i = 0; i < mid.length; i++) { const d = (mid[i][0] - x) ** 2 + (mid[i][1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
    const [fx, fy] = dir(bi), p = mid[bi]; return { i: bi, d: Math.sqrt(bd), side: (x - p[0]) * fy - (y - p[1]) * fx, half: p[2], fx, fy }; };   // side > 0: east of the middle line
  const edgeD = (poly: number[][], x: number, y: number) => { let m = Infinity; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i], vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); m = Math.min(m, Math.hypot(a[0] + vx * u - x, a[1] + vy * u - y)); } return m; };
  const kind = (x: number, y: number): GroundKind => { if (bank.length && inside(bank, x, y)) return 'sandbank'; if (bar.length && inside(bar, x, y)) return 'bar'; const n = near(x, y); return n.d < n.half ? 'water' : n.side > 0 ? 'east' : 'west'; };
  const wet = (x: number, y: number) => { const n = near(x, y), k = kind(x, y); if (k !== 'water') return -1; let d = n.half - n.d; if (bank.length) d = Math.min(d, edgeD(bank, x, y)); if (bar.length) d = Math.min(d, edgeD(bar, x, y)); return d; };
  const from: Record<string, [number, number]> = { 'south-west': [0.7071, 0.7071], 'south-east': [-0.7071, 0.7071], west: [1, 0], south: [0, 1], east: [-1, 0], 'north-west': [0.7071, -0.7071], 'north-east': [-0.7071, -0.7071] };
  const s = from[scene.light.sun_from] || from['south-west'];
  return { scene, mid, west, east, bank, bar, trees: part('conifers')?.at || [], logs: part('logs')?.at || [], sun: [s[0] * scene.light.shadow, s[1] * scene.light.shadow], near, kind, wet,
    status: id => scene.decisions[part(id)?.from || id]?.status || 'imagined' };
}

// Where an animal is at a clock time. Each keeps to its own ground on a slow closed loop round its home: a walker on its bank, a
// swimmer in the channel, the hunter at the water's edge in the shallows, a flier in wide circles over anything. The loop is fitted
// once (`fit`): shrunk until every point of it lies on the right ground, so no clock time can put an animal where it could not be.
export interface Pose { x: number; y: number; h: number; phase: number; alt: number; still: boolean }
export interface Walk { c: Cast; k: number; i: number; cx: number; cy: number; a: number; b: number; tilt: number; period: number; t0: number; alt: number; still: boolean; ok(x: number, y: number): boolean }

const SPEED: Record<Zone, number> = { bank: 1.0, edge: 0.9, water: 0.5, sand: 0, air: 9 };   // metres a second: a slow walk; a drifting fish; a glide
export function fit(L: Lay): Walk[] {
  const out: Walk[] = [];
  L.scene.cast.forEach((c, i) => { for (let k = 0; k < (c.n || 1); k++) {
    const len = c.len_m, z = c.zone, n = L.near(c.home[0], c.home[1]), along = Math.atan2(n.fy, n.fx);
    const cx = c.home[0] + (k ? (hash(i, k, 1) - 0.5) * 6 * Math.max(1, len) : 0), cy = c.home[1] + (k ? (hash(i, k, 2) - 0.5) * 6 * Math.max(1, len) : 0);
    const ok = z === 'air' ? () => true : z === 'water' ? (x: number, y: number) => L.wet(x, y) > Math.min(6, len * 0.7)
      : z === 'edge' ? (x: number, y: number) => { const w = L.wet(x, y); return w > 0.5 && w < 14 && L.near(x, y).side > 0; }
      : z === 'sand' ? (x: number, y: number) => L.kind(x, y) === 'sandbank' : (x: number, y: number) => { const g = L.kind(x, y); return (g === 'east' || g === 'west') && L.near(x, y).d - L.near(x, y).half > len * 0.6; };
    // the loop: an ellipse, long along the river for swimmers and the hunter at the edge, rounder for walkers, wide circles for fliers
    let a = z === 'air' ? 62 + 20 * hash(i, 3) : z === 'edge' ? len * 2.6 : z === 'water' ? Math.max(8, len * 3) : z === 'sand' ? 0 : len * (2.2 + hash(i, 4));
    let b = z === 'air' ? a * 0.8 : z === 'edge' ? 2.4 : z === 'water' ? Math.max(3, len * 0.9) : z === 'sand' ? 0 : len * (1.3 + 0.8 * hash(i, 5));
    const tilt = z === 'air' ? hash(i, 6) * TAU : z === 'bank' ? along + (hash(i, 7) - 0.5) * 1.2 : along;
    let px = cx, py = cy;
    if (z === 'edge') { // the middle of its beat is the nearest point of the east shallows, about 6 m into the water
      const m = L.mid[n.i]; px = m[0] + n.fy * (m[2] - 6); py = m[1] - n.fx * (m[2] - 6); }
    const on = (aa: number, bb: number) => { for (let s = 0; s < 48; s++) { const u = s / 48 * TAU, ex = aa * Math.cos(u), ey = bb * Math.sin(u); if (!ok(px + ex * Math.cos(tilt) - ey * Math.sin(tilt), py + ex * Math.sin(tilt) + ey * Math.cos(tilt))) return false; } return true; };
    let tries = 0; while (z !== 'air' && z !== 'sand' && !on(a, b) && tries++ < 40) { a *= 0.88; b *= 0.88; }
    const still = z === 'sand' || (z !== 'air' && !on(a, b)), round = TAU * Math.sqrt((a * a + b * b) / 2) || 1;
    out.push({ c, k, i, cx: px, cy: py, a, b, tilt, period: still ? 1 : round / SPEED[z], t0: hash(i, k, 8), alt: z === 'air' ? 30 + 20 * hash(i, 9) : 0, still, ok });
  } });
  return out;
}

export function pose(w: Walk, t: number): Pose {
  if (w.still) return { x: w.cx, y: w.cy, h: hash(w.i, w.k, 10) * TAU, phase: 0, alt: 0, still: true };
  const dirn = hash(w.i, w.k, 11) < 0.5 ? 1 : -1, u = (w.t0 + t / w.period) * TAU * dirn, ex = w.a * Math.cos(u), ey = w.b * Math.sin(u), ct = Math.cos(w.tilt), st = Math.sin(w.tilt);
  const vx = -w.a * Math.sin(u) * dirn, vy = w.b * Math.cos(u) * dirn, stride = Math.max(0.6, w.c.len_m * 0.45);
  return { x: w.cx + ex * ct - ey * st, y: w.cy + ex * st + ey * ct, h: Math.atan2(vx * st + vy * ct, vx * ct - vy * st), phase: t * SPEED[w.c.zone] / stride + w.t0, alt: w.alt, still: false };
}
