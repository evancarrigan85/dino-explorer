// Beneath the ground on the living globe (Evan, 15 Dec 2026: “We need to cue up the layers underneath. How the crust is like a shell”;
// docs/PLAN.md › Beneath the ground). The globe opens: a corner is cut out of it towards the reader, as a geologist's block diagram is cut,
// and the Earth's layers show on the three faces, to scale from PREM (Dziewonski & Anderson 1981), the model of the Earth's insides
// worked out from earthquakes. A slider goes from true scale, where the crust is a line a pixel or two thick, to “stretched to see”.
// Everything here is worked out: nobody has drilled deeper than about 12 km. The crust's thickness at the rim is a sketch from the heights
// of the moment (mountains have roots, Airy 1855); the rest is PREM's average Earth, the same at every place and at every moment, except the
// inner core, whose age is still argued (Biggin et al. 2015, Bono et al. 2019), and which is drawn that way.
// Today (fading out between 2 and 10 million years ago) the faces show the Earth's insides as measured: the mantle coloured by how fast earthquake
// waves cross it (S40RTS, Ritsema et al. 2011; tools/build_mantle.py), the crust's own layers and the plates' depth from LITHO1.0 (Pasyanos et al.
// 2014; tools/build_litho.py), on Crameri's perceptual colour map vik (Crameri et al. 2020), with contours, the two great slow masses at the mantle's
// base named (Garnero et al. 2016) and sinking old ocean floor (van der Meer et al. 2018), a depth ruler in true kilometres, light and shade.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Paper } from './GlobeLife';

export const R_KM = 6371;
// PREM's boundaries, km below the surface: the bottom of the stiff lid (the plates), the mantle's two changes of crystal, the core, the inner core
export const PREM = { lid: 80, d400: 400, d670: 670, cmb: 2891, icb: 5149.5, moho: 24.4 };
// the crust, a sketch: under the deep ocean about 7 km of rock below the sea floor; under land about 35 km at sea level, with a root under high
// ground about five times as deep as the land is high (Airy's mountains floating on denser rock; PREM's crust and lid densities give 4–6),
// at most 75 km; the shelves are continents' edges, so their crust is the land's
export const CRUST = { ocean: 7, land: 35, root: 5, most: 75 };
export function mohoAt(e: number, land: boolean) {   // e: height of the ground above the sea of the time, m
  if (land || e >= 0) return Math.min(CRUST.most, CRUST.land + CRUST.root * Math.max(e, 0) / 1000);
  const w = -e / 1000, k = Math.min(1, Math.max(0, (w - 0.3) / 2.2)), s = k * k * (3 - 2 * k);
  return (1 - s) * (CRUST.land - 2) + s * (w + CRUST.ocean);
}
// the stretch: true depths (km) and where “stretched to see” draws them; between them the slider (0 true, 1 stretched) blends. The crust
// and the plates are drawn several times thicker, the mantle a little thinner to make room, the core its true size
const KT = [0, 35, 80, 220, 670, 2891, 5149.5, 6371], KS = [0, 260, 520, 780, 1450, 3150, 5149.5, 6371];
export const knots = (s: number) => KT.map((x, i) => x + (KS[i] - x) * s);
/** where a true depth (km) is drawn, at stretch s */
export function drawnOf(z: number, s: number) { const D = knots(s); for (let i = 1; i < KT.length; i++) if (z <= KT[i] || i === KT.length - 1) return D[i - 1] + (D[i] - D[i - 1]) * (z - KT[i - 1]) / (KT[i] - KT[i - 1]); return z; }
/** the true depth (km) drawn at a drawn depth, at stretch s */
export function trueOf(d: number, s: number) { const D = knots(s); for (let i = 1; i < KT.length; i++) if (d <= D[i] || i === KT.length - 1) return KT[i - 1] + (KT[i] - KT[i - 1]) * (d - D[i - 1]) / (D[i] - D[i - 1]); return d; }
/** how many times thicker than it is a layer between two true depths is drawn, at stretch s */
export const thicker = (z0: number, z1: number, s: number) => (drawnOf(z1, s) - drawnOf(z0, s)) / (z1 - z0);

// the inner core at a moment: there (from 540 million years ago), argued (the two studies disagree: 540–1,500), or not yet (both put its birth later)
export type Inner = 'there' | 'argued' | 'not yet';
export const innerAt = (t: number): Inner => t <= 540 ? 'there' : t <= 1500 ? 'argued' : 'not yet';

export type LayerId = 'water' | 'crust' | 'lid' | 'upper' | 'lower' | 'outer' | 'inner';
/** which layer a true depth (km below the sea of the time) lies in, under ground of height e (m) */
export function layerAt(z: number, e: number, land: boolean, t: number): LayerId {
  if (!land && e < 0 && z < -e / 1000) return 'water';
  if (z < (e === e ? mohoAt(e, land) : PREM.moho)) return 'crust';   // (no heights known, before 540 million years ago: PREM's average)
  if (z < PREM.lid) return 'lid';
  if (z < PREM.d670) return 'upper';
  if (z < PREM.cmb) return 'lower';
  return z < PREM.icb || innerAt(t) === 'not yet' ? 'outer' : 'inner';
}
// the colours of the key (as atlases colour a cut Earth: they are a key, not how the rock looks; nobody has seen it)
export const LAYER_COL: Record<LayerId, string> = { water: '#3c78a6', crust: '#c8b48a', lid: '#7b6a52', upper: '#c9773f', lower: '#a9512e', outer: '#e79a35', inner: '#f3d98a' };

// --- today's insides, as measured (tiles/inside) -------------------------------------------------------------------------------------------------
// the measured view's weight at a moment: whole for the last 2 million years, gone by 10 (the plates have barely moved since; before, where the
// mantle's warm and cold rock lay is not known this way)
export const tomoWeight = (t: number) => { const k = Math.min(1, Math.max(0, (10 - t) / 8)); return k * k * (3 - 2 * k); };
/** the colour map's ends, ± per cent of the speed (beyond it the colour holds: only the roots of old continents and the young ridges, near the top) */
export const TOMO_RANGE = 1.5;   // (one scale for the whole mantle: the deep mantle differs by under 1% in most places, the top by up to 5%, so the top runs off its ends)
// vik, one of Fabio Crameri's Scientific colour maps (MIT licence; cmcrameri 2.0.2, vik.txt, every 16th of its 256 colours): equal steps of speed
// look equal, it reads the same to colour-blind eyes, and its middle is pale, so rock as fast as average is quiet (Crameri et al. 2020)
export const VIK: [number, number, number][] = [[0.009, 0.038, 0.153], [0.097, 0.171, 0.290], [0.173, 0.288, 0.408], [0.247, 0.400, 0.521], [0.318, 0.506, 0.627],
  [0.450, 0.614, 0.715], [0.623, 0.735, 0.805], [0.811, 0.867, 0.902], [0.968, 0.960, 0.956], [0.908, 0.838, 0.803], [0.826, 0.695, 0.630], [0.750, 0.562, 0.467],
  [0.663, 0.443, 0.339], [0.548, 0.345, 0.267], [0.423, 0.239, 0.192], [0.287, 0.125, 0.111], [0.153, 0.014, 0.032]];
// (the map's darkest tenth is left out at both ends: its near-black read as holes in the rock; what is used still steps evenly)
export const VIK_END = 0.45;
/** where on the map a speed difference (per cent) falls: slower, warmer rock to the red end, faster, colder rock to the blue */
export const vikT = (v: number) => 0.5 - Math.max(-1, Math.min(1, v / TOMO_RANGE)) * VIK_END;
const vikAt = (t: number) => { const u = Math.max(0, Math.min(1, t)) * 16, i = Math.min(Math.floor(u), 15), f = u - i; return VIK[i].map((c, k) => c + (VIK[i + 1][k] - c) * f); };
/** the colour map from one point of it to another as a CSS gradient (its ends interpolated, so a trimmed map shows exactly what the rock is drawn in) */
export const vikCss = (from = 0, to = 1) => 'linear-gradient(90deg, ' + [from, ...VIK.map((_, i) => i / 16).filter(x => x > from + 1e-6 && x < to - 1e-6), to]
  .map(x => `rgb(${vikAt(x).map(v => Math.round(v * 255)).join(',')}) ${((x - from) / (to - from) * 100).toFixed(1)}%`).join(', ') + ')';
export interface Tomo { nlat: number; nlon: number; nd: number; step: number; dep: number[]; v: Int8Array }
export interface Litho { nlat: number; nlon: number; p: Uint8Array }
/** the floors of the crust's layers and of the plate, km below sea level (LITHO1.0) */
export interface Crust { sed: number; upper: number; middle: number; moho: number; lid: number }
const inflate = async (b: ArrayBuffer) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
const magic = (h: DataView) => String.fromCharCode(h.getUint8(0), h.getUint8(1), h.getUint8(2), h.getUint8(3));
/** the mantle's speeds (tools/build_mantle.py): null if they cannot be read here (the browser cannot inflate them, or the file is missing) */
export async function loadTomo(url: string): Promise<Tomo | null> {
  try { if (typeof DecompressionStream === 'undefined') return null; const r = await fetch(url); if (!r.ok) return null;
    const b = await r.arrayBuffer(), h = new DataView(b); if (magic(h) !== 'S40R') return null;
    const nlat = h.getUint8(4), nlon = h.getUint8(5), nd = h.getUint8(6), step = h.getFloat32(8, true), dep = [...new Float32Array(b.slice(12, 12 + nd * 4))];
    const raw = await inflate(b.slice(12 + nd * 4)); if (raw.length !== nd * nlat * nlon) return null;
    const v = new Int8Array(raw.buffer, raw.byteOffset, raw.length);
    for (let i = 0; i < nd * nlat; i++) { let a = 0; for (let j = 0, k = i * nlon; j < nlon; j++, k++) { a = (a + v[k]) << 24 >> 24; v[k] = a; } }   // (each was the difference from the cell west of it)
    return { nlat, nlon, nd, step, dep, v }; } catch { return null; }
}
/** the crust's layers and the plates' depth (tools/build_litho.py) */
export async function loadLitho(url: string): Promise<Litho | null> {
  try { if (typeof DecompressionStream === 'undefined') return null; const r = await fetch(url); if (!r.ok) return null;
    const b = await r.arrayBuffer(), h = new DataView(b); if (magic(h) !== 'LIT1') return null;
    const nlat = h.getUint16(4, true), nlon = h.getUint16(6, true), p = await inflate(b.slice(12)); return p.length === 5 * nlat * nlon ? { nlat, nlon, p } : null; } catch { return null; }
}
const cellOf = (n: number, f: number) => { const x = Math.min(n - 1, Math.max(0, f * n - 0.5)), i = Math.min(Math.floor(x), n - 2); return [i, x - i] as const; };
/** the level (0 … nd - 1, fractional) of a true depth in the mantle's grid */
export function levelOf(T: Tomo, z: number) { const d = T.dep; if (z <= d[0]) return 0; for (let i = 1; i < d.length; i++) if (z <= d[i]) return i - 1 + (z - d[i - 1]) / (d[i] - d[i - 1]); return d.length - 1; }
/** how much faster (+) or slower (−) than average for its depth earthquake waves cross the rock at a place and true depth (km), per cent */
export function dvsAt(T: Tomo, lat: number, lon: number, z: number) {
  const l = levelOf(T, z), l0 = Math.min(Math.floor(l), T.nd - 2), fl = l - l0, [y0, fy] = cellOf(T.nlat, (lat + 90) / 180);
  const x = (((lon + 180) / 360 * T.nlon - 0.5) % T.nlon + T.nlon) % T.nlon, x0 = Math.floor(x) % T.nlon, fx = x - Math.floor(x), x1 = (x0 + 1) % T.nlon;
  let s = 0; for (const [lv, wl] of [[l0, 1 - fl], [l0 + 1, fl]]) for (const [yy, wy] of [[y0, 1 - fy], [y0 + 1, fy]]) { const o = (lv * T.nlat + yy) * T.nlon; s += wl * wy * ((1 - fx) * T.v[o + x0] + fx * T.v[o + x1]); }
  return s * T.step;
}
/** the floors of the crust's layers and of the plate at a place, km below sea level */
export function lithoAt(Li: Litho, lat: number, lon: number): Crust {
  const [y0, fy] = cellOf(Li.nlat, (lat + 90) / 180), x = (((lon + 180) / 360 * Li.nlon - 0.5) % Li.nlon + Li.nlon) % Li.nlon, x0 = Math.floor(x) % Li.nlon, fx = x - Math.floor(x), x1 = (x0 + 1) % Li.nlon, n = Li.nlat * Li.nlon;
  const at = (k: number) => { const o = k * n; return (1 - fy) * ((1 - fx) * Li.p[o + y0 * Li.nlon + x0] + fx * Li.p[o + y0 * Li.nlon + x1]) + fy * ((1 - fx) * Li.p[o + (y0 + 1) * Li.nlon + x0] + fx * Li.p[o + (y0 + 1) * Li.nlon + x1]); };
  return { sed: at(0) / 8 - 6, upper: at(1) / 2 - 8, middle: at(2) / 2 - 8, moho: at(3) / 2 - 8, lid: at(4) * 2 };
}
/** a tapped point inside the Earth: its layer, the part of it (the crust's own layers today), its true depth, the place above, and today its speed */
export interface Here { id: LayerId; part: string; z: number; lat: number; lon: number; dvs: number | null; crust: Crust | null; t: number }
/** the layer and part at a true depth (km below the sea of the time) under ground of height e (m), as the faces draw it: today's crust and plate as
 *  LITHO1.0 measured them (c, when the measured view is shown), else the sketch */
export function partAt(z: number, e: number, land: boolean, t: number, c: Crust | null): { id: LayerId; part: string } {
  const wDeep = !land && e < 0 ? -e / 1000 : 0;
  if (z < wDeep) return { id: 'water', part: 'the sea' };
  const moho = c ? Math.max(c.moho, wDeep + 3) : e === e ? mohoAt(e, land) : PREM.moho, lid = c ? Math.max(c.lid, moho + 5) : PREM.lid;
  if (z < moho) return { id: 'crust', part: !c ? 'the crust' : z < c.sed ? 'the sediments, the crust’s top' : z < c.upper ? 'the upper crust' : z < c.middle ? 'the middle crust' : 'the lower crust' };
  if (z < lid) return { id: 'lid', part: 'the plate’s mantle rock, under the crust' };
  if (z < PREM.d670) return { id: 'upper', part: 'the upper mantle' };
  if (z < PREM.cmb) return { id: 'lower', part: 'the lower mantle' };
  const inner = !(z < PREM.icb || innerAt(t) === 'not yet');
  return inner ? { id: 'inner', part: 'the inner core' } : { id: 'outer', part: 'the outer core' };
}
const deg = (v: number, p: string, n: string) => `${Math.round(Math.abs(v))}° ${v >= 0 ? p : n}`;
/** the words for a tapped point: where it is, and today how fast earthquake waves cross it */
export function hereWords(h: Here) {
  const where = `${h.part[0].toUpperCase() + h.part.slice(1)}, about ${h.z < 20 ? h.z.toFixed(1) : Math.round(h.z).toLocaleString('en')} km down, under ${deg(h.lat, 'N', 'S')}, ${deg(h.lon, 'E', 'W')}.`;
  let speed = '';
  if (h.dvs != null) { const a = Math.abs(h.dvs), p = a < 0.1 ? a.toFixed(2) : a.toFixed(1);
    speed = a < 0.25 ? `Earthquake waves cross the rock here about as fast as the average for its depth (${h.dvs >= 0 ? '+' : '−'}${p}%).`
      : h.dvs < 0 ? `Earthquake waves cross the rock here ${p}% slower than the average for its depth: it is likely warmer than the rock around it${h.z > 2000 ? ', or a different rock (still argued at this depth)' : ''}.`
        : `Earthquake waves cross the rock here ${p}% faster than the average for its depth: it is likely colder than the rock around it${h.z > 300 && h.z < 2000 ? ', perhaps old ocean floor sinking' : h.z <= 300 ? ', perhaps the deep, cold root of an old continent' : ''}.`; }
  const crust = h.crust ? `${h.z > h.crust.lid ? 'Straight above, at the top, the' : 'Here the'} crust’s floor, the Moho, is about ${Math.round(h.crust.moho)} km below sea level, and the plate reaches down about ${Math.round(h.crust.lid / 5) * 5} km.` : '';
  return { where, speed, crust };
}

export interface InsidePapers { prem: Paper[]; crust: Paper[]; roots: Paper[]; shell: Paper[]; moho: Paper[]; core: Paper[]; liquid: Paper[]; inner: Paper[]; innerAge: Paper[]; drill: Paper[];
  tomo: Paper[]; litho: Paper[]; llsvp: Paper[]; colour: Paper[]; slabs: Paper[] }
interface Row { id: LayerId; name: string; depth: string; state: string; say: string; how: ReactNode }

/** the layers, top to bottom, in words; what was measured and what was worked out, with the papers (today: as measured, where it is) */
export function insideRows(P: InsidePapers, cite: (ps: Paper[]) => ReactNode, t: number, today = false): Row[] {
  const inner = innerAt(t), byA = (k: string) => P.innerAge.filter(p => p.key === k);
  const speeds = <> Today it is coloured by how fast earthquake waves cross it, against the average for each depth: S40RTS, a model made from many thousands of
    earthquakes recorded round the world ({cite(P.tomo)}).</>;
  return [
    { id: 'crust', name: 'The crust', depth: today ? 'today 5–10 km thick under the oceans, 20–75 km under the land' : 'about 7 km under the oceans, 35–70 km under the land', state: 'solid rock',
      say: 'The thin outer skin we live on. Under the oceans it is dark rock made at the ridges; the land is lighter rock, thickest under mountains, which have roots.'
        + (today ? ' Today it is drawn in its own layers: sediments on top, then the upper, middle and lower crust.' : ''),
      how: today ? <>Measured: LITHO1.0 gives every place’s sediments and its upper, middle and lower crust, from earthquake waves of many lengths ({cite(P.litho)}). Before
        it the crust was mapped from blasts and earthquakes recorded at many places ({cite(P.crust)}). Mountains’ roots: {cite(P.roots)}.</>
        : <>Worked out from earthquake waves and blasts recorded at many places (CRUST 5.1, {cite(P.crust)}). Mountains’ roots: {cite(P.roots)}. Drawn here as a sketch from the heights of the moment.</> },
    { id: 'lid', name: 'The plates', depth: today ? 'the crust and the stiff rock under it: today from about 10 km under young ocean floor to over 250 km under the oldest land'
        : `the crust and the stiff rock under it, down to about ${PREM.lid} km`, state: 'solid and stiff',
      say: 'The crust and the top of the mantle together make a stiff shell, cracked into the plates this globe carries the land on.' + (today ? ' Its mantle part is drawn with fine lines, and its floor inked.' : '')
        + ' With the Plates layer on, the shell is drawn cracked where two of the model’s blocks meet.',
      how: today ? <>A stiff shell over a softer layer: {cite(P.shell)}. Its depth at every place from LITHO1.0 ({cite(P.litho)}).</>
        : <>A stiff shell over a softer layer: {cite(P.shell)}. Its depth here is PREM’s average for the whole Earth ({cite(P.prem)}).</> },
    { id: 'upper', name: 'The upper mantle', depth: `from the bottom of the plates to about ${PREM.d670} km`, state: 'solid rock that slowly flows',
      say: 'Hot rock, solid, but soft enough to creep a few centimetres a year — about as fast as the plates move on this globe. At about 400 and 670 km its crystals change.',
      how: <>Worked out from how fast earthquake waves travel at each depth ({cite(P.prem)}).{today && speeds}</> },
    { id: 'lower', name: 'The lower mantle', depth: `${PREM.d670} km to ${PREM.cmb.toLocaleString('en')} km`, state: 'solid rock',
      say: 'The biggest layer of all: more than half of the Earth’s volume. Its rock is squeezed so hard it is over five times as heavy as water at the bottom.'
        + (today ? ' Near its floor lie two masses of slow rock as big as continents, under Africa and under the Pacific, and in it slabs of fast, cold rock: old ocean floor sinking.' : ''),
      how: <>Its depth and weight from earthquake waves and the Earth’s own weight and spin ({cite(P.prem)}).{today && <>{speeds} The two great slow masses: {cite(P.llsvp)}; the sinking ocean floor: {cite(P.slabs)}.</>}</> },
    { id: 'outer', name: 'The outer core', depth: `${PREM.cmb.toLocaleString('en')} km to ${Math.round(PREM.icb).toLocaleString('en')} km`, state: 'liquid metal',
      say: 'Liquid metal, mostly iron, about ten times as heavy as water. Its churning makes the Earth’s magnetic field, which keeps the compass pointing north.',
      how: <>A core was first seen in the way earthquake waves arrive late on the far side of the Earth ({cite(P.core)}); it is liquid, because the whole Earth bends to the Moon’s pull more than solid rock would let it ({cite(P.liquid)}).</> },
    { id: 'inner', name: 'The inner core', depth: `${Math.round(PREM.icb).toLocaleString('en')} km to the centre, ${R_KM.toLocaleString('en')} km down`, state: 'solid metal',
      say: inner === 'there' ? 'A ball of solid metal about the size of the Moon, kept solid by the weight of everything above it. It is still growing as the Earth slowly cools.'
        : inner === 'argued' ? 'Was there a solid inner core yet at this moment? Still argued, so it is drawn dashed.'
          : 'Both studies of its age put its birth later than this moment: the whole core was probably liquid, so it is not drawn.',
      how: <>Found from faint waves that should not have arrived ({cite(P.inner)}). Its age is still argued: the magnetism of old rocks says 1,000–1,500 million years ago ({cite(byA('biggin2015'))}), or only about 565 million years ago or a little after ({cite(byA('bono2019'))}).</> },
  ];
}

/** the words for the slider: true scale or stretched, with the crust's thickness in pixels on this screen */
export function stretchWords(s: number, crustPx: number) {
  if (s < 0.02) return `True scale. On this screen the crust is about ${crustPx < 1 ? 'a pixel' : Math.round(crustPx) + ' pixel' + (Math.round(crustPx) === 1 ? '' : 's')} thick. If the Earth were an egg, its crust would be thinner than the shell.`;
  const c = thicker(0, 35, s), p = thicker(35, 80, s), m = thicker(670, 2891, s);
  return `Stretched to see: the crust drawn about ${Math.round(c)} times thicker than it is, the rest of the plates ${Math.round(p)} times, `
    + `${m < 0.97 ? 'the lower mantle a little thinner to make room, ' : ''}the core at its true size.`;
}

/** the card: the slider, today the colour key and the point tapped, each layer (a tap picks it out on the globe), the people who found the boundaries,
 *  and the moment's inner core */
export function InsideCard({ t, s, onStretch, sel, onSel, onClose, P, cite, crustPx, help, today, here, data }: { t: number; s: number; onStretch: (v: number) => void; sel: LayerId | null;
    onSel: (id: LayerId | null) => void; onClose: () => void; P: InsidePapers; cite: (ps: Paper[]) => ReactNode; crustPx: number; help: ReactNode;
    today: boolean; here: Here | null; data: 'loading' | 'yes' | 'no' }) {
  const rows = insideRows(P, cite, t, today), inner = innerAt(t), list = useRef<HTMLOListElement>(null), hereBox = useRef<HTMLDivElement>(null), hw = here ? hereWords(here) : null;
  // (a layer picked by a tap on the globe is brought into view in the card: on a phone the card is a short sheet)
  useEffect(() => { const el = here ? hereBox.current : sel ? list.current?.querySelector('li.on') : null; el?.scrollIntoView({ block: 'nearest' }); }, [sel, here]);
  const mantle = (id: LayerId) => today && (id === 'lid' || id === 'upper' || id === 'lower');
  return <aside className="g3-info g3-inside" aria-live="polite">
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    <h2>Beneath the ground{help}</h2>
    <div className="g3-stretch" role="group" aria-label="True scale or stretched">
      <input type="range" min={0} max={1} step={0.01} value={s} onChange={e => onStretch(+e.target.value)} aria-label="From true scale to stretched to see" aria-valuetext={s < 0.02 ? 'True scale' : 'Stretched to see'} />
      <div className="g3-sure-stops"><button aria-pressed={s < 0.5} onClick={() => onStretch(0)}>True scale</button><button aria-pressed={s >= 0.5} onClick={() => onStretch(1)}>Stretched to see</button></div>
      <p>{stretchWords(s, crustPx)}</p>
    </div>
    {today && <div className="g3-tomokey" role="img" aria-label={`The mantle’s colours: blue where earthquake waves cross the rock faster than average, darkest at 1½% faster or more, likely colder; red where slower, likely warmer`}>
      <div className="g3-tomobar" style={{ background: vikCss(0.5 - VIK_END, 0.5 + VIK_END) }} /><div className="ends"><span>1½% faster or more: colder</span><span>as average</span><span>1½% slower or more: warmer</span></div>
      <p>The mantle as earthquakes see it today ({cite(P.tomo)}): each place against the average for its depth. Lines mark every ½% faster or slower, the whole
        per cents darker. The colours step evenly and read the same to colour-blind eyes ({cite(P.colour)}).</p></div>}
    {hw && <div className="g3-here" ref={hereBox}><p><b>{hw.where}</b></p>{hw.speed && <p>{hw.speed}</p>}{hw.crust && <p>{hw.crust}</p>}
      <p className="src">How we know: {here!.dvs != null ? <>the speeds, S40RTS ({cite(P.tomo)}); </> : null}{here!.crust ? <>the crust and the plate, LITHO1.0 ({cite(P.litho)}). </> : <>the depths are PREM’s ({cite(P.prem)}){here!.id === 'crust' ? ', the crust a sketch from the heights' : ''}. </>}</p></div>}
    <p>A corner of the Earth cut away, so you can see inside. Everything here is worked out from earthquake waves: nobody has drilled deeper than about 12 km ({cite(P.drill)}), less than a five-hundredth of the way to the centre. Tap a layer, or tap the cut.</p>
    <ol className="g3-layerlist" ref={list}>{rows.map(r => <li key={r.id} className={sel === r.id ? 'on' : ''}>
      <button aria-pressed={sel === r.id} onClick={() => onSel(sel === r.id ? null : r.id)}><i style={mantle(r.id) ? { background: vikCss(0.25, 0.75) } : { background: LAYER_COL[r.id], ...(r.id === 'inner' && inner !== 'there' ? { opacity: 0.45 } : {}) }} />
        <span><b>{r.name}</b><small>{r.depth} · {r.state}</small></span></button>
      {sel === r.id && <><p>{r.say}</p><p className="src">How we know: {r.how}</p></>}</li>)}</ol>
    <h3>Who found the boundaries</h3>
    <p><b>The crust’s floor, 1909.</b> After an earthquake in the Kupa valley in Croatia, Andrija Mohorovičić saw two sets of waves arrive at each station: one through the crust, one faster, that had dipped into denser rock below. The boundary bears his name, the Moho ({cite(P.moho)}).</p>
    <p><b>The core, 1906 and 1914.</b> Richard Oldham saw that waves passing near the Earth’s middle arrive late: there is a core ({cite(P.core)}). Beno Gutenberg measured how deep it starts, about 2,900 km, in 1914 (his paper is not in the registry this atlas checks, so it is named without a link). In 1926 Harold Jeffreys showed it is liquid ({cite(P.liquid)}).</p>
    <p><b>The inner core, 1936.</b> Inge Lehmann noticed faint waves arriving where the liquid core should have left a shadow: they had bounced off a solid ball inside it ({cite(P.inner)}).</p>
    <p><b>The mantle in 3D.</b> Since the 1980s seismologists have mapped the mantle the way doctors map the inside of a body, from X-rays sent through it in many directions, only with earthquakes. The map drawn here is S40RTS (2011): Jeroen Ritsema, Arwen Deuss, Hendrik Jan van Heijst and John Woodhouse put together the speeds of surface waves, the travel times of waves through the Earth and the ringing of the whole planet after great earthquakes ({cite(P.tomo)}).</p>
    <p className="src">{today ? <>Drawn as measured for today: the mantle from S40RTS, the crust’s layers and the plates’ depth from LITHO1.0 ({cite(P.litho)}); the deeper boundaries are PREM’s average Earth ({cite(P.prem)}). Further back than about 2 million years this fades to PREM and a crust sketched from the heights: nobody can measure the mantle of the past this way. </>
      : <>Drawn as the Earth is today, at every moment: the depths are PREM’s, an average for the whole Earth ({cite(P.prem)}), and the crust a sketch from the heights of the moment. The mantle’s warm and cold rock is measured only for today{data === 'no' ? ', and could not be loaded here' : ''}. </>}
      {inner !== 'there' ? 'The inner core is drawn ' + (inner === 'argued' ? 'dashed, because its age is argued. ' : 'not at all, because both studies put its birth later. ') : ''}The layers’ colours are a key, not the rock’s own colours, and the rock’s fine grain is painted, to read as rock: it is not measured.</p>
  </aside>;
}

// the faces of the cut: three quarter-discs, each in a plane through the centre at right angles to one of the cut's three directions (n1, n2,
// n3), lying between the other two. One fan of triangles a face, from the centre to the rim; the fragment shader works out each pixel's
// depth, its layer and the ground above it, so the boundaries are exact at any size and the rim follows the ground of the moment
export const FACE_VS = (SAMPLE: string) => `
#define LTEX(T, uv) textureLod(T, uv, 0.0)
${SAMPLE}
uniform float uExag; uniform vec3 uN[3];
out vec3 vQ; flat out int vF;
void main() {
  float aAng = position.y, aRim = position.z; int f = int(position.x + 0.5);   // (each corner: its face, its angle round the face, 0 the centre or 1 the rim)
  vec3 a = uN[(f + 1) % 3], b = uN[(f + 2) % 3];
  vec3 d = cos(aAng) * a + sin(aAng) * b; float land; float e = heightAt(uvOf(d), land);
  // (the rim a little above the ground there and either side, so no sky shows between the face and the ground's cut edge; the fragment shader cuts it back)
  float r = aRim * (1.0 + land * max(e, 0.0) / 6371000.0 * uExag * 1.15 + 0.004);
  vQ = d * r; vF = f; gl_Position = projectionMatrix * viewMatrix * vec4(vQ, 1.0);
}`;

export const FACE_FS = (SAMPLE: string) => `
precision highp float;
#define LTEX(T, uv) textureLod(T, uv, 0.0)
${SAMPLE}
uniform float uExag, uStretch, uInner, uSel, uPencil, uKnown, uPlates, uPaint, uTomo, uStep, uRulF, uRulE; uniform vec3 uN[3], uSun;
uniform sampler2D uPl0, uPl1, uLitho, uLid; uniform highp sampler3D uMantle; uniform float uDep[41]; uniform vec2 uTexel;
in vec3 vQ; flat in int vF;
layout(location = 0) out vec4 o;
const float KT[8] = float[8](0.0, 35.0, 80.0, 220.0, 670.0, 2891.0, 5149.5, 6371.0);
const float KS[8] = float[8](0.0, 260.0, 520.0, 780.0, 1450.0, 3150.0, 5149.5, 6371.0);
float trueOf(float d) { for (int i = 1; i < 8; i++) { float a = mix(KT[i - 1], KS[i - 1], uStretch), b = mix(KT[i], KS[i], uStretch);
  if (d <= b || i == 7) return KT[i - 1] + (KT[i] - KT[i - 1]) * (d - a) / max(b - a, 1e-3); } return d; }
float drawnOf(float z) { for (int i = 1; i < 8; i++) if (z <= KT[i] || i == 7) return mix(mix(KT[i - 1], KS[i - 1], uStretch), mix(KT[i], KS[i], uStretch), (z - KT[i - 1]) / (KT[i] - KT[i - 1])); return z; }
// vik (Crameri's Scientific colour maps, MIT): slower rock towards its red end, faster towards its blue
const vec3 VIK[17] = vec3[17](${VIK.map(c => `vec3(${c.map(x => x.toFixed(3)).join(', ')})`).join(', ')});
vec3 vik(float t) { t = clamp(t, 0.0, 1.0) * 16.0; int i = int(min(floor(t), 15.0)); return mix(VIK[i], VIK[i + 1], t - float(i)); }
// the painted grain: value noise (a function of the point, so it never moves on the rock)
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// the mantle's speeds (S40RTS, tools/build_mantle.py): the level of a true depth among the grid's 41, then one filtered read
float levelOf(float z) { if (z <= uDep[0]) return 0.0; for (int i = 1; i < 41; i++) if (z <= uDep[i]) return float(i - 1) + (z - uDep[i - 1]) / max(uDep[i] - uDep[i - 1], 1e-3); return 40.0; }
float dvsAt(vec2 uv, float z) { return (texture(uMantle, vec3(uv, (levelOf(z) + 0.5) / 41.0)).r * 255.0 - 128.0) * uStep; }
void main() {
  float r = length(vQ); vec3 d = vQ / max(r, 1e-6); vec2 uv = uvOf(d);
  float land; float e = heightAt(uv, land); bool isLand = land > 0.5;
  if (uKnown < 0.5) { e = 0.0; isLand = true; }
  float top = 1.0 + (isLand ? max(e, 0.0) / 6371000.0 * uExag : 0.0);
  float px = fwidth(r) * 6371.0;                       // (km a pixel, in drawn depth)
  if (r > top + fwidth(r) * 0.5) discard;
  float wpx = max(length(dFdx(vQ)) + length(dFdy(vQ)), 1e-7) * 0.7071;   // (the globe's radius is 1: how much of it a pixel spans, on the face)
  float D = (1.0 - r) * 6371.0, z = D <= 0.0 ? 0.0 : trueOf(D);   // the drawn depth below the sea of the time, and the true depth it stands for
  float tm = uTomo; bool meas = tm > 0.5;   // (today, as measured: the colours fade over 2–10 Ma, the crust's layers and the plate's floor switch at its middle)
  float wDeep = !isLand && e < 0.0 ? -e / 1000.0 : 0.0;
  float mohoS = uKnown < 0.5 ? ${PREM.moho.toFixed(1)} : isLand || e >= 0.0 ? min(${CRUST.most.toFixed(1)}, ${CRUST.land.toFixed(1)} + ${CRUST.root.toFixed(1)} * max(e, 0.0) / 1000.0)
    : mix(${(CRUST.land - 2).toFixed(1)}, -e / 1000.0 + ${CRUST.ocean.toFixed(1)}, smoothstep(0.3, 2.5, -e / 1000.0));
  // the crust's own layers and the plate's floor as LITHO1.0 measured them (tools/build_litho.py; km below sea level)
  vec4 lc = texture(uLitho, uv) * 255.0; float sedB = lc.r / 8.0 - 6.0, ucB = lc.g / 2.0 - 8.0, mcB = lc.b / 2.0 - 8.0, mohoM = max(lc.a / 2.0 - 8.0, wDeep + 3.0);
  float lidM = max(texture(uLid, uv).r * 510.0, mohoM + 5.0);
  float moho = meas ? mohoM : mohoS, lidZ = meas ? lidM : ${PREM.lid.toFixed(1)};
  // the layer and its colour (the key's colours, as displayed); today the mantle takes its measured speeds' colours instead
  int id; int sub = 0; vec3 c;
  if (D < 0.0) { id = 1; sub = 2; c = vec3(0.784, 0.706, 0.541); }
  else if (z < wDeep) { id = 0; c = mix(vec3(0.27, 0.52, 0.70), vec3(0.15, 0.32, 0.50), smoothstep(0.0, 6.0, z)); }
  else if (z < moho) { id = 1;
    if (meas) { float cont = smoothstep(12.0, 24.0, mohoM - max(sedB, wDeep));   // (the land's thick, light crust; the oceans' thin, dark crust)
      if (z < sedB) { sub = 1; c = vec3(0.80, 0.70, 0.50); }
      else if (z < ucB) { sub = 2; c = mix(vec3(0.36, 0.38, 0.39), vec3(0.82, 0.68, 0.60), cont); }
      else if (z < mcB) { sub = 3; c = mix(vec3(0.30, 0.32, 0.33), vec3(0.69, 0.60, 0.55), cont); }
      else { sub = 4; c = mix(vec3(0.25, 0.27, 0.28), vec3(0.55, 0.50, 0.48), cont); } }
    else c = mix(vec3(0.784, 0.706, 0.541), vec3(0.44, 0.43, 0.42), smoothstep(0.4, 2.0, wDeep)); }
  else if (z < lidZ) { id = 2; c = vec3(0.482, 0.416, 0.322); }
  else if (z < ${PREM.d670.toFixed(1)}) { id = 3; c = mix(vec3(0.83, 0.50, 0.26), vec3(0.78, 0.44, 0.24), smoothstep(${PREM.d400 - 1}.0, ${PREM.d400 + 1}.0, z)); }
  else if (z < ${PREM.cmb.toFixed(1)}) { id = 4; c = mix(vec3(0.70, 0.35, 0.20), vec3(0.58, 0.27, 0.16), (z - 670.0) / 2221.0); }
  else if (z < ${PREM.icb.toFixed(1)} || uInner < 0.5) { id = 5; c = mix(vec3(0.91, 0.58, 0.20), vec3(0.95, 0.66, 0.24), (z - 2891.0) / 2258.5); }
  else { id = 6; c = vec3(0.95, 0.85, 0.54); }
  // (read everywhere above the core, so its contours are smooth across the layers' edges; drawn only in the mantle)
  float dv = tm > 0.0 && z < ${PREM.cmb.toFixed(1)} ? dvsAt(uv, max(z, 25.0)) : 0.0;
  bool mantle = id >= 2 && id <= 4;
  if (mantle && tm > 0.0) c = mix(c, vik(0.5 - clamp(dv / ${TOMO_RANGE.toFixed(1)}, -1.0, 1.0) * ${VIK_END.toFixed(2)}), tm);
  vec3 fa = uN[(vF + 1) % 3], fb = uN[(vF + 2) % 3]; float ang = atan(dot(d, fb), dot(d, fa));   // (the angle round the face: its edges at 0 and a right angle)
  if (id == 6 && uInner < 1.5) c = mix(c, vec3(0.95, 0.66, 0.24), 0.35 + 0.4 * step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 7.0)));   // (argued: hatched)
  // the rock's grain, painted (not measured; “How sure are we?” takes it away first): sediments in beds, the crust's crystals, the mantle's finer
  // speckle, the liquid core in slow streaks, the inner core's crystals
  float g1 = vnoise(vQ * 230.0), g2 = vnoise(vQ * 60.0 + 7.0), gr = 1.0;
  if (id == 1) gr = sub == 1 ? 0.93 + 0.12 * vnoise(vec3(z * 2.2, ang * 40.0, r * 3.0)) : 0.92 + 0.08 * g1 + 0.06 * g2;
  else if (mantle) gr = 0.955 + 0.05 * g1 + 0.03 * g2;
  else if (id == 5) gr = 0.93 + 0.13 * vnoise(vec3(ang * 9.0 + 2.0 * vnoise(vQ * 5.0), r * 22.0, 1.7));
  else if (id == 6) gr = 0.95 + 0.08 * vnoise(vQ * 120.0);
  c *= mix(1.0, gr, uPaint);
  if (id == 2) { float hx = abs(fract((gl_FragCoord.x - gl_FragCoord.y) / 6.0) - 0.5) * 6.0; c *= 1.0 - 0.12 * (1.0 - smoothstep(0.5, 1.3, hx)); }   // (the plate's stiff mantle rock: fine lines)
  // the boundaries: a thin dark line where each layer meets the next (the crust's floor, the plates' floor, the core, the inner core), faint at
  // the mantle's two changes of crystal and, today, between the crust's own layers; never thicker than the layer
  float w = clamp(px * 0.9, 0.0, 60.0);
  float ink = 0.0, below = step(wDeep, z - 0.001);
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(moho)))) * below * 0.75);
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(lidZ)))) * 0.6);
  if (meas) { if (sedB > wDeep + 0.05) ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(sedB)))) * below * 0.3);
    ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(ucB)))) * below * 0.22); ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(mcB)))) * below * 0.22); }
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(${PREM.d400.toFixed(1)})))) * 0.2);
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(${PREM.d670.toFixed(1)})))) * 0.35);
  ink = max(ink, (1.0 - smoothstep(0.0, w * 1.4, abs(D - drawnOf(${PREM.cmb.toFixed(1)})))) * 0.8);
  float icb = (1.0 - smoothstep(0.0, w * 1.2, abs(D - drawnOf(${PREM.icb.toFixed(1)})))) * 0.75;
  if (uInner < 1.5) icb *= step(0.5, fract(ang * 6.0));   // (argued: dashed; not yet: none)
  if (uInner < 0.5) icb = 0.0;
  ink = max(ink, icb);
  // today: contours of the speeds, every ½% faster or slower than average (not the average itself), the whole per cents darker; where they
  // crowd closer than about 4 pixels (the top of the mantle, at true scale) the half per cents fade, then the whole
  if (mantle && tm > 0.0) { float fw = max(fwidth(dv), 1e-3), h = abs(fract(dv * 2.0 + 0.5) - 0.5) / (2.0 * fw), g = abs(fract(dv + 0.5) - 0.5) / fw;
    float lh = (1.0 - smoothstep(0.5, 1.4, h)) * step(0.25, abs(dv)) * 0.30 * (1.0 - smoothstep(0.5 / 5.0, 0.5 / 3.0, fw)),
      lg = (1.0 - smoothstep(0.5, 1.5, g)) * step(0.5, abs(dv)) * 0.5 * (1.0 - smoothstep(1.0 / 4.0, 1.0 / 2.5, fw));
    ink = max(ink, max(lh, lg) * tm); }
  // the plates' shell cracked where two of the plate model's blocks meet at the rim, while the Plates layer draws their seams on the ground (the
  // model has many small blocks, most of them old joins, not edges that move today: drawn always, the shell read as shattered)
  if ((id == 1 || id == 2) && uPlates > 0.5) { vec4 pl = MIX2(texture(uPl0, uv), texture(uPl1, uv)); ink = max(ink, smoothstep(0.35, 0.8, pl.a) * 0.55); }   // (with the Plates layer on)
  // a ruler along one edge of the cut (the one most nearly upright on the screen, on the face beside it that faces the reader more): a tick every
  // 100 km to 1,000 km where there is room, then every 500, longer every 1,000, at true depths wherever the stretch draws them
  float rul = 0.0;
  if (uRulF > -0.5 && vF == int(uRulF + 0.5) && D >= 0.0) {
    float de = (uRulE < 0.5 ? r * sin(ang) : r * cos(ang)) / wpx;   // (pixels from the edge)
    rul = 1.0 - smoothstep(13.0, 15.0, de);
    if (de < 13.0) { float st = z < 1000.0 ? 100.0 : 500.0, zt = floor(z / st + 0.5) * st, big = mod(zt + 0.5, 1000.0) < 1.0 ? 1.0 : 0.0;
      float dd = abs(D - drawnOf(zt)) / 6371.0 / wpx, gap = (drawnOf(min(zt + st, 6371.0)) - drawnOf(zt)) / 6371.0 / wpx, len = big > 0.5 ? 12.0 : 7.0;
      ink = max(ink, (1.0 - smoothstep(0.6, 1.4, dd)) * (1.0 - smoothstep(len - 1.0, len, de)) * (big > 0.5 ? 1.0 : step(5.0, gap)) * 0.9); } }
  // the layer picked in the card: the others paler
  if (uSel >= 0.0 && float(id) != uSel) c = mix(c, vec3(0.93), 0.55);
  c = mix(c, vec3(0.96, 0.94, 0.89), 0.3 * rul);   // (the ruler's band, pale, so its ticks read on any colour)
  // lit as a cut face is: by the globe's own light, softly, with shade where two faces meet in the cut's inner corner and just under the ground
  // at the rim; the core a little as if it glowed (it is hot, about as hot as the Sun's surface, but the colour is the key's)
  vec3 n = uN[vF]; float dif = max(dot(n, uSun), 0.0);
  float ao = (1.0 - 0.30 * exp(-r * sin(ang) / 0.05)) * (1.0 - 0.30 * exp(-r * cos(ang) / 0.05));
  float lip = 1.0 - 0.24 * exp(-max(top - r, 0.0) / 0.008);
  float lt = (0.60 + 0.40 * dif) * ao * lip + 0.06 * (1.0 - r);
  if (id >= 5) lt = mix(lt, 1.0, 0.3);
  vec3 col = mix(c, vec3(0.12, 0.09, 0.07), ink) * lt;
  // the evidence lens: all of this is worked out, so it all goes to pencil — paper, a faint tone for each layer, the lines (contours too) in graphite
  if (uPencil > 0.0) { float tone = dot(c, vec3(0.3, 0.59, 0.11)); vec3 pen = vec3(0.95, 0.93, 0.88) * mix(0.78, 1.0, tone) * lt;
    pen = mix(pen, vec3(0.25, 0.25, 0.27), ink); col = mix(col, pen, uPencil); }
  o = vec4(col, 1.0);
}`;

/** the cut's three directions from the camera's: the corner of the cut points at the reader, turned a little so one edge runs straight down */
export function cutFrame(f: { x: number; y: number; z: number }, r: { x: number; y: number; z: number }, u: { x: number; y: number; z: number }, aim = { right: 0, up: 0, roll: Math.PI }) {
  const add = (a: number[], b: number[], k: number) => a.map((x, i) => x + b[i] * k), nrm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return a.map(x => x / l); };
  const F = [f.x, f.y, f.z], Rr = [r.x, r.y, r.z], Uu = [u.x, u.y, u.z];
  const c = nrm(add(add(F, Rr, aim.right), Uu, aim.up)), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const p1 = nrm(add(Uu, c, -dot(Uu, c))), p2 = [c[1] * p1[2] - c[2] * p1[1], c[2] * p1[0] - c[0] * p1[2], c[0] * p1[1] - c[1] * p1[0]];
  return [0, 1, 2].map(k => { const a = aim.roll + k * 2 * Math.PI / 3; return add(c.map(x => x / Math.sqrt(3)), add(p1.map(x => x * Math.cos(a)), p2, Math.sin(a)), Math.sqrt(2 / 3)); });
}
