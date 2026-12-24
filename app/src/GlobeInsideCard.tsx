// Beneath the ground, in words (GlobeInside.tsx draws it): the card of the Earth's layers, and what a tapped point is. A piece of its own.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Paper } from './GlobeLife';
import { innerAt, LAYER_COL, PREM, R_KM, thicker, VIK_END, vikCss, type Here, type LayerId } from './GlobeInside';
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
