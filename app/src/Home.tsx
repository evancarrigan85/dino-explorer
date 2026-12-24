// The globe home (docs/REBUILD.md › “The globe, its navigation and the systems around it”; Evan, 1 Dec 2026: “Both”):
// this atlas's own globe, full screen, at one moment of the Earth's history, with the timeline floating on it. The globe is
// the map engine of the live atlas moved in whole (app/public/engine/worldmap.js, built by scripts/export-content.mjs from
// tools/source/engine.js): the same plates, coasts, seas, relief and ice, benchmark-tested, so the home never draws a coast
// the data does not hold. On the timeline are the moments the new app can open — the site scenes and the painted events;
// a site's pin rides its plate. Choosing one turns the clock and the globe to it; “Step into it” zooms the live globe in
// and the site's painting takes over.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import sitesJson from './content/sites.json';
import eventsJson from './content/events.json';
import periodsJson from './content/periods.json';
import globeJson from './content/globe.json';
import type { Site } from './types';
import { when as whenWords, type PaintedEvent } from './EventsView';
import { Plate } from './Plate';
import { authors } from './cite';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Engine = any;
const SITES = sitesJson as unknown as Site[], EVENTS = eventsJson as unknown as PaintedEvent[];
interface Spark { lat: number; lon: number; from: number; to: number; kind: 'volcano' | 'impact'; r: number; name: string; note: string; ev: string; papers: { key: string; a: string; b?: string; n: number; y: number; t: string; d: string }[] }
const GLOBE = globeJson as unknown as { labels: [string, number, number, number, number, number][]; oceans: [string, [number, number], [number, number], number, number, number, number][];
  superocean: [string, number, number][]; sparks: Spark[] };
const PERIODS = periodsJson as { id: string; name: string; start: number; end: number; color: string }[];
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// the engine is one classic script; it is loaded once, and draws into canvases that live as long as the page
const engine = (): Engine | null => (window as unknown as { WorldMap?: Engine }).WorldMap || null;
let loading: Promise<Engine> | null = null, started = false, canvases: { map: HTMLCanvasElement; fx: HTMLCanvasElement } | null = null;
export function loadEngine(): Promise<Engine> {
  if (engine()) return Promise.resolve(engine());
  return loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'engine/worldmap.js'; s.onload = () => { (window as unknown as { WorldMapReady: Promise<Engine> }).WorldMapReady.then(ok, no); }; s.onerror = no; document.head.appendChild(s); });
}

// the engine's canvases and words, set up once; the living globe (Globe3D.tsx) starts it too without showing its canvases
export function startEngine(W: Engine) {
  if (!canvases) { canvases = { map: document.createElement('canvas'), fx: document.createElement('canvas') }; canvases.map.className = 'gh-map'; canvases.fx.className = 'gh-fx'; }
  if (started) return;
  W.init(canvases.map, canvases.fx); W.setMode('globe'); started = true;
  // the globe's own words and marks, as the atlas draws them: continents and oceans of each time, and every eruption and impact, named
  W.setLayers({
    labels: GLOBE.labels.map(([text, lat, lon, from, to, size]) => ({ text, from, to, size, at: W.attach(lat, lon, from) })),
    oceans: GLOBE.oceans.map(([text, a, b, from, to, min, k]) => ({ text, from, to, min, k, a: W.attach(a[0], a[1], from), b: W.attach(b[0], b[1], from) })),
    superocean: GLOBE.superocean,
    sparks: GLOBE.sparks.map(s => ({ at: W.attach(s.lat, s.lon, (s.from + s.to) / 2), from: s.from, to: s.to, kind: s.kind, r: s.r, name: s.name, note: s.note, ev: s.ev })),
  });
  (window as unknown as { __globe?: unknown }).__globe = { labels: GLOBE.labels.length, oceans: GLOBE.oceans.length, sparks: GLOBE.sparks.length };   // for app/scripts/check.cjs
}

// the timeline: today to 1,800 million years ago (before that no published model says where the land was), deep time squeezed
export const MAX_T = 1800;
const K = 2.4, tOf = (s: number) => MAX_T * Math.pow(Math.min(1, Math.max(0, s)), K), sOf = (t: number) => Math.pow(Math.min(MAX_T, Math.max(0, t)) / MAX_T, 1 / K);
export const timeWords = (t: number) => t <= 0.00001 ? 'Today' : t < 0.0117 ? `${Math.round(t * 1e6).toLocaleString('en')} years ago`
  : t < 1 ? `${Math.round(t * 1000).toLocaleString('en')} thousand years ago` : `${t < 10 ? +t.toFixed(1) : Math.round(t).toLocaleString('en')} million years ago`;
export const periodAt = (t: number) => PERIODS.find(p => t <= p.start && t >= p.end) || null;

/** a moment the app can open: a site scene (with its place) or a painted event */
interface Moment { id: string; kind: 'site' | PaintedEvent['kind']; t: number; title: string; text: string; img: string; href: string; at?: [number, number]; span?: number }
const KIND_WORDS: Record<Moment['kind'], string> = { site: 'Life at a fossil site', period: 'A place in its period', extinction: 'A mass extinction', crisis: 'A crisis for life', drift: 'Drifting continents', story: 'How the land was made' };
const MOMENTS: Moment[] = [
  ...SITES.filter(s => s.painting).map(s => ({ id: s.id, kind: 'site' as const, t: s.t, title: 'Life at ' + s.name.replace(/^The /, 'the '), text: s.blurb, img: s.painting!.f, href: '#/site/' + s.id + '/from-globe', at: s.at, span: 5 })),
  ...EVENTS.map(e => ({ id: e.id, kind: e.kind, t: e.t, title: e.title, text: e.text.split(/(?<=\.)\s/)[0], img: e.f, href: '#/events/' + e.id, at: e.at })),
].sort((a, b) => b.t - a.t);
const firstMoment = () => { const m = location.hash.match(/^#\/at\/([0-9.]+)/); return m ? Math.min(MAX_T, +m[1]) : SITES[0] ? SITES[0].t : 66; };

export function Home() {
  const host = useRef<HTMLDivElement>(null), [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  // the site of the opening moment is shown at once on a wide screen; a phone opens on the globe alone (the card would cover it)
  const [t, setT] = useState(firstMoment), [sel, setSel] = useState<Moment | null>(() => innerWidth < 768 ? null : MOMENTS.find(m => m.kind === 'site' && Math.abs(m.t - firstMoment()) < 0.01) || null);
  const tween = useRef(0), tRef = useRef(t); tRef.current = t;
  const [spark, setSpark] = useState<Spark | null>(null);   // an eruption or impact tapped on the globe
  const [plate, setPlate] = useState<PaintedEvent | null>(null);   // a painting risen over the globe (Plate.tsx)
  useEffect(() => { document.title = 'Before Us — the Earth through time'; }, []);

  // the engine: loaded once, its canvases kept, put back here whenever the home is shown
  useEffect(() => {
    let live = true;
    loadEngine().then(W => {
      if (!live || !host.current) return;
      startEngine(W); host.current.prepend(canvases!.map, canvases!.fx); W.setMode('globe');
      W.setMotion(!reduceMotion()); W.resetView(); W.setTime(tRef.current);
      const s = MOMENTS.find(m => m.at && Math.abs(m.t - tRef.current) <= (m.span || 0)); if (s && s.at) W.lookAtLL(s.at[1], s.at[0]);
      setReady(true);
    }).catch(() => setFailed(true));
    return () => { live = false; cancelAnimationFrame(tween.current); const W = engine(); if (W) W.onPick = null; if (canvases) { canvases.map.remove(); canvases.fx.remove(); } };
  }, []);

  // the time, the sites of the moment on their plates, and a tap on one
  const atOf = useMemo(() => new Map<string, unknown>(), []);
  useEffect(() => {
    const W = engine(); if (!W || !ready) return;
    W.setTime(t);
    const near = MOMENTS.filter(m => m.kind === 'site' && m.at && Math.abs(m.t - t) <= (m.span || 0));   // an event's place is marked by its own eruption or impact
    W.setLayers({ places: near.map(m => { if (!atOf.has(m.id)) atOf.set(m.id, W.attach(m.at![0], m.at![1], m.t)); return { key: 'moment:' + m.id, at: atOf.get(m.id), name: m.title.replace(/^Life at the /, 'The '), label: true }; }) });
    W.select(sel ? 'moment:' + sel.id : null);
    W.onPick = (h: { place?: { key: string }; spark?: { ev: string } } | null) => {
      if (h && h.spark) { setSpark(GLOBE.sparks.find(s => s.ev === h.spark!.ev && Math.abs(s.from - (h.spark as unknown as Spark).from) < 1e-6) || null); setSel(null); return; }
      const id = h && h.place && h.place.key.startsWith('moment:') ? h.place.key.slice(7) : null; if (id) { setSel(MOMENTS.find(m => m.id === id) || null); setSpark(null); } };
    try { history.replaceState(null, '', '#/at/' + (+t.toFixed(t < 1 ? 4 : 1))); } catch { /* the address is a convenience */ }
  }, [t, ready, sel, atOf]);

  /** turn the clock to a moment (gliding through time, in the timeline's own squeezed scale), then the globe to its place */
  const go = useCallback((m: Moment) => {
    const W = engine(); setSel(m); setSpark(null); cancelAnimationFrame(tween.current);
    // a site turns the globe to where it is drawn; a period's place is carried back on its plate to where it lay then
    const end = () => { if (W && m.at) { if (m.kind === 'period') W.lookAt(W.attach(m.at[0], m.at[1], m.t)); else W.lookAtLL(m.at[1], m.at[0]); } };
    if (reduceMotion() || !W) { setT(m.t); end(); return; }
    const a = sOf(tRef.current), b = sOf(m.t), t0 = performance.now(), dur = 700 + 900 * Math.min(1, Math.abs(b - a) * 2);
    const step = (now: number) => { const k = Math.min(1, (now - t0) / dur), e = k * k * (3 - 2 * k); W.interact(); setT(tOf(a + (b - a) * e)); if (k < 1) tween.current = requestAnimationFrame(step); else { setT(m.t); end(); } };
    tween.current = requestAnimationFrame(step);
  }, []);
  /** step into a site: the live globe turns the site to the middle and zooms in on it, then its painting takes over */
  const [entering, setEntering] = useState(false);
  const enter = (m: Moment, e: React.MouseEvent) => {
    const W = engine(); if (!W || m.kind !== 'site' || reduceMotion()) return;
    e.preventDefault(); setEntering(true); W.lookAtLL(m.at![1], m.at![0]);
    const r = canvases!.map.getBoundingClientRect(), at = atOf.get(m.id), t0 = performance.now(); let z0 = 0;
    const centred = () => { const ll = at && W.locate(at, tRef.current), p = ll && W._screen(ll[0], ll[1]); return !p || Math.hypot(p[0] - r.width / 2, p[1] - r.height / 2) < 12; };
    const step = (now: number) => {
      if (!z0 && (centred() || now - t0 > 1600)) z0 = now;
      if (z0) { W.zoomAt(r.width / 2, r.height / 2, 1.075); if (now - z0 > 900) { location.hash = m.href; return; } }
      tween.current = requestAnimationFrame(step);
    };
    tween.current = requestAnimationFrame(step);
  };

  // the moments on the timeline: where two would overlap, the later one steps up a row
  const track = useRef<HTMLDivElement>(null), [tw, setTw] = useState(800);
  useEffect(() => { const el = track.current; if (!el) return; const f = () => setTw(el.clientWidth); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const rows = useMemo(() => { const size = tw < 500 ? 34 : 42, last: number[] = [], out = new Map<string, number>();
    for (const m of [...MOMENTS].sort((a, b) => a.t - b.t)) { const x = sOf(m.t) * tw; let r = 0; while (last[r] !== undefined && x - last[r] < size) r++; last[r] = x; out.set(m.id, r); }
    return out; }, [tw]);
  const nRows = Math.max(1, ...[...rows.values()].map(r => r + 1));
  // the card keeps clear of the timeline, however tall its rows make it
  const timeBox = useRef<HTMLElement>(null), [timeH, setTimeH] = useState(150);
  useEffect(() => { const el = timeBox.current; if (!el) return; const f = () => setTimeH(el.offsetHeight); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const P = periodAt(t), here = MOMENTS.filter(m => Math.abs(sOf(m.t) - sOf(t)) < 0.004);
  return <main className={'globe-home' + (entering ? ' entering' : '')} ref={host} style={{ ['--ghTimeH' as string]: timeH + 'px' }}>
    <header className="gh-head">
      <h1>Before Us</h1>
      <p>The Earth through time — every coast where the evidence puts it. A preview of the new atlas.</p>
      <a className="gh-plates" href="#/events">The periods, painted <span aria-hidden="true">→</span><small>A real place in each, Cambrian to Ice Age, and the great events</small></a>
      {t <= 540 && <a className="gh-3d" href={'#/globe3d/' + (+t.toFixed(t < 1 ? 3 : 0))}>See this moment on the living globe <span aria-hidden="true">→</span></a>}
    </header>
    {failed && <p className="gh-fail">The globe could not load. <a href="#/events">See the great events</a>.</p>}

    {sel && <aside className={'gh-card k-' + sel.kind} aria-label={sel.title}>
      <button className="x" onClick={() => setSel(null)} aria-label="Close">✕</button>
      {sel.img && (sel.kind === 'site' ? <img src={sel.img} alt="" /> : <button className="gh-pic" onClick={() => setPlate(EVENTS.find(x => x.id === sel.id) || null)} aria-label={'See the painting: ' + sel.title}><img src={sel.img} alt="" /></button>)}
      <div>
        <span className="gh-kind">{KIND_WORDS[sel.kind]}</span>
        <h2>{sel.title}</h2>
        <p className="gh-when2">{sel.kind === 'site' ? SITES.find(s => s.id === sel.id)!.when : whenWords(sel.t)}</p>
        <p>{sel.text}</p>
        <a className="gh-go" href={sel.href} onClick={e => { if (sel.kind !== 'site') { e.preventDefault(); setPlate(EVENTS.find(x => x.id === sel.id) || null); } else enter(sel, e); }}>{sel.kind === 'site' ? 'Step into it →' : 'See the painting →'}</a>
      </div>
    </aside>}

    {spark && !sel && <aside className={'gh-card k-spark'} aria-label={spark.name}>
      <button className="x" onClick={() => setSpark(null)} aria-label="Close">✕</button>
      <div>
        <span className="gh-kind">{spark.kind === 'impact' ? 'An asteroid impact' : 'Volcanic eruptions'}</span>
        <h2>{spark.name}</h2>
        <p className="gh-when2">{spark.kind === 'impact' ? whenWords(spark.from) : 'Starting ' + whenWords(spark.from)}</p>
        <p>{spark.note}</p>
        {(() => { const m = MOMENTS.find(x => x.at && Math.abs(x.at[0] - spark.lat) < 0.01 && Math.abs(x.at[1] - spark.lon) < 0.01); return m ? <a className="gh-go" href={m.href}>See the painting →</a> : null; })()}
        <p className="gh-src">How we know: {spark.papers.map((r, i) => <span key={r.key}>{i ? '; ' : ''}<a href={'https://doi.org/' + r.d} target="_blank" rel="noopener" title={r.t}>{authors(r.a, r.n, r.b)} {r.y}</a></span>)}.</p>
      </div>
    </aside>}

    <section className="gh-time" aria-label="When" ref={timeBox}>
      <div className="gh-now">
        <b>{timeWords(t)}</b>
        {P && <span><i style={{ background: P.color }} />{P.name}</span>}
        {here.length > 0 && !sel && <button className="link" onClick={() => setSel(here[0])}>{here[0].title} — here</button>}
      </div>
      <div className="gh-track" ref={track} style={{ height: 66 + (nRows - 1) * 36 }}>
        <div className="gh-bands" aria-hidden="true">{PERIODS.filter(p => p.end < MAX_T).map(p => <i key={p.id} title={p.name}
          style={{ left: sOf(p.end) * 100 + '%', width: (sOf(Math.min(MAX_T, p.start)) - sOf(p.end)) * 100 + '%', background: p.color }} />)}</div>
        <input type="range" min={0} max={1000} step={1} value={Math.round(sOf(t) * 1000)} aria-label="When" aria-valuetext={timeWords(t)}
          onChange={e => { cancelAnimationFrame(tween.current); const W = engine(); if (W) W.interact(); setT(tOf(+e.target.value / 1000)); }} />
        <div className="gh-moments">{MOMENTS.map(m => <button key={m.id} className={'gh-moment k-' + m.kind + (sel && sel.id === m.id ? ' on' : '')}
          style={{ left: sOf(m.t) * 100 + '%', top: (nRows - 1 - (rows.get(m.id) || 0)) * 36 }} onClick={() => go(m)} aria-label={m.title + ', ' + whenWords(m.t)} title={m.title}>
          {m.img ? <img src={m.img} alt="" /> : null}</button>)}</div>
      </div>
      <div className="gh-scale" aria-hidden="true">{[0, 1, 10, 66, 252, 541, 1000, 1800].map(x => <span key={x} className={x === 1 ? 'minor' : undefined} style={{ left: sOf(x) * 100 + '%' }}>{x === 0 ? 'Today' : x.toLocaleString('en')}</span>)}<em>million years ago</em></div>
    </section>
    <p className="gh-note">The globe is this atlas’s own map: the continents where published plate models put them, the seas and heights from published maps of the ancient Earth. Before 1,800 million years ago no model says where the land was. <a href="https://evancarrigan85.github.io/dino-explorer/" target="_blank" rel="noopener">The full atlas</a> says how it is made.</p>
    {plate && <Plate e={plate} onClose={() => setPlate(null)} />}
  </main>;
}
