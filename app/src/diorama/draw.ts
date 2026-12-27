// How a diorama is drawn: the manner. Evan's pick (20 Dec 2026; the reference and his words are in his design book under Style E):
// “Something about this art style speaks to me” · “A path to a pixel feel but enough accuracy to make it useful for certain view
// options.” The picture he sent is an aerial of a few long-necked dinosaurs in grass cut by deep blue water: the ground is thousands
// of short strokes in two or three colours, the animals are small in a lot of open space, and the only bright colour is on them.
//
// So, here: the ground is a true plan (one scale; turned when the scene asks, with an arrow for north) filled with short strokes of one size on the screen, like pixels: a
// stroke's colour and direction come from what the scene says lies under it (scene.ts `at`): sand in three tones, ripples lying
// across the current near the water and on the bars, red sandstone showing on the west bank, pebbles on the east, a broken fringe of
// low plants at the water's edge, deep blue water with pale flecks that drift the way the rocks say the river ran. Trees and animals
// stand up the page (figures.ts), with their shadows on the plan. The colours are chosen for the picture; the page says no colour
// here is known. No chance: a stroke's place comes from `hash` of its cell, so the same view is the same picture.
//
// The ground is drawn once into tiles (256 px squares at a few fixed scales, √2 apart) and kept; a frame lays the tiles down, then
// draws what moves. A moving picture makes the tiles it lacks a few at a time; a still one (`all`) makes them at once.
import { loadPacks, onPacks, packsIn } from '../textures/packs';
import { filled } from './leaves';
import { paintSide, seenSide } from './side';
import { drawnAs } from '../creatures';
import { carcass } from '../creatures/carcass';
import { pose, hash, type Lay, type Walk, type Pose } from './scene';
import { SAND, palOf, vn, ground, standing, snagOf, boulder, ORDER, type Pal, nest, burrow, dome, leafy, SUN, uneven, lightAt, depth, HIPS } from './lands';
import { canPaint } from '../creatures/body/paint';
import { landUnder, litGround } from './terrain';
import { mood, gust, lightNow, onGround, overAll, misty, cloudSoon, hazeGone, seaLight, type Mood } from './weather';
import { beat, busy } from './room';
import { solids, inTheRound, solidShadeOf, type Lying } from './bodies';
import { figure, shadow, spot, planOf, cutOf, posed, hurry, boxOf, stands, UP, ACCENT, type Fig } from './figures';

// CSS pixels; pixels a metre; the scene's point at the screen's middle; and `rot`, how far north is turned clockwise from straight up
// the page, in radians. A scene whose river runs north is turned (`turn_deg`), so animals walking along it are seen from the side, not
// end on; the plan stays a plan (one scale, square), and the page's arrow shows where north is.
export interface View { w: number; h: number; dpr: number; ppm: number; cx: number; cy: number; rot: number; /** as fine as this screen can be, where a moving picture is painted a little softer than that */ fine?: number }
// (`under`: where a moving picture lays its land, on a canvas of its own below this one, and the light over both; a still picture has everything on the one canvas)
export interface Opts { picked: string | null; names: boolean; all?: boolean; under?: { land: HTMLElement; light: HTMLElement; over: HTMLElement }; /** solid land by itself, for a check: everything stands and parts as it does when the animals are there, and they are left out */ bare?: boolean }
export const FPS = 30;   // how often a moving picture is drawn again
export { UP };

export const toScreen = (v: View, x: number, y: number): [number, number] => { const dx = (x - v.cx) * v.ppm, dy = (y - v.cy) * v.ppm, c = Math.cos(v.rot), s = Math.sin(v.rot); return [v.w / 2 + dx * c + dy * s, v.h / 2 + dx * s - dy * c]; };
export const toScene = (v: View, sx: number, sy: number): [number, number] => { const X = (sx - v.w / 2) / v.ppm, Y = (sy - v.h / 2) / v.ppm, c = Math.cos(v.rot), s = Math.sin(v.rot); return [v.cx + X * c + Y * s, v.cy + X * s - Y * c]; };

// The colours: sand, water, plants. Matte and few; the bright one (figures.ts ACCENT) is kept for the animals.
// Each land has its own (lands.ts).
const TILE = 256, CELL = 6, PAD = 14, TAU = Math.PI * 2;

interface Kept { cv: HTMLCanvasElement; use: number }
const tiles = new Map<string, Kept>(); let tilesOf: Lay | null = null, tick = 0;
const levelOf = (ppm: number) => Math.round(Math.log2(ppm) * 2), ppmOf = (lv: number) => 2 ** (lv / 2);

// One tile of the ground at one of the fixed scales: flat grounds first, then the strokes, one colour at a time.
/** an animal in the water: how deep it stands there (metres), and that as a part of its legs, for the drawings that have no body in the round */
const wading = (L: Lay, w: Walk, p: Pose, walks: boolean) => { const d = w.minds && walks && !p.dead ? depth(L, p.x, p.y) : 0; return { wade: d, ford: Math.min(1.2, d / (0.5 * HIPS * w.c.len_m)) }; };
function makeTile(L: Lay, lv: number, ix: number, iy: number, dpr: number, rot: number): HTMLCanvasElement {
  const PAL = palOf(L), ppm = ppmOf(lv), cv = document.createElement('canvas'); cv.width = cv.height = Math.round(TILE * dpr);
  const c = cv.getContext('2d')!; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const X0 = ix * TILE, Y0 = iy * TILE, cr = Math.cos(rot), sr = Math.sin(rot);   // the tile's corner in this scale's own pixels: X across the page, Y down it, the plan turned by `rot`
  const path = (pts: number[][]) => { c.beginPath(); pts.forEach((p, i) => { const x = (p[0] * cr + p[1] * sr) * ppm - X0, y = (p[0] * sr - p[1] * cr) * ppm - Y0; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
  c.fillStyle = PAL.sand; c.fillRect(0, 0, TILE, TILE);
  path([...L.west, ...L.east.slice().reverse()]); c.fillStyle = PAL.deep; c.fill();
  for (const b of [L.bank, L.bar]) if (b.length) { path(b); c.fillStyle = PAL === SAND ? PAL.sand : PAL.tan; c.fill(); }
  for (const b of L.pools) { path(b); c.fillStyle = PAL.deep; c.fill(); }
  if (L.reefs.length) { c.fillStyle = PAL.deep; c.fillRect(0, 0, TILE, TILE); for (const b of L.reefs) { path(b); c.lineJoin = 'round'; for (const [m, col] of [[11, PAL.water2], [6.2, PAL.shallow], [2.6, PAL.shoal]] as [number, string][]) for (let q = 3; q >= -3; q--) { c.globalAlpha = 0.3; c.strokeStyle = col; c.lineWidth = Math.max(0.5, m * (1 + q * 0.13)) * 2 * ppm; c.stroke(); } c.globalAlpha = 1; c.fillStyle = PAL.sand; c.fill(); } }
  // (the island's upstream end, where the scene puts its gravel)
  let bcx = 0, bcy = 0, blen = 1; if (L.bank.length) { for (const p of L.bank) { bcx += p[0]; bcy += p[1]; } bcx /= L.bank.length; bcy /= L.bank.length; blen = Math.max(...L.bank.map(p => Math.hypot(p[0] - bcx, p[1] - bcy))); }
  const B: Record<string, number[]> = {}, put = (col: string, x: number, y: number, a: number, len: number) => { const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2; (B[col] ||= []).push(x - dx, y - dy, x + dx, y + dy); };
  const g0 = Math.floor((X0 - PAD) / CELL), g1 = Math.floor((X0 + TILE + PAD) / CELL), h0 = Math.floor((Y0 - PAD) / CELL), h1 = Math.floor((Y0 + TILE + PAD) / CELL), sd = lv * 16;
  for (let gy = h0; gy <= h1; gy++) for (let gx = g0; gx <= g1; gx++) for (let k = 0; k < 2; k++) {
    const X = (gx + hash(gx, gy, sd + k)) * CELL, Y = (gy + hash(gx, gy, sd + k + 2)) * CELL, x = (X * cr + Y * sr) / ppm, y = (X * sr - Y * cr) / ppm, s = L.at(x, y), r = hash(gx, gy, sd + k + 4), q = hash(gx, gy, sd + k + 6), sx = X - X0, sy = Y - Y0;
    const flow = Math.atan2(s.fx * sr - s.fy * cr, s.fx * cr + s.fy * sr);   // the current's direction on the screen
    if (PAL !== SAND) { ground(L, PAL, { x, y, X: sx, Y: sy, s, r, q, k, gx, gy, sd, ppm, flow, turn: a => Math.atan2(Math.cos(a) * sr - Math.sin(a) * cr, Math.cos(a) * cr + Math.sin(a) * sr), put }); continue; }
    const turn = (a: number) => Math.atan2(Math.cos(a) * sr - Math.sin(a) * cr, Math.cos(a) * cr + Math.sin(a) * sr);
    // the water shows its depth: a pale shelf along the shore, wide here and narrow there, and sandbars under the surface, long in the current
    if (s.k === 'water' && k === 0) { const d = -s.shore, shelf = 2 + 11 * vn(x / 24 + 3, y / 24 + 8, 121), al = x * s.fx + y * s.fy, ac = x * s.fy - y * s.fx, under = vn(al / 34 + 60, ac / 8 + 60, 123), pale = Math.max(1 - d / shelf, (under - 0.6) * 3.4);
      if (pale > 0 && r < 0.25 + pale) { put(pale > 0.62 + 0.3 * (q - 0.5) ? PAL.shoal : PAL.shallow, sx, sy, flow + (q - 0.5) * 0.4, 7 + 7 * q); continue; } }
    if (s.k === 'water') { const rim = s.shore > -7;
      if (k === 0) { if (r < (rim ? 0.62 : 0.36)) put(rim && q < 0.6 ? PAL.shallow : PAL.water2, sx, sy, flow + (q - 0.5) * 0.5, 7 + 5 * r * 2); }
      else if (r < (s.shore > -4 ? 0.14 : 0.05)) put(PAL.fleck, sx, sy, flow + (q - 0.5) * 0.9, 2.2 + 3 * q);
      continue; }
    // low leafy plants at the water's edge, in a thin broken fringe: each a small rosette of leaves seen from above (never blades in a row: there was no grass)
    const f = 0.62 * vn(x / 13 + 31, y / 13 + 17, 5) + 0.38 * vn(x / 3.6 + 5, y / 3.6 + 11, 7);
    if (k === 0 && f > 0.5 && s.shore < 0.6 + 13 * (f - 0.5) && r < Math.min(0.92, 8 / ppm)) { const n = 5 + Math.floor(q * 3), a0 = q * TAU, l = 4.2 + 2.6 * r * 2;
      for (let j = 0; j < n; j++) { const a = a0 + j * TAU / n + (hash(gx + j, gy, sd + 8) - 0.5) * 0.5; put(j % 3 ? PAL.green : PAL.green2, sx + Math.cos(a) * l * 0.55, sy + Math.sin(a) * l * 0.55, a, l); } continue; }
    // a dry flood channel: a damp, darker floor with ripples lying across the way the water ran, gravel along its middle, a cut edge in shade
    const sw = L.swales.length ? L.swale(x, y) : null;
    if (sw) { const f = Math.atan2(sw.fx * sr - sw.fy * cr, sw.fx * cr + sw.fy * sr), rip = vn((x * sw.fx + y * sw.fy) / 1.1 + 70, (x * sw.fy - y * sw.fx) / 7 + 70, 127);
      if (sw.u > 0.86) { put(q < 0.6 ? PAL.sand3 : PAL.wet, sx, sy, f + (q - 0.5) * 0.3, 7 + 4 * q); continue; }
      if (k === 1 && sw.u < 0.4 && r < 0.3) { put(PAL.pebble, sx, sy, 0, 0.7 + 1.3 * q); continue; }
      put(rip > 0.6 ? PAL.sand1 : rip < 0.36 ? PAL.wet : PAL.sand3, sx, sy, f + Math.PI / 2 + (q - 0.5) * 0.25, 7 + 4 * q); continue; }
    const over = L.surface(x, y);
    // red sandstone laid bare: level beds seen edge on as bands, each with a pale lip and a dark step below it, and joints across them
    if (over === 'rock') { const bed = (x * 0.8 - y * 0.6 + 2.6 * vn(x / 9, y / 9, 131)) / 2.4, u = bed - Math.floor(bed), a = turn(Math.atan2(0.8, 0.6) + (vn(x / 9, y / 9, 133) - 0.5) * 0.7) + (q - 0.5) * 0.12, sand = vn(x / 5 + 2, y / 5 + 6, 135) > 0.64;
      if (sand) { put(q < 0.5 ? PAL.sand1 : PAL.sand2, sx, sy, a, 6 + 4 * q); continue; }
      put(u < 0.16 ? PAL.rust2 : u < 0.36 ? PAL.rust3 : r < 0.12 ? PAL.rust2 : PAL.rust, sx, sy, a, 7 + 5 * q); continue; }
    if (over === 'gravel' && r < 0.66) { put(q < 0.45 ? PAL.pebble : q < 0.7 ? PAL.wet : PAL.sand2, sx, sy, 0, 0.8 + 2 * q); continue; }
    // the shore's own history: long low ridges that follow the water's edge, one for each time the river moved
    if (s.shore > 7 && s.shore < 60 && !(k === 1 && r < 0.14)) { const lines = (s.shore + 5 * vn(x / 26, y / 26, 137)) / 6.5, u = lines - Math.floor(lines); if (u < 0.2 && r < 0.72) { put(PAL.sand3, sx, sy, flow + (q - 0.5) * 0.3, 8 + 5 * q); continue; } if (u > 0.2 && u < 0.42 && r < 0.72) { put(PAL.sand2, sx, sy, flow + (q - 0.5) * 0.3, 8 + 5 * q); continue; } }
    const bars = s.k === 'sandbank' || s.k === 'bar', near = s.shore < 7 || bars, along = x * s.fx + y * s.fy, across = x * s.fy - y * s.fx;
    const a = near ? flow + Math.PI / 2 + (q - 0.5) * 0.3 : (vn(x / 60, y / 60, 9) - 0.5) * 2.2 + (q - 0.5) * 0.7;
    // pebbles: on the east shore and the bar, and at the island's upstream end
    const gravel = s.k === 'sandbank' && ((x - bcx) * s.fx + (y - bcy) * s.fy) < -0.3 * blen;
    if (k === 1 && r < (gravel ? 0.3 : 0.14) && ((s.k === 'east' || s.k === 'bar') && vn(x / 16 + 3, y / 16 + 9, 19) > 0.56 || gravel)) { put(PAL.pebble, sx, sy, 0, 0.6 + q); continue; }
    if (s.k === 'west' && r < 0.6 && vn(x / 28 + 7, y / 28 + 3, 17) > 0.6) { put(PAL.rust, sx, sy, a, 7 + 4 * q); continue; }
    if (s.shore < 2 + 2.6 * vn(x / 9, y / 9, 13)) { put(PAL.wet, sx, sy, a, 7 + 4 * q); continue; }
    const v = near ? 0.5 + (bars ? 1.1 : 0.7) * (vn(along / 1.7 + 40, across / 9 + 40, 29) - 0.5) + (r - 0.5) * 0.4 : vn(x / 34, y / 34, 11) + (r - 0.5) * 0.55;
    put(v < 0.37 ? PAL.sand3 : v > 0.62 ? PAL.sand2 : PAL.sand1, sx, sy, a, 7 + 4 * q);
  }
  c.lineCap = 'round';
  for (const [col, w] of PAL === SAND ? [[PAL.water2, 1.6], [PAL.shallow, 1.6], [PAL.shoal, 1.6], [PAL.fleck, 1.3], [PAL.sand3, 2], [PAL.sand1, 2], [PAL.sand2, 2], [PAL.wet, 2], [PAL.rust, 2], [PAL.rust2, 2], [PAL.rust3, 2], [PAL.pebble, 2.2], [PAL.green, 1.9], [PAL.green2, 1.7]] as [string, number][] : ORDER(PAL)) {
    const a = B[col]; if (!a) continue; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < a.length; i += 4) { c.moveTo(a[i], a[i + 1]); c.lineTo(a[i + 2], a[i + 3]); } c.stroke(); }
  // the lie of the land: shade where the ground turns from the sun or stands in a dune's or a hill's shadow, light where it faces it. Worked out on a coarse
  // grid a cell wider than the tile, and laid over it smoothly (so two tiles meet without a seam)
  if (uneven(L)) { const st = 4, n = TILE / st + 2, m = document.createElement('canvas'); m.width = m.height = n; const g = m.getContext('2d')!, im = g.createImageData(n, n), top = Math.max(0, ...L.hills.map(q => q[3])) + (L.dune ? L.dune.tall : 0), reach = top * Math.hypot(L.sun[0], L.sun[1]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = X0 + (i - 0.5) * st, Y = Y0 + (j - 0.5) * st, x = (X * cr + Y * sr) / ppm, y = (X * sr - Y * cr) / ppm, wet = L.kind(x, y) === 'water', l = lightAt(L, x, y, reach), o = (j * n + i) * 4, dark = l < 1;
      im.data[o] = dark ? 46 : 255; im.data[o + 1] = dark ? 18 : 226; im.data[o + 2] = dark ? 52 : 176; im.data[o + 3] = 255 * (dark ? Math.min(0.6, (1 - l) * 0.66) : wet ? 0 : Math.min(0.34, (l - 1) * 0.5)); }
    g.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(m, -st, -st, n * st, n * st); }
  return cv;
}

// A tall conifer, standing up the page: a bare trunk that narrows upward and, from half way up, tiers of branches that get shorter
// towards the top (the trees here were probably relatives of monkey-puzzle trees: the brief says so and how sure). It is drawn in the
// ground's own manner, short strokes of a fixed size on the screen: the bark in strokes up the trunk, each tier's needles in strokes
// that run out from the trunk, darker underneath and lighter on the side the light comes from, with a ragged edge of branch ends.
// Nothing here is a smooth shape. The strokes are tied to the tree, so they stay put as the picture moves; their number goes by the
// tree's size on the screen in steps of √2, as the ground's tiles do.
function tree(c: CanvasRenderingContext2D, PAL: Pal, v: View, x: number, y: number, tall: number, crown: number, seed: number) {
  const [bx, by] = toScreen(v, x, y), H = tall * v.ppm * UP, R = crown / 2 * v.ppm, N = 7, tw = Math.max(1.4, 0.62 * v.ppm), top = 0.42 * tw;
  if (bx + R + 4 < 0 || bx - R - 4 > v.w || by - H - 4 > v.h || by + R * 0.3 + 4 < 0) return;   // not in the picture
  const q = (r: number) => 2 ** (Math.round(Math.log2(Math.max(1, r)) * 2) / 2);                // a size, to the nearest step of √2
  // the trunk: its shape, then bark
  c.fillStyle = 'rgba(20,24,46,.22)'; c.beginPath(); c.ellipse(bx + tw * 0.6, by, tw * 1.5, tw * 0.5, 0, 0, TAU); c.fill();
  c.fillStyle = PAL.trunk; c.beginPath(); c.moveTo(bx - tw / 2, by); c.lineTo(bx - top / 2, by - H * 0.97); c.lineTo(bx + top / 2, by - H * 0.97); c.lineTo(bx + tw / 2, by); c.closePath(); c.fill();
  if (tw > 2.6 && filled(c, 'bark', PAL.trunk, Math.max(26, q(tw) * 1.9), bx - tw, by, 1.1)) { const g = c.createLinearGradient(bx - tw * 0.5, 0, bx + tw * 0.5, 0); g.addColorStop(0, 'rgba(255,236,196,.24)'); g.addColorStop(0.45, 'rgba(255,236,196,0)'); g.addColorStop(1, 'rgba(12,16,26,.5)'); c.fillStyle = g; c.fill(); }
  else if (tw > 2.6) { const rows = Math.max(4, Math.round(q(H) / 9)), cols = Math.max(1, Math.round(q(tw) / 3)); c.lineCap = 'round';
    for (const k of [0, 1]) { c.strokeStyle = k ? 'rgba(255,238,206,.3)' : 'rgba(34,26,22,.34)'; c.lineWidth = Math.max(1, Math.min(2, tw / 5)); c.beginPath();
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const h1 = hash(seed * 31 + i, j, 51 + k); if (h1 > 0.62) continue;
        const f = (j + hash(seed * 31 + i, j, 53 + k)) / rows * 0.95, wd = tw + (top - tw) * f, u = (i + 0.2 + 0.6 * hash(seed * 31 + i, j, 55 + k)) / cols - 0.5;
        if (k ? u > 0.05 : u < -0.05) continue;                                               // light on the left, shade on the right
        const px = bx + u * wd * 0.86, py = by - H * f, l = H / rows * (0.3 + 0.3 * h1); c.moveTo(px, py); c.lineTo(px + (top - tw) * u * l / H, py - l); }
      c.stroke(); } }
  // the tiers, the lowest first, so each stands in front of the one below it: one heap of flat lobes, lit as every crown is (lands.ts), its needles hanging
  const lobes: number[][] = []; for (let i = 0; i < N; i++) { const f = i / (N - 1), yy = by - H * (0.47 + 0.5 * f), rr = R * (1 - 0.7 * f) * (0.88 + 0.24 * hash(seed, i, 41)); lobes.push([bx, yy, rr * 0.8, Math.max(rr * 0.3, H * 0.034), f * 2]); for (const s of [-1, 1]) lobes.push([bx + s * rr * 0.62, yy + rr * 0.1, rr * 0.44, Math.max(rr * 0.2, H * 0.024), f * 2 + 0.1 * hash(seed, i, 42 + s)]); }
  leafy(c, PAL, lobes, seed * 13 + 3, 1.1, 'needle');
}

// A tree is drawn once at the size it is seen and kept as a picture; the wind only leans it. While the view is being zoomed it is drawn afresh.
export const groundRan = { lit: false };   // whether the last picture's ground was the lit one (for app/scripts/check.cjs)
const TREES = new Map<string, HTMLCanvasElement>(); let treesFor = ''; onPacks(() => TREES.clear());
const treeBox = (v: View, tr: Lay['trees'][number]) => { const R = tr.crown / 2 * v.ppm, H = tr.tall * v.ppm * UP; return { side: R * (tr.form === 'stump' ? 3.6 : 1.35) + 14, up: H + R * 0.6 + 14, down: R * 0.45 + 14 }; };
const treeAt = (q: CanvasRenderingContext2D, PAL: Pal, w: View, tr: Lay['trees'][number], i: number, x: number, y: number) => { if (tr.form === 'conifer') tree(q, PAL, w, tr.x, tr.y, tr.tall, tr.crown, i); else standing(q, PAL, tr, tr.v ?? i, w.ppm, UP, x, y, w.w, w.h); };
// (a small page of its own, on which the tree's foot stands at (side, up))
const ownPage = (v: View, tr: Lay['trees'][number], { side, up, down }: ReturnType<typeof treeBox>): View => ({ ...v, w: side * 2, h: up + down, rot: 0, cx: tr.x, cy: tr.y + (up - (up + down) / 2) / v.ppm });
/** how far the wind has a tree lean: in a moving picture by steps of half a pixel at its top, and where the device is slow a few trees at a time */
const LEANS = new WeakMap<object, number>(); function leans(tr: Lay['trees'][number], i: number, up: number, to: number) { if (!up) return to; const was = LEANS.get(tr); if (was != null && (busy() && (frameNo + i) % 8 || Math.abs(to - was) * up < 0.5)) return was; LEANS.set(tr, to); return to; }
function liveTree(c: CanvasRenderingContext2D, PAL: Pal, v: View, tr: Lay['trees'][number], i: number, bx: number, by: number) { const b = treeBox(v, tr); kept(c, v, tr.v == null ? 't' + i : tr.part + ':' + tr.v, bx, by, b.side, b.up, b.side, b.down, q => treeAt(q, PAL, ownPage(v, tr, b), tr, i, b.side, b.up)); }
function keptTree(c: CanvasRenderingContext2D, PAL: Pal, v: View, tr: Lay['trees'][number], i: number, bx: number, by: number, L: Lay, all: boolean) {
  const b = treeBox(v, tr), { side, up, down } = b; if (bx + side < 0 || bx - side > v.w || by - up > v.h || by + down < 0) return;
  const size = L.scene.id + '|' + v.ppm + '|' + v.dpr + '|' + all; if (size !== treesFor) { TREES.clear(); treesFor = size; }   // (a picture asked for at an exact moment is drawn one way, the first time as every time after)
  if (side * up * v.dpr * v.dpr > 1.2e6) { treeAt(c, PAL, v, tr, i, bx, by); return; }
  const key = tr.v == null ? String(i) : tr.part + ':' + tr.v; let pic = TREES.get(key);
  if (!pic) { pic = document.createElement('canvas'); pic.width = Math.ceil(side * 2 * v.dpr); pic.height = Math.ceil((up + down) * v.dpr); const q = pic.getContext('2d')!; q.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); treeAt(q, PAL, ownPage(v, tr, b), tr, i, side, up); TREES.set(key, pic); if (TREES.size > 240) TREES.delete(TREES.keys().next().value!); }
  c.drawImage(pic, bx - side, by - up, side * 2, up + down); }

// In a moving picture everything that does not change is drawn once and kept as a small picture: a tree, a boulder, a body that has lain where it is, and the logs, prints and nests on the
// ground as one layer. Pinched closer or farther, the picture that is there is stretched; it is made again at its new size once the hand rests, a few in each frame.
interface Pic { n: number; cv: HTMLCanvasElement; ppm: number; dpr: number; x: number; y: number; w: number; h: number; use: number }
const PICS = new Map<string, Pic>(); let picsOf: Lay | null = null, picPx = 0, picLeft = 0, picPpm = 0, picAt = 0, rested = true, picLack = false, frameNo = 0, picNo = 0, picRush = true, picBorn = 0, picFor: Lay | null = null, landed: Lay | null = null; onPacks(() => { picsOf = null; });
const MOST = 1.6e6, ALLOW = 26e6;   // (no one picture larger than this many pixels, nor all of them together: a phone closes a page that keeps too much)
const lose = (k: string) => { const q = PICS.get(k); if (q) { picPx -= q.cv.width * q.cv.height; q.cv.width = 0; PICS.delete(k); } };
/** land with thickness has a painter of its own (solid.ts): a piece that comes only with a scene that has such land (live.ts asks for it, and waits). Without it the land is drawn flat */
let thick: typeof import('./solid') | null = null; export const thickLand = () => import('./solid').then(m => thick = m), solidRan = () => ({ ...(thick?.solidRan ?? { on: false, sheets: 0, hidden: 0 }) });
/** let go of every kept picture */
export const picsGone = () => { thick?.solidGone(); for (const k of [...PICS.keys()]) lose(k); picsOf = picFor = null; if (flat) { flat.cv.width = 0; flat = null; } hazeGone(); airGone(); shown = ''; last = null; };
function picsFor(L: Lay, v: View) { const now = performance.now(); frameNo++; if (picsOf !== L) { for (const k of [...PICS.keys()]) lose(k); picsOf = L; picRush = picLack = true; if (picFor !== L) { picFor = L; picBorn = now; } picAt = -1e9; picPpm = v.ppm; } if (v.ppm !== picPpm) { picPpm = v.ppm; picAt = now; } rested = now - picAt > 220; if (!picLack) picRush = false; else if (picRush && !PICS.size && now - picBorn < 2500 && !packsIn() && document.documentElement.dataset.packs !== '0') { picLeft = 0; return; }   /* (their surfaces are a moment away, textures/packs.ts: they are waited for, or every tree would be made twice) */
  picLeft = picRush ? 40 : 5; picLack = false; }   // (until everything has been there once, more of each frame goes to it)
/** `key`'s picture at (bx, by): `l`, `up`, `r`, `down` how far it reaches from there, `make` draws it there on a page of its own (without it, only what is kept already is shown). False while it is still to be made */
function kept(c: CanvasRenderingContext2D, v: View, key: string, bx: number, by: number, l: number, up: number, r: number, down: number, make?: (q: CanvasRenderingContext2D, x: number, y: number, k: number) => void): boolean {
  if (bx + r < 0 || bx - l > v.w || by - up > v.h || by + down < 0) return true; let p = PICS.get(key); const now = performance.now(), old = !p || p.ppm !== v.ppm || p.dpr !== v.dpr;
  if (old && make && (!p || rested)) { if (picLeft > 0) { lose(key); const w = l + r, h = up + down, k = v.dpr * Math.min(1, Math.sqrt(MOST / (w * h * v.dpr * v.dpr))), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); const q = cv.getContext('2d')!; q.setTransform(k, 0, 0, k, 0, 0); make(q, l, up, k); p = { n: ++picNo, cv, ppm: v.ppm, dpr: v.dpr, x: l, y: up, w: cv.width / k, h: cv.height / k, use: frameNo }; PICS.set(key, p); picLeft -= performance.now() - now; picPx += cv.width * cv.height;
      if (picPx > ALLOW) for (const [q2, o] of [...PICS].sort((a, b) => a[1].use - b[1].use)) { if (picPx < ALLOW * 0.8 || o.use >= frameNo - 1) break; lose(q2); } } else picLack = true; }
  if (!p) return false; p.use = frameNo; const z = v.ppm / p.ppm; c.drawImage(p.cv, bx - p.x * z, by - p.y * z, p.w * z, p.h * z); return true; }
/** how a kept picture looks now: the same while it is the one that was there; one that is still to be made, or made again at a new size, is painted at every turn until it is */
const looks = (key: string, v: View) => { const p = PICS.get(key); return p && p.ppm === v.ppm && p.dpr === v.dpr ? 'p' + p.n : 'n' + frameNo; };
/** is a body that lay here before the scene opened kept already, at this size? */
const lain = (p: Pic | undefined, v: View) => !!p && (p.ppm === v.ppm && p.dpr === v.dpr || !rested);
// what lies flat on the ground and never moves (logs, footprints, burrows, nests): one layer, a little larger than the screen, slid as the view is
let flat: { cv: HTMLCanvasElement; L: Lay; v: View; none: boolean } | null = null; const ROUND = 70;
function floor(L: Lay, v: View, draw: (q: CanvasRenderingContext2D, P: (p: number[]) => [number, number], w: number, h: number) => void): ((c: CanvasRenderingContext2D) => void) | null { if (!L.logs.length && !L.prints.length && !L.burrows.length && !L.nests.length) return null; const at = flat && flat.L === L ? toScreen(v, flat.v.cx, flat.v.cy) : null, z = at ? v.ppm / flat!.v.ppm : 1, dx = at ? at[0] - v.w / 2 : 0, dy = at ? at[1] - v.h / 2 : 0;
  if (!at || flat!.v.w !== v.w || flat!.v.h !== v.h || flat!.v.dpr !== v.dpr || (z !== 1 ? rested || z < 0.7 : Math.abs(dx) > ROUND || Math.abs(dy) > ROUND)) { const cv = flat?.cv || document.createElement('canvas'), w = v.w + 2 * ROUND, h = v.h + 2 * ROUND, big = { ...v, w, h }, W = Math.ceil(w * v.dpr), H = Math.ceil(h * v.dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const q = cv.getContext('2d')!; q.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); q.clearRect(0, 0, w, h); const P = (p: number[]) => toScreen(big, p[0], p[1]);
    const near = (p: number[], m: number) => { const [x, y] = P(p); return x > -m && y > -m && x < w + m && y < h + m; }, none = !L.logs.some(g => near(g, g[2] * v.ppm)) && !L.prints.some(l => l.some(p => near(p, 40 * v.ppm))) && ![...L.burrows, ...L.nests].some(g => near(g, 3 * g[2] * v.ppm)); if (!none) draw(q, P, w, h); flat = { cv, L, v, none }; return none ? null : c => c.drawImage(cv, -ROUND, -ROUND, w, h); }
  if (flat!.none) return null; const w = (v.w + 2 * ROUND) * z, h = (v.h + 2 * ROUND) * z, q = flat!.cv; return c => c.drawImage(q, v.w / 2 + Math.round(dx * v.dpr) / v.dpr - w / 2, v.h / 2 + Math.round(dy * v.dpr) / v.dpr - h / 2, w, h); }
/** the light of the hour over a moving picture, laid on the page itself as one plain wash: gold from the lower left when the sun is low, grey-blue under a storm (the same as weather.ts gives a still one; the grey, which darkens red most
 * and blue least, is here a thin dark blue, so that no layer has to be multiplied with what is under it) */
let shown = ''; function lightOver(o: HTMLElement, v: View, m: Mood | null, lit: boolean) { const [g0, y0] = lightNow(m, lit), gold = Math.round(g0 * 50) / 50, a = Math.round(y0 * 50) / 50 * 0.62, key = [gold, a, v.w, v.h].join(); if (key === shown && o.dataset.on) return; shown = key; o.dataset.on = '1'; const k = a * (1 - 92 / 255), wash = `rgba(0,${Math.round(255 * a * 0.4 * (20 / 255) / (k || 1))},${Math.round(255 * a * 0.4 * (54 / 255) / (k || 1))},${k.toFixed(3)})`, W = [];
  if (a > 0.012) W.push(`linear-gradient(${wash},${wash})`); if (gold > 0.02) W.push(`linear-gradient(${Math.atan2(v.w, v.h).toFixed(4)}rad, rgba(255,176,84,${(0.42 * gold).toFixed(3)}), rgba(255,140,90,${(0.16 * gold).toFixed(3)}) 55%, rgba(58,46,120,${(0.4 * gold).toFixed(3)}))`); o.style.display = W.length ? '' : 'none'; o.style.background = W.join(); }
// What the wind and the rain do lies on two canvases of its own, one under what stands and one over it: marks all over the page that change with every moment. So the canvas the animals are on is painted again only where one of them has moved.
const AIR: Record<string, { cv: HTMLCanvasElement; on: boolean }> = {};
function air(host: HTMLElement, which: 'low' | 'high', v: View, wanted: boolean, due: boolean, draw: (c: CanvasRenderingContext2D) => void) { let q = AIR[which]; if (!wanted) { if (q?.on) { q.on = false; q.cv.style.display = 'none'; } return; } if (!q) { q = AIR[which] = { cv: document.createElement('canvas'), on: false }; q.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; } if (!due && q.on) return;
  const k = busy() ? 1 : Math.min(1.5, v.fine ?? v.dpr), w = Math.round(v.w * k), h = Math.round(v.h * k), c = q.cv.getContext('2d')!; if (q.cv.width !== w || q.cv.height !== h) { q.cv.width = w; q.cv.height = h; } c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, v.w, v.h); draw(c); if (!q.on) { q.on = true; q.cv.style.display = ''; } if (q.cv.parentNode !== host) host.append(q.cv); }
const airGone = () => { for (const k in AIR) { AIR[k].cv.remove(); AIR[k].cv.width = 0; delete AIR[k]; } };
// ONLY WHAT HAS CHANGED. Everything on the canvas of a moving picture is a thing with a place (`r`: left, top, right, bottom) and a look (`ref` and `sig`: while both are what they were, so is the thing). Where a thing has come, gone, moved or
// changed, the canvas is cleared in that rectangle alone, and all that touches it is painted there again, in the order it lies.
type Box = [number, number, number, number]; interface Thing { id: string; r: Box; ref: unknown; sig: string; d: () => void }
let last: { cv: HTMLCanvasElement; L: Lay; v: View; W: number; H: number; had: Map<string, Thing> } | null = null; const meets = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], area = (a: Box) => (a[2] - a[0]) * (a[3] - a[1]);
/** for the checks: how much of the canvas the last picture painted, and in how many places */
export const PATCH = { share: 1, places: 0, /** the last picture once more, all of it: the same things at the same moment */ again: () => { const o = last; if (o) patch(o.cv, o.cv.getContext('2d')!, o.L, o.v, [...o.had.values()], true); } };
function patch(cv: HTMLCanvasElement, c: CanvasRenderingContext2D, L: Lay, v: View, T: Thing[], all: boolean) { const W = cv.width, H = cv.height, k = v.dpr, o = last, had = new Map(T.map(q => [q.id, q])), keep = !all && o && o.cv === cv && o.L === L && o.W === W && o.H === H && o.v.ppm === v.ppm && o.v.cx === v.cx && o.v.cy === v.cy && o.v.dpr === v.dpr; last = { cv, L, v, W, H, had }; let D: Box[] = [];
  const add = (r: Box) => { const b: Box = [Math.max(0, Math.floor(r[0] * k)), Math.max(0, Math.floor(r[1] * k)), Math.min(W, Math.ceil(r[2] * k)), Math.min(H, Math.ceil(r[3] * k))]; if (b[2] > b[0] && b[3] > b[1]) D.push(b); };
  if (keep) { for (const q of T) { const w = o.had.get(q.id); if (w && w.ref === q.ref && w.sig === q.sig) continue; add(q.r); if (w) add(w.r); } for (const [id, w] of o.had) if (!had.has(id)) add(w.r);
    // (two places that touch, or that one rectangle holds with little to spare, are one)
    for (let again = true; again;) { again = false; for (let i = 0; i < D.length; i++) for (let j = D.length - 1; j > i; j--) { const a = D[i], b = D[j], u: Box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; if (meets(a, b) || area(u) < (area(a) + area(b)) * 1.15) { D[i] = u; D.splice(j, 1); again = true; } } } }
  let sum = 0; for (const b of D) sum += area(b); if (!keep || sum > W * H * 0.8) { D = [[0, 0, W, H]]; sum = W * H; } PATCH.share = sum / (W * H); PATCH.places = D.length;
  for (const b of D) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.clip(); c.clearRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.setTransform(k, 0, 0, k, 0, 0); const at: Box = [b[0] / k, b[1] / k, b[2] / k, b[3] / k]; for (const q of T) if (meets(q.r, at)) q.d(); c.restore(); } }
/** where a picture from the sheet lies, `m` more all round */
const boxed = (q: number[], x: number, y: number, m = 2): Box => q.length ? [x + q[4] - m, y + q[5] - m, x + q[4] + q[6] + m, y + q[5] + q[7] + m] : [0, 0, 0, 0];

// The shadows on the plan of what never moves: the trees' and the logs'. The lit ground (terrain.ts) keeps them with the land; the plain one draws them each time.
export function still(c: CanvasRenderingContext2D, L: Lay, P: (p: number[]) => number[], ppm: number, box: number[]) { c.lineCap = 'round';
  L.trees.forEach(({ x: tx, y: ty, tall, crown, form }, ti) => { const [x0, y0] = P([tx, ty]), m = (crown + tall) * ppm; if (x0 < box[0] - m || x0 > box[2] + m || y0 < box[1] - m || y0 > box[3] + m) return;
    const [x1, y1] = P([tx + L.sun[0] * tall, ty + L.sun[1] * tall]), a = Math.atan2(y1 - y0, x1 - x0);
    c.lineWidth = Math.max(1.2, 0.8 * ppm); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6); c.stroke();
    if (form === 'snag') { const g = snagOf(ti), dx = Math.cos(a), dy = Math.sin(a), at = (f: number) => [x0 + (x1 - x0) * f * g.up, y0 + (y1 - y0) * f * g.up]; c.lineWidth = Math.max(1, 0.05 * tall * ppm); c.beginPath(); c.moveTo(x0, y0); c.lineTo(...at(1) as [number, number]); c.stroke(); c.lineWidth *= 0.4; c.beginPath(); for (const [f, s, l0, up] of g.arms) { const [px, py] = at(f), l = crown * 0.5 * ppm * l0; c.moveTo(px, py); c.lineTo(px + dx * l * up - dy * s * l * 0.8, py + dy * l * up + dx * s * l * 0.8); } c.stroke(); return; }   // (a dead tree has no crown: the shadow is its trunk and what arms it has)
    const mx = x0 + (x1 - x0) * 0.76, my = y0 + (y1 - y0) * 0.76, ra = Math.max(tall * 0.27, crown * 0.36) * ppm, rb = crown * 0.46 * ppm, ca = Math.cos(a), sa = Math.sin(a); c.beginPath();
    if (form === 'palm') { for (let i = 0; i < 11; i++) { const u = (i + 0.6 * hash(ti, i, 55)) * TAU / 11, ex = Math.cos(u) * ra, ey = Math.sin(u) * rb, n = 0.09 * rb; c.moveTo(mx - Math.sin(u) * n, my + Math.cos(u) * n); c.lineTo(mx + ex * ca - ey * sa, my + ex * sa + ey * ca); c.lineTo(mx + Math.sin(u) * n, my - Math.cos(u) * n); c.closePath(); } }
    else { const n = 13; for (let i = 0; i <= n; i++) { const u = i / n * TAU, r0 = 0.8 + 0.3 * hash(ti, i % n, 153), r1 = 0.94 + 0.3 * hash(ti, i % n, 155), w = u - Math.PI / n, ex = Math.cos(u) * ra * r0, ey = Math.sin(u) * rb * r0, qx = Math.cos(w) * ra * r1 * 1.12, qy = Math.sin(w) * rb * r1 * 1.12; const X = mx + ex * ca - ey * sa, Y = my + ex * sa + ey * ca; if (i) c.quadraticCurveTo(mx + qx * ca - qy * sa, my + qx * sa + qy * ca, X, Y); else c.moveTo(X, Y); } }   // (the edge of a crown's shadow is lobed, as the crown is)
    c.fill(); });
  for (const g of L.logs) { const [x, y] = P([g[0] + L.sun[0] * 0.8, g[1] + L.sun[1] * 0.8]), [ex, ey] = P([g[0] + L.sun[0] * 0.8 + Math.cos(g[3]) * g[2] / 2, g[1] + L.sun[1] * 0.8 + Math.sin(g[3]) * g[2] / 2]), dx = ex - x, dy = ey - y; c.lineWidth = Math.max(1.5, 1.1 * (g[4] || 0.9) * ppm); c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke(); }
}

export function paint(cv: HTMLCanvasElement, L: Lay, W: Walk[], v: View, t: number, o: Opts): boolean {
  if (L.scene.side) { groundRan.lit = true; if (!o.all) { const now = performance.now(); beat(now); if (picFor !== L) { picFor = L; picBorn = now; } if (now - picBorn < 6000 && !packsIn() && document.documentElement.dataset.packs !== '0') { void loadPacks(); return false; }   /* (the surfaces of rock, sand and skin are a moment away: they are waited for, or the whole back of it would be painted twice) */ } return paintSide(cv, L, W, v, t, o, pose); }
  if (L.solid && thick) { const done = thick.paintSolid(cv, L, W, v, t, o); if (done !== null) { groundRan.lit = true; return done; } }   // (land with thickness: solid.ts)
  const c = cv.getContext('2d')!; c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.globalAlpha = 1; const live = !o.all && o.under;
  if (tilesOf !== L) { tiles.clear(); tilesOf = L; }
  const PAL = palOf(L); { const m = Math.hypot(L.sun[0], L.sun[1]) || 1, a = Math.cos(v.rot), b = Math.sin(v.rot); SUN[0] = -(L.sun[0] * a + L.sun[1] * b) / m; SUN[1] = -(L.sun[0] * b - L.sun[1] * a) / m; }
  const P = (p: number[]) => toScreen(v, p[0], p[1]), path = (pts: number[][]) => { c.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
  const M = mood(L, t), under = live ? landUnder(live.land, L, v, M, t) : 'none', land = live ? null : litGround(L, v, M, t), lit = under !== 'none' || !!land; groundRan.lit = lit; let done = under === 'none' || under === 'whole'; const cr = Math.cos(v.rot), sr = Math.sin(v.rot);
  const T: Thing[] | null = live && lit ? [] : null, put = (id: string, r: Box, ref: unknown, sig: string, d: () => void) => { if (T) { if (r[0] < v.w && r[1] < v.h && r[2] > 0 && r[3] > 0) T.push({ id, r, ref, sig, d }); } else d(); };
  if (live) { beat(performance.now()); if (!T) { c.clearRect(0, 0, v.w, v.h); last = null; } picsFor(L, v); lightOver(live.light, v, M, lit); if (under === 'wait') { picLack = true; if (frameNo % 6 === 1) solids(figsOf(), t, v.rot, v, false); else { const w = W.find(q => q.minds); if (w) pose(w, t); if (frameNo > 1) cloudSoon(); } return false; } if (T && landed !== L) { landed = L; picLack = true; c.clearRect(0, 0, v.w, v.h); last = null; return false; } } else last = null;   // (while the land is on its way the animals are asked for; and what they do, and the shape of the mist, is worked out a little in each frame, not all in the first picture. The land itself then stands a frame before what is on it: the trees and the bodies come one after another in any case)
  if (lit) { if (land) c.drawImage(land, 0, 0, v.w, v.h); }   // the lit ground (terrain.ts): copied into a still picture, lying below a moving one; without WebGL 2, the plain one that follows
  else {
  // the flat grounds, under any tile not made yet
  c.fillStyle = PAL.sand; c.fillRect(0, 0, v.w, v.h); path([...L.west, ...L.east.slice().reverse()]); c.fillStyle = PAL.deep; c.fill();
  for (const b of [L.bank, L.bar]) if (b.length) { path(b); c.fillStyle = PAL === SAND ? PAL.sand : PAL.tan; c.fill(); }
  for (const b of L.pools) { path(b); c.fillStyle = PAL.deep; c.fill(); }
  // the tiles
  const cxr = v.cx * cr + v.cy * sr, cyr = v.cx * sr - v.cy * cr;   // the view's middle on the turned plan
  const lv = levelOf(v.ppm), lp = ppmOf(lv), sc = v.ppm / lp, xa = (cxr - v.w / 2 / v.ppm) * lp, ya = (cyr - v.h / 2 / v.ppm) * lp, xb = xa + v.w / sc, yb = ya + v.h / sc;
  const began = performance.now(); let made = 0; tick++;
  for (let iy = Math.floor(ya / TILE); iy <= Math.floor(yb / TILE); iy++) for (let ix = Math.floor(xa / TILE); ix <= Math.floor(xb / TILE); ix++) {
    const key = lv + ':' + ix + ':' + iy + ':' + v.dpr + ':' + v.rot; let k = tiles.get(key);
    if (!k) { if (!o.all && made > 0 && performance.now() - began > 9) { done = false; continue; } k = { cv: makeTile(L, lv, ix, iy, v.dpr, v.rot), use: tick }; tiles.set(key, k); made++; }
    k.use = tick; c.drawImage(k.cv, (ix * TILE - xa) * sc, (iy * TILE - ya) * sc, TILE * sc + 0.5, TILE * sc + 0.5); }
  const keep = Math.max(40, 3 * (Math.ceil(v.w / TILE) + 2) * (Math.ceil(v.h / TILE) + 2));
  if (tiles.size > keep) { const old = [...tiles.entries()].sort((a, b) => a[1].use - b[1].use); for (let i = 0; i < old.length - keep; i++) tiles.delete(old[i][0]); }

  // pale flecks on the water, drifting the way the current ran (the ripples in the sandstones show it flowed north)
  { const G = 26, ax = Math.floor((cxr * v.ppm - v.w / 2) / G), bx = Math.ceil((cxr * v.ppm + v.w / 2) / G), ay = Math.floor((cyr * v.ppm - v.h / 2) / G), by = Math.ceil((cyr * v.ppm + v.h / 2) / G), seed = lv * 16 + 9;
    c.strokeStyle = PAL.fleck; c.lineWidth = 1.3; c.lineCap = 'round';
    for (let gy = ay; gy <= by; gy++) for (let gx = ax; gx <= bx; gx++) { const r = hash(gx, gy, seed); if (r > 0.42) continue;
      const U = (gx + hash(gx, gy, seed + 1)) * G / v.ppm, V = (gy + hash(gx, gy, seed + 2)) * G / v.ppm, x0 = U * cr + V * sr, y0 = U * sr - V * cr, s0 = L.at(x0, y0); if (s0.k !== 'water') continue;
      const ph = (t / (9 + 8 * r) + hash(gx, gy, seed + 3)) % 1, d = (ph - 0.5) * 30 / Math.max(1, v.ppm / 3), x = x0 + s0.fx * d, y = y0 + s0.fy * d; if (L.at(x, y).k !== 'water') continue;
      const [sx, sy] = toScreen(v, x, y), l = 2.2 + 2 * r * 2, ux = s0.fx * cr + s0.fy * sr, uy = s0.fx * sr - s0.fy * cr; c.globalAlpha = Math.sin(Math.PI * ph) * 0.6; c.beginPath(); c.moveTo(sx - ux * l, sy - uy * l); c.lineTo(sx + ux * l, sy + uy * l); c.stroke(); }
    c.globalAlpha = 1; } }

  const moved = !last || last.v.cx !== v.cx || last.v.cy !== v.cy || last.v.ppm !== v.ppm, now = 'f' + frameNo; if (T) air(o.under!.land, 'low', v, !!M && (M.wind > 0.05 || M.rain > 0.05), moved || !busy() || frameNo % 3 === 0, q => onGround(q, L, v, (x, y) => toScreen(v, x, y), M, t, lit)); else onGround(c, L, v, (x, y) => toScreen(v, x, y), M, t, lit);
  // what stands or moves: where each animal is now
  // (only those in the picture, or near enough for their shadows to be: a scene may hold a hundred more beyond its edges)
  function figsOf() { hurry.left = o.all ? Infinity : 5; return W.flatMap(w => { const p = pose(w, t); if ((p.deep || 0) > 0.98) return []; const [sx, sy] = toScreen(v, p.x, p.y), room = (1.6 * w.c.len_m + 1.6 * (p.alt || 0)) * v.ppm + 40; if (sx < -room || sx > v.w + room || sy < -room || sy > v.h + room) return []; const plan = planOf(w.c as { plan?: string; zone: string });
    const f: Fig = { c, ppm: v.ppm, sx, sy, len: w.c.len_m, h: p.h - v.rot, phase: p.phase, gait: p.gait || 0, alt: p.alt, wet: L.at(p.x, p.y).k === 'water', seed: w.i * 7 + w.k, t, sun: [L.sun[0] * cr + L.sun[1] * sr, L.sun[0] * sr - L.sun[1] * cr], dpr: v.dpr, tone: w.c.tone, load: w.c.load, child: w.c.child, top: L.scene.land === 'sea' && w.c.deep === 0, hurt: p.hurt, hit: p.hit, jolt: p.jolt, deep: p.deep ?? w.c.deep, gape: p.gape, croc: w.c.croc, stir: p.stir, body: p.body?.map(q => [...toScreen(v, q[0], q[1]), q[2] || 0, q[3] ?? 1, q[4] || 0]), ...wading(L, w, p, plan.kind === 'walk' || plan.kind === 'wade' && inTheRound(w.c.name)), cut: (plan.kind === 'walk' || plan.kind === 'wade') && Math.abs(sx - v.w / 2) < v.w / 2 + 2 * w.c.len_m * v.ppm && Math.abs(sy - v.h / 2) < v.h / 2 + 2 * w.c.len_m * v.ppm && !(inTheRound(w.c.name) && !p.dead && (o.all || canPaint())) && posed(w.c.name, w.i * 7 + w.k, w.c.len_m * v.ppm * (v.dpr || 1), p.phase, p.gait ?? (p.rest ? 0 : 1), t, L.scene.grid && p.doing ? p : undefined) || cutOf(w.c as { sil?: string | null; plan?: string; zone: string }) }; return [{ w, p, plan, f }]; }); }
  const figs = figsOf(), coming = (a: (typeof figs)[number]) => !!live && !a.f.solid && !a.p.dead && a.w.c.zone !== 'air' && inTheRound(a.w.c.name) && canPaint();   // (coming: its body is still being made, a moment at the start; nothing stands in for it)
  // (a dead animal, one that fell or one that lay here before, is a body in the round too, over on its side)
  const sunny: [number, number] = [L.sun[0] * cr + L.sun[1] * sr, L.sun[0] * sr - L.sun[1] * cr], fallen = new Map<unknown, Lying>(); for (const a of figs) if (a.p.dead) fallen.set(a, { name: a.w.c.name, S: a.f.len * a.f.ppm, x: a.f.sx, y: a.f.sy, dir: Math.cos(a.f.h) < 0 ? -1 : 1, old: a.p.dead.old, fall: a.p.dead.fall, h: Math.atan2(-Math.sin(a.f.h) / 0.75, Math.cos(a.f.h)), sun: sunny });
  for (const b of L.carcasses) { const [x, y] = toScreen(v, ...b.at), S = b.len_m * v.ppm; if (x > -S && x < v.w + S && y > -S && y < v.h + S && !(live && lain(PICS.get('body' + b.of + b.at), v))) fallen.set(b, { name: b.of, S, x, y, dir: b.dir === -1 ? -1 : 1, old: b.old, fall: 1, sun: sunny }); }
  if (!solids(figs, t, v.rot, v, !!o.all, false, [...fallen.values()])) done = false;
  // (a body that has lain here since before the scene opened never changes: once its picture is whole it is kept)
  const lies = (b: Lay['carcasses'][number], s: Parameters<typeof carcass>[1], x: number, y: number, z: number) => { const key = 'body' + b.of + b.at, d = { k: 1, old: b.old, dir: b.dir }, bare = inTheRound(b.of) && canPaint() && !fallen.get(b)?.spot; if (!live || bare && !PICS.has(key)) { laid(b, d, s, x, y, z); return; } kept(c, v, key, x, y, z * 0.95, z * 0.75, z * 0.95, z * 0.6, bare ? undefined : (q, X, Y) => { const S = fallen.get(b)?.spot; if (S) solidShadeOf(q, S, X, Y); carcass(q, s, X, Y, z, { ...d, solid: S }); }); };
  const laid = (k: unknown, dead: { k: number; old?: number; fall?: number; dir?: number }, s: Parameters<typeof carcass>[1], x: number, y: number, S: number) => { const q = fallen.get(k)?.spot; if (q) solidShadeOf(c, q, x, y); carcass(c, s, x, y, S, { ...dead, solid: q }); };
  // fish, seen through the water, lie under everything else
  if (!lit) L.domes.forEach(([x, y, w], i) => { const [bx, by] = P([x, y]), s = w * v.ppm; if (bx > -s && bx < v.w + s && by > -s && by < v.h + s) dome(c, PAL, bx, by, s, i); });
  if (L.reefs.length && !lit) seaLight(c, L, v, (x, y) => toScreen(v, x, y), M, t);
  const near = (x: number, y: number, m: number): Box => [x - m, y - m, x + m, y + m], bodyOf = (a: (typeof figs)[number], id: string) => { const f = a.f, S = f.len * f.ppm, y = f.sy - (f.swum === 'air' ? (f.alt || 0) * f.ppm * UP : 0), q = f.solid, stirs = f.swum === 'wet' || f.swum === 'snake' ? S * 0.8 : (f.ford || 0) > 0.05 ? S * 0.2 + (f.gait || 0) * 2.6 * Math.pow(f.len, 0.22) * f.ppm : 0, r: Box = q ? boxed(q.body, f.sx, y, 2 + stirs) : near(f.sx, f.sy, S * 1.7 + (f.alt || 0) * f.ppm + 12); put(id + a.w.i + ':' + a.w.k, r, q, q && !stirs ? f.sx.toFixed(1) + ',' + y.toFixed(1) + ',' + (f.deep || 0).toFixed(2) : now, () => figure(a.plan, f)); };   // (what stirs the water about it, or has no body in the round, is painted with every picture)
  for (const a of figs.filter(q => q.plan.kind === 'swim').sort((p, q) => (q.w.c.at ? 9 : q.f.deep || 0) - (p.w.c.at ? 9 : p.f.deep || 0))) bodyOf(a, 'swim');   // (the deepest first)
  // shadows on the plan: the trees', the logs', the animals'
  c.fillStyle = PAL.shadow; c.strokeStyle = PAL.shadow; c.lineCap = 'round';
  if (!lit) still(c, L, P, v.ppm, [0, 0, v.w, v.h]);
  for (const a of figs) if (!a.p.dead && !coming(a)) { const f = a.f, q = f.solid, up = f.swum === 'air' ? (f.alt || 0) * f.ppm : 0, x = f.sx + f.sun[0] * up, y = f.sy + f.sun[1] * up, S = f.len * f.ppm; put('shade' + a.w.i + ':' + a.w.k, q ? boxed(q.shade, x, y, f.swum === 'dry' ? 8 + q.shade[6] * 0.08 : 2) : near(f.sx, f.sy, S * 2 + (f.alt || 0) * f.ppm * 1.5 + 12), q, q ? x.toFixed(1) + ',' + y.toFixed(1) + ',' + (f.deep || 0).toFixed(2) : now, () => { c.fillStyle = PAL.shadow; c.strokeStyle = PAL.shadow; c.lineCap = 'round'; shadow(a.plan, f); }); }
  // drift logs, lying on the ground
  const logs = (c: CanvasRenderingContext2D, P: (p: number[]) => [number, number]) => L.logs.forEach((g, i) => { const [x, y] = P(g), ux = Math.cos(g[3] - v.rot), uy = -Math.sin(g[3] - v.rot), h = g[2] / 2 * v.ppm, wd = Math.max(1.6, (g[4] || 0.9) * v.ppm), at = (s: number, o: number): [number, number] => [x + ux * s - uy * o, y + uy * s + ux * o], w = (s: number) => wd * (0.5 - 0.17 * (s / h + 1) / 2) * (0.92 + 0.16 * vn(s / wd + i * 9, 3, 131));   // (g[4]: how thick, in metres; it narrows to its far end)
    c.fillStyle = PAL.log2; c.beginPath(); for (let k = 0; k <= 10; k++) c.lineTo(...at(-h + 0.2 * h * k, w(-h + 0.2 * h * k))); for (let k = 10; k >= 0; k--) c.lineTo(...at(-h + 0.2 * h * k, -w(-h + 0.2 * h * k))); c.closePath(); c.fill();
    for (const [s, o, l] of [[-0.35, -1, 0.9], [0.3, 1, 0.7]]) { const [a, b] = at(s * h, 0), [d, e] = at(s * h + wd * l, o * wd * (0.7 + 0.5 * l)); c.strokeStyle = PAL.log2; c.lineCap = 'butt'; c.lineWidth = wd * 0.24; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }   // stubs of branches
    const n = Math.max(4, Math.min(90, Math.round(h * wd / 26))); c.lineCap = 'round'; for (const [col, pick] of [[PAL.log, 0], [PAL.sand2, 1], [PAL.log2, 2]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(0.8, wd * 0.07); c.globalAlpha = pick === 1 ? 0.55 : 1; c.beginPath();   // bark, along the trunk, paler on top
      for (let k = 0; k < n; k++) { const s = (hash(i, k, 133) * 1.9 - 0.95) * h, o = hash(i, k, 135) * 1.7 - 0.85; if ((o < -0.25 ? (k % 3 ? 1 : 0) : o < 0.35 ? 0 : 2) !== pick) continue; const l = wd * (0.3 + 0.5 * hash(i, k, 137)), lo = Math.max(-h, s - l), hi = Math.min(h, s + l); c.moveTo(...at(lo, o * w(s))); c.lineTo(...at(hi, o * w(s))); } c.stroke(); } c.globalAlpha = 1;
    const [ex, ey] = at(-h, 0); c.save(); c.translate(ex, ey); c.rotate(Math.atan2(uy, ux)); c.fillStyle = PAL.log; c.beginPath(); c.ellipse(0, 0, wd * 0.16, w(-h), 0, 0, TAU); c.fill(); c.strokeStyle = PAL.log2; c.lineWidth = Math.max(0.7, wd * 0.05); c.beginPath(); c.ellipse(0, 0, wd * 0.08, w(-h) * 0.5, 0, 0, TAU); c.stroke(); c.restore(); });   // its broken end
  // trees and animals, those higher up the page first so a nearer one stands in front; fliers over all of it
  const things: { y: number; d: () => void; id?: string; r?: Box; ref?: unknown; sig?: string; put?: () => void }[] = [];
  L.trees.forEach((tr, i) => { const [bx, by] = P([tr.x, tr.y]), m = tr.crown * 2.5 * v.ppm + 40; if (bx < -m || bx > v.w + m || by < -m || by - tr.tall * v.ppm * UP - m > v.h) return; const b = treeBox(v, tr), lean = tr.form === 'stump' ? 0 : leans(tr, i, T ? b.up : 0, gust(M, tr.x, tr.y, t) * 0.07); things.push({ y: by, id: 'tree' + i, r: [bx - b.side - 2 + Math.min(0, lean * b.up), by - b.up - 2, bx + b.side + 2 + Math.max(0, lean * b.up), by + b.down + 2], sig: T ? lean.toFixed(4) + looks(tr.v == null ? 't' + i : tr.part + ':' + tr.v, v) : '', d: () => { if (lean) { c.save(); c.transform(1, 0, -lean, 1, lean * by, 0); }   // (the wind bends it over from its foot)
    if (live) liveTree(c, PAL, v, tr, i, bx, by); else keptTree(c, PAL, v, tr, i, bx, by, L, true); if (lean) c.restore(); } }); });
  for (const a of figs) if (a.plan.kind !== 'swim' && a.plan.kind !== 'fly' && !coming(a)) { const f = a.f, s = a.p.dead && drawnAs(a.w.c.name); things.push({ y: f.sy - (s ? f.len * f.ppm * 0.05 : 0), put: s ? undefined : () => bodyOf(a, 'body'), id: 'fell' + a.w.i + ':' + a.w.k, r: near(f.sx, f.sy, f.len * f.ppm * 1.7 + 12), d: () => s ? laid(a, { ...a.p.dead!, dir: Math.cos(f.h) < 0 ? -1 : 1 }, s, f.sx, f.sy, f.len * f.ppm) : figure(a.plan, f) });
    if (a.p.doing === 'hold' && f.body) { const by = figs.find(q => q.p.doing === 'held'); if (by) { things[things.length - 1].y = by.f.sy - 0.5; things.push({ y: by.f.sy + 0.5, id: 'over' + a.w.i, r: near(f.sx, f.sy, f.len * f.ppm * 1.7), d: () => figure(a.plan, { ...f, over: true }) }); } } }   // (its loops go under what it holds, and over it)
  for (const b of L.carcasses) { const s = drawnAs(b.of), [x, y] = P(b.at), z = b.len_m * v.ppm; if (s && x > -z && x < v.w + z && y > -z && y < v.h + z) things.push({ y: y - z * 0.05, id: 'body' + b.of + b.at, r: near(x, y, z), sig: T ? looks('body' + b.of + b.at, v) : '', d: () => lies(b, s, x, y, z) }); }
  // footprints pressed into soft ground: a row of small dark hollows, each with a lit lip on the side away from the sun
  const prints = (c: CanvasRenderingContext2D, P: (p: number[]) => [number, number], w = v.w, h = v.h) => { for (const row of L.prints) { const who = row[0][2] || 0, long = [0.26, 0.5, 0.11][who], apart = [0.55, 1.5, 0.5][who], side = [0.09, 0.42, 0.1][who]; if (long * v.ppm < 2) continue; let left = 1, n = 0; for (let i = 1; i < row.length; i++) { const [ax, ay] = row[i - 1], [bx, by] = row[i], l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l; for (let d = apart * 0.5; d < l; d += apart) { left = -left; n++; const x = ax + ux * d - uy * side * left + 0.05 * (hash(n, i, 91) - 0.5), y = ay + uy * d + ux * side * left, [sx, sy] = P([x, y]); if (sx < -20 || sy < -20 || sx > w + 20 || sy > h + 20) continue;
    const a = -(Math.atan2(uy, ux) - v.rot), rl = long / 2 * v.ppm, rw = rl * [0.42, 0.95, 0.85][who]; c.fillStyle = 'rgba(255,246,222,.42)'; c.beginPath(); c.ellipse(sx - SUN[0] * 1.1, sy - SUN[1] * 1.1, rl * 1.08, rw * 1.12, a, 0, TAU); c.fill(); c.fillStyle = 'rgba(52,42,46,.62)'; c.beginPath(); c.ellipse(sx, sy, rl, rw, a, 0, TAU); c.fill(); } } }
  L.burrows.forEach(([x, y, w, to], i) => { const [bx, by] = P([x, y]), g = Math.PI / 2 - (to || 0) * TAU / 360 - v.rot; burrow(c, PAL, bx, by, w * v.ppm, -g, i); });
  L.nests.forEach(([x, y, w], i) => { const [bx, by] = P([x, y]); nest(c, PAL, bx, by, w * v.ppm, i); }); };   // (on the ground, under everything that stands)
  if (T) { const q = floor(L, v, (q, P, w, h) => { logs(q, P); prints(q, P, w, h); }); if (q) put('floor', [0, 0, v.w, v.h], flat, '', () => q(c)); } else { logs(c, P as (p: number[]) => [number, number]); prints(c, P as (p: number[]) => [number, number]); }
  L.boulders.forEach(([x, y, w], i) => { const [bx, by] = P([x, y]), s = w * v.ppm; if (bx > -s && bx < v.w + s && by > -s && by < v.h + s) things.push({ y: by, id: 'stone' + i, r: [bx - s * 0.75 - 2, by - s * 0.85 - 2, bx + s * 0.9 + 2, by + s * 0.35 + 2], sig: T ? looks('stone' + i, v) : '', d: () => { if (live) kept(c, v, 'stone' + i, bx, by, s * 0.75, s * 0.85, s * 0.9, s * 0.35, (q, X, Y) => boulder(q, PAL, X, Y, s, i)); else boulder(c, PAL, bx, by, s, i); } }); });
  // the dust of a blow, a shove or a run: puffs that rise from its feet, spread and thin, by the clock and the scramble
  for (const a of figs) { const p = a.p, S = a.f.len * a.f.ppm, k = Math.max(p.hit || 0, (p.jolt || 0) * 0.8, p.gait ? (p.run || 0) * 0.7 : 0); if (k < 0.05 || S < 14 || a.f.wet || a.plan.kind !== 'walk' || a.f.sx < -S || a.f.sx > v.w + S || a.f.sy < -S || a.f.sy > v.h + S) continue; const dir = Math.cos(a.f.h) < 0 ? -1 : 1;
    things.push({ y: a.f.sy + 0.5, id: 'dust' + a.w.i + ':' + a.w.k, r: near(a.f.sx, a.f.sy, S * 1.05), d: () => { for (let i = 0; i < 9; i++) { const u = (t * 1.7 + hash(a.f.seed, i, 351)) % 1, x = a.f.sx + dir * S * (p.hit ? 0.3 - 0.7 * hash(a.f.seed, i, 353) : -0.12 - 0.5 * u - 0.2 * hash(a.f.seed, i, 353)), y = a.f.sy - S * (0.015 + 0.09 * u * (0.5 + hash(a.f.seed, i, 355))); c.fillStyle = i % 2 ? PAL.sand2 : PAL.sand1; c.globalAlpha = 0.7 * Math.min(1, k * 1.3) * (1 - u) * Math.min(1, u * 6); c.beginPath(); c.ellipse(x, y, S * (0.035 + 0.085 * u), S * (0.025 + 0.055 * u), 0, 0, TAU); c.fill(); } c.globalAlpha = 1; } }); }
  things.sort((a, b) => a.y - b.y); for (const q of things) if (T && !q.put) put(q.id!, q.r!, q.ref, q.sig ?? now, q.d); else if (T) q.put!(); else q.d();
  for (const a of figs) if (a.plan.kind === 'fly') bodyOf(a, 'fly');
  if (live) misty(live.over, L, v, M, t, lit, busy() ? 1 : 0.25); if (T) air(o.under!.over, 'high', v, !!M && (M.dust > 0.02 || M.rain > 0.02), true, q => overAll(q, L, v, (x, y) => toScreen(v, x, y), M, t, lit, true)); else overAll(c, L, v, (x, y) => toScreen(v, x, y), M, t, lit, !!live);
  // the chosen animal, ringed; and the names, when asked for
  for (const a of figs) { const [x, y, r] = spot(a.plan, a.w.c.len_m, v.ppm, a.f.sx, a.f.sy, a.p.alt, a.f.cut);
    if (o.picked === a.w.c.name) put('ring' + a.w.i + ':' + a.w.k, near(x, y, r + 10), null, [x, y, r].map(q => q.toFixed(1)).join(), () => { c.strokeStyle = ACCENT; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r + 7, Math.max(14, r * 0.62 + 7), 0, 0, TAU); c.stroke(); });
    if (o.names && a.w.k === 0) put('name' + a.w.i, [x, y - 14, x + r + 300, y + 14], null, [x, y, r].map(q => q.toFixed(1)).join(), () => { c.font = 'italic 13px Georgia, "Times New Roman", serif'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(244,236,214,.9)'; c.strokeText(a.w.c.name, x + r + 8, y); c.fillStyle = '#2a2622'; c.fillText(a.w.c.name, x + r + 8, y); }); }
  if (T) { patch(cv, c, L, v, T, false); if (picLack) done = false; } else if (live && picLack) done = false; return done;
}

// Where an animal is seen on the screen and how near a tap must be: the page asks this for taps and the checks for their aim.
export function seen(v: View, w: Walk, p: Pose, side = false): [number, number, number] { if (side) return seenSide(v, w, p); const [sx, y0] = toScreen(v, p.x, p.y), sy = w.land && w.c.zone !== 'air' ? y0 - UP * Math.max(0, w.land.z(p.x, p.y)) * v.ppm : y0; const c = w.c as { sil?: string | null; plan?: string; zone: string }; return spot(planOf(c), w.c.len_m, v.ppm, sx, sy, p.alt, stands(planOf(c)) && boxOf(w.c.name) || cutOf(c)); }
