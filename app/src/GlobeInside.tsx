// Beneath the ground on the living globe (Evan, 15 Dec 2026: “We need to cue up the layers underneath. How the crust is like a shell”;
// docs/PLAN.md › Beneath the ground). The globe opens: a corner is cut out of it towards the reader, as a geologist's block diagram is cut,
// and the Earth's layers show on the three faces, to scale from PREM (Dziewonski & Anderson 1981), the model of the Earth's insides
// worked out from earthquakes. A slider goes from true scale, where the crust is a line a pixel or two thick, to “stretched to see”.
// Everything here is worked out: nobody has drilled deeper than about 12 km. The crust's thickness at the rim is a sketch from the heights
// of the moment (mountains have roots, Airy 1855); the rest is PREM's average Earth, the same at every place and at every moment, except the
// inner core, whose age is still argued (Biggin et al. 2015, Bono et al. 2019), and which is drawn that way.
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

export interface InsidePapers { prem: Paper[]; crust: Paper[]; roots: Paper[]; shell: Paper[]; moho: Paper[]; core: Paper[]; liquid: Paper[]; inner: Paper[]; innerAge: Paper[]; drill: Paper[] }
interface Row { id: LayerId; name: string; depth: string; state: string; say: string; how: ReactNode }

/** the layers, top to bottom, in words; what was measured and what was worked out, with the papers */
export function insideRows(P: InsidePapers, cite: (ps: Paper[]) => ReactNode, t: number): Row[] {
  const inner = innerAt(t), byA = (k: string) => P.innerAge.filter(p => p.key === k);
  return [
    { id: 'crust', name: 'The crust', depth: 'about 7 km under the oceans, 35–70 km under the land', state: 'solid rock',
      say: 'The thin outer skin we live on. Under the oceans it is dark rock made at the ridges; the land is lighter rock, thickest under mountains, which have roots.',
      how: <>Worked out from earthquake waves and blasts recorded at many places (CRUST 5.1, {cite(P.crust)}). Mountains’ roots: {cite(P.roots)}. Drawn here as a sketch from the heights of the moment.</> },
    { id: 'lid', name: 'The plates', depth: `the crust and the stiff rock under it, down to about ${PREM.lid} km`, state: 'solid and stiff',
      say: 'The crust and the top of the mantle together make a stiff shell, cracked into the plates this globe carries the land on. With the Plates layer on, the shell is drawn cracked where two of the model’s blocks meet.',
      how: <>A stiff shell over a softer layer: {cite(P.shell)}. Its depth here is PREM’s average for the whole Earth ({cite(P.prem)}).</> },
    { id: 'upper', name: 'The upper mantle', depth: `from the bottom of the plates to about ${PREM.d670} km`, state: 'solid rock that slowly flows',
      say: 'Hot rock, solid, but soft enough to creep a few centimetres a year — about as fast as the plates move on this globe. At about 400 and 670 km its crystals change.',
      how: <>Worked out from how fast earthquake waves travel at each depth ({cite(P.prem)}).</> },
    { id: 'lower', name: 'The lower mantle', depth: `${PREM.d670} km to ${PREM.cmb.toLocaleString('en')} km`, state: 'solid rock',
      say: 'The biggest layer of all: more than half of the Earth’s volume. Its rock is squeezed so hard it is over five times as heavy as water at the bottom.',
      how: <>Its depth and weight from earthquake waves and the Earth’s own weight and spin ({cite(P.prem)}).</> },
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

/** the card: the slider, each layer (a tap picks it out on the globe), the people who found the boundaries, and the moment's inner core */
export function InsideCard({ t, s, onStretch, sel, onSel, onClose, P, cite, crustPx, help }: { t: number; s: number; onStretch: (v: number) => void; sel: LayerId | null;
    onSel: (id: LayerId | null) => void; onClose: () => void; P: InsidePapers; cite: (ps: Paper[]) => ReactNode; crustPx: number; help: ReactNode }) {
  const rows = insideRows(P, cite, t), inner = innerAt(t), list = useRef<HTMLOListElement>(null);
  // (a layer picked by a tap on the globe is brought into view in the card: on a phone the card is a short sheet)
  useEffect(() => { if (sel) list.current?.querySelector('li.on')?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  return <aside className="g3-info g3-inside" aria-live="polite">
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    <h2>Beneath the ground{help}</h2>
    <div className="g3-stretch" role="group" aria-label="True scale or stretched">
      <input type="range" min={0} max={1} step={0.01} value={s} onChange={e => onStretch(+e.target.value)} aria-label="From true scale to stretched to see" aria-valuetext={s < 0.02 ? 'True scale' : 'Stretched to see'} />
      <div className="g3-sure-stops"><button aria-pressed={s < 0.5} onClick={() => onStretch(0)}>True scale</button><button aria-pressed={s >= 0.5} onClick={() => onStretch(1)}>Stretched to see</button></div>
      <p>{stretchWords(s, crustPx)}</p>
    </div>
    <p>A corner of the Earth cut away, so you can see inside. Everything here is worked out from earthquake waves: nobody has drilled deeper than about 12 km ({cite(P.drill)}), less than a five-hundredth of the way to the centre. Tap a layer.</p>
    <ol className="g3-layerlist" ref={list}>{rows.map(r => <li key={r.id} className={sel === r.id ? 'on' : ''}>
      <button aria-pressed={sel === r.id} onClick={() => onSel(sel === r.id ? null : r.id)}><i style={{ background: LAYER_COL[r.id], ...(r.id === 'inner' && inner !== 'there' ? { opacity: 0.45 } : {}) }} />
        <span><b>{r.name}</b><small>{r.depth} · {r.state}</small></span></button>
      {sel === r.id && <><p>{r.say}</p><p className="src">How we know: {r.how}</p></>}</li>)}</ol>
    <h3>Who found the boundaries</h3>
    <p><b>The crust’s floor, 1909.</b> After an earthquake in the Kupa valley in Croatia, Andrija Mohorovičić saw two sets of waves arrive at each station: one through the crust, one faster, that had dipped into denser rock below. The boundary bears his name, the Moho ({cite(P.moho)}).</p>
    <p><b>The core, 1906 and 1914.</b> Richard Oldham saw that waves passing near the Earth’s middle arrive late: there is a core ({cite(P.core)}). Beno Gutenberg measured how deep it starts, about 2,900 km, in 1914 (his paper is not in the registry this atlas checks, so it is named without a link). In 1926 Harold Jeffreys showed it is liquid ({cite(P.liquid)}).</p>
    <p><b>The inner core, 1936.</b> Inge Lehmann noticed faint waves arriving where the liquid core should have left a shadow: they had bounced off a solid ball inside it ({cite(P.inner)}).</p>
    <p className="src">Drawn as the Earth is today, at every moment: the depths are PREM’s, an average for the whole Earth ({cite(P.prem)}).{inner !== 'there' ? ' The inner core is drawn ' + (inner === 'argued' ? 'dashed, because its age is argued.' : 'not at all, because both studies put its birth later.') : ''} The colours are a key, not the rock’s own colours.</p>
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
uniform float uExag, uStretch, uInner, uSel, uPencil, uKnown, uPlates; uniform vec3 uN[3], uSun; 
uniform sampler2D uPl0, uPl1; uniform vec2 uTexel;
in vec3 vQ; flat in int vF;
layout(location = 0) out vec4 o;
const float KT[8] = float[8](0.0, 35.0, 80.0, 220.0, 670.0, 2891.0, 5149.5, 6371.0);
const float KS[8] = float[8](0.0, 260.0, 520.0, 780.0, 1450.0, 3150.0, 5149.5, 6371.0);
float trueOf(float d) { for (int i = 1; i < 8; i++) { float a = mix(KT[i - 1], KS[i - 1], uStretch), b = mix(KT[i], KS[i], uStretch);
  if (d <= b || i == 7) return KT[i - 1] + (KT[i] - KT[i - 1]) * (d - a) / max(b - a, 1e-3); } return d; }
float drawnOf(float z) { for (int i = 1; i < 8; i++) if (z <= KT[i] || i == 7) return mix(mix(KT[i - 1], KS[i - 1], uStretch), mix(KT[i], KS[i], uStretch), (z - KT[i - 1]) / (KT[i] - KT[i - 1])); return z; }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  float r = length(vQ); vec3 d = vQ / max(r, 1e-6); vec2 uv = uvOf(d);
  float land; float e = heightAt(uv, land); bool isLand = land > 0.5;
  if (uKnown < 0.5) { e = 0.0; isLand = true; }
  float top = 1.0 + (isLand ? max(e, 0.0) / 6371000.0 * uExag : 0.0);
  float px = fwidth(r) * 6371.0;                       // (km a pixel, in drawn depth)
  if (r > top + fwidth(r) * 0.5) discard;
  float D = (1.0 - r) * 6371.0, z = D <= 0.0 ? 0.0 : trueOf(D);   // the drawn depth below the sea of the time, and the true depth it stands for
  float moho = uKnown < 0.5 ? ${PREM.moho.toFixed(1)} : isLand || e >= 0.0 ? min(${CRUST.most.toFixed(1)}, ${CRUST.land.toFixed(1)} + ${CRUST.root.toFixed(1)} * max(e, 0.0) / 1000.0)
    : mix(${(CRUST.land - 2).toFixed(1)}, -e / 1000.0 + ${CRUST.ocean.toFixed(1)}, smoothstep(0.3, 2.5, -e / 1000.0));
  float wDeep = !isLand && e < 0.0 ? -e / 1000.0 : 0.0;
  // the layer and its colour (the key's colours, as displayed); the mantle a little darker with depth, the core a little brighter
  int id; vec3 c;
  if (D < 0.0) { id = 1; c = vec3(0.784, 0.706, 0.541); }
  else if (z < wDeep) { id = 0; c = vec3(0.235, 0.471, 0.651); }
  else if (z < moho) { id = 1; c = mix(vec3(0.784, 0.706, 0.541), vec3(0.44, 0.43, 0.42), smoothstep(0.4, 2.0, wDeep)); }
  else if (z < ${PREM.lid.toFixed(1)}) { id = 2; c = vec3(0.482, 0.416, 0.322); }
  else if (z < ${PREM.d670.toFixed(1)}) { id = 3; c = mix(vec3(0.83, 0.50, 0.26), vec3(0.78, 0.44, 0.24), smoothstep(${PREM.d400 - 1}.0, ${PREM.d400 + 1}.0, z)); }
  else if (z < ${PREM.cmb.toFixed(1)}) { id = 4; c = mix(vec3(0.70, 0.35, 0.20), vec3(0.58, 0.27, 0.16), (z - 670.0) / 2221.0); }
  else if (z < ${PREM.icb.toFixed(1)} || uInner < 0.5) { id = 5; c = mix(vec3(0.91, 0.58, 0.20), vec3(0.95, 0.66, 0.24), (z - 2891.0) / 2258.5); }
  else { id = 6; c = vec3(0.95, 0.85, 0.54); }
  vec3 fa = uN[(vF + 1) % 3], fb = uN[(vF + 2) % 3]; float ang = atan(dot(d, fb), dot(d, fa));   // (the angle round the face, for dashes)
  if (id == 6 && uInner < 1.5) c = mix(c, vec3(0.95, 0.66, 0.24), 0.35 + 0.4 * step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 7.0)));   // (argued: hatched)
  // the boundaries: a thin dark line where each layer meets the next (the crust's floor, the plates' floor, the core, the inner core), faint at
  // the mantle's two changes of crystal; never thicker than the layer
  float w = clamp(px * 0.9, 0.0, 60.0);
  float ink = 0.0;
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(moho)))) * step(wDeep, z - 0.001) * 0.75);
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(${PREM.lid.toFixed(1)})))) * 0.55);
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(${PREM.d400.toFixed(1)})))) * 0.2);
  ink = max(ink, (1.0 - smoothstep(0.0, w, abs(D - drawnOf(${PREM.d670.toFixed(1)})))) * 0.35);
  ink = max(ink, (1.0 - smoothstep(0.0, w * 1.4, abs(D - drawnOf(${PREM.cmb.toFixed(1)})))) * 0.8);
  float icb = (1.0 - smoothstep(0.0, w * 1.2, abs(D - drawnOf(${PREM.icb.toFixed(1)})))) * 0.75;
  if (uInner < 1.5) icb *= step(0.5, fract(ang * 6.0));   // (argued: dashed; not yet: none)
  if (uInner < 0.5) icb = 0.0;
  ink = max(ink, icb);
  // the plates' shell cracked where two of the plate model's blocks meet at the rim, while the Plates layer draws their seams on the ground (the
  // model has many small blocks, most of them old joins, not edges that move today: drawn always, the shell read as shattered)
  if ((id == 1 || id == 2) && uPlates > 0.5) { vec4 pl = MIX2(texture(uPl0, uv), texture(uPl1, uv)); ink = max(ink, smoothstep(0.35, 0.8, pl.a) * 0.55); }   // (with the Plates layer on)
  // the layer picked in the card: the others paler
  if (uSel >= 0.0 && float(id) != uSel) c = mix(c, vec3(0.93), 0.55);
  // lit as a cut face is: by the sun of the globe, softly, so the three faces read as three
  vec3 n = uN[vF]; float lt = 0.62 + 0.38 * max(dot(n, uSun), 0.0) + 0.1 * (1.0 - r);
  vec3 col = mix(c, vec3(0.12, 0.09, 0.07), ink) * lt;
  // the evidence lens: all of this is worked out, so it all goes to pencil — paper, a faint tone for each layer, the lines in graphite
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
