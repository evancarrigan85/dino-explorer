// The diorama's ground and its animals' places, worked out from the scene file alone (content/dioramas/<id>.json, exported with its
// brief's decisions as app/public/data/dioramas.json). Nothing here draws: a manner of drawing (draw.ts) asks this file what kind of
// ground lies at a point and where each animal is at a clock time, so the picture and the checks read one answer.
//
// Everything is a function of the scene and the clock: no chance (CLAUDE.md rule 5). Variety comes from `hash`, of an index or a place.
// Lengths are metres, x east and y north from the middle of the scene; angles are radians, 0 = east, turning towards north.

import { ambush } from './ambush';
import { cells, ring } from './cells';
import { strideM } from '../creatures';
import { Minds } from './behave';
import { duneAt, depth, HIPS } from './lands';
import type { Act } from './weather';
import type { Look } from './figures';
import { inUnits } from './units';
import { roomy, solidGround, type SolidGround } from './solidland';
export { inUnits };

export type Status = 'documented' | 'inferred' | 'imagined';
export type Zone = 'air' | 'bank' | 'edge' | 'sand' | 'water';
export type GroundKind = 'water' | 'sandbank' | 'bar' | 'west' | 'east';
export interface Part { id: string; from: string; says: string; look: string; centreline?: number[][]; width_m?: number[]; outline?: number[][]; at?: number[][]; tall_m?: number; crown_m?: number;
  form?: TreeForm; scatter?: { gap_m: number; keep: number; shore_m?: [number, number]; clear?: number[][]; within?: string };   // trees set by a rule (see `plant`), and the open places [x, y, radius] kept clear of them
  pool?: boolean; stream?: boolean;                             // still water (an outline); a creek (a centreline and widths) that runs from its first point to its last
  swale?: boolean;                                              // a dry flood channel (a centreline and widths): it fills when the land's play says `flood`
  surface?: 'marsh' | 'clay' | 'gravel' | 'rock' | 'sandy' | 'floating' | 'slide' | 'tar' | 'eggbox' | 'swales' | 'crystals' | 'mat';              // a patch of other ground, by its outline
  // a stretch of country with a look of its own (Evan, 22 Dec 2026: “multiple biomes with that much space … the WHOLE landscape as its own character”), by its outline:
  // the two colours of its soil, its plants (their colour, how much of the ground they cover, how many metres a clump is), how many metres it stands above the land round it, and how wide its edge is
  biome?: { soil: [string, string]; leaf?: string; plants: number; clump_m?: number; lift_m?: number; edge_m?: number; stone?: number; rip?: number; rock?: number };
  tint?: [string, string, string];                              // the leaves of these trees, dark to light, where they differ from the scene's own
  hills?: number[][];                                           // rising ground: [x, y, how far it reaches, its height], in metres
  boulders?: number[][];                                        // [x, y, how wide], in metres
  dunes?: { to_deg: number; spacing_m: number; tall_m: number; flat_m?: number; steep_deg?: number; foot?: [number, number] };   // (flat_m: level ground between two dunes; steep_deg: the slope of the steep side, which with the height says how wide it is; foot: a point where a steep side ends)
  reef?: boolean;                                               // a reef's flat top, by its outline: the sea is shallow over it and deep all round (the whole scene is sea)
  domes?: number[][];                                           // [x, y, how wide], in metres: sponges on the reef's top
  cones?: number[][];                                           // [x, y, how wide, how tall]: pointed heaps of layered rock
  prints?: number[][][];                                        // lines of footprints, each a row of points; the first number of a line's first point's third place says whose: 0 a person, 1 a mammoth, 2 a wolf
  carcasses?: Carcass[];                                        // a body that lay here before the scene opens: whose, where, how long, how old (0 fresh, 1 dry)
  burrows?: number[][];                                         // [x, y, how wide the mouth is, which way it opens in degrees east of north]
  nests?: number[][] }                                          // [x, y, how wide the ring of eggs is], in metres
export type TreeForm = 'conifer' | 'broadleaf' | 'palm' | 'scale-tree' | 'stump' | 'bush' | 'reeds' | 'tussock' | 'fern' | 'snag';   // (the last five are low or bare: a shrub with no trunk, a stand of reeds, a tuft of tall grass, a crown of fronds, a dead tree)
export type Land = 'sand' | 'forest' | 'dunes' | 'swamp' | 'plain' | 'reef' | 'sea' | 'floor' | 'shoals' | 'platform';   // which kind of ground a scene is drawn with (lands.ts)
const LOW: TreeForm[] = ['bush', 'reeds', 'tussock', 'fern'];
export interface Tree { x: number; y: number; form: TreeForm; tall: number; crown: number; part: string; tint?: [string, string, string]; v?: number; heads?: boolean }   // (v: low plants come in eight shapes, each drawn once and used again)
export interface Cast { name: string; croc?: import('./crocs').Croc;   // (a crocodile's build, seen from above: crocs.ts)
  ledge?: boolean; carries?: [k: number, from: number, to: number][]; looks?: string[];   // (in a scene with a cliff: it keeps to the shelf on its face; when it has a bone in its jaws; which bodies its kind come in, one for each)
  treads?: import('./side').Treads;   // (on a river bank seen from the side: where each one walks, moment by moment, bank.ts)
  swims?: import('./side').Swims;   // (in a sea seen from the side: how it swims, side.ts)
  at?: number[][];   // (where each one is, for what does not move about: [x, y, its size as a share of len_m, which way it lies in degrees])
  pockets?: number[][];   // (where the second and later ones of a kind live, when the scene sets it: small groups in different parts of the land)
  groups?: { at: [number, number]; n: number; young?: number }[];   // (more groups of the kind, each living by itself in another part of the land)
  card?: string | null; grazes?: boolean; load?: boolean; child?: boolean;   // (a person who drags a load on poles, or carries a child)
  plan?: string; tone?: string; look?: Look; start?: number; lives?: 'alone' | 'pair' | 'herd' | 'shoal' | 'flock'; young?: number; deep?: number;                          // how far down it swims in clear water: 0 at the top, 1 almost lost in the blue
  roam?: [a: number, b: number, turn: number];                       // its round, when the scene sets it: half its length and width in metres, and which way it lies (degrees)
    // (how it lives with its own kind, and how many of a herd are young: behave.ts, fit)
  real_m?: number; len_m: number; len_is?: 'wingspan'; zone: Zone; home: [number, number]; says: string; n?: number; from?: string; from_above?: string; note?: string;
  sz?: { k: string; a: number; b?: number; m?: string } | null; basis?: { k: string; text: string } | null; sil?: string | null;
  art?: { by: string; lic: string; licUrl: string; of: string; level: 'own' | 'member' | 'relative'; img: string } | null }
export interface Decision { says: string; status: Status; why: string; layer: string; refs: string[] }
/** the behaviour grid's part of a scene (content/behaviours.json): what each walker spends its time on, and what it does about each other one */
export type DoAct = 'graze' | 'browse' | 'drink' | 'sniff' | 'flick' | 'look' | 'rest' | 'feed'; export type Tie = 'fears' | 'hunts' | 'herd' | 'own' | 'big' | 'other';
export interface Sure { sure: Status; why: string; refs?: string[] }
export interface Grid { acts: Record<DoAct, Sure & { name: string; words: string }>; animals: Record<string, Sure & Partial<Record<DoAct, number>>>; between: Record<Tie, Sure & { name: string; does: string; notice: number; stare_s: number; leave: number; room: number; passes_m?: number }>;
  meets?: Meets[]; bouts?: Bout[]; first?: { hunter: string; prey: string; card: Card }[] }
/** how a hunter and what it hunted meet: `cards` says how often each way it goes turns up (a hand of them is dealt in a fixed order). `catch` ends in a kill, once in a scene and only where the scene's own first meetings say so (Evan, 22 Dec 2026: “It's OK if there's a killing on screen”). */
export type Card = 'stare' | 'stand-off' | 'charge' | 'rush' | 'drift' | 'chase' | 'dash' | 'freeze' | 'catch' | 'butt';   // (`butt`: what was hunted runs at the hunter and the blow lands; the hunter limps away)
/** what two of a kind do with each other (Evan, 22 Dec 2026: “interaction animations too - neutral, avoidance, impact, injury”): `greet`, nose to nose and on; `spar`, a trial of strength, head to head, that one of them gives up. `hurts`: the one that gives up may limp for a while */
export interface Bout extends Sure { who: string; kind: 'greet' | 'spar'; share: number; hurts?: boolean }
export interface Meets extends Sure { hunter: string; prey: string; cards: Partial<Record<Card, number>> }
export type Doing = 'stand' | 'walk' | 'watch' | 'room' | 'stalk' | 'face' | 'rush' | 'chase' | 'flee' | 'off' | 'strike' | 'down' | 'butt' | 'greet' | 'spar' | 'wait' | 'hold' | 'held';
export interface Carcass { of: string; at: [number, number]; len_m: number; old: number; dir?: number }
export interface Scene { ambush?: import('./ambush').Ambush;   // (a snake that waits by the water: ambush.ts)
  side?: import('./side').SideOf;   // (a scene cut away and seen from the side: side.ts)
  stand?: { cycle: number; walk: number };   // (a scene you stand in, at eye height: Walk.tsx)
  id: string; site: string; story?: boolean; name: string; where: string; when: string; t: number; caption: string; at: [number, number]; world_m: { w: number; h: number }; open?: { x: number; y: number; across_m: number; wide_m?: number }; card?: { x: number; y: number; wide_m: number }; turn_deg?: number; reach?: number[];   // (reach: how many phone screens wide and high the reader may roam, 5 by 3 if not said, and how far its middle lies east and north of the opening, in the same screens)
  unit_m?: number;                              // how many metres one unit of the scene's plan is (1 if not said): a sea floor of animals as long as a finger is planned in units of a few centimetres
  pal?: Record<string, string>; green?: number;  // colours that differ from its land's own, and how much of the plants its land would have (1 if not said)
  land?: Land | 'country'; acts?: Act[]; acts_s?: number;   // what the land itself does, and how long before it begins again (weather.ts)
  light: { from: string; sun_from: string; shadow: number }; ground: Part[]; never: string[]; cast: Cast[]; ties?: [string, string, number][];   // who ate whom: [eater, eaten, 1 when the meal itself was found], from the place's food web
  behaviour: { from: string; together: string; rules: string[] }; grid?: Grid;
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
const inside = (poly: number[][], x: number, y: number) => ring(poly).has(x, y);   // (cells.ts)

// soft lumps from the scramble: 0 to 1, changing over about one unit
const soft = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, 601) * (1 - u) + hash(i + 1, j, 601) * u) * (1 - v) + (hash(i, j + 1, 601) * (1 - u) + hash(i + 1, j + 1, 601) * u) * v; };

// A point of the ground: its kind; `shore`, how far it is from the water's edge in metres (above 0 on land, below 0 in the water);
// and which way the current runs past it, as a unit vector.
export interface Biome { id: string; b: NonNullable<Part['biome']>; p: number[][]; box: number[] }
export interface Spot { k: GroundKind; shore: number; fx: number; fy: number }
export interface Lay {
  scene: Scene;
  mid: number[][];              // the river's middle line: [x, y, half width], every few metres, south to north
  west: number[][]; east: number[][];   // its two banks
  bank: number[][]; bar: number[][];    // the sandbank island and the bar joined to the east bank, as smooth outlines
  pools: number[][][];          // still water: ponds and pools, as smooth outlines
  dune: { ux: number; uy: number; gap: number; tall: number; steep: number; flat: number; foot: [number, number] | null } | null;   // which way the dunes' steep faces look, the metres from crest to crest, their height
  surface(x: number, y: number): 'marsh' | 'clay' | 'gravel' | 'rock' | 'sandy' | 'floating' | 'slide' | 'tar' | 'eggbox' | 'swales' | 'crystals' | 'mat' | null;
  swales: number[][][]; swale(x: number, y: number): { u: number; fx: number; fy: number } | null;   // how far from a dry channel's middle (0) to its edge (1), and the way its water ran
  rise(x: number, y: number): [number, number, number];   // the ground's height, and how steeply it climbs east and north
  hills: number[][]; boulders: number[][]; nests: number[][]; burrows: number[][]; domes: number[][]; cones: number[][]; prints: number[][][];
  reefs: number[][][]; reef(x: number, y: number): number;   // metres inside the edge of the reef's top (above 0), or out over its slope and the deep (below 0)
  biomes: Biome[]; country(x: number, y: number): [Biome, number][];   // the stretches of country a point lies in, and how far into each it is (0 at the edge, 1 well inside)
  trees: Tree[]; logs: number[][]; carcasses: Carcass[];
  sun: [number, number];        // which way a shadow falls, as a unit vector, times the scene's shadow length per metre of height
  near(x: number, y: number): { i: number; d: number; side: number; half: number; fx: number; fy: number };
  kind(x: number, y: number): GroundKind;
  wet(x: number, y: number): number;    // how far inside the water, in metres from its nearest edge (bank, island or bar); below 0 on land
  at(x: number, y: number): Spot;       // everything a manner of drawing asks of a point, in one call
  poolAt(x: number, y: number): string | null;   // the pool a point is in, by its part's name
  status(partId: string): Status;
}

// a scene planned in units smaller than a metre: its animals' lengths are brought to the same units (their real sizes stay in `real_m`)
// How far the reader's view may go: a box round the opening view, square to the screen, so many phone screens (as at the opening) wide and high and never past the plan.
// (Evan, 22 Dec 2026: “many times there are like no animals”: scenes had been hundreds of screens wide with life on a handful. Inside this box every screen holds something
// alive; app/scripts/populate.mjs settles it and check.cjs holds it.) `vw`, `vh`: a phone's opening screen, less the strips under the words.
export function reachOf(s: Scene) { const o = s.open || { x: 0, y: 0, across_m: Math.min(s.world_m.w, s.world_m.h) }, vw = Math.max(o.across_m * 0.68, o.wide_m || 0), vh = vw * 844 / 390, r = (s.turn_deg || 0) * TAU / 360, c = Math.abs(Math.cos(r)), n = Math.abs(Math.sin(r)), [a, b, e = 0, f = 0] = s.reach || [5, 3];
  let hw = a * vw / 2, hh = b * vh / 2; const W = s.world_m.w / 2 - 1e-6, H = s.world_m.h / 2 - 1e-6, over = Math.max((hw * c + hh * n) / W, (hw * n + hh * c) / H); if (over > 1) { if (c > 0.999) { hw = Math.min(hw, W); hh = Math.min(hh, H); } else { hw /= over; hh /= over; } }
  const cl = (v: number, half: number, w: number) => Math.max(-w + half, Math.min(w - half, v)); return { x: cl(o.x + e * vw, hw * c + hh * n, W), y: cl(o.y + f * vh, hw * n + hh * c, H), hw, hh, vw, vh: vh * 0.72 }; }
export function lay(scene0: Scene): Lay { const scene = inUnits(scene0);
  const part = (id: string) => scene.ground.find(g => g.id === id), riv = part('river');
  const mid = riv ? smooth(riv.centreline!.map((p, i) => [p[0], p[1], riv.width_m![i] / 2]), 24, false) : [];   // (a land with no river: everything is 'east', far from any bank)
  // (a creek is a long thin pool whose water moves: its outline is made from its middle line)
  const creek = scene.ground.map(g => g.stream && g.centreline ? smooth(g.centreline.map((p, i) => [p[0], p[1], g.width_m![i] / 2]), 10, false) : null), wetParts = scene.ground.filter((g, i) => (g.pool && g.outline) || creek[i]);
  const mids = wetParts.map(g => creek[scene.ground.indexOf(g)]), bankOf = (m: number[][]) => { const l: number[][] = [], r: number[][] = []; m.forEach((p, i) => { const a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; l.push([p[0] + nx * p[2], p[1] + ny * p[2]]); r.push([p[0] - nx * p[2], p[1] - ny * p[2]]); }); return [...l, ...r.reverse()]; };
  const runs = (x: number, y: number): [number, number] => { let bd = 1e9, f: [number, number] = [0, 0]; for (let q = 0; q < mids.length; q++) { const m = mids[q]; if (!m || !inside(pools[q], x, y)) continue; for (let i = 1; i < m.length; i++) { const d = Math.hypot(m[i][0] - x, m[i][1] - y); if (d < bd) { bd = d; const vx = m[i][0] - m[i - 1][0], vy = m[i][1] - m[i - 1][1], l = Math.hypot(vx, vy) || 1; f = [vx / l, vy / l]; } } } return f; };
  const swales = scene.ground.filter(g => g.swale && g.centreline).map(g => smooth(g.centreline!.map((p, i) => [p[0], p[1], g.width_m![i] / 2]), 10, false));
  const swaleS = swales.flatMap(m => m.slice(1).map((b, i) => { const a = m[i], vx = b[0] - a[0], vy = b[1] - a[1]; return { a, b, vx, vy, l: Math.hypot(vx, vy) || 1 }; })), swaleC = cells(swaleS.length, (i, x, y) => { const { a, b, vx, vy, l } = swaleS[i], k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (l * l))); return Math.max(0, Math.hypot(a[0] + vx * k - x, a[1] + vy * k - y) - Math.max(a[2], b[2])); }, -scene.world_m.w / 2 - 60, -scene.world_m.h / 2 - 60, scene.world_m.w / 2 + 60, scene.world_m.h / 2 + 60, 0);
  const swale = (x: number, y: number) => { if (!swaleS.length) return null; let best = 1, fx = 0, fy = 0; const few = swaleC.few(swaleC.id(x, y)); for (let q = 0; q < few.length; q++) { const { a, b, vx, vy, l } = swaleS[few[q]], k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (l * l))), u = Math.hypot(a[0] + vx * k - x, a[1] + vy * k - y) / (a[2] + (b[2] - a[2]) * k); if (u < best) { best = u; fx = vx / l; fy = vy / l; } } return best < 1 ? { u: best, fx, fy } : null; };
  const patches = scene.ground.filter(g => g.surface && g.outline).map(g => ({ k: g.surface!, p: smooth(g.outline!, 10, true) })), hills = scene.ground.flatMap(g => g.hills || []), boulders = scene.ground.flatMap(g => g.boulders || []);
  const vn = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };   // (a smooth wobble: one that jumped every metre gave each patch a square, toothed rim)
  const surface = (x: number, y: number) => { const wob = 2.2 * (vn(x * 0.9, y * 0.9, 77) - 0.5); for (const q of patches) if (inside(q.p, x + wob, y - wob)) return q.k; return null; };
  const rise = (x: number, y: number): [number, number, number] => { let z = 0, gx = 0, gy = 0; for (const [hx, hy, r, h] of hills) { const dx = x - hx, dy = y - hy, u = Math.hypot(dx, dy) / r; if (u >= 1) continue; const k = 1 - u * u, s = -4 * h * k / (r * r); z += h * k * k; gx += s * dx; gy += s * dy; } return [z, gx, gy]; };
  const pools = wetParts.map((g, i) => mids[i] ? bankOf(mids[i]!) : smooth(g.outline!, 10, true)), boxes = pools.map(p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]);
  const dp = scene.ground.find(g => g.dunes)?.dunes, da = dp ? dp.to_deg * TAU / 360 : 0, dune = dp ? { ux: Math.sin(da), uy: Math.cos(da), gap: dp.spacing_m, tall: dp.tall_m, steep: dp.steep_deg ? 1 - dp.tall_m / Math.tan(dp.steep_deg * TAU / 360) / dp.spacing_m : 0.76, flat: (dp.flat_m || 0) / dp.spacing_m, foot: dp.foot || null } : null;
  const biomes: Biome[] = scene.ground.filter(g => g.biome && g.outline).map(g => { const p = smooth(g.outline!, 6, true), e = g.biome!.edge_m ?? 4; return { id: g.id, b: g.biome!, p, box: [Math.min(...p.map(q => q[0])) - e, Math.max(...p.map(q => q[0])) + e, Math.min(...p.map(q => q[1])) - e, Math.max(...p.map(q => q[1])) + e] }; });
  const country = (x: number, y: number) => { const out: [Biome, number][] = []; for (const q of biomes) { const e = q.b.edge_m ?? 4, X = x + e * 1.1 * (soft(x / (e * 1.7) + 3, y / (e * 1.7) + 8) - 0.5) + e * 0.5 * (soft(x / (e * 0.5), y / (e * 0.5) + 5) - 0.5), Y = y + e * 1.1 * (soft(x / (e * 1.7) + 31, y / (e * 1.7) + 2) - 0.5); if (X < q.box[0] || X > q.box[1] || Y < q.box[2] || Y > q.box[3]) continue; const d = edgeD(q.p, X, Y) * (inside(q.p, X, Y) ? 1 : -1), u = Math.max(0, Math.min(1, 0.5 + d / e)); if (u > 0) out.push([q, u * u * (3 - 2 * u)]); } return out; };
  const dir = (i: number) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const west: number[][] = [], east: number[][] = [];
  for (let i = 0; i < mid.length; i++) { const [fx, fy] = dir(i), p = mid[i]; west.push([p[0] - fy * p[2], p[1] + fx * p[2]]); east.push([p[0] + fy * p[2], p[1] - fx * p[2]]); }
  const bank = part('sandbank') ? smooth(part('sandbank')!.outline!, 10, true) : [], bar = part('pointbar') ? smooth(part('pointbar')!.outline!, 10, true) : [];
  const W2 = scene.world_m.w / 2 + 60, H2 = scene.world_m.h / 2 + 60, midC = cells(mid.length, (i, x, y) => Math.hypot(mid[i][0] - x, mid[i][1] - y), -W2, -H2, W2, H2);
  const near = (x: number, y: number) => { if (!mid.length) return { i: 0, d: 1e6, side: 1, half: 0, fx: dune ? -dune.uy : 1, fy: dune ? dune.ux : 0 }; let bi = 0, bd = Infinity; const few = midC.few(midC.id(x, y)); for (let k = 0; k < few.length; k++) { const i = few[k], p = mid[i], d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
    const [fx, fy] = dir(bi), p = mid[bi]; return { i: bi, d: Math.sqrt(bd), side: (x - p[0]) * fy - (y - p[1]) * fx, half: p[2], fx, fy }; };   // side > 0: east of the middle line
  const edgeD = (poly: number[][], x: number, y: number) => ring(poly).edge(x, y);
  // still water: how far inside a pool a point is (above 0), or how far from the nearest one (below 0)
  const poolR = pools.map(ring), pooled = (x: number, y: number) => { let m = -1e6; for (let i = 0; i < poolR.length; i++) { const b = boxes[i], out = Math.max(b[0] - x, x - b[1], b[2] - y, y - b[3]); if (out > 40) { m = Math.max(m, -out); continue; } const d = poolR[i].edge(x, y); m = Math.max(m, poolR[i].has(x, y) ? d : -d); } return m; };
  const reefs = scene.ground.filter(g => g.reef && g.outline).map(g => smooth(g.outline!, 10, true)), sea = reefs.length > 0 || scene.land === 'sea' || scene.land === 'platform' || scene.land === 'floor', reef = (x: number, y: number) => { let m = -1e6; for (const p of reefs) { const d = edgeD(p, x, y); m = Math.max(m, inside(p, x, y) ? d : -d); } return m; };
  const kind = (x: number, y: number): GroundKind => { if (sea) return 'water'; if (pools.length && pooled(x, y) > 0) return 'water'; if (bank.length && inside(bank, x, y)) return 'sandbank'; if (bar.length && inside(bar, x, y)) return 'bar'; const n = near(x, y); return n.d < n.half ? 'water' : n.side > 0 ? 'east' : 'west'; };
  const wet = (x: number, y: number) => { if (sea) return 99; const n = near(x, y), k = kind(x, y); if (k !== 'water') return -1; if (pools.length) { const q = pooled(x, y); if (q > 0) return q; } let d = n.half - n.d; if (bank.length) d = Math.min(d, edgeD(bank, x, y)); if (bar.length) d = Math.min(d, edgeD(bar, x, y)); return d; };
  // (the bar is joined to the east bank, so only the part of its outline that lies in the channel is a water's edge)
  const barWet: number[][][] = []; for (let i = 0, j = bar.length - 1; i < bar.length; j = i++) { const a = bar[j], b = bar[i], n = near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (n.d < n.half - 0.5) barWet.push([a, b]); }
  const barC = cells(barWet.length, (i, x, y) => { const [a, b] = barWet[i], vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(a[0] + vx * u - x, a[1] + vy * u - y); }, -W2, -H2, W2, H2);
  const barD = (x: number, y: number) => { let m = Infinity; const few = barC.few(barC.id(x, y)); for (let k = 0; k < few.length; k++) { const [a, b] = barWet[few[k]], vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))); m = Math.min(m, Math.hypot(a[0] + vx * u - x, a[1] + vy * u - y)); } return m; };
  const at = (x: number, y: number): Spot => { if (sea) return { k: 'water', shore: -99, fx: 0, fy: 0 }; const q = pools.length ? pooled(x, y) : -1e6; if (q > 0 && mid.length) { const s = dry(x, y); if (s.k === 'water') return s; }   // (where a creek meets the river it is the river)
    if (q > 0) { const [fx, fy] = runs(x, y); return { k: 'water', shore: -q, fx, fy }; }   // (still water has no current)
    const s = dry(x, y); if (s.k !== 'water' && -q < s.shore) s.shore = -q; return s; };
  const dry = (x: number, y: number): Spot => { const n = near(x, y), inBank = bank.length > 0 && inside(bank, x, y), inBar = !inBank && bar.length > 0 && inside(bar, x, y);
    if (inBank) return { k: 'sandbank', shore: edgeD(bank, x, y), fx: n.fx, fy: n.fy };
    if (inBar) return { k: 'bar', shore: barWet.length ? barD(x, y) : 99, fx: n.fx, fy: n.fy };
    if (n.d < n.half) { let d = n.half - n.d; if (bank.length) d = Math.min(d, edgeD(bank, x, y)); if (bar.length) d = Math.min(d, edgeD(bar, x, y)); return { k: 'water', shore: -d, fx: n.fx, fy: n.fy }; }
    if (!mid.length) return { k: 'east', shore: 1e6, fx: n.fx, fy: n.fy };
    const p = mid[n.i], s = n.side > 0 ? 1 : -1, ex = p[0] + s * n.fy * p[2], ey = p[1] - s * n.fx * p[2];   // the point of this bank's line nearest
    return { k: n.side > 0 ? 'east' : 'west', shore: bar.length && inside(bar, ex, ey) && barWet.length ? barD(x, y) : n.d - n.half, fx: n.fx, fy: n.fy }; };
  const from: Record<string, [number, number]> = { 'south-west': [0.7071, 0.7071], 'south-east': [-0.7071, 0.7071], west: [1, 0], south: [0, 1], east: [-1, 0], 'north-west': [0.7071, -0.7071], 'north-east': [-0.7071, -0.7071] };
  const s = from[scene.light.sun_from] || from['south-west'];
  // Trees: placed by hand (`at`), or by a rule (`scatter`): one to a square of `gap_m`, moved inside it by the fixed scramble, `keep` of
  // them kept, on dry land the given metres from water, and none in a clearing. The same scene always has the same wood.
  const trees: Tree[] = scene.ground.flatMap((g, gi) => { if (!g.tall_m) return []; const form = g.form || 'conifer', tall = g.tall_m, crown = g.crown_m || 10, made: Tree[] = (g.at || []).map(p => ({ x: p[0], y: p[1], form, tall, crown, part: g.id, tint: g.tint, heads: scene.t < 60 })), sc = g.scatter;
    if (sc) { const m = Math.ceil(scene.world_m.w / 2 / sc.gap_m), n = Math.ceil(scene.world_m.h / 2 / sc.gap_m), [lo, hi] = sc.shore_m || [2, 1e9];
      for (let j = -n; j <= n; j++) for (let i = -m; i <= m; i++) { if (hash(i, j, gi * 9 + 71) > sc.keep) continue; const x = (i + 0.8 * (hash(i, j, gi * 9 + 72) - 0.5)) * sc.gap_m, y = (j + 0.8 * (hash(i, j, gi * 9 + 73) - 0.5)) * sc.gap_m;
        if ((sc.clear || []).some(c => Math.hypot(c[0] - x, c[1] - y) < c[2])) continue; if (sc.within && !biomes.some(q => q.id === sc.within && inside(q.p, x, y))) continue; const s = at(x, y); if (s.k === 'water' || s.shore < lo || s.shore > hi) continue;
        const v = LOW.includes(form) ? Math.floor(8 * hash(i, j, gi * 9 + 74)) : undefined, z = v == null ? 0.78 + 0.4 * hash(i, j, gi * 9 + 74) : 0.7 + 0.075 * v; made.push({ v, x, y, form, tall: tall * z, crown: crown * z, part: g.id, tint: g.tint, heads: scene.t < 60 }); } }
    return made; });
  const L: Lay = { scene, mid, west, east, bank, bar, pools, dune, swales, swale, surface, rise, hills, boulders, nests: scene.ground.flatMap(g => g.nests || []), burrows: scene.ground.flatMap(g => g.burrows || []), domes: scene.ground.flatMap(g => g.domes || []), cones: scene.ground.flatMap(g => g.cones || []), prints: scene.ground.flatMap(g => g.prints || []), reefs, reef, biomes, country, trees, carcasses: scene.ground.flatMap(g => g.carcasses || []), logs: part('logs')?.at || [], sun: [s[0] * scene.light.shadow, s[1] * scene.light.shadow], near, kind, wet, at,
    poolAt: (x, y) => { const i = pools.findIndex(p => inside(p, x, y)); return i < 0 ? null : wetParts[i].id; },
    status: id => scene.decisions[part(id)?.from || id]?.status || 'imagined' };
  if (scene.solid && scene.solid_land) L.solid = solidGround(L);   // (land with thickness: solidland.ts)
  return L; }

// Where an animal is at a clock time. Each keeps to its own ground on a slow closed loop round its home: a walker on its bank, a
// swimmer in the channel, the hunter at the water's edge in the shallows, a flier in wide circles over anything. A walker walks half
// its round, stands a while and walks on (`rest`). Where on its round it is when the clock starts is the scene's to say (`start`, a
// share of the round), else a fixed scramble's. The loop is fitted
// once (`fit`): shrunk until every point of it lies on the right ground, so no clock time can put an animal where it could not be.
export interface Pose { z?: number; x: number; y: number; h: number; phase: number; alt: number; still: boolean; rest: boolean; gait?: number; doing?: Doing; whom?: string | null; act?: DoAct | null; feed?: number; alert?: number; flick?: number; want?: '' | 'water' | 'food' | 'young' | 'meat' | 'dive' | 'under' | 'float' | 'sinking' | 'mud' | 'start' | 'fish' | 'grip' | 'buck'; dead?: { k: number; fall: number; old: number }; meal?: string; busy?: number; what?: string; holds?: boolean; lie?: number; brace?: number; run?: number; gape?: number; hurt?: number; hit?: number; jolt?: number; nose?: number; call?: number; shake?: number; turned?: number; body?: number[][]; deep?: number; stir?: number }   // (body: where each part of a snake lies, its head first; deep: how far under the water it has gone, 0 to 1; hurt: how badly it limps; hit: the moment of a blow; jolt: a start of fright; nose: reaching to sniff another; gait: how briskly it walks, 0 to 1; doing and whom: behave.ts)
export interface Walk { c: Cast; k: number; i: number; cx: number; cy: number; a: number; b: number; tilt: number; period: number; round: number; t0: number; alt: number; still: boolean; lie?: number; land?: SolidGround; ok(x: number, y: number): boolean; minds?: Minds; at?: number; sea?: { ready?(ms: number): boolean; side?: import('./side').SideOf; pose(t: number): Pose; mouth(t: number): [number, number] }; day?: (t: number) => Pose }

const SPEED: Record<Zone, number> = { bank: 1.0, edge: 0.9, water: 0.5, sand: 0, air: 9 };   // metres a second: a slow walk; a drifting fish; a glide
const WALK = 0.66;   // a walker walks half its round, stands a while, and walks on: the share of each half it spends walking
const walks = (z: Zone) => z === 'bank' || z === 'edge';
// The stage: the ground a phone sees at the first view, less its edges and the strips under the words. An animal whose place is on it stays on it, so
// the picture a reader opened never empties.
const stage = (s: Scene) => { const o = s.open; if (!o) return null; const r = (s.turn_deg || 0) * TAU / 360, c = Math.cos(r), n = Math.sin(r), wide = Math.min(o.wide_m || o.across_m, o.across_m);
  return (x: number, y: number, len: number) => { const dx = x - o.x, dy = y - o.y, X = dx * c + dy * n, Y = dx * n - dy * c; return Math.abs(X) < Math.max(wide * 0.16, wide * 0.5 - len * 0.42) && Y > -wide * 0.55 && Y < wide * 0.62; }; };
export function fit(L: Lay): Walk[] {
  const out: Walk[] = [], nests = [...L.nests, ...L.burrows.map(q => [q[0], q[1], q[2] * 2])];   // (nobody treads on a nest, or walks into a burrow)
  L.scene.cast.flatMap((c, i, all) => [[c, i] as const, ...(c.groups || []).map((g, j) => [{ ...c, home: g.at, n: g.n, young: g.young || 0, pockets: undefined, start: undefined }, i + all.length * (j + 1)] as const)]).forEach(([c0, i]) => { let first: Walk | null = null; for (let k = 0; k < (c0.n || 1); k++) {
    // (the last `young` of a herd are smaller: half to three quarters grown)
    const c = k >= (c0.n || 1) - (c0.young || 0) ? { ...c0, len_m: c0.len_m * (0.45 + 0.25 * hash(i, k, 12)) } : c0;
    if (c0.at) { c0.at.forEach(([x, y, q, d], j) => out.push({ c: { ...c0, len_m: c0.len_m * (q || 1) }, k: j, i, cx: x, cy: y, a: 0, b: 0, tilt: 0, period: 1, round: 1, t0: hash(i, j, 8), alt: 0, still: true, lie: d == null ? undefined : d * Math.PI / 180, ok: () => true })); break; }
    const len = c.len_m, z = c.zone, wader = z === 'edge' && !/^(snake|croc|turtle)$/.test(c.plan || ''), n = L.near(c.home[0], c.home[1]), along = Math.atan2(n.fy, n.fx);
    let cx = c.home[0], cy = c.home[1];
    const tar = L.scene.ground.some(g => g.surface === 'tar');   // (nobody steps in the asphalt: Rancho La Brea shows the patch, never a stuck animal)
    // (others keep well clear of where the great snake lies, and of the small one's path to the water; a turtle goes round a log, not over it)
    const lurk = L.scene.ambush && len >= 1 && z !== 'air' && !(c.name === L.scene.ambush.who || (c.name === L.scene.ambush.prey && !k && c0.home === L.scene.cast.find(q => q.name === c.name)?.home)) ? [...L.scene.ambush.way.slice(1, -2), ...L.scene.ambush.comes.flatMap(w => w.slice(1).map(q => [q[1], q[2]] as [number, number]))] : [], legs = L.scene.ambush && c.plan === 'turtle' && z === 'bank' ? L.logs : wader ? L.logs : [];
    const clear = (x: number, y: number) => { for (let i = 0; i < lurk.length; i++) { const [ax, ay] = lurk[i], [bx, by] = lurk[Math.min(lurk.length - 1, i + 1)], far = Math.hypot(bx - ax, by - ay) > 14, ux = far ? 0 : bx - ax, uy = far ? 0 : by - ay, m = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))); if (Math.hypot(ax + ux * m - x, ay + uy * m - y) < len / 2 + 1.5) return false; } return !legs.some(g => { const cx = Math.cos(g[3]), cy = Math.sin(g[3]), m = Math.max(-g[2] / 2, Math.min(g[2] / 2, (x - g[0]) * cx + (y - g[1]) * cy)); return Math.hypot(g[0] + cx * m - x, g[1] + cy * m - y) < (wader ? 2.4 : len * 0.5) + (g[4] || 0.9) * 0.5; }); };
    const G = z === 'bank' ? L.solid : undefined;
    const ok0a = z === 'air' ? () => true : z === 'water' ? (x: number, y: number) => L.wet(x, y) > Math.min(6, len * 0.7)
      : z === 'edge' ? (x: number, y: number) => { const w = L.wet(x, y); return w > 0.5 && w < 14 && L.near(x, y).side > 0 && (!wader || depth(L, x, y) < HIPS * len); }   // (it walks on the bed: no deeper than its hips)
      : z === 'sand' ? (x: number, y: number) => (L.kind(x, y) === 'sandbank' || L.kind(x, y) === 'bar') : (x: number, y: number) => { const S = L.at(x, y), g = S.k; if (g !== 'east' && g !== 'west' && g !== 'bar') return false; let off = S.shore; if (!L.pools.length) { const n = L.near(x, y); off = n.d - n.half; } return (G || off > len * 0.6) && !nests.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] * 0.6 + len * 0.45) && !L.carcasses.some(q => Math.hypot(q.at[0] - x, q.at[1] - y) < q.len_m * 0.2 + len * 0.1) && !(L.dune && duneAt(L, x, y).f > L.dune.steep - 0.02) && !(tar && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => L.surface(x + a * (0.8 + len * 0.45), y + b * (0.8 + len * 0.45)) === 'tar')); };   // (nobody walks the steep side of a dune)
    const ok0b = G ? (x: number, y: number) => ok0a(x, y) ? !G.blocked(x, y, len) : G.wade(x, y, len) : ok0a;   // (on solid land: round its walls, logs and trunks, and into the water where the bank is a slope)
    const ok0 = lurk.length || legs.length ? (x: number, y: number) => ok0b(x, y) && clear(x, y) : ok0b;
    // (a walker that decides for itself asks this thousands of times a minute, and the river's bank is slow to measure: the answer is kept for each quarter of a metre)
    const kept = new Map<number, boolean>(), ok = !(L.scene.grid && z === 'bank') ? ok0 : (x: number, y: number) => { const a = Math.round(x * 4), b = Math.round(y * 4), k = (a + 4096) * 8192 + b + 4096; let v = kept.get(k); if (v === undefined) kept.set(k, v = ok0(a / 4, b / 4)); return v; };
    // (the second and later ones of a kind live round the first, each on the first piece of its own ground the fixed scramble comes to)
    if (k && c0.pockets?.[k - 1]) { [cx, cy] = c0.pockets[k - 1]; } else if (k) { const R = z === 'air' ? (len < 0.5 ? 9 : 60) : z === 'water' && L.reefs.length ? 1.9 : c.lives === 'herd' ? Math.max(4, len * 3.6) : Math.max(5, Math.min(46, len * (z === 'sand' ? 14 : 9)));   // (a herd starts together)
      for (let q = 0; q < 40; q++) { const u = hash(i * 17 + k, q, 1) * TAU, d = R * (0.35 + 0.65 * hash(i * 17 + k, q, 2)), x = c.home[0] + Math.cos(u) * d, y = c.home[1] + Math.sin(u) * d; if (ok(x, y) && !(z === 'water' && len >= 1 && L.scene.cast.some(e => e.zone === 'edge' && Math.hypot(e.home[0] - x, e.home[1] - y) < 0.55 * (e.len_m + len) + Math.max(8, len * 3)))) { cx = x; cy = y; break; } } }   // (nor where a wader has its beat)
    const good = (x: number, y: number) => ok(x, y) && (!G || roomy(ok, x, y));
    if (L.scene.grid && z === 'bank' && !good(cx, cy)) find: for (let r = 1; r < 24; r++) for (let q = 0; q < 16; q++) { const x = cx + Math.cos(q / 16 * TAU) * r, y = cy + Math.sin(q / 16 * TAU) * r; if (good(x, y)) { cx = x; cy = y; break find; } }   // (a home a little off its ground moves to the nearest good place)
    // the loop: an ellipse, long along the river for swimmers and the hunter at the edge, rounder for walkers, wide circles for fliers
    const mite = z === 'air' && len < 0.5, over = reachOf(L.scene);   // (its rounds keep it over the ground a reader can see, most of the time)
      // (an insect flies small rounds, low and slowly; a pterosaur wide ones)
    let a = mite ? 3 + 2 * hash(i, k, 3) : z === 'air' ? Math.min(62 + 20 * hash(i, 3), (0.72 + 0.2 * hash(i, 3)) * Math.min(over.hw, over.hh)) : z === 'edge' ? len * 0.8 : z === 'water' ? (L.reefs.length ? Math.max(0.9, len * 1.3) : Math.max(8, len * 3)) : z === 'sand' ? 0 : len * (0.8 + 0.3 * hash(i, 4));
    let b = z === 'air' ? a * 0.8 : z === 'edge' ? 2.4 : z === 'water' ? (L.reefs.length ? Math.max(0.5, len * 0.7) : Math.max(3, len * 0.9)) : z === 'sand' ? 0 : len * (0.5 + 0.25 * hash(i, 5));
    if (c.roam) { const m = k ? 0.7 + 0.5 * hash(i, k, 15) : 1; a = c.roam[0] * m; b = c.roam[1] * m; }
    const tilt = c.roam ? c.roam[2] * Math.PI / 180 : z === 'air' ? hash(i, 6) * TAU : z === 'bank' ? along + (hash(i, 7) - 0.5) * 1.2 : along;
    let px = cx, py = cy;
    if (z === 'edge') { // the middle of its beat is the nearest point of the east shallows, about 6 m into the water
      const m = L.mid[n.i]; px = m[0] + n.fy * (m[2] - 6); py = m[1] - n.fx * (m[2] - 6); }
    const on = (aa: number, bb: number) => { for (let s = 0; s < 48; s++) { const u = s / 48 * TAU, ex = aa * Math.cos(u), ey = bb * Math.sin(u); if (!ok(px + ex * Math.cos(tilt) - ey * Math.sin(tilt), py + ex * Math.sin(tilt) + ey * Math.cos(tilt))) return false; } return true; };
    let tries = 0; while (z !== 'air' && z !== 'sand' && !on(a, b) && tries++ < 40) { a *= 0.88; b *= 0.88; }
    const still = z === 'sand' || (z !== 'air' && !on(a, b) && !(L.scene.grid && z === 'bank' && ok(px, py))), round = TAU * Math.sqrt((a * a + b * b) / 2) || 1;
    // a shoal or a flock goes round together: the same round as its first, a little behind it and to one side
    if (k && first && (c.lives === 'shoal' || c.lives === 'flock')) { const f: Walk = first, side = (k % 2 ? 1 : -1) * Math.ceil(k / 2), gap = len * (c.lives === 'flock' ? 2.2 : 1.5), s = 1 + side * gap * 0.55 / Math.max(f.a, 1);
      out.push({ ...f, c, k, a: f.a * Math.min(s, c.lives === 'shoal' ? 1 : s), b: f.b * Math.min(s, c.lives === 'shoal' ? 1 : s), t0: f.t0 - (Math.ceil(k / 2) * gap + 0.4 * gap * hash(i, k, 13)) / f.round, alt: f.alt + (c.lives === 'flock' ? 1.5 * hash(i, k, 14) : 0) }); continue; }
    out.push({ c, k, i, cx: px, cy: py, a, b, tilt, period: still ? 1 : round / (mite ? 1.4 : z === 'water' && L.reefs.length ? 0.16 + 0.1 * len : SPEED[z]) / (walks(z) ? WALK : 1), round, t0: k === 0 && c.start != null ? c.start : hash(i, k, 8), alt: mite ? 1.2 + hash(i, k, 9) : z === 'air' ? 10 + 8 * hash(i, 9) : 0, still, ok }); if (!k) first = out[out.length - 1];
  } });
  // (the two whose day is written out: ambush.ts)
  if (L.scene.ambush) { const A = L.scene.ambush, a = out.find(w => w.c.name === A.who && !w.k), b = out.find(w => w.c.name === A.prey && !w.k); if (a && b) { const D = ambush(L.scene, a.c.len_m, b.c.len_m, strideM(b.c), (x, y) => L.wet(x, y)); a.day = D.snake; b.day = D.small; } }
  // (the trees, by where they stand: how much of an animal a crown would hide, and how far the nearest crown is, are asked of every place it thinks of going to)
  const T = L.trees, tr = (L.scene.turn_deg || 0) * Math.PI / 180, tc = Math.cos(tr), ts = Math.sin(tr), U = T.map(q => q.x * tc + q.y * ts), V = T.map(q => q.x * ts - q.y * tc), CELL = 8, plots = new Map<number, number[]>(), plot = (u: number, v: number) => (Math.floor(u / CELL) + 2048) * 4096 + Math.floor(v / CELL) + 2048, wideC = Math.max(0, ...T.map(q => q.crown)), tallT = Math.max(0, ...T.map(q => q.tall)); T.forEach((_, i) => { const k = plot(U[i], V[i]), g = plots.get(k); if (g) g.push(i); else plots.set(k, [i]); });
  const hid = (x: number, y: number, len: number) => { const X = x * tc + y * ts, Y = x * ts - y * tc, r = wideC / 2 + len * 0.45 + 1e-6; let most = 0; for (let a = Math.floor((X - r) / CELL); a <= Math.floor((X + r) / CELL); a++) for (let b = Math.floor((Y - 1e-6) / CELL); b <= Math.floor((Y + tallT * 0.8 + 1e-6) / CELL); b++) { const g = plots.get((a + 2048) * 4096 + b + 2048); if (g) for (const i of g) { const q = T[i], u = U[i] - X, v = V[i] - Y; if (v <= 0 || v > q.tall * 0.8) continue; most = Math.max(most, Math.min(1, Math.max(0, (q.crown / 2 + len * 0.45 - Math.abs(u)) / Math.min(q.crown, len)))); } } return most; };
  const treeC = cells(T.length, (i, x, y) => Math.max(0, Math.hypot(T[i].x - x, T[i].y - y) - T[i].crown / 2 + 200), -L.scene.world_m.w / 2 - 20, -L.scene.world_m.h / 2 - 20, L.scene.world_m.w / 2 + 20, L.scene.world_m.h / 2 + 20, 299), tree = (x: number, y: number) => { let m = 99; const few = treeC.few(treeC.id(x, y)); for (let k = 0; k < few.length; k++) { const q = T[few[k]], d = Math.hypot(q.x - x, q.y - y) - q.crown / 2; if (d < m) m = d; } return m; };
  const minds = new Minds(out, L.scene.ties || [], stage(L.scene), L.scene.grid, {
    // water within reach of its nose, to the left (-1) or the right (1) of the page; plants to crop: open ground, richer by the water and on the marsh; a tree near enough to pick at
    shore: (x, y) => L.at(x, y).shore,
    // shallow enough for the reader's animal to wade (you.ts): the water's edge, or a small stream from side to side; never the tar, nor off the plan
    ford: (x, y, len) => { const s = L.at(x, y).shore; return !L.solid?.blocked(x, y, len) && s <= len * 0.62 && s > -1.2 - 0.35 * len && Math.abs(x) < L.scene.world_m.w / 2 - len && Math.abs(y) < L.scene.world_m.h / 2 - len && ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => L.surface(x + a * (0.8 + len * 0.45), y + b * (0.8 + len * 0.45)) === 'tar') && !L.trees.some(q => Math.hypot(q.x - x, q.y - y) < 0.8 + len * 0.1); },
    drink: (x, y, len) => { const c = Math.cos((L.scene.turn_deg || 0) * Math.PI / 180), s = Math.sin((L.scene.turn_deg || 0) * Math.PI / 180); if (L.solid && L.solid.z(x, y) > 0.07 * len + 0.15) return 0; for (const d of [1, -1]) if ([0, 0.11, -0.11].every(o => L.kind(x + d * (c - o * s) * len * 0.72, y + d * (s + o * c) * len * 0.72) === 'water')) return d; return 0; },
    deep: (x, y) => depth(L, x, y),
    green: (x, y) => { const k = L.surface(x, y), d = L.at(x, y).shore; return k === 'marsh' ? 1 : k ? 0 : d < 9 ? 0.8 : 0.4; }, dry: (x, y) => { const k = L.surface(x, y); return (!k || k === 'sandy') && L.at(x, y).shore > 3; }, // how much of an animal standing there a nearer tree's crown would hide from the reader (0: none, 1: all): a crown stands up the page from its foot
    hid, tree, turn: (L.scene.turn_deg || 0) * Math.PI / 180, bodies: L.carcasses, mid: L.scene.open ? [L.scene.open.x, L.scene.open.y, Math.min(L.scene.open.wide_m || 99, L.scene.open.across_m)] : undefined }); for (const i of minds.walkers) { out[i].minds = minds; out[i].at = i; }
  if (L.solid) for (const w of out) w.land = L.solid;
  return out;
}

// Where an animal is at a clock time: one that walks has decided for itself (behave.ts); a swimmer or a flier keeps its round.
export const pose = (w: Walk, t: number): Pose => w.sea ? w.sea.pose(t) : w.day ? w.day(t) : w.minds ? w.minds.pose(w.at!, t) : pose0(w, t);
export function pose0(w: Walk, t: number): Pose {
  if (w.still) return { x: w.cx, y: w.cy, h: w.lie ?? hash(w.i, w.k, 10) * TAU, phase: 0, alt: 0, still: true, rest: true };
  const z = w.c.zone, stride = strideM(w.c); let turns = w.t0 + t / w.period, rest = false;
  if (walks(z)) { const n = Math.floor(turns * 2), f = turns * 2 - n, g = Math.min(1, f / WALK); rest = f >= WALK; turns = (n + g * g * (3 - 2 * g)) / 2; }   // (it sets off and stops gently)
  const dirn = hash(w.i, w.c.lives === 'shoal' || w.c.lives === 'flock' ? 0 : w.k, 11) < 0.5 ? 1 : -1, u = turns * TAU * dirn, ex = w.a * Math.cos(u), ey = w.b * Math.sin(u), ct = Math.cos(w.tilt), st = Math.sin(w.tilt);
  const vx = -w.a * Math.sin(u) * dirn, vy = w.b * Math.cos(u) * dirn;
  return { x: w.cx + ex * ct - ey * st, y: w.cy + ex * st + ey * ct, h: Math.atan2(vx * st + vy * ct, vx * ct - vy * st), phase: walks(z) ? turns * w.round / stride : t * SPEED[z] / stride + w.t0, alt: w.alt, still: false, rest };
}
