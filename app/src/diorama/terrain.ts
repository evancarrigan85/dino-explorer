// The ground as real land (Evan, 21 Dec 2026: “the land itself is too sterile, it needs to be its own character” · “That need to be even better than
// you've done”). It is the same plan from the same scene file (scene.ts), but worked out as heights: banks that climb from the water, hills, dunes, a
// river bed that falls away. The graphics chip lights those heights with the sun of the moment, throws their shadows, fills them with water to a level
// (so a flood climbs its channel and a pool has a shelf), and then lays the picture down in short strokes, each taking the one colour of the light
// where it falls: the manner of the first ground, with the light now real. Where a device has no WebGL 2 the first ground (draw.ts) is drawn instead.
//
// Two passes. `SHADE` works out the lit land at about two thirds of the page's own pixels. `STROKE` covers the page with strokes that sample it.
// No chance: every number comes from the scene, the clock and a fixed scramble, so the same view at the same moment is the same picture.
import { GL_PACKS, layer, onPacks, packsFor, packsOn, type Pack } from '../textures/packs';
import { hash, type Lay } from './scene';
import { palOf, vn, height, duneAt, bed, type Pal } from './lands';
import type { Mood } from './weather';
import { still, type View } from './draw';

const N = 224, TAU = Math.PI * 2;   // the land is worked out on a square of N by N points round the view, and again when the view leaves it
const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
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

const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;
const NOISE = `
uint hs(uvec2 q){ q *= uvec2(1597334673u,3812015801u); uint n = (q.x^q.y)*1597334673u; n ^= n>>15; return n*2246822519u; }
float h1(vec2 p){ return float(hs(uvec2(ivec2(p)+ivec2(1<<20)))>>8)/16777216.; }
float ns(vec2 p){ vec2 i = floor(p), f = p-i; f = f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .55*ns(p)+.3*ns(p*2.13+7.3)+.15*ns(p*4.41+3.1); }`;
const SHADE = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o;
uniform sampler2D tH, tC, tK, tT, tG; uniform vec2 size, mid, rot, org; uniform float under, open, span, ppm, t, level, sunUp, cloud, wind, rain, mist, tuft, still, sea; uniform vec2 sun; uniform vec3 g0, g1, deep, shoal;
${NOISE}
vec2 uvOf(vec2 p){ return (p-org)/span; }
float fade(float m){ return smoothstep(1.6, 5., m*ppm); }                // a feature this many metres wide, once it is wide enough on the page to be seen
float leaf(vec2 p, float k){ if (k < .02) return 0.; float c = ns(p/tuft), e = ns(p/(tuft*.36)+5.); return smoothstep(1.-k, 1.18-k, c*.72+e*.42)*(.45+.75*e); }
float hi(vec2 p, vec4 h, vec4 k, float pl){ float a = (floor(k.x*8.+.5)/8.-.5)*6.2831853, al = dot(p, vec2(cos(a), sin(a))), ac = dot(p, vec2(-sin(a), cos(a))), z = h.x, r = (k.y-.5)*2.;
  if (r > .02) z += r*.02*sin(al*11.+7.*ns(vec2(al*.5, ac*.4)))*fade(.5)*step(-.02, h.y) + r*.05*sin(al*2.1+4.*ns(p*.21))*fade(2.);
  if (k.w > .02) { float b = dot(p, vec2(.8,-.6))+2.2*ns(p*.11), u = fract(b/2.2); z += k.w*(.75*smoothstep(0.,.13,u)-.75*u+.2*ns(p*1.7)); }
  if (k.z > .02) { float q = ns(p*3.1); z += k.z*.16*smoothstep(.62,.86,q)*fade(.4); }
  z += .1*(fb(p*.9)-.5)*fade(1.) + (sea > .5 ? .16 : .035)*(fb(p*5.)-.5)*fade(.22); return z + pl*tuft*.42; }
vec4 H(vec2 p){ return texture(tH, uvOf(p)); }
float water(vec2 p, vec2 f, float s){ float l = length(f); vec2 e = l > .01 ? f/l : vec2(.94,.34); vec2 q = vec2(dot(p,e), dot(p,vec2(-e.y,e.x))); float a = fract(t*.11), b = fract(t*.11+.5), sp = l > .01 ? 9. : 2.2;
  vec2 k = vec2(.55,1.7)*s; float x = fb((q-vec2(sp*(a-.5),0.))*k+17.), y = fb((q-vec2(sp*(b-.5),0.))*k+41.); return mix(x, y, abs(a*2.-1.)); }
void main(){ vec2 s = (v-.5)*size/ppm; s.y = -s.y; vec2 p = mid + vec2(s.x*rot.x+s.y*rot.y, s.x*rot.y-s.y*rot.x);
  vec4 h = H(p), k = texture(tK, uvOf(p)), c = texture(tC, uvOf(p)); vec3 alb = c.rgb*c.rgb; float e = max(.05, 1.3/ppm);
  float lap = .035*sin(t*.9+p.x*.21+p.y*.13)*(1.-still), lv = level+lap, w0 = h.y;
  float pl = leaf(p, c.a), z = hi(p,h,k,pl); vec2 px = p+vec2(e,0.), py = p+vec2(0.,e); float zx = hi(px,H(px),k,leaf(px,c.a)), zy = hi(py,H(py),k,leaf(py,c.a));
  vec3 n = normalize(vec3(-(zx-z)/e, -(zy-z)/e, .8));
  float m = length(sun), lowz = mix(2.1,.72,sunUp)*m; vec2 to = -sun/max(m,.001); vec3 L = normalize(vec3(to*lowz, 1.));      // lowz: metres of shadow to a metre of height
  float dif = max(0., dot(n,L))/max(.35,L.z), sh = 1.; for (int i=1;i<=13;i++){ float q = float(i)/13.; q = .15+q*q*22.; vec4 g = H(p+to*q); float up = g.x-h.x-pl*tuft*.42-q/lowz; sh = min(sh, 1.-smoothstep(-.05,.35,up)); }
  for (int i=1;i<=4;i++){ float q = tuft*.3*float(i); vec2 r = p+to*q; float up = leaf(r, texture(tC,uvOf(r)).a)*tuft*.42-pl*tuft*.42-q/lowz; sh = min(sh, 1.-.75*smoothstep(0.,.12,up)); }
  sh = min(sh, 1.-.86*smoothstep(.16,.7,texture(tT, uvOf(p+(vec2(ns(p*1.1),ns(p*1.1+9.))-.5)*1.1)).r));
  float ao = clamp(1.+.32*(h.x-textureLod(tH,uvOf(p),4.).x)-.35*max(0.,.5-pl)*step(.05,c.a), .62, 1.16);
  float cs = cloud > .02 ? smoothstep(.62-.3*cloud,.8-.2*cloud, fb((p-vec2(t*2.6*rot.x,t*2.6*rot.y))*.028)) : 0., lit = sh*(1.-.62*cs*min(1.,cloud*2.));
  vec3 warm = mix(vec3(1.42,.98,.58), vec3(1.16,1.1,.98), sunUp)*(1.-.5*cloud), sky = mix(vec3(.3,.31,.46), vec3(.36,.43,.53), sunUp)*(1.+.25*cloud);
  // the land's own colour, varied: big soft changes, then grain, then leaves over it
  float big = fb(p*.06+3.), mid2 = ns(p*.8), gr = ns(p*ppm*.23); alb *= mix(vec3(.84,.88,.96), vec3(1.16,1.08,.95), big)*(.86+.2*mid2+.12*gr);
  if (k.w > .02) { float b = dot(p, vec2(.8,-.6))+2.2*ns(p*.11), u = fract(b/2.2); alb *= mix(1., mix(.62,1.22,smoothstep(.02,.2,u)), k.w); }
  if (k.z > .02) { float q = smoothstep(.62,.8,ns(p*3.1)); alb = mix(alb, mix(vec3(.2,.17,.14),vec3(.55,.5,.42),h1(floor(p*3.1))), q*k.z*.7*fade(.4)); }
  if (k.y < .47) { vec2 q = p*.62, i = floor(q); float a = 9., b = 9.; for (int x=-1;x<2;x++) for (int y=-1;y<2;y++){ vec2 g = i+vec2(x,y); float d = length(g+vec2(h1(g),h1(g+31.))-q); if (d<a){b=a;a=d;} else if (d<b) b=d; } alb *= mix(1., .5, (1.-smoothstep(.03,.1,b-a))*(.5-k.y)*2.*fade(.6)); }
  if (sea > .5) { float kn = ns(p*3.6), k2 = ns(p*9.); alb = pow(alb, vec3(1.35))*mix(.5, 1.5, smoothstep(.25,.75,kn*.65+k2*.35)); }
  float damp = 1.-smoothstep(.02,.24,w0-lv); alb *= mix(1.,.62,max(damp,rain*.6));
  float gn = ns(p/(tuft*.9)+11.); vec3 gc = mix(g0*g0, g1*g1, clamp(gn*.55+pl*.55+.35*(gr-.5),0.,1.)); { vec4 lf = texture(tG, uvOf(p)); gc = mix(gc, lf.rgb*lf.rgb*mix(.5,1.5,clamp(gn*.55+pl*.5+.35*(gr-.5),0.,1.)), lf.a); } alb = mix(alb, gc, smoothstep(.04,.3,pl));
  vec3 col = alb*(warm*dif*lit*1.28 + sky*(.62+.5*n.z)*ao);
  if (damp > 0. && w0 > lv) { vec3 r = reflect(vec3(0,0,-1), n); col += warm*lit*.18*damp*pow(max(0.,dot(r,L)),12.); }
  // water: the bed seen through it, darker and bluer with depth; ripples that go the way the current goes; the sun on them; a pale edge where it laps
  float dep = lv-w0, ang = k.x, W = smoothstep(-.012,.03,dep);
  if (W > 0. ) { float sc = clamp(ppm/7., .35, 2.6), wv = water(p,h.zw,sc), wx = water(p+vec2(e*2.,0),h.zw,sc)-wv, wy = water(p+vec2(0,e*2.),h.zw,sc)-wv; vec2 g = vec2(wx,wy)*(.55+.9*wind)*(1.-.5*smoothstep(0.,.35,.35-dep)); vec3 wn = normalize(vec3(-g*1.5/(e*2.*sc), 1.));
    vec3 K = sea > .5 ? vec3(.62,.16,.1) : vec3(1.5,.92,.72); vec3 tr = exp(-dep*K*(sea > .5 ? 2.3 : 1.25)), dc = deep*deep;
    float ca = 0.; if (sunUp > .3 && dep < 5.) { vec2 q = p*(sea > .5 ? 1.5 : .9)+wn.xy*.8; float a = abs(ns(q+t*.22)-ns(q*1.31-t*.19+9.)); ca = pow(1.-min(1.,a*2.6),7.)*exp(-dep*.55)*lit*(sunUp-.2)*(1.-cloud); }
    vec3 bed = col*(1.+(sea > .5 ? 1.7 : .6)*ca), body = mix(dc, shoal*shoal*.5, .22+.3*wv)*(warm*.55*mix(.55,1.,lit)+sky*.9);
    vec3 wc = bed*tr + body*(1.-tr); wc += sky*vec3(.8,.95,1.1)*.16*smoothstep(-.1,.5,dot(wn.xy,vec2(-.6,.8)))*(1.-exp(-dep*3.));
    float gl = pow(max(0.,dot(normalize(vec3(wn.xy*2.2,1.)), normalize(L+vec3(0,0,1)))), 90.); wc += warm*gl*lit*(.75-.55*cloud)*(sea > .5 ? .35 : .8);
    float foam = (1.-sea)*smoothstep(.62,.8, ns(p*vec2(2.1)+vec2(t*.3,0.))+.28*sin(dep*26.-t*1.1)) * (1.-smoothstep(.02,.16+.1*wind,dep)); wc = mix(wc, vec3(.72,.76,.72)*(sky+warm*.5*lit), foam*(h.z*h.z+h.w*h.w > .01 ? .75 : .35));
    if (sea > .5) { float rm = (tuft > .5 ? 0. : 1.)*smoothstep(-.72,-.5,w0)*smoothstep(.5,.8,ns(p*.55+vec2(t*.05,0))+.35*sin(t*.42+p.y*.35)*(.2+wind)); wc = mix(wc, vec3(.93)*(sky+warm*.6), rm*.62*smoothstep(.09,.0,abs(ns(p*2.1-vec2(t*.4,0))+.35*ns(p*5.3)-.62))); }
    if (c.a > .5 && sea < .5 && pl > .05) wc = mix(wc, gc*(warm*lit+sky), smoothstep(.05,.2,pl)*.92);
    col = mix(col, wc, W); float l = length(h.zw); ang = W > .5 && l < .01 ? .5+(ns(p*.13)-.5)*.16 : ang; }
  // the open sea: the swell is real height here, so each long wave has a lit face and a dark back; small waves ride on it, some break, and light goes down
  // into the water in soft moving shafts
  if (open > .5) { float A = .32+1.15*wind, th = .5; vec2 d1 = vec2(cos(th),sin(th)), d2 = vec2(cos(th+.7),sin(th+.7));
#define SW(P) (A*(.55*sin(dot(P,d1)*.42-t*.95+2.2*ns(P*.05))+.3*sin(dot(P,d2)*.71-t*1.2+2.*ns(P*.09+4.))) + (.1+.22*wind)*(fb(P*.75-d1*t*.55)-.5)*2.2 + .05*(fb(P*2.6-d2*t*.8)-.5)*fade(.4))
    float s0 = SW(p), sx = SW((p+vec2(e*2.,0.))), sy = SW((p+vec2(0.,e*2.))); vec3 wn = normalize(vec3(-(sx-s0)/(e*2.), -(sy-s0)/(e*2.), 1.)); float face = dot(wn, L)/L.z;
    vec3 body = mix(deep*deep*1.15, shoal*shoal*.62, smoothstep(.0,1.,length(alb)*1.05)*.8+.16*smoothstep(-.4,.9,s0)); float shaft = smoothstep(.35,.85, ns(vec2(dot(p,vec2(-to.y,to.x))*.55, dot(p,to)*.07-t*.03)))*sunUp*(1.-cloud);
    col = body*(warm*.6*lit*clamp(face,.2,1.9) + sky*.95) * (1.+.45*shaft); col += sky*vec3(.6,.9,1.1)*.1*smoothstep(.02,.5,dot(wn.xy,-to));
    float sp = pow(max(0.,dot(normalize(vec3(wn.xy*1.3,1.)), normalize(L+vec3(0,0,1)))), 420.)*smoothstep(.0,.55,s0/A+.5*(ns(p*.13+t*.03)-.35)); col += warm*sp*lit*(.8-.6*cloud);
    float cap = smoothstep(.66,.8, fb(p*vec2(1.,1.)*1.5-d1*t*.5)+.26*(s0/A)*wind-.1*(1.-wind))*smoothstep(.2,.8,wind); col = mix(col, vec3(.86,.9,.88)*(sky+warm*.6*lit), cap*.8); ang = .5+(th+1.57+.5*(ns(p*.2)-.5))/6.2831853; }
  // low mist: it lies in the hollows and on the water and thins as the ground climbs
  float mi = mist*smoothstep(.34,.72, fb((p-vec2(t*.4,t*.1))*.075))*exp(-max(0.,w0-lv)*.75); col = mix(col, vec3(.6,.64,.68)*mix(vec3(1.2,.98,.8),vec3(1.),sunUp), mi*.72);
  // at the bottom of a deep sea: blue dark, and one pool of light that is ours, not the sea's; bits drift down through it
  if (under > .5) { vec2 z = (v-.5)*vec2(size.x/size.y,1.); z.y = z.y*.8-.02; float la = exp(-dot(z,z)*mix(13.,6.5,sunUp)); col = col*mix(vec3(.05,.12,.2), vec3(.92,1.12,1.14), la)*1.35; col += vec3(.004,.02,.035);
    for (int i=0;i<3;i++) { float k0 = float(i), s1 = 2.6+k0*1.7; vec2 q = p/s1+vec2(t*.05*(1.+k0*.4), t*.03)+k0*7.7, c0 = floor(q); vec2 m0 = vec2(h1(c0+k0*13.), h1(c0+17.+k0)); float dd = length(q-c0-.2-.6*m0)*s1*ppm; col += vec3(.5,.62,.62)*la*(1.-smoothstep(.6,1.9,dd))*step(.45,h1(c0+5.)); } }
  col = col/(col*.42+.72); o = vec4(sqrt(clamp(col,0.,1.)), fract(ang)); }`;
const LY = (p: Pack) => layer(p).toFixed(1);
const STROKE = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o; uniform sampler2D tS; uniform vec2 size, off, rot; uniform float sc, seed, fine; uniform sampler2D tH, tC, tK; uniform vec2 mid, org, sun; uniform float ppm, span, level, sunUp, packed, tile, sea, cloud;
${NOISE}
${GL_PACKS}
// one surface at two sizes, the second turned, so that no repeat shows: its slope on the ground in x and y, its tone in z
vec3 lay(vec2 p, float l){ vec4 a = pk(p/tile, l); mat2 R = mat2(.80,.60,-.60,.80); vec4 b = pk(R*p/(tile*2.9)+.37, l); return vec3(a.xy+.6*b.xy*R, a.z+.6*b.z); }
// one coat: strokes on a square lattice fixed to the ground; where two cross, the one whose number is higher lies on top
void coat(inout vec3 col, vec2 X, float G, float len, float wid, float keep, float jit, float sd){ vec2 i = floor(X/G); float top = -1.; vec3 best = col; float ba = 0.;
  for (int a=-1;a<=1;a++) for (int b=-1;b<=1;b++){ vec2 g = i+vec2(a,b), q = g+sd*37.; float r = h1(q); if (r > keep) continue; vec2 m = (g+vec2(h1(q+11.),h1(q+23.)))*G, uv = (m-off)*sc/size; uv.y = 1.-uv.y;
    if (uv.x < -.02 || uv.y < -.02 || uv.x > 1.02 || uv.y > 1.02) continue; vec4 s = texture(tS, clamp(uv,.001,.999)); float an = (s.a-.5)*6.2831853+(h1(q+5.)-.5)*.55; vec2 d = X-m, e = vec2(cos(an),sin(an)); e = vec2(e.x*rot.x+e.y*rot.y, e.x*rot.y-e.y*rot.x);
    float l = len*(.65+.7*h1(q+7.)), x = clamp(dot(d,e),-l*.5,l*.5), D = length(d-e*x)-wid*.5*(1.-.35*abs(x)/l); float A = 1.-smoothstep(-.45,.45,D*sc); if (A < .01) continue; float pr = h1(q+3.); if (pr > top) { top = pr; best = s.rgb*(1.+(h1(q+13.)-.5)*jit); ba = A; } }
  col = mix(col, best, ba); }
void main(){ vec2 X = vec2(v.x,1.-v.y)*size/sc+off; vec3 col = texture(tS, v).rgb; coat(col, X, 8.*fine, 13.*fine, 4.2*fine, .86, .1, 1.+seed); coat(col, X, 5.5*fine, 8.*fine, max(1.5,2.1*fine), .5, .22, 2.+seed);
  // the close surfaces of the ground (textures/packs.ts), lit by the scene's own sun: sand and its ripples, cracked mud, dry litter, low green cover, bedded stone. Under water they fade with depth
  if (packed > .5) { vec2 s = (v-.5)*size/ppm; s.y = -s.y; vec2 p = mid+vec2(s.x*rot.x+s.y*rot.y, s.x*rot.y-s.y*rot.x), u = (p-org)/span; vec4 h = texture(tH,u), c = texture(tC,u), k = texture(tK,u); float dep = level-h.y, land = 1.-smoothstep(-.02,.05,dep), see = mix(land, 1., sea)*1. + (1.-sea)*(1.-land)*.45*exp(-max(dep,0.)*1.6);
    float n = fb(p*.35+9.), grn = smoothstep(.30,.62,c.a+(n-.5)*.35), lit = smoothstep(.02,.20,c.a+(n-.5)*.16)*(1.-grn), rk = smoothstep(.25,.7,k.w), cr = smoothstep(.49,.36,k.y)*(1.-rk), rip = smoothstep(.56,.80,k.y)*(1.-smoothstep(.04,.16,c.a))*smoothstep(.35,.6,fb(p*.16+31.))*.75;
    float a = (floor(k.x*8.+.5)/8.-.5)*6.2831853+1.5707963; mat2 R = mat2(cos(a),-sin(a),sin(a),cos(a)); vec3 g = lay(p, ${LY('ash')})*vec3(.8,.8,.7); if (rip > .01) { vec4 q = pk(R*p/tile, ${LY('sand')}); g = mix(g, vec3(q.xy*R, q.z), rip); } if (cr > .01) g = mix(g, lay(p, ${LY('earth')})*vec3(.8,.8,.75), cr);
    if (lit > .01) g = mix(g, lay(p, ${LY('litter')}), lit*(1.-rk)*.85); if (rk > .01) g = mix(g, lay(p, ${LY('rock')})*1.2, rk); if (grn > .01) g = mix(g, lay(p, ${LY('green')})*vec3(1.1,1.1,1.35), grn);
    vec3 lf = lay(p, ${LY('green')}); vec2 bend = (lf.xy*9.+(vec2(ns(p*ppm*.045),ns(p*ppm*.045+9.))-.5)*9.)*mix(.5,1.,smoothstep(0.,.05,c.a))*(packed>1.5?.6:1.); float gloss = land*(1.-smoothstep(.10,.17,max(c.r,max(c.g,c.b)))*(1.-smoothstep(-.01,.04,c.b-c.r))); if (packed<1.5) bend *= 1.-.8*gloss; bend = vec2(bend.x*rot.x+bend.y*rot.y, -(bend.x*rot.y-bend.y*rot.x)*-1.)/size; vec2 e1 = 1.1/size; vec3 was = (texture(tS, v+bend).rgb*2.+texture(tS, v+bend+e1).rgb+texture(tS, v+bend-e1).rgb+texture(tS, v+bend+vec2(e1.x,-e1.y)).rgb+texture(tS, v+bend+vec2(-e1.x,e1.y)).rgb)/6.; { float wl = dot(was,vec3(.3,.55,.15)), lime = smoothstep(.04,.30,was.g-was.b)*smoothstep(0.,.05,was.g-was.r)*land; was = mix(was, wl*vec3(.86,1.0,.62), .62*lime)*(1.-.10*lime); float yel = smoothstep(.24,.44,min(was.r,was.g)-was.b)*smoothstep(-.06,0.,was.g-was.r)*land; was = mix(was, wl*vec3(.98,1.0,.66), .7*yel)*(1.-.12*yel); } see *= smoothstep(.10,.34,dot(was,vec3(.33)))*(packed<1.5?1.-gloss:1.); col = mix(col, was, .74*land*(1.-.35*sea)*1.2); col = mix(col, was, packed>1.5 ? .78 : .5*(1.-land)*(1.-sea)); if (packed>1.5) see = .6;   // (the strokes stay where one ground meets another: they soften the edge)
    vec2 to = -normalize(sun+1e-4); float lam = dot(g.xy, to)*mix(.80,.55,sunUp)*(1.-.5*cloud); col *= max(vec3(.25), 1.+see*(g.z*vec3(.66,.64,.60)+lam*vec3(1.05,1.,.9))); }
  o = vec4(col,1.); }`;

interface Baked { L: Lay; x: number; y: number; span: number; tex: WebGLTexture[] }
interface Chip { dressed?: boolean; cv: HTMLCanvasElement; gl: WebGL2RenderingContext; shade: WebGLProgram; stroke: WebGLProgram; fb: WebGLFramebuffer; ft: WebGLTexture; fw: number; fh: number; soft: boolean; kept: Baked[]; at: Map<string, WebGLUniformLocation | null> }
let chip: Chip | null | undefined;
function start(): Chip | null { if (chip !== undefined) return chip; chip = null; try { if (/[?&]ground=plain/.test(location.hash)) return null; const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return null; const soft = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));   // (needed to make the smaller copies of the heights)
    const make = (fs: string) => { const p = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'program'); return p; };
    const shade = make(SHADE), stroke = make(STROKE); packsFor(gl, stroke); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    cv.addEventListener('webglcontextlost', () => { chip = null; });
    chip = { cv, gl, shade, stroke, fb: gl.createFramebuffer()!, ft: gl.createTexture()!, fw: 0, fh: 0, soft, kept: [], at: new Map() }; } catch (e) { console.warn('the lit ground could not start; the plain one is drawn', e); chip = null; } return chip; }
export const lit = () => !!start();

interface Job { L: Lay; x: number; y: number; span: number; run(ms: number): Baked | null }
function bake(K: Chip, L: Lay, x: number, y: number, span: number): Job { let row = 0; const { gl } = K, P = palOf(L), C = Object.fromEntries(Object.entries(P).filter(e => e[1][0] === '#').map(e => [e[0], rgb(e[1])])) as Cols;
  const h = new Float32Array(N * N * 4), c = new Uint8Array(N * N * 4), k = new Uint8Array(N * N * 4), lf = new Uint8Array(N * N * 4), st = span / N, fin = (a: number) => { const u = a / TAU + 0.5; return Math.round((u - Math.floor(u)) * 255); };
  const run = (ms: number): Baked | null => { const t0 = performance.now(); for (; row < N; row++) { if (performance.now() - t0 > ms) return null; const j = row; for (let i = 0; i < N; i++) { const g = groundAt(L, C, x + (i + 0.5) * st, y + (j + 0.5) * st), o = (j * N + i) * 4; h[o] = g.w + g.hill; h[o + 1] = g.w; h[o + 2] = g.fx; h[o + 3] = g.fy;
    for (let q = 0; q < 3; q++) c[o + q] = Math.max(0, Math.min(255, g.c[q])); c[o + 3] = 255 * Math.max(0, Math.min(1, g.plants)); k[o] = fin(g.ang); k[o + 1] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, g.rip))); k[o + 2] = 255 * Math.min(1, g.stone); k[o + 3] = 255 * g.rock; for (let q = 0; q < 3; q++) lf[o + q] = g.leaf[q]; lf[o + 3] = 255 * g.lw; } }
  // where one ground meets another the strokes follow the edge, as a painter's would (they had crossed it, all lying flat, and a pool of tar had a saw-toothed rim)
  { const v = new Float32Array(N * N); for (let o = 0; o < N * N; o++) { const a = c[o * 4 + 3] / 255, u = 0.8 * sm(0.25, 0.75, a); v[o] = (0.4 * c[o * 4] + 0.5 * c[o * 4 + 1] + 0.1 * c[o * 4 + 2]) / 255 * (1 - 0.5 * u) + 0.25 * u + (h[o * 4 + 1] < 0 && L.scene.land !== 'sea' ? 0.3 : 0); }
    const gx = new Float32Array(N * N), gy = new Float32Array(N * N); for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const o = j * N + i; let X = 0, Y = 0; for (let q = -2; q <= 2; q++) { const w = 3 - Math.abs(q); X += w * (v[o + q * N + 2] + v[o + q * N + 1] - v[o + q * N - 1] - v[o + q * N - 2]); Y += w * (v[o + 2 * N + q] + v[o + N + q] - v[o - N + q] - v[o - 2 * N + q]); } gx[o] = X / 18; gy[o] = Y / 18; }
    for (let o = 0; o < N * N; o++) { const m = Math.hypot(gx[o], gy[o]), e = sm(0.045, 0.13, m); if (e <= 0) continue; const was = (k[o * 4] / 255 - 0.5) * TAU; let tx = -gy[o] / m, ty = gx[o] / m; if (tx * Math.cos(was) + ty * Math.sin(was) < 0) { tx = -tx; ty = -ty; } k[o * 4] = fin(Math.atan2(lerp(Math.sin(was), ty, e), lerp(Math.cos(was), tx, e))); } }
  const tex = [h, c, k, lf].map((d, q) => { const T = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, T); if (q) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d as Uint8Array); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, d as Float32Array);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, q || !K.soft ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (!q && K.soft) gl.generateMipmap(gl.TEXTURE_2D); return T; });
  // the shadows of trees and logs, drawn once with the land and softened by a second, smaller drawing
  { const m = N * 4, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = m; b.width = b.height = m / 2; const q = a.getContext('2d')!, z = b.getContext('2d')!, pp = m / span; q.fillStyle = '#000'; q.fillRect(0, 0, m, m); q.fillStyle = q.strokeStyle = '#fff'; still(q, L, p => [(p[0] - x) * pp, (p[1] - y) * pp], pp, [0, 0, m, m]); z.imageSmoothingQuality = 'high'; z.drawImage(a, 0, 0, m / 2, m / 2);
    const T = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, T); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); tex.push(T); }
  return { L, x, y, span, tex }; }; return { L, x, y, span, run }; }
let job: Job | null = null, last = '', lastAt = 0, cost = 0;

/** the lit ground for a view, at a moment; null where it cannot be drawn */
export function litGround(L: Lay, v: View, M: Mood | null, t: number, exact = false): HTMLCanvasElement | null { const K = start(); if (!K || K.gl.isContextLost()) return null; const { gl, cv } = K;
  const now = performance.now(), key = [L.scene.id, v.w, v.h, v.dpr, v.ppm, v.cx, v.cy].join();
  const r = Math.hypot(v.w, v.h) / 2 / v.ppm, holds = (b: { L: Lay; x: number; y: number; span: number }, m: number) => b.L === L && b.span <= r * 7 && v.cx - r * m >= b.x && v.cx + r * m <= b.x + b.span && v.cy - r * m >= b.y && v.cy + r * m <= b.y + b.span;
  const keep = (b: Baked) => { K.kept.unshift(b); for (const o of K.kept.splice(4)) o.tex.forEach(T => gl.deleteTexture(T)); return b; }, step = 2 ** (Math.ceil(Math.log2(r * 2.6) * 3) / 3), nib = step / 10, wx = Math.round((v.cx - step / 2) / nib) * nib, wy = Math.round((v.cy - step / 2) / nib) * nib, mine = (b: { L: Lay; x: number; y: number; span: number }) => b.L === L && b.span === step && b.x === wx && b.y === wy, plan = () => bake(K, L, wx, wy, step);   // (a view has one window, always the same one, so the same view is the same picture)
  // the land round the view: worked out whole the first time, and after that a little each frame, ahead of the hand that drags it
  let B = exact ? K.kept.find(mine) : K.kept.find(b => holds(b, 1)); const near = K.kept.find(b => b.L === L); if (!B && (exact || !near)) { B = keep(plan().run(1e9)!); job = null; }
  if (!exact && (!B || !holds(B, 1.12))) { if (!K.kept.some(b => holds(b, 1.12))) { if (!job || !holds(job, 1)) job = plan(); const done = job.run(7); if (done) { B = keep(done); job = null; last = ''; } } } B ||= near!;
  // the ground is painted again twelve times a second (the animals move at thirty), at once when the view moves, and less often on a slow device
  if (!exact && key === last && now - lastAt < Math.max(80, cost * 7) && held?.width === cv.width && held.height === cv.height) return held; last = exact ? '' : key; lastAt = now;
  const q = Math.min(1.5, v.dpr), W = Math.round(v.w * q), H = Math.round(v.h * q), fw = Math.max(8, Math.round(v.w * 0.8)), fh = Math.max(8, Math.round(v.h * 0.8)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, K.ft); if (K.fw !== fw || K.fh !== fh) { K.fw = fw; K.fh = fh; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, K.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, K.ft, 0);
  const u = (p: WebGLProgram, n: string) => { const key = (p === K.shade ? 'a' : 'b') + n; if (!K.at.has(key)) K.at.set(key, gl.getUniformLocation(p, n)); return K.at.get(key)!; }, P = palOf(L), v3 = (h: string) => rgb(h).map(z => z / 255) as [number, number, number], land = L.scene.land || 'sand';
  gl.viewport(0, 0, fw, fh); gl.useProgram(K.shade); const s = K.shade; B.tex.forEach((T, i) => { const w = [0, 1, 2, 5, 4][i]; gl.activeTexture(gl.TEXTURE0 + w); gl.bindTexture(gl.TEXTURE_2D, T); gl.uniform1i(u(s, ['tH', 'tC', 'tK', 'tG', 'tT'][i]), w); });
  const f1 = (n: string, x: number) => gl.uniform1f(u(s, n), x), f2 = (n: string, x: number, y: number) => gl.uniform2f(u(s, n), x, y);
  f2('size', v.w, v.h); f2('mid', v.cx, v.cy); f2('rot', Math.cos(v.rot), Math.sin(v.rot)); f2('org', B.x, B.y); f1('span', B.span); f1('ppm', v.ppm); f1('t', t % 3600); f1('level', (M ? M.flood : 0) * 0.36); f1('sunUp', M ? M.sun : 0.6); f1('cloud', M ? M.cloud : 0); f1('wind', M ? M.wind : 0.2); f1('rain', M ? M.rain : 0); f1('mist', M ? M.mist : 0);
  f1('tuft', land === 'reef' ? 0.42 : land === 'shoals' ? 0.9 : land === 'platform' ? 0.6 : land === 'dunes' ? 0.55 : land === 'plain' ? 0.7 : land === 'swamp' ? 0.8 : land === 'sand' ? 2 : 1.7); f1('still', 0); f1('sea', land === 'reef' || land === 'shoals' ? 1 : 0); f1('open', land === 'sea' ? 1 : 0); f1('under', land === 'floor' ? 1 : 0); f2('sun', L.sun[0], L.sun[1]); for (const [n, h] of [['g0', P.green], ['g1', P.green2], ['deep', P.deep], ['shoal', P.shoal]] as [string, string][]) gl.uniform3f(u(s, n), ...v3(h));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // the strokes: fixed to the ground at a few set scales, √2 apart, so they stay put as the picture is dragged
  const lv = Math.round(Math.log2(v.ppm) * 2), lp = 2 ** (lv / 2), sc = v.ppm / lp, cr = Math.cos(v.rot), sr = Math.sin(v.rot), ox = (v.cx * cr + v.cy * sr) * lp - v.w / 2 / sc, oy = (v.cx * sr - v.cy * cr) * lp - v.h / 2 / sc, wrap = 5.5 * 8 * 4096, m = (z: number) => z - Math.floor(z / wrap) * wrap;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(K.stroke); const z = K.stroke; gl.uniform1i(u(z, 'tS'), 3); { const on = packsOn(gl); if (on && !K.dressed) { K.dressed = true; last = ''; } gl.uniform1f(u(z, 'packed'), on && land !== 'sea' && land !== 'floor' ? land === 'reef' || land === 'shoals' ? 2 : 1 : 0); ['tH', 'tC', 'tK'].forEach((n, i) => gl.uniform1i(u(z, n), i)); gl.uniform2f(u(z, 'mid'), v.cx, v.cy); gl.uniform2f(u(z, 'org'), B.x, B.y); gl.uniform2f(u(z, 'sun'), L.sun[0], L.sun[1]); for (const [n, x] of [['ppm', v.ppm], ['span', B.span], ['level', (M ? M.flood : 0) * 0.36], ['sunUp', M ? M.sun : 0.6], ['cloud', M ? M.cloud : 0], ['sea', land === 'reef' || land === 'shoals' ? 1 : 0], ['tile', 190 / lp]] as [string, number][]) gl.uniform1f(u(z, n), x); } gl.uniform2f(u(z, 'size'), v.w, v.h); gl.uniform2f(u(z, 'off'), m(ox), m(oy)); gl.uniform2f(u(z, 'rot'), cr, sr); gl.uniform1f(u(z, 'sc'), sc); gl.uniform1f(u(z, 'fine'), land === 'reef' ? 0.62 : land === 'floor' || land === 'platform' || land === 'shoals' ? 0.72 : 0.88); gl.uniform1f(u(z, 'seed'), ((lv % 7) + 7) % 7 * 3); gl.drawArrays(gl.TRIANGLES, 0, 3); if (n++ % 40 === 1) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); cost = performance.now() - now; } if (exact) return cv;
  held ||= document.createElement('canvas'); if (held.width !== W || held.height !== H) { held.width = W; held.height = H; } const g = held.getContext('2d', { alpha: false })!; g.drawImage(cv, 0, 0); cost = Math.max(cost * 0.97, performance.now() - now); return held; }   // (now and then it waits for the chip, to know how long a painting takes)
// (between paintings it is shown from a plain copy: to fetch it off the graphics chip every frame is slow on some devices)
onPacks(() => { last = ''; lastAt = 0; }); let held: HTMLCanvasElement | null = null; const one = new Uint8Array(4); let n = 0;
