// What a finger has landed on, and the small answer it gets (docs/ENGINE.md; docs/BRAND-BOOK.md, 8). Everything answers within a tenth of a second, and each in its own way: an animal turns an ear and then looks up
// at you; a fern bends and springs back, and whoever stands by it wonders who that was; water rings; the ground gives up a little dust; and the sky answers with a breath of wind, which crosses the land and is felt by all.
//   const on = under(eye, aspect, sx, sy, { things, ground, level }, finger);   (sx, sy: shares of the picture, from its top left corner; finger: half a fingertip, as a share of its height: 22 pixels)
//   const { event, to } = touched(on, t, eye, things, E, hand);   → the event, and the ids of those in whose lists it belongs
import type { Event, Eye, Sec } from './types';
import type { LandElements } from './elements';

/** something that can be touched: where its middle is, how long and how tall it is (metres; `seen`, in director.ts, works them out for an animal), which way it faces */
export interface Thing { id: string; what: 'animal' | 'plant'; x: number; z: number; y?: number; len: number; tall: number; h?: number }
/** what lies under a finger, where on it that is, and how far from the eye */
export interface Under { what: 'animal' | 'plant' | 'water' | 'ground' | 'sky'; id?: string; x: number; y: number; z: number; far: number }
type V3 = [number, number, number];
const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };

/** the way out from the eye through a place on the picture */
export function ray(E: Eye, aspect: number, sx: number, sy: number): V3 { const f = E.to.map((q, i) => q - E.at[i]), l = Math.hypot(f[0], f[1], f[2]), F = f.map(q => q / l), n = Math.hypot(F[0], F[2]), r = [-F[2] / n, 0, F[0] / n], u = [-r[2] * F[1], r[2] * F[0] - r[0] * F[2], r[0] * F[1]], ty = Math.tan(E.fov / 2), a = (2 * sx - 1) * ty * aspect, b = (1 - 2 * sy) * ty, d = F.map((q, i) => q + r[i] * a + u[i] * b), m = Math.hypot(d[0], d[1], d[2]); return [d[0] / m, d[1] / m, d[2] / m]; }
/** how near a ray comes to a thing, where 1 is its skin, and how far along that is. (Its shape here: a box with its corners rounded off, `more` metres bigger all round. A body lies inside it from nose to tail) */
function meets(E: Eye, d: V3, o: Thing, more: number): [near: number, far: number] { const c = Math.cos(o.h ?? 0), s = Math.sin(o.h ?? 0), A = 0.5 * o.len + more, B = 0.5 * o.tall + more, D = (o.what === 'plant' ? 0.5 : 0.16) * o.len + more, x = E.at[0] - o.x, y = E.at[1] - (o.y ?? 0) - 0.5 * o.tall, z = E.at[2] - o.z, p = [(x * c + z * s) / A, y / B, (z * c - x * s) / D], q = [(d[0] * c + d[2] * s) / A, d[1] / B, (d[2] * c - d[0] * s) / D], m = q[0] * q[0] + q[1] * q[1] + q[2] * q[2], at = (u: number) => { const X = p[0] + q[0] * u, Y = p[1] + q[1] * u, Z = p[2] + q[2] * u; return X * X * X * X + Y * Y * Y * Y + Z * Z * Z * Z; };
  let u = -(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / m, w = 1.5 / Math.sqrt(m); for (let i = 0; i < 18; i++) { if (at(u - w) < at(u)) u -= w; else if (at(u + w) < at(u)) u += w; else w *= 0.5; } return [Math.pow(at(u), 0.25), u]; }

/** what is under a finger. One that is touched outright hides what is behind it; and a little one that was only just missed is the one that was meant */
export function under(E: Eye, aspect: number, sx: number, sy: number, land: { things: readonly Thing[]; ground?: (x: number, z: number) => number; level?: number | null }, finger = 0.03): Under { const d = ray(E, aspect, sx, sy), g = land.ground ?? (() => 0), level = land.level ?? -1e9, at = (u: number): V3 => [E.at[0] + d[0] * u, E.at[1] + d[1] * u, E.at[2] + d[2] * u], above = (u: number) => { const p = at(u); return p[1] - Math.max(level, g(p[0], p[2])); }, wide = 2 * finger * Math.tan(E.fov / 2);
  // the land itself: along the ray, in steps that grow, until it is under the ground or the water
  let far = Infinity, a = 0.1, b = 0.3; while (b < 900 && above(b) > 0) { a = b; b += Math.max(0.12, 0.05 * b); } if (b < 900) { for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (above(m) > 0) a = m; else b = m; } far = b; }
  const hits: { o: Thing; far: number; miss: number }[] = []; for (const o of land.things) { const [n, u] = meets(E, d, o, 0); if (u < 0.2) continue; if (n <= 1) { hits.push({ o, far: u, miss: 0 }); continue; } const [m] = meets(E, d, o, wide * u); if (m <= 1) hits.push({ o, far: u, miss: (n - 1) / (n - m) }); }
  let wall = far + 0.5; for (const h of hits) if (!h.miss && h.o.what === 'animal') wall = Math.min(wall, h.far); let best: typeof hits[number] | null = null, least = Infinity; for (const h of hits) { if (h.far > wall + 1e-6 + 0.5 * h.o.len) continue; const cost = h.miss + 0.3 * cl(Math.max(h.o.len, h.o.tall) / (8 * wide * h.far)) + (h.o.what === 'plant' ? 0.35 : 0) + h.far * 1e-4; if (cost < least) { least = cost; best = h; } }
  if (best) { const p = at(best.far); return { what: best.o.what, id: best.o.id, x: p[0], y: p[1], z: p[2], far: best.far }; } if (far === Infinity) { const p = at(40); return { what: 'sky', x: p[0], y: p[1], z: p[2], far: 900 }; } const p = at(far); return { what: level > g(p[0], p[2]) ? 'water' : 'ground', x: p[0], y: p[1], z: p[2], far }; }

/** What it does there: the mark it leaves on the land (elements.ts), and the event, with the ids of those who notice. A tap on an animal comes from you, on this side of the picture; but if somebody of ours stands by it (`hand`),
 *  it is their hand that touches it. A plant, the ground or the water, touched: whoever is near looks round at that. The sky: no event, for the wind itself brings the news */
export function touched(on: Under, t: Sec, E: Eye, things: readonly Thing[], land?: LandElements | null, hand?: { x: number; z: number; by: string }): { event: Event | null; to: string[] } {
  const gap = (o: Thing, x: number, z: number) => { const c = Math.cos(o.h ?? 0), s = Math.sin(o.h ?? 0), X = Math.abs((x - o.x) * c + (z - o.z) * s) - 0.5 * o.len, Z = Math.abs((z - o.z) * c - (x - o.x) * s) - 0.16 * o.len; return Math.hypot(Math.max(0, X), Math.max(0, Z)); };
  if (on.what === 'animal') { const o = things.find(q => q.id === on.id), near = hand && o && gap(o, hand.x, hand.z) < 1.3; return { event: near ? { at: t, what: 'touch', x: hand.x, z: hand.z, by: hand.by } : { at: t, what: 'tap', x: E.at[0], z: E.at[2], by: 'you' }, to: [on.id!] }; }
  if (on.what === 'sky') { land?.put('breath', on.x, on.z, t); return { event: null, to: [] }; }
  if (on.what !== 'plant') land?.put('finger', on.x, on.z, t, undefined, on.what === 'water'); return { event: { at: t, what: 'tap', x: on.x, z: on.z, by: 'you' }, to: things.filter(o => o.what === 'animal' && gap(o, on.x, on.z) < 4 + o.tall).map(o => o.id) }; }

/** how far a plant leans away from the finger, `u` seconds after (-1 to 1): most of the way in a tenth of a second, and then to and fro until it is still. A tall one swings slower */
export const bends = (u: Sec, tall = 0.8) => { const k = Math.sqrt(cl(tall, 0.3, 6) / 0.8); return u <= 0 || u > 5 * k ? 0 : Math.sin(Math.PI * 2 * 1.7 * u / k) * Math.exp(-1.5 * u / k) * (1 - sm(3.5, 5, u / k)); };
/** the dust that a finger raises from the ground, `u` seconds after: how thick it is (0 to 1), and how wide (metres). On wet ground (`soft`, from the elements) there is hardly any */
export const dust = (u: Sec, soft = 0.3) => ({ much: u <= 0 || u > 3 ? 0 : (1 - 0.9 * sm(0.4, 0.8, soft)) * sm(0, 0.08, u) * Math.exp(-u / 0.8) * (1 - sm(2, 3, u)), wide: 0.12 + 0.55 * (1 - Math.exp(-Math.max(0, u) / 0.7)) });
