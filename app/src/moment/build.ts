// ONE MOMENT OF THE EARTH, MADE (moved out of Globe3D.tsx, 24 Dec 2026: “Needs to run smoothly in browser”). Everything the globe's pictures are worked out from: the heights, the land, the
// ice, the seas, the plates and how they move, from the atlas's map engine. Nothing here knows of a page or of three.js: it runs in a worker of its own (worker.ts), so the page and the
// finger on it never wait for it, and hands back plain numbers. Where a browser has no such worker the page runs the very same code a few milliseconds at a time (make.ts).
import { toHalfFloat } from 'three/src/extras/DataUtils.js';
import { tempOf, type Curve } from './temp';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Engine = any;

// land before recorded history: the atlas's sketch of climate belts (engine hxState), in the colours of land seen from space
export const LOOK: Record<string, [number, number, number]> = {
  rainforest: [80, 110, 58], swamp: [84, 104, 64], forest: [100, 124, 68], boreal: [82, 102, 70], tundra: [156, 150, 122],
  grassland: [164, 160, 100], scrub: [178, 164, 112], desert: [226, 198, 146], bare: [168, 146, 116], moss: [122, 128, 90], ice: [238, 242, 244],
  alpine: [146, 140, 114], rock: [150, 140, 128],
};
// today's landscapes from measured climate (Köppen–Geiger, Rubel et al. 2017; tools/build_landcover.py), recorded history only
const COVER: Record<number, string> = { 1: '#223f1c', 2: '#7f8445', 3: '#a39861', 4: '#d4b27c', 5: '#3a5a2b', 6: '#6f7444', 7: '#2f432c', 8: '#8a8672', 9: '#eef3f6' };
// the landscapes of the past (the Green Sahara, the Ice Age's vegetation): the atlas map's own colours, made as dark and muted as land
// seen from far above (its paper-map greens and tans: each channel raised to the power 1.6, a little darker, a little greyer — about the
// step between its colours of today's landscapes and this globe's)
// (one class of the Ice Age's plants is drawn its own way here: Ray & Adams's polar and alpine desert, near-white on their map, lit on the globe
//  came out nearly as white as the ice sheet beside it, so the ice's edge could not be seen over England, Germany or Alaska — the geography
//  eval found it; it is dry, frost-shattered stone and gravel with little snow, so a stony grey-tan)
const TONE_OWN: Record<string, string> = { d9d8cf: 'b8ae98' };
const TONE = (hex: string) => { hex = TONE_OWN[hex] || hex; const c = [0, 2, 4].map(i => 0.88 * 255 * Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 1.6)), y = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return '#' + c.map(v => Math.round(v + (y - v) * 0.15).toString(16).padStart(2, '0')).join(''); };
// the atlas map's waters (WorldMap.globeWaters, carried on their plates), as they look from far above: rivers and lakes dark, marshes a
// darker green, salt flats white
const WATER = { river: '#1d4b66', lake: '#1b4862', marsh: '#36573f', salt: '#e9e4d6' };
export interface PastLake { id: string; name: string; level: number | string; lon: number; lat: number }
export interface WaterCount { rivers: number; shelf: number; lakes: number; marsh: number; salt: number; past: number }
export const GW = 720, GH = 360;
const POLE_COS = Float64Array.from({ length: GW }, (_, x) => Math.cos(((x + 0.5) / 2 - 180) * Math.PI / 180)), POLE_SIN = Float64Array.from({ length: GW }, (_, x) => Math.sin(((x + 0.5) / 2 - 180) * Math.PI / 180));
/** a picture for the graphics chip: its colours as plain bytes, rows from the south up, as the chip counts them (a canvas had to be read back and turned over by the page, tens of milliseconds each) */
export interface Pic { w: number; h: number; d: Uint8Array }
function soften(cv: HTMLCanvasElement, px: number) {   // today's landscapes: their mapped edges are tens of kilometres wide, not a knife's
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d')!;
  c.filter = `blur(${px.toFixed(1)}px)`; for (const dx of [-cv.width, 0, cv.width]) c.drawImage(cv, dx, 0);   // (wrapped east–west)
  c.filter = 'none'; return o;   // (what is drawn on it later, the empires' sketches, keeps its edges)
}
// the heights of a moment as a texture: each half-degree's height, and beside it the slope of the land there (east and north, metres per metre,
// from the land's heights either side; the sea floor counts as flat), so the shader reads the slope with the height instead of four more times
function heights(ef: Float32Array, th: Float32Array | null = null) {   // (th: the ice's thickness above its bed, painted, in the fourth channel)
  const d = new Uint16Array(GW * GH * 4), H = toHalfFloat, stepM = 6371000 * Math.PI / GH * 2, up = (v: number) => v > 0 ? v : 0;
  for (let y = 0; y < GH; y++) { const cl = Math.max(0.08, Math.cos(((y + 0.5) / GH - 0.5) * Math.PI)), yn = Math.min(GH - 1, y + 1) * GW, ys = Math.max(0, y - 1) * GW;
    for (let x = 0; x < GW; x++) { const k = y * GW + x;
      d[k * 4] = H(ef[k]); d[k * 4 + 1] = H((up(ef[y * GW + (x + 1) % GW]) - up(ef[y * GW + (x + GW - 1) % GW])) / (stepM * cl)); d[k * 4 + 2] = H((up(ef[yn + x]) - up(ef[ys + x])) / stepM);
      d[k * 4 + 3] = H(th ? th[k] : 0); } }
  return d;
}
/* THE ICE SHEETS' SHAPE (painted, and said so on the page). The records give where the ice lay, not how thick it was, so each sheet is given the
   shape an ice sheet takes on its bed: its height above the bed grows with the square root of the distance from its edge (the classic profile of
   Nye 1951; here 3.3 √x metres at x metres, for a bed the ice slides on easily, which gives the North American ice about 4 km at its middle, as
   reconstructions find it; eased in over its first 200 km), over the bed smoothed across a few hundred km (thick ice flows over a valley or a lake's
   basin without dipping into it), the surface then rounded across about 200 km (a profile from the distance alone has sharp creases along its
   divides), so a range under the ice rises through it only where it stands higher. The
   ice sheets still there today (Greenland and Antarctica) are left as the maps have them: their heights are their surface. Today's small ice caps
   (Svalbard, Novaya Zemlya, Iceland) were buried under the bigger sheets, and are domed over like the ground around them. Ice on the sea floor rests on it (the Barents Sea's sheet,
   its troughs too) wherever it is thick enough not to float: ice is 0.89 times as dense as sea water, so it rests on the floor where it is thicker
   than 1.12 times the water's depth at the sea level of the moment (sl); nearer its edge over deeper water it floats, and is drawn flat, a shelf.
   Returns the ice's thickness above the maps' height at each grid point, and raises hd where it is. */
let ICE0: Uint8Array | null = null, ICE0A: Uint8Array | null = null;   // today's great ice sheets (each over 300,000 km²: Greenland, Antarctica), and all of today's ice, on the half-degree grid
const ICE_A = 110;                                      // (the ice canvas's alpha where the ground's shader draws the ice's edge, on average: 0.43)
function gridAlpha(cv: HTMLCanvasElement) {
  const g = document.createElement('canvas'); g.width = GW; g.height = GH; const c = g.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, GW, GH); const px = c.getImageData(0, 0, GW, GH).data, a = new Uint8Array(GW * GH);
  for (let k = 0; k < GW * GH; k++) a[k] = px[k * 4 + 3];
  return a;   // (rows run north to south; the heights' rows run south to north)
}
function* iceDomes(W: Engine, hd: Float32Array, ice: HTMLCanvasElement, sl: number): Generator<void, Float32Array | null, void> {
  const N = GW * GH, D = new Float32Array(N), BIG = 1e9, stepKm = 6371 * Math.PI / GH;
  if (!ICE0) { const L0 = W.globeLayers(0, GW, GH, null), i0 = L0.ice ? gridAlpha(L0.ice) : new Uint8Array(N), seen = new Uint8Array(N), st = new Int32Array(N); ICE0 = new Uint8Array(N);
    for (let k0 = 0; k0 < N; k0++) { if (i0[k0] <= 40 || seen[k0]) continue; let n = 0, area = 0; st[n++] = k0; seen[k0] = 1; const part: number[] = [];
      while (n) { const k = st[--n], y = (k / GW) | 0, x = k - y * GW; part.push(k); area += stepKm * stepKm * Math.cos(((y + 0.5) / GH - 0.5) * Math.PI);
        for (const m of [y > 0 ? k - GW : -1, y < GH - 1 ? k + GW : -1, y * GW + (x + 1) % GW, y * GW + (x + GW - 1) % GW]) if (m >= 0 && !seen[m] && i0[m] > 40) { seen[m] = 1; st[n++] = m; } }
      if (area > 3e5) for (const k of part) ICE0[k] = i0[k]; }
    ICE0A = i0; yield* pause(); }
  const a = gridAlpha(ice), i0 = ICE0A!;
  const row = (y: number) => GH - 1 - y;                 // a heights row's row in the canvases
  let any = false;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const k = y * GW + x, on = a[row(y) * GW + x] > ICE_A; D[k] = on ? BIG : 0; }
  // (a body of ice that is mostly today's own ice, a cap still there, keeps the maps' heights however small; one that has buried today's caps
  // under a bigger sheet is domed)
  { const seen = new Uint8Array(N), st = new Int32Array(N);
    for (let k0 = 0; k0 < N; k0++) { if (!D[k0] || seen[k0]) continue; let n = 0, now = 0; st[n++] = k0; seen[k0] = 1; const part: number[] = [];
      while (n) { const k = st[--n], y = (k / GW) | 0, x = k - y * GW; part.push(k); if (i0[row(y) * GW + x] > 40) now++;
        for (const m of [y > 0 ? k - GW : -1, y < GH - 1 ? k + GW : -1, y * GW + (x + 1) % GW, y * GW + (x + GW - 1) % GW]) if (m >= 0 && !seen[m] && D[m]) { seen[m] = 1; st[n++] = m; } }
      if (now > part.length / 2) for (const k of part) D[k] = 0; else any = true; } }
  if (!any) return null;
  yield* pause();
  // the distance from the ice's edge, in km (two sweeps, each step its true length at its latitude; east–west wraps)
  const cl = (y: number) => Math.max(0.02, Math.cos(((y + 0.5) / GH - 0.5) * Math.PI)) * stepKm;
  for (let pass = 0; pass < 2; pass++) for (let s = 0; s < 2; s++) {
    const dir = s ? -1 : 1, y0 = s ? GH - 1 : 0;
    for (let y = y0; y >= 0 && y < GH; y += dir) { const hx = cl(y), yp = y - dir, dg = Math.hypot(hx, stepKm);
      for (let i = 0; i < GW * 2; i++) { const x = s ? (GW * 2 - 1 - i) % GW : i % GW, k = y * GW + x; if (D[k] === 0) continue;
        let d = D[k]; const xp = (x - dir + GW) % GW; d = Math.min(d, D[y * GW + xp] + hx);
        if (yp >= 0 && yp < GH) { d = Math.min(d, D[yp * GW + x] + stepKm, D[yp * GW + xp] + dg, D[yp * GW + (x + dir + GW) % GW] + dg); }
        D[k] = d; } } yield* pause(); }
  // the bed, smoothed across a few hundred km (three box blurs, wrapped east–west)
  // the open sea: deep water joined to the Southern Ocean. Deep water not joined to it (today's great lakes, where the maps have no ground) is
  // a hole in the land, and the ice covers it as it covers the land
  const sea = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  const seed = Math.round((-60 + 90) * 2 - 0.5) * GW + Math.round(180 * 2 - 0.5); if (hd[seed] < -400) { sea[seed] = 1; q[qt++] = seed; }
  while (qh < qt) { const k = q[qh++], y = (k / GW) | 0, x = k - y * GW;
    for (const n of [y > 0 ? k - GW : -1, y < GH - 1 ? k + GW : -1, y * GW + (x + 1) % GW, y * GW + (x + GW - 1) % GW]) if (n >= 0 && !sea[n] && hd[n] < -400) { sea[n] = 1; q[qt++] = n; } }
  const B = new Float32Array(N), T = new Float32Array(N); for (let k = 0; k < N; k++) B[k] = hd[k] < -400 && !sea[k] ? 0 : Math.max(-600, hd[k]);
  // (as wide east–west in kilometres as north–south: a row's points close in towards the poles)
  const blur = (X: Float32Array, r: number) => { const o = new Float32Array(N);
    for (let y = 0; y < GH; y++) { const rx = Math.min(GW / 8, Math.round(r / Math.max(0.12, Math.cos(((y + 0.5) / GH - 0.5) * Math.PI)))); let s = 0;
      for (let dx = -rx; dx <= rx; dx++) s += X[y * GW + (dx + GW) % GW];
      for (let x = 0; x < GW; x++) { o[y * GW + x] = s / (2 * rx + 1); s += X[y * GW + (x + rx + 1) % GW] - X[y * GW + (x - rx + GW) % GW]; } }
    for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) { let s = 0, n = 0; for (let dy = -r; dy <= r; dy++) { const yy = y + dy; if (yy >= 0 && yy < GH) { s += o[yy * GW + x]; n++; } } X[y * GW + x] = s / n; } };
  yield* pause(); blur(B, 3); blur(B, 3); blur(B, 3); yield* pause();
  const th = new Float32Array(N), M = new Float32Array(N), E = new Float32Array(N);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const k = y * GW + x, c = row(y) * GW + x; if (!D[k] || ICE0[c] > 40) continue;
    const dk = Math.min(Math.max(0, D[k] - 25), 3000), ease = dk >= 200 ? 1 : (dk / 200) * (dk / 200) * (3 - 2 * dk / 200);   // (eased in over its first 200 km: raised 22 times,
    const z = 3.3 * Math.sqrt(dk * 1000);                                                              //  a bare profile's edge is a cliff, and a small ice cap a pimple)
    if (sea[k] && z < 1.12 * (sl - hd[k])) continue;   // (afloat: over the open sea's deep water, too thin to rest on its floor)
    T[k] = B[k] + z * ease; M[k] = 1; E[k] = dk;
  }
  // (the surface rounded among the ice's own points only, so a range or a sea beside the ice does not pull its edge up or down)
  yield* pause(); const TM = T.slice(); blur(TM, 2); blur(TM, 2); blur(TM, 2); yield* pause(); const MM = M.slice(); blur(MM, 2); blur(MM, 2); blur(MM, 2); yield* pause();
  // (but not at its edge: rounded there, its outermost points stood as high as those inside them, a wall stepped like the grid; within 150 km
  // of the edge it keeps its own profile, from the edge's true place half a point out)
  for (let k = 0; k < N; k++) if (M[k]) { const s = Math.min(1, E[k] / 150), top = T[k] + (TM[k] / Math.max(MM[k], 1e-3) - T[k]) * s * s * (3 - 2 * s); T[k] = top; if (top > hd[k]) th[k] = top - hd[k]; }
  for (let k = 0; k < N; k++) if (th[k] > 0) hd[k] = T[k];
  return th;
}
/* THE SEAMS OF A SQUEEZED RANGE (said on the page). The plate model carries today's ground on rigid blocks; where a range has since been
   squeezed shorter (Tibet, as India pushed into Asia), the blocks part as they go back in time and leave a gap with no ground on any block,
   which the heights would draw as a trench of deep ocean. The maps of the time have the range there. So a gap no wider than 6° (12 points)
   with high ground on both sides of it (on average over 500 m), east and west or north and south, and no sea of the time in between, takes
   the heights and colours either side, weighed by nearness (the narrower crossing wins), if its two sides close on each other on the way to
   today (the plates' own motion: a squeezed range). A real narrow sea is left: where its floor is on the maps the search meets it and stops,
   and a young ocean's sides draw apart (the Gulf of Aden, the Red Sea). Returns which grid points were filled. */
function fillSeams(ws: Float32Array, es: Float32Array, hd: Float32Array, cd: Uint8Array, W0: number, cellAt: Int32Array, P: Float32Array, Vm: Float32Array): Uint8Array {
  const L = 12, N = GW * GH, V = new Float32Array(N).fill(NaN), C = new Float32Array(N * 3);
  // the nearest point with ground (all its weight from cells) east, west, north and south of each point, within L (one sweep a row or column)
  const NE = new Int32Array(N).fill(-1), NW = new Int32Array(N).fill(-1), NN = new Int32Array(N).fill(-1), NS = new Int32Array(N).fill(-1);
  for (let y = 0; y < GH; y++) { const r = y * GW; let e = -1, w = -1;
    for (let i = 2 * GW - 1; i >= 0; i--) { const k = r + i % GW; if (i < GW && e >= 0 && e - i <= L) NE[k] = r + e % GW; if (ws[k] >= W0) e = i; }
    for (let i = 0; i < 2 * GW; i++) { const k = r + i % GW; if (i >= GW && w >= 0 && i - w <= L) NW[k] = r + w % GW; if (ws[k] >= W0) w = i; } }
  for (let x = 0; x < GW; x++) { let n = -1, s = -1;
    for (let y = GH - 1; y >= 0; y--) { const k = y * GW + x; if (n >= 0 && n - y <= L) NN[k] = n * GW + x; if (ws[k] >= W0) n = y; }
    for (let y = 0; y < GH; y++) { const k = y * GW + x; if (s >= 0 && y - s <= L) NS[k] = s * GW + x; if (ws[k] >= W0) s = y; } }
  const take = (k: number, a: number, b: number, da: number, db: number, span: number) => {   // a crossing from b through k to a
    if (a < 0 || b < 0 || hd[a] < 0 || hd[b] < 0 || da + db > L || da + db >= span || (hd[a] + hd[b]) / 2 < 500) return span;
    const i = cellAt[a], j = cellAt[b]; if (i < 0 || j < 0) return span;
    let d0 = 0, d1 = 0; for (let q = 0; q < 3; q++) { const e = P[i * 3 + q] - P[j * 3 + q]; d0 += e * e; const f = e + Vm[i * 3 + q] - Vm[j * 3 + q]; d1 += f * f; }
    if (d1 >= d0 * 0.99999) return span;   // (its sides drawing apart on the way to today: a young sea, the Gulf of Aden's, not a squeezed range)
    const wa = db / (da + db); V[k] = hd[a] * wa + hd[b] * (1 - wa);
    for (let j = 0; j < 3; j++) C[k * 3 + j] = cd[a * 4 + j] * wa + cd[b * 4 + j] * (1 - wa);
    return da + db;
  };
  for (let k = 0; k < N; k++) {
    if (ws[k] >= W0) continue; const x = k % GW, y = (k / GW) | 0, a = NE[k], b = NW[k], c = NN[k], d = NS[k];
    const span = a >= 0 && b >= 0 ? take(k, a, b, (a % GW - x + GW) % GW || GW, (x - b % GW + GW) % GW || GW, 1e9) : 1e9;
    if (c >= 0 && d >= 0) take(k, c, d, ((c / GW) | 0) - y, y - ((d / GW) | 0), span);
  }
  const got = new Uint8Array(N);
  for (let k = 0; k < N; k++) { const v = V[k]; if (v !== v) continue; got[k] = 1;
    const w = ws[k], f = Math.max(0, W0 - w) / W0;   // (a point at the gap's edge keeps the share its cells give it)
    hd[k] = (es[k] + v * (W0 - Math.min(w, W0))) / Math.max(w, W0);
    for (let j = 0; j < 3; j++) cd[k * 4 + j] = Math.round(cd[k * 4 + j] * (1 - f) + C[k * 3 + j] * f); }
  return got;
}
function evenPoles(cv: HTMLCanvasElement) {             // a canvas layer's rows within 1.5° of a pole, each made its own average
  const c = cv.getContext('2d')!, w = cv.width, k = Math.ceil(cv.height / 36);   // 5° from each pole, eased
  for (const top of [true, false]) { const y0 = top ? 0 : cv.height - k, d = c.getImageData(0, y0, w, k), a = d.data;
    for (let r = 0; r < k; r++) { const m = [0, 0, 0, 0], f = Math.min(1, Math.max(0, 1.25 - (top ? r : k - 1 - r) / k * 1.25)); for (let x = 0; x < w; x++) for (let j = 0; j < 4; j++) m[j] += a[(r * w + x) * 4 + j];
      for (let x = 0; x < w; x++) for (let j = 0; j < 4; j++) { const q = (r * w + x) * 4 + j; a[q] += (m[j] / w - a[q]) * f; } }
    c.putImageData(d, 0, y0); }
}
/** a canvas layer as the chip wants it: its rows even at the poles, turned over, and (`pre`) its colours already multiplied by how solid they are */
const picOf = (cv: HTMLCanvasElement, pre = false): Pic => { const w = cv.width, h = cv.height, a = new Uint32Array(cv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data.buffer), o = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) o.set(a.subarray((h - 1 - y) * w, (h - y) * w), y * w); const d = new Uint8Array(o.buffer);
  if (pre) for (let i = 0; i < d.length; i += 4) { const k = d[i + 3]; if (k === 255) continue; if (!k) { o[i >> 2] = 0; continue; } d[i] = Math.round(d[i] * k / 255); d[i + 1] = Math.round(d[i + 1] * k / 255); d[i + 2] = Math.round(d[i + 2] * k / 255); }
  return { w, h, d }; };
const pic = (cv: HTMLCanvasElement | null, pre = false) => { if (!cv) return null; evenPoles(cv); return picOf(cv, pre); };
// what a moment is made of, as plain numbers: what a tap can ask of a place, the marks of the motion and fossil layers (all from the engine's evidence for this moment), and the pictures.
// (cellAt: the nearest cell under each half-degree grid point; K: the sketch's class of each cell; dT: the world's warmth against today's, for “A place, told whole”)
export interface Find { i: number; n: number; sites: number; sea: number; coast: number; land: number }
type V3 = [number, number, number];
export interface Made { cellAt: Int32Array; E: Float32Array; U: Uint8Array; P: Float32Array; V: Float32Array; fam: Int16Array; LA: Float32Array; LO: Float32Array; finds: number[][] | undefined | null; slice: number;
  arrows: { p: V3; v: V3; cm: number; e: number }[]; fastest: number; plates: number; caps: [number, number, number, number]; centre: V3; t: number; sl: number; hp: Uint16Array; cp: Uint8Array; pp: Uint8Array;
  land: Pic; ice: Pic | null; cover: Pic | null; water: Pic | null; ith?: Float32Array | null; seams?: Uint8Array; lakes: PastLake[]; wn: WaterCount | null; hist?: number; deep?: { mask: Uint8Array; mapped: boolean }; atlas?: boolean; wlKm?: number; reach?: number; K?: (string | null)[]; dT?: number }
// the waterlines (as the atlas map draws them: fine lines following every coast out to sea, closer together near the shore) need, at each
// point of the sea, how far it is to the nearest land. Worked out once a moment on the coast canvas (red: land), in km, with east–west steps
// shrunk by the cosine of the latitude (an exact distance transform: each row's nearest land, then the nearest of those up and down each
// column, Meijster et al. 2000), and kept in its green channel as √(d / WL_MAX), finest near the shore. Land counts where the Ice Age's lower
// sea left the shelf dry too (the heights, hd), so the lines start from the coast as drawn.
export const WL_MAX = 480;
// how much of the coast canvas's alpha the land the sea covered at times takes away (the alpha left, 1 − REACH_A, is high enough that the
// canvas's red, green and blue come back from the texture to within a step of what they were)
export const REACH_A = 0.25;
// (how high above the sea of the moment the Ice Age's dry sea floor counts as land for the waterlines: where landOf's own land, max(mask,
// smoothstep(0.6, 0.9, smoothstep(-35, 35, e))), crosses one half)
const DRY_M = 12;
function* waterDistJob(cv: HTMLCanvasElement, hd: Float32Array | null, most = 2048): Generator<void, void, void> {
  // (on a grid at most `most` wide — 20 km at the equator, finer than the lines are drawn — then laid into the coast canvas's green, scaled up
  // smoothly by the browser: the whole canvas read and written point by point cost four times as much)
  const w = Math.min(cv.width, most), h = w / 2, sm = document.createElement('canvas'); sm.width = w; sm.height = h;
  const c = sm.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, w, h);
  const img = c.getImageData(0, 0, w, h), a = img.data;
  const ky = 20015 / h, INF = 1e9, g = new Float32Array(w * h);
  // (the Ice Age's dry sea floor is land here too, read as the ground's shader reads it, landOf: the heights as a cubic B-spline of the maps'
  // own points, dry above DRY_M over the sea of the moment. Read point by point at the nearest one, its edge was a staircase half a degree
  // to a step, and from far off the coast's ink, which follows these distances, lay as a stepped dark band along every coast with a shelf:
  // the design-book judge, 21 Dec 2026. East–west first, into `rows`, then north–south for the points the coast canvas calls sea.)
  let rows: Float32Array | null = null; const xi = new Int32Array(w * 4), xw = new Float32Array(w * 4), B = [0, 0, 0, 0];
  const bsp = (t: number) => { const u = 1 - t; B[0] = u * u * u / 6; B[1] = (3 * t * t * t - 6 * t * t + 4) / 6; B[2] = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6; B[3] = t * t * t / 6; };
  if (hd) { rows = new Float32Array(GH * w);
    for (let x = 0; x < w; x++) { const fx = (x + 0.5) / w * GW - 0.5, i0 = Math.floor(fx); bsp(fx - i0); for (let k = 0; k < 4; k++) { xi[x * 4 + k] = ((i0 - 1 + k) % GW + GW) % GW; xw[x * 4 + k] = B[k]; } }
    for (let gy = 0; gy < GH; gy++) { const r = gy * GW, o = gy * w; if ((gy & 63) === 63) yield* pause();
      for (let x = 0, q = 0; x < w; x++, q += 4) rows[o + x] = hd[r + xi[q]] * xw[q] + hd[r + xi[q + 1]] * xw[q + 1] + hd[r + xi[q + 2]] * xw[q + 2] + hd[r + xi[q + 3]] * xw[q + 3]; } }
  for (let y = 0; y < h; y++) { const r = y * w; let r0 = 0, r1 = 0, r2 = 0, r3 = 0;
    if (rows) { const fy = (1 - (y + 0.5) / h) * GH - 0.5, j0 = Math.floor(fy), cl = (j: number) => Math.max(0, Math.min(GH - 1, j)) * w; bsp(fy - j0); r0 = cl(j0 - 1); r1 = cl(j0); r2 = cl(j0 + 1); r3 = cl(j0 + 2); if ((y & 127) === 127) yield* pause(); }
    for (let x = 0; x < w; x++) { let L = a[(r + x) * 4] >= 128; if (!L && rows) L = rows[r0 + x] * B[0] + rows[r1 + x] * B[1] + rows[r2 + x] * B[2] + rows[r3 + x] * B[3] > DRY_M; g[r + x] = L ? 0 : INF; } }
  yield* pause();
  // each row: the distance in points to its nearest land, round the world (each way, twice round)
  for (let y = 0; y < h; y++) { const r = y * w; let first = -1; for (let x = 0; x < w; x++) if (g[r + x] === 0) { first = x; break; } if (first < 0) continue;
    let d = 0; for (let i = 1; i <= w; i++) { const k = r + (first + i) % w; d = g[k] === 0 ? 0 : d + 1; if (d < g[k]) g[k] = d; }
    d = 0; for (let i = 1; i <= w; i++) { const k = r + (first - i + w) % w; d = g[k] === 0 ? 0 : d + 1; if (d < g[k]) g[k] = d; } }
  // each column: the nearest of the rows' answers, in km (the lower envelope of parabolas)
  const kx = new Float32Array(h); for (let y = 0; y < h; y++) kx[y] = 40030 / w * Math.max(0.02, Math.cos(((y + 0.5) / h * 180 - 90) * Math.PI / 180));
  const f = new Float64Array(h), v = new Int32Array(h), z = new Float64Array(h + 1), ky2 = ky * ky, lim = WL_MAX * WL_MAX;
  yield* pause();
  for (let x = 0; x < w; x++) {
    if ((x & 255) === 255) yield* pause();
    let n = -1;
    for (let y = 0; y < h; y++) { const q = g[y * w + x]; if (q >= INF) { f[y] = -1; continue; } const e = q * kx[y]; f[y] = e * e;
      if (n < 0) { n = 0; v[0] = y; z[0] = -Infinity; z[1] = Infinity; continue; }
      let sx = 0; for (;;) { const p = v[n]; sx = ((f[y] + y * y * ky2) - (f[p] + p * p * ky2)) / (2 * ky2 * (y - p)); if (sx <= z[n] && n > 0) n--; else break; }
      n++; v[n] = y; z[n] = sx; z[n + 1] = Infinity; }
    if (n < 0) { for (let y = 0; y < h; y++) { const o = (y * w + x) * 4; a[o] = a[o + 2] = 0; a[o + 1] = 255; a[o + 3] = 255; } continue; }
    let k = 0; for (let y = 0; y < h; y++) { while (z[k + 1] < y) k++; const p = v[k], dy = (y - p) * ky, d2 = Math.min(lim, dy * dy + f[p]), o = (y * w + x) * 4;
      a[o] = a[o + 2] = 0; a[o + 1] = Math.round(255 * Math.sqrt(Math.sqrt(d2) / WL_MAX)); a[o + 3] = 255; }
  }
  yield* pause(); c.putImageData(img, 0, 0);
  const C = cv.getContext('2d')!; C.globalCompositeOperation = 'lighter'; C.imageSmoothingEnabled = true; C.drawImage(sm, 0, 0, cv.width, cv.height); C.globalCompositeOperation = 'source-over';
}
const unit = (x: number, y: number, z: number, up: number): V3 => { if (x * x + y * y + z * z < 1e-6) { x = 1; y = up; z = 0; } const l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
// before the elevation maps (540 million years ago): the land as the plate model carries today's coasts back (to 1,800 million years
// ago, the oldest the model goes), flat, in the bare colour of its time; a shelf round each coast; the caps of the time (the Snowball
// Earths whole). Before 1,800 million years ago no one knows where the land was, and the globe shows only the sea.
const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function* buildDeep(W: Engine, t: number, mw: number): Generator<void | 'wait', Made, void> {
  for (const k in PARTS) delete PARTS[k]; part(); PIECE.ms = 0; PIECE.after = ''; lastPart = 'start'; pieceA = performance.now();
  const d = W.globeDeep(t) as { caps: { s: number; n: number; ss: number; sn: number }; bare: string; land: string; mapped: boolean }; part('cells'); yield* pause();
  let landCv: HTMLCanvasElement;
  if (d.mapped) { yield* waitFor(() => W.seaWant(t)); landCv = yield* engineJob<HTMLCanvasElement>(W.globeCoastJob(t, mw, mw / 2)); part('coast'); yield* pause(); yield* waterDistJob(landCv, null, mw >= 4096 ? 2048 : 1024); part('wl'); yield* pause(); }
  else { landCv = document.createElement('canvas'); landCv.width = 8; landCv.height = 4; const x = landCv.getContext('2d')!; x.fillStyle = '#00ff00'; x.fillRect(0, 0, 8, 4); }   // (no land: the sea, far from any coast)
  // the land, read back onto the half-degree grid
  const g = document.createElement('canvas'); g.width = GW; g.height = GH; const gx = g.getContext('2d', { willReadFrequently: true })!;
  gx.drawImage(landCv, 0, 0, GW, GH); const px = gx.getImageData(0, 0, GW, GH).data, mask = new Uint8Array(GW * GH), lf = new Float32Array(GW * GH);
  let cx = 0, cy = 0, cz = 0;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const k = y * GW + x, a = px[((GH - 1 - y) * GW + x) * 4] / 255; lf[k] = a; mask[k] = a > 0.5 ? 1 : 0;   // (the grid's first row is the south, the canvas's the north)
    if (a > 0.5) { const la = (y + 0.5) / 2 - 90, lo = (x + 0.5) / 2 - 180, D = Math.PI / 180; cx += Math.cos(la * D) * Math.cos(lo * D); cy += Math.cos(la * D) * Math.sin(lo * D); cz += Math.sin(la * D); } }
  part('grids'); yield* pause();
  // the sea shoals only right at each coast (no map says where the shelves were)
  const blur = (src: Float32Array, r: number) => { const o = new Float32Array(src.length), tmp = new Float32Array(src.length);
    for (let y = 0; y < GH; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += src[y * GW + ((x + GW) % GW)];
      for (let x = 0; x < GW; x++) { tmp[y * GW + x] = acc / (2 * r + 1); acc += src[y * GW + ((x + r + 1) % GW)] - src[y * GW + ((x - r + GW) % GW)]; } }
    for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) { let acc = 0, n = 0; for (let j = -r; j <= r; j++) { const yy = y + j; if (yy < 0 || yy >= GH) continue; acc += tmp[yy * GW + x]; n++; } o[y * GW + x] = acc / n; }
    return o; };
  const sh = blur(lf, 1), hd = new Float32Array(GW * GH), cd = new Uint8Array(GW * GH * 4), bare = hexRGB(d.bare);
  for (let k = 0; k < GW * GH; k++) {
    const y = Math.floor(k / GW), la = Math.abs((y + 0.5) / 2 - 90), warm = Math.max(0, 1 - la / 35);
    hd[k] = (mask[k] ? 120 : -200 - 3600 * Math.pow(1 - Math.min(1, sh[k] * 1.6), 0.6));   // only a thin edge of shallows: no shelf is known
    cd[k * 4] = Math.min(255, bare[0] * (0.92 + 0.14 * warm)); cd[k * 4 + 1] = bare[1] * (0.95 - 0.04 * warm); cd[k * 4 + 2] = bare[2] * (0.9 - 0.08 * warm); cd[k * 4 + 3] = 255;
  }
  part('splat'); yield* pause(); const hp = heights(hd);
  const land = picOf(landCv);
  const centre = unit(cx, cz, -cy, 0.2);
  return { cellAt: new Int32Array(GW * GH).fill(-1), E: new Float32Array(0), U: new Uint8Array(0), P: new Float32Array(0), V: new Float32Array(0), fam: new Int16Array(0), LA: new Float32Array(0), LO: new Float32Array(0),
    finds: null, slice: 0, arrows: [], fastest: 0, pp: new Uint8Array(4), plates: 0, caps: [d.caps.s, d.caps.n, d.caps.ss, d.caps.sn], hp, cp: cd, land, ice: null, cover: null,
    centre, t, sl: 0, deep: { mask, mapped: d.mapped }, water: null, lakes: [], wn: null, wlKm: 40030 / (mw >= 4096 ? 2048 : 1024) };
}
// trees stop with height (painted, said so): where the growing season averages about 6–7 °C (Körner & Paulsen 2004), today about
// 4,000 m from the equator to 25°, falling to the sea at about 70°. On a warmer Earth the line is higher, on a colder one lower: about 160 m
// for each degree of the world's average near the equator, and more towards the poles, which warm and cool more than the average (polar
// amplification, Holland & Bitz 2003; taken here as 2.5 times at the poles). So in the warm ages the forests reach the poles at sea level,
// as fossil forests found there show (Spicer & Chapman 1990; the Late Jurassic, Rees et al. 2004), and only high ground near them is bare;
// in the cold ages the line comes down to the sea far from the poles. Above it the sketch's forest or grass gives way to alpine meadow
// over 300 m, and to bare rock from 900 m higher
const POLAR = 2.5;
export const treeline = (lat: number, dT: number) => { const a = Math.abs(lat), s = Math.min(1, Math.max(0, (a - 25) / 65));
  return Math.max(0, 4000 * Math.min(1, (70 - a) / 45) + 160 * dT * (1 + (POLAR - 1) * s)); };
const sstep = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const HIGH: Record<string, number> = { rainforest: 1, swamp: 1, forest: 1, boreal: 1, grassland: 1, scrub: 1, moss: 1, tundra: 0.6, desert: 0.35, bare: 0.5 };
// (the same in words, for the place card: the class a cell is mostly drawn as once its height is counted)
export const drawnClass = (cls: string, e: number, tl: number) => { const k = HIGH[cls] || 0; return k >= 0.5 && e > tl + 1300 ? 'rock' : k >= 0.5 && e > tl + 75 ? 'alpine' : cls; };
function highGround(col: [number, number, number], cls: string, e: number, tl: number): [number, number, number] {
  const k = HIGH[cls]; if (!k || e < tl - 150) return col;
  const u = sstep(tl - 150, tl + 300, e) * k, r = sstep(tl + 900, tl + 1700, e) * k, A = LOOK.alpine, R = LOOK.rock;
  return [0, 1, 2].map(j => { const m = col[j] + (A[j] - col[j]) * u; return m + (R[j] - m) * r; }) as [number, number, number];
}
// the sketch picks each one-degree cell's class with a little noise, so neighbouring cells flip between rainforest, forest and swamp; drawn
// as they are, the land was a camouflage of 100–200 km patches. Its colours are blended a little wider (two passes of a three-point box
// each way, on the colours times their weights, so a coast keeps its land's colour)
// (scratch kept from one build to the next: a few megabytes less for the browser to clear away at each step of ▶, whose collection had held
// a step 60–90 ms)
const SCR = { tw: new Float32Array(0), tc: new Float32Array(0), q: new Int32Array(0), seen: new Uint8Array(0) };
function spreadColour(lw: Float32Array, cr: Float32Array) {
  if (SCR.tw.length !== GW * GH) { SCR.tw = new Float32Array(GW * GH); SCR.tc = new Float32Array(GW * GH * 3); }
  const tw = SCR.tw, tc = SCR.tc;   // (every entry is written before it is read)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < GH; y++) { const r = y * GW;
      for (let x = 0; x < GW; x++) { const a = r + (x + GW - 1) % GW, b = r + x, c = r + (x + 1) % GW;
        tw[b] = (lw[a] + lw[b] + lw[c]) / 3; for (let j = 0; j < 3; j++) tc[b * 3 + j] = (cr[a * 3 + j] + cr[b * 3 + j] + cr[c * 3 + j]) / 3; } }
    for (let y = 0; y < GH; y++) { const ra = Math.max(0, y - 1) * GW, rb = y * GW, rc = Math.min(GH - 1, y + 1) * GW;
      for (let x = 0; x < GW; x++) { const a = ra + x, b = rb + x, c = rc + x;
        lw[b] = (tw[a] + tw[b] + tw[c]) / 3; for (let j = 0; j < 3; j++) cr[b * 3 + j] = (tc[a * 3 + j] + tc[b * 3 + j] + tc[c * 3 + j]) / 3; } }
  }
}
// grid points that no land's colour reaches (the open sea) take the colour of the nearest land, breadth first, so an islet the grain raises
// off a map's coast, or a coast of today the maps have no land for, is coloured like the land beside it, not a default tan
function fillColour(cd: Uint8Array, lw: Float32Array) {
  const N = GW * GH; if (SCR.q.length !== N) { SCR.q = new Int32Array(N); SCR.seen = new Uint8Array(N); }
  const q = SCR.q, seen = SCR.seen; seen.fill(0); let h = 0, n = 0;
  for (let k = 0; k < N; k++) if (lw[k] > 0) { seen[k] = 1; q[n++] = k; }
  const go = (k: number, j: number) => { if (seen[j]) return; seen[j] = 1; cd[j * 4] = cd[k * 4]; cd[j * 4 + 1] = cd[k * 4 + 1]; cd[j * 4 + 2] = cd[k * 4 + 2]; q[n++] = j; };
  while (h < n) { const k = q[h++], y = (k / GW) | 0, x = k - y * GW, r = y * GW;
    go(k, r + (x + 1) % GW); go(k, r + (x + GW - 1) % GW); if (y > 0) go(k, k - GW); if (y < GH - 1) go(k, k + GW); }
}
export type Region = { polys: [number, number][][]; color: string };
// how long each step of the last moment's making took, in ms (for app/scripts/check.cjs and the speed runs)
/** a plate's own colour (0–255), from its hue, strength and lightness, as three.js reckons it */
const hsl = (h: number, s: number, l: number) => { h = ((h % 1) + 1) % 1; const p = l <= 0.5 ? l * (1 + s) : l + s - l * s, q = 2 * l - p, at = (t: number) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? q + (p - q) * 6 * t : t < 1 / 2 ? p : t < 2 / 3 ? q + (p - q) * 6 * (2 / 3 - t) : q; }; return [at(h + 1 / 3) * 255, at(h) * 255, at(h - 1 / 3) * 255]; };
export const PARTS: Record<string, number> = {}; let partT = 0, lastPart = '', pieceA = 0;
const part = (name?: string) => { const now = performance.now(); if (name) { PARTS[name] = Math.round(now - partT); lastPart = name; } partT = now; };
// (the longest piece of the last moment's making done without a pause, in ms, and the step it ended in or after: what a frame can be kept waiting by)
export const PIECE = { ms: 0, after: '' };
// (a pause in a moment's making: the page draws its frames meanwhile; the time away is not counted in the step's time)
function* pause(): Generator<void, void, void> { const a = performance.now(); if (a - pieceA > PIECE.ms) { PIECE.ms = Math.round(a - pieceA); PIECE.after = lastPart; }
  yield; const b = performance.now(); partT += b - a; pieceA = b; }
// (a wait for something made elsewhere — the engine's worker tracing a map of the seas — at most `most` ms; 'wait' asks for a later turn, not the next)
function* waitFor(ok: () => boolean, most = 4000): Generator<void | 'wait', void, void> { const a = performance.now();
  while (!ok() && performance.now() - a < most) { const b = performance.now(); yield 'wait'; const e = performance.now(); partT += e - b; pieceA = e; } }
// (one of the engine's own jobs, run with pauses between its pieces)
function* engineJob<R>(j: Generator<void, R, void>): Generator<void, R, void> { let r = j.next(); while (!r.done) { yield* pause(); r = j.next(); } return r.value; }
// a moment's making, a piece at a time: it pauses every few thousand cells and between its steps, so the globe goes on turning while the next
// moment is made (made in one go, it froze the page for half a second, well over a second on a phone, at every step of ▶ and the dial, Dec 2026)
/** (temp: the curve of the Earth's average temperature, content/globe.json) */
export function* makeJob(W: Engine, t: number, mw: number, regions: Region[] | null, temp: Curve): Generator<void | 'wait', Made | null, void> {
  if (t > 540) return yield* buildDeep(W, t, mw);
  for (const k in PARTS) delete PARTS[k]; part(); PIECE.ms = 0; PIECE.after = ''; lastPart = 'start'; pieceA = performance.now();
  const cells = W.globeCells(t); if (!cells) return null; part('cells'); yield* pause();
  const { n, P, E, look, caps, fam, V, LA, LO, U, finds, slice } = cells as { n: number; P: Float32Array; E: Float32Array; look: (string | null)[]; caps: { s: number; n: number; ss: number; sn: number };
    fam: Int16Array; V: Float32Array; LA: Float32Array; LO: Float32Array; U: Uint8Array; finds: number[][] | undefined | null; slice: number };
  const best = new Float32Array(GW * GH), cellAt = new Int32Array(GW * GH).fill(-1);   // the nearest cell under each grid point
  const ws = new Float32Array(GW * GH), es = new Float32Array(GW * GH), lw = new Float32Array(GW * GH), cr = new Float32Array(GW * GH * 3);
  const T0 = tempOf(temp, t, W.seaLevel), dT = T0 == null ? 0 : T0 - temp.today;   // the world's warmth, for the treeline
  const S = 0.62, R = 3;                                 // spread of each cell, in grid steps (half degrees)
  const POLE_REACH = Math.cos((R + 0.5) * Math.PI / 360);   // (the farthest a polar cell reaches, as the cosine of its angle)
  const KH = 2 * S * S * 4, KC = 2 * 1.1 * 1.1, RX = Math.ceil(R / 0.15), EX = new Float64Array(2 * RX + 1), EXC = new Float64Array(2 * RX + 1);
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 1023) === 1023) yield* pause();
    const e = E[i]; if (e !== e) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    const lat = Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI, lon = Math.atan2(y, x) * 180 / Math.PI;
    const gy = (lat + 90) * 2 - 0.5, gx = (lon + 180) * 2 - 0.5, cl = Math.max(0.15, Math.cos(lat * Math.PI / 180));
    const rx = Math.min(RX, Math.ceil(R / cl)), cls = look[i] || 'bare', col = e >= 0 ? highGround(LOOK[cls] || LOOK.bare, cls, e, treeline(lat, dT)) : null;
    if (e >= 0) { cx += x; cy += y; cz += z; }
    const x0 = Math.round(gx), y0 = Math.round(gy);
    if (Math.abs(lat) > 80) {                            // near a pole a row's longitudes crowd together, so each grid point is weighed by its
      for (let dy = -R - 1; dy <= R + 1; dy++) {         // true distance, all the way round (with the rows' own spacing the cells reached only
        const yy = y0 + dy; if (yy < 0 || yy >= GH) continue;   // a wedge of the last rows, and the pole drew as a hole of deep ocean)
        const pr = ((yy + 0.5) / 2 - 90) * Math.PI / 180, cp = Math.cos(pr), sp = Math.sin(pr), row = yy * GW;
        // (only the longitudes that can lie within reach: cos Δλ ≥ (cos D − sin φ sin φc) / (cos φ cos φc), two columns to spare; the rest are
        // beyond it and were skipped anyway, one by one, all 720 of every row, most of a moment's build, Dec 2026)
        const cc = Math.hypot(x, y), m = cp * cc > 1e-9 ? (POLE_REACH - sp * z) / (cp * cc) : -2; if (m > 1) continue;
        const nw = m <= -1 ? GW : Math.ceil(Math.acos(m) * 360 / Math.PI) + 2, full = 2 * nw + 1 >= GW;
        for (let j = full ? 0 : -nw; j < (full ? GW : nw + 1); j++) {
          const xx = full ? j : (((x0 + j) % GW) + GW) % GW;
          const dot = cp * (POLE_COS[xx] * x + POLE_SIN[xx] * y) + sp * z, d = Math.acos(Math.min(1, dot)) * 360 / Math.PI;   // in grid steps
          if (d > R + 0.5) continue;
          const w = Math.exp(-d * d / KH), wc = Math.exp(-d * d / KC), k = row + xx;
          if (w >= 0.01) { ws[k] += w; es[k] += w * e; if (w > best[k]) { best[k] = w; cellAt[k] = i; } }
          if (col && wc >= 0.01) { lw[k] += wc; cr[k * 3] += wc * col[0]; cr[k * 3 + 1] += wc * col[1]; cr[k * 3 + 2] += wc * col[2]; }
        }
      }
      continue;
    }
    for (let dx = -rx; dx <= rx; dx++) { const ddx = (x0 + dx - gx) * cl, q = ddx * ddx; EX[dx + RX] = Math.exp(-q / KH); EXC[dx + RX] = Math.exp(-q / KC); }   // (a Gaussian is a row's
    for (let dy = -R; dy <= R; dy++) {                                                                                                      //  weight times a column's)
      const yy = y0 + dy; if (yy < 0 || yy >= GH) continue;
      const ddy = yy - gy, ey = Math.exp(-ddy * ddy / KH), eyc = Math.exp(-ddy * ddy / KC), row = yy * GW;
      for (let dx = -rx; dx <= rx; dx++) {
        const xx = (((x0 + dx) % GW) + GW) % GW, w = EX[dx + RX] * ey, wc = EXC[dx + RX] * eyc;
        const k = row + xx; if (w >= 0.01) { ws[k] += w; es[k] += w * e; if (w > best[k]) { best[k] = w; cellAt[k] = i; } }
        if (col && wc >= 0.01) { lw[k] += wc; cr[k * 3] += wc * col[0]; cr[k * 3 + 1] += wc * col[1]; cr[k * 3 + 2] += wc * col[2]; }
      }
    }
  }
  part('splat'); yield* pause();
  spreadColour(lw, cr); part('blend'); yield* pause();
  const W0 = 0.35, DEEP = -4300;                         // where no map has ground: the open ocean, at a typical depth
  const hd = new Float32Array(GW * GH), cd = new Uint8Array(GW * GH * 4);
  for (let r = 0; r < 4; r++) for (const row of [r, GH - 1 - r]) {    // the rows within 2° of a pole, eased towards one value (see evenPoles; the
    const f = 1 - r / 4;                                 // cells near a pole are spread by their true distance, so these rows are nearly even already)
    const A = [ws, es, lw], M = A.map(X => { let m = 0; for (let x = 0; x < GW; x++) m += X[row * GW + x]; return m / GW; }), C = [0, 0, 0];
    for (let x = 0; x < GW; x++) for (let j = 0; j < 3; j++) C[j] += cr[(row * GW + x) * 3 + j] / GW;
    for (let x = 0; x < GW; x++) { const k = row * GW + x; A.forEach((X, j) => { X[k] += (M[j] - X[k]) * f; }); for (let j = 0; j < 3; j++) cr[k * 3 + j] += (C[j] - cr[k * 3 + j]) * f; }
  }
  for (let k = 0; k < GW * GH; k++) {
    const w = ws[k], e = (es[k] + DEEP * Math.max(0, W0 - w)) / Math.max(w, W0);
    hd[k] = e;
    const l = lw[k];
    if (l > 0) { cd[k * 4] = cr[k * 3] / l; cd[k * 4 + 1] = cr[k * 3 + 1] / l; cd[k * 4 + 2] = cr[k * 3 + 2] / l; }
    else { cd[k * 4] = 132; cd[k * 4 + 1] = 112; cd[k * 4 + 2] = 86; }
    cd[k * 4 + 3] = 255;
  }
  yield* pause(); fillColour(cd, lw); yield* pause();
  const seams = fillSeams(ws, es, hd, cd, W0, cellAt, P, V); part('seams'); yield* pause();
  // the plates: each block of the plate model in its own colour, bright where two blocks meet (the model's own seams)
  const tints = new Map<number, number[]>(), tint = (f: number) => { let t = tints.get(f);   // (one colour a block, worked out once)
    if (!t) tints.set(f, t = hsl((f * 0.61803398875) % 1, 0.55, 0.58)); return t; };
  const pd = new Uint8Array(GW * GH * 4), famAt = (k: number) => cellAt[k] >= 0 && best[k] > 0.25 ? fam[cellAt[k]] : -1, used = new Set<number>();
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const k = y * GW + x, f = famAt(k); if (f < 0) continue;
    used.add(f); const c = tint(f); pd[k * 4] = c[0]; pd[k * 4 + 1] = c[1]; pd[k * 4 + 2] = c[2];
    const ge = famAt(y * GW + (x + 1) % GW), gn = y + 1 < GH ? famAt(k + GW) : -1;   // (a seam where the block east or north is another)
    pd[k * 4 + 3] = (ge >= 0 && ge !== f) || (gn >= 0 && gn !== f) ? 255 : 0;
  }
  yield* pause();
  // the motion: one arrow for each patch of about 6°, from the cell nearest its middle; mm a year = km per million years
  const bins = new Map<number, [number, number]>(), arrows: Made['arrows'] = []; let fastest = 0;
  for (let i = 0; i < n; i++) {
    if (E[i] !== E[i]) continue;
    const z = P[i * 3 + 2], lat = Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI, lon = Math.atan2(P[i * 3 + 1], P[i * 3]) * 180 / Math.PI;
    const by = Math.floor((lat + 90) / 6), wl = 6 / Math.max(0.2, Math.cos(((by + 0.5) * 6 - 90) * Math.PI / 180)), bx = Math.floor((lon + 180) / wl);
    const d = Math.hypot(lat + 90 - (by + 0.5) * 6, (lon + 180 - (bx + 0.5) * wl) * Math.cos(lat * Math.PI / 180)), key = by * 1000 + bx, o = bins.get(key);
    if (!o || d < o[1]) bins.set(key, [i, d]);
  }
  for (const [i] of bins.values()) {
    const p: V3 = [P[i * 3], P[i * 3 + 2], -P[i * 3 + 1]], q: V3 = [V[i * 3], V[i * 3 + 2], -V[i * 3 + 1]], k = -(q[0] * p[0] + q[1] * p[1] + q[2] * p[2]), v: V3 = [q[0] + p[0] * k, q[1] + p[1] * k, q[2] + p[2] * k];
    const cm = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) * 6371 / 10;   // km per million years = mm a year; ÷ 10 = cm a year
    fastest = Math.max(fastest, cm); arrows.push({ p, v, cm, e: E[i] });
  }
  part('grids'); yield* pause();
  const cw = Math.min(mw, 2048);                         // (the landscapes are softened, so 2,048 wide is all they need)
  const L = yield* engineJob<{ ice: HTMLCanvasElement | null; cover: HTMLCanvasElement | null }>(W.globeLayersJob(t, mw, mw / 2, t < 0.009 ? COVER : null, t < 0.03 ? TONE : undefined, cw, false)); part('layersE'); yield* pause();
  // the coast exactly as the atlas map draws it (WorldMap.globeCoast), and how far each point of the sea lies from it (the waterlines)
  // (the map of the seas of the time is traced by the engine's worker meanwhile, W.seaWant: traced here it held the page 40–60 ms more)
  yield* waitFor(() => W.seaWant(t)); part('seas');
  const coast = (yield* engineJob<HTMLCanvasElement>(W.globeCoastJob(t, mw, mw / 2))) as HTMLCanvasElement & { atlas: boolean; reach: HTMLCanvasElement | null }; part('coast'); yield* pause();
  // the empires and kingdoms of recorded history, washed onto the landscapes as the atlas map washes them (sketches, said on their cards)
  part('layers');
  const ith = L.ice ? yield* iceDomes(W, hd, L.ice, t <= 3.6 ? W.seaLevel(t) : 0) : null; yield* pause(); const hp = heights(hd, ith); part('ice'); yield* pause();
  // (today's landscapes are measured, and softened by half a degree; the Ice Age's plants are Ray & Adams's broad sketch, whose own straight
  // edges stood on the globe as tan polygons beside the ice: eased over more than a degree, where their map does not claim to know better)
  const cov = L.cover ? soften(L.cover, L.cover.width / (t >= 0.009 ? 300 : 720)) : null, hist = cov && regions && regions.length && W.globeRegions ? W.globeRegions(cov, regions) as number : 0;
  part('cover'); yield* pause();
  // the waters: the biggest rivers only on a quick frame (the plates playing), down to the middle-sized on a full one (fewer on a phone)
  const wc = W.globeWatersJob ? (yield* engineJob(W.globeWatersJob(t, mw, mw / 2, WATER, mw <= 1024 ? 1 : mw <= 2048 ? 2 : 3))) as (HTMLCanvasElement & { n: WaterCount; lakes: PastLake[] }) | null : null;
  part('waters'); yield* pause();
  const water = pic(wc, true); yield* pause();   // (its colours multiplied by how solid they are, so a thin river's edge fades to the ground, not to black)
  const wlw = mw >= 4096 ? 2048 : 1024; yield* waterDistJob(coast, t <= 3.6 && W.seaLevel(t) < -10 ? hd : null, wlw); part('wl'); yield* pause();
  // the land the sea covered at times (the atlas map's wash and ripples, coast.reach), in the coast canvas's alpha: 1 elsewhere, 1 − REACH_A
  // where it is whole (the texture is made from the colour as it was before, unpremultiplied, so red, green and blue come through unchanged)
  if (coast.reach) { const C = coast.getContext('2d')!; C.globalCompositeOperation = 'destination-out'; C.globalAlpha = REACH_A; C.drawImage(coast.reach, 0, 0); C.globalAlpha = 1; C.globalCompositeOperation = 'source-over'; part('reach'); yield* pause(); }
  part('pw'); const land = pic(coast)!; part('pl'); yield* pause(); const ice = pic(L.ice); part('pi'); yield* pause(); const cover = pic(cov); part('pc');
  return { cellAt, seams, E: E.slice(), U: U.slice(), P: P.slice(), V: V.slice(), fam: fam.slice(), LA: LA.slice(), LO: LO.slice(), finds, slice, arrows, fastest, pp: pd, plates: used.size,
    caps: [caps.s, caps.n, caps.ss, caps.sn], hp, cp: cd, land, ice, ith, cover, centre: unit(cx, cz, -cy, 0), t, sl: t <= 3.6 ? W.seaLevel(t) : 0,
    water, lakes: wc ? wc.lakes : [], wn: wc ? wc.n : null, hist, atlas: coast.atlas, wlKm: 40030 / wlw, reach: coast.reach ? 1 : 0, K: look.slice(), dT };
}
