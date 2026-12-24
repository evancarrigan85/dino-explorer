// The Earth's engine and its clock, for every screen that shows a globe: the atlas's own map (app/public/engine/worldmap.js), fetched once; its names and marks; and the words for a time.
import periodsJson from './content/periods.json';
import globeJson from './content/globe.json';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Engine = any;
export interface Spark { lat: number; lon: number; from: number; to: number; kind: 'volcano' | 'impact'; r: number; name: string; note: string; ev: string; papers: { key: string; a: string; b?: string; n: number; y: number; t: string; d: string }[] }
export const GLOBE = globeJson as unknown as { labels: [string, number, number, number, number, number][]; oceans: [string, [number, number], [number, number], number, number, number, number][];
  superocean: [string, number, number][]; sparks: Spark[] };
export const PERIODS = periodsJson as { id: string; name: string; start: number; end: number; color: string }[];
export const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// the engine is one classic script; it is loaded once, and draws into canvases that live as long as the page
export const engine = (): Engine | null => (window as unknown as { WorldMap?: Engine }).WorldMap || null;
let loading: Promise<Engine> | null = null, started = false;
export let canvases: { map: HTMLCanvasElement; fx: HTMLCanvasElement } | null = null;
export function loadEngine(): Promise<Engine> {
  if (engine()) return Promise.resolve(engine());
  return loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'engine/worldmap.js'; s.onload = () => ok((window as unknown as { WorldMapReady?: Promise<Engine> }).WorldMapReady || engine()); s.onerror = no; document.head.appendChild(s); });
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
const K = 2.4;
export const tOf = (s: number) => MAX_T * Math.pow(Math.min(1, Math.max(0, s)), K), sOf = (t: number) => Math.pow(Math.min(MAX_T, Math.max(0, t)) / MAX_T, 1 / K);
export const timeWords = (t: number) => t <= 0.00001 ? 'Today' : t < 0.0117 ? `${Math.round(t * 1e6).toLocaleString('en')} years ago`
  : t < 1 ? `${Math.round(t * 1000).toLocaleString('en')} thousand years ago` : `${t < 10 ? +t.toFixed(1) : Math.round(t).toLocaleString('en')} million years ago`;
export const periodAt = (t: number) => PERIODS.find(p => t <= p.start && t >= p.end) || null;
