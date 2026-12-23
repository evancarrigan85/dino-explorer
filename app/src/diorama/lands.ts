// The kinds of land a diorama can be drawn with (Evan, 21 Dec 2026: “More land variation and build out scenes like this for other sites
// through the time periods and locations”). The first scene, the Kem Kem, is `sand` and is drawn in draw.ts; the others are here. One hand
// for all of them: short strokes of one size on the screen, each taking its colour and direction from what the scene says lies under it.
//   forest  a wet lowland floor: leaf litter, low leafy plants in patches, bare mud by the water
//   dunes   sand in long ridges: a gentle side combed with ripples, a crest, a steep side in shade
//   swamp   dark mud and litter between pools, ferny plants, moss-green shallows
// No land here has grass unless its scene's brief says grass had come: nothing in this file draws blades in a row.
// The colours are chosen for the picture, near what each brief says of the rock and soil; the page says no colour here is known.
import { hash, type Lay, type Spot, type Tree } from './scene';

const TAU = Math.PI * 2;
const mixHex = (a: string, b: string, u: number) => { if (a[0] !== '#' || b[0] !== '#') return a; const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = (s: number) => Math.round((p >> s & 255) * (1 - u) + (q >> s & 255) * u); return '#' + (m(16) << 16 | m(8) << 8 | m(0)).toString(16).padStart(6, '0'); };
export const SAND = { sand: '#dcc793', sand1: '#d6bf88', sand2: '#eadaae', sand3: '#c6aa74', wet: '#b3976a', rust: '#b9785c', rust2: '#96573f', rust3: '#d3a07c', pebble: '#857660', tan: '#cbb384', tan2: '#dbc79c', tan3: '#b09566',
  deep: '#15314b', water2: '#1e4668', shallow: '#2b6079', shoal: '#5b8f90', fleck: '#dfe9e8', green: '#4a7040', green2: '#7c9c52', pine: '#2c4f36', pine2: '#3f6e42', pine3: '#6d9550', trunk: '#6b5a48', log: '#a98b65', log2: '#7c6348',
  shadow: 'rgba(20,24,46,.2)' };
export type Pal = typeof SAND;
const PALS: Record<string, Pal> = { sand: SAND,
  forest: { ...SAND, sand: '#6f7446', sand1: '#667044', sand2: '#87854f', sand3: '#565f3a', wet: '#7d6646', rust: '#8d7148', pebble: '#4b4a33', deep: '#28463f', water2: '#34584c', shallow: '#4f7059', fleck: '#d5dfc6', green: '#3f6a35', green2: '#8aa650', pine: '#264a2c', pine2: '#3f7238', pine3: '#8fae4e', trunk: '#5f4d3b', log: '#8f7452', log2: '#5b4833', shadow: 'rgba(16,26,24,.3)' },
  reef: { ...SAND, sand: '#8fc4b4', sand1: '#a3cdb6', sand2: '#cfe0c0', sand3: '#76b0a8', wet: '#4f938f', rust: '#8f7f62', rust2: '#5f6250', rust3: '#c2a877', pebble: '#dcd3ac', deep: '#0d3556', water2: '#14456a', shallow: '#2a7288', shoal: '#4e9da0', fleck: '#effaf2', green: '#7d8a5a', green2: '#c9b586', tan: '#b98a72', tan2: '#d7b292', tan3: '#7d5e58', shadow: 'rgba(6,30,48,.3)' },
  sea: { ...SAND, sand: '#123c58', sand1: '#17486a', sand2: '#2a7288', sand3: '#0f3350', wet: '#123c58', rust: '#17486a', pebble: '#8fc4b4', deep: '#0f3f63', water2: '#17486a', shallow: '#2a7288', shoal: '#57b0a8', fleck: '#effaf2', shadow: 'rgba(4,20,40,.3)' },
  floor: { ...SAND, sand: '#5f6a6c', sand1: '#58646a', sand2: '#7d8580', sand3: '#465258', wet: '#33424c', rust: '#5b5a58', rust2: '#3c4448', rust3: '#8a867a', pebble: '#99a09a', tan: '#8f8d82', tan2: '#b0ab9c', tan3: '#6d7070', deep: '#0b2233', water2: '#10303f', shallow: '#1b4450', shoal: '#2f6670', fleck: '#cfe2e0', green: '#2b3a38', green2: '#4a5a4e', shadow: 'rgba(3,10,20,.42)' },
  shoals: { ...SAND, sand: '#b7c4a0', sand1: '#aebd9c', sand2: '#d9dcb8', sand3: '#8fa98f', wet: '#7a9a88', deep: '#0f4462', water2: '#175a74', shallow: '#2f8290', shoal: '#62b3ac', fleck: '#f2fbf2', green: '#38614a', green2: '#6f9358', shadow: 'rgba(6,34,50,.3)' },
  platform: { ...SAND, sand: '#c9bfa4', sand1: '#bfb394', sand2: '#ded4b8', sand3: '#a5987c', wet: '#8c8468', rust: '#6b5a4c', rust2: '#4b4340', rust3: '#8f7462', pebble: '#5b5550', deep: '#1c4f52', water2: '#2a6a66', shallow: '#4b8d80', shoal: '#8fc0a4', green: '#5b5b3a', green2: '#857d4c', shadow: 'rgba(30,26,40,.3)' },
  plain: { ...SAND, sand: '#a98a5e', sand1: '#a28459', sand2: '#c0a375', sand3: '#8d6f4a', wet: '#75583c', rust: '#96603f', rust2: '#7d4c34', rust3: '#b07a54', pebble: '#e2d5b4', deep: '#59604f', water2: '#6d735e', shallow: '#8c8566', fleck: '#e6e4d2', green: '#7f7f4a', green2: '#c3b26a', pine: '#535a35', pine2: '#727843', pine3: '#a3a05c', trunk: '#64503a', log: '#9a7f5a', log2: '#5f4c38', shadow: 'rgba(40,24,30,.26)' },
  dunes: { ...SAND, sand: '#d99a68', sand1: '#d59361', sand2: '#eab482', sand3: '#c27c50', wet: '#a8623f', rust: '#9a5138', pebble: '#7e4a35', deep: '#4d6a6c', water2: '#5d7c7a', shallow: '#7f9484', fleck: '#f0e4cf', green: '#6c7440', green2: '#97965a', log: '#b08c66', log2: '#80593f', shadow: 'rgba(58,20,34,.24)', pine: '#5c5a35', pine2: '#7a7643', pine3: '#a89d60' },
  swamp: { ...SAND, sand: '#5a5139', sand1: '#524a34', sand2: '#726746', sand3: '#443e2d', wet: '#3b3526', rust: '#6e5232', pebble: '#36382a', deep: '#161f22', water2: '#223032', shallow: '#33453a', fleck: '#aebfae', green: '#456b38', green2: '#83a04c', pine: '#29482c', pine2: '#457339', pine3: '#93b055', trunk: '#6d6150', log: '#85714f', log2: '#4c402e', shadow: 'rgba(8,14,18,.34)' } };
const OWN = new WeakMap<object, Pal>();
export const palOf = (L: Lay): Pal => { const base = PALS[L.scene.land || 'sand']; if (!L.scene.pal) return base; let p = OWN.get(L.scene); if (!p) OWN.set(L.scene, p = { ...base, ...L.scene.pal } as Pal); return p; };

// smooth noise from the fixed scramble: the same place gives the same value
export const vn = (x: number, y: number, s: number) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(xi, yi, s) * (1 - a) + hash(xi + 1, yi, s) * a) * (1 - b) + (hash(xi, yi + 1, s) * (1 - a) + hash(xi + 1, yi + 1, s) * a) * b; };

// Where on its dune a point lies: 0 to `dune.flat` the level ground between dunes, on to `dune.steep` up the gentle side, then down the steep one to 1. The crests bend and break as real ones do.
const wave = (d: NonNullable<Lay['dune']>, x: number, y: number) => {
  const along = x * d.ux + y * d.uy, across = x * -d.uy + y * d.ux, g = d.gap;
  return along / g + (d.flat ? 0.4 : 0.75) * (vn(across / (g * 1.5) + 3, along / (g * 5) + 7, 91) - 0.5) + (d.flat ? 0.07 : 0.22) * (vn(across / (g * 0.45) + 9, along / (g * 2) + 1, 93) - 0.5); };
export function duneAt(L: Lay, x: number, y: number): { f: number; n: number } { const d = L.dune!, v = wave(d, x, y) - (d.foot ? wave(d, d.foot[0], d.foot[1]) : 0), n = Math.floor(v); return { f: v - n, n }; }

// How high the ground stands at a point, in metres: its hills and its dunes. And how it takes the light there: 1 as level ground does, below 1 where
// it turns from the sun or lies in the shadow of higher ground, above 1 where it faces it.
export const uneven = (L: Lay) => L.hills.length > 0 || !!(L.dune && L.dune.flat);
const ease = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** the bed of a river or a pool: how deep the water stands over it, in metres, and how far a bar rises there. The ground is painted by it and the animals wade by it */
export function bed(L: Lay, s: Spot, x: number, y: number): { deep: number; bar: number } { const d = -s.shore, still = !s.fx && !s.fy, land = L.biomes.length, small = vn(x / 7 + 2, y / 7 + 8, 403) - 0.5, shelf = still ? 1.6 : 2 + 9 * vn(x / 24 + 3, y / 24 + 8, 121), al = x * s.fx + y * s.fy, ac = x * s.fy - y * s.fx, bar = still ? 0 : ease(0.55, 0.8, vn(al / 34 + 60, ac / 8 + 60, 123));
  const deep = still ? Math.min(1.5, d * 0.34) : (land ? Math.min(0.75, d * 0.6) : Math.min(0.3, d * 0.16)) + 2.7 * ease(shelf * 0.5, shelf + 6, d); return { bar, deep: Math.max(0.02, deep * (1 - (land ? 0.5 : 0.86) * bar)) + 0.1 * (small + 0.5) * Math.min(1, d) }; }
/** the deepest a walker goes in, as a part of its length: about up to its hips */
export const HIPS = 0.15;
/** how much of its pace an animal keeps in water this deep: all of it on dry ground, under half when it is in to the hips. (Water drags on a leg; how much is our estimate.) */
export const slowed = (deep: number, len: number) => 1 - 0.55 * ease(0, HIPS, deep / len);
/** how deep an animal standing here is in the water, in metres: 0 on dry ground */
export const depth = (L: Lay, x: number, y: number) => { const s = L.at(x, y); return s.k === 'water' && s.shore < 0 ? bed(L, s, x, y).deep : 0; };
export const height = (L: Lay, x: number, y: number) => { let z = L.hills.length ? L.rise(x, y)[0] : 0; const d = L.dune; if (d && d.flat) { const { f } = duneAt(L, x, y); if (f > d.steep) z += d.tall * (1 - f) / (1 - d.steep); else if (f > d.flat) { const u = (f - d.flat) / (d.steep - d.flat); z += d.tall * u * (0.55 + 0.45 * u); } } return z; };
export function lightAt(L: Lay, x: number, y: number, reach: number): number {
  const m = Math.hypot(L.sun[0], L.sun[1]) || 1, ux = L.sun[0] / m, uy = L.sun[1] / m, z = height(L, x, y), e = 0.6, zx = (height(L, x + e, y) - height(L, x - e, y)) / (2 * e), zy = (height(L, x, y + e) - height(L, x, y - e)) / (2 * e);
  let lit = (1 + m * (zx * ux + zy * uy)) / Math.hypot(zx, zy, 1); for (let k = 1; k <= 9; k++) { const s = reach * (k / 9) ** 1.5, up = height(L, x - ux * s, y - uy * s) - z - s / m; if (up > 0) { lit = Math.min(lit, Math.max(0.12, 0.6 - up)); if (lit < 0.2) break; } } return Math.max(0.1, lit); }

// One stroke cell of the ground: `put` lays a stroke of a palette colour at the cell. `flow` is the current's (or the wind's) direction on the
// screen, `turn` turns a direction on the plan into one on the screen.
export interface Cell { x: number; y: number; X: number; Y: number; s: Spot; r: number; q: number; k: number; gx: number; gy: number; sd: number; ppm: number; flow: number; turn(a: number): number; put(col: string, x: number, y: number, a: number, len: number): void }
const rosette = (P: Pal, e: Cell, big: number, dark = P.green, light = P.green2) => { const n = 5 + Math.floor(e.q * 3), a0 = e.q * TAU, l = big * (4.2 + 2.6 * e.r * 2);
  for (let j = 0; j < n; j++) { const a = a0 + j * TAU / n + (hash(e.gx + j, e.gy, e.sd + 8) - 0.5) * 0.5; e.put(j % 3 ? dark : light, e.X + Math.cos(a) * l * 0.55, e.Y + Math.sin(a) * l * 0.55, a, l); } };

export function ground(L: Lay, P: Pal, e: Cell) {
  const { x, y, s, r, q, k } = e, land = L.scene.land;
  const over = L.surface(x, y);
  if (over === 'floating' && s.k === 'water' && k === 0 && r < 0.42) { rosette(P, e, 0.62, P.pine3, P.green2); return; }   // floating plants, on the water
  // a reef seen through clear water: its flat top pale, its rim built up in lumps, then a steep side that goes from turquoise to the dark of the deep
  if (land === 'reef') { const d = L.reef(x, y) + 2.4 * (vn(x / 3.4, y / 3.4, 181) - 0.5) + 1.1 * (vn(x / 0.9, y / 0.9, 183) - 0.5), h = 0.4, gx = L.reef(x + h, y) - L.reef(x - h, y), gy = L.reef(x, y + h) - L.reef(x, y - h), out = e.turn(Math.atan2(-gy, -gx)), a = (vn(x / 5, y / 5, 185) - 0.5) * 1.6;
    if (d < -9) { if (r < 0.4) e.put(q < 0.8 ? P.water2 : P.shallow, e.X, e.Y, a + (q - 0.5) * 0.4, 9 + 10 * r); return; }
    if (d < 0) { const u = -d / 9, fan = vn(x / 1.7 + 9, y / 1.7 + 4, 187) - u * 0.4; if (k === 1) { if (u < 0.75 && fan > 0.42 && r < 0.3 * (1 - u)) e.put(q < 0.5 ? P.sand3 : P.pebble, e.X, e.Y, out, 1.4 + 2.6 * q); return; }   // rubble, thinning as it goes down
      const t = u + (r - 0.5) * 0.34; e.put(t < 0.16 ? P.sand3 : t < 0.36 ? P.shoal : t < 0.66 ? P.shallow : P.water2, e.X, e.Y, out + (q - 0.5) * 0.7, 8 + 6 * q); return; }
    const lump = vn(x / 0.8 + 5, y / 0.8 + 7, 189), rim = d < 2.6 + 1.8 * vn(x / 4, y / 4, 191);
    if (rim) { const g = vn(x / 0.42, y / 0.42, 193); e.put(lump > 0.63 ? (g > 0.5 ? P.tan2 : P.tan) : lump > 0.42 ? (g > 0.55 ? P.rust3 : P.green) : g > 0.6 ? P.rust : P.rust2, e.X, e.Y, lump * 9 + (q - 0.5) * 0.9, 4 + 4 * q); return; }   // the rim: crusts and knobs, dark in the gaps between
    const grove = vn(x / 3.1 + 40, y / 3.1 + 12, 195); if (grove > 0.62 && r < 2.6 * (grove - 0.56)) { if (k === 0) { const l = 3.6 + 3 * q; for (let j = 0; j < 4; j++) { const b = q * TAU + j * TAU / 4 + (hash(e.gx + j, e.gy, e.sd + 9) - 0.5) * 0.8; e.put(j % 2 ? P.green2 : P.rust3, e.X + Math.cos(b) * l * 0.5, e.Y + Math.sin(b) * l * 0.5, b, l); } } else e.put(P.rust2, e.X, e.Y, a, 3 + 2 * q); return; }   // a thicket of branching sponges
    if (k === 1 && r < 0.1) { e.put(q < 0.5 ? P.pebble : P.wet, e.X, e.Y, 0, 0.9 + 1.6 * q); return; }
    const rip = vn((x + 0.3 * y) / 0.34 + 1.4 * vn(x / 2, y / 2, 197), y / 2.6, 199) + (r - 0.5) * 0.4; e.put(rip < 0.36 ? P.sand3 : rip > 0.62 ? P.sand2 : P.sand1, e.X, e.Y, e.turn(1.3 + a * 0.5) + (q - 0.5) * 0.3, 6 + 5 * q); return; }
  if (s.k === 'water') { const still = !s.fx && !s.fy, rim = s.shore > (still ? -3 : -6), a = still ? (vn(x / 9, y / 9, 21) - 0.5) * 1.1 : e.flow;
    if (k === 0) { if (r < (rim ? 0.6 : 0.34)) e.put(rim && q < 0.62 ? P.shallow : P.water2, e.X, e.Y, a + (q - 0.5) * 0.5, 7 + 10 * r); }
    else if (r < (rim ? 0.09 : 0.03)) e.put(P.fleck, e.X, e.Y, a + (q - 0.5) * 0.7, 2.2 + 3 * q);
    return; }
  if (land === 'dunes' && over !== 'clay') { const { f } = duneAt(L, x, y), d = L.dune!, w = Math.atan2(d.ux * 0 + d.uy, d.ux), across = e.turn(w + Math.PI / 2), down = e.turn(w), flat = vn(x / 70 + 11, y / 70 + 5, 95);
    if (s.shore < 5 + 5 * vn(x / 8, y / 8, 13)) { e.put(r < 0.35 ? P.rust : P.wet, e.X, e.Y, (vn(x / 6, y / 6, 14) - 0.5) * 4, 5 + 4 * q); return; }   // drying mud round a pool
    if (k === 0 && r < 0.11 && !d.flat && f < 0.24 && flat > 0.45) { rosette(P, e, 0.72); return; }                                                       // a few low plants, in the hollows only
    const al = x * d.ux + y * d.uy, ac = x * -d.uy + y * d.ux;
    // an old slide: a fan of sand that slipped, its toe in lobes
    if (over === 'slide') { const u = vn(al / 5 + 0.5 * vn(ac / 4, al / 9, 61), ac / 3.4, 63); e.put(u > 0.68 ? P.sand1 : u < 0.36 ? P.rust : P.sand3, e.X, e.Y, down + (vn(x / 5, y / 5, 65) - 0.5) * 1.3, 6 + 5 * q); return; }
    // the steep side: tongues of sand that ran down it, in shade; its lip pale; and the last metres where the tongues spread out over the flat
    if (f > d.steep) { const u = (f - d.steep) / (1 - d.steep), tongue = vn(ac / 1.9 + 3, al / 16 + 5, 67) + 0.25 * (r - 0.5); if (u < 0.045) { e.put(P.fleck, e.X, e.Y, across, 8 + 5 * q); return; }
      e.put(u < 0.09 ? P.sand2 : tongue > 0.6 ? P.sand1 : tongue < 0.34 ? P.sand3 : r < 0.12 ? P.rust : P.sand3, e.X, e.Y, down + (vn(ac / 4, al / 7, 69) - 0.5) * 0.3, 8 + 6 * q); return; }
    // the flat between two dunes: firm, darker ground with a thin skin of blown sand, small stones, and low plants
    if (f < d.flat) { const u = f / d.flat, skin = vn(al / 9 + 21, ac / 4 + 8, 71) + 0.5 * Math.max(0, u - 0.6); if (k === 1) { if (r < 0.05) e.put(P.pebble, e.X, e.Y, 0, 0.6 + q); else if (r < 0.4) e.put(skin > 0.5 ? P.sand1 : P.sand3, e.X, e.Y, across + (q - 0.5) * 0.5, 5 + 4 * q); return; }
      if (r < 0.06 && flat > 0.3) { rosette(P, e, 0.62); return; } e.put(skin > 0.56 ? P.sand1 : r < 0.1 ? P.rust : skin > 0.4 && r > 0.5 ? P.sand1 : P.sand3, e.X, e.Y, across + (vn(x / 9, y / 9, 73) - 0.5) * 1.1, 6 + 5 * q); return; }
    // the gentle side, combed by the wind: ripples across it, paler as it climbs
    const u = (f - d.flat) / (d.steep - d.flat), rip = vn(al / 1.1 + 40 + 0.8 * vn(ac / 6, al / 10, 75), ac / 12 + 40, 29), v = 0.22 + 0.5 * u + 0.55 * (rip - 0.5) + (r - 0.5) * 0.3 + 0.24 * (vn(al / 30, ac / 22, 77) - 0.5);
    if (k === 1 && r < 0.03 && u < 0.15) { e.put(P.pebble, e.X, e.Y, 0, 0.6 + q); return; }
    e.put(v < 0.3 ? P.sand3 : v > 0.66 ? P.sand2 : P.sand1, e.X, e.Y, across + (vn(x / 14, y / 14, 27) - 0.5) * 0.6 + (q - 0.5) * 0.18, 8 + 5 * q); return; }
  // other ground laid over the land: marsh (wet mud with small still pools and leafy tufts), clay (smooth, pale, cracked where it has dried), gravel
  // sand laid by the river (a bar, a flood's fan): tan, rippled across the current; or a dry flood way, damp and dark
  const sw = L.swales.length ? L.swale(x, y) : null;
  if (s.k === 'bar' || s.k === 'sandbank' || over === 'sandy') { if (s.shore < 1.6) { e.put(P.wet, e.X, e.Y, e.flow + (q - 0.5) * 0.4, 6 + 4 * q); return; } const al = x * s.fx + y * s.fy, rip = vn(al / 1.7 + 40, (x * s.fy - y * s.fx) / 8 + 40, 29); e.put(k === 1 && r < 0.06 ? P.pebble : rip > 0.6 ? P.tan2 : rip < 0.34 ? P.tan3 : P.tan, e.X, e.Y, e.flow + Math.PI / 2 + (q - 0.5) * 0.35, 6 + 4 * q); return; }
  if (sw && r < 0.8) { e.put(sw.u > 0.82 ? P.sand3 : r < 0.3 ? P.wet : r < 0.5 ? P.rust : P.sand3, e.X, e.Y, e.turn(Math.atan2(sw.fy, sw.fx)) + (q - 0.5) * 0.7, 6 + 4 * q); return; }
  const [, zx, zy] = L.hills.length ? L.rise(x, y) : [0, 0, 0];
  if (over === 'marsh') { const p = vn(x / 3.4 + 51, y / 2.6 + 23, 81), t = vn(x / 2.1 + 9, y / 2.1 + 2, 83);
    if (p > 0.58) { if (r < 0.5) e.put(p < 0.63 ? P.shallow : P.water2, e.X, e.Y, e.turn(0) + (q - 0.5) * 0.4, 6 + 5 * q); else e.put(P.deep, e.X, e.Y, e.turn(0), 7); return; }
    if (k === 0 && t > 0.5 && r < 0.42) { rosette(P, e, 0.85, P.green, q < 0.5 ? P.green2 : P.pine2); return; }
    e.put(r < 0.55 ? P.wet : P.sand3, e.X, e.Y, e.turn(0) + (q - 0.5) * 0.9, 5 + 4 * q); return; }
  if (over === 'clay') { const cx = x / 2.3, cy = y / 2.3, i = Math.floor(cx), j = Math.floor(cy); let a = 9, b = 9; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const d = Math.hypot(i + m + hash(i + m, j + n, 85) - cx, j + n + hash(i + m, j + n, 87) - cy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    if (b - a < 0.09 && e.ppm > 2.4) { e.put(P.pebble, e.X, e.Y, (vn(cx, cy, 89) - 0.5) * 6, 3 + 2 * q); return; } e.put(r < 0.45 ? P.wet : r < 0.8 ? P.sand1 : P.sand2, e.X, e.Y, e.turn(0) + (vn(x / 8, y / 8, 88) - 0.5) * 1.2, 7 + 4 * q); return; }
  if (over === 'gravel') { if (r < 0.62) { e.put(q < 0.4 ? P.pebble : q < 0.75 ? P.sand2 : P.wet, e.X, e.Y, 0, 0.8 + 2 * q); return; } e.put(P.sand1, e.X, e.Y, e.flow + (q - 0.5), 5 + 3 * q); return; }
  // rising ground: its strokes run down the slope, pale on the side the light is on and dark on the other
  const slope = Math.hypot(zx, zy); if (slope > 0.05 && r < Math.min(0.8, 1.5 * slope + 0.1)) { const lit = (zx * L.sun[0] + zy * L.sun[1]) / (slope * (Math.hypot(L.sun[0], L.sun[1]) || 1));   // (the light comes the way the shadows go: ground that climbs away from it faces it)
    e.put(lit > 0.25 ? P.sand2 : lit < -0.25 ? P.wet : P.sand1, e.X, e.Y, e.turn(Math.atan2(-zy, -zx)) + (q - 0.5) * 0.5, 6 + 5 * q); return; }
  // a dry plain of wind-blown silt: the wind's grain in it, redder where an old soil shows, and thin tufts with bare earth between them
  if (land === 'plain') { if (s.shore < 1.2 + 3.2 * vn(x / 6, y / 6, 13)) { e.put(r < 0.5 ? P.wet : P.sand3, e.X, e.Y, (vn(x / 4, y / 4, 14) - 0.5) * 5, 5 + 4 * q); return; }
    const cover = 0.6 * vn(x / 17 + 3, y / 11 + 9, 161) + 0.4 * vn(x / 3.6, y / 3, 163), red = vn(x / 30 + 7, y / 22 + 2, 165), g = e.turn(0.35 * (vn(x / 40, y / 40, 167) - 0.5));
    if (k === 0 && cover > 0.42 && r < Math.min(0.4, 1.7 * (cover - 0.42) + 0.04)) { const n = 4 + Math.floor(q * 3), l = 4.5 + 3.5 * q; for (let j = 0; j < n; j++) { const a = -Math.PI / 2 + (j - (n - 1) / 2) * 0.34 + (hash(e.gx + j, e.gy, e.sd + 9) - 0.5) * 0.3; e.put(j % 3 === 1 ? P.green2 : q < 0.5 ? P.green : P.pine2, e.X + Math.cos(a) * l * 0.5, e.Y + Math.sin(a) * l * 0.5, a, l); } return; }
    if (k === 1 && r < 0.02) { e.put(P.pebble, e.X, e.Y, 0, 1 + q); return; }
    const v = vn(x / 2.2 + 60, y / 0.9 + 60, 169) * 0.6 + 0.4 * vn(x / 20, y / 20, 11) + (r - 0.5) * 0.35; e.put(red > 0.64 && q < 0.6 ? (r < 0.4 ? P.rust : P.rust3) : v < 0.36 ? P.sand3 : v > 0.62 ? P.sand2 : P.sand1, e.X, e.Y, g + (q - 0.5) * 0.35, 7 + 5 * q); return; }
  // forest and swamp: litter and mud, with leafy plants in patches
  const wet = land === 'swamp', patch = 0.6 * vn(x / (wet ? 7 : 19) + 31, y / (wet ? 7 : 19) + 17, 5) + 0.4 * vn(x / (wet ? 2.2 : 5) + 5, y / (wet ? 2.2 : 5) + 11, 7), mud = (wet ? 0.7 : 3.2) * (0.5 + 1.4 * vn(x / (wet ? 3 : 11), y / (wet ? 3 : 11), 13));
  if (s.shore < mud) { e.put(r < 0.2 ? P.rust : P.wet, e.X, e.Y, s.fx || s.fy ? e.flow + (q - 0.5) * 0.4 : (vn(x / 5, y / 5, 14) - 0.5) * 4, 6 + 4 * q); return; }
  if (k === 0 && patch > 0.45 && r < Math.min(0.34, 0.05 + 1.5 * (patch - 0.45))) { rosette(P, e, 0.8 + 0.6 * vn(x / 6, y / 6, 15), patch > 0.58 ? P.pine2 : P.green, q < 0.45 ? P.green2 : P.pine2); return; }
  const v = vn(x / (wet ? 5 : 26), y / (wet ? 5 : 26), 11) + (r - 0.5) * 0.6, a = (vn(x / (wet ? 3 : 9), y / (wet ? 3 : 9), 9) - 0.5) * 5 + (q - 0.5) * 1.6;
  if (k === 1 && r < 0.12) { e.put(P.rust, e.X, e.Y, a, 3 + 3 * q); return; }   // a fallen leaf or twig
  e.put(v < 0.36 ? P.sand3 : v > 0.66 ? P.sand2 : P.sand1, e.X, e.Y, a, 5 + 4 * q);
}
// the palette's stroke widths, in the order they are laid
export const ORDER = (P: Pal): [string, number][] => [[P.water2, 1.6], [P.shallow, 1.6], [P.shoal, 1.6], [P.fleck, 1.3], [P.sand3, 2], [P.sand1, 2], [P.sand2, 2], [P.wet, 2], [P.rust, 2], [P.rust2, 2], [P.rust3, 2], [P.tan3, 2], [P.tan, 2], [P.tan2, 2], [P.pebble, 2.2], [P.pine2, 1.9], [P.green, 1.9], [P.green2, 1.7]];

// ── Trees that stand up the page ───────────────────────────────────────────────────────────────────────────────────────────────
// Each is made of the ground's own strokes, tied to the tree so they stay put as the picture moves. (bx, by) its foot on the screen; H, its
// height and R its crown's reach in screen pixels.
const q2 = (r: number) => 2 ** (Math.round(Math.log2(Math.max(1, r)) * 2) / 2);
function trunk(c: CanvasRenderingContext2D, P: Pal, bx: number, by: number, h: number, w0: number, w1: number, seed: number, plates = false) {
  c.fillStyle = 'rgba(12,18,24,.26)'; c.beginPath(); c.ellipse(bx + w0 * 0.5, by, w0 * 1.3, w0 * 0.42, 0, 0, TAU); c.fill();
  c.fillStyle = P.trunk; c.beginPath(); c.moveTo(bx - w0 * 0.72, by); c.quadraticCurveTo(bx - w0 / 2, by - w0 * 0.8, bx - w1 / 2, by - h); c.lineTo(bx + w1 / 2, by - h); c.quadraticCurveTo(bx + w0 / 2, by - w0 * 0.8, bx + w0 * 0.72, by); c.closePath(); c.fill();
  if (w0 < 3) return; const rows = Math.max(3, Math.round(h / (plates ? 6 : 9))), cols = Math.max(2, Math.round(q2(w0) / (plates ? 5 : 3.4))); c.lineCap = 'round';
  for (const k of [0, 1]) { c.strokeStyle = k ? 'rgba(255,240,206,.26)' : 'rgba(20,18,16,.4)'; c.lineWidth = Math.max(1, Math.min(2.2, w0 / 7)); c.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const h1 = hash(seed * 31 + i, j, 51 + k); if (!plates && h1 > 0.6) continue; const f = (j + (plates ? (i % 2) / 2 : hash(seed * 31 + i, j, 53 + k))) / rows, wd = w0 + (w1 - w0) * f, u = (i + 0.5) / cols - 0.5; if (k ? u > 0 : u < -0.12) continue;
      const px = bx + u * wd * 0.94, py = by - h * f * 0.98 - 1; if (plates) { const z = Math.min(3, wd / cols * 0.34); c.moveTo(px - z, py); c.lineTo(px, py - z * 1.5); c.lineTo(px + z, py); } else { c.moveTo(px, py); c.lineTo(px, py - h / rows * (0.3 + 0.4 * h1)); } }
    c.stroke(); } }
// Leaves as a lit body: a crown is a heap of rounded lobes [x, y, reach across, reach up and down, how near the eye], in pixels. Each dab of leaves takes its tone
// from the lobe it lies on and how that lobe turns to the sun, so a crown has a bright shoulder, a cool side and dark gaps. `SUN` is where the light
// comes from on the page (draw.ts sets it from the scene's own sun).
export const SUN: [number, number] = [-0.7, -0.7];
const hexmix = (a: string, b: string, u: number) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = (s: number) => Math.round((p >> s & 255) * (1 - u) + (q >> s & 255) * u); return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; };
export function leafy(c: CanvasRenderingContext2D, P: Pal, lobes: number[][], sd: number, hang = 0) {
  const x0 = Math.min(...lobes.map(l => l[0] - l[2])), x1 = Math.max(...lobes.map(l => l[0] + l[2])), y0 = Math.min(...lobes.map(l => l[1] - l[3])), y1 = Math.max(...lobes.map(l => l[1] + l[3])), wide = q2(x1 - x0), sc = (x1 - x0) / wide, G = 3.1 * sc, nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G);
  const tones = [hexmix(P.pine, '#101c22', 0.5), hexmix(P.pine, '#142426', 0.12), hexmix(P.pine, P.pine2, 0.6), hexmix(P.pine2, P.pine3, 0.3), hexmix(P.pine2, P.pine3, 0.85), hexmix(P.pine3, '#ffeb9a', 0.36)], B: number[][] = tones.map(() => []);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const h1 = hash(i, j + sd * 64, 61), h2 = hash(i, j + sd * 64, 63), h3 = hash(i, j + sd * 64, 65), x = x0 + (i + h1) * G, y = y0 + (j + h2) * G; let top = -1, nu = 0, nw = 0, deep = 1;
    for (const l of lobes) { const u = (x - l[0]) / l[2], w = (y - l[1]) / l[3], d = u * u + w * w; if (d > 0.8 + 0.34 * h3) continue; const z = l[4] + 0.62 * Math.sqrt(Math.max(0, 1 - d)); if (z > top) { top = z; nu = u; nw = w; deep = d; } }
    if (top < 0) continue; const lit = (nu * SUN[0] + nw * SUN[1]) * 0.86 + 0.32 * (1 - deep) - 0.2 * nw + (h3 - 0.5) * 0.62, k = Math.max(0, Math.min(5, Math.floor((lit + 0.72) * 3.7))), a = hang ? Math.PI / 2 - nu * hang : h1 * 6.3 + nu, l = (1.5 + 2.1 * h2) * sc * (hang ? 1.45 : 1); B[k].push(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l); }
  c.lineCap = 'round'; tones.forEach((col, k) => { const b = B[k]; c.strokeStyle = col; c.lineWidth = (k < 2 ? 4.4 : k < 4 ? 3 : 2.2) * Math.min(1.3, Math.max(0.7, sc)); c.beginPath(); for (let i = 0; i < b.length; i += 4) { c.moveTo(b[i], b[i + 1]); c.lineTo(b[i + 2], b[i + 3]); } c.stroke(); }); }
// a boulder: a broken, many-sided stone, its upper left in the light
// a sponge that grew in a dome on the reef's top, seen from above: low rings of growth, lit on one side, its foot in shade
export function dome(c: CanvasRenderingContext2D, P: Pal, x: number, y: number, s: number, seed: number) { const warm = hash(seed, 1, 201), base = warm < 0.4 ? [P.tan3, P.tan, P.tan2] : warm < 0.75 ? [P.rust2, P.rust3, P.green2] : [P.rust2, P.green, P.green2], R = (a: number) => s / 2 * (0.86 + 0.16 * vn(Math.cos(a) * 1.6 + seed * 3, Math.sin(a) * 1.6 + 5, 203));
  const ring = (k: number, dx: number, dy: number) => { c.beginPath(); for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, r = R(a) * k; c.lineTo(x + dx + Math.cos(a) * r, y + dy + Math.sin(a) * r * 0.9); } c.closePath(); };
  c.fillStyle = 'rgba(8,36,52,.34)'; ring(1.06, s * 0.09, s * 0.08); c.fill(); c.fillStyle = base[0]; ring(1, 0, 0); c.fill(); c.fillStyle = base[1]; ring(0.86, -s * 0.03, -s * 0.03); c.fill(); if (s < 7) return;
  c.lineCap = 'round'; const n = Math.min(9, Math.max(3, Math.round(q2(s) / 9))); for (let k = 1; k <= n; k++) { const u = k / (n + 0.4), m = Math.max(8, Math.round(s * u / 3.2)); for (const lit of [0, 1]) { c.strokeStyle = lit ? base[2] : base[0]; c.lineWidth = Math.max(1, Math.min(2.4, s / 34)); c.globalAlpha = lit ? 0.9 : 0.6; c.beginPath(); for (let j = 0; j < m; j++) { const a = j / m * TAU + k, on = Math.cos(a - 3.9) > 0.1 - 0.5 * hash(seed * 7 + k, j, 205); if (on !== !!lit || hash(seed + k, j, 207) < 0.18) continue; const r = R(a) * u * 0.92, w = 2.2 / m * 1.1; c.moveTo(x - s * 0.03 + Math.cos(a) * r, y - s * 0.03 + Math.sin(a) * r * 0.9); c.lineTo(x - s * 0.03 + Math.cos(a + w) * r, y - s * 0.03 + Math.sin(a + w) * r * 0.9); } c.stroke(); } } c.globalAlpha = 1; }
// the mouth of a big burrow: a dark round hole under a lip of earth, and the fan of soil thrown out of it
export function burrow(c: CanvasRenderingContext2D, P: Pal, x: number, y: number, s: number, a: number, seed: number) {
  c.lineCap = 'round'; for (const [col, k] of [[P.sand2, 0], [P.rust3, 1], [P.sand3, 2]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(1.2, s * 0.09); c.beginPath(); for (let j = 0; j < 46; j++) { if (j % 3 !== k) continue; const u = a + (hash(seed, j, 171) - 0.5) * 1.7, d = s * (0.35 + 1.75 * Math.sqrt(hash(seed, j, 173))), l = s * 0.22; c.moveTo(x + Math.cos(u) * d, y + Math.sin(u) * d * 0.8); c.lineTo(x + Math.cos(u) * (d + l), y + Math.sin(u) * (d + l) * 0.8); } c.stroke(); }
  c.fillStyle = P.wet; c.beginPath(); c.ellipse(x - Math.cos(a) * s * 0.12, y - Math.sin(a) * s * 0.1 - s * 0.08, s * 0.68, s * 0.52, 0, 0, TAU); c.fill(); c.fillStyle = '#1c130e'; c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.38, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,84,54,.55)'; c.beginPath(); c.ellipse(x + Math.cos(a) * s * 0.16, y + Math.sin(a) * s * 0.14, s * 0.32, s * 0.2, 0, 0, TAU); c.fill(); }
// a nest seen from above: a ring of long eggs in pairs round a bare middle, half sunk in a low mound of sand
export function nest(c: CanvasRenderingContext2D, P: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = P.sand3; c.beginPath(); c.ellipse(x, y, s * 0.68, s * 0.6, 0, 0, TAU); c.fill(); c.fillStyle = P.rust; c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.43, 0, 0, TAU); c.fill();
  const n = 11; for (let j = 0; j < n; j++) for (const w of [-1, 1]) { const a = (j + 0.17 * w + 0.12 * (hash(seed, j, 51) - 0.5)) * TAU / n, X = x + Math.cos(a) * s * 0.36, Y = y + Math.sin(a) * s * 0.32;
    c.fillStyle = P.wet; c.beginPath(); c.ellipse(X + s * 0.012, Y + s * 0.016, s * 0.095, s * 0.04, a, 0, TAU); c.fill(); c.fillStyle = '#e9dcc2'; c.beginPath(); c.ellipse(X, Y, s * 0.088, s * 0.034, a, 0, TAU); c.fill(); } }
export function boulder(c: CanvasRenderingContext2D, P: Pal, bx: number, by: number, w: number, seed: number) {
  const N = 9, pt = (i: number, k: number) => { const a = i / N * TAU, e = 0.8 + 0.3 * hash(seed, i % N, 97); return [bx + Math.cos(a) * w * 0.5 * e * k, by - w * 0.24 + Math.sin(a) * w * 0.36 * e * k]; }, ring = (k: number, dx: number, dy: number) => { c.beginPath(); for (let i = 0; i < N; i++) { const [x, y] = pt(i, k); c[i ? 'lineTo' : 'moveTo'](x + dx, y + dy); } c.closePath(); };
  c.fillStyle = P.shadow; c.beginPath(); c.ellipse(bx + w * 0.2, by, w * 0.6, w * 0.24, 0, 0, TAU); c.fill(); c.fillStyle = '#5f5d58'; ring(1, 0, 0); c.fill(); c.save(); c.clip();
  for (const [col, lo] of [['#7d7a72', 0], ['#a39e92', 1], ['#c4bda9', 2]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(1.2, Math.min(2.2, w / 9)); c.lineCap = 'round'; c.beginPath(); const n = Math.max(6, Math.min(70, Math.round(w * 1.1)));
    for (let i = 0; i < n; i++) { const u = hash(seed * 7 + i, lo, 101) * 2 - 1, v = hash(seed * 7 + i, lo, 103) * 2 - 1; if (-0.6 * u - 0.8 * v + 0.4 * (hash(seed + i, lo, 105) - 0.5) < lo * 0.42 - 0.35) continue; const x = bx + u * w * 0.55, y = by - w * 0.24 + v * w * 0.4, l = Math.min(5, w * 0.12); c.moveTo(x - l, y + l * 0.4); c.lineTo(x + l, y - l * 0.4); } c.stroke(); }
  c.restore(); c.strokeStyle = 'rgba(24,24,28,.5)'; c.lineWidth = 0.9; ring(1, 0, 0); c.stroke(); }

/** what is left of dead tree `seed`: how much of its height still stands, its lean, and its arms ([how far up, side, length, rise]). Its shadow asks here too, so the two agree */
export function snagOf(seed: number) { const h = (k: number) => hash(seed, k, 329), up = h(1) < 0.4 ? 0.32 + 0.4 * h(2) : 0.9 + 0.1 * h(2), n = up < 0.5 ? 1 + Math.floor(2 * h(3)) : 3 + Math.floor(5 * h(3));
  return { up, jag: 0.6 * h(4), lean: (h(5) - 0.5) * (h(6) < 0.25 ? 0.9 : 0.24), arms: Array.from({ length: n }, (_, i) => { const f = 0.3 + 0.6 * (i + 0.7 * h(10 + i)) / n; return [f, h(30 + i) < 0.5 ? -1 : 1, (0.35 + 0.75 * h(50 + i)) * (1.15 - 0.6 * f), 0.1 + 0.8 * h(70 + i)] as [number, number, number, number]; }) }; }
export function standing(c: CanvasRenderingContext2D, P: Pal, tr: Tree, seed: number, ppm: number, UP: number, bx: number, by: number, vw: number, vh: number) {
  const H = tr.tall * ppm * UP, R = tr.crown / 2 * ppm; if (bx + R + 4 < 0 || bx - R - 4 > vw || by - H - R > vh || by + 6 < 0) return;
  if (tr.tint) P = { ...P, pine: tr.tint[0], pine2: tr.tint[1], pine3: tr.tint[2] };
  if (tr.form === 'bush') { // a shrub: a few thin stems from one foot, and a low uneven heap of leaves that nearly hides them
    c.strokeStyle = P.trunk; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5 * 2 - 1 + 0.2 * (hash(seed, i, 301) - 0.5); c.lineWidth = Math.max(0.8, R * 0.06); c.beginPath(); c.moveTo(bx + u * R * 0.12, by); c.quadraticCurveTo(bx + u * R * 0.3, by - H * 0.2, bx + u * R * 0.7, by - H * (0.42 + 0.2 * hash(seed, i, 303))); c.stroke(); }
    const lobes: number[][] = [[bx, by - H * 0.36, R * 0.72, H * 0.3, 0]]; for (let i = 0; i < 7; i++) { const u = (i + 0.5 + 0.7 * (hash(seed, i, 305) - 0.5)) / 7 * 2 - 1, z = (0.26 + 0.2 * hash(seed, i, 307)) * R; lobes.push([bx + u * R * 0.76, by - H * (0.34 + (0.36 + 0.2 * hash(seed, i, 309)) * (1 - u * u)), z, Math.min(z * 0.9, H * 0.34), 0.3 + 0.5 * hash(seed, i, 311)]); } leafy(c, P, lobes, seed * 17 + 11); return; }
  if (tr.form === 'reeds' || tr.form === 'tussock') { // blades from the ground: reeds straight and close (in the last 60 million years a stand has a few dark seed heads, like a bulrush's; before that, none); a tuft of grass leaning out all round
    const reed = tr.form === 'reeds', n = Math.max(9, Math.min(46, Math.round(q2(R) * (reed ? 1.5 : 1.2)))), tones = [hexmix(P.pine, '#14201c', 0.4), P.pine, P.pine2, P.pine3]; c.lineCap = 'round'; c.fillStyle = 'rgba(16,22,24,.24)'; c.beginPath(); c.ellipse(bx, by, R * 0.9, R * 0.26, 0, 0, TAU); c.fill();
    for (let k = 0; k < 4; k++) { c.strokeStyle = tones[k]; c.lineWidth = Math.max(0.8, Math.min(2.6, R * (reed ? 0.055 : 0.05))); c.beginPath(); for (let i = k; i < n; i += 4) { const u = (hash(seed, i, 313) * 2 - 1), d = hash(seed, i, 315), h = H * (0.62 + 0.4 * hash(seed, i, 317)) * (1 - 0.3 * u * u), foot = by + (d - 0.6) * R * 0.3, x0 = bx + u * R * (reed ? 0.86 : 0.3), out = reed ? (hash(seed, i, 319) - 0.45) * R * 0.34 : u * R * 0.95; c.moveTo(x0, foot); c.quadraticCurveTo(x0 + out * 0.25, foot - h * 0.7, x0 + out, foot - h * (reed ? 1 : 0.78 + 0.22 * (1 - Math.abs(u)))); } c.stroke(); }
    if (reed && R > 5 && tr.heads) { c.strokeStyle = '#5c4630'; c.lineWidth = Math.max(1.2, R * 0.09); c.beginPath(); for (let i = 0; i < 4; i++) { const x = bx + (hash(seed, i, 321) * 2 - 1) * R * 0.6, h = H * (0.86 + 0.14 * hash(seed, i, 323)); c.moveTo(x, by - h); c.lineTo(x + R * 0.02, by - h + H * 0.13); } c.stroke(); } return; }
  if (tr.form === 'fern') { // a crown of fronds from the ground, the near ones over the far ones
    const n = 9, F = Array.from({ length: n }, (_, i) => { const a = (i + 0.6 * hash(seed, i, 325)) * TAU / n; return [Math.cos(a), Math.sin(a), 0.8 + 0.3 * hash(seed, i, 327)]; }).sort((a, b) => a[1] - b[1]); c.lineCap = 'round';
    for (const [ux, uy, l] of F) { const at = (s: number): [number, number] => [bx + ux * R * l * s, by + uy * R * 0.4 * l * s - H * l * (1.5 * s - 0.95 * s * s)], m = Math.max(4, Math.min(12, Math.round(R / 3)));
      for (const [col, side] of [[P.pine, 1], [P.pine2, -1], [P.pine3, 0]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = side ? Math.max(0.9, R * 0.06) : Math.max(0.8, R * 0.035); c.beginPath(); if (!side) for (let k = 0; k <= 6; k++) { const [x, y] = at(k / 6); if (k) c.lineTo(x, y); else c.moveTo(x, y); } else for (let k = 1; k <= m; k++) { const s = k / m, [x, y] = at(s), q = R * 0.24 * Math.sin(Math.PI * (0.18 + 0.78 * s)); c.moveTo(x, y); c.lineTo(x + ux * q * 0.5 + (side > 0 ? q * 0.5 : -q * 0.5), y + (side > 0 ? q * 0.7 : -q * 0.45)); } c.stroke(); } } return; }
  if (tr.form === 'snag') { // a dead tree: a tapering trunk, some snapped off short, and what arms are left, grey, or in the scene's own colours (black where fire killed it)
    const g = snagOf(seed), top = H * g.up, w0 = Math.max(1.8, 0.062 * tr.tall * ppm), w1 = w0 * (g.up > 0.85 ? 0.28 : 0.62), cols = tr.tint || ['#4a443e', '#8d8579', '#b9b0a0'], mid = (f: number) => bx + g.lean * top * (0.35 * f + 0.65 * f * f), wide = (f: number) => w0 * (1 - f) + w1 * f; c.lineCap = 'round';
    c.fillStyle = 'rgba(12,18,24,.26)'; c.beginPath(); c.ellipse(bx + w0 * 0.5, by, w0 * 1.4, w0 * 0.45, 0, 0, TAU); c.fill();
    const arm = (x: number, y: number, X: number, Y: number, w: number) => { for (const [col, o, k] of [[cols[0], 0, 1], [cols[1], -0.2, 0.4]] as [string, number, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(0.8, w * k); c.beginPath(); c.moveTo(x + w * o, y); c.quadraticCurveTo((x + X) / 2 + w * o + (X - x) * 0.14, (y + Y) / 2 - (Y - y) * 0.16, X + w * o * 0.5, Y); c.stroke(); } };
    for (const [f, s, l, up] of g.arms) { const x = mid(f), y = by - top * f, L = R * l; arm(x, y, x + s * L, y - L * up, w0 * 0.36); if (l > 0.55) arm(x + s * L * 0.55, y - L * up * 0.5, x + s * L * 0.75, y - L * (up + 0.55), w0 * 0.18); }
    const side = (d: number, n = 8) => Array.from({ length: n + 1 }, (_, q) => [mid(q / n) + d * wide(q / n) / 2, by - top * q / n]), a = side(-1), b = side(1).reverse(), tip = g.up > 0.85 ? [[mid(1), by - top - w1]] : [[mid(1) - w1 * 0.3, by - top - w0 * (0.5 + g.jag)], [mid(1), by - top + w0 * 0.1], [mid(1) + w1 * 0.32, by - top - w0 * (1.1 - g.jag)]];
    c.fillStyle = cols[0]; c.beginPath(); [...a, ...tip, ...b].forEach(([x, y], q) => q ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill();
    for (const [col, o, k] of [[cols[1], -0.22, 0.34], [cols[2], -0.34, 0.12]] as [string, number, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(0.7, w0 * k * 0.8); c.beginPath(); for (let q = 0; q < 8; q++) { const f = 0.03 + q / 8 * 0.94; c.moveTo(mid(f) + o * wide(f), by - top * f); c.lineTo(mid(f + 0.09) + o * wide(f + 0.09), by - top * (f + 0.09)); } c.stroke(); } return; }
  if (tr.form === 'stump') { // the foot of a dead trunk, broken off and hollow
    const w = R * 2, top = by - H; trunk(c, P, bx, by, H, w * 1.12, w, seed, true); c.fillStyle = P.log; c.beginPath(); c.ellipse(bx, top, w * 0.5, w * 0.2, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(10,12,12,.86)'; c.beginPath(); c.ellipse(bx, top, w * 0.37, w * 0.135, 0, 0, TAU); c.fill(); return; }
  if (tr.form === 'scale-tree') { // a bare pole with a pattern of leaf scars, forking only near its top into a small loose crown
    const w0 = Math.max(1.6, 0.034 * tr.tall * ppm), w1 = w0 * 0.55, fork = H * 0.8; trunk(c, P, bx, by, fork, w0, w1, seed, true); if (by - fork > vh) return;
    c.strokeStyle = P.trunk; c.lineCap = 'round'; for (const [lvl, n] of [[0, 2], [1, 4]]) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, u0 = lvl ? (Math.floor(i / 2) + 0.5) - 1 : 0; c.lineWidth = w1 * (lvl ? 0.4 : 0.66); c.beginPath(); c.moveTo(bx + u0 * R * 0.62, by - fork - (lvl ? H * 0.08 : 0)); c.lineTo(bx + u * R * (lvl ? 0.8 : 0.62), by - fork - H * (lvl ? 0.15 : 0.08)); c.stroke(); }
    for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5 * 2 - 1; leafy(c, P, [[bx + u * R * 0.72, by - H * (0.95 - 0.05 * Math.abs(u)), R * 0.36, R * (0.34 + 0.08 * hash(seed, i, 47)), 0]], seed * 11 + i, 0.9); } return; }
  if (tr.form === 'palm') { // a slim ringed trunk and a head of arching fronds, brushed on like the ground: a shaded mass, then leaflets, then the ones the sun catches
    const w0 = Math.max(1.6, 0.03 * tr.tall * ppm), lean = (hash(seed, 1, 53) - 0.5) * 0.2 * H, tx = bx + lean, ty = by - H * 0.92, stem = (s: number): [number, number] => [(1 - s) ** 2 * bx + 2 * s * (1 - s) * (bx + lean * 0.2) + s * s * tx, (1 - s) ** 2 * by + 2 * s * (1 - s) * (by - H * 0.5) + s * s * ty]; c.lineCap = 'round';
    for (const [col, k, o] of [[P.trunk, 1, 0], [mixHex(P.trunk, '#d8b98a', 0.3), 0.5, -0.18], [mixHex(P.trunk, '#ffe9bd', 0.5), 0.16, -0.28]] as [string, number, number][]) { c.strokeStyle = col; for (let q = 0; q < 8; q++) { const [x, y] = stem(q / 8), [X, Y] = stem((q + 1) / 8), w = w0 * (1.25 - 0.55 * q / 8); c.lineWidth = Math.max(0.8, w * k); c.beginPath(); c.moveTo(x + w * o, y); c.lineTo(X + w * o, Y); c.stroke(); } }
    if (w0 > 4) { c.strokeStyle = mixHex(P.trunk, '#14121e', 0.45); c.lineWidth = Math.max(0.7, w0 * 0.1); c.beginPath(); for (let q = 1; q < 16; q++) { const [x, y] = stem(q / 16 + 0.02 * hash(seed, q, 61)), w = w0 * (1.2 - 0.5 * q / 16) * 0.46; c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 0.7, x + w, y); } c.stroke(); }
    const n = 13, F = Array.from({ length: n }, (_, i) => { const a = (i + 0.7 * hash(seed, i, 55)) * TAU / n; return [Math.cos(a), Math.sin(a), 0.76 + 0.36 * hash(seed, i, 57), i, hash(seed, i, 63)]; }).sort((a, b) => a[1] - b[1]);
    F.forEach(([ux, uy, l, id, wild], z) => { const old = wild > 0.86 && uy > -0.2, sag = old ? 0.95 : 0.5 + 0.28 * wild, at = (s: number): [number, number] => [tx + ux * R * l * s * (old ? 0.6 : 1) - uy * R * 0.1 * (wild - 0.5) * s * s * 3, ty + uy * R * l * s * 0.72 - R * 0.36 * s + R * sag * 1.22 * s * s], m = Math.max(5, Math.min(34, Math.round(R / 2.4))), sun = Math.max(0, Math.min(1, 0.52 - 0.34 * ux - 0.42 * uy + 0.2 * (wild - 0.5))), dead = '#8a6a3c';
      const leaf = (side: number, layer: number) => { c.beginPath(); for (let k = 1; k <= m; k++) { const h = hash(seed * 3 + id, k * 2 + side, 59 + layer); if (layer === 2 && h > 0.22 + 0.6 * sun) continue; if (layer && h > 0.94) continue; /* (a torn gap here and there) */ const s = (k - 0.4 * h) / m, [x, y] = at(s), [x2, y2] = at(Math.min(1, s + 0.05)), d = Math.hypot(x2 - x, y2 - y) || 1, dx = (x2 - x) / d, dy = (y2 - y) / d, q = R * 0.31 * Math.sin(Math.PI * Math.min(1, 0.2 + s * 0.78)) ** 0.7 * (0.72 + 0.5 * h) * (layer === 2 ? 0.72 : 1), nx = -dy * side, ny = dx * side, ox = layer === 0 ? R * 0.02 : 0, oy = layer === 0 ? R * 0.045 : layer === 2 ? -R * 0.012 : 0; c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + (dx * 0.42 + nx * 0.55) * q, y + oy + (dy * 0.42 + ny * 0.5) * q, x + ox + (dx * 0.86 + nx * 0.72) * q, y + oy + (dy * 0.86 + ny * 0.62) * q + q * 0.3); } c.stroke(); };
      const tone = (hex: string, u: number) => old ? mixHex(dead, hex, 0.25) : mixHex(hex, z < n * 0.4 ? '#16302c' : hex, u);
      for (const layer of [0, 1, 2]) for (const side of [-1, 1]) { c.strokeStyle = layer === 0 ? tone(mixHex(P.pine, '#10201e', 0.35), 0.3) : layer === 1 ? tone(mixHex(P.pine, P.pine2, side * ux < 0 ? 0.7 : 0.25), 0.28) : tone(P.pine3, 0.12); c.lineWidth = Math.max(0.8, R * (layer === 0 ? 0.034 : layer === 1 ? 0.021 : 0.013)); leaf(side, layer); }
      c.strokeStyle = old ? '#a98650' : mixHex(P.pine3, '#fff3c4', 0.2 * sun); c.lineWidth = Math.max(0.6, R * 0.013); c.beginPath(); for (let k = 0; k <= 7; k++) { const [x, y] = at(k / 7 * 0.94); if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); });
    c.fillStyle = mixHex(P.trunk, '#d8b98a', 0.2); c.beginPath(); c.ellipse(tx, ty, w0 * 0.55, w0 * 0.42, 0, 0, TAU); c.fill(); return; }
  // a broad-leaved tree: a short trunk and a rounded crown of leaf clumps, the far and high ones first
  // its limbs fork and carry two or three crowns of their own at different heights, so no two trees have the same outline
  const w0 = Math.max(1.4, 0.05 * tr.tall * ppm), lean = (hash(seed, 1, 335) - 0.5) * 0.5 * R, cy = by - H + R * 0.72, fork = by - (by - cy) * 0.5, tops = Array.from({ length: 3 }, (_, i) => { const u = i - 1 + 0.5 * (hash(seed, i, 337) - 0.5); return [bx + lean + u * R * 0.56, cy + (i === 1 ? -0.16 : 0.2) * R + (hash(seed, i, 339) - 0.5) * 0.36 * R, R * (i === 1 ? 0.56 : 0.4 + 0.14 * hash(seed, i, 341))]; });
  trunk(c, P, bx, by, Math.max(2, by - fork), w0, w0 * 0.72, seed); c.strokeStyle = P.trunk; c.lineCap = 'round'; for (const [x, y] of tops) { c.lineWidth = Math.max(1, w0 * 0.46); c.beginPath(); c.moveTo(bx, fork + 1); c.quadraticCurveTo(bx + (x - bx) * 0.25, (fork + y) / 2, x, y); c.stroke(); }
  const lobes: number[][] = []; tops.forEach(([x, y, z], q) => { lobes.push([x, y, z, z * 0.78, 0.1 * q]); for (let i = 0; i < 6; i++) { const a = (i + 0.8 * hash(seed, i + q * 9, 41)) * TAU / 6, s = z * (0.34 + 0.24 * hash(seed, i + q * 9, 45)); lobes.push([x + Math.cos(a) * 0.72 * z, y + Math.sin(a) * 0.56 * z, s, s * 0.8, 0.3 + 0.36 * hash(seed, i + q * 9, 47)]); } lobes.push([x - 0.12 * z, y - 0.24 * z, z * 0.4, z * 0.34, 0.85]); });
  leafy(c, P, lobes, seed * 13 + 5);
}
