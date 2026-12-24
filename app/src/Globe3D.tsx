// The living globe (a pilot; Evan, 7 Dec 2026: “Why can't we leverage threejs” — “Yes proceed. Need to look amazing though”).
// The Earth at one moment, in three.js: the relief of the elevation maps raised on a sphere, lit by a sun, under a thin
// sky. It draws only this atlas's own evidence, read from the map engine (app/public/engine/worldmap.js): where each cell
// of the elevation maps lay and how high it stood (WorldMap.globeCells: Scotese & Wright 2018 on the Merdith et al. 2021
// plates), the land as the map draws it from today's coasts carried on their plates, the ice of the time and, for the
// last few thousand years, today's measured landscapes (WorldMap.globeLayers). What is a sketch says so in “How this
// globe is made”: the land's colours before recorded history, the fine ridges on the mountains, the height scale and the
// light. No clouds: nothing says where they were.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GlobeControls } from './globeControls';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadEngine, startEngine, timeWords, periodAt } from './earth';
import { Speed } from './Speed';
import type { DialMark } from './TimeDial';
import { TimeScrub, T_MAX, TRUTH_KEY, playPace, playStep } from './TimeScrub';
import { Q, HOW_TITLE, type HowId, type HowCtx } from './GlobeHow';
import { SurePanel, sureWords } from './GlobeSure';
import type { FindItem } from './GlobeFind';
import { tempAt, warmthOf, thenIn, thenOf, ledeOf, YouRow, YouNote, type First, type TownSay, type Share, type Engine as ThenEngine } from './GlobeThen';
import { FACE_VS, FACE_FS, cutFrame, innerAt, drawnOf, trueOf, R_KM, PREM, loadTomo, loadLitho, tomoWeight, dvsAt, lithoAt, partAt,
  type LayerId, type Here, type Tomo, type Litho } from './GlobeInside';
import periodsJson from './content/periods.json';
import { SiteStory, siteAt, siteById } from './GlobeSite';
import { SceneRow, sceneHref } from './GlobeDoor';
import { PlaceStory, castOf, groupsOf, rowsOf, tiesOf, weatherSay, recordSay, standSay, castTitle, whereWords, siteName, castSize, edgeSay, landOf, SPOT_KM, type Cast, type CastRow } from './GlobePlace';
import { Alongside, Meals, loadTogether, loadWebs, withRows, withWord, mealsOf, linkWord, farOf, movedWords, latWord, type Together, type Web, type Moves } from './GlobeTogether';
import { loadLife, loadTrees, loadRanges, treeOf, alive, standsAt, homeT, best, silUrl, monoOf, GROUP, type Life, type Paper, type Tree, type Ranges } from './GlobeLife';
import { EVENTS, SITES } from './atlas';
import { cardOf } from './pictures';
import { piece } from './pieces';
import type { InsidePapers } from './GlobeInsideCard';
import globeJson from './content/globe.json';
import { authors } from './cite';
import { seen, Seen } from './seen';

// the cards the globe opens are a piece of their own (GlobeCards.ts), asked for as soon as it has drawn its first moment; one that is opened sooner comes a moment later
let CARDS: typeof import('./GlobeCards') | null = null; const cards = () => import('./GlobeCards').then(m => CARDS = m), GONE = <aside className="g3-info lf"><p>This card did not come through. <button className="link" onClick={() => location.reload()}>Try again</button></p></aside>;
const LifeList = piece(() => cards().then(m => m.LifeList), null, GONE), LifeCard = piece(() => cards().then(m => m.LifeCard), null, GONE), Branch = piece(() => cards().then(m => m.Branch), null, GONE), TreeView = piece(() => cards().then(m => m.TreeView), null, GONE);
const GlobeFind = piece(() => cards().then(m => m.GlobeFind), null, GONE), ThenCard = piece(() => cards().then(m => m.ThenCard), null, GONE), TimeDial = piece(() => cards().then(m => m.TimeDial), null, null);
const WebView = piece(() => cards().then(m => m.WebView), null, GONE), InsideCard = piece(() => cards().then(m => m.InsideCard), null, GONE), HowWords = piece(() => cards().then(m => m.HowWords), null, <p>These words did not come through. Close this and load the page again.</p>);
const wantCards = () => { for (const p of [LifeList, LifeCard, Branch, TreeView, WebView, InsideCard, HowWords, GlobeFind, ThenCard, TimeDial]) p.want().catch(() => {}); };   // (a card that is not drawn yet is asked for again when it is opened)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Engine = any;
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const NORTH = 0.5 * Math.PI / 180;   // (north turned less than half a degree is north up)
const EXAG = 22;                                         // heights drawn 22 times taller than they are (said on the page)
const MOMENTS: { t: number; label: string; at?: [number, number]; aim?: string }[] = [   // aim: turn to that eruption or impact, where it lay then
  { t: 0, label: 'Today' },
  { t: 0.001908, label: 'Rome and Han China', at: [36, 60] },   // 117 CE: the Roman Empire at its greatest reach, the Han near theirs
  { t: 0.021, label: 'The Ice Age', at: [50, -35] },
  { t: 66, label: 'The asteroid', aim: 'Chicxulub impact' },
  { t: 200, label: 'Pangaea splits', aim: 'Central Atlantic eruptions' },
  { t: 252, label: 'Pangaea' },
  { t: 500, label: 'The Cambrian', aim: 'the Burgess Shale sea' },
  { t: 700, label: 'Snowball Earth' },
];
// land before recorded history: the atlas's sketch of climate belts (engine hxState), in the colours of land seen from space
const LOOK: Record<string, [number, number, number]> = {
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
interface PastLake { id: string; name: string; level: number | string; lon: number; lat: number }
interface WaterCount { rivers: number; shelf: number; lakes: number; marsh: number; salt: number; past: number }

// the atlas's own names and places: continents and oceans of each age, the painted places (a fossil site, a real place in each
// period, how a landscape was made) and every great eruption and impact, each with its papers — all carried on their plates
interface Spark { lat: number; lon: number; from: number; to: number; kind: 'volcano' | 'impact'; r: number; name: string; note: string; ev: string; papers: { key: string; a: string; b?: string; n: number; y: number; t: string; d: string }[] }
const GLOBE = globeJson as unknown as { labels: [string, number, number, number, number, number][]; oceans: [string, [number, number], [number, number], number, number, number, number][];
  superocean: [string, number, number][]; sparks: Spark[]; towns: [string, number, number][]; lakes: Record<string, Spark['papers']>;
  climate: { temp: number[]; today: number; papers: { temp: Paper[]; sea: Paper[]; seas: Paper[]; time: Paper[]; land: Paper[]; pangaea: Paper[]; lpia: Paper[]; devIce: Paper[]; seeds: Paper[]; sil: Paper[]; firstPlants: Paper[]; hirn: Paper[]; found: Paper[] } }; firsts: First[];
  inside: { papers: InsidePapers }; you: { papers: Paper[] } };
// (the firsts and lasts of life, `First`, and the temperature curve's reading, `tempAt`, are in GlobeThen.tsx with the words made from them)
// the papers of the sea at times: the coast maps that push the shore out to the sea's fossils, and the database of the fossils themselves
const REACH_P = GLOBE.climate.papers.seas.filter(p => p.key === 'kocsis2021'), PBDB_P = GLOBE.climate.papers.seas.filter(p => p.key === 'peters2016pbdb');
// the climate of a built moment: Earth's average temperature (null before 540 million years ago), the sea level of the last 3.6 million years, and the
// share of the continents under the sea
interface Clim { t: number; T: number | null; sl: number | null; share: Share | null }
interface Place { id: string; title: string; t: number; text: string; img: string; href: string; at: [number, number]; where?: string; dio?: boolean; side?: boolean }
const PLACES: Place[] = [
  ...SITES.filter(x => x.at).map(x => ({ id: x.id, title: 'Life at ' + x.name.replace(/^The /, 'the '), t: x.t, text: x.blurb, img: x.painting ? x.painting.f : '', href: '#/site/' + x.id, at: x.at, where: x.where, dio: !!x.dio, side: !!x.side, stand: !!x.stand })),
  ...EVENTS.filter(e => e.at && e.kind !== 'extinction')   // an extinction's place is its eruption or impact
    .map(e => ({ id: e.id, title: e.title, t: e.t, text: e.text, img: e.f, href: '#/events/' + e.id, at: e.at!, where: e.place })),
];
type Pick = { place: Place } | { spark: Spark } | { town: true } | { fact: First } | { empire: Empire } | { city: CityNow } | { belief: Belief } | { route: Route } | { work: Work };
const togRef: { current: { t: Together | null; w: Web[] | null } } = { current: { t: null, w: null } };
const placeRef: { current: Info | null } = { current: null };   // (the open place card, read by the test hook `place()`)   // (found alongside and the food webs, once fetched: read by the test hook)
type LifeView = { k: 'list' } | { k: 'card'; x: Life } | { k: 'branch'; path: string } | { k: 'tree'; id: string; sel?: string } | { k: 'web'; id: string; sel?: string };
// something to go to once its moment is built: a mark to turn to (by its name), an animal's site, a card to open, or a shared link's view
interface Aim { t: number; dive?: Place; text?: string; life?: Life; pick?: Pick; view?: number[] }
// a link to this moment (Evan, 15 Dec 2026: “shareable links”): #/globe3d/<million years ago>?v=<lat>,<lon>,<distance>[,<north's turn, degrees>]&town=<name>,<lat>,<lon>&open=<kind>:<id>&sure=<0–2>
// (open=then: “The Earth, then”, the moment in words and figures)
// — the time, where the globe is turned, the town followed and the card open; read once when the page opens, then the address keeps the time only
interface Shared { view?: number[]; town?: Town; open?: [string, string]; sure?: number }
const readShare = (h: string): Shared => { const q = h.split('?')[1]; if (!q) return {}; const P = new URLSearchParams(q), out: Shared = {};
  const v = (P.get('v') || '').split(',').map(Number); if ((v.length === 3 || v.length === 4) && v.every(Number.isFinite) && Math.abs(v[0]) <= 90) out.view = v;
  const tw = (P.get('town') || '').split(','); if (tw.length >= 3) { const lon = +tw.pop()!, lat = +tw.pop()!, name = tw.join(',').trim().slice(0, 60); if (name && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) out.town = { name, lat, lon }; }
  const o = P.get('open'), k = o ? o.indexOf(':') : -1; if (o && k > 0) out.open = [o.slice(0, k), o.slice(k + 1)]; else if (o === 'then') out.open = ['then', ''];   // (“The Earth, then” has no id: the moment is the address's own)
  const su = +(P.get('sure') || ''); if (su > 0 && su <= 2) out.sure = su;   // (the evidence lens, “How sure are we?”)
  return out; };
// “Where was my town?”: a place on today's map, carried back on its plate (as the atlas map's pin), how far it went, and what lay there
interface Town { name: string; lat: number; lon: number }
interface TownCard { name: string; t: number; then: [number, number] | null; today: [number, number]; km: number; ground: string; known: boolean; land: boolean | null }
// the town as “The Earth, then” says it: how far from the equator its ground lay, whether that was land, and whether the Ice Age's ice lay on it
const townSay = (c: TownCard | null, underIce: (lat: number, lon: number, t: number) => number): TownSay | null => c ? { name: c.name, lat: c.then ? c.then[0] : null, land: c.land,
  ice: !!c.then && c.t <= 3.6 && underIce(c.then[0], c.then[1], c.t) >= 0.5 } : null;
const TOWN_KEY = 'beforeus.globe3d.town', BAR_KEY = 'beforeus.globe3d.timebar';
// the town of this atlas's list nearest a place of today, within 800 km, in words (“near Delhi”): a followed ground is named by it, so a pin
// remembered on the device says where it is (Evan, 15 Dec 2026: “it was showing I was in like India” — a ground once followed and kept, named
// only “This ground”, read as his own town)
const kmApart = (a1: number, o1: number, a2: number, o2: number) => { const D = Math.PI / 180, h = Math.sin((a2 - a1) * D / 2) ** 2 + Math.cos(a1 * D) * Math.cos(a2 * D) * Math.sin((o2 - o1) * D / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
const NEAR_KM = 150;
const nearTown = (lat: number, lon: number) => { let n = '', bd = 800; for (const [name, a, o] of GLOBE.towns) { const d = kmApart(lat, lon, a, o); if (d < bd) { bd = d; n = name; } } return n ? (bd < 30 ? 'at ' + n : bd < NEAR_KM ? 'near ' + n : 'about ' + Math.round(bd / 50) * 50 + ' km from ' + n) : ''; };
// (“near” only within NEAR_KM: a place 430 km from Madrid, by the sea beside Barcelona, read as “near Madrid”; further off it gives the distance)
// a place card's first line, in plain words: land or sea and how high or deep, how far from the equator it lay, and where that ground is today
// (the share eval, 16 Dec 2026: the card had led with degrees and “Block 90 of the model”)
const placeLead = (i: { lat: number; t: number; e?: number | null; unknown?: boolean; today?: [number, number] | null }) => {
  const e = i.e, m = (x: number) => (Math.round(Math.abs(x) / 10) * 10).toLocaleString('en');
  const what = e == null || e !== e ? 'Ground of unknown height' : i.unknown ? (e < 0 ? 'Sea of unknown depth' : 'Land of unknown height')
    : e >= 0 ? `Land ${m(e)} m above the sea of the time` : e > -200 ? `Shallow sea, about ${m(e)} m deep` : `Sea about ${m(e)} m deep`;
  const la = Math.round(Math.abs(i.lat)), where = la < 2 ? 'on the equator' : la > 87 ? `at the ${i.lat > 0 ? 'North' : 'South'} Pole` : `${la}° ${i.lat > 0 ? 'north' : 'south'} of the equator`;
  const n = i.today && i.t > 0.5 ? nearTown(i.today[0], i.today[1]) : '';
  return `${what}, ${where}.` + (i.today && i.t > 0.5 ? ` Today this ground is ${n || `at ${deg(i.today[0], 'N', 'S')}, ${deg(i.today[1], 'E', 'W')}`}.` : '');
};
const groundName = (lat: number, lon: number) => { const n = nearTown(lat, lon); return n ? 'Ground ' + n : `Ground at ${deg(lat, 'N', 'S')}, ${deg(lon, 'E', 'W')}`; };
const savedTown = (): Town | null => { try { const v = JSON.parse(localStorage.getItem(TOWN_KEY) || 'null'); return v && typeof v.lat === 'number' && typeof v.lon === 'number' ? (v.name === 'This ground' ? { ...v, name: groundName(v.lat, v.lon) } : v) : null; } catch { return null; } };
const kmBetween = (a: THREE.Vector3, b: THREE.Vector3) => Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 6371;
const near = (P: Place, t: number) => Math.abs(P.t - t) <= Math.max(0.1 * P.t, 0.006);
const OVER_DIST = 1.9, OVER_COS = Math.cos(8 * Math.PI / 180);   // “close over a place”: the camera nearer than this (the Earth's radius is 1), within 8° of the place
const during = (s: Spark, t: number) => { const pad = 0.02 * t + 0.0001; return t <= s.from + pad && t >= s.to - pad; };
const spanWords = (s: Spark) => { const w = (x: number) => x < 0.0117 ? `${Math.round(x * 1e6).toLocaleString('en')} years ago` : x < 1 ? `${Math.round(x * 1000).toLocaleString('en')} thousand years ago` : `${+x.toFixed(x < 10 ? 2 : 1)} million years ago`;
  return s.from - s.to < 0.0001 ? w((s.from + s.to) / 2) : `From ${w(s.from).replace(/ ago$/, '')} to ${w(s.to)}`; };

// the classic view: the atlas page as it was before the living globe, beside this app on the live site (atlas/ is the built app; tools/source builds the page)
const CLASSIC = '../dino-explorer.html';
const GW = 720, GH = 360;
const POLE_COS = Float64Array.from({ length: GW }, (_, x) => Math.cos(((x + 0.5) / 2 - 180) * Math.PI / 180)), POLE_SIN = Float64Array.from({ length: GW }, (_, x) => Math.sin(((x + 0.5) / 2 - 180) * Math.PI / 180));
// the climate rocks (Boucot, Chen & Scotese 2013; app/public/data/rocks.json, from tools/source/rocks-data.js by export-content.mjs): rocks that
// form in only one kind of climate, each row kind, latitude/cell, longitude/cell, from, to (million years ago). Fetched when first wanted.
interface RockData { cell: number; rows: number[]; papers: Paper[] }
let rocksP: Promise<RockData | null> | null = null;
const loadRocks = () => rocksP || (rocksP = fetch(import.meta.env.BASE_URL + 'data/rocks.json').then(r => r.ok ? r.json() : null, () => null));
// each kind as a map symbol: coal a green square, salt and desert crusts a sand diamond, hot-climate clays a red-earth disc (laterite's own colour),
// glacial rubble a white triangle
const ROCK_KINDS: { name: string; says: string; col: string }[] = [
  { name: 'coal', says: 'a swampy forest grew here', col: '#4f9a52' }, { name: 'salt or desert crust', says: 'it was dry', col: '#e8c77a' },
  { name: 'hot-climate clays (bauxite, laterite, kaolin)', says: 'it was hot and wet', col: '#cf6a3e' }, { name: 'rubble dropped by glaciers', says: 'there was ice', col: '#f2f6fa' }];
const RockGlyph = ({ k }: { k: number }) => <svg className="rk" viewBox="-6 -6 12 12" width="12" height="12" aria-hidden="true" fill={ROCK_KINDS[k].col} stroke="#10161c" strokeWidth="1.3">
  {k === 0 ? <rect x="-4" y="-4" width="8" height="8" /> : k === 1 ? <path d="M0 -5.2L5.2 0L0 5.2L-5.2 0Z" /> : k === 2 ? <circle r="4.4" /> : <path d="M0 -5L5 4L-5 4Z" />}
</svg>;
// recorded history (app/public/data/history.json, made by export-content.mjs from the atlas page's data_history.js and cities-data.js): the
// empires and kingdoms, each sketched at one or more dates, and the great cities' counts. Fetched when the globe first reaches the last 5,700 years.
interface Stage { year: number; until: number; polys: [number, number][][]; note: string }
interface Empire { id: string; name: string; icon: string; kind: string; from: number; to: number; peak: number; area: number | null; cap: [number, number, string]; where: string;
  color: string; story: string; legacy: string; debate: string; staged: boolean; stages: Stage[]; papers: Paper[] }
interface HistCity { name: string; lat: number; lon: number; sure: number; c: number[]; m: number[]; then: [number, number, string][] }
// the beliefs (where each began, and the places it had reached by each date), the great trade routes (their main stops, joined by straight hops)
// and the great works (a monument's place; a wall's or a road's course too), as the atlas map's Humans tab has them
interface Belief { id: string; fam: string; name: string; year: number; end: number | null; when: string; where: string; origin: [number, number, string] | null; who: string;
  idea: string; spread: [number, number, number, string][]; today: string; know: string; debate: string; grew: string[]; papers: Paper[] }
interface Route { id: string; name: string; from: number; to: number; color: string; label: [number, number]; paths: [number, number][][]; goods: string; story: string;
  legacy: string; know: string; debate: string; papers: Paper[] }
interface Work { id: string; name: string; year: number; done: number; end: number | null; at: [number, number]; where: string; who: string; story: string; know: string;
  debate: string; wrong: string; left: string; legacy: string; line: 'wall' | 'road' | null; paths: [number, number][][] | null; papers: Paper[] }
interface HistData { empires: Empire[]; cities: HistCity[]; cityPapers: Paper[]; sketchPapers: Paper[]; beliefs: Belief[]; families: { id: string; name: string; sub: string }[];
  routes: Route[]; works: Work[] }
const belNow = (b: Belief, y: number) => y >= b.year && (b.end == null || y <= b.end), rtNow = (r: Route, y: number) => y >= r.from && y <= r.to,
  wkNow = (w: Work, y: number) => y >= w.year && (w.end == null || y <= w.end);
type CityRaw = { C: HistCity; pop: number; lo: number; hi: number; year: number; at: number | null; name: string };   // (WorldMap.citiesAt, as the atlas map counts them)
interface CityNow { name: string; today: string | null; pop: number; lo: number; hi: number; year: number; at: number | null; sure: number; rank: number; peak: [number, number]; papers: Paper[] }
const NOW_YEAR = 2025, HIST_T = 0.0058;                  // the atlas page's own reckoning: the great cities' counts begin in 3700 BCE
const yearOf = (t: number) => NOW_YEAR - t * 1e6, tOfYear = (y: number) => Math.max(0, (NOW_YEAR - y) / 1e6);
const fmtYear = (y: number) => { y = Math.round(y); return y < 0 ? -y + ' BCE' : y === 0 ? '1 BCE' : y + ' CE'; };
let histP: Promise<HistData | null> | null = null;
const loadHist = () => histP || (histP = fetch(import.meta.env.BASE_URL + 'data/history.json').then(r => r.ok ? r.json() : null, () => null)
  .then((d: (Omit<HistData, 'cities'> & { cities: [string, number, number, number, number[], number[], [number, number, string][]][] }) | null) =>
    d && { ...d, cities: d.cities.map(([name, lat, lon, sure, c, m, then]) => ({ name, lat, lon, sure, c, m, then })) }));
// the sketch an empire has at a year: each holds from its own date until the next one's (as on the atlas map: the border jumps, it is never drawn moving)
const stageAt = (e: Empire, y: number) => y < e.from || y > e.to ? null : e.stages.filter(st => st.year <= y + 0.5 && y <= st.until).pop() || null;
const peopleWords = (n: number) => n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString('en') + ' million' : (n >= 1e5 ? Math.round(n / 1e4) * 1e4 : Math.round(n / 1e3) * 1e3).toLocaleString('en');
const ordinal = (k: number) => k + (['th', 'st', 'nd', 'rd'][k % 10 > 3 || [11, 12, 13].includes(k % 100) ? 0 : k % 10]);
const cityNow = (k: CityRaw, rank: number, papers: Paper[]): CityNow => { let peak: [number, number] = [0, 0]; for (const s of [k.C.c, k.C.m]) for (let i = 0; i < s.length; i += 2) if (s[i + 1] > peak[1]) peak = [s[i], s[i + 1]];
  return { name: k.name, today: k.name !== k.C.name ? k.C.name : null, pop: k.pop, lo: k.lo, hi: k.hi, year: k.year, at: k.at, sure: k.C.sure, rank, peak, papers }; };
const cite = (ps: Paper[]) => ps.map((r, i) => <span key={r.key}>{i ? '; ' : ''}<a href={'https://doi.org/' + r.d} target="_blank" rel="noopener" title={r.t}>{authors(r.a, r.n, r.b)} {r.y}</a></span>);
interface Layers { relief: boolean; plates: boolean; motion: boolean; fossils: boolean; rocks: boolean; ice: boolean; sky: boolean; names: boolean; places: boolean; life: boolean; waters: boolean; empires: boolean; cities: boolean;
  beliefs: boolean; routes: boolean; works: boolean; inside: boolean }
interface Info { lat: number; lon: number; t: number; cell: number; today: [number, number] | null; e: number | null; unknown: boolean; fam: number | null;
  cm: number | null; heading: string | null; finds: Find | null | undefined; slice: number; rocks?: number[] | null; lake?: { id: string; name: string; say: string } | null;
  held?: { in: { name: string; color: string }[]; of: number } | null; reach?: { digs: number; kinds: string[] } | false | null;
  cast?: Cast | null; land?: boolean; kind?: { kind: string; n: number; of: number } | null }   // (cast: the atlas's animals of the moment whose fossil sites lay nearest, GlobePlace.tsx; land: whether the place is land; kind: what the globe draws the land round it as, landKind)
// what this is, in a sentence, and the first thing to try (the hint goes at the first touch)
// (17 Dec 2026: the line under the period is the moment's own, the lede of “The Earth, then”, from the first frame. The opener's sentence moved
// down into the hint's pill, above the time panel, so a first visit reads what this is and what to try in one place, and a phone's header holds
// one paragraph, never two. Both go at the first touch. Today's lede says “Drag the timeline…” itself, so there the pill keeps only the tap.)
const INTRO = 'Our Earth as it was, drawn from the evidence.';
const HINT = 'Drag the timeline to travel back in time. Tap the globe to ask what was there.', HINT_NOW = 'Tap the globe to ask what is there.';
const LAYER_WORDS: [keyof Layers, string, string][] = [['names', 'Names', 'The continents and seas of the time'], ['places', 'Places', 'Painted places, eruptions and impacts'],
  ['life', 'Life', 'Where the animals of the moment were found'],
  ['empires', 'Empires', 'Kingdoms and empires of the last 5,000 years, sketched'], ['cities', 'Great cities', 'How many lived in them, 3700 BCE to 1975'],
  ['beliefs', 'Beliefs', 'Where each faith began; choose one to see how it travelled'], ['routes', 'Trade routes', 'The great routes, through their main stops'],
  ['works', 'Great works', 'Monuments, and walls and roads along their course'], ['relief', 'Relief', `Heights, drawn ${EXAG} times taller`], ['plates', 'Plates', 'The pieces of the Earth’s shell that carry the land'],
  ['motion', 'Plate motion', 'Where each piece was heading'], ['fossils', 'Fossil finds', 'Every find dated to the moment'], ['rocks', 'Climate rocks', 'Coal, salt, tropical clays, glacial rubble'],
  ['waters', 'Rivers and lakes', 'Today’s rivers back to 3 million years; the lakes of the past'], ['ice', 'Ice', 'The ice of the time'], ['sky', 'Sky', 'The thin blue air'],
  ['inside', 'Beneath the ground', 'The Earth cut open: crust, plates, mantle and core']];
// the switches most readers want first; the rest wait under “More layers” (the share eval, 16 Dec 2026: seventeen switches at once, the last cut off
// on a phone). Nothing is taken away, and the panel remembers that it was opened further
const laySheetNow = () => typeof innerWidth !== 'undefined' && innerWidth <= 760;   // (the width at which a card becomes a sheet at the foot, styles.css)
const LAYER_MAIN = new Set<keyof Layers>(['names', 'places', 'life', 'waters', 'ice', 'plates', 'fossils', 'inside']);
// which part of “How this globe is made” explains each layer (its “?” in the Layers panel)
const LAYER_HOW: Record<keyof Layers, HowId> = { names: 'names', places: 'names', life: 'life', empires: 'empires', cities: 'empires', beliefs: 'beliefs', routes: 'beliefs',
  works: 'beliefs', relief: 'land', plates: 'plates', motion: 'plates', fossils: 'plates', rocks: 'rocks', waters: 'waters', ice: 'ice', sky: 'light', inside: 'inside' };
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const deg = (v: number, pos: string, neg: string) => Math.abs(Math.round(v)) + '°' + (v >= 0 ? pos : neg);
let ANISO = 1;                                          // the graphics chip's best sideways filtering (set with the renderer)
const fine = (x: THREE.Texture) => { x.wrapS = THREE.RepeatWrapping; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = ANISO; x.colorSpace = THREE.NoColorSpace; return x; };
function soften(cv: HTMLCanvasElement, px: number) {   // today's landscapes: their mapped edges are tens of kilometres wide, not a knife's
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d')!;
  c.filter = `blur(${px.toFixed(1)}px)`; for (const dx of [-cv.width, 0, cv.width]) c.drawImage(cv, dx, 0);   // (wrapped east–west)
  c.filter = 'none'; return o;   // (what is drawn on it later, the empires' sketches, keeps its edges)
}
// TODAY, AS IT IS MEASURED (tools/build_globe_today.py; a desktop whose graphics chip holds pictures 8,192 wide gets the bigger ones):
// today's ridges and valleys as light and shadow (Natural Earth's shaded relief, made exactly as the atlas map's terrain tiles are: grey 128 is
// “no change”, the sea plain grey; 8,192 wide, 4,096 on a phone), and NASA's Blue Marble: Next Generation (satellite pictures taken in 2004,
// the clouds taken out: the land's own colours, and the shape of the ocean floor shaded into the sea; 5,400 wide, 4,096 on a phone)
let BIG = false;
const loadTex = (src: string, red: boolean) => new Promise<THREE.Texture | null>(ok => {
  const im = new Image(); im.onerror = () => ok(null);
  im.onload = () => { (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { const t = fine(new THREE.Texture(im)); if (red) t.format = THREE.RedFormat; t.needsUpdate = true; ok(t); }); };
  im.src = import.meta.env.BASE_URL + src; });
let RELIEF: Promise<THREE.Texture | null> | null = null, SAT: Promise<THREE.Texture | null> | null = null;
const reliefTex = () => RELIEF || (RELIEF = loadTex(`earth/today-relief-${BIG ? 8192 : 4096}.jpg`, true));
const satTex = () => SAT || (SAT = loadTex(`earth/today-color-${BIG ? 5400 : 4096}.jpg`, false));
// the land as satellites saw it, for the last two or three centuries only (before that there were more forests and fewer fields than the
// picture shows, so the land's colours come from its climate again); the shape of the sea floor for the last 100,000 years (it has moved
// too little since to see at this size: about 5 km)
const satWeight = (t: number) => t <= 0.0001 ? 1 : t >= 0.0003 ? 0 : (0.0003 - t) / 0.0002;
const bathWeight = (t: number) => t <= 0.1 ? 1 : t >= 0.2 ? 0 : (0.2 - t) / 0.1;
const reliefWeight = (t: number) => t <= 0.5 ? 1 : t >= 2 ? 0 : (2 - t) / 1.5;   // as on the atlas's map: today's land, so gone by two million years ago
// the heights of a moment as a texture: each half-degree's height, and beside it the slope of the land there (east and north, metres per metre,
// from the land's heights either side; the sea floor counts as flat), so the shader reads the slope with the height instead of four more times
function heightTex(ef: Float32Array, th: Float32Array | null = null) {   // (th: the ice's thickness above its bed, painted, in the fourth channel)
  const d = new Uint16Array(GW * GH * 4), H = THREE.DataUtils.toHalfFloat, stepM = 6371000 * Math.PI / GH * 2, up = (v: number) => v > 0 ? v : 0;
  for (let y = 0; y < GH; y++) { const cl = Math.max(0.08, Math.cos(((y + 0.5) / GH - 0.5) * Math.PI)), yn = Math.min(GH - 1, y + 1) * GW, ys = Math.max(0, y - 1) * GW;
    for (let x = 0; x < GW; x++) { const k = y * GW + x;
      d[k * 4] = H(ef[k]); d[k * 4 + 1] = H((up(ef[y * GW + (x + 1) % GW]) - up(ef[y * GW + (x + GW - 1) % GW])) / (stepM * cl)); d[k * 4 + 2] = H((up(ef[yn + x]) - up(ef[ys + x])) / stepM);
      d[k * 4 + 3] = H(th ? th[k] : 0); } }
  return new THREE.DataTexture(d, GW, GH, THREE.RGBAFormat, THREE.HalfFloatType);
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
// how much the land the sea covered at times is drawn at a place of the moment (0 to 1), from the coast canvas's alpha (REACH_A)
function reachAt(b: Built, lat: number, lon: number) {
  if (!b.reach || !b.land) return 0; const cv = b.land.image as HTMLCanvasElement, x = ((Math.floor((lon + 180) / 360 * cv.width) % cv.width) + cv.width) % cv.width, y = Math.max(0, Math.min(cv.height - 1, Math.floor((90 - lat) / 180 * cv.height)));
  return Math.max(0, Math.min(1, (255 - cv.getContext('2d')!.getImageData(x, y, 1, 1).data[3]) / 255 / REACH_A));
}
function evenPoles(cv: HTMLCanvasElement) {             // a canvas layer's rows within 1.5° of a pole, each made its own average
  const c = cv.getContext('2d')!, w = cv.width, k = Math.ceil(cv.height / 36);   // 5° from each pole, eased
  for (const top of [true, false]) { const y0 = top ? 0 : cv.height - k, d = c.getImageData(0, y0, w, k), a = d.data;
    for (let r = 0; r < k; r++) { const m = [0, 0, 0, 0], f = Math.min(1, Math.max(0, 1.25 - (top ? r : k - 1 - r) / k * 1.25)); for (let x = 0; x < w; x++) for (let j = 0; j < 4; j++) m[j] += a[(r * w + x) * 4 + j];
      for (let x = 0; x < w; x++) for (let j = 0; j < 4; j++) { const q = (r * w + x) * 4 + j; a[q] += (m[j] / w - a[q]) * f; } }
    c.putImageData(d, 0, y0); }
}                                // the cells, spread onto a half-degree grid (the maps are one degree)
// what a tap can ask of a place, and the marks of the motion and fossil layers (all from the engine's evidence for this moment)
interface Find { i: number; n: number; sites: number; sea: number; coast: number; land: number }
interface Arrow { p: THREE.Vector3; v: THREE.Vector3; cm: number; e: number }
interface Built { cellAt: Int32Array; E: Float32Array; U: Uint8Array; P: Float32Array; V: Float32Array; fam: Int16Array; LA: Float32Array; LO: Float32Array;
  finds: Map<number, Find> | undefined | null; slice: number; arrows: Arrow[]; fastest: number; pl: THREE.DataTexture; plates: number;
  caps: THREE.Vector4; h: THREE.DataTexture; c: THREE.DataTexture; land: THREE.Texture; ice: THREE.Texture | null; ith?: Float32Array | null; seams?: Uint8Array; cover: THREE.Texture | null; centre: THREE.Vector3; t: number; sl: number;
  water: THREE.Texture | null; lakes: PastLake[]; wn: WaterCount | null; hist?: number;
  deep?: { mask: Uint8Array; mapped: boolean }; atlas?: boolean; wlKm?: number; reach?: number;
  K?: (string | null)[]; dT?: number }   // (K: the sketch's class of each cell, dT: the world's warmth against today's, for “A place, told whole”)

// the waterlines (as the atlas map draws them: fine lines following every coast out to sea, closer together near the shore) need, at each
// point of the sea, how far it is to the nearest land. Worked out once a moment on the coast canvas (red: land), in km, with east–west steps
// shrunk by the cosine of the latitude (an exact distance transform: each row's nearest land, then the nearest of those up and down each
// column, Meijster et al. 2000), and kept in its green channel as √(d / WL_MAX), finest near the shore. Land counts where the Ice Age's lower
// sea left the shelf dry too (the heights, hd), so the lines start from the coast as drawn.
const WL_MAX = 480;
// how much of the coast canvas's alpha the land the sea covered at times takes away (the alpha left, 1 − REACH_A, is high enough that the
// canvas's red, green and blue come back from the texture to within a step of what they were)
const REACH_A = 0.25;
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
// before the elevation maps (540 million years ago): the land as the plate model carries today's coasts back (to 1,800 million years
// ago, the oldest the model goes), flat, in the bare colour of its time; a shelf round each coast; the caps of the time (the Snowball
// Earths whole). Before 1,800 million years ago no one knows where the land was, and the globe shows only the sea.
const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function* buildDeep(W: Engine, t: number, mw: number): Generator<void | 'wait', Built, void> {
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
  part('splat'); yield* pause(); const h = heightTex(hd), c = new THREE.DataTexture(cd, GW, GH, THREE.RGBAFormat, THREE.UnsignedByteType);
  const pl = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  for (const x of [h, c, pl]) { x.wrapS = THREE.RepeatWrapping; x.wrapT = THREE.ClampToEdgeWrapping; x.magFilter = x.minFilter = THREE.LinearFilter; x.generateMipmaps = false; x.needsUpdate = true; }
  const land = fine(new THREE.CanvasTexture(landCv));
  const centre = new THREE.Vector3(cx, cz, -cy); if (centre.lengthSq() < 1e-6) centre.set(1, 0.2, 0);
  return { cellAt: new Int32Array(GW * GH).fill(-1), E: new Float32Array(0), U: new Uint8Array(0), P: new Float32Array(0), V: new Float32Array(0), fam: new Int16Array(0), LA: new Float32Array(0), LO: new Float32Array(0),
    finds: null, slice: 0, arrows: [], fastest: 0, pl, plates: 0, caps: new THREE.Vector4(d.caps.s, d.caps.n, d.caps.ss, d.caps.sn), h, c, land, ice: null, cover: null,
    centre: centre.normalize(), t, sl: 0, deep: { mask, mapped: d.mapped }, water: null, lakes: [], wn: null, wlKm: 40030 / (mw >= 4096 ? 2048 : 1024) };
}
// trees stop with height (painted, said so): where the growing season averages about 6–7 °C (Körner & Paulsen 2004), today about
// 4,000 m from the equator to 25°, falling to the sea at about 70°. On a warmer Earth the line is higher, on a colder one lower: about 160 m
// for each degree of the world's average near the equator, and more towards the poles, which warm and cool more than the average (polar
// amplification, Holland & Bitz 2003; taken here as 2.5 times at the poles). So in the warm ages the forests reach the poles at sea level,
// as fossil forests found there show (Spicer & Chapman 1990; the Late Jurassic, Rees et al. 2004), and only high ground near them is bare;
// in the cold ages the line comes down to the sea far from the poles. Above it the sketch's forest or grass gives way to alpine meadow
// over 300 m, and to bare rock from 900 m higher
const POLAR = 2.5;
const treeline = (lat: number, dT: number) => { const a = Math.abs(lat), s = Math.min(1, Math.max(0, (a - 25) / 65));
  return Math.max(0, 4000 * Math.min(1, (70 - a) / 45) + 160 * dT * (1 + (POLAR - 1) * s)); };
const sstep = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const HIGH: Record<string, number> = { rainforest: 1, swamp: 1, forest: 1, boreal: 1, grassland: 1, scrub: 1, moss: 1, tundra: 0.6, desert: 0.35, bare: 0.5 };
// (the same in words, for the place card: the class a cell is mostly drawn as once its height is counted)
const drawnClass = (cls: string, e: number, tl: number) => { const k = HIGH[cls] || 0; return k >= 0.5 && e > tl + 1300 ? 'rock' : k >= 0.5 && e > tl + 75 ? 'alpine' : cls; };
// The land round a place as the globe draws it, in one word of the sketch: the commonest class among the land cells within about 150 km
// (the sketch picks each cell's class with a little noise, and the globe blends its colours wider than a cell, so one cell's own class
// is not what the eye sees). Only where the sketch is what colours the land: not in the last 30,000 years, where the Ice Age's plant map
// and then today's measured landscapes are drawn over it. A tie goes to the tapped cell's own class, then to the first by name.
const LAND_T = 0.03;
function landKind(b: Built, i: number, lat: number, lon: number): { kind: string; n: number; of: number } | null {
  if (!b.K || !b.K.length || b.t < LAND_T || b.deep) return null;
  const n = new Map<string, number>(), seen = new Set<number>(), cl = Math.max(0.2, Math.cos(lat * Math.PI / 180)), dT = b.dT || 0;
  const of = (j: number) => drawnClass(b.K![j] || 'bare', b.E[j], treeline(Math.asin(Math.max(-1, Math.min(1, b.P[j * 3 + 2]))) * 180 / Math.PI, dT));
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const la = lat + dy * 0.5, lo = lon + dx * 0.5 / cl; if (Math.abs(la) > 89.5) continue;
    const j = b.cellAt[Math.min(GH - 1, Math.max(0, Math.round((la + 90) * 2 - 0.5))) * GW + ((Math.round((lo + 180) * 2 - 0.5) % GW) + GW) % GW];
    if (j < 0 || seen.has(j) || !(b.E[j] >= 0)) continue; seen.add(j); const c = of(j); n.set(c, (n.get(c) || 0) + 1); }
  if (!seen.size) return null; const own = i >= 0 && b.E[i] >= 0 ? of(i) : '';
  const best = [...n.entries()].sort((a, c) => c[1] - a[1] || (a[0] === own ? -1 : c[0] === own ? 1 : a[0] < c[0] ? -1 : 1))[0];
  return { kind: best[0], n: best[1], of: seen.size };
}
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
type Region = { polys: [number, number][][]; color: string };
// how long each step of the last moment's build took, in ms (for app/scripts/check.cjs and the speed runs)
// the direction a fraction e of the way from a to b along the great circle between them (unit vectors; the long way round never taken)
const slerpDir = (a: THREE.Vector3, b: THREE.Vector3, e: number) => { const A = a.clone().normalize(), B = b.clone().normalize(), c = Math.max(-1, Math.min(1, A.dot(B))), w = Math.acos(c);
  if (w < 1e-4) return A.lerp(B, e).normalize();
  if (Math.PI - w < 1e-3) { const ax = new THREE.Vector3(0, 1, 0).cross(A); if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0).cross(A); return A.applyAxisAngle(ax.normalize(), w * e); }
  const s = Math.sin(w); return A.multiplyScalar(Math.sin((1 - e) * w) / s).addScaledVector(B, Math.sin(e * w) / s); };
const PARTS: Record<string, number> = {}; let partT = 0, lastPart = '', pieceA = 0;
const part = (name?: string) => { const now = performance.now(); if (name) { PARTS[name] = Math.round(now - partT); lastPart = name; } partT = now; };
// (the longest piece of the last moment's making done without a pause, in ms, and the step it ended in or after: what a frame can be kept waiting by)
const PIECE = { ms: 0, after: '' };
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
function* buildJob(W: Engine, t: number, mw: number, regions: Region[] | null = null): Generator<void | 'wait', Built | null, void> {
  if (t > 540) return yield* buildDeep(W, t, mw);
  for (const k in PARTS) delete PARTS[k]; part(); PIECE.ms = 0; PIECE.after = ''; lastPart = 'start'; pieceA = performance.now();
  const cells = W.globeCells(t); if (!cells) return null; part('cells'); yield* pause();
  const { n, P, E, look, caps, fam, V, LA, LO, U, finds, slice } = cells as { n: number; P: Float32Array; E: Float32Array; look: (string | null)[]; caps: { s: number; n: number; ss: number; sn: number };
    fam: Int16Array; V: Float32Array; LA: Float32Array; LO: Float32Array; U: Uint8Array; finds: number[][] | undefined | null; slice: number };
  const best = new Float32Array(GW * GH), cellAt = new Int32Array(GW * GH).fill(-1);   // the nearest cell under each grid point
  const ws = new Float32Array(GW * GH), es = new Float32Array(GW * GH), lw = new Float32Array(GW * GH), cr = new Float32Array(GW * GH * 3);
  const T0 = tempAt(t, W.seaLevel), dT = T0 == null ? 0 : T0 - GLOBE.climate.today;   // the world's warmth, for the treeline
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
  const c = new THREE.DataTexture(cd, GW, GH, THREE.RGBAFormat, THREE.UnsignedByteType);
  // the plates: each block of the plate model in its own colour, bright where two blocks meet (the model's own seams)
  const tints = new Map<number, number[]>(), tint = (f: number) => { let t = tints.get(f);   // (one colour a block, worked out once)
    if (!t) { const c = new THREE.Color().setHSL((f * 0.61803398875) % 1, 0.55, 0.58); t = [c.r * 255, c.g * 255, c.b * 255]; tints.set(f, t); } return t; };
  const pd = new Uint8Array(GW * GH * 4), famAt = (k: number) => cellAt[k] >= 0 && best[k] > 0.25 ? fam[cellAt[k]] : -1, used = new Set<number>();
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const k = y * GW + x, f = famAt(k); if (f < 0) continue;
    used.add(f); const c = tint(f); pd[k * 4] = c[0]; pd[k * 4 + 1] = c[1]; pd[k * 4 + 2] = c[2];
    const ge = famAt(y * GW + (x + 1) % GW), gn = y + 1 < GH ? famAt(k + GW) : -1;   // (a seam where the block east or north is another)
    pd[k * 4 + 3] = (ge >= 0 && ge !== f) || (gn >= 0 && gn !== f) ? 255 : 0;
  }
  yield* pause(); const pl = new THREE.DataTexture(pd, GW, GH, THREE.RGBAFormat, THREE.UnsignedByteType);
  pl.wrapS = THREE.RepeatWrapping; pl.magFilter = pl.minFilter = THREE.LinearFilter; pl.generateMipmaps = false; pl.needsUpdate = true;
  // the motion: one arrow for each patch of about 6°, from the cell nearest its middle; mm a year = km per million years
  const bins = new Map<number, [number, number]>(), arrows: Arrow[] = []; let fastest = 0;
  for (let i = 0; i < n; i++) {
    if (E[i] !== E[i]) continue;
    const z = P[i * 3 + 2], lat = Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI, lon = Math.atan2(P[i * 3 + 1], P[i * 3]) * 180 / Math.PI;
    const by = Math.floor((lat + 90) / 6), wl = 6 / Math.max(0.2, Math.cos(((by + 0.5) * 6 - 90) * Math.PI / 180)), bx = Math.floor((lon + 180) / wl);
    const d = Math.hypot(lat + 90 - (by + 0.5) * 6, (lon + 180 - (bx + 0.5) * wl) * Math.cos(lat * Math.PI / 180)), key = by * 1000 + bx, o = bins.get(key);
    if (!o || d < o[1]) bins.set(key, [i, d]);
  }
  for (const [i] of bins.values()) {
    const p = new THREE.Vector3(P[i * 3], P[i * 3 + 2], -P[i * 3 + 1]), v = new THREE.Vector3(V[i * 3], V[i * 3 + 2], -V[i * 3 + 1]);
    v.addScaledVector(p, -v.dot(p)); const cm = v.length() * 6371 / 10;   // km per million years = mm a year; ÷ 10 = cm a year
    fastest = Math.max(fastest, cm); arrows.push({ p, v, cm, e: E[i] });
  }
  const fm = finds ? new Map<number, Find>(finds.map(([i, nn, sites, sea, coast, land]) => [i, { i, n: nn, sites, sea, coast, land }])) : finds;
  part('grids'); yield* pause();
  const cw = Math.min(mw, 2048);                         // (the landscapes are softened, so 2,048 wide is all they need)
  const L = yield* engineJob<{ ice: HTMLCanvasElement | null; cover: HTMLCanvasElement | null }>(W.globeLayersJob(t, mw, mw / 2, t < 0.009 ? COVER : null, t < 0.03 ? TONE : undefined, cw, false)); part('layersE'); yield* pause();
  // the coast exactly as the atlas map draws it (WorldMap.globeCoast), and how far each point of the sea lies from it (the waterlines)
  // (the map of the seas of the time is traced by the engine's worker meanwhile, W.seaWant: traced here it held the page 40–60 ms more)
  yield* waitFor(() => W.seaWant(t)); part('seas');
  const coast = (yield* engineJob<HTMLCanvasElement>(W.globeCoastJob(t, mw, mw / 2))) as HTMLCanvasElement & { atlas: boolean; reach: HTMLCanvasElement | null }; part('coast'); yield* pause();
  // the empires and kingdoms of recorded history, washed onto the landscapes as the atlas map washes them (sketches, said on their cards)
  part('layers');
  const ith = L.ice ? yield* iceDomes(W, hd, L.ice, t <= 3.6 ? W.seaLevel(t) : 0) : null; yield* pause(); const h = heightTex(hd, ith); part('ice'); yield* pause();
  for (const x of [h, c]) { x.wrapS = THREE.RepeatWrapping; x.wrapT = THREE.ClampToEdgeWrapping; x.magFilter = x.minFilter = THREE.LinearFilter; x.generateMipmaps = false; x.needsUpdate = true; }
  // (today's landscapes are measured, and softened by half a degree; the Ice Age's plants are Ray & Adams's broad sketch, whose own straight
  // edges stood on the globe as tan polygons beside the ice: eased over more than a degree, where their map does not claim to know better)
  const cov = L.cover ? soften(L.cover, L.cover.width / (t >= 0.009 ? 300 : 720)) : null, hist = cov && regions && regions.length && W.globeRegions ? W.globeRegions(cov, regions) as number : 0;
  part('cover'); yield* pause();
  const tex = (cv: HTMLCanvasElement | null) => { if (!cv) return null; evenPoles(cv); return fine(new THREE.CanvasTexture(cv)); };
  // the waters: the biggest rivers only on a quick frame (the plates playing), down to the middle-sized on a full one (fewer on a phone)
  const wc = W.globeWatersJob ? (yield* engineJob(W.globeWatersJob(t, mw, mw / 2, WATER, mw <= 1024 ? 1 : mw <= 2048 ? 2 : 3))) as (HTMLCanvasElement & { n: WaterCount; lakes: PastLake[] }) | null : null;
  part('waters'); yield* pause();
  const water = wc ? tex(wc) : null; if (water) water.premultiplyAlpha = true;   // (premultiplied, so a thin river's edge fades to the ground, not to black)
  const wlw = mw >= 4096 ? 2048 : 1024; yield* waterDistJob(coast, t <= 3.6 && W.seaLevel(t) < -10 ? hd : null, wlw); part('wl'); yield* pause();
  // the land the sea covered at times (the atlas map's wash and ripples, coast.reach), in the coast canvas's alpha: 1 elsewhere, 1 − REACH_A
  // where it is whole (the texture is made from the colour as it was before, unpremultiplied, so red, green and blue come through unchanged)
  if (coast.reach) { const C = coast.getContext('2d')!; C.globalCompositeOperation = 'destination-out'; C.globalAlpha = REACH_A; C.drawImage(coast.reach, 0, 0); C.globalAlpha = 1; C.globalCompositeOperation = 'source-over'; part('reach'); yield* pause(); }
  part('pw'); const land = tex(coast)!; part('pl'); const ice = tex(L.ice); part('pi'); const cover = tex(cov); part('pc');
  const centre = new THREE.Vector3(cx, cz, -cy); if (centre.lengthSq() < 1e-6) centre.set(1, 0, 0);
  return { cellAt, seams, E: E.slice(), U: U.slice(), P: P.slice(), V, fam, LA, LO, finds: fm as Map<number, Find> | undefined | null, slice, arrows, fastest, pl, plates: used.size,
    caps: new THREE.Vector4(caps.s, caps.n, caps.ss, caps.sn), h, c, land, ice, ith, cover, centre: centre.normalize(), t, sl: t <= 3.6 ? W.seaLevel(t) : 0,
    water, lakes: wc ? wc.lakes : [], wn: wc ? wc.n : null, hist, atlas: coast.atlas, wlKm: 40030 / wlw, reach: coast.reach ? 1 : 0, K: look.slice(), dT };
}

const NOISE = `
float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec4 vnd(vec3 x) {                                   // value noise and its slope (the engine's own, engine.js TER_FS)
  vec3 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = h3(i), b = h3(i + vec3(1, 0, 0)), c = h3(i + vec3(0, 1, 0)), d = h3(i + vec3(1, 1, 0));
  float e = h3(i + vec3(0, 0, 1)), g = h3(i + vec3(1, 0, 1)), h = h3(i + vec3(0, 1, 1)), k = h3(i + vec3(1, 1, 1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}`;
// one moment's evidence, sampled where a point of the sphere lies: height above the sea, and how much of it is land
const SAMPLE = `
uniform sampler2D uH0, uH1, uL0, uL1; uniform float uMix, uMask0, uMask1, uCell0, uCell1, uDrop0, uDrop1, uIceOn, uDome;
const float PI = 3.14159265358979;
// (two moments are read and blended only while the globe fades from one to the next; the rest of the time, nearly always, uMix is exactly 1
// and only the moment shown is read: half the texture reads. The selection is evaluated alone, so the other side's reads are skipped)
#define ONE0 (uMix < 0.999)
#define ONE1 (uMix > 0.001)
#define MIX2(A, B) (uMix >= 0.999 ? (B) : uMix <= 0.001 ? (A) : mix((A), (B), uMix))
vec2 uvOf(vec3 p) { return vec2(atan(-p.z, p.x) / (2.0 * PI) + 0.5, asin(clamp(p.y, -1.0, 1.0)) / PI + 0.5); }
// a smooth (cubic B-spline) reading of a coarse grid, from four filtered reads: no creases between the half-degree points
vec4 cubicW(float v) { vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n; float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x; return vec4(x, y, z, 6.0 - x - y - z) / 6.0; }
vec4 smoothTex(sampler2D T, vec2 uv) {
  vec2 sz = vec2(textureSize(T, 0)), c = uv * sz - 0.5, f = fract(c); c -= f;
  vec4 xc = cubicW(f.x), yc = cubicW(f.y), s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 off = (c.xxyy + vec2(-0.5, 1.5).xyxy + vec4(xc.yw, yc.yw) / s) / sz.xxyy;
  vec4 a = textureLod(T, off.xz, 0.0), b = textureLod(T, off.yz, 0.0), d = textureLod(T, off.xw, 0.0), e = textureLod(T, off.yw, 0.0);
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(e, d, sx), mix(b, a, sx), sy);
}
// (the same smooth reading, of a canvas at the mip level whose points are no finer than n round the world; smoothLod: its alpha)
vec4 smoothLod4(sampler2D T, vec2 uv, float n) {
  int lv = int(ceil(max(log2(float(textureSize(T, 0).x) / n), 0.0))); float l = float(lv);
  vec2 sz = vec2(textureSize(T, lv)), c = uv * sz - 0.5, f = fract(c); c -= f;
  vec4 xc = cubicW(f.x), yc = cubicW(f.y), s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 off = (c.xxyy + vec2(-0.5, 1.5).xyxy + vec4(xc.yw, yc.yw) / s) / sz.xxyy;
  vec4 a = textureLod(T, off.xz, l), b = textureLod(T, off.yz, l), d = textureLod(T, off.xw, l), e = textureLod(T, off.yw, l);
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(e, d, sx), mix(b, a, sx), sy);
}
float smoothLod(sampler2D T, vec2 uv, float n) { return smoothLod4(T, uv, n).a; }
float landOf(float e, sampler2D L, vec2 uv, float useMask, float useCells, float drop, out float dry, out float mc, out float mo) {
  float cl = smoothstep(-35.0, 35.0, e); dry = 0.0; mc = 1.0; mo = 0.0;
  if (useMask < 0.5) return cl;                        // before 405 Ma the land is the maps' own (as on the atlas's map)
  float m = smoothstep(0.22, 0.6, smoothTex(L, uv).r), land = m; mo = m;   // (read smoothly, so a coast seen close is a curve, not a staircase; the faint seams where two blocks meet are not land)
  // (the coast canvas is opaque, WorldMap.globeCoast: red, the land as the atlas map draws it, its edge antialiased; blue, where that coast
  // is the map of the time's; green, how far the sea is from the land, for the waterlines)
  if (useCells > 0.5) {                                // the map of the time overrules today's coast only where it clearly differs
    land = mix(land, 0.0, smoothstep(0.32, 0.08, cl));   // (fully, so no rim of an overruled island is left)
    land = mix(land, 1.0, smoothstep(0.68, 0.92, cl));
  }
  // (mc: how much this ground's land or sea is the map of the time's, not today's coast: there its coast takes the grain, below)
  mc = useCells > 0.5 ? max(m * smoothstep(0.65, 0.4, cl), (1.0 - m) * smoothstep(0.35, 0.6, cl)) : 0.0;   // (a little either side of its coast, so it gains headlands as well as bays)
  // (but not within about half a degree of today's coast: there today's coast stands, and the maps' bit of low land beyond it, raised by the
  // grain, stood as slivers along it)
  if (mc > 0.0) { float mC = textureLod(L, uv, log2(float(textureSize(L, 0).x) / 720.0)).r; mc *= 1.0 - smoothstep(0.03, 0.2, min(mC, 1.0 - mC)); }
  if (drop > 0.5) { float dl = smoothstep(0.6, 0.9, cl); dry = dl * (1.0 - land); land = max(land, dl); }   // the Ice Age: the sea floor the lower sea left dry
  return land;
}
// (the heights textures carry the slope of the land beside each height, east and north in metres per metre: worked out once a moment, heightTex)
// (uvE: where the heights are read; the ground's shader reads them a little unevenly, so a coast the maps alone draw wanders below their
// degree, while today's coasts, read at uv, stay exactly where they are)
// (gIce: the ice sheets' painted thickness above their bed, in the heights' fourth channel; with the ice switched off the ground is its bed)
// (gDry: how much of this ground is sea floor the Ice Age's lower sea left dry)
float gIce = 0.0, gDry = 0.0, gMapC = 0.0, gM = 0.0;
float heightAt(vec2 uv, vec2 uvE, out float land, out vec2 slope) {
  vec4 a = vec4(0.0), b = vec4(0.0); float l0 = 0.0, l1 = 0.0, d0 = 0.0, d1 = 0.0, m0 = 0.0, m1 = 0.0, o0 = 0.0, o1 = 0.0;
  if (ONE0) { a = smoothTex(uH0, uvE); a.r -= a.a * (1.0 - uIceOn * uDome); l0 = landOf(a.r, uL0, uv, uMask0, uCell0, uDrop0, d0, m0, o0); }   // (uDome: the lens takes the painted height away)
  if (ONE1) { b = smoothTex(uH1, uvE); b.r -= b.a * (1.0 - uIceOn * uDome); l1 = landOf(b.r, uL1, uv, uMask1, uCell1, uDrop1, d1, m1, o1); }
  gIce = MIX2(a.a, b.a) * uIceOn * uDome;
  land = MIX2(l0, l1); gDry = MIX2(d0, d1); gMapC = MIX2(m0, m1); gM = MIX2(o0, o1);
  land = max(land, smoothstep(30.0, 200.0, gIce));   // (an ice sheet covers the lakes of today under it: they are the ice's own work)
  slope = MIX2(a.gb, b.gb); return MIX2(a.r, b.r);
}
float heightAt(vec2 uv, out float land) {
  vec4 a = vec4(0.0), b = vec4(0.0); float e0 = 0.0, e1 = 0.0, l0 = 0.0, l1 = 0.0, d0, d1, m0, m1, o0, o1;
  if (ONE0) { a = smoothTex(uH0, uv); e0 = a.r - a.a * (1.0 - uIceOn * uDome); l0 = landOf(e0, uL0, uv, uMask0, uCell0, uDrop0, d0, m0, o0); }
  if (ONE1) { b = smoothTex(uH1, uv); e1 = b.r - b.a * (1.0 - uIceOn * uDome); l1 = landOf(e1, uL1, uv, uMask1, uCell1, uDrop1, d1, m1, o1); }
  gIce = MIX2(a.a, b.a) * uIceOn * uDome;
  land = MIX2(l0, l1);
  land = max(land, smoothstep(30.0, 200.0, gIce));
  return MIX2(e0, e1);
}`;

// beneath the ground (GlobeInside.tsx): a corner of the globe cut away towards the reader; whatever lies in it is not drawn — the ground, the
// area of an animal, the finds, the climate rocks and the motion arrows (and the names over the canvas, placeMarks)
const CUT = `uniform vec3 uN[3]; uniform float uCut;
bool cutAway(vec3 p) { return uCut > 0.5 && dot(p, uN[0]) > 0.0 && dot(p, uN[1]) > 0.0 && dot(p, uN[2]) > 0.0; }`;
const VS = `
#define LTEX(T, uv) textureLod(T, uv, 0.0)
${SAMPLE}
uniform float uExag;
out vec3 vP; out vec3 vW;
void main() {
  vec3 p = normalize(position); float land; float e = heightAt(uvOf(p), land);
  float r = 1.0 + land * max(e, 0.0) / 6371000.0 * uExag;
  vP = p; vec4 w = modelMatrix * vec4(p * r, 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = `
precision highp float;
vec2 gdx, gdy;                                         // how fast the map's longitude and latitude change across a pixel (for the finer textures)
#define LTEX(T, uv) textureGrad(T, uv, gdx, gdy)
${SAMPLE}
${NOISE}
${CUT}
uniform vec4 uCaps0, uCaps1;
uniform sampler2D uC0, uC1, uI0, uI1, uV0, uV1; uniform float uHasI0, uHasI1, uHasV0, uHasV1, uExag, uOct, uCrisp;
uniform vec3 uSun, uCam; uniform vec2 uTexel;
uniform sampler2D uPl0, uPl1; uniform float uPlates, uSky, uPick, uDark, uLandOut; uniform vec3 uPickP;
uniform sampler2D uRel; uniform float uRelW0, uRelW1;
uniform sampler2D uSat; uniform float uSatW0, uSatW1, uBathW0, uBathW1, uSatLod;
uniform vec4 uLook; uniform float uRim;   // (the presentation's settings, LOOK0: the waterlines' ink, the relief's shading, the colours' strength, the exposure; the sky's haze at the rim)
uniform sampler2D uW0, uW1; uniform float uHasW0, uHasW1, uWaters;
uniform float uDpr, uWLkm, uRch0, uRch1; uniform vec3 uRelL;
uniform float uPaint, uPencil;   // the evidence lens: how much of what is painted is shown (1 all), how much of what is worked out from clues is pencil
in vec3 vP; in vec3 vW;
layout(location = 0) out vec4 o;
// (the darkest and the lightest of a colour and the four round it; the colour is pushed to whichever its brightness lies nearer, past the
// noise, by as much as the two differ: no change in the middle of a belt)
float lumC(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 crisp(vec3 c, vec3 a, vec3 b, vec3 d, vec3 e, float nz) {
  vec3 lo = c, hi = c; float l0 = lumC(c), h0 = l0, lc = l0, k;
  k = lumC(a); if (k < l0) { lo = a; l0 = k; } if (k > h0) { hi = a; h0 = k; }
  k = lumC(b); if (k < l0) { lo = b; l0 = k; } if (k > h0) { hi = b; h0 = k; }
  k = lumC(d); if (k < l0) { lo = d; l0 = k; } if (k > h0) { hi = d; h0 = k; }
  k = lumC(e); if (k < l0) { lo = e; l0 = k; } if (k > h0) { hi = e; h0 = k; }
  float span = h0 - l0, f = (lc - l0) / max(span, 1e-4) + nz, w = clamp(fwidth(lc) / max(span, 1e-4) * 1.5, 0.13, 0.5);
  return mix(c, mix(lo, hi, smoothstep(0.5 - w, 0.5 + w, f)), smoothstep(0.02, 0.08, span) * (1.0 - smoothstep(0.3, 0.5, w)));
}
// the ripples of the sea at times, as the atlas map draws them (a tile 15 of its pixels by 10, three strokes 8 long that rise and fall 1.3):
// how far q, in the tile's units, lies from the nearest stroke (its own rows, and the row above and below)
float ripD(vec2 q) {
  float d = 1e3;
  for (int i = 0; i < 4; i++) {
    float x0 = i == 0 || i == 3 ? 1.0 : 8.5, y0 = i == 0 ? 3.0 : i == 1 ? 8.0 : i == 2 ? -2.0 : 13.0;
    float x = mod(q.x - x0, 15.0), ph = 0.7854 * min(x, 8.0), yc = y0 - 1.3 * sin(ph), sl = 1.0211 * cos(ph);
    d = min(d, x > 8.0 ? length(vec2(min(x - 8.0, 15.0 - x), q.y - y0)) : abs(q.y - yc) * inversesqrt(1.0 + sl * sl));
  }
  return d;
}
// the ripples on the ground, about the atlas map's size on the screen at any distance: two sizes a power of two apart, each weighed by how
// near it is to that size, so they neither swim nor pop as the globe comes closer; on the ground's own degrees (east–west by the latitude's
// cosine), so they stay on the land as it turns. P: those degrees; dpp: degrees a CSS pixel
float ripples(vec2 P, float dpp) {
  float lv = log2(dpp), l0 = floor(lv), f = lv - l0, a = 0.0;
  for (int i = 0; i < 2; i++) {
    float S = exp2(l0 + float(i)) * 1.5;                // (degrees a unit of the tile: 0.75 to 3 CSS pixels)
    float px = ripD(vec2(P.x / S, mod(P.y / S, 10.0))) * S / dpp;
    a += (i == 0 ? 1.0 - f : f) * (1.0 - smoothstep(0.2, 1.1, px));   // (a stroke about a pixel wide)
  }
  return a;
}
void main() {
  vec3 p = normalize(vP); vec2 uv = uvOf(p);
  if (cutAway(p)) discard;
  gdx = dFdx(uv); gdy = dFdy(uv); gdx.x -= floor(gdx.x + 0.5); gdy.x -= floor(gdy.x + 0.5);   // (no jump where longitude wraps round)
  // how much of the sphere one pixel spans, and so the finest painted grain worth adding (a grain finer than about two pixels would
  // only flicker as the globe turns, so a far view adds less, and costs less; an octave is whole once it is four pixels or more)
  float fp = max(length(fwidth(p)), 1e-6), top = 0.9 / fp, cosl = max(0.2, sqrt(1.0 - p.y * p.y));
  // BELOW THE MAPS' ONE DEGREE (about 110 km) EVERYTHING IS PAINTED (said on the page). The heights are read a little unevenly, so a coast
  // that only the maps of the time draw wanders in small bays and headlands instead of tracing a smooth curve (today's coasts, carried on
  // their plates, stay exactly where they are); the borders of the colours' belts wander more broadly
  vec4 w1 = vnd(p * 11.0 + 1.7), w2 = vnd(p * 37.0 + 5.1), w3 = top > 257.0 ? vnd(p * 118.0 + 2.3) : vec4(0.5, 0.0, 0.0, 0.0);
  if (uOct < 0.5) { w1 = vec4(0.5, 0.0, 0.0, 0.0); w2 = w1; w3 = w1; }   // (no octaves: the maps alone, nothing painted, for the check that compares)
  // (THE EVIDENCE LENS, “How sure are we?”: as the reader slides from the whole globe towards what was found, what is painted fades first —
  // the uneven reading of coasts and belts, the grain, the patches, the chop — leaving the maps and the model as they are)
  w1 = mix(vec4(0.5, 0.0, 0.0, 0.0), w1, uPaint); w2 = mix(vec4(0.5, 0.0, 0.0, 0.0), w2, uPaint); w3 = mix(vec4(0.5, 0.0, 0.0, 0.0), w3, uPaint);
  vec2 wk = vec2(1.0 / cosl, 2.0);
  vec2 uvE = uv + (w1.yz * 0.0004 + w2.yz * 0.00025 + w3.yz * 0.0001 * smoothstep(257.0, 514.0, top)) * wk;
  float land; vec2 slope; float e = heightAt(uv, uvE, land, slope);
  // the slope of the ground (metres per metre, from the heights either side), raised as the heights are
  vec2 g = slope * uExag * 4.5 * land * smoothstep(0.995, 0.96, abs(p.y)) * (1.0 - 0.55 * smoothstep(30.0, 300.0, gIce));   // (less on the ice's smooth domes: raised 22 times and lit as steeply as rock, their edges stood as dark walls)
  g *= inversesqrt(1.0 + dot(g, g) / 0.5);   // (and never steeper than about 35°: a great range's front, raised 22 times, faced away from the sun as a black wall)
  vec3 up = p, east = normalize(vec3(-p.z, 0.0, -p.x) + vec3(0.0, 1e-5, 0.0)), north = normalize(cross(east, up));
  east = normalize(cross(up, north));
  // (on the ice sheets the ground's own height is its bed's: their smooth domes take no mountains' grain)
  float iceT = gIce, onIce = smoothstep(30.0, 300.0, iceT);
  float mtn = smoothstep(250.0, 2600.0, e - iceT) * land * (1.0 - onIce), hill = smoothstep(30.0, 600.0, e - iceT) * land * (1.0 - onIce);
  // the ground's colour: the sketch of climate belts, or today's measured landscapes, then ice where the records put it
  vec2 uvC = uv + (w1.yz * 0.0016 + w2.yz * 0.0006 + w3.yz * 0.0007) * wk;
  vec3 c0 = ONE0 ? smoothTex(uC0, uvC).rgb : vec3(0.0), c1 = ONE1 ? smoothTex(uC1, uvC).rgb : vec3(0.0);
  // where two belts meet they shaded into each other over a degree or more (the sketch is kept on a half-degree grid and read smoothly);
  // there each point now takes the nearer of the two colours round about, the border moved by the painted noise: forest in clumps out into
  // the scrub, tongues of sand into the forest. An edge is never finer than about a pixel, so a far view is unchanged
  if ((uOct > 0.5 && uCrisp > 0.5) || uCrisp > 1.5) { const mat3 MB = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.00, 0.48, 0.64, 0.60);   // (turned, so a threshold never shows the noise's grid; uCrisp 0 or 2 only for the check)
    float nz = (w1.x - 0.5) * 0.45 + (vnd(MB * p * 29.0 + 4.1).x - 0.5) * 0.6 + (vnd(MB * MB * p * 83.0 + 0.7).x - 0.5) * 0.45 * smoothstep(120.0, 300.0, top);
    vec2 o1 = vec2(0.75 / 360.0 / cosl, 0.0), o2 = vec2(0.0, 0.75 / 180.0);   // (read smoothly too, so no border follows the grid's lines)
    float pw = uCrisp > 1.5 ? 1.0 : uPaint;   // (the patches are painted: the lens fades them)
    if (uMix < 0.999) c0 = mix(c0, crisp(c0, smoothTex(uC0, uvC + o1).rgb, smoothTex(uC0, uvC - o1).rgb, smoothTex(uC0, uvC + o2).rgb, smoothTex(uC0, uvC - o2).rgb, nz), pw);
    if (uMix > 0.001) c1 = mix(c1, crisp(c1, smoothTex(uC1, uvC + o1).rgb, smoothTex(uC1, uvC - o1).rgb, smoothTex(uC1, uvC + o2).rgb, smoothTex(uC1, uvC - o2).rgb, nz), pw); }
  // (today's landscapes: their mapped edges are some tens of kilometres wide, so they are read a little unevenly, not as straight cuts)
  vec2 wv = uv + (w2.yz * 0.0012 + w3.yz * 0.0004) * vec2(1.0, 2.0);
  if (uHasV0 > 0.5 && ONE0) { vec4 v = LTEX(uV0, wv); c0 = mix(c0, v.rgb, v.a); }
  if (uHasV1 > 0.5 && ONE1) { vec4 v = LTEX(uV1, wv); c1 = mix(c1, v.rgb, v.a); }
  vec3 ground = MIX2(c0, c1);
  // today: the land in its own colours as satellites saw it (NASA's Blue Marble), where the picture shows land (its sea, and the blur of its
  // coast, are left out, so where it and this globe's coast differ a little the land keeps the climate's colour)
  float satW = mix(uSatW0, uSatW1, uMix), bathW = mix(uBathW0, uBathW1, uMix);
  vec3 sat = satW + bathW > 0.0 ? LTEX(uSat, uv).rgb : vec3(0.0);
  float sw = satW * (1.0 - smoothstep(0.02, 0.1, sat.b - max(sat.r, sat.g)));
  ground = mix(ground, sat, sw);
  float vegB = clamp((ground.g - max(ground.r, ground.b)) * 6.0, 0.0, 1.0), sandB = clamp((ground.r - ground.b) * 3.0 - 0.25, 0.0, 1.0) * smoothstep(0.35, 0.6, ground.r);
  // the painted relief: a fractal of the noise, ridged on the high ranges and softened where it is already steep (as water and frost wear
  // land down), strongest where the maps put high ground and faint on the plains; its finer octaves only once they are bigger than a pixel.
  // Today's own ridges and valleys (the atlas map's shaded relief), for the last two million years, replace most of it
  float relW = mix(uRelW0, uRelW1, uMix), hs = relW > 0.0 ? LTEX(uRel, uv).r - 0.502 : 0.0;
  float rough = smoothstep(0.001, 0.012, length(slope)), shoal = smoothstep(-1200.0, -40.0, e) * (1.0 - smoothstep(0.4, 0.6, land));
  float amp = (0.0007 + 0.0029 * hill + 0.0035 * rough + 0.0075 * mtn) * land * (1.0 - 0.75 * relW) * mix(0.35, 1.0, step(0.5, uExag)) * (1.0 - 0.85 * onIce);
  // (each octave turned against the last, so the noise's own grid never lines up into stripes; a little sharper at the crests on the high
  // ranges)
  vec3 G = vec3(0.0); float pv = 0.0, pf = 0.0, ph = 0.0;
  if (land > 0.0 || shoal > 0.0) {   // (the shallow sea floor takes the grain too: its banks and channels; and so do the coasts, below)
    const mat3 M = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
    float b = 1.0, f = 52.0, dmp = 0.0, fw = 1.0, rg = 0.5 * mtn;
    mat3 R = M; vec3 pp = M * p;
    for (int i = 0; i < 7; i++) {
      if (float(i) >= uOct || f > top) break;
      float fade = clamp(top / f - 1.0, 0.0, 1.0);
      vec4 q = vnd(pp * f + vec3(float(i) * 3.17, float(i) * 1.91, float(i) * 2.53));
      float v = q.x - 0.5, sv = sign(v), k = b * fade / (1.0 + dmp);
      pv += k * (v * (1.0 - rg) + (0.25 - abs(v)) * rg);
      G += k * f * (transpose(R) * (q.yzw * (1.0 - rg - sv * rg)));
      if (i >= 2) { pf += fw * fade * v; fw *= 0.6; }
      if (i >= 3) ph += fade * v * 0.7;
      dmp += dot(q.yzw, q.yzw) * 0.35 * b; b *= i < 2 ? 0.4 : 0.5; f *= 2.07; pp = M * pp; R = M * R;
    }
  }
  pv *= uPaint; G *= uPaint; pf *= uPaint; ph *= uPaint;   // (the lens: the painted grain fades)
  G -= p * dot(G, p);
  // where only the maps of the time draw the coast (before 405 million years ago), it takes the grain too: small bays, headlands and islets
  // (and after it, wherever the map of the time overrules today's coast, as where the Cretaceous sea covered Europe: its coast would be a
  // smooth curve drawn from a one-degree grid; today's coasts, carried on their plates, are never moved)
  float landB = land;   // (the land before the grain moved the coast)
  if (mix(uMask0, uMask1, uMix) < 0.5) land = mix(land, smoothstep(-35.0, 35.0, e + pv * 220.0), smoothstep(0.0, 0.08, land) * smoothstep(1.0, 0.92, land) + shoal);
  else if (gMapC > 0.01) { float clN = smoothstep(-35.0, 35.0, e + pv * min(160.0, length(slope) * 80000.0) * gMapC);   // (the same rule as
    // landOf's, its heights moved by the grain, as much as the map of the time is in charge here: one coast, never two blended into a ghost of
    // the smooth one; by as much as the ground's own slope, so a coast wanders some tens of kilometres, and a wide plain just above the sea is
    // not dotted with puddles)
    land = mix(land, mix(mix(gM, 0.0, smoothstep(0.32, 0.08, clN)), 1.0, smoothstep(0.68, 0.92, clN)), smoothstep(0.01, 0.06, gMapC)); }
  else if (mix(uCell0, uCell1, uMix) < 0.5 && uOct > 0.5) {   // the atlas map's own coast, where the map of the time draws it (the coast
    // canvas's blue, read over a couple of degrees so the change from today's coast is gradual): read a little softly, the grain moving its
    // line by some tens of kilometres, so it has small bays, headlands and islets instead of the smooth curves traced from a one-degree grid
    float mb = MIX2(smoothLod4(uL0, uv, 180.0).b, smoothLod4(uL1, uv, 180.0).b);
    if (mb > 0.01) { float ms = MIX2(smoothLod4(uL0, uv, 1440.0).r, smoothLod4(uL1, uv, 1440.0).r);
      // (the grain's broad octaves only: its finest would make the line flicker from pixel to pixel when the globe is far)
      float nz = (w2.x - 0.5) * 0.55 + (w3.x - 0.5) * 0.45 * smoothstep(257.0, 514.0, top) + pv * 0.25 * smoothstep(400.0, 1200.0, top);
      land = mix(land, smoothstep(0.42, 0.58, ms + nz), smoothstep(0.02, 0.35, mb) * uPaint); } }
  float land0 = land, lw = clamp(fwidth(land), 0.004, 0.5); land = smoothstep(0.5 - lw, 0.5 + lw, land);   // a coast is a line at any distance, not a blur
  mtn *= land; hill *= land; amp *= land;
  // (for the last two million years today's own relief carries the ridges and valleys, so the maps' one-degree slope is eased: raised 22 times
  // over a degree it laid a broad shadow along the foot of each great range, wider than any real one)
  vec3 n = normalize(up - (east * g.x + north * g.y) * (1.0 - 0.6 * relW * (1.0 - onIce)) - G * amp);   // (not the ice's own domes: no relief map has them)
  // the ground's grain (painted, like the relief): crests lighter and hollows darker, greener where there is forest; bare rock where the
  // ground is steep; forest in clumps and clearings; sand in paler drifts
  float tilt = 1.0 - dot(n, up);
  vec3 g0 = ground;
  ground *= 1.0 + 0.4 * pv * (0.12 + 0.88 * hill);
  ground = mix(ground, ground * vec3(0.84, 0.97, 0.8), vegB * smoothstep(0.0, -0.3, pf) * 0.28);
  ground = mix(ground, mix(vec3(0.50, 0.45, 0.39), ground, 0.4), smoothstep(0.06, 0.3, tilt) * land * 0.45);
  ground = mix(ground, ground * vec3(0.92, 0.86, 0.8) + vec3(0.05, 0.04, 0.03), mtn * 0.6);   // bare rock on the high ranges
  ground *= 1.0 - 0.12 * vegB * smoothstep(-0.3, 0.4, pf);
  ground = mix(ground, ground * vec3(1.12, 1.05, 0.94), sandB * smoothstep(0.0, 0.25, pf) * 0.6);
  vec4 m1 = uOct < 0.5 ? vec4(0.5, 0.0, 0.0, 0.0) : mix(vec4(0.5, 0.0, 0.0, 0.0), vnd(p * 7.0 + 2.0), uPaint);
  ground = mix(ground, ground * vec3(1.07, 0.97, 0.88), smoothstep(0.35, 0.75, w2.x) * 0.2 * (1.0 - vegB * 0.5));
  ground *= 0.96 + 0.07 * m1.x + 0.05 * (w1.x - 0.5);
  ground *= 1.0 + 0.16 * ph * (1.0 - 0.5 * sandB);
  ground = mix(ground, ground * vec3(1.08, 0.98, 0.86), smoothstep(0.55, 0.8, w1.x) * 0.25);
  ground = mix(ground, g0 * (1.0 + 0.2 * pv * (0.3 + 0.7 * hill)), sw * 0.85);   // (a satellite's picture needs no painted colours, only a little grain below its 7 km)
  // the waters (the atlas map's rivers, lakes, marshes and salt flats, carried on their plates), laid on the ground: open water lies flat,
  // so it takes no slope or ridges and mirrors the sun (premultiplied, so a thin river fades into the ground at its edges)
  vec4 wa = MIX2(uHasW0 > 0.5 ? LTEX(uW0, uv) : vec4(0.0), uHasW1 > 0.5 ? LTEX(uW1, uv) : vec4(0.0));
  wa *= uWaters * (1.0 - onIce); float wet = clamp((wa.b - wa.r) * 4.0, 0.0, 1.0);
  ground = ground * (1.0 - wa.a) + wa.rgb;
  n = normalize(mix(n, up, wet));
  // (alpha: how much ice, as the map fades it; where two of its ice maps overlap as it moves from one to the next, solid ice)
  // (read smoothly at half a degree: the ice maps are traced from grids, so their outlines are staircases, which drawn sharp show as steps)
  float iA = MIX2(uHasI0 > 0.5 ? smoothLod(uI0, uv, 720.0) : 0.0, uHasI1 > 0.5 ? smoothLod(uI1, uv, 720.0) : 0.0);
  // (the sea floor the lower sea left dry beside the ice is under it: the ice maps and the coast of the time come from different records and
  // part a few kilometres apart, less than the maps' degree, which raised 22 times stood as a bare step between the ice and the sea)
  if (gDry > 0.01) { float lc = log2(float(textureSize(uI0, 0).x) / 360.0);
    float iB = MIX2(uHasI0 > 0.5 ? textureLod(uI0, uv, lc).a : 0.0, uHasI1 > 0.5 ? textureLod(uI1, uv, lc).a : 0.0);
    iA = max(iA, 0.8 * gDry * smoothstep(0.1, 0.25, iB)); }
  // (an ice sheet's edge is a line, not a veil: where two ice maps blend, as one gives way to the next, the edge is drawn where either holds
  // more than about half the weight, a little unevenly between them, so in the years between two maps it moves across in lobes)
  float thr = 0.43 + 0.2 * (w1.x - 0.5) + 0.1 * (w2.x - 0.5) + 0.05 * (w3.x - 0.5), iw = clamp(fwidth(iA) * 1.5, 0.01, 0.2);
  float ice = max(smoothstep(thr - iw, thr + iw, iA), smoothstep(30.0, 150.0, iceT));   // (and wherever its painted dome stands)
  // the polar caps, as the atlas's map draws them (approximate extents by age), their edges a little uneven
  // (a cap that reaches the equator overlaps its twin: a Snowball Earth has no seam)
  vec4 caps = mix(uCaps0, uCaps1, uMix); caps += step(89.5, caps) * 6.0; float fromS = degrees(asin(clamp(p.y, -1.0, 1.0))) + 90.0, fromN = 180.0 - fromS;
  float wob = (w1.x - 0.5) * 5.0 + (w2.x - 0.5) * 2.0;
  float capL = max(smoothstep(caps.x + 1.0, caps.x - 1.0, fromS + wob) * step(0.5, caps.x), smoothstep(caps.y + 1.0, caps.y - 1.0, fromN + wob) * step(0.5, caps.y));
  float capS = max(smoothstep(caps.z + 1.5, caps.z - 1.5, fromS + wob) * step(0.5, caps.z), smoothstep(caps.w + 1.5, caps.w - 1.5, fromN + wob) * step(0.5, caps.w));
  ice = max(ice, capL * land) * uIceOn; capS *= uIceOn;
  // (a painted ice sheet is a little bluer and greyer near its edge, where it melts in summer and its old ice comes to the surface)
  vec3 iceC = iceT > 0.5 ? mix(vec3(0.70, 0.79, 0.86), vec3(0.86, 0.90, 0.94), smoothstep(100.0, 1400.0, iceT)) : vec3(0.93, 0.96, 0.98);   // (a little less than
  ground = mix(ground, iceC * (1.0 + mix(0.25, 0.08, onIce) * pv), ice * land);                                                                       //  white, so its domes show)
  // the sea: pale over the shallows, deepening to the ocean's blue (its shoals and channels a little uneven, painted like the coast)
  float d = max(-e, 0.0); if (land < 0.5) d = max(d, 6.0);
  // water the maps give no depth (a sea inside the land, the Caspian: their height there is its surface): away from its shore a plain middle
  // blue, neither pale shallows nor the deep ocean's blue, since nothing here says how deep it is
  float unk = 0.0;
  if (e > -3.0 && land < 0.5 && mix(uMask0, uMask1, uMix) > 0.5) { float lc = log2(float(textureSize(uL0, 0).x) / 720.0);
    float wu = MIX2(LTEX(uL0, uv).g, LTEX(uL1, uv).g);
    unk = smoothstep(0.4, 0.08, MIX2(textureLod(uL0, uv, lc).r, textureLod(uL1, uv, lc).r)) * smoothstep(0.6, 0.4, landB)
      * smoothstep(12.0, 40.0, wu * wu * ${WL_MAX}.0); }   // (not the strip of sea along a coast, which is shallow: 12–40 km out, by the coast's own distance field.
                                                         //  It had been a slope under 0.0012, and the maps' heights over the Caspian, its surface, slope enough to turn it off)
  d = max(1.0, d * (0.75 + 0.3 * w2.x + 0.25 * w3.x) * (1.0 - 0.8 * pv * shoal) - pv * 60.0 * shoal);
  d = mix(d, 120.0, unk);   // (evenly: no banks or channels painted where no depth is known; past the shelves, short of the deep: at 45 m and never reached,
                            //  it had read as the palest water on the screen, a shelf, though the south Caspian is about 1,000 m deep; its colour is set below)
  // (the atlas map's sea, not a satellite's: pale over the shelves, a clear middle blue over the deep ocean, as the old atlases painted it)
  vec3 sea = mix(vec3(0.54, 0.68, 0.68), vec3(0.36, 0.49, 0.52), smoothstep(5.0, 90.0, d));
  { float dp = smoothstep(140.0, 1500.0, d), dw = clamp(fwidth(dp) * 3.0, 0.02, 0.5);   // the edge of the shelf, where the sea floor drops away: a few kilometres wide, not a blur
    sea = mix(sea, vec3(0.20, 0.31, 0.35), mix(dp, smoothstep(0.5 - dw, 0.5 + dw, dp), 0.6)); }
  sea = mix(sea, vec3(0.30, 0.43, 0.46), unk);   // (water of unknown depth: a blue between the shelves' and the deep's, a little past the middle one, which reads pale)
  sea *= 0.93 + 0.14 * m1.x;
  // the shape of the ocean floor as soundings and satellites measured it (the Blue Marble's shading of its sea, against its own average over
  // about a degree): ridges, fracture zones, seamounts and trenches, away from the shore
  if (bathW > 0.0) { vec3 sm = textureLod(uSat, uv, uSatLod).rgb; float rb = (dot(sat, vec3(0.2, 0.3, 0.5)) + 0.012) / (dot(sm, vec3(0.2, 0.3, 0.5)) + 0.012);
    sea *= mix(1.0, clamp(rb, 0.55, 1.7), bathW * (1.0 - land) * smoothstep(30.0, 400.0, d)); }
  sea *= 1.0 + (0.3 * pv + 0.08 * ph) * shoal;   // banks of sand a little paler, channels darker
  // THE COAST AS THE ATLAS MAP INKS IT: waterlines, fine lines following every coast out to sea, closer together near the shore (how
  // engravers drew water on the atlases of the 1800s; decoration only, they say nothing the coast does not), each the same distance from the
  // coast on the screen as on the atlas map (WL, in CSS pixels), until the globe is so close that they would crowd the shore: then they stay
  // on the ground, about 9 to 80 km out. Then a pale glow just off the shore, and the coast itself as a dark line
  vec3 sea0 = sea;   // (the sea before its lines: the lens's pencil keeps the lines)
  float wlv = (1.0 - land) * (1.0 - ice) * (1.0 - capS), wd = MIX2(LTEX(uL0, uv).g, LTEX(uL1, uv).g), dkm = wd * wd * ${WL_MAX}.0;
  if (wlv > 0.0) {
    // (no nearer the coast than about one and a half of the distances' own points, which are uWLkm apart; closer than that they fade out)
    float fw = max(fwidth(dkm), 1e-3), kpx0 = fp * 6371.0 * uDpr, kfl = uWLkm * 0.7, kpx = max(kpx0, kfl), wl = 0.0;
    const float WLD[6] = float[6](2.1, 4.5, 7.3, 10.7, 14.7, 19.5), WLA[6] = float[6](0.46, 0.36, 0.27, 0.2, 0.14, 0.09);
    for (int i = 0; i < 6; i++) { float Di = WLD[i] * kpx; wl = max(wl, WLA[i] * clamp(1.0 - (abs(dkm - Di) - 0.25 * uDpr * fw) / fw, 0.0, 1.0) * (1.0 - smoothstep(0.8, 0.97, Di / ${WL_MAX}.0))); }
    sea = mix(sea, vec3(0.10, 0.26, 0.38), wl * wlv * uLook.x * smoothstep(0.3, 0.9, kpx0 / kfl));
  }
  { // how many CSS pixels out to sea from the coast: from the coast's own edge when the globe is close, from the distance to it (as the
    // waterlines measure it) when a pixel is wider than the coast canvas's own points, where the edge falls inside one pixel and would step
    float pkm = fp * 6371.0, tkm = 40030.0 / float(textureSize(uL0, 0).x);
    float cpx = mix((0.5 - land0) / max(fwidth(land0), 1e-4), dkm / pkm, smoothstep(0.5, 1.0, pkm / tkm)) / uDpr;
    sea = mix(sea, vec3(0.82, 0.92, 0.90), 0.3 * (1.0 - smoothstep(0.8, 4.5, cpx)) * step(land0, 0.5) * (1.0 - ice));    // the pale glow off the shore
    sea = mix(sea, vec3(0.13, 0.08, 0.04), 0.75 * (1.0 - smoothstep(0.45, 1.15, cpx)) * step(land0, 0.5) * (1.0 - ice)); }   // the coast's ink
  sea = mix(sea, vec3(0.86, 0.92, 0.95), ice * (1.0 - land) * 0.85);                         // shelf ice over the sea
  sea = mix(sea, vec3(0.80, 0.87, 0.91), capS * (0.55 + 0.25 * m1.x));                        // sea ice
  // the sea's surface, close up: a fine chop, so the sun's glitter breaks up as it does on real water
  vec3 sn = up;
  if (top > 643.0 && land < 1.0) { vec4 c = vnd(p * 520.0 + 8.0); vec3 cg = c.yzw - up * dot(c.yzw, up); sn = normalize(up + cg * 0.03 * smoothstep(643.0, 1286.0, top) * uPaint); }
  // the plate layer: each block of the model in its own colour (where a block is), a bright seam where two meet
  vec3 groundB = ground;   // (the belts as painted, before any layer's tint: belts())
  vec4 pl = MIX2(texture(uPl0, uv), texture(uPl1, uv)); float cov = smoothstep(0.03, 0.12, max(pl.r, max(pl.g, pl.b))) * uPlates;
  vec3 tint = pl.rgb / max(0.05, max(pl.r, max(pl.g, pl.b))) * 0.72;
  ground = mix(ground, tint * 0.9, cov * 0.55); sea = mix(sea, tint * 0.5, cov * 0.45);
  // the land the sea covered at times (Kocsis & Scotese 2021: the sea at its highest; and the spots where sea creatures' own fossils show a
  // sea both maps leave dry), as the atlas map draws it, as the old sea charts drew ground the tide covers and uncovers: a watery wash and rows
  // of little ripples, a pixel or so wide at any distance; not on the ice (the coast canvas's alpha, REACH_A, from the engine's coast)
  float rch = clamp((1.0 - MIX2(uRch0 > 0.5 ? LTEX(uL0, uv).a : 1.0, uRch1 > 0.5 ? LTEX(uL1, uv).a : 1.0)) / ${REACH_A}, 0.0, 1.0) * land * (1.0 - ice), rip = 0.0;
  // (its edge is eased over about a degree by the engine, where it truly is unknown; drawn, the edge wanders within that with the painted
  // grain, so the wash ends as a wash does and not along the maps' own squares; rch itself, which landMask(true) reads, is left as it is)
  float rw = rch;
  if (rch > 0.003) {
    rw = smoothstep(0.12, 0.88, rch + 4.0 * rch * (1.0 - rch) * ((w1.x - 0.5) * 0.3 + (w2.x - 0.5) * 0.6 + (w3.x - 0.5) * 0.3));
    rip = ripples(vec2((uv.x - 0.5) * 360.0 * cosl, (uv.y - 0.5) * 180.0), fp * 57.29578 * uDpr);
    ground = mix(ground, vec3(0.435, 0.706, 0.776), 0.34 * rw);
    ground = mix(ground, vec3(0.07, 0.34, 0.50), 0.57 * rw * rip);
  }
  // materials: how each kind of surface takes the light (water mirrors the sky and the sun, sand scatters, forest swallows, ice shines)
  float veg = clamp((ground.g - max(ground.r, ground.b)) * 6.0, 0.0, 1.0) * (1.0 - ice), sand = clamp((ground.r - ground.b) * 3.0 - 0.25, 0.0, 1.0) * smoothstep(0.35, 0.6, ground.r) * (1.0 - ice);
  // LIGHT, worked out as light (the colours above are chosen as they look, so they are turned into light first), then finished as film
  // finishes it: a slope in shadow stays a clean, darker colour instead of going muddy, and the brightest sand and ice do not burn out
  vec3 gL = pow(max(ground, vec3(0.0)), vec3(2.2)), sL = pow(max(sea, vec3(0.0)), vec3(2.2));
  vec3 V = normalize(uCam - vW), L = normalize(uSun);
  float mu = dot(up, L), day = smoothstep(-0.18, 0.32, mu), sunUp = smoothstep(-0.1, 0.18, mu);
  // the sun, a little round the slopes (the air scatters it), and the blue sky's own light from above, so a shadow is blue, not black
  float wrapL = clamp((dot(n, L) + 0.15) / 1.15, 0.0, 1.0);
  vec3 SUN = vec3(1.0, 0.95, 0.87) * 3.0, SKYL = vec3(0.30, 0.42, 0.62) * 0.6;
  float rel = max(0.25, 1.0 + hs * 1.7 * relW * (1.0 - 0.85 * ice) * (1.0 - wet));
  vec3 lit = gL * (SUN * wrapL * (1.0 - 0.1 * veg) * sunUp + SKYL * (0.6 + 0.4 * dot(n, up)) * day) * rel;
  // and the relief shaded as a cartographer shades it, from the upper left of the page whichever way the globe is turned (uRelL), so the
  // mountains read all across the globe, not only where the light grazes them
  lit *= clamp(1.0 + uLook.y * (dot(n, uRelL) - dot(up, uRelL)), 0.4, 1.7);
  lit += gL * SUN * 0.05 * sand * pow(max(dot(V, L), 0.0), 2.0) * sunUp;
  // the sea: its colour lit from above, then the sky mirrored in it, more the flatter you look across it
  vec3 seaLit = sL * (SUN * (0.3 + 0.7 * max(mu, 0.0)) * sunUp + SKYL * day) * 1.15;
  float fres = pow(1.0 - max(dot(sn, V), 0.0), 5.0);
  seaLit = mix(seaLit, vec3(0.21, 0.30, 0.38) * day, (0.03 + 0.6 * fres) * uSky * (1.0 - ice * 0.8));   // (a greyer sky than a photograph's: the atlas's sea)
  vec3 col = mix(seaLit, lit, land);
  col += vec3(1.0, 0.45, 0.2) * smoothstep(0.32, 0.0, abs(mu - 0.06)) * 0.05 * day * land;   // a soft dusk at the edge of the day
  // sunlight on water, and on ice
  vec3 Hh = normalize(L + V);
  float sh = max(dot(sn, Hh), 0.0), chop = smoothstep(643.0, 1286.0, top) * uPaint;
  float glint = pow(sh, 140.0) * 0.012 + pow(sh, 900.0) * 0.4 * chop;   // (faint far off: the light is near the eye, so a broad sheen sat mid-ocean as a mist)
  col += SUN * glint * (1.0 - land * (1.0 - wet * (1.0 - ice))) * sunUp;   // (on the sea, and on lakes and rivers)
  col += SUN * pow(max(dot(n, Hh), 0.0), 30.0) * 0.08 * ice * sunUp;
  // the sky seen edge-on: a blue haze towards the rim, warmer near dusk
  float rim = pow(1.0 - max(dot(up, V), 0.0), 2.6);
  vec3 sky = mix(vec3(0.17, 0.32, 0.70), vec3(0.85, 0.36, 0.18), smoothstep(0.4, 0.0, mu) * 0.5);
  col = mix(col, sky * (0.1 + 0.9 * day), rim * uRim * day * uSky);
  col = mix(col, vec3(1.6, 1.05, 0.45), smoothstep(0.3, 0.8, pl.a) * uPlates * 0.6 * (0.35 + 0.65 * day));   // the seams between blocks
  // the place a reader tapped: a thin ring, named in its card
  float pd = distance(p, uPickP); col = mix(col, vec3(1.8, 1.3, 0.6), uPick * smoothstep(0.004, 0.0, abs(pd - 0.022)));
  col += vec3(0.002, 0.004, 0.011) * (1.0 - day);
  col = mix(col, col * vec3(0.3, 0.13, 0.09) * 0.5, uDark);   // before liquid water (said on the page): dark, unmapped rock
  // the finish: a film's curve (ACES, as Narkowicz fits it), then the screen's own curve
  col *= 0.62 * uLook.w; col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, uLook.z);   // (the curve deepens colours; a little less, so they stay natural)
  o = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
  // THE EVIDENCE LENS, its second half: what scientists worked out from clues goes to pencil — where the land lay (the plate model), how high it
  // stood and where its coasts and seas were (the maps of the time), its colours (a sketch), the ice — as the paintings' “How sure are we?” turns
  // a guess back into pencil: the same shapes, shaded in graphite on paper. What was measured stays in colour: today's land as satellites saw it
  // (satW; and today's heights and sea floor with it). The finds, the climate rocks and the animals' pins are drawn over this, in colour
  float pk = uPencil * (1.0 - satW);
  if (pk > 0.0) {
    // (the land: warm paper shaded by its relief as the light falls on it, against how flat ground there is lit, with only a faint tone from its
    // colours, so the sketch's belts, ice and forest are a whisper, not a claim; the sea: a cooler paper, a little deeper over the deep ocean,
    // its waterlines and the coast's ink kept as pencil lines)
    float flatL = (clamp((mu + 0.15) / 1.15, 0.0, 1.0) * sunUp * 0.85 + 0.15 * day) + 1e-3;
    float shadeL = (wrapL * sunUp * 0.85 + 0.15 * day) * rel * clamp(1.0 + 2.6 * (dot(n, uRelL) - dot(up, uRelL)), 0.4, 1.7) / flatL;
    float tone = mix(0.8, 1.0, smoothstep(0.15, 0.7, lumC(groundB)));
    vec3 penL = vec3(0.95, 0.93, 0.88) * tone * clamp(0.25 + 0.75 * shadeL, 0.3, 1.08) * (0.35 + 0.65 * day);
    float lines = clamp(lumC(sea) / max(lumC(sea0), 1e-3), 0.0, 1.0);
    vec3 penS = vec3(0.78, 0.83, 0.86) * mix(0.9, 1.0, smoothstep(0.25, 0.6, lumC(sea0))) * (0.45 + 0.55 * lines) * (0.35 + 0.65 * day);
    penL = mix(penL, penL * vec3(0.88, 0.92, 0.95), 0.5 * rw) * (1.0 - 0.3 * rw * rip);   // (the sea at times: a cooler paper, its ripples in pencil)
    vec3 pen = mix(penS, penL, land);
    o.rgb = mix(o.rgb, pow(pen, vec3(1.0 / 1.12)), pk); }
  if (uLandOut > 0.5) o = vec4(vec3(step(0.5, land0)), 1.0);   // (for the checks: land white, sea black, landMask())
  if (uLandOut > 1.5 && uLandOut < 2.5) o = vec4(clamp(groundB, 0.0, 1.0) * step(0.5, land0), 1.0);   // (and the ground's own colour before any light or layer's tint, belts())
  if (uLandOut > 2.5) o = vec4(step(0.5, land0), step(0.5, rch), 0.0, 1.0);   // (and the land the sea covered at times in green, landMask(true))
}`;

// where the chosen animal is known from (drawn after the ground, over it: the ground's own shader has no texture unit to spare): a soft area
// round each of its dig sites, painted on a plate-carrée canvas (setRange), its edge where the canvas reads one half
// (its own coarse sphere, raised as the land is but from the heights' plain reading, drawn over the ground without a depth test: a tint
// needs none of the ground's fine shape, so it costs a fraction of the ground's pass)
const RANGE_VS = `
uniform sampler2D uH0, uH1; uniform float uMix, uExag;
out vec3 vP; out vec3 vW;
const float PI = 3.14159265358979;
void main() {
  vec3 p = normalize(position); vec2 uv = vec2(atan(-p.z, p.x) / (2.0 * PI) + 0.5, asin(clamp(p.y, -1.0, 1.0)) / PI + 0.5);
  float e = mix(textureLod(uH0, uv, 0.0).r, textureLod(uH1, uv, 0.0).r, uMix);
  vP = p; vec4 w = modelMatrix * vec4(p * (1.0 + max(e, 0.0) / 6371000.0 * uExag + 0.0015), 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const RANGE_FS = `
precision highp float;
uniform sampler2D uRng; uniform vec3 uSun; uniform float uRngA;
in vec3 vP; in vec3 vW;
layout(location = 0) out vec4 o;
const float PI = 3.14159265358979;
${CUT}
void main() {
  vec3 p = normalize(vP); if (cutAway(p)) discard; vec2 uv = vec2(atan(-p.z, p.x) / (2.0 * PI) + 0.5, asin(clamp(p.y, -1.0, 1.0)) / PI + 0.5);
  vec2 dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);   // (no jump where longitude wraps round)
  float v = textureGrad(uRng, uv, dx, dy).r, w = max(fwidth(v), 0.002);
  float inside = smoothstep(0.5 - w, 0.5 + w, v), edge = 1.0 - smoothstep(0.0, 1.6 * w, abs(v - 0.5));
  float day = 0.5 + 0.5 * smoothstep(-0.2, 0.35, dot(p, normalize(uSun)));
  o = vec4(vec3(1.0, 0.8, 0.34) * day, (inside * 0.3 + edge * 0.9) * uRngA);
}`;

// how many octaves of painted grain the ground may add below the maps' degree (each about half the size of the last; fewer when the
// globe is far, see the shader's `top`): seven reach a few kilometres when the globe is as close as it comes; a phone stops at five
const OCT = 7, OCT_PHONE = 5;
const RANGE_KM = 250;   // how far the area reaches round a lone dig site: this atlas's choice, said on the card

const ATMO_VS = `out vec3 vN; out vec3 vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// THE PRESENTATION'S SETTINGS (tools/look/climb.mjs tunes them against the look eval, tools/look/look.mjs; only how things are shown, never
// what they mean): the sky's glow beyond the rim, its haze over the rim, the waterlines' ink, the relief's shading, the colours' strength after
// the film curve, the exposure, and the size of the Earth on the screen (its radius in CSS px) from which the lesser names appear.
// The colours' strength is 1, the palette's own (16 Dec 2026: the climb's first run, 87.5 → 88.7, from 0.88; the pictures looked at side by side)
const LOOK0 = { atmo: 0.8, rim: 0.45, wl: 0.85, relief: 2.6, sat: 1, expo: 1, nameR: 260 };
// where the cut of “Beneath the ground” points: its corner to the upper right of the middle of the Earth, as a cut globe is drawn in a book, so the
// land in the middle stays in view and the cut's edge stands against the sky; turned so one of its edges runs down
const CUT_AIM = { right: 0.45, up: 0.28, roll: Math.PI };
const LAYER_ORDER: LayerId[] = ['water', 'crust', 'lid', 'upper', 'lower', 'outer', 'inner'];   // (as the faces' shader numbers them)
const ATMO_R = 1.075;
const ATMO_FS = `precision highp float; uniform vec3 uSun, uCam; uniform float uAtmo; in vec3 vN; in vec3 vW; layout(location = 0) out vec4 o;
void main() {                                         // the thin sky, seen as a glow beyond the edge of the Earth
  vec3 D = normalize(vW - uCam), q = uCam + D * max(-dot(uCam, D), 0.0);   // the nearest point of the line of sight to the Earth's centre
  float b = length(q); if (b < 1.0) discard;
  float k = pow(clamp(1.0 - (b - 1.0) / (${ATMO_R} - 1.0), 0.0, 1.0), 2.8);   // (a soft haze, not a neon line round the Earth: paler and wider, Dec 2026)
  float sl = dot(normalize(q), normalize(uSun)), day = smoothstep(-0.4, 0.5, sl);
  vec3 c = mix(vec3(0.46, 0.64, 0.98), vec3(1.0, 0.62, 0.40), smoothstep(0.35, -0.15, sl) * 0.6);
  o = vec4(c * k * day * uAtmo, 0.0);                // light added to what lies behind, never a dark disc
}`;

export function Globe3D() {
  const host = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(() => { const m = location.hash.match(/^#\/globe3d\/([\d.]+)/); return m ? Math.min(T_MAX, +m[1]) : 66; });
  const [status, setStatus] = useState('Gathering the maps…'), [about, setAbout] = useState<false | true | HowId>(false), [ms, setMs] = useState<number | null>(null);
  const compassRef = useRef<HTMLButtonElement>(null);   // (its needle is turned by the frames themselves, not by React)
  const api = useRef<{ show: (t: number, quick?: boolean) => void; layers: (l: Layers) => void; town: (x: Town | null, turnTo?: boolean) => void;
    life: (sel: string | null) => void; site: (x: Life, i: number) => void; belief: (id: string | null) => void; chosen: (key: string) => void; untap: () => void; enter: (P: Place, href?: string) => boolean; ranges: (d: Ranges) => void; panel: (on: boolean) => void;
    aim: (A: Aim) => void; viewNow: () => number[]; lens: (v: number) => void; inside: (s: number, sel: LayerId | null) => void; compass: () => void; moved: (x: Life, tt: number) => Moves | null; placeToday: (lat: number, lon: number) => void; place: (x: Life, i: number) => [number, number, number] | null; retap: (lat: number, lon: number) => void } | null>(null);
  const [hist, setHist] = useState<HistData | null>(null), [clim, setClim] = useState<Clim | null>(null), [thenOpen, setThenOpen] = useState(false), [eng, setEng] = useState<ThenEngine | null>(null);   // (recorded history, once fetched: a belief's card links its kin)
  const [life, setLife] = useState<Life[] | null>(null), [lv, setLv] = useState<LifeView[]>([]), [trees, setTrees] = useState<Tree[] | null>(null), [ranges, setRanges] = useState<Ranges | null>(null), [together, setTogether] = useState<Together | null>(null), [webs, setWebs] = useState<Web[] | null>(null);
  // the layer switches: one button, a panel above it, closed by Escape or a tap elsewhere
  const [layOpen, setLayOpen] = useState(false), layRef = useRef<HTMLDivElement>(null), [layMore, setLayMore] = useState(false);
  // the evidence lens, “How sure are we?” (GlobeSure.tsx): its value (0 the whole globe … 2 only what was found) and whether its bar is open;
  // closing the bar puts the whole globe back
  const [sure, setSure] = useState(0), [sureOpen, setSureOpen] = useState(false);
  // beneath the ground (GlobeInside.tsx): its card, the stretch (0 true scale … 1 stretched to see), the layer picked out, and how thick the crust
  // is drawn on this screen at the moment (for the card's words); a tap into the cut picks its layer and opens the card
  const [insideOpen, setInsideOpen] = useState(false), [stretch, setStretch] = useState(0), [insideSel, setInsideSel] = useState<LayerId | null>(null), [crustPx, setCrustPx] = useState(0);
  const onInsideRef = useRef<(id: LayerId, here: Here | null) => void>(() => {});
  // (today the cut shows the Earth's insides as measured, tiles/inside: whether they are loaded, and the point tapped in the cut)
  const [insideHere, setInsideHere] = useState<Here | null>(null), [insideData, setInsideData] = useState<'loading' | 'yes' | 'no'>('loading');
  const onInsideDataRef = useRef<(d: 'yes' | 'no') => void>(() => {});
  const closeSure = () => { setSure(0); setSureOpen(false); };
  // (on a phone the panel is a sheet at the foot, the Earth whole above it: a hand on the Earth turns it and the sheet stays, so a switch is seen to work;
  //  it closes by its ✕, by Escape, or when a card takes its place)
  useEffect(() => { if (!layOpen) return; const off = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !laySheetNow() && !layRef.current?.contains(e.target as Node)) setLayOpen(false); };
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', off); return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', off); }; }, [layOpen]);
  const sceneRef = useRef<(P: Place) => void>(() => {});
  const onLifeRef = useRef<(x: Life) => void>(() => {});
  const [sheetUp, setSheetUp] = useState(false);   // on a phone: an open card raised over the globe (otherwise it takes the time panel's place)
  const [townCard, setTownCard] = useState<TownCard | null>(null), [townAsk, setTownAsk] = useState(false), [town, setTownState] = useState<Town | null>(savedTown);
  const [layers, setLayers] = useState<Layers>({ relief: true, plates: false, motion: false, fossils: false, rocks: false, ice: true, sky: true, names: true, places: true, life: true, waters: true, empires: true, cities: true, beliefs: true, routes: true, works: true, inside: false });
  const [rockN, setRockN] = useState<{ n: number[]; src: Paper | null } | null>(null), [pick, setPick] = useState<Pick | null>(null), [info, setInfo] = useState<Info | null>(null), [stats, setStats] = useState<{ deep: boolean; plates: number; fastest: number; finds: number | null; slice: number } | null>(null);
  useEffect(() => { api.current?.belief(pick && 'belief' in pick ? pick.belief.id : null);
    // (the open card's own mark is drawn and named whatever the Earth's size: a great work, a trade route, an empire, a painted place)
    api.current?.chosen(!pick ? '' : 'work' in pick ? 'work:' + pick.work.name : 'route' in pick ? 'route:' + pick.route.name : 'empire' in pick ? 'empire:' + pick.empire.name : ''); }, [pick]);   // (a belief's card draws where it travelled)
  useEffect(() => { if (!info) api.current?.untap(); }, [info]);   // (the tapped ground's mark goes with its card)
  const [playing, setPlaying] = useState(false), playRef = useRef<{ on: boolean; t: number; last: number; rate?: number }>({ on: false, t: 0, last: 0 }), [rate, setRate] = useState(1);
  const setTRef = useRef(setT); setTRef.current = setT;
  useEffect(() => { document.title = 'Before Us — the living globe'; }, []);
  // a device that cannot draw it (no WebGL 2) is told so, and offered the views that need less (the front door opens here)
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    const el = host.current!; let live = true, raf = 0;
    const phone = innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { setNoGL(true); return; }
    // the picture's sharpness: full when the globe is still; lighter while a hand turns it or it glides (the full picture follows when it stops)
    const PR_FULL = Math.min(devicePixelRatio, 2), PR_MOVE = Math.max(0.75, PR_FULL * 0.55);
    renderer.setPixelRatio(PR_FULL); renderer.setClearColor(0x000000, 0);
    // (a lighter frame is drawn smaller into a picture of its own and stretched onto the canvas; the canvas itself keeps its size: resized at the
    // start and end of every turn, and twice at every change of moment, it reallocated its drawing buffers each time, a visible hitch, Dec 2026)
    const moveRT = new THREE.WebGLRenderTarget(1, 1, { samples: 4, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), blitScene = new THREE.Scene();
    blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uT: { value: moveRT.texture } }, glslVersion: THREE.GLSL3,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      vertexShader: 'out vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D uT; in vec2 vU; layout(location = 0) out vec4 o; void main() { o = texture(uT, vU); }' })));
    el.appendChild(renderer.domElement); renderer.domElement.className = 'g3-canvas'; ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy()); BIG = !phone && renderer.capabilities.maxTextureSize >= 8192;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
    camera.position.set(0, 0.35, 4.3);
    // (the hand holds the Earth: the point under it stays under it, a flick glides on and slows, a pinch or wheel comes closer about the point under it;
    // globeControls.ts says why it replaced OrbitControls, whose damping left the globe trailing behind the hand)
    // (they listen on the host, which holds the canvas and the names over it: a press on a name that moves is a grab too)
    const controls = new GlobeControls(camera, renderer.domElement, el);
    Object.assign(controls, { minDistance: 1.35, maxDistance: 14 });
    controls.autoRotate = !reduceMotion(); controls.autoRotateSpeed = 0.35;
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); flat.needsUpdate = true;   // relief: no change
    const U = {
      uH0: { value: blank as THREE.Texture }, uH1: { value: blank as THREE.Texture }, uL0: { value: blank as THREE.Texture }, uL1: { value: blank as THREE.Texture },
      uC0: { value: blank as THREE.Texture }, uC1: { value: blank as THREE.Texture }, uI0: { value: blank as THREE.Texture }, uI1: { value: blank as THREE.Texture },
      uV0: { value: blank as THREE.Texture }, uV1: { value: blank as THREE.Texture }, uW0: { value: blank as THREE.Texture }, uW1: { value: blank as THREE.Texture },
      uHasW0: { value: 0 }, uHasW1: { value: 0 }, uWaters: { value: 1 }, uDpr: { value: 1 }, uWLkm: { value: 20 }, uRelL: { value: new THREE.Vector3(0, 1, 0) },
      uCaps0: { value: new THREE.Vector4() }, uCaps1: { value: new THREE.Vector4() },
      uHasI0: { value: 0 }, uHasI1: { value: 0 }, uHasV0: { value: 0 }, uHasV1: { value: 0 },
      uMask0: { value: 1 }, uMask1: { value: 1 }, uCell0: { value: 1 }, uCell1: { value: 1 }, uDrop0: { value: 0 }, uDrop1: { value: 0 }, uRch0: { value: 0 }, uRch1: { value: 0 },
      uMix: { value: 1 }, uExag: { value: EXAG }, uOct: { value: phone ? OCT_PHONE : OCT }, uCrisp: { value: 1 },
      uPl0: { value: blank as THREE.Texture }, uPl1: { value: blank as THREE.Texture }, uPlates: { value: 0 }, uIceOn: { value: 1 }, uDome: { value: 1 }, uPaint: { value: 1 }, uPencil: { value: 0 }, uSky: { value: 1 }, uLook: { value: new THREE.Vector4(LOOK0.wl, LOOK0.relief, LOOK0.sat, LOOK0.expo) }, uRim: { value: LOOK0.rim }, uDark: { value: 0 }, uLandOut: { value: 0 },
      uPick: { value: 0 }, uPickP: { value: new THREE.Vector3() }, uRel: { value: flat as THREE.Texture }, uRelW0: { value: 0 }, uRelW1: { value: 0 },
      uSat: { value: blank as THREE.Texture }, uSatW0: { value: 0 }, uSatW1: { value: 0 }, uBathW0: { value: 0 }, uBathW1: { value: 0 }, uSatLod: { value: 3.5 },
      uSun: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uTexel: { value: new THREE.Vector2(1 / GW, 1 / GH) },
      uN: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uCut: { value: 0 },   // (beneath the ground: the cut's three directions, and whether it is open)
    };
    // the sphere: each corner shared by the triangles that meet there (an icosahedron as three.js builds it repeats a corner for every triangle,
    // so the heights under it were read six times over)
    const sphere = (detail: number) => { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-5); g.dispose(); return m; };
    const earth = new THREE.Mesh(sphere(phone ? 72 : 140),
      new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, glslVersion: THREE.GLSL3 }));
    earth.visible = false; scene.add(earth);
    // where the chosen animal is known from: the same sphere drawn again over the ground, shaded only round its dig sites (setRange)
    const RW = phone ? 1024 : 2048, RH = RW / 2, rcv = document.createElement('canvas'); rcv.width = RW; rcv.height = RH;
    const rctx = rcv.getContext('2d')!, rtex = fine(new THREE.CanvasTexture(rcv));
    const rangeMat = new THREE.ShaderMaterial({ uniforms: { uH0: U.uH0, uH1: U.uH1, uMix: U.uMix, uExag: U.uExag, uSun: U.uSun, uRng: { value: rtex as THREE.Texture }, uRngA: { value: 1 }, uN: U.uN, uCut: U.uCut },
      vertexShader: RANGE_VS, fragmentShader: RANGE_FS, glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, depthTest: false });
    const range = new THREE.Mesh(sphere(phone ? 40 : 64), rangeMat); range.visible = false; range.renderOrder = 1; scene.add(range);
    // beneath the ground (GlobeInside.tsx): the cut's three faces, each a fan of thin triangles from the centre to the rim, with a shader of their
    // own (it reads the heights at the rim for the crust and the plates' seams for the cracks: the ground's shader spends none of its texture units)
    const FN = phone ? 192 : 384, fpos: number[] = [], fidx: number[] = [];
    for (let f = 0; f < 3; f++) { const c0 = fpos.length / 3; fpos.push(f, 0, 0);
      for (let k = 0; k <= FN; k++) { fpos.push(f, k / FN * Math.PI / 2, 1); if (k) fidx.push(c0, c0 + k, c0 + k + 1); } }
    const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fgeo.setIndex(fidx);
    // (today, as measured: the mantle's speeds as a 3D texture, the crust's layers and the plates' floor as two maps; blank until loaded)
    const blank3 = new THREE.Data3DTexture(new Uint8Array([128]), 1, 1, 1); blank3.format = THREE.RedFormat; blank3.needsUpdate = true;
    const FU = { uStretch: { value: 0 }, uInner: { value: 2 }, uSel: { value: -1 }, uKnown: { value: 1 }, uTomo: { value: 0 }, uStep: { value: 0.06 }, uRulF: { value: -1 }, uRulE: { value: 0 },
      uMantle: { value: blank3 as THREE.Texture }, uLitho: { value: blank as THREE.Texture }, uLid: { value: blank as THREE.Texture }, uDep: { value: new Float32Array(41) } };
    const INSD: { p: Promise<void> | null; tomo: Tomo | null; litho: Litho | null } = { p: null, tomo: null, litho: null };
    const insideLoad = () => INSD.p || (INSD.p = Promise.all([loadTomo(import.meta.env.BASE_URL + 'tiles/inside/mantle.bin'), loadLitho(import.meta.env.BASE_URL + 'tiles/inside/litho.bin')]).then(([T, Li]) => {
      if (!live) return;
      if (T && Li && T.nd === 41) { INSD.tomo = T; INSD.litho = Li;
        const m = new Uint8Array(T.v.length); for (let i = 0; i < m.length; i++) m[i] = T.v[i] + 128;
        const t3 = new THREE.Data3DTexture(m, T.nlon, T.nlat, T.nd); Object.assign(t3, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
          wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, wrapR: THREE.ClampToEdgeWrapping, unpackAlignment: 1 }); t3.needsUpdate = true;
        const n = Li.nlat * Li.nlon, rgba = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) rgba[i * 4 + k] = Li.p[k * n + i];
        const lt = new THREE.DataTexture(rgba, Li.nlon, Li.nlat, THREE.RGBAFormat, THREE.UnsignedByteType), ld = new THREE.DataTexture(Li.p.slice(4 * n), Li.nlon, Li.nlat, THREE.RedFormat, THREE.UnsignedByteType);
        for (const x of [lt, ld]) { Object.assign(x, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, unpackAlignment: 1 }); x.needsUpdate = true; }
        FU.uMantle.value = t3; FU.uLitho.value = lt; FU.uLid.value = ld; FU.uStep.value = T.step; FU.uDep.value = Float32Array.from(T.dep);
        onInsideDataRef.current('yes'); } else onInsideDataRef.current('no');
      insideNow(cur); kick(300); }));
    const faces = new THREE.Mesh(fgeo, new THREE.ShaderMaterial({ uniforms: { ...U, ...FU }, vertexShader: FACE_VS(SAMPLE), fragmentShader: FACE_FS(SAMPLE), glslVersion: THREE.GLSL3, side: THREE.DoubleSide }));
    faces.frustumCulled = false; faces.visible = false; scene.add(faces);
    const IN = { s: 0, sel: null as LayerId | null };
    const insideNow = (b: Built | null) => { const on = !!b && L.inside; faces.visible = on; U.uCut.value = on ? 1 : 0; if (on) insideLoad();
      if (b) { FU.uKnown.value = b.deep ? 0 : 1; const st = innerAt(b.t); FU.uInner.value = st === 'there' ? 2 : st === 'argued' ? 1 : 0;
        FU.uTomo.value = INSD.tomo && !b.deep ? tomoWeight(b.t) : 0; } };
    const AU = { uSun: U.uSun, uCam: U.uCam, uAtmo: { value: LOOK0.atmo } };
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(ATMO_R, 96, 64), new THREE.ShaderMaterial({ uniforms: AU, vertexShader: ATMO_VS, fragmentShader: ATMO_FS,
      glslVersion: THREE.GLSL3, side: THREE.BackSide, blending: THREE.AdditiveBlending, premultipliedAlpha: true, transparent: true, depthWrite: false }));
    atmo.visible = false; scene.add(atmo);
    // (the stars and the arrows write the screen's own colour, as the ground's shaders do: three's own materials write light when they draw into
    // a picture of their own, so in a lighter frame they would have darkened)
    const OETF = 'vec3 oetf(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }';
    const starMat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: PR_FULL } }, glslVersion: THREE.GLSL3, transparent: true, depthWrite: false,
      vertexShader: 'uniform float uScale; in vec3 color; out vec3 vC; void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 1.4 * uScale; }',
      fragmentShader: OETF + ' in vec3 vC; layout(location = 0) out vec4 o; void main() { o = vec4(oetf(vC), 0.8); }' });
    // the stars: a fixed field (the same every time), far behind, only a backdrop
    { const N = 1400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3); let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u), b = 0.25 + Math.pow(rnd(), 3) * 0.75;
        pos.set([r * Math.cos(a) * 40, u * 40, r * Math.sin(a) * 40], i * 3); col.set([b * (0.85 + rnd() * 0.15), b * 0.92, b], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      scene.add(new THREE.Points(g, starMat)); }

    // plate motion: an arrow at each patch of about 6°, along the plate's path, as long as it is fast; pale and slow to amber and fast
    const arrowGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.5, -0.12); sh.lineTo(0.18, -0.12); sh.lineTo(0.18, -0.42); sh.lineTo(0.5, 0); sh.lineTo(0.18, 0.42);
      sh.lineTo(0.18, 0.12); sh.lineTo(-0.5, 0.12); sh.closePath(); return new THREE.ShapeGeometry(sh); })();
    const arrows = new THREE.InstancedMesh(arrowGeo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uN: U.uN, uCut: U.uCut },
      vertexShader: CUT + ' out vec3 vC; void main() {\n vC = vec3(1.0);\n#ifdef USE_INSTANCING_COLOR\n vC = instanceColor;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);\n if (cutAway(normalize((instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz))) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }',
      fragmentShader: OETF + ' in vec3 vC; layout(location = 0) out vec4 o; void main() { o = vec4(oetf(vC), 0.92); }' }), 1500);
    arrows.count = 0; arrows.visible = false; arrows.renderOrder = 2; scene.add(arrows);
    const lift = (e: number) => 1 + Math.max(e, 0) / 6371000 * U.uExag.value + 0.007;
    const setArrows = (b: Built) => {
      const m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), c = new THREE.Color(); let k = 0;
      for (const a of b.arrows) { if (a.cm < 0.05 || k >= 1500) continue;
        X.copy(a.v).normalize(); Y.crossVectors(a.p, X).normalize();
        const L = Math.min(0.11, 0.018 + a.cm * 0.0085), w = Math.min(0.03, 0.012 + a.cm * 0.0016);
        m.makeBasis(X.clone().multiplyScalar(L), Y.clone().multiplyScalar(w), a.p.clone()).setPosition(a.p.clone().multiplyScalar(lift(a.e)));
        arrows.setMatrixAt(k, m); arrows.setColorAt(k, c.setHSL(0.6 - Math.min(1, a.cm / 9) * 0.5, 0.8, 0.62 + Math.min(1, a.cm / 9) * 0.05)); k++; }
      arrows.count = k; arrows.instanceMatrix.needsUpdate = true; if (arrows.instanceColor) arrows.instanceColor.needsUpdate = true;
    };
    // fossil finds: a point of light at each cell with finds in rocks of this slice, sized by how many; blue in the sea, green at the shore, gold on land
    const findMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: renderer.getPixelRatio() }, uInk: { value: 0 }, uN: U.uN, uCut: U.uCut },
      vertexShader: `${CUT} attribute float aSize; attribute vec3 aColor; varying vec3 vC; uniform float uScale;
        void main() { vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale * (4.0 / -mv.z); gl_Position = projectionMatrix * mv;
          vec3 wn = normalize((modelMatrix * vec4(position, 1.0)).xyz); vec3 toCam = normalize(cameraPosition); if (dot(wn, normalize(cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz)) < 0.05 || cutAway(wn)) gl_PointSize = 0.0; }`,
      fragmentShader: `varying vec3 vC; uniform float uInk; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard;
        if (uInk > 0.5) { gl_FragColor = vec4(mix(vC * 0.9, vec3(0.10, 0.08, 0.06), smoothstep(0.3, 0.62, r) * 0.8), 1.0 - smoothstep(0.72, 1.0, r)); return; }   // (on the lens's pencil: a dot of colour, inked)
        float a = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vC * (0.22 * a + 0.7 * smoothstep(0.35, 0.0, r)), 1.0); }` });
    const finds = new THREE.Points(new THREE.BufferGeometry(), findMat); finds.visible = false; finds.renderOrder = 3; scene.add(finds);
    const setFinds = (b: Built) => {
      const F = b.finds ? [...b.finds.values()] : [], pos = new Float32Array(F.length * 3), col = new Float32Array(F.length * 3), sz = new Float32Array(F.length);
      const crowd = Math.max(0.45, Math.min(1, Math.sqrt(1500 / Math.max(1, F.length))));   // many finds: each point smaller, so the land still shows
      F.forEach((f, j) => { const i = f.i, e = b.E[i]; const r = lift(e === e ? e : 0) + 0.002;
        pos.set([b.P[i * 3] * r, b.P[i * 3 + 2] * r, -b.P[i * 3 + 1] * r], j * 3);
        const c = f.sea >= f.coast && f.sea >= f.land ? [0.45, 0.72, 1.0] : f.coast >= f.land ? [0.45, 1.0, 0.78] : [1.0, 0.76, 0.36];
        col.set(c, j * 3); sz[j] = (3.5 + 4.5 * Math.log10(1 + f.n)) * crowd; });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
      finds.geometry.dispose(); finds.geometry = g;
    };
    // the climate rocks of this moment: a map symbol at each, where it lay then (each tied to its plate at the middle of its age, as on the atlas map)
    const rockMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: renderer.getPixelRatio() }, uN: U.uN, uCut: U.uCut },
      vertexShader: `${CUT} attribute float aKind; varying float vKind; varying float vFace; varying float vSize; uniform float uScale;
        void main() { vKind = aKind; vec4 wp = modelMatrix * vec4(position, 1.0); vec4 mv = viewMatrix * wp; vFace = dot(normalize(wp.xyz), normalize(cameraPosition - wp.xyz));
          vSize = uScale * clamp(38.0 / -mv.z, 7.5, 16.0); gl_PointSize = vFace < 0.05 || cutAway(normalize(wp.xyz)) ? 0.0 : vSize; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vKind; varying float vFace; varying float vSize;
        float tri(vec2 p, float r) { const float k = 1.7320508; p.x = abs(p.x) - r; p.y = p.y + r / k; if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
          p.x -= clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y); }
        void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float d; vec3 c;
          if (vKind < 0.5) { d = max(abs(q.x), abs(q.y)) - 0.62; c = vec3(0.31, 0.60, 0.32); }
          else if (vKind < 1.5) { d = (abs(q.x) + abs(q.y) - 0.88) * 0.7071; c = vec3(0.91, 0.78, 0.48); }
          else if (vKind < 2.5) { d = length(q) - 0.66; c = vec3(0.81, 0.42, 0.24); }
          else { d = tri(q + vec2(0.0, 0.12), 0.8); c = vec3(0.95, 0.965, 0.98); }
          float aa = 2.4 / vSize, a = 1.0 - smoothstep(-aa, aa, d), ink = smoothstep(-aa, aa, d + 0.24);
          if (a < 0.01) discard; gl_FragColor = vec4(mix(c, vec3(0.06, 0.08, 0.1), ink * 0.85), a * smoothstep(0.05, 0.3, vFace)); }` });
    const rocks = new THREE.Points(new THREE.BufferGeometry(), rockMat); rocks.visible = false; rocks.renderOrder = 3; scene.add(rocks);
    const ROCK = { d: null as RockData | null, t: -1, list: [] as { k: number; v: THREE.Vector3 }[], want: false };
    const rocksAt = (b: Built) => { if (ROCK.t === b.t) return ROCK.list; ROCK.t = b.t; ROCK.list = []; const d = ROCK.d; if (!d || b.deep) return ROCK.list;
      const R = d.rows, c = d.cell, t = b.t;
      for (let j = 0; j < R.length; j += 5) { if (t > R[j + 3] || t < R[j + 4]) continue;
        const ll = W.locate(att('r:' + j, R[j + 1] * c, R[j + 2] * c, (R[j + 3] + R[j + 4]) / 2), t); if (ll) ROCK.list.push({ k: R[j], v: vOf(ll[0], ll[1]) }); }
      return ROCK.list; };
    const setRocks = (b: Built) => { if (!rocksOn()) return; if (!ROCK.d) { setRockN(null); loadRocks().then(d => { if (!live || !d) return; ROCK.d = d; ROCK.t = -1; if (cur) { setRocks(cur); kick(300); } }); return; }
      const list = rocksAt(b), n = [0, 0, 0, 0], pos = new Float32Array(list.length * 3), kind = new Float32Array(list.length); let j = 0;
      for (const k of [2, 0, 1, 3]) for (const r of list) { if (r.k !== k) continue; n[k]++; const i = cellOf(b, r.v), e = i >= 0 ? b.E[i] : 0;
        const q = r.v.clone().multiplyScalar(lift(e === e ? e : 0) + 0.003); pos.set([q.x, q.y, q.z], j * 3); kind[j++] = k; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
      rocks.geometry.dispose(); rocks.geometry = g; setRockN({ n, src: ROCK.d.papers[0] || null }); };
    // (the rocks of this moment within 600 km of a tapped place, where both lay then, by kind)
    const rocksNear = (b: Built, p: THREE.Vector3) => { if (!ROCK.d || b.deep) return undefined; const n = [0, 0, 0, 0], c = Math.cos(600 / 6371);
      for (const r of rocksAt(b)) if (r.v.dot(p) > c) n[r.k]++; return n; };
    // names and places: words and buttons over the canvas, each tied to its plate and placed after every frame
    const overlay = document.createElement('div'); overlay.className = 'g3-marks'; el.appendChild(overlay);
    const tapEl = document.createElement('i'); tapEl.className = 'g3-tap'; tapEl.setAttribute('aria-hidden', 'true'); tapEl.style.visibility = 'hidden'; el.appendChild(tapEl);
    // the lines of recorded history (trade routes, walls and roads, a chosen belief's travels): drawn on a layer of their own over the globe, worked out
    // again after every frame from points on the ground, so they stay sharp at any distance and cross the seas
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'g3-lines'); svg.setAttribute('aria-hidden', 'true'); el.insertBefore(svg, overlay);
    // (d, tk: the strings its paths and its ticks hold now, so a frame that would write the same again writes nothing)
    type Line = { pts: THREE.Vector3[]; style: 'route' | 'wall' | 'road' | 'spread'; layer: 'routes' | 'works' | 'beliefs'; paths: SVGPathElement[]; ticks: SVGPathElement | null; key: string; d: string; tk: string };
    let lines: Line[] = []; const SEL: { belief: string | null } = { belief: null };
    // (st: the element's own style; then what the element holds now, kept here and never read back from it: vis, shown or hidden; op, its
    // opacity in twentieths; tx, ty, where it stands; cf, cn, cb, its flip, named and bare classes; dx, from its point to its box's left edge)
    type Mark = { kind: 'land' | 'ocean' | 'super' | 'lake' | 'place' | 'spark' | 'town' | 'life' | 'empire' | 'city' | 'belief' | 'route' | 'work' | 'spread'; text: string; p: THREE.Vector3; size?: number; pick?: Pick; el: HTMLElement; w: number; h: number; fx?: string; life?: Life; named?: boolean; col?: string; big?: boolean; rank?: number; dw?: number; lk?: string; p0: THREE.Vector3; alt?: THREE.Vector3[]; tw?: number; cv: number;
      st: CSSStyleDeclaration; vis: boolean; op: number; tx: number; ty: number; cf: boolean; cn: boolean; cb: boolean; dx: number; dy: number; under?: number };
    let marks: Mark[] = []; const attached = new Map<string, unknown>();
    // (each route's and great work's line, by its key, to the mark that names it: placeLines draws a line only while its mark is drawn)
    const LOWN = new Map<string, Mark>();
    // the card that is open, as kind:name (the page says so, `chosen`): its mark is drawn and named at any size
    const CH = { key: '' };
    // a phone's open card, handle and all: the screen's y where it begins (names and pins under it are not drawn: the handle lay across a land's name)
    let cardTop = Infinity;
    // the tapped ground's mark: a ring over the names and pins (the ring on the ground itself, a pixel or two thick, was lost under a pin)
    const TAP = { ground: false, tf: '', v: new THREE.Vector3() };
    const LIFE: { all: Life[] | null; sel: string | null } = { all: null, sel: null };
    const HIST: { d: HistData | null; asked: boolean } = { d: null, asked: false };
    const regionsFor = (tt: number): Region[] | null => { if (!L.empires || tt > HIST_T || !HIST.d) return null; const y = yearOf(tt), out: Region[] = [];
      for (const e of HIST.d.empires) { const st = stageAt(e, y); if (st) out.push({ polys: st.polys, color: e.color }); } return out; };
    const att = (key: string, lat: number, lon: number, age: number) => { let a = attached.get(key); if (!a) attached.set(key, a = W.attach(lat, lon, age)); return a; };
    const vOf = (lon: number, lat: number) => { const D = Math.PI / 180; return new THREE.Vector3(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D)); };
    const cellOf = (b: Built, v: THREE.Vector3) => { const lat = Math.asin(Math.max(-1, Math.min(1, v.y))) * 180 / Math.PI, lon = Math.atan2(-v.z, v.x) * 180 / Math.PI;
      return b.cellAt[Math.min(GH - 1, Math.max(0, Math.floor((lat + 90) * 2))) * GW + ((Math.floor((lon + 180) * 2) % GW) + GW) % GW]; };
    const texel = (v: THREE.Vector3) => { const lat = Math.asin(Math.max(-1, Math.min(1, v.y))) * 180 / Math.PI, lon = Math.atan2(-v.z, v.x) * 180 / Math.PI;
      return Math.min(GH - 1, Math.max(0, Math.floor((lat + 90) * 2))) * GW + ((Math.floor((lon + 180) * 2) % GW) + GW) % GW; };
    const deepLand = (b: Built, v: THREE.Vector3) => !!b.deep && b.deep.mask[texel(v)] === 1;
    const slerp = (a: THREE.Vector3, c: THREE.Vector3, k: number) => { const w = Math.acos(Math.max(-1, Math.min(1, a.dot(c)))); if (w < 1e-6) return a.clone();
      return a.clone().multiplyScalar(Math.sin((1 - k) * w) / Math.sin(w)).add(c.clone().multiplyScalar(Math.sin(k * w) / Math.sin(w))); };
    const setMarks = (b: Built) => {
      type Raw = Omit<Mark, 'el' | 'w' | 'h' | 'dw' | 'st' | 'vis' | 'op' | 'tx' | 'ty' | 'cf' | 'cn' | 'cb' | 'dx' | 'dy' | 'p0' | 'tw' | 'cv'>;   // (a mark as the data gives it, before it has an element)
      overlay.textContent = ''; const t = b.t, list: Raw[] = [];
      const lifted = (v: THREE.Vector3) => { const i = cellOf(b, v), e = i >= 0 ? b.E[i] : 0; return v.clone().multiplyScalar(lift(e === e ? e : 0) + 0.004); };
      if (here) { const ll = W.locate(here.at, t); if (ll) list.push({ kind: 'town', text: here.name, p: lifted(vOf(ll[0], ll[1])), pick: { town: true } }); }
      for (const P of PLACES) if (near(P, t)) { const ll = W.locate(att('p:' + P.id, P.at[0], P.at[1], P.t), t); if (ll) list.push({ kind: 'place', text: P.title.replace(/^The [A-Z][a-z]+: /, ''), p: lifted(vOf(ll[0], ll[1])), pick: { place: P }, under: !P.dio && PLACES.some(q => q.dio && near(q, t) && Math.hypot(q.at[0] - P.at[0], q.at[1] - P.at[1]) < 0.5) ? 42 : 0 }); }   // (a painting of the same spot as a living scene stands just under it: the Burgess Shale's was hidden by the scene's own pin)
      GLOBE.sparks.forEach((x, j) => { if (!during(x, t)) return; const ll = W.locate(att('s:' + j, x.lat, x.lon, (x.from + x.to) / 2), t);
        if (ll) list.push({ kind: 'spark', text: x.name, p: lifted(vOf(ll[0], ll[1])), pick: { spark: x }, fx: x.kind }); });
      // life: the fossil sites of the animals alive at this moment, where they lay (each site tied to its plate at the animal's own age, as on the
      // atlas map), the best known first; the chosen animal's always, and named; the six best known named too
      // (the chosen animal's pins come before the names; the rest after them, so the land and seas keep their names)
      const lifeNow: Raw[] = [];
      if (LIFE.all) { const now = LIFE.all.filter(x => alive(x, t)).sort((a, c) => (a.id === LIFE.sel ? -1 : c.id === LIFE.sel ? 1 : best(a, c)));
        let k = 0; for (const [r, x] of now.entries()) { if (k > 160) break;
          x.s.forEach((st, i) => { if (!standsAt(st, t)) return; const ll = W.locate(att('a:' + x.id + ':' + i, st[0], st[1], x.t[0]), t); if (!ll) return; k++;
            (x.id === LIFE.sel ? list : lifeNow).push({ kind: 'life', text: x.n, p: lifted(vOf(ll[0], ll[1])), life: x, named: x.id === LIFE.sel || (r < 6 && i === 0), rank: r }); }); } }
      // recorded history: each empire or kingdom of the year named across the land its sketch gives it (at its chief city where it has none), and the
      // great cities as the atlas map counts them, biggest first: the dozen biggest named, the rest a dot that names itself when touched
      // a line along the ground: each hop a great circle, a point every three-quarters of a degree, each point lifted onto the land as drawn
      const trace = (ll: [number, number][]) => { const out: THREE.Vector3[] = []; let a: THREE.Vector3 | null = null;
        for (const [la, lo] of ll) { const c = vOf(lo, la); if (a) { const n = Math.max(1, Math.ceil(Math.acos(Math.max(-1, Math.min(1, a.dot(c)))) * 180 / Math.PI / 0.75));
          for (let k = 1; k <= n; k++) out.push(lifted(slerp(a, c, k / n).normalize())); } else out.push(lifted(c)); a = c; } return out; };
      // A NAME FINDS ROOM (21 Dec 2026: with “no symbol without its name” a road, a wall, a route or an empire whose name found its one place
      // taken was not drawn at all: in 117 CE, close over the Mediterranean, the Roman Empire stood unnamed beside Vesuvius, and the roads of Rome
      // and the Great Wall were gone). As a cartographer letters a road or a river, a course may be named at the middle of any of its legs (the
      // longest first), and an empire anywhere well inside its sketch; the first place is tried first, so nothing moves that had room
      const ALT = 8, along = (paths: [number, number][][]) => { const legs: [number, THREE.Vector3][] = [];
        for (const pa of paths) for (let i = 1; i < pa.length; i++) { const a = vOf(pa[i - 1][1], pa[i - 1][0]), c = vOf(pa[i][1], pa[i][0]); legs.push([a.dot(c), lifted(slerp(a, c, 0.5).normalize())]); }
        return legs.sort((p, q) => p[0] - q[0]).slice(0, ALT).map(g => g[1]); };
      const inPoly = (la: number, lo: number, poly: [number, number][]) => { const l0 = poly[0][1], un = (x: number) => { let d = x - l0; while (d > 180) d -= 360; while (d < -180) d += 360; return d; }, x = un(lo); let c = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const yi = poly[i][0], yj = poly[j][0], xi = un(poly[i][1]), xj = un(poly[j][1]);
          if ((yi > la) !== (yj > la) && x < (xj - xi) * (la - yi) / (yj - yi) + xi) c = !c; } return c; };
      const llOf = (v: THREE.Vector3): [number, number] => [Math.asin(Math.max(-1, Math.min(1, v.y))) * 180 / Math.PI, Math.atan2(-v.z, v.x) * 180 / Math.PI];
      const within = (polys: [number, number][][], cap: THREE.Vector3, first: THREE.Vector3) => { const out: THREE.Vector3[] = [], f = first.clone().normalize();
        const mid = (poly: [number, number][]) => { const g = new THREE.Vector3(); for (const [la, lo] of poly) g.add(vOf(lo, la)); return g.normalize(); };
        const size = (poly: [number, number][]) => { let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { let d = poly[i][1] - poly[j][1]; while (d > 180) d -= 360; while (d < -180) d += 360;
          a += d * (poly[i][0] + poly[j][0]) / 2 * Math.cos((poly[i][0] + poly[j][0]) / 2 * Math.PI / 180); } return Math.abs(a); };
        const ps = polys.filter(p => p.length >= 3).sort((p, q) => size(q) - size(p)), add = (v: THREE.Vector3) => { const [la, lo] = llOf(v);
          if (out.length < ALT && v.dot(f) < 0.9994 && out.every(o => o.clone().normalize().dot(v) < 0.9994) && ps.some(p => inPoly(la, lo, p))) out.push(lifted(v)); };
        for (const p of ps) add(mid(p)); add(cap.clone().normalize());
        if (ps[0]) { const m0 = mid(ps[0]), n = ps[0].length; for (let k = 0; k < 6; k++) { const [la, lo] = ps[0][Math.floor(k * n / 6)]; add(slerp(m0, vOf(lo, la), 0.5).normalize()); } }
        return out; };
      svg.textContent = ''; const draw: Omit<Line, 'paths' | 'ticks' | 'd' | 'tk'>[] = [];
      if (HIST.d && t <= HIST_T) { const y = yearOf(t), bsel = SEL.belief ? HIST.d.beliefs.find(b => b.id === SEL.belief) : null;
        // the chosen belief: a dashed line from where it began to each place it had reached by this year, each named with the year it arrived
        if (bsel && bsel.origin && belNow(bsel, y)) list.push({ kind: 'belief', text: bsel.name, p: lifted(vOf(bsel.origin[1], bsel.origin[0])), pick: { belief: bsel }, named: true });   // (named first: it wins its place)
        if (bsel && bsel.origin && belNow(bsel, y)) for (const sp of bsel.spread) if (sp[0] <= y) { draw.push({ pts: trace([[bsel.origin[0], bsel.origin[1]], [sp[1], sp[2]]]), style: 'spread', layer: 'beliefs', key: 'b:' + bsel.id });
          list.push({ kind: 'spread', text: sp[3] + ' · ' + fmtYear(sp[0]), p: lifted(vOf(sp[2], sp[1])) }); }
        for (const r of HIST.d.routes) if (rtNow(r, y)) for (const pa of r.paths) draw.push({ pts: trace(pa), style: 'route', layer: 'routes', key: 'r:' + r.id + ':' + r.color });
        for (const w of HIST.d.works) if (w.paths && w.line && wkNow(w, y)) for (const pa of w.paths) draw.push({ pts: trace(pa), style: w.line, layer: 'works', key: 'w:' + w.id });
        for (const e of HIST.d.empires) { if (y < e.from || y > e.to) continue; const st = stageAt(e, y); let v = vOf(e.cap[1], e.cap[0]);
          if (st) { const s = new THREE.Vector3(); for (const poly of st.polys) for (const [la, lo] of poly) s.add(vOf(lo, la)); if (s.lengthSq() > 1e-9) v = s.normalize(); }
          list.push({ kind: 'empire', text: e.name, p: lifted(v), pick: { empire: e }, col: e.color, alt: st ? within(st.polys, vOf(e.cap[1], e.cap[0]), v) : undefined }); }
        // each belief of the year at the place it began (the oldest, the spirits and ancestors, began everywhere: it has no place); each trade route
        // named at its middle, in its colour; the great works after the cities, at their places
        for (const b of HIST.d.beliefs) if (b.origin && belNow(b, y) && b !== bsel) list.push({ kind: 'belief', text: b.name, p: lifted(vOf(b.origin[1], b.origin[0])), pick: { belief: b } });
        for (const r of HIST.d.routes) if (rtNow(r, y)) list.push({ kind: 'route', text: r.name, p: lifted(vOf(r.label[1], r.label[0])), pick: { route: r }, col: r.color, lk: 'r:' + r.id + ':' + r.color, alt: along(r.paths) });
        (W.citiesAt(HIST.d.cities, y) as CityRaw[]).slice(0, 40).forEach((k, r) => list.push({ kind: 'city', text: k.name, p: lifted(vOf(k.C.lon, k.C.lat)), pick: { city: cityNow(k, r + 1, HIST.d!.cityPapers) }, named: r < 12, big: k.pop >= 1e6, rank: r }));
        for (const w of HIST.d.works) if (wkNow(w, y)) list.push({ kind: 'work', text: w.name, p: lifted(vOf(w.at[1], w.at[0])), pick: { work: w }, lk: 'w:' + w.id, alt: w.paths && w.line ? along(w.paths) : undefined }); }
      // the lines' strokes, in the atlas map's own symbols: a trade route dashed in its colour, a road cased pale and red-brown, a wall dark with
      // battlement ticks; each on a thin dark edge, so it reads on any ground
      const stroke = (d: Record<string, string>) => { const q = document.createElementNS(NS, 'path'); for (const k in d) q.setAttribute(k, d[k]); svg.appendChild(q); return q; };
      lines = draw.map(ln => { const col = ln.style === 'route' ? ln.key.split(':')[2] : '';
        const paths = ln.style === 'route' ? [stroke({ class: 'edge', 'stroke-width': '4' }), stroke({ stroke: col, 'stroke-width': '2.3', 'stroke-dasharray': '9 3' })]
          : ln.style === 'road' ? [stroke({ class: 'edge', 'stroke-width': '5' }), stroke({ stroke: 'rgba(250,240,214,0.92)', 'stroke-width': '3.6' }), stroke({ stroke: 'rgba(138,52,26,0.98)', 'stroke-width': '1.6' })]
          : ln.style === 'wall' ? [stroke({ stroke: 'rgba(250,240,214,0.9)', 'stroke-width': '3' }), stroke({ stroke: 'rgba(66,40,18,0.98)', 'stroke-width': '1.8' })]
          : [stroke({ class: 'edge', 'stroke-width': '3.6' }), stroke({ stroke: 'rgba(214,170,240,0.95)', 'stroke-width': '1.8', 'stroke-dasharray': '6 4' })];
        return { ...ln, paths, ticks: ln.style === 'wall' ? stroke({ stroke: 'rgba(66,40,18,0.98)', 'stroke-width': '1.3' }) : null, d: '', tk: '' }; });
      for (const [text, lat, lon, from, to, size] of GLOBE.labels) { if (t > from || t < to) continue; const ll = W.locate(att('l:' + text + from, lat, lon, from), t); if (!ll) continue;
        const v = vOf(ll[0], ll[1]); if (b.deep ? !deepLand(b, v) : cellOf(b, v) < 0) continue; list.push({ kind: 'land', text, p: lifted(v), size }); }
      for (const [text, a, c, from, to, min, k] of GLOBE.oceans) { if (t > from || t < to) continue;
        const la = W.locate(att('o:' + text + 'a', a[0], a[1], from), t), lc = W.locate(att('o:' + text + 'b', c[0], c[1], from), t); if (!la || !lc) continue;
        const va = vOf(la[0], la[1]), vc = vOf(lc[0], lc[1]); if (Math.acos(Math.max(-1, Math.min(1, va.dot(vc)))) * 180 / Math.PI < (min || 14)) continue;
        const v = slerp(va, vc, k ?? 0.5).normalize(), i = cellOf(b, v); if (b.deep ? deepLand(b, v) : i >= 0 && b.E[i] > 0) continue; list.push({ kind: 'ocean', text, p: v.multiplyScalar(1.012) }); }
      for (const [text, from, to] of GLOBE.superocean) if (t <= from && t > to) list.push({ kind: 'super', text, p: b.centre.clone().normalize().multiplyScalar(-1.012) });
      for (const k of b.lakes) list.push({ kind: 'lake', text: k.name, p: lifted(vOf(k.lon, k.lat)) });   // the lakes of the past, at their middles
      list.push(...lifeNow);
      marks = list.map(m => { const e = document.createElement(m.pick || m.life ? 'button' : 'span'); e.className = 'g3-mk ' + m.kind + (m.fx ? ' ' + m.fx : '') + (m.size && m.size >= 15 ? ' big' : '');
        if (m.life) { const x = m.life; e.classList.toggle('named', !!m.named); e.classList.toggle('sel', x.id === LIFE.sel); e.setAttribute('aria-label', x.n + ': its card');
          const pic = document.createElement('i'); if (x.p) { pic.className = 'sil'; pic.style.setProperty('--m', silUrl(x.p[0])); } else { pic.className = 'mono'; pic.textContent = monoOf(x); }
          const nm = document.createElement('span'); nm.textContent = x.n; e.append(pic, nm);
          e.addEventListener('click', () => { setInfo(null); setPick(null); U.uPick.value = 1; U.uPickP.value.copy(m.p).normalize(); TAP.ground = false; kick(300); onLifeRef.current(x); }); }
        else if (m.pick) { const dot = document.createElement('i'), nm = document.createElement('span'); nm.textContent = m.text; e.append(dot, nm); e.setAttribute('aria-label', m.text + ': what is known'); const pk = m.pick;
          if (m.col) dot.style.background = m.col; e.classList.toggle('named', !!m.named); e.classList.toggle('bigc', !!m.big);
          e.addEventListener('click', () => { if ('place' in pk && pk.place.dio) { sceneRef.current(pk.place); return; } setInfo(null); setPick(pk); U.uPick.value = 1; U.uPickP.value.copy(m.p).normalize(); TAP.ground = false; kick(300); }); }
        else e.textContent = m.text;
        e.style.visibility = 'hidden'; overlay.appendChild(e);
        return { ...m, el: e, w: 0, h: 0, st: e.style, vis: false, op: -1, tx: NaN, ty: NaN, cf: false, cn: !!(m.life || m.pick) && !!m.named, cb: false, dx: 0, dy: 0, p0: m.p, cv: 0 }; });
      // each mark measured twice: with its name, and as its dot alone (a name the view has no room for steps back to its dot, below)
      LOWN.clear(); for (const m of marks) if (m.lk) LOWN.set(m.lk, m);
      overlay.classList.add('measure'); for (const m of marks) { m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; if (m.pick) m.tw = (m.el.lastElementChild as HTMLElement).offsetWidth; }
      overlay.classList.replace('measure', 'measure-dot'); for (const m of marks) if (m.pick || m.life) m.dw = m.el.offsetWidth; overlay.classList.remove('measure-dot');
    };
    // THE NAMES, THINNED BY HOW BIG THE EARTH IS ON THE SCREEN (Dec 2026, “taste and presentation”; PLAN.md 14 Dec: “everything named at once on a
    // phone”): the land, the seas, the paintings, the eruptions and impacts and the town are always named; the lesser names wait until the Earth is
    // big enough (its radius on the screen, px) — on a phone's whole Earth the faiths and trade routes are their rings and dashes, the cities the four
    // biggest, the animals the three best known; come closer and the rest are named. A name with no room steps back to its dot; a touch names it
    const SHOW = { ...LOOK0 };   // (the settings as they are now: tune() moves them for the hill climb)
    const wantsName = (m: Mark, R: number) => {
      if (m.life) return m.life.id === LIFE.sel || (!!m.named && ((m.rank ?? 9) < 3 || R >= SHOW.nameR - 20));
      switch (m.kind) {
        case 'city': return !!m.named && ((m.rank ?? 99) < 4 || R >= SHOW.nameR);
        case 'belief': return !!m.named || R >= SHOW.nameR;
        case 'route': return R >= SHOW.nameR;
        case 'work': return R >= SHOW.nameR;
        default: return true;
      }
    };
    const globeR = (h: number) => { const d = camera.position.length(); return d <= 1 ? 1e4 : (h / 2) * Math.tan(Math.asin(1 / d)) / Math.tan(camera.fov * Math.PI / 360); };
    // THE LINES ARE WRITTEN ONLY WHEN THEY CHANGE (17 Dec 2026; measured: every frame rewrote all 46 paths, an empty string to each one whose
    // layer was switched off, and the browser parsed and painted the whole layer again). Each line keeps the string its paths hold: a layer
    // switched off is emptied once and then left alone, and a frame in which the view has not moved writes nothing. A point is written to the
    // half pixel (LINE_Q parts of one), and one that lands where the last did is left out. (Halves, not whole pixels: looked at on a phone's
    // screen, three dots to a pixel, whole pixels made a straight sea route a line of small kinks; halves cannot be told from the tenths
    // written before, and the strings are an eighth shorter)
    const LINE_Q = 2, LA = new THREE.Vector3(), LB = new THREE.Vector3(), lq = (v: number) => Math.round(v * LINE_Q) / LINE_Q;
    const placeLines = (w: number, h: number) => {
      const cam = camera.position, q = LA, to = LB;
      for (const ln of lines) {
        let d = '', ticks = '';
        const own = LOWN.get(ln.key);   // (a route's or a great work's line is drawn only while its own mark is: no line without its name)
        if ((ln.layer === 'beliefs' || L[ln.layer]) && (!own || own.vis)) { let pen = false, px = 0, py = 0, carry = 0, lx = 0, ly = 0;
          for (const p of ln.pts) {
            to.copy(cam).sub(p).normalize(); if (q.copy(p).normalize().dot(to) < 0.03 || cutIn(p)) { pen = false; continue; }   // (the far side, and the very edge; and inside the cut)
            q.copy(p).project(camera); const x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h;
            if (ln.ticks && pen) { const Lh = Math.hypot(x - px, y - py); if (Lh > 0 && Lh < w / 2) { const ux = (x - px) / Lh, uy = (y - py) / Lh;
              for (let s = carry; s < Lh; s += 6) ticks += 'M' + lq(px + ux * s) + ' ' + lq(py + uy * s) + 'l' + (-uy * 3.2).toFixed(1) + ' ' + (ux * 3.2).toFixed(1);
              carry = ((carry - Lh) % 6 + 6) % 6; } }
            const rx = lq(x), ry = lq(y);
            if (!pen || rx !== lx || ry !== ly) { d += (pen ? 'L' : 'M') + rx + ' ' + ry; lx = rx; ly = ry; }
            pen = true; px = x; py = y;
          } }
        if (d !== ln.d) { ln.d = d; for (const x of ln.paths) x.setAttribute('d', d); }
        if (ln.ticks && ticks !== ln.tk) { ln.tk = ticks; ln.ticks.setAttribute('d', ticks); }
      }
    };
    // beneath the ground: whether a point lies in the cut (its names and lines are not drawn), and the layers' names on the face that faces the
    // reader most squarely, each at the middle of its band where the band is tall enough for a line of type; a band too thin (the crust and the
    // plates at true scale) is named at the rim, with a dot, from the side of the hole's middle
    const cutIn = (p: THREE.Vector3) => U.uCut.value > 0.5 && U.uN.value.every(n => p.dot(n) > 0);
    const LAYS: [LayerId, string, number, number][] = [['crust', 'Crust', 0, 35], ['lid', 'The plates', 35, PREM.lid], ['upper', 'Upper mantle', PREM.lid, 670],
      ['lower', 'Lower mantle', 670, 2891], ['outer', 'Outer core: liquid', 2891, 5149.5], ['inner', 'Inner core: solid', 5149.5, R_KM]];
    const layEl = document.createElement('div'); layEl.className = 'g3-lays'; layEl.setAttribute('aria-hidden', 'true'); el.appendChild(layEl);
    const layNames = LAYS.map(([id, text]) => { const x = document.createElement('span'); x.className = 'g3-lay'; x.dataset.id = id; x.textContent = text; layEl.appendChild(x); return x; });
    // today: the two great slow masses at the mantle's base and sinking old ocean floor, named where the cut shows them (the masses under the
    // name of the ground above them: Garnero et al. 2016; the slabs: van der Meer et al. 2018), and the ruler's numbers, in true km
    // (each with a shorter name for a small Earth on the screen, where the long one finds no room)
    const MASS: [string, string, string][] = [['africa', 'A slow mass the size of a continent, under Africa', 'Slow mass under Africa'],
      ['pacific', 'A slow mass the size of a continent, under the Pacific', 'Slow mass under the Pacific'], ['slab', 'Fast, cold rock: old ocean floor, sinking', 'Old ocean floor, sinking']];
    const massNames = MASS.map(([id, text]) => { const x = document.createElement('span'); x.className = 'g3-lay mass'; x.dataset.id = id; x.textContent = text; layEl.appendChild(x); return x; });
    const RUL = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 2000, 3000, 4000, 5000, 6000, R_KM];
    const rulNames = RUL.map(z => { const x = document.createElement('span'); x.className = 'g3-lay rul'; x.textContent = z === R_KM ? R_KM.toLocaleString('en') + ' km: the centre' : z.toLocaleString('en') + ' km'; layEl.appendChild(x); return x; });
    const INS = { crustPx: 0, said: -1, shown: [] as string[], rul: [-1, 0], rulShown: [] as number[], masses: [] as { id: string; dvs: number; lat: number; lon: number; z: number; x: number; y: number }[],
      ui: { at: 0, w: 0, h: 0, b: [] as number[][] }, vis: null as boolean | null };   // (vis: whether the layers' names are shown, kept here, not read back from the page)
    // (each name sets its own visibility, which a hidden parent does not override: with only the parent hidden, the layer turned off left “Upper mantle”,
    // “5,000 km” and the rest standing on a whole Earth, found on the look eval's pictures, 21 Dec 2026; so every name is hidden with it)
    const laysShown = (on: boolean) => { if (INS.vis !== on) { INS.vis = on; layEl.style.visibility = on ? 'visible' : 'hidden';
      if (!on) for (const x of [...layNames, ...massNames, ...rulNames]) x.style.visibility = 'hidden'; } };
    // (the panels over the globe, in the canvas's own CSS pixels — the title's column by the extent of its words and buttons, not its full-width
    // blocks, which had pushed names off a face that only the empty right half of the title's row covered; read at most four times a second)
    const uiBoxes = (w: number, h: number) => { const U0 = INS.ui, now = performance.now(); if (now - U0.at < 250 && U0.w === w && U0.h === h) return U0.b;
      const root = el.parentElement || document, cr = renderer.domElement.getBoundingClientRect(), out: number[][] = [];
      const add = (r: DOMRect) => { if (r.width > 0 && r.height > 0) out.push([r.left - cr.left, r.top - cr.top, r.right - cr.left, r.bottom - cr.top]); };
      root.querySelectorAll('.g3-time, .g3-right > *').forEach(e => add(e.getBoundingClientRect()));
      const head = root.querySelector('.g3-head');
      if (head) { const rg = document.createRange(), tw = document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
        for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.textContent || !n.textContent.trim() || !n.parentElement || getComputedStyle(n.parentElement).visibility === 'hidden') continue;   // (words that have stepped aside are not there)
          rg.selectNodeContents(n); for (const r of rg.getClientRects()) add(r); }
        // (the moment's line is a button as wide as its column: its words' own boxes, above, stand for it)
        head.querySelectorAll('button:not(.g3-lede), a, svg').forEach(e => add(e.getBoundingClientRect())); }
      Object.assign(U0, { at: now, w, h, b: out }); return out; };
    const placeInside = (w: number, h: number, boxes: [number, number, number, number][]) => {
      INS.shown = []; INS.rulShown = []; INS.masses = [];
      if (!faces.visible) { laysShown(false); if (FU.uRulF.value !== -1) FU.uRulF.value = -1; return; }
      laysShown(true);
      const N = U.uN.value, f = camera.position.clone().normalize(), Q = new THREE.Vector3();
      const scr = (v: THREE.Vector3) => { const q = v.project(camera); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; };
      const at = (k: number, r: number, th: number) => scr(Q.copy(N[(k + 1) % 3]).multiplyScalar(Math.cos(th)).addScaledVector(N[(k + 2) % 3], Math.sin(th)).multiplyScalar(r));
      const rOf = (z: number) => 1 - drawnOf(z, IN.s) / R_KM, mid = scr(Q.set(0, 0, 0));
      const fs = [0, 1, 2].filter(k => N[k].dot(f) > 0.2).sort((a, b) => N[b].dot(f) - N[a].dot(f)), k0 = fs[0] ?? 0;
      { const p0 = at(k0, 1, Math.PI / 4), p1 = at(k0, rOf(35), Math.PI / 4); INS.crustPx = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]); const c = Math.round(INS.crustPx * 2) / 2; if (c !== INS.said) { INS.said = c; setCrustPx(c); } }
      const ui = uiBoxes(w, h);
      const hits = (bb: number[], o: number[]) => bb[0] < o[2] && bb[2] > o[0] && bb[1] < o[3] && bb[3] > o[1];
      const free = (bb: [number, number, number, number]) => !(bb[0] < 2 || bb[2] > w - 2 || bb[1] < 2 || bb[3] > h - 2 || boxes.some(o => hits(bb, o)) || ui.some(o => hits(bb, o)));
      const dims = (x: HTMLElement) => { if (!x.dataset.w) { x.style.visibility = 'visible'; x.dataset.w = String(x.offsetWidth || 80); x.dataset.h = String(x.offsetHeight || 16); } return [+x.dataset.w, +x.dataset.h!]; };
      LAYS.forEach(([id, , z0, z1], j) => { const x = layNames[j], hide = () => { x.style.visibility = 'hidden'; };
        if (id === 'inner' && FU.uInner.value < 0.5) return hide();
        const r0 = rOf(z0), r1 = rOf(z1), rm = (r0 + r1) / 2;
        // (thick enough for a line of type somewhere? then where its band runs most nearly level, so the name lies along it, on any face that is seen)
        let thick = false; const cands: { p: number[]; sc: number }[] = [];
        for (const k of fs) for (let g = 0.1; g < 0.91; g += 0.08) { const th = g * Math.PI / 2, p0 = at(k, r0, th), p1 = at(k, r1, th), band = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]);
          if (band < 15) continue; thick = true; const pm = at(k, rm, th), pt = at(k, rm, th + 0.02), tx = pt[0] - pm[0], ty = pt[1] - pm[1], lv = Math.abs(tx) / (Math.hypot(tx, ty) || 1);
          cands.push({ p: pm, sc: lv + 0.2 * Math.min(band, 60) / 60 + 0.1 * N[k].dot(f) - (k === k0 ? 0 : 0.05) }); }
        const thinCrust = !thick && id === 'crust';
        if (!thick && !thinCrust) return hide();   // (at true scale the plates are named in the crust's words)
        const text = thinCrust && IN.s < 0.02 ? 'The crust: this thin' : LAYS[j][1]; if (x.textContent !== text) { x.textContent = text; x.dataset.w = ''; }
        const [tw] = dims(x);   // (measured only when its words change)
        if (thinCrust) for (let g = 0.12; g < 0.9; g += 0.1) cands.push({ p: at(k0, 1, g * Math.PI / 2), sc: 1 - Math.abs(g - 0.2) });
        cands.sort((a, b) => b.sc - a.sc);
        for (const c of cands) { const p = c.p, left = thinCrust && p[0] > mid[0], x0 = thinCrust ? (left ? p[0] - tw - 8 : p[0] + 8) : p[0] - tw / 2, y0 = p[1] - 8;
          const bb: [number, number, number, number] = [x0 - 2, y0 - 1, x0 + tw + 2, y0 + 17]; if (!free(bb)) continue;
          boxes.push(bb); x.style.visibility = 'visible'; INS.shown.push(id); x.classList.toggle('thin', thinCrust); x.classList.toggle('left', left);
          x.style.transform = `translate(${Math.round(x0)}px, ${Math.round(y0)}px)`; x.style.setProperty('--dot', thinCrust ? (left ? tw + 8 : -8) + 'px' : '0'); return; }
        hide(); });
      // the ruler: along the edge of the cut most nearly upright on the screen, its ticks on the face beside it that faces the reader more (the
      // shader draws the ticks: uRulF, uRulE), its numbers here, beside the ticks; the smaller numbers only where they have room
      let ru: [number, number, number] | null = null, sc = -1;   // (edge, face, which side of the face)
      for (let j = 0; j < 3; j++) { const fa = (j + 2) % 3, fb = (j + 1) % 3, cand = [fa, fb].filter(k => fs.includes(k)); if (!cand.length) continue;
        const k = cand.sort((a, b) => N[b].dot(f) - N[a].dot(f))[0], p1 = scr(Q.copy(N[j])), dx = p1[0] - mid[0], dy = p1[1] - mid[1], len = Math.hypot(dx, dy);
        const s1 = Math.abs(dy) / (len || 1) + 0.2 * Math.min(1, len / 200); if (s1 > sc) { sc = s1; ru = [j, k, k === fa ? 0 : 1]; } }
      if (!ru) { if (FU.uRulF.value !== -1) { FU.uRulF.value = -1; kick(80); } rulNames.forEach(x => { x.style.visibility = 'hidden'; }); }
      else { const [j, k, side] = ru; if (FU.uRulF.value !== k || FU.uRulE.value !== side) { FU.uRulF.value = k; FU.uRulE.value = side; kick(80); }
        INS.rul = [j, k];
        const inward = N[side === 0 ? (k + 2) % 3 : (k + 1) % 3];
        const tick = (z: number) => { const rr = rOf(z), p0 = scr(Q.copy(N[j]).multiplyScalar(rr)), p1 = scr(Q.copy(N[j]).multiplyScalar(rr).addScaledVector(inward, 0.02)), dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1; return [p0, dx / l, dy / l] as const; };
        const gap100 = (() => { const a = tick(100)[0], b = tick(200)[0]; return Math.hypot(a[0] - b[0], a[1] - b[1]); })();
        RUL.forEach((z, i) => { const x = rulNames[i], hide = () => { x.style.visibility = 'hidden'; };
          if (z < 1000 && !(gap100 >= 24 || (gap100 >= 12 && z % 200 === 0))) return hide();
          const [p0, ux, uy] = tick(z), [tw] = dims(x), ax = p0[0] + ux * 17, ay = p0[1] + uy * 17, x0 = ux >= 0 ? ax : ax - tw, y0 = ay - 8;
          const bb: [number, number, number, number] = [x0 - 1, y0, x0 + tw + 1, y0 + 16]; if (!free(bb)) return hide();
          boxes.push(bb); x.style.visibility = 'visible'; x.style.transform = `translate(${Math.round(x0)}px, ${Math.round(y0)}px)`; INS.rulShown.push(z); }); }
      // today: the great slow masses near the mantle's floor, and the fastest rock in the middle of the mantle, where the faces seen show them (after
      // the ruler's numbers, which come first)
      const T = INSD.tomo, today = !!T && FU.uTomo.value >= 0.5;
      const dirAt = (k: number, th: number) => Q.copy(N[(k + 1) % 3]).multiplyScalar(Math.cos(th)).addScaledVector(N[(k + 2) % 3], Math.sin(th)).normalize();
      // (the places that qualify, best first; the first of them with room for the name, the long one where the Earth is big enough, else the short)
      const rpx = (() => { const a = at(k0, 1, 0); return Math.hypot(a[0] - mid[0], a[1] - mid[1]); })();
      MASS.forEach(([id, long, short], j) => { const x = massNames[j], cands: { v: number; k: number; th: number; z: number; lat: number; lon: number }[] = [];
        if (today) for (const k of fs) for (let g = 0.1; g < 0.91; g += 0.04) { const th = g * Math.PI / 2, v3 = dirAt(k, th), lat = Math.asin(v3.y) * 180 / Math.PI, lon = Math.atan2(-v3.z, v3.x) * 180 / Math.PI;
          for (const z of id === 'slab' ? [900, 1150, 1400] : [2600, 2750]) {
            const ok = id === 'africa' ? lon > -20 && lon < 60 && lat > -55 && lat < 15 : id === 'pacific' ? (lon > 120 || lon < -80) && lat > -60 && lat < 45 : true;
            if (!ok) continue; const v = dvsAt(T!, lat, lon, z);
            if (id === 'slab' ? v > 0.9 : v < -1.2) cands.push({ v, k, th, z, lat, lon }); } }
        cands.sort((a, b) => id === 'slab' ? b.v - a.v : a.v - b.v);
        const sm = rpx < 200, text = sm ? short : long; if (x.textContent !== text) { x.textContent = text; x.classList.toggle('short', sm); x.dataset.w = ''; }
        const tried: number[][] = [];
        for (const best of cands) { if (tried.length >= 12) break;
          { const q = at(best.k, rOf(best.z), best.th); if (tried.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 18)) continue; tried.push(q); }   // (places spread out, not one spot tried twelve times)
          // (the name stands on the mantle's side of the place, outwards from it, so a mass at the floor is not lettered over the core)
          const [tw, th2] = dims(x), p = at(best.k, rOf(best.z), best.th), po = at(best.k, rOf(best.z - 300), best.th), ol = Math.hypot(po[0] - p[0], po[1] - p[1]) || 1;
          const off = id === 'slab' ? 0 : Math.min(Math.abs((po[0] - p[0]) / ol) * tw / 2 + Math.abs((po[1] - p[1]) / ol) * th2 / 2 + 4, 90);
          const x0 = p[0] + (po[0] - p[0]) / ol * off - tw / 2, y0 = p[1] + (po[1] - p[1]) / ol * off - th2 / 2, bb: [number, number, number, number] = [x0 - 2, y0 - 1, x0 + tw + 2, y0 + th2 + 1];
          if (!free(bb)) continue;
          boxes.push(bb); x.style.visibility = 'visible'; x.style.transform = `translate(${Math.round(x0)}px, ${Math.round(y0)}px)`;
          INS.masses.push({ id, dvs: +best.v.toFixed(2), lat: Math.round(best.lat), lon: Math.round(best.lon), z: best.z, x: Math.round(p[0]), y: Math.round(p[1]) }); return; }
        x.style.visibility = 'hidden'; });
    };
    // THE NAMES KEEP UP WITH THE HAND (17 Dec 2026; Evan: “the movement needs to be reactive and buttery smooth”). Measured while a hand turned
    // the globe in 1500 CE: every frame read each mark's visibility, opacity, transform and classes back from the page, and tested every name
    // against every other. Now each mark keeps what its element holds (nothing is read back), and the pass that decides which names are shown,
    // and on which side of their dots, runs only on some frames:
    //   in full: when the marks or a layer changed, the screen changed size, a check asks, the cut is open (its names come first), the view
    //            was put somewhere at one go (not by a hand, a glide or a turn the page makes), it has jumped NAME_JUMP px, on every third
    //            moving frame once the view has moved NAME_PX px since the last full pass, and as soon as the view has been still for
    //            NAME_REST ms (or a frame is drawn with it still), so that the names at rest are always a full pass's;
    //   carried: on the moving frames between, each shown name is only moved to where its point now is (so every name is in its place on
    //            every frame) and faded or hidden at the rim, with the side and the words the last full pass gave it; a name that comes
    //            round the rim, or finds room, waits for the next full pass, two frames at most;
    //   not at all: when neither the view nor anything else has changed since the last pass.
    const NAME_PX = 4, NAME_EVERY = 3, NAME_JUMP = 80, NAME_REST = 30, UNDER = 9;   // (UNDER: a name under or over its dot begins this far from the dot's middle, px; styles.css)
    const MK = { marks: null as Mark[] | null, L: null as Layers | null, w: 0, h: 0, nameR: 0, n: 0, part: false, cam: new Float64Array(32),
      ref: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], at: new Float64Array(6), full: 0, light: 0, skip: 0 };
    const seen = (m: Mark, on: boolean) => { if (m.vis !== on) { m.vis = on; m.st.visibility = on ? 'visible' : 'hidden'; } };
    // (a name fades in over a narrow band at the rim, so it is readable or not there: a wide band left a ring of grey half-names)
    const opOf = (facing: number) => Math.round(Math.min(1, (facing - 0.15) / 0.08) * 20);   // (a mark's opacity, in twentieths)
    const stand = (m: Mark, facing: number, x0: number, y0: number) => { const op = opOf(facing), tx = Math.round(x0), ty = Math.round(y0);
      if (m.op !== op) { m.op = op; m.st.opacity = String(op / 20); }
      if (m.tx !== tx || m.ty !== ty) { m.tx = tx; m.ty = ty; m.st.transform = `translate(${tx}px, ${ty}px)`; } };
    const MV = new THREE.Vector3(), MN = new THREE.Vector3(), MQ = new THREE.Vector3();
    // (the tapped ground's mark, where that ground is on the screen now; hidden on the far side, in the cut, under a phone's card, and when the
    //  card is of a pin, which marks itself)
    const placeTap = () => { let tf = '';
      if (cur && TAP.ground && U.uPick.value > 0) { const p = TAP.v.copy(U.uPickP.value), i = cur.deep ? -1 : cellOf(cur, p), e = i >= 0 ? cur.E[i] : 0; p.multiplyScalar(lift(e === e ? e : 0) + 0.004);
        if (MN.copy(p).normalize().dot(MV.copy(camera.position).sub(p).normalize()) > 0.12 && !cutIn(p)) { const q = MQ.copy(p).project(camera), y = (1 - q.y) / 2 * el.clientHeight;
          if (y + 13 < cardTop) tf = `translate(${Math.round((q.x + 1) / 2 * el.clientWidth)}px, ${Math.round(y)}px)`; } }
      if (tf !== TAP.tf) { TAP.tf = tf; tapEl.style.visibility = tf ? 'visible' : 'hidden'; if (tf) tapEl.style.transform = tf; } };
    let lastR = 0;
    // (a land's or a sea's name never hangs off the Earth, at rest or while it turns: mid-drag “LAURASIA” had run from the rim out over the stars,
    //  the judges on a phone, 17 Dec 2026; measured over 24 views of three moments, a third of the names shown had letters off the disc. A name
    //  near the rim is moved in along its own line by the least that keeps its letters on the disc, and no further than keeps it lying across
    //  its own point; one that cannot be is not shown. The dots near the rim already keep their names back; a town, the chosen animal and the
    //  eruptions and impacts keep theirs, rule 5.) Returns the name's left edge, or NaN.
    const onDisc = (x: number, y0: number, wd: number, ht: number, cx: number, cy: number, R: number) => {
      const dy = Math.max(cy - y0, y0 + ht - cy), c2 = R * R - dy * dy; if (!(c2 > 0)) return NaN;
      const c = Math.sqrt(c2), xl = x - wd / 2; if (wd > 2 * c) return NaN;
      const x0 = Math.min(Math.max(xl, cx - c), cx + c - wd);
      return Math.abs(x0 - xl) > wd / 2 - 6 ? NaN : x0; };
    // (a name's box wholly on the Earth's disc: its four corners within the radius)
    const onEarth = (x0: number, y0: number, wd: number, ht: number, cx: number, cy: number, R: number) => {
      const dx = Math.max(Math.abs(x0 - cx), Math.abs(x0 + wd - cx)), dy = Math.max(Math.abs(y0 - cy), Math.abs(y0 + ht - cy)); return dx * dx + dy * dy <= R * R; };
    // (force: in full whatever has changed; moving: the view is being moved, by a hand, a glide or a turn the page makes)
    const placeMarks = (force = false, moving = false) => {
      const w = el.clientWidth, h = el.clientHeight, cam = camera.position, R = lastR = globeR(h);
      // has the view moved since the last pass? (the camera's own matrices, which place every name)
      const cw = camera.matrixWorldInverse.elements, cp = camera.projectionMatrix.elements, K = MK.cam; let same = MK.w === w && MK.h === h;
      for (let i = 0; i < 16; i++) { if (K[i] !== cw[i] || K[16 + i] !== cp[i]) same = false; K[i] = cw[i]; K[16 + i] = cp[i]; }
      let full = force || faces.visible || MK.marks !== marks || MK.L !== L || MK.nameR !== SHOW.nameR || MK.w !== w || MK.h !== h;
      if (!full && same) { if (!MK.part) { MK.skip++; return; } full = true; }   // (nothing has moved: nothing to do, unless the names were only carried: they settle)
      if (!moving) full = true;   // (put somewhere at one go: placed in full at once, so a view a check or a link sets has its names on its first frame)
      if (!full) {   // (moving: how far, in px, since the names were last placed in full; the two points off the middle count double, for a turn of north or a pinch)
        let mv = 0; for (let i = 0; i < 3; i++) { const q = MQ.copy(MK.ref[i]).project(camera), dd = Math.hypot((q.x + 1) / 2 * w - MK.at[i * 2], (1 - q.y) / 2 * h - MK.at[i * 2 + 1]); mv = Math.max(mv, i ? dd * 2 : dd); }
        full = mv > NAME_JUMP || (MK.n >= NAME_EVERY - 1 && mv > NAME_PX); }
      const c0 = MQ.set(0, 0, 0).project(camera), ecx = (c0.x + 1) / 2 * w, ecy = (1 - c0.y) / 2 * h;   // (the Earth's middle on the screen)
      if (!full) {
        placeLines(w, h);
        for (const m of marks) { if (!m.vis) continue;
          const facing = MN.copy(m.p).normalize().dot(MV.copy(cam).sub(m.p).normalize()); if (facing < 0.15) { seen(m, false); continue; }
          const q = MQ.copy(m.p).project(camera), xq = (q.x + 1) / 2 * w; let yc = (1 - q.y) / 2 * h - m.h / 2 + (m.under || 0);
          if (yc + m.h + (m.cv === 1 ? UNDER + 2 : 0) > cardTop) { seen(m, false); continue; }
          if (m.pick || m.life) { const edge = R - (m.life ? 12 : 7) - Math.hypot(xq - ecx, yc + m.h / 2 - ecy);
            if (edge < 0 && m.kind !== 'town' && m.kind !== 'spark' && !(m.life && m.life.id === LIFE.sel)) { seen(m, false); continue; }
            stand(m, Math.min(facing, 0.15 + 0.08 * Math.max(0.1, edge / 8)), xq + m.dx, yc); continue; }
          yc += m.dy; const xf = onDisc(xq, yc, m.w, m.h, ecx, ecy, R - 1); if (xf !== xf) { seen(m, false); continue; }
          stand(m, facing, xf, yc); }
        MK.n++; MK.part = true; MK.light++; return; }
      const boxes: [number, number, number, number][] = []; placeInside(w, h, boxes); const ui = uiBoxes(w, h);
      // (the open card's own mark is placed first, so no other name has taken its room: the Roman Empire's card stood open with no name on its land)
      const mine = CH.key ? marks.filter(m => CH.key === m.kind + ':' + m.text) : [];
      const box = (a: number, y0: number, wd: number, ht: number): [number, number, number, number] => [a - 2, y0 - 1, a + wd + 2, y0 + ht + 1];
      // (the screen's edges count as taken, all four: a name is never cut off by them, “Mosasaur…”; one wholly past an edge is not placed)
      const hit = (bb: [number, number, number, number]) => bb[0] < 2 || bb[2] > w - 2 || bb[1] < 2 || bb[3] > h - 2 || boxes.some(o => bb[0] < o[2] && bb[2] > o[0] && bb[1] < o[3] && bb[3] > o[1]);
      // (a land's or a sea's name never runs through the words over the globe: “EURASIA” ran into the header's sentence when the Earth was moved up, 22 Dec 2026)
      const overUi = (bb: [number, number, number, number]) => ui.some(o => bb[0] < o[2] && bb[2] > o[0] && bb[1] < o[3] && bb[3] > o[1]);
      // one mark at one of its places. `strict`: only if it can be lettered there (a place of several is being tried, and nothing is written
      // unless it stands); otherwise as far as it can be shown at all: its name, its dot alone, or nothing
      const tryAt = (m: Mark, P: THREE.Vector3, strict: boolean, chosen: boolean): boolean => {
        const no = () => { if (!strict) seen(m, false); return false; };
        const facing = MN.copy(P).normalize().dot(MV.copy(cam).sub(P).normalize()); if (facing < 0.15 || cutIn(P)) return no();
        const q = MQ.copy(P).project(camera), x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h;
        const dotted = !!(m.pick || m.life), xa = m.pick ? x - 7 : x - 11; let y0 = y - m.h / 2 + (m.under || 0);
        // (a dot near the rim keeps its name back, the dot alone, a touch names it: lettered there, a name ran from its place over another land
        //  or hung off the Earth over the stars, “Haudenosaunee Confederacy” across the North Atlantic from Labrador, found by the look eval)
        // (a pin or a dot lies wholly on the Earth, or is not drawn: at the rim half of it hung over the stars)
        const edge = dotted ? R - (m.life ? 12 : 7) - Math.hypot(x - ecx, y - ecy) : 9;
        if (edge < 0 && m.kind !== 'town' && m.kind !== 'spark' && !(m.life && m.life.id === LIFE.sel)) return no();
        // (at rest a mark is whole or not there: one caught in the fade's narrow band at the rim stood as a grey ghost that could be neither read
        //  nor ignored, “Siberian Traps” faint over the stars in the plain view of 252 Ma, found by the look eval, 21 Dec 2026; while the Earth
        //  turns a mark still fades through the band, and the pass that follows the turn settles it one way or the other)
        const fo = dotted ? Math.min(facing, 0.15 + 0.08 * Math.max(0.1, edge / 8)) : facing;
        if (!moving && opOf(fo) < 10) return no();
        const rim = dotted && facing < 0.5, own = m.kind === 'place' || m.kind === 'belief' || m.kind === 'work' || m.kind === 'route' || m.kind === 'empire';
        let x0 = dotted ? xa : x - m.w / 2, bx = box(x0, y0, m.w, m.h), nb: [number, number, number, number] | null = null, flip = false, cv = 0,
          bare = dotted && (!(chosen || wantsName(m, R)) || (rim && !own && m.kind !== 'town' && m.kind !== 'spark' && !(m.life && m.life.id === LIFE.sel)));
        // (an eruption or impact keeps its name even at the rim: every glow on the map is named on the map, CLAUDE.md rule 5; the share eval
        //  found the Karoo-Ferrar's orange dot unnamed at the edge of the Earth)
        const fits = (xs: number) => onEarth(xs, y0, m.w, m.h, ecx, ecy, R - 1), xl = x - m.w + 7;
        if (dotted && !bare && rim && own) {
          const left = x > ecx, xs = left ? xl : xa;
          if (fits(xs)) { if (left) { x0 = xs; bx = box(x0, y0, m.w, m.h); flip = true; } }
          else if (!chosen) return no(); }
        // (a name beside a dot lies wholly on the Earth, wherever the dot is: a name can cross the Earth's edge from well inside the rim (on a
        //  phone's Earth, 170 px in radius, a dot a tenth of the way in is 17 px from the edge; on a desktop's Today “The International Space
        //  Station” ran from Kazakhstan out over the stars). Beside the dot, towards the Earth's middle first when the dot is at the rim; else on
        //  its other side; else, for a painting, a faith, a great work, a route, an eruption or impact, under the dot or over it. With no such
        //  place an eruption or impact waits, dot and name together, until the Earth has turned (no glow without its name, CLAUDE.md rule 5);
        //  any other name steps back to its dot, and the rules below say which dots may stand alone. The open card's own mark, the reader's
        //  town and the chosen animal keep their names)
        if (dotted && !bare && !(rim && own)) {
          const canFlip = !!m.pick && m.kind !== 'empire', first = canFlip && rim && x > ecx ? xl : xa, second = first === xa ? xl : xa;
          const to = (xs: number) => { if (xs === xl) { x0 = xl; bx = box(x0, y0, m.w, m.h); flip = true; } };
          if (fits(first)) to(first);
          else if (canFlip && fits(second) && !hit(box(second, y0, m.w, m.h))) to(second);
          else { const tw = m.tw || 0, db = box(xa, y0, m.dw || 14, m.h);
            if (tw && (own || m.kind === 'spark') && m.kind !== 'empire' && !hit(db)) for (const v of [1, 2]) { const ny = v === 1 ? y + UNDER : y - UNDER - 12, c = box(x - tw / 2, ny, tw, 12);
              if (!hit(c) && c[3] <= cardTop && onEarth(c[0], c[1], c[2] - c[0], c[3] - c[1], ecx, ecy, R - 1)) { cv = v; nb = c; bx = db; break; } }
            if (!cv) { if (m.kind === 'spark') { if (!chosen) return no(); }
              else if (!chosen && m.kind !== 'town' && !(m.life && m.life.id === LIFE.sel)) bare = true; } } }
        if (dotted && !bare && !cv && hit(bx)) {
          // a name with a dot whose right side is taken goes on its left, as atlases letter a crowded town (two faiths that began in Jerusalem);
          // with neither side free, under its dot or over it (a faith, a great work, a route, a painting, an eruption or impact: the Great
          // Pyramid beside Alexandria and the gods of Egypt); with no room at all, its dot alone
          if (m.pick && m.kind !== 'empire' && !rim && !hit(box(xl, y0, m.w, m.h)) && fits(xl)) { x0 = xl; bx = box(x0, y0, m.w, m.h); flip = true; }
          else { const tw = m.tw || 0, db = box(xa, y0, m.dw || 14, m.h);
            if (tw && !rim && (own || m.kind === 'spark') && m.kind !== 'empire' && !hit(db)) for (const v of [1, 2]) { const ny = v === 1 ? y + UNDER : y - UNDER - 12, c = box(x - tw / 2, ny, tw, 12);
              if (!hit(c) && c[3] <= cardTop && onEarth(c[0], c[1], c[2] - c[0], c[3] - c[1], ecx, ecy, R - 1)) { cv = v; nb = c; bx = db; break; } }
            if (!cv) bare = true; } }
        if (strict && (bare || !dotted)) return false;
        if (bare && !chosen && (m.kind === 'work' || m.kind === 'route' || m.kind === 'empire' || (rim && own))) return no();
        if (bare) { x0 = xa; bx = box(x0, y0, m.dw || 14, m.h); }
        if (!dotted) {   // (a land's or a sea's name whose middle a pin has taken stands a little above or below it: “North America” had given way to an animal's dot)
          let ok = false; for (const dy of [0, -18, 18, -36, 36]) { y0 = y - m.h / 2 + dy; x0 = onDisc(x, y0, m.w, m.h, ecx, ecy, R - 1); if (x0 !== x0) continue; bx = box(x0, y0, m.w, m.h); if (!overUi(bx) && !hit(bx) && bx[3] <= cardTop) { m.dy = dy; ok = true; break; } }
          if (!ok) return no(); }
        if (hit(bx) || bx[3] > cardTop) return no();
        if (m.cf !== flip) { m.cf = flip; m.el.classList.toggle('flip', flip); }
        if (m.cv !== cv) { m.el.classList.toggle('under', cv === 1); m.el.classList.toggle('over', cv === 2); m.cv = cv; }
        if (m.life || m.kind === 'city') { if (m.cn === bare) { m.cn = !bare; m.el.classList.toggle('named', !bare); } }
        else if (dotted && m.cb !== bare) { m.cb = bare; m.el.classList.toggle('bare', bare); }
        boxes.push(bx); if (nb) boxes.push(nb); seen(m, true); m.p = P; m.dx = x0 - x; stand(m, moving ? fo : 1, x0, y0);
        return true; };
      for (const m of mine.length ? [...mine, ...marks.filter(m => !mine.includes(m))] : marks) {
        const on = m.kind === 'town' || m.kind === 'spread' || (m.kind === 'life' ? L.life : m.kind === 'empire' ? L.empires : m.kind === 'city' ? L.cities : m.kind === 'belief' ? L.beliefs
          : m.kind === 'route' ? L.routes : m.kind === 'work' ? L.works : m.pick ? L.places : m.kind === 'lake' ? L.names && L.waters : L.names);
        if (!on) { seen(m, false); continue; }
        // NO SYMBOL WITHOUT ITS NAME (the design-book judge, 21 Dec 2026: seven rings, five squares and the roads' lines stood unnamed on a
        // phone's Earth, and a painting's gold dot at the rim): a faith's ring, a great work's square and a trade route are drawn only from
        // the size at which their names are (or when theirs is the open card); `own` are the kinds whose dot says nothing without its name:
        // at the rim theirs is lettered towards the Earth's middle where it lies wholly on the Earth, and else the mark waits until the
        // Earth has turned; a great work, a route or an empire with no room for its name at any of its places is not drawn (a faith or a
        // painting whose name another has taken keeps its dot beside it: two faiths that began in Jerusalem)
        const chosen = CH.key === m.kind + ':' + m.text;
        if (!chosen && R < SHOW.nameR && (m.kind === 'work' || m.kind === 'route' || (m.kind === 'belief' && !m.named))) { seen(m, false); continue; }
        // (its first place, then the others it may stand at, each only if it can be lettered there; with none, its first place as far as that goes)
        let stood = false;
        if (m.alt && m.alt.length && (chosen || wantsName(m, R))) { stood = tryAt(m, m.p0, true, chosen); for (let i = 0; !stood && i < m.alt.length; i++) stood = tryAt(m, m.alt[i], true, chosen); }
        if (!stood) { m.p = m.p0; tryAt(m, m.p0, false, chosen); }
      }
      placeLines(w, h);   // (after the marks: a line follows its own mark)
      // (what this pass was made for, and three points of the Earth to measure the view's motion by: the one that faces the reader, and one
      // half a radian above it and beside it on the screen)
      // (a full pass made while the Earth moves still owes the pass at rest, which settles each mark whole or not there)
      MK.marks = marks; MK.L = L; MK.nameR = SHOW.nameR; MK.w = w; MK.h = h; MK.n = 0; MK.part = moving; MK.full++;
      const e = camera.matrixWorld.elements, c = MK.ref[0].copy(cam).normalize();
      MK.ref[1].set(e[4], e[5], e[6]).multiplyScalar(Math.sin(0.5)).addScaledVector(c, Math.cos(0.5)).normalize();
      MK.ref[2].set(e[0], e[1], e[2]).multiplyScalar(Math.sin(0.5)).addScaledVector(c, Math.cos(0.5)).normalize();
      for (let i = 0; i < 3; i++) { const q = MQ.copy(MK.ref[i]).project(camera); MK.at[i * 2] = (q.x + 1) / 2 * w; MK.at[i * 2 + 1] = (1 - q.y) / 2 * h; }
    };
    // the town's ground, located every million years back to 540 million years ago (and every two before): the card adds up the distance
    // its plate carried it, step by step; the path is not drawn (Evan, 10 Dec 2026: a dotted line across the globe was “way too messy”)
    let here: { name: string; lat: number; lon: number; at: unknown; trail: [number, THREE.Vector3][] } | null = null;
    const townCardOf = (b: Built) => { if (!here) return null; const ll = W.locate(here.at, b.t); let km = 0, prev: THREE.Vector3 | null = null;
      for (const [age, v] of here.trail) { if (age > b.t) break; if (prev) km += kmBetween(prev, v); prev = v; }   // the path from now back to the moment, step by step
      let ground = 'Not on this map', known = false;
      if (ll && b.deep) { known = true; ground = deepLand(b, vOf(ll[0], ll[1])) ? 'Land; no heights are known this far back' : 'Sea'; }
      else if (ll) { const v = vOf(ll[0], ll[1]), i = cellOf(b, v); known = i >= 0;
        if (i < 0) ground = b.seams && b.seams[texel(v)] ? 'Land, in a seam where a range has been squeezed shorter since (its height filled from the ground either side)' : 'Open ocean: the deep sea floor is not on the plates';
        else { const e = b.E[i]; ground = e !== e ? 'Not known' : b.U[i] ? (e < 0 ? 'Under the sea, depth not known' : 'Land, height not known')
          : e < 0 ? `Under the sea, about ${Math.abs(Math.round(e / 10) * 10).toLocaleString('en')} m deep` : `Land, about ${Math.round(e / 10) * 10 < 10 ? 'at sea level' : (Math.round(e / 10) * 10).toLocaleString('en') + ' m above the sea of the time'}`; } }
      return { name: here.name, t: b.t, then: ll ? [ll[1], ll[0]] as [number, number] : null, today: [here.lat, here.lon] as [number, number], km: Math.round(km / 10) * 10, ground, known,
        land: /^Land/.test(ground) ? true : /^(Sea|Under the sea|Open ocean)/.test(ground) ? false : null }; };
    const setTown = (x: Town | null, turnTo = false) => {
      if (!x) { here = null; setTownCard(null); if (cur) setMarks(cur); kick(200); return; }
      const at = W.attach(x.lat, x.lon, W.MAXT), pts: [number, THREE.Vector3][] = [];
      for (let age = 0; age <= W.MAXT; age += age < 540 ? 1 : 2) { const ll = W.locate(at, age); if (ll) pts.push([age, vOf(ll[0], ll[1])]); }
      here = { ...x, at, trail: pts };
      if (cur) { setMarks(cur); setTownCard(townCardOf(cur));
        const m = marks.find(k => k.kind === 'town'); if (turnTo && m) { controls.autoRotate = false; const d = camera.position.length();
          turn = { a: camera.position.clone().normalize(), b: m.p.clone().normalize().add(new THREE.Vector3(0, 0.1, 0)).normalize(), from: performance.now(), dur: reduceMotion() ? 1 : 1400, d }; } }
      kick(1500);
    };
    let L: Layers = { relief: true, plates: false, motion: false, fossils: false, rocks: false, ice: true, sky: true, names: true, places: true, life: true, waters: true, empires: true, cities: true, beliefs: true, routes: true, works: true, inside: false };
    // THE EVIDENCE LENS (“How sure are we?”, as the paintings have it): v from 0, the whole globe, to 2, only what was found. What is painted
    // fades over 0 → 1 (the grain below the maps' degree, the patches, the coasts' and belts' uneven reading, the ice sheets' painted height, the
    // chop); what is worked out from clues goes to pencil over 1 → 2 (the land's place, heights, coasts, colours, the seas, the ice). From the first
    // touch of pencil the fossil finds and the climate rocks are drawn, whatever their switches, inked so they stand out on the paper
    let lens = 0, octSet = U.uOct.value as number;
    const findsOn = () => L.fossils || lens > 1, rocksOn = () => L.rocks || lens > 1;
    const setLens = (v: number) => { const was = lens > 1; lens = Math.max(0, Math.min(2, v)); const paint = Math.max(0, 1 - lens), pen = Math.max(0, lens - 1);
      U.uPaint.value = paint; U.uDome.value = paint; U.uPencil.value = pen; U.uOct.value = paint > 0 ? octSet : 0;   // (none of the grain's work once it is all gone)
      const ink = pen > 0 ? 1 : 0; if (findMat.uniforms.uInk.value !== ink) { findMat.uniforms.uInk.value = ink; findMat.blending = ink ? THREE.NormalBlending : THREE.AdditiveBlending; findMat.needsUpdate = true; }
      if (was !== lens > 1) { finds.visible = findsOn(); rocks.visible = rocksOn(); if (cur) { setFinds(cur); setRocks(cur); } }
      kick(300); };
    const applyLayers = (l: Layers) => { const was = L; L = l; if (cur && cur.t <= HIST_T && was.empires !== l.empires) show(cur.t); U.uExag.value = l.relief ? EXAG : 0; U.uPlates.value = l.plates ? 1 : 0; U.uIceOn.value = l.ice ? 1 : 0; U.uSky.value = l.sky ? 1 : 0; U.uWaters.value = l.waters ? 1 : 0;
      atmo.visible = !!cur && l.sky; insideNow(cur); arrows.visible = l.motion; finds.visible = findsOn(); rocks.visible = rocksOn(); if (cur) { setArrows(cur); setFinds(cur); setRocks(cur); } if (!l.places) setPick(null); kick(300); };

    let until = 0, fade: { from: number; dur: number } | null = null, turn: { a: THREE.Vector3; b: THREE.Vector3; from: number; dur: number; d: number; d1?: number; done?: () => void } | null = null;
    const touched = { v: false }; let stepping: string | null = null;
    const CMP = { ro: NaN, st: -1 };   // (what the compass shows now)   // (the site being stepped into, for the checks)
    // what the globe's work costs, for the speed checks (milliseconds of the page's own time; the drawing itself is the graphics chip's)
    const PERF = { frames: 0, idle: 0, render: 0, marks: 0, light: 0, builds: [] as [number, number][], slices: [] as number[] };   // (slices: each build's longest slice, ms)   // (light: frames drawn smaller and stretched)   // (frames + idle: how often the loop ran)
    // a frame is drawn only when something changed (the camera, a glide, a fade, or anything that kicked it); otherwise the loop only waits
    let dirty = true, held = false, lastMove = 0, lastDraw = 0, lastUpd = 0, lastCam = 0;   // (lastCam: when the camera last moved)
    let drawnPR = PR_FULL;   // (the sharpness of the last frame drawn: the canvas's own, or a lighter one's)
    // a moving frame's sharpness follows how fast this device draws (Evan, 16 Dec 2026: “reactive and buttery smooth”): the time between moving
    // frames is watched, and if they come slower than about 44 a second the moving picture is drawn smaller, and if they keep up with the screen it is
    // drawn sharper, up to the still picture's own (then nothing changes when the hand stops). (The belts' patches are kept in a moving frame: left
    // out, a fifth less work, the green of a coast faded as the hand moved and came back when it stopped, Dec 2026)
    // (what this device managed is remembered on it, so the next visit's first turn starts there: beforeus.globe3d.pr)
    const PR_MIN = Math.max(0.5, PR_FULL * 0.35), PR_KEY = 'beforeus.globe3d.pr', FPS = { ema: 0, min: 1e9, n: 0, prev: 0 };
    let prMove = (() => { try { const v = +(localStorage.getItem(PR_KEY) || 0); return v >= PR_MIN && v <= PR_FULL ? v : PR_MOVE; } catch { return PR_MOVE; } })();
    const pace = (now: number) => { const iv = now - FPS.prev; FPS.prev = now; if (iv <= 2 || iv > 250) return;
      FPS.min = Math.min(FPS.min, Math.max(6.5, iv)); FPS.ema = FPS.ema ? FPS.ema * 0.8 + iv * 0.2 : iv; if (++FPS.n < 8) return; FPS.n = 0;
      const goal = Math.min(FPS.min, 17.5);
      const was = prMove;
      if (FPS.ema > Math.max(goal, 16.7) * 1.35 && prMove > PR_MIN) prMove = Math.max(PR_MIN, prMove * 0.85);
      else if (FPS.ema < goal * 1.12 && prMove < PR_FULL) prMove = Math.min(PR_FULL, prMove * 1.08 > PR_FULL * 0.96 ? PR_FULL : prMove * 1.08);
      if (prMove !== was) try { localStorage.setItem(PR_KEY, prMove.toFixed(3)); } catch { /* */ } };
    const setPR = (x: number) => { if (drawnPR === x) return; drawnPR = x; for (const m of [findMat, rockMat, starMat]) m.uniforms.uScale.value = x; };
    // one frame at a time: a frame asked for while one is waiting is the same frame (a forced one, for the checks, takes the waiting one's place)
    let dioT = NaN, dioV: { P: Place; v: THREE.Vector3 }[] = [], overId = '';   // the places with a diorama, where each lay at the moment shown, and the one the view is over
    const frame = (now: number, force = false) => {
      if (force && raf) cancelAnimationFrame(raf); raf = 0; if (!live) return;
      if (view && view.from && now - view.from < 450) { const k = Math.min(1, (now - view.from) / 450), e = k * k * (3 - 2 * k), w = el.clientWidth, h = el.clientHeight;
        camera.setViewOffset(w, h, view.x0 + (view.x1 - view.x0) * e, view.y0 + (view.y1 - view.y0) * e, w, h); camera.updateProjectionMatrix(); dirty = true; }
      else if (view && view.from) { view.from = 0; view.x0 = view.x1; view.y0 = view.y1; const w = el.clientWidth, h = el.clientHeight; camera.setViewOffset(w, h, view.x1, view.y1, w, h); camera.updateProjectionMatrix(); dirty = true; }
      const anim = !!(fade || turn || (view && view.from));
      if (fade) { const k = Math.min(1, (now - fade.from) / fade.dur); U.uMix.value = k * k * (3 - 2 * k); if (k >= 1) fade = null; }
      if (turn) { const k = Math.min(1, (now - turn.from) / turn.dur), e = k * k * (3 - 2 * k);
        // (along the great circle, at an even pace eased at both ends: a straight line between the two directions, normalised, had rushed through
        // the middle of a long turn and, to the far side of the Earth, passed near the centre and flipped)
        const v = slerpDir(turn.a, turn.b, e), d = turn.d1 == null ? turn.d : turn.d + (turn.d1 - turn.d) * (k * k * k * (k * (6 * k - 15) + 10));
        camera.position.copy(v.multiplyScalar(d)); if (k >= 1) { const done = turn.done; turn = null; if (done) done(); } }
      // (the slow turn by the time passed, not a step a frame: on a screen that refreshes 120 times a second it had turned twice as fast)
      const dt = now - lastUpd > 100 || now <= lastUpd ? 1 / 60 : (now - lastUpd) / 1000; lastUpd = now;
      const moved = controls.update(dt), spin = controls.autoRotate && !held && !anim;
      // the compass turns with the picture (the needle shows where north is at the middle of the view) and says what a tap will do
      const cb = compassRef.current;
      if (cb) { const ro = controls.roll, off = Math.abs(ro) > NORTH, st = off ? 1 : fitLen > 0 && camera.position.length() < fitLen * 0.97 ? 2 : 0;
        if (!(Math.abs(ro - CMP.ro) <= 1e-4)) { CMP.ro = ro; cb.style.setProperty('--ro', (ro * 180 / Math.PI).toFixed(2) + 'deg'); }
        if (st !== CMP.st) { CMP.st = st; const w = ['North is up', 'Put north back up', 'Back to the whole Earth'][st]; cb.dataset.st = String(st); cb.setAttribute('aria-label', w); cb.title = w; } }
      // close over a place that has a diorama, the page offers the view from above (Evan, 20 Dec 2026: “for the view of the globe, where
      // you're like zooming in, and then you can … see a bird's eye view of the ages”): within OVER_DEG of where the place lay at this
      // moment, nearer than OVER_DIST, and only at a moment near the place's own (as its name on the globe)
      if (cur) { if (cur.t !== dioT) { const tt = cur.t; dioT = tt; dioV = []; for (const P of PLACES) if (P.dio && near(P, tt)) { const ll = W.locate(att('p:' + P.id, P.at[0], P.at[1], P.t), tt); if (ll) dioV.push({ P, v: vOf(ll[0], ll[1]) }); } }
        const len = camera.position.length(), hit = len <= OVER_DIST && !stepping ? dioV.find(o => o.v.dot(camera.position) / len >= OVER_COS) : undefined, id = hit ? hit.P.id : '';
        if (id !== overId) { overId = id; setOver(hit ? hit.P : null); } }
      if (held || anim || (moved && !spin)) lastMove = now; if (moved) lastCam = now;
      // the slow turn at rest is drawn sharp, at most 30 times a second; a hand or a glide is drawn lighter until a fifth of a second after it stops
      const light = !force && now - lastMove < 200;
      const draw = force || anim || dirty || (moved && !(spin && now - lastDraw < 30)) || (!light && drawnPR !== PR_FULL);
      if (draw) { if (light && now - lastDraw < 250) pace(now); else FPS.prev = now;
      setPR(light ? prMove : PR_FULL); dirty = false; lastDraw = now;
      // the light comes from over the viewer's left shoulder, about 30° from the line of sight (as a painted globe is lit): all of the globe
      // that faces you is in the light, the relief casts its light and shade, and only a thin rim at the lower right turns away
      const f = camera.position.clone().normalize(), r = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);   // (the screen's own across and up, whichever way north is turned)
      U.uSun.value.copy(f).multiplyScalar(0.86).addScaledVector(r, -0.42).addScaledVector(u, 0.30).normalize(); U.uDpr.value = drawnPR;
      U.uRelL.value.copy(f).multiplyScalar(0.45).addScaledVector(r, -0.63).addScaledVector(u, 0.63).normalize();
      if (L.inside) cutFrame(f, r, u, CUT_AIM).forEach((v, i) => U.uN.value[i].set(v[0], v[1], v[2]));   // (the cut turns with the reader: it always faces them)
      U.uCam.value.copy(camera.position);
      const p0 = performance.now();
      if (drawnPR === PR_FULL) renderer.render(scene, camera);
      else { const rw = Math.max(1, Math.round(el.clientWidth * drawnPR)), rh = Math.max(1, Math.round(el.clientHeight * drawnPR)); if (moveRT.width !== rw || moveRT.height !== rh) moveRT.setSize(rw, rh);
        renderer.setRenderTarget(moveRT); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(blitScene, blitCam); PERF.light++; }
      // (a frame a hook forces is the view as it stands: its names are placed as at rest, whatever moved to get there)
      const p1 = performance.now(); placeMarks(force, !force && (moved || anim)); placeTap();
      PERF.frames++; PERF.render += p1 - p0; PERF.marks += performance.now() - p1; }
      // (nothing drawn and the view still for a moment: names that the last moving frame only carried are placed in full, so what stands at rest
      // is a full pass's; a moment, because on a screen that refreshes faster than the hand reports, every other frame has no motion in it)
      else { PERF.idle++; if (MK.part && !moved && now - lastCam >= NAME_REST) placeMarks(); placeTap(); }
      // (the camera's 'change' during controls.update() may already have asked for the next frame: never ask twice, or the frames double each time)
      if (!raf && (fade || turn || controls.autoRotate || held || now < until || drawnPR !== PR_FULL || MK.part)) raf = requestAnimationFrame(frame);
    };
    const wake = (ms = 1200) => { until = Math.max(until, performance.now() + ms); if (!raf) raf = requestAnimationFrame(frame); };
    const kick = (ms = 1200) => { dirty = true; wake(ms); };
    controls.addEventListener('start', () => { touched.v = true; held = true; controls.autoRotate = false; kick(); });
    controls.addEventListener('end', () => { held = false; kick(); });
    controls.addEventListener('change', () => wake());   // (the frame sees the camera moved: no need to mark it changed)
    if (controls.autoRotate) setTimeout(() => { controls.autoRotate = false; }, 45000);   // the slow turn rests after a while
    // fit: the screen changed size, so the drawing and the Earth's distance are fitted again; a card opening or closing only slides the Earth
    let fitLen = 0;
    const size = (fit: unknown = true) => { const w = el.clientWidth, h = el.clientHeight; if (fit !== false) { renderer.setSize(w, h, false); camera.aspect = w / h; }
      const D = Math.PI / 180, hv = 16 * D, hh = Math.atan(Math.tan(hv) * w / h);   // far enough that the whole Earth and its sky fit, with a margin
      // the Earth sits in the space between the title and the time controls, not under them, and fits it
      const head = el.parentElement?.querySelector('.g3-head') as HTMLElement | null, foot = el.parentElement?.querySelector('.g3-time') as HTMLElement | null;
      const top = head ? head.offsetTop + head.offsetHeight : 0, bot = foot ? h - foot.offsetTop : 0; el.parentElement?.style.setProperty('--g3-top', top + 'px'); el.parentElement?.style.setProperty('--g3-foot', bot + 'px');
      const tall = w / h < 0.8, room = Math.max(h * 0.4, h - bot - (tall ? top : 0) - 12), hr = Math.atan(Math.tan(hv) * room / h);
      // (fitted again only if the reader is not closer in than the whole Earth: the time panel growing, as when the evidence lens's bar opens, had
      // thrown the reader's close view away, Dec 2026; the window changing size is handled the same way)
      // (a phone held upright: the Earth nearly as wide as the screen, its sky just inside the edges; the share eval, 16 Dec 2026: it had floated
      //  small between empty bands, 310 px of a 390 px screen)
      if (fit !== false) { const len = Math.max(1.08 / Math.sin(hr * 0.94), 1.08 / Math.sin(hh * (tall && w < 600 ? 0.95 : 0.86)), 1.08 / Math.sin(hv * 0.76));
        if (!fitLen || camera.position.length() >= fitLen * 0.97) camera.position.setLength(len); fitLen = len; }
      const wide = w / h > 1.25 && w > 760, right = el.parentElement?.querySelector('.g3-right') as HTMLElement | null;
      // (a phone: an open card stands at the bottom, taller than the time panel, so the Earth moves up into the room above it; its size stays)
      const under = !wide && w <= 760 && panelOn && right && right.offsetHeight > 40 ? Math.max(bot, h - right.offsetTop) : bot;
      { const ct = under > bot ? h - under - 2 : Infinity; if (ct !== cardTop) { cardTop = ct; MK.w = -1; } }   // (names and pins under the card and its handle are not drawn)
      let dy = (under - (tall ? top : 0)) / 2;
      // (but not so far up that the title lies on the Earth: its top stays below the title's foot, sky and all, and the card covers its bottom
      //  instead. It had been let 8 px above the foot: the judges on a phone, 17 Dec 2026, saw its top under the title's words and a pin beside them)
      if (under > bot) { const rpx = (h / 2) * Math.tan(Math.asin(Math.min(1, 1 / camera.position.length()))) / Math.tan(hv);
        dy = Math.max((bot - (tall ? top : 0)) / 2, Math.min(dy, h / 2 - top - rpx * ATMO_R - 4)); }
      // on a wide screen, a little right of the title; with a card open on the right, between the title's column and the card
      let x = wide ? -Math.round(Math.min(w * 0.06, 110)) : 0;
      if (wide && panelOn && right && right.offsetHeight > 40) { const R = right.offsetLeft - 16;
        let Lc = 0; const x0 = el.getBoundingClientRect().left, rg = document.createRange();   // (where the words of the title's column end, not their boxes)
        // (only words that are there, as wide as they are drawn: the moment's line is wrapped to the title's column, `.g3-lede`, so that it never
        //  pushes the Earth under the card; a first visit's opener, once 400 px wide here, is now in the pill above the time panel)
        for (const e of el.parentElement?.querySelectorAll('.g3-when') || []) { const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.textContent || !n.textContent.trim() || !n.parentElement || getComputedStyle(n.parentElement).visibility === 'hidden') continue;   // (the line, stepped aside on a narrow desktop, is not there)
            rg.selectNodeContents(n); Lc = Math.max(Lc, rg.getBoundingClientRect().right - x0); } }
        x = Math.max(x, Math.round(w / 2 - (Lc + R) / 2)); }
      const y = Math.round(dy);
      // (where the Earth's middle is on the screen: the words written on it, `.g3-banner`, ride there, so they move up with it above a phone's card,
      //  and beside a card on a wide screen they keep to the Earth's width left of the card: at 1000 px they had run on under it)
      const cx = w / 2 - x, bw = wide && panelOn && right && right.offsetHeight > 40 ? Math.max(150, 2 * (right.offsetLeft - 16 - cx)) : 420;
      el.parentElement?.style.setProperty('--g3-cx', cx + 'px'); el.parentElement?.style.setProperty('--g3-cy', (h / 2 - y) + 'px'); el.parentElement?.style.setProperty('--g3-bw', Math.round(bw) + 'px');
      if (!view || reduceMotion()) { view = { x0: x, y0: y, x1: x, y1: y, from: 0 }; camera.setViewOffset(w, h, x, y, w, h); }
      else if (view.x1 !== x || view.y1 !== y) { const k = Math.min(1, (performance.now() - view.from) / 450), e = k * k * (3 - 2 * k);
        view = { x0: view.x0 + (view.x1 - view.x0) * e, y0: view.y0 + (view.y1 - view.y0) * e, x1: x, y1: y, from: performance.now() }; }
      else camera.setViewOffset(w, h, view.x1, view.y1, w, h);
      camera.updateProjectionMatrix(); kick(view.from ? 600 : 200); };
    let view: { x0: number; y0: number; x1: number; y1: number; from: number } | null = null, panelOn = false;
    const panel = (on: boolean) => { if (panelOn === on && !on) return; panelOn = on; size(false); };
    const ro = new ResizeObserver(size); ro.observe(el); const footEl = el.parentElement?.querySelector('.g3-time'); if (footEl) ro.observe(footEl); size();
    // (a card that grows once its picture is in moves the Earth again, on a phone)
    const roCard = new ResizeObserver(() => { if (panelOn && el.clientWidth <= 760) size(false); }), cardEl = el.parentElement?.querySelector('.g3-right'); if (cardEl) roCard.observe(cardEl);

    let cur: Built | null = null, want = -1, busy = false; const slotT = [0, 0], slotK = [20, 20];
    const setSlot = (k: 0 | 1, b: Built) => {
      const s = (x: string) => (U as Record<string, { value: unknown }>)[x + k]; slotT[k] = b.t;
      if (b.t <= 2 && U.uRel.value === flat) reliefTex().then(x => { if (!live || !x) return; U.uRel.value = x; U.uRelW0.value = reliefWeight(slotT[0]); U.uRelW1.value = reliefWeight(slotT[1]); kick(300); });
      s('uPl').value = b.pl; s('uH').value = b.h; s('uC').value = b.c; s('uL').value = b.land; s('uI').value = b.ice || blank; s('uV').value = b.cover || blank;
      s('uCaps').value = b.caps; s('uHasI').value = b.ice ? 1 : 0; s('uHasV').value = b.cover ? 1 : 0; s('uW').value = b.water || blank; s('uHasW').value = b.water ? 1 : 0;
      s('uRelW').value = U.uRel.value === flat ? 0 : reliefWeight(b.t);
      if ((satWeight(b.t) > 0 || bathWeight(b.t) > 0) && U.uSat.value === blank) satTex().then(x => { if (!live || !x) return; U.uSat.value = x; U.uSatLod.value = Math.log2((x.image as HTMLImageElement).width / 360);
        for (const k of [0, 1] as const) { (U as Record<string, { value: unknown }>)['uSatW' + k].value = satWeight(slotT[k]); (U as Record<string, { value: unknown }>)['uBathW' + k].value = bathWeight(slotT[k]); } kick(300); });
      s('uSatW').value = U.uSat.value === blank ? 0 : satWeight(b.t); s('uBathW').value = U.uSat.value === blank ? 0 : bathWeight(b.t);
      // (the coast is the atlas map's own when the map of the time is in it; until its traced seas are in, today's coast with the heights')
      slotK[k] = b.wlKm || 20; U.uWLkm.value = Math.max(slotK[0], slotK[1]);   // (the coarser of the two moments' distances)
      s('uMask').value = b.atlas || b.t <= 405 || b.deep ? 1 : 0; s('uCell').value = !b.atlas && b.t >= 4 && !b.deep ? 1 : 0; s('uDrop').value = b.sl < -10 ? 1 : 0; s('uRch').value = b.reach || 0;
    };
    let W: Engine = null;
    let lastClim: Clim | null = null;
    const summary = (b: Built) => { lastClim = { t: b.t, T: tempAt(b.t, W.seaLevel), sl: b.t <= 3.6 ? W.seaLevel(b.t) : null, share: W.seaShare(b.t) }; setClim(lastClim); setStats({ deep: !!b.deep, plates: b.plates, fastest: b.fastest, finds: b.finds ? [...b.finds.values()].reduce((a, f) => a + f.n, 0) : b.finds === null ? 0 : null, slice: b.slice }); };
    const laterFinds = (b: Built) => { if (b.finds !== undefined) return; setTimeout(() => { if (!live || cur !== b) return; const c = W.globeCells(b.t); if (!c || c.finds === undefined) { laterFinds(b); return; }
      b.finds = c.finds ? new Map((c.finds as number[][]).map(([i, n, sites, sea, coast, land]) => [i, { i, n, sites, sea, coast, land }])) : null; setFinds(b); summary(b); kick(300); }, 400); };
    let quick = false;
    // (a moment is made in pieces of a few milliseconds, each posted as a task of its own, so the browser draws a frame between them when one is due)
    const SLICE = 8, mc = new MessageChannel(), jobs: (() => void)[] = [];
    mc.port1.onmessage = () => { const f = jobs.shift(); if (f) f(); };
    const later = (f: () => void) => { jobs.push(f); mc.port2.postMessage(0); };
    // while a hand drags the dial, a quick moment is built at most every 1.5 builds' time, so the dial and the globe keep up with the hand
    let pend = 0, lastEnd = 0, lastDur = 0;
    const show = (tt: number, q = false) => {
      want = tt; quick = q; if (busy || pend || !W) return;
      const wait = q ? lastEnd + lastDur * 1.5 - performance.now() : 0;
      if (wait > 0) { pend = window.setTimeout(() => { pend = 0; show(want, quick); }, wait); return; }
      busy = true;
      const go = () => {
        if (!live) return;
        const target = want, fast = quick;
        if (target <= HIST_T && !HIST.asked) { HIST.asked = true; loadHist().then(d => { if (!live || !d) return; HIST.d = d; setHist(d); if (cur && cur.t <= HIST_T) show(cur.t); }); }
        // the moment is made a piece at a time (buildJob), a few milliseconds at a go, the globe drawing its frames between; then its textures go
        // to the graphics chip one at a time (else the first frame to use them carried them all, a long frame); then it is shown
        const job = buildJob(W, target, fast ? 1024 : phone ? 2048 : 4096, regionsFor(target)); let spent = 0, most = 0;
        const step = () => {
          if (!live) return; const a = performance.now(); let r: IteratorResult<void | 'wait', Built | null>;
          do r = job.next(); while (!r.done && r.value !== 'wait' && performance.now() - a < SLICE);
          const d = performance.now() - a; spent += d; most = Math.max(most, d); if (!r.done) { if (r.value === 'wait') setTimeout(step, 16); else later(step); return; }
          if (!r.value) { setTimeout(go, 120); return; }
          const nb = r.value, ups = [nb.h, nb.c, nb.land, nb.ice, nb.cover, nb.water, nb.pl].filter(Boolean) as THREE.Texture[];
          const upload = () => { if (!live) return; const a = performance.now(); while (ups.length && performance.now() - a < SLICE) renderer.initTexture(ups.shift()!);
            const d = performance.now() - a; spent += d; most = Math.max(most, d); if (ups.length) later(upload); else { PERF.slices.push(Math.round(most)); done(nb, spent, fast); } };
          upload(); };
        step();
      };
      const done = (b: Built, spent: number, fast: boolean) => {
        const target = b.t;
        lastEnd = performance.now(); lastDur = spent; setMs(Math.round(lastDur)); PERF.builds.push([target, Math.round(lastDur)]);
        if (cur) { setSlot(0, cur); setSlot(1, b); U.uMix.value = 0; fade = { from: performance.now(), dur: reduceMotion() ? 1 : fast ? 220 : 900 }; }
        else { setSlot(0, b); setSlot(1, b); U.uMix.value = 1; earth.visible = true; atmo.visible = L.sky; setStatus(''); }
        const old = cur; cur = b; U.uDark.value = b.t > 4380 ? 1 : 0; insideNow(b); setArrows(b); setFinds(b); setRocks(b); setMarks(b); setRange(b); setTownCard(townCardOf(b)); summary(b); laterFinds(b); U.uPick.value = 0; setInfo(null); setPick(p => p && ('town' in p || 'empire' in p || 'belief' in p || 'route' in p || 'work' in p || 'fact' in p) ? p : null);   // (an empire's or a belief's card stays while its dates are stepped through)
        setTimeout(() => { if (old && old !== cur) for (const x of [old.h, old.c, old.land, old.ice, old.cover, old.pl, old.water]) x?.dispose(); }, 1200);
        // something chosen in “Take me to…”: turn to it and open its card, now that its moment is built
        if (aimNext && Math.abs(aimNext.t - b.t) <= Math.max(1e-7, b.t * 1e-4)) { doAim(); kick(1600); busy = false; if (want !== target) show(want, quick); return; }
        // turn to the land of the moment, unless the reader has already taken hold of the globe
        const mo = MOMENTS.find(m => Math.abs(m.t - b.t) < 1e-6), ll = mo && mo.at, D = Math.PI / 180, toward = (mo && mo.aim && marks.find(m => m.text === mo.aim)) || marks.find(m => m.kind === 'town');
        const aim = toward ? toward.p.clone().normalize().add(new THREE.Vector3(0, 0.12, 0)) : ll ? new THREE.Vector3(Math.cos(ll[0] * D) * Math.cos(ll[1] * D), Math.sin(ll[0] * D), -Math.cos(ll[0] * D) * Math.sin(ll[1] * D)) : b.centre.clone().add(new THREE.Vector3(0, 0.25, 0));
        if ((!touched.v || (toward && toward.kind === 'town')) && !fast) { const d = camera.position.length(), a = camera.position.clone().normalize(), bb = aim.normalize();
          turn = { a, b: bb, from: performance.now(), dur: reduceMotion() ? 1 : 1600, d }; }
        kick(fast ? 400 : 1600);
        busy = false; if (want !== target) show(want, quick);
      };
      go();
    };
    const play = (now: number) => {
      const P = playRef.current; if (!live || !P.on) return;
      const dt = Math.min(0.1, (now - P.last) / 1000) * (P.rate ?? 1); P.last = now; P.t = P.t < 0.0012 ? Math.max(0, P.t - dt * 0.0006) : P.t - dt * playPace(P.t);
      if (!busy) { const tt = P.t > 540 ? Math.round(P.t / 2) * 2 : P.t > 80 ? Math.round(P.t) : playStep(P.t); if (cur && Math.abs(cur.t - tt) > 1e-6) { setTRef.current(tt); show(tt, true); } }
      if (P.t <= 0) { P.on = false; setPlaying(false); show(0); return; }
      requestAnimationFrame(play);
    };
    (window as unknown as { __play?: unknown }).__play = { pace: playPace, step: playStep };   // for app/scripts/check.cjs
    // a tap (not a drag) on the Earth: what this atlas knows of that place at this moment
    let down: [number, number, number] | null = null;
    renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; });
    renderer.domElement.addEventListener('pointerup', e => {
      if (!down || !cur || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || performance.now() - down[2] > 600) { down = null; return; } down = null; setPick(null); pickAt(e.clientX, e.clientY); });
    const pickAt = (cx: number, cy: number) => { if (!cur) return;
      const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), camera);
      const o = ray.ray.origin, d = ray.ray.direction, bq = o.dot(d), cq = o.lengthSq() - 1, disc = bq * bq - cq;
      if (disc < 0) { U.uPick.value = 0; setInfo(null); kick(200); return; }
      const p = o.clone().addScaledVector(d, -bq - Math.sqrt(disc)).normalize(), b = cur;
      if (cutIn(p)) {   // beneath the ground: a tap into the cut names the layer it lands on (the nearest face it meets inside its quarter-disc)
        const N = U.uN.value; let best = Infinity, q: THREE.Vector3 | null = null;
        for (let i = 0; i < 3; i++) { const dn = d.dot(N[i]); if (Math.abs(dn) < 1e-6) continue; const s = -o.dot(N[i]) / dn; if (s <= 0 || s >= best) continue;
          const x = o.clone().addScaledVector(d, s); if (x.dot(N[(i + 1) % 3]) >= -1e-6 && x.dot(N[(i + 2) % 3]) >= -1e-6 && x.length() <= 1.05) { best = s; q = x; } }
        U.uPick.value = 0; setInfo(null); kick(200); if (q) { const h = insideHere(b, q); onInsideRef.current(h.id, h); } return; }
      pickP(p); };
    // the card of a place: the ground at a point of the globe at the moment shown (a tap gives the point; so does one of an animal's fossil sites)
    // (the place card says what the climate rocks nearby say whether or not their layer is on: they are fetched at the first tap, and the
    // open card takes them when they arrive)
    const needRocks = () => { if (ROCK.d || ROCK.want) return; ROCK.want = true;
      loadRocks().then(d => { if (!live || !d) return; if (!ROCK.d) { ROCK.d = d; ROCK.t = -1; }
        const i = placeRef.current, b = cur; if (i && b && i.t === b.t && !b.deep && i.rocks === undefined) setInfo({ ...i, rocks: rocksNear(b, vOf(i.lon, i.lat)) }); }); };
    const pickP = (p: THREE.Vector3) => { if (!cur) return; const b = cur; needRocks();
      const lat = Math.asin(p.y) * 180 / Math.PI, lon = Math.atan2(-p.z, p.x) * 180 / Math.PI;
      const k = Math.min(GH - 1, Math.max(0, Math.round((lat + 90) * 2 - 0.5))) * GW + ((Math.round((lon + 180) * 2 - 0.5) % GW) + GW) % GW, i = b.cellAt[k];
      U.uPick.value = 1; U.uPickP.value.copy(p); TAP.ground = true; kick(300);
      if (b.deep) { const land = deepLand(b, p); setInfo({ lat, lon, t: b.t, cell: land ? -2 : -3, today: null, e: null, unknown: true, fam: null, cm: null, heading: null, finds: null, slice: 0, land, cast: castAt(b, p, land) }); return; }
      if (i < 0) { const sm = b.seams && b.seams[k], e = sm ? THREE.DataUtils.fromHalfFloat((b.h.image.data as Uint16Array)[k * 4]) : null;   // (a seam of a squeezed range: fillSeams)
        setInfo({ lat, lon, t: b.t, cell: sm ? -4 : -1, today: null, e, unknown: false, fam: null, cm: null, heading: null, finds: null, slice: b.slice, rocks: rocksNear(b, p), land: !!sm, cast: castAt(b, p, !!sm) }); return; }
      const pp = new THREE.Vector3(b.P[i * 3], b.P[i * 3 + 2], -b.P[i * 3 + 1]), v = new THREE.Vector3(b.V[i * 3], b.V[i * 3 + 2], -b.V[i * 3 + 1]); v.addScaledVector(pp, -v.dot(pp));
      const east = new THREE.Vector3(-pp.z, 0, -pp.x).normalize(), north = new THREE.Vector3().crossVectors(pp, east).normalize();
      const cm = v.length() * 6371 / 10, ang = Math.atan2(v.dot(east), v.dot(north)) * 180 / Math.PI;
      setInfo({ lat, lon, t: b.t, cell: i, today: [b.LA[i], b.LO[i]], e: b.E[i], unknown: !!b.U[i], fam: b.fam[i], cm, heading: cm < 0.05 ? null : COMPASS[((Math.round(ang / 45) % 8) + 8) % 8],
        finds: b.finds === undefined ? undefined : b.finds ? b.finds.get(i) || null : null, slice: b.slice, rocks: rocksNear(b, p), lake: L.waters && b.lakes.length ? W.lakeAt(lat, lon, b.t) : null,
        reach: reachAt(b, lat, lon) >= 0.5 && b.E[i] >= 0 ? W.seaFossils(b.LA[i], b.LO[i], b.t) || false : null,
        held: L.empires && HIST.d && b.t <= HIST_T && b.E[i] >= 0 ? { of: HIST.d.empires.length,
          in: HIST.d.empires.filter(e => { const st = stageAt(e, yearOf(b.t)); return st && W.regionHas(st.polys, lat, lon); }).map(e => ({ name: e.name, color: e.color })) } : null,
        land: b.E[i] >= 0, cast: castAt(b, p, b.E[i] >= 0),
        // (what the land round it is drawn as: not where the map draws an ice cap or the records an ice sheet)
        kind: b.E[i] >= 0 && !((lat < 0 ? 90 + lat < b.caps.x : 90 - lat < b.caps.y) || (b.t <= 3.6 && W.underIce(lat, lon, b.t) >= 0.5)) ? landKind(b, i, lat, lon) : null });
    };
    // “A place, told whole” (GlobePlace.tsx): the atlas's animals alive at the moment, each with the one of its fossil sites that lay nearest the
    // place then (a site is tied to its plate at the animal's own age, as its pin is), nearest first; and, for a land animal seen from a land place,
    // whether the maps' sea of the time lies on the straight way there (two samples running, about 150 km apart: 300 km of water or more).
    const SEA_STEP = 150;
    const castAt = (b: Built, p: THREE.Vector3, land: boolean): Cast | null => { if (!LIFE.all || !(b.t <= W.MAXT)) return null;
      const D = 180 / Math.PI, la = Math.asin(Math.max(-1, Math.min(1, p.y))), lo = Math.atan2(-p.z, p.x), near: CastRow[] = [], at = new Map<string, THREE.Vector3>();
      for (const x of LIFE.all) { if (!alive(x, b.t)) continue; let best: CastRow | null = null, bq: THREE.Vector3 | null = null;
        x.s.forEach((st, i) => { if (!standsAt(st, b.t)) return; const ll = W.locate(att('a:' + x.id + ':' + i, st[0], st[1], x.t[0]), b.t); if (!ll) return;
          const q = vOf(ll[0], ll[1]), km = Math.acos(Math.max(-1, Math.min(1, p.dot(q)))) * 6371; if (best && km >= best.km) return;
          const a2 = ll[1] / D, o2 = ll[0] / D, brg = Math.atan2(Math.sin(o2 - lo) * Math.cos(a2), Math.cos(la) * Math.sin(a2) - Math.sin(la) * Math.cos(a2) * Math.cos(o2 - lo)) * D;
          best = { id: x.id, si: i, km, dir: ((Math.round(brg / 45) % 8) + 8) % 8, sea: false }; bq = q; });
        if (best && bq) { near.push(best); at.set(x.id, bq); } }
      near.sort((a, c) => a.km - c.km || (a.id < c.id ? -1 : 1));
      const cast = castOf(near, land);
      if (land && !b.deep) for (const r of cast.rows) { const x = LIFE.all.find(q => q.id === r.id)!; if (x.w === 's' || x.w === 'a' || r.km < 2 * SEA_STEP) continue;
        const q = at.get(r.id)!, n = Math.ceil(r.km / SEA_STEP); let run = 0;
        for (let j = 1; j < n && run < 2; j++) { const v = slerp(p, q, j / n).normalize(), c = cellOf(b, v), k = texel(v); run = (c >= 0 ? b.E[c] < 0 : !(b.seams && b.seams[k])) ? run + 1 : 0; }
        r.sea = run >= 2; }
      return cast; };
    // a point inside the Earth as the faces draw it: its layer and part, its true depth from the stretch, the place above it, and today (as the
    // faces draw it: the measured view at least half in) the crust's layers and the plate as LITHO1.0 has them and the mantle's speed there
    const insideHere = (b: Built, q: THREE.Vector3): Here => { const r = q.length(), v = q.clone().divideScalar(r), D = (1 - r) * R_KM;
      const lat = Math.asin(v.y) * 180 / Math.PI, lon = Math.atan2(-v.z, v.x) * 180 / Math.PI;
      const k = Math.min(GH - 1, Math.max(0, Math.round((lat + 90) * 2 - 0.5))) * GW + ((Math.round((lon + 180) * 2 - 0.5) % GW) + GW) % GW, i = b.deep ? -1 : b.cellAt[k];
      const e = b.deep ? NaN : i >= 0 && b.E[i] === b.E[i] ? b.E[i] : -4000;   // (open ocean, off the plates: deep sea)
      const meas = !!INSD.tomo && !!INSD.litho && !b.deep && tomoWeight(b.t) >= 0.5, z = D <= 0 ? 0 : trueOf(D, IN.s), c = meas ? lithoAt(INSD.litho!, lat, lon) : null;
      const pa = D <= 0 ? { id: 'crust' as LayerId, part: 'the crust' } : partAt(z, e, e >= 0, b.t, c);
      const dvs = meas && (pa.id === 'lid' || pa.id === 'upper' || pa.id === 'lower') ? dvsAt(INSD.tomo!, lat, lon, Math.max(z, 25)) : null;
      return { id: pa.id, part: pa.part, z, lat, lon, dvs, crust: c, t: b.t }; };
    // life: the chosen animal (its pins named and brought forward) and a turn to one of its sites, where it lay at this moment
    const lifeSel = (sel: string | null) => { if (LIFE.sel === sel) return; LIFE.sel = sel; if (cur) { setMarks(cur); setRange(cur); kick(300); } };
    // where the chosen animal is known from (the places on its card, and app/public/data/ranges.json, from tiles/finds: the dig sites that list its
    // genus, in half-degree cells of today's map): each tied to its plate at its rock's age and carried to this moment, and a soft area painted round it, reaching about
    // RANGE_KM from a lone dig, and further, and joined up, where digs lie close together. Drawn only while the animal is alive at the moment.
    const RNG: { d: Ranges | null; key: string; info: { id: string; t: number; sites: number; cells: number; placed: number; digs: number } | null } = { d: null, key: '', info: null };
    const rgrad = rctx.createRadialGradient(0, 0, 0, 0, 0, 1); rgrad.addColorStop(0, 'rgba(255,255,255,1)'); rgrad.addColorStop(1, 'rgba(255,255,255,0)');
    const setRange = (b: Built) => {
      const x = LIFE.sel && LIFE.all ? LIFE.all.find(y => y.id === LIFE.sel) || null : null, r = x && RNG.d ? RNG.d[x.id] : null;
      if (!x || !RNG.d || !(r || x.s.length) || !alive(x, b.t) || b.t > W.MAXT) { RNG.key = ''; RNG.info = null; if (range.visible) { range.visible = false; kick(200); } return; }
      const key = x.id + '@' + b.t; if (key === RNG.key) return; RNG.key = key;
      rctx.setTransform(1, 0, 0, 1, 0, 0); rctx.globalCompositeOperation = 'source-over'; rctx.fillStyle = '#000'; rctx.fillRect(0, 0, RW, RH);
      rctx.globalCompositeOperation = 'lighter'; rctx.fillStyle = rgrad;
      const K = 2 * RANGE_KM / 111.2 * RH / 180; let placed = 0;   // the gradient's reach, in pixels of latitude: a lone dig reads one half at RANGE_KM
      // the places on its card (where its pins are, tied at its own oldest age) and the database's digs (each at its rock's age)
      const at = [...x.s.flatMap((st, i) => standsAt(st, b.t) ? [att('a:' + x.id + ':' + i, st[0], st[1], x.t[0])] : []), ...(r ? r.c.map((c, j) => att('r:' + x.id + ':' + j, c[0], c[1], c[2])) : [])];
      at.forEach(a => { const ll = W.locate(a, b.t); if (!ll) return; placed++;
        const px = (ll[0] + 180) / 360 * RW, py = (90 - ll[1]) / 180 * RH, sx = 1 / Math.max(0.06, Math.cos(ll[1] * Math.PI / 180));
        for (const ox of [-RW, 0, RW]) { const cx = px + ox; if (cx + K * sx < 0 || cx - K * sx > RW) continue;
          rctx.setTransform(sx * K, 0, 0, K, cx, py); rctx.fillRect(-1, -1, 2, 2); } });   // (an ellipse on the map: a circle on the ground)
      rctx.setTransform(1, 0, 0, 1, 0, 0); rtex.needsUpdate = true;
      range.visible = placed > 0; RNG.info = { id: x.id, t: b.t, sites: x.s.length, cells: r ? r.c.length : 0, placed, digs: r ? r.n : 0 }; kick(300); };
    const lifeSite = (x: Life, i: number) => { if (!cur) return; const st = x.s[i]; if (!st) return; const ll = W.locate(att('a:' + x.id + ':' + i, st[0], st[1], x.t[0]), cur.t); if (!ll) return;
      const v = vOf(ll[0], ll[1]); touched.v = true; controls.autoRotate = false; turn = { a: camera.position.clone().normalize(), b: v.clone().add(new THREE.Vector3(0, 0.08, 0)).normalize(), from: performance.now(), dur: reduceMotion() ? 1 : 1200, d: camera.position.length() };
      U.uPick.value = 1; U.uPickP.value.copy(v); TAP.ground = false; kick(1400); };
    // how an animal's ground has moved (GlobeTogether.tsx): where each of its fossil sites lay at a moment of its time, each tied to its plate as
    // its pin is, and the two sites the plates have moved most against each other. Nothing under half a million years: the plates have barely moved.
    const movedOf = (x: Life, tt: number): Moves | null => { if (!W || !x.s.length || !(tt >= 0.5) || !(x.t[0] <= W.MAXT)) return null;
      const then = x.s.map((st, i) => { const ll = W.locate(att('a:' + x.id + ':' + i, st[0], st[1], x.t[0]), tt); return ll ? [ll[1], ll[0]] as [number, number] : null; });
      return { t: tt, then, far: farOf(x.s.map(st => [st[0], st[1]] as [number, number]), then) }; };
    // “Take me to…”: once the moment is built, turn to the mark of the thing chosen (an eruption, a painting, an empire) or one of an animal's
    // sites, and open its card
    let aimNext: Aim | null = null;
    const doAim = () => { const A = aimNext; aimNext = null; if (!A || !cur) return;
      if (A.dive) { const h = sceneHref(A.dive); if (!enter(A.dive, h)) location.hash = h; return; }
      if (A.view) { const [la, lo, d, ro] = A.view, D = Math.PI / 180; touched.v = true; controls.autoRotate = false; turn = null; controls.setRoll((ro || 0) * D);
        camera.position.set(Math.cos(la * D) * Math.cos(lo * D), Math.sin(la * D), -Math.cos(la * D) * Math.sin(lo * D)).multiplyScalar(Math.min(6, Math.max(1.15, d))); controls.update(); kick(600); }
      else if (A.life) { lifeSite(A.life, 0); return; }
      const m = A.text ? marks.find(k => k.text === A.text) : null;
      if (m && !A.view) { touched.v = true; controls.autoRotate = false; 
        // (a famous place's card fills most of a phone, so the Earth is turned until the place stands in the strip above it, not under it)
        const lean = el.clientWidth <= 760 && A.pick && 'place' in A.pick && siteById(A.pick.place.id) ? -0.3 : 0.08;
        turn = { a: camera.position.clone().normalize(), b: m.p.clone().normalize().add(new THREE.Vector3(0, lean, 0)).normalize(), from: performance.now(), dur: reduceMotion() ? 1 : 1400, d: camera.position.length() }; kick(1500); }
      if (A.pick) setPick(A.pick); };
    const aimAt = (A: Aim) => { aimNext = A; if (cur && !busy && Math.abs(cur.t - A.t) <= Math.max(1e-7, A.t * 1e-4)) doAim(); };
    const beliefSel = (id: string | null) => { if (SEL.belief === id) return; SEL.belief = id; if (cur) { setMarks(cur); kick(300); } };
    // “Step into it”: the globe turns to the site where it lay at this moment and comes down close over it, then the site opens without a second
    // opening of its own (…/from-globe3d; its Back returns here), as from the drawn globe. Readers who ask for less motion go straight there.
    // (`href`: a live scene, dived into the same way, faster)
    const enter = (P: Place, href?: string) => { if (!cur || reduceMotion() || !(href || P.href.startsWith('#/site/'))) return false;
      const ll = W.locate(att('p:' + P.id, P.at[0], P.at[1], P.t), cur.t); if (!ll) return false;
      const v = vOf(ll[0], ll[1]).normalize(); touched.v = true; controls.autoRotate = false; controls.enabled = false; stepping = P.id;
      turn = { a: camera.position.clone().normalize(), b: v, from: performance.now(), dur: href ? 1300 : 2100, d: camera.position.length(), d1: href ? 1.12 : 1.22,
        done: () => { setTimeout(() => { location.hash = href || P.href + '/from-globe3d'; }, href ? 30 : 120); } };
      kick(2600); return true; };
    const ranges = (d: Ranges) => { RNG.d = d; RNG.key = ''; if (cur) setRange(cur); };
    const viewNow = (): number[] => { const p = camera.position, d = p.length(), ro = Math.round(controls.roll * 180 / Math.PI), v = [+(Math.asin(p.y / d) * 180 / Math.PI).toFixed(1), +(Math.atan2(-p.z, p.x) * 180 / Math.PI).toFixed(1), +d.toFixed(2)];
      return ro ? [...v, ro] : v; };   // (and which way north points, when it is turned)
    // the compass: north back up if it is turned; if it is up, the whole Earth back in view if the reader has come closer (Evan, 16 Dec 2026:
    // “a reset orientation button”)
    const compass = () => { touched.v = true; controls.autoRotate = false;
      if (Math.abs(controls.roll) > NORTH) { turn = null; controls.northUp(reduceMotion()); kick(900); return; }
      const d = camera.position.length(); if (fitLen && d < fitLen * 0.97) { const a = camera.position.clone().normalize(); turn = { a, b: a.clone(), from: performance.now(), dur: reduceMotion() ? 1 : 900, d, d1: fitLen }; kick(1100); } };
    const insideSet = (sv: number, sel: LayerId | null) => { IN.s = sv; IN.sel = sel; FU.uStretch.value = sv; FU.uSel.value = sel ? LAYER_ORDER.indexOf(sel) : -1; kick(300); };
    api.current = { show, layers: applyLayers, town: setTown, life: lifeSel, site: lifeSite, belief: beliefSel, chosen: (key: string) => { if (CH.key !== key) { CH.key = key; MK.w = -1; kick(300); } }, untap: () => { if (TAP.ground) { TAP.ground = false; kick(200); } }, enter, ranges, panel, aim: aimAt, viewNow, lens: setLens, inside: insideSet, compass, moved: movedOf,
      // an animal's fossil site as a place: turn to where it lay, and open that ground's card (who else lived there)
      place: (x: Life, i: number) => { if (!cur) return null; const st = x.s[i]; if (!st) return null; const ll = W.locate(att('a:' + x.id + ':' + i, st[0], st[1], x.t[0]), cur.t); if (!ll) return null;
        const p = vOf(ll[0], ll[1]); lifeSite(x, i); pickP(p); TAP.ground = true; return [Math.asin(p.y) * 180 / Math.PI, Math.atan2(-p.z, p.x) * 180 / Math.PI, cur.t]; },
      // the card of a place of today's map, where its ground lay at this moment
      placeToday: (lat: number, lon: number) => { if (!cur) return; const ll = W.locate(att('today:' + lat + ',' + lon, lat, lon, cur.t), cur.t); if (ll) pickP(vOf(ll[0], ll[1])); },
      retap: (lat: number, lon: number) => { U.uPick.value = 1; U.uPickP.value.copy(vOf(lon, lat)); TAP.ground = true; kick(300); } };
    (api.current as unknown as { play: (on: boolean, from: number) => void }).play = (on, from) => { const P = playRef.current; P.on = on; P.t = from; P.last = performance.now(); controls.autoRotate = false; if (on) requestAnimationFrame(play); };
    loadLife().then(all => { if (!live) return; LIFE.all = all; setLife(all); if (cur) { setMarks(cur); kick(300); } }).catch(() => { /* the globe works without it */ });
    loadEngine().then(E => { if (!live) return; W = E; setEng(E); startEngine(E); show(want >= 0 ? want : t); const tw = savedTown(); if (tw) { const go = () => { if (!live) return; if (cur) setTown(tw); else setTimeout(go, 200); }; go(); } (window as unknown as { __globe3d?: unknown }).__globe3d = {   // for app/scripts/check.cjs
      ready: () => !!cur && !fade && !busy && !pend, t: () => cur?.t, clim: () => lastClim,
      // “The Earth, then” at a moment (the one shown, or any other): the lede, the paragraph, the figures, what was here, the curve's sentence and the
      // reader's own line, with the numbers they were made from (the town's clause only for the moment shown)
      then: (tt?: number) => { const t0 = tt ?? (cur ? cur.t : 0); return thenOf(thenIn(W, t0), cur && Math.abs(cur.t - t0) < 1e-9 ? townSay(townCardOf(cur), W.underIce) : null, LIFE.all); }, stepping: () => stepping, over: () => overId, dios: () => dioV.map(o => ({ id: o.P.id, lat: Math.asin(o.v.y) * 180 / Math.PI, lon: Math.atan2(-o.v.z, o.v.x) * 180 / Math.PI })), dist: () => camera.position.length(), fitDist: () => fitLen, tune: (k: Partial<typeof LOOK0>) => { for (const [n, v] of Object.entries(k)) if (n in SHOW && isFinite(v as number)) SHOW[n as keyof typeof LOOK0] = v as number;
        U.uLook.value.set(SHOW.wl, SHOW.relief, SHOW.sat, SHOW.expo); U.uRim.value = SHOW.rim; AU.uAtmo.value = SHOW.atmo; placeMarks(true); kick(); return { ...SHOW }; }, marks: () => ({ town: here ? { name: here.name, steps: here.trail.length } : null, names: marks.filter(m => !m.pick && !m.life).map(m => m.text),
        where: marks.filter(m => !m.pick && !m.life).map(m => { const v = m.p.clone().normalize(); return [m.text, +(Math.asin(v.y) * 180 / Math.PI).toFixed(2), +(Math.atan2(-v.z, v.x) * 180 / Math.PI).toFixed(2)] as [string, number, number]; }),   // (where each name stands at this moment)
        life: marks.filter(m => m.life).map(m => m.text), lifeSel: LIFE.sel, range: RNG.info && range.visible ? RNG.info : null, places: marks.filter(m => m.pick).map(m => m.text), shown: marks.filter(m => m.el.style.visibility === 'visible').map(m => m.text), named: marks.filter(m => m.el.style.visibility === 'visible' && (m.life || m.kind === 'city' ? m.el.classList.contains('named') : !m.el.classList.contains('bare'))).map(m => m.text), R: Math.round(lastR), settled: !MK.part, arrows: arrows.count, finds: (finds.geometry.getAttribute('position')?.count) || 0, rocks: rocks.visible ? (rocks.geometry.getAttribute('position')?.count) || 0 : 0, plates: cur?.plates, fastest: cur?.fastest, waters: cur?.wn || null, lakes: cur ? cur.lakes.map(k => k.name) : [],
        empires: marks.filter(m => m.kind === 'empire').map(m => m.text), cities: marks.filter(m => m.kind === 'city').map(m => m.text), washed: cur?.hist || 0,
        beliefs: marks.filter(m => m.kind === 'belief').map(m => m.text), routes: marks.filter(m => m.kind === 'route').map(m => m.text), works: marks.filter(m => m.kind === 'work').map(m => m.text),
        spread: marks.filter(m => m.kind === 'spread').map(m => m.text), lines: lines.map(l => ({ key: l.key.split(':').slice(0, 2).join(':'), style: l.style, drawn: !!l.paths[0].getAttribute('d') })) }),
      // every mark that is drawn, as it stands on the screen: its kind and words, whether its name shows, its point, the box of all of it;
      // with the Earth's disc, a phone's card's top, the tapped ground's mark and the open card's own mark (the checks hold: no symbol
      // without its name, nothing off the Earth, nothing under the card)
      shown: () => { placeMarks(true); placeTap(); const w = el.clientWidth, h = el.clientHeight, r0 = el.getBoundingClientRect(), c0 = new THREE.Vector3().project(camera), tb = tapEl.getBoundingClientRect();
        return { R: lastR, nameR: SHOW.nameR, cx: (c0.x + 1) / 2 * w, cy: (1 - c0.y) / 2 * h, cardTop: cardTop === Infinity ? null : cardTop, chosen: CH.key,
          tap: TAP.tf ? { x: (tb.left + tb.right) / 2 - r0.left, y: (tb.top + tb.bottom) / 2 - r0.top, w: tb.width } : null,
          lines: lines.map(l => ({ key: l.key.split(':').slice(0, 2).join(':'), drawn: !!l.paths[0].getAttribute('d') })),
          list: marks.filter(m => m.el.style.visibility === 'visible').map(m => { const q = m.p.clone().project(camera); let bb = m.el.getBoundingClientRect();
            const dot = [bb.left - r0.left, bb.top - r0.top, bb.right - r0.left, bb.bottom - r0.top]; let nb: number[] | null = null;
            if (m.cv) { const n = (m.el.lastElementChild as HTMLElement).getBoundingClientRect(); nb = [n.left - r0.left, n.top - r0.top, n.right - r0.left, n.bottom - r0.top];
              bb = { left: Math.min(bb.left, n.left), top: Math.min(bb.top, n.top), right: Math.max(bb.right, n.right), bottom: Math.max(bb.bottom, n.bottom) } as DOMRect; }
            // (side: 0 its name beside its dot, 1 under it, 2 over it, then `dot` and `nb` are the two boxes; moved: it stands at another place of its own course or land)
            return { kind: m.kind, text: m.text, lk: m.lk ? m.lk.split(':').slice(0, 2).join(':') : null, dotted: !!(m.pick || m.life), life: m.life ? m.life.id : null, side: m.cv, moved: m.p !== m.p0, dot, nb, op: +(m.el.style.opacity || 1),
              named: m.life || m.kind === 'city' ? m.el.classList.contains('named') : !m.el.classList.contains('bare'), flip: m.el.classList.contains('flip'),
              f: +m.p.clone().normalize().dot(camera.position.clone().sub(m.p).normalize()).toFixed(3), x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h, box: [bb.left - r0.left, bb.top - r0.top, bb.right - r0.left, bb.bottom - r0.top], mono: m.el.querySelector('i.mono')?.textContent ?? null }; }) }; },
      // animals together (GlobeTogether.tsx): for a card (the open one, or by id), who it was found with, its lines in the food webs, where its
      // sites lay at a moment of its time and the sentence on two of them, as the card works them out
      together: (id?: string, tt?: number) => { const all = LIFE.all, D = togRef.current; if (!all) return null; const x = all.find(q => q.id === (id || LIFE.sel)); if (!x) return null;
        const here = !!cur && alive(x, cur.t), at = tt ?? (here && cur ? cur.t : Math.min(x.t[0], Math.max(x.t[1], (x.t[0] + x.t[1]) / 2))), mv = movedOf(x, at);
        return { id: x.id, loaded: !!D.t, webs: D.w ? D.w.length : null, rows: withRows(x, D.t, all).map(r => ({ id: r.o.id, n: r.o.n, digs: r.digs, site: r.site, word: withWord(r), t: r.o.t })),
          meals: mealsOf(x, D.w).map(m => ({ web: m.web.id, papers: m.web.papers.length, ate: m.ate.map(l => ({ n: m.web.nodes.find(n => n.k === l[0])!.n, how: linkWord(m.web, l), note: l[3] || '' })),
            by: m.by.map(l => ({ n: m.web.nodes.find(n => n.k === l[1])!.n, how: linkWord(m.web, l), note: l[3] || '' })) })),
          at, moved: mv, words: mv ? movedWords(x, mv, tt == null && here) : null }; },
      beside: () => CARDS ? CARDS.besideProbe() : null,   // you beside them: what the open animal card drew to scale, and the numbers it came from (GlobeBeside.tsx)
      besideAll: (cm?: number, set?: boolean, u?: number) => LIFE.all && CARDS ? CARDS.besideAll(LIFE.all, cm, set, u) : null,   // the same for every card, none opened: its drawing and its sentence for a reader of that height
      // beneath the ground: whether the cut is open, its stretch and picked layer, how thick the crust is drawn (px), the layers named, and where on the
      // screen (CSS px, from the canvas's corner) the middle of a layer lies on the face that faces the reader most, so a check can tap it
      inside: (id?: LayerId) => { const N = U.uN.value, f = camera.position.clone().normalize(); let k = 0; for (let i = 1; i < 3; i++) if (N[i].dot(f) > N[k].dot(f)) k = i;
        const L0 = LAYS.find(x => x[0] === id), rOf = (z: number) => 1 - drawnOf(z, IN.s) / R_KM;
        let at: [number, number] | null = null; if (L0) { const v = N[(k + 1) % 3].clone().add(N[(k + 2) % 3]).normalize().multiplyScalar((rOf(L0[2]) + rOf(L0[3])) / 2).project(camera);
          at = [(v.x + 1) / 2 * el.clientWidth, (1 - v.y) / 2 * el.clientHeight]; }
        return { on: faces.visible, cut: U.uCut.value, s: IN.s, sel: IN.sel, crustPx: +INS.crustPx.toFixed(2), shown: INS.shown.slice(), inner: FU.uInner.value, known: FU.uKnown.value,
          n: N.map(v => v.toArray().map(x => +x.toFixed(4))), at, face: k,
          // (today: whether the measured view is loaded and how much of it shows, the names of the slow masses and slabs shown, the ruler's edge
          // and face and the numbers it shows)
          tomo: { loaded: !!INSD.tomo, litho: !!INSD.litho, w: +FU.uTomo.value.toFixed(3) }, masses: INS.masses.slice(), ruler: { edge: INS.rul[0], face: FU.uRulF.value, side: FU.uRulE.value, shown: INS.rulShown.slice() } }; },
      // a point on a face of the cut (face k, at angle th from its first edge, true depth z km): where it is on the screen, the place above it, its
      // layer as the faces draw it, and today the mantle's speed there (so a check can look at, or tap, a known place in the mantle)
      insideAt: (k: number, th: number, z: number) => { if (!cur) return null; const N = U.uN.value, d = N[(k + 1) % 3].clone().multiplyScalar(Math.cos(th)).addScaledVector(N[(k + 2) % 3], Math.sin(th)).normalize();
        const q = d.clone().multiplyScalar(1 - drawnOf(z, IN.s) / R_KM), v = q.clone().project(camera), hr = insideHere(cur, q);
        return { x: (v.x + 1) / 2 * el.clientWidth, y: (1 - v.y) / 2 * el.clientHeight, lat: +hr.lat.toFixed(2), lon: +hr.lon.toFixed(2), id: hr.id, part: hr.part, dvs: INSD.tomo ? +dvsAt(INSD.tomo, hr.lat, hr.lon, Math.max(z, 25)).toFixed(3) : null }; },
      cutAim: (a: Partial<typeof CUT_AIM>) => { Object.assign(CUT_AIM, a); kick(); return { ...CUT_AIM }; },   // (where the cut points: for trying, as tune() is)
      // the colour drawn at a point of the screen (CSS px from the canvas's corner), from a frame drawn sharp now
      pixel: (x: number, y: number) => { frame(performance.now(), true); const g = renderer.getContext(), k = g.drawingBufferWidth / el.clientWidth, px = new Uint8Array(4);
        g.readPixels(Math.round(x * k), Math.round(g.drawingBufferHeight - y * k), 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [px[0], px[1], px[2]]; },
      // where on the screen a high piece of land faces the viewer most squarely (so a check can tap land, wherever the globe has turned)
      relief: () => ({ loaded: U.uRel.value !== flat, w: [U.uRelW0.value, U.uRelW1.value], aniso: ANISO, width: U.uRel.value !== flat ? (U.uRel.value.image as HTMLImageElement).width : 0 }),
      // today as satellites see it (the Blue Marble's land, and its shading of the sea floor): loaded, and how strongly at the two moments shown
      sat: () => ({ loaded: U.uSat.value !== blank, w: [U.uSatW0.value, U.uSatW1.value], bath: [U.uBathW0.value, U.uBathW1.value], width: U.uSat.value !== blank ? (U.uSat.value.image as HTMLImageElement).width : 0 }),
      // the ice sheets' painted thickness (m): the thickest anywhere, and the thickest in North America and in northern Europe
      // the grid points of the moment's heights filled across the seams of a squeezed range (fillSeams); with a point, its height
      seams: (lat?: number, lon?: number) => { if (!cur) return null; const sm = cur.seams;
        if (lat === undefined || lon === undefined) { if (!sm) return { n: 0, at: [] }; const at: number[][] = []; let n = 0;   // (how many, and one point in each 3° box)
          const box = new Set<number>(); for (let k = 0; k < sm.length; k++) if (sm[k]) { n++; const y = (k / GW) | 0, x = k % GW, b = ((y / 6) | 0) * 1000 + ((x / 6) | 0); if (!box.has(b)) { box.add(b); at.push([(y + 0.5) / 2 - 90, (x + 0.5) / 2 - 180]); } }
          return { n, at }; }
        const k = Math.min(GH - 1, Math.max(0, Math.round((lat + 90) * 2 - 0.5))) * GW + ((Math.round((lon + 180) * 2 - 0.5) % GW) + GW) % GW;
        return Math.round(THREE.DataUtils.fromHalfFloat((cur.h.image.data as Uint16Array)[k * 4])); },
      ice: (lat?: number, lon?: number) => { const o = { max: 0, america: 0, europe: 0 }; const th = cur?.ith;
        if (lat !== undefined && lon !== undefined) { const k = Math.min(GH - 1, Math.max(0, Math.round((lat + 90) * 2 - 0.5))) * GW + ((Math.round((lon + 180) * 2 - 0.5) % GW) + GW) % GW;
          const hh = cur ? THREE.DataUtils.fromHalfFloat((cur.h.image.data as Uint16Array)[k * 4]) : null; return { th: th ? Math.round(th[k]) : 0, h: hh === null ? null : Math.round(hh) }; }
        if (!th) return o;
        for (let k = 0; k < th.length; k++) { if (!th[k]) continue; const lat = (Math.floor(k / GW) + 0.5) / 2 - 90, lon = (k % GW + 0.5) / 2 - 180; o.max = Math.max(o.max, th[k]);
          if (lat > 38 && lat < 80 && lon > -150 && lon < -50) o.america = Math.max(o.america, th[k]); if (lat > 48 && lat < 75 && lon > -10 && lon < 60) o.europe = Math.max(o.europe, th[k]); }
        for (const k of ['max', 'america', 'europe'] as const) o[k] = Math.round(o[k]); return o; },
      // the ground of the moment at a grid point: its height above the sea (m) and its colour as the ground's shader reads it
      ground: (lat: number, lon: number) => { if (!cur) return null; const k = Math.min(GH - 1, Math.max(0, Math.round((lat + 90) * 2 - 0.5))) * GW + ((Math.round((lon + 180) * 2 - 0.5) % GW) + GW) % GW;
        const c = cur.c.image.data as Uint8Array; return { h: Math.round(THREE.DataUtils.fromHalfFloat((cur.h.image.data as Uint16Array)[k * 4])), c: [c[k * 4], c[k * 4 + 1], c[k * 4 + 2]] }; },
      // the moment's land layer at a place, as the ground's shader reads it (0 sea, 1 land)
      landAt: (lat: number, lon: number) => { if (!cur) return null; const cv = cur.land.image as HTMLCanvasElement, x = Math.floor((lon + 180) / 360 * cv.width) % cv.width, y = Math.min(cv.height - 1, Math.floor((90 - lat) / 180 * cv.height));
        return cv.getContext('2d')!.getImageData(x, y, 1, 1).data[0] / 255; },   // (the coast canvas: red is the land)
      landPoint: () => { if (!cur) return null; const r = renderer.domElement.getBoundingClientRect(); let best: [number, number] | null = null, bd = 1e9;
        for (let i = 0; i < cur.E.length; i += 3) { if (!(cur.E[i] > 300) || cur.U[i]) continue;
          const v = new THREE.Vector3(cur.P[i * 3], cur.P[i * 3 + 2], -cur.P[i * 3 + 1]), f = v.dot(camera.position.clone().normalize()); if (f < 0.8) continue;
          const q = v.clone().multiplyScalar(lift(cur.E[i])).project(camera), x = (q.x + 1) / 2 * r.width, y = (1 - q.y) / 2 * r.height, d = -f; if (d < bd) { bd = d; best = [x, y]; } }
        return best; },
      // look at a place (latitude and longitude where it lies at this moment) from a distance in Earth radii, at once
      view: (lat: number, lon: number, dist: number, roll = 0) => { const D = Math.PI / 180; touched.v = true; controls.autoRotate = false; turn = null; controls.setRoll(roll * D);
        camera.position.set(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D)).multiplyScalar(dist); controls.update(); camera.updateMatrixWorld(); kick(400); },   // (the matrix now: a tap straight after reads this view, not the last frame's)
      // where a place (latitude and longitude where it lies at this moment) is on the screen, or null if it faces away
      screenOf: (lat: number, lon: number) => { if (!cur) return null; const r = renderer.domElement.getBoundingClientRect(), v = vOf(lon, lat), i = cellOf(cur, v), e = i >= 0 ? cur.E[i] : 0;
        if (v.dot(camera.position.clone().normalize()) < 0.2) return null; const q = v.clone().multiplyScalar(lift(e === e ? e : 0)).project(camera); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; },
      // the colour drawn at a place (latitude and longitude where it lies at this moment): one frame, the mean of the 5 × 5 pixels round it (0–255), or null if it faces away
      colourAt: (lat: number, lon: number) => { if (!cur) return null; const v = vOf(lon, lat), i = cellOf(cur, v), e = i >= 0 ? cur.E[i] : 0;
        if (v.dot(camera.position.clone().normalize()) < 0.2) return null; const q = v.clone().multiplyScalar(lift(e === e ? e : 0)).project(camera);
        frame(performance.now(), true); const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, x = Math.round((q.x + 1) / 2 * w), y = Math.round((q.y + 1) / 2 * h), px = new Uint8Array(100);
        if (x < 2 || y < 2 || x > w - 3 || y > h - 3) return null; g.readPixels(x - 2, y - 2, 5, 5, g.RGBA, g.UNSIGNED_BYTE, px); const o = [0, 0, 0];
        for (let k = 0; k < 25; k++) for (let c = 0; c < 3; c++) o[c] += px[k * 4 + c] / 25; return o.map(Math.round); },
      tapAt: (x: number, y: number) => { const r = renderer.domElement.getBoundingClientRect(); pickAt(r.left + x, r.top + y); },
      // “A place, told whole”: the card of a place by its latitude and longitude at the moment shown, and what the open card says — its cast with
      // each animal's nearest site (how far, which way, across a sea or not), the groups in order, the sentences, and what joins the cast
      placeAt: (lat: number, lon: number) => { pickP(vOf(lon, lat)); },
      place: () => { const i = placeRef.current, all = LIFE.all; if (!i) return null; const c = i.cast || null, wm = warmthOf(tempAt(i.t, W.seaLevel));
        const ties = c && all ? tiesOf(rowsOf(c, all), i.t, togRef.current.t, togRef.current.w) : null;
        return { lat: i.lat, lon: i.lon, t: i.t, land: !!i.land, cell: i.cell, loaded: !!all, together: !!togRef.current.t, webs: !!togRef.current.w,
          cast: c ? { reach: c.reach, of: c.of, rows: c.rows } : null, title: c ? castTitle(c) : '',
          groups: c && all ? groupsOf(c, all).map(g => ({ k: g.k, title: g.title, rows: g.rows.map(r => ({ id: r.x.id, n: r.x.n, w: r.x.w, d: r.x.d, g: r.x.g, len: r.x.len ?? null, life: r.x.t, si: r.si, km: r.km, dir: r.dir, sea: r.sea, site: siteName(r), where: whereWords(r), size: castSize(r.x) })) })) : [],
          kind: i.kind || null, rocks: i.rocks === undefined ? null : i.rocks, weather: weatherSay({ t: i.t, land: !!i.land, warm: wm ? wm.say : null, rocks: i.rocks, kind: i.kind ? i.kind.kind : null }), record: recordSay(i.cell >= 0 ? i.finds : undefined, i.t, c && all ? rowsOf(c, all).filter(r => r.km < SPOT_KM).length : 0), told: c && all ? landOf(c, all) : !!i.land, stand: c && all ? standSay(c, all) : null, edge: c && all ? edgeSay(c, all, i.t) : '',
          ties: ties ? ties.ties.map(x => ({ k: x.k, a: x.a.id, b: x.b.id, found: x.found, word: x.word, how: x.how, digs: x.digs })) : [], web: ties && ties.web ? ties.web.id : null }; },
      // one frame drawn now and read back: how much of the picture is lit Earth, and its mean colour (0–255)
      // the coast as the atlas map draws it (W.globeCoast): atlas, whether the map of the time is in charge of this build's coast; wlKm,
      // the step of the waterlines' distance field; with a point, how far it lies from the coast in km as that field holds it (to WL_MAX)
      coast: (lat?: number, lon?: number) => { if (!cur) return null; const o: { atlas: boolean; wlKm: number; km?: number } = { atlas: !!cur.atlas, wlKm: +(cur.wlKm || 0).toFixed(2) };
        if (lat != null && lon != null) { const cv = cur.land.image as HTMLCanvasElement, x = Math.floor((lon + 180) / 360 * cv.width) % cv.width, y = Math.min(cv.height - 1, Math.floor((90 - lat) / 180 * cv.height));
          const g = cv.getContext('2d')!.getImageData(x, y, 1, 1).data[1] / 255; o.km = Math.round(g * g * WL_MAX); }
        return o; },
      // how evenly the Earth is lit: one frame, the drawn disc cut into a 3 × 3 grid, the mean brightness of each cell (a night side shows as a dark column)
      light: () => { frame(performance.now(), true); const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); let x0 = w, x1 = 0, y0 = h, y1 = 0;
        for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; if (px[i + 3] > 250) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        const S = new Array(9).fill(0), N = new Array(9).fill(0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.min(x1 - x0, y1 - y0) / 2;
        for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) { const i = (y * w + x) * 4; if (px[i + 3] < 250 || Math.hypot(x - cx, y - cy) > r * 0.9) continue;
          const k = Math.min(2, Math.floor((x - x0) / (x1 - x0 + 1) * 3)) + 3 * Math.min(2, Math.floor((y - y0) / (y1 - y0 + 1) * 3)); S[k] += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; N[k]++; }
        return { cells: S.map((v, k) => N[k] ? Math.round(v / N[k]) : null), r: Math.round(r), box: [x0, y0, x1, y1], h }; },
      // the whole frame's fingerprint (FNV-1a over its pixels): the same moment, view and settings must give the same one, whatever came before
      hash: () => { frame(performance.now(), true); const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); let a = 0x811c9dc5; for (let i = 0; i < px.length; i++) { a ^= px[i]; a = Math.imul(a, 0x01000193); }
        return { hash: (a >>> 0).toString(16), w, h }; },
      probe: () => { frame(performance.now(), true); const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); let n = 0, r = 0, gg = 0, b = 0; const C: number[] = [];
        for (let i = 0; i < px.length; i += 4 * 7) if (px[i + 3] > 200) { n++; r += px[i]; gg += px[i + 1]; b += px[i + 2]; C.push(Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])); }
        C.sort((x, y) => x - y);   // (chroma: how coloured the Earth is, the middle of its pixels, so a few bright dots do not move it)
        const m = px.length / 4 / 7; return { lit: +(n / m).toFixed(3), rgb: n ? [r / n, gg / n, b / n].map(Math.round) : null, chroma: C.length ? C[C.length >> 1] : null, w, h }; },
      // the painted grain below the maps' degree: grain() draws one frame and reads the middle of it back, the mean step in brightness
      // between pixels two apart (lit pixels only); octaves(k) sets how many octaves the ground may paint (0: the maps alone) and says it
      grain: () => { frame(performance.now(), true); const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
        const x0 = Math.round(w * 0.3), y0 = Math.round(h * 0.4), cw = Math.round(w * 0.4), ch = Math.round(h * 0.3), px = new Uint8Array(cw * ch * 4);
        g.readPixels(x0, y0, cw, ch, g.RGBA, g.UNSIGNED_BYTE, px); let s = 0, n = 0; const lum = (i: number) => px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
        for (let y = 0; y < ch; y++) for (let x = 0; x + 2 < cw; x++) { const i = (y * cw + x) * 4, l = lum(i); if (l < 12) continue; s += Math.abs(l - lum(i + 8)); n++; }
        return n ? +(s / n).toFixed(2) : 0; },
      // how the belts of colour meet: one frame drawn as the ground's own colour (no light) and its middle read back, the share of land pixels
      // whose brightness lies in the middle fifth between the darkest and the lightest twentieth (lower where belts meet in patches than where they shade into each other)
      belts: () => { U.uLandOut.value = 2; frame(performance.now(), true); U.uLandOut.value = 0; const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
        // (a window round the ground the camera looks at, wherever the panels have put the Earth on the screen: with the window in the middle of the
        // screen, a shorter time panel moved the Earth and the window read other ground, Dec 2026)
        const c = camera.position.clone().normalize().project(camera), cw = Math.round(w * 0.6), ch = Math.round(h * 0.5);
        const x0 = Math.round(Math.min(w - cw, Math.max(0, (c.x + 1) / 2 * w - cw / 2))), y0 = Math.round(Math.min(h - ch, Math.max(0, (c.y + 1) / 2 * h - ch / 2))), px = new Uint8Array(cw * ch * 4);
        g.readPixels(x0, y0, cw, ch, g.RGBA, g.UNSIGNED_BYTE, px); const L: number[] = [];
        // (the ground's own colour, before any light: the relief, shaded from the upper left over the painted grain, spread the brightness of
        // every belt alike, so a lit frame no longer told patches from a blur, Dec 2026; land only)
        for (let i = 0; i < px.length; i += 4 * 3) { const l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; if (l >= 12) L.push(l); }
        if (L.length < 100) return null; L.sort((a, b) => a - b); const lo = L[Math.floor(L.length * 0.05)], hi = L[Math.floor(L.length * 0.95)], m = (lo + hi) / 2, r = (hi - lo) * 0.1;
        let n = 0; for (const l of L) if (Math.abs(l - m) <= r) n++; return { mid: +(n / L.length).toFixed(3), lo: Math.round(lo), hi: Math.round(hi), n: L.length }; },
      octaves: (k?: number) => { if (k !== undefined) { octSet = k; U.uOct.value = U.uPaint.value > 0 ? k : 0; kick(100); } return U.uOct.value; },
      // the evidence lens as it stands: its value, the share of the paint shown and of the pencil, the grain's octaves, and whether the finds and the rocks are drawn
      lens: () => ({ v: lens, paint: U.uPaint.value, pencil: U.uPencil.value, oct: U.uOct.value, finds: finds.visible, rocks: rocks.visible, ink: findMat.uniforms.uInk.value }),
      patches: (k?: number) => { if (k !== undefined) { U.uCrisp.value = k; kick(100); } return U.uCrisp.value; },   // (the belts' patches: 1 as drawn, 0 off, 2 on the maps' own colours with no grain, for the check)
      // one frame drawn as the ground's own land and sea (land white, sea black) and read back, every fourth pixel each way: l land, s sea,
      // - not the Earth (to compare where the coast lies with the painted grain and without it)
      // the land the sea covered at times as drawn (0–1) at a place of the moment; with no place, whether this moment has any
      reach: (lat?: number, lon?: number) => { if (!cur) return null; return lat == null || lon == null ? !!cur.reach : +reachAt(cur, lat, lon).toFixed(3); },
      // (one parallel of it, as the coast canvas holds it: at each of its points how much of the wash is drawn, 0 to 1, and whether the canvas
      // calls the point land; and one parallel of the landscapes layer, softened: each point's colour and how solid it is)
      reachRow: (lat: number) => { if (!cur || !cur.reach) return null; const cv = cur.land.image as HTMLCanvasElement, y = Math.max(0, Math.min(cv.height - 1, Math.floor((90 - lat) / 180 * cv.height)));
        const d = cv.getContext('2d')!.getImageData(0, y, cv.width, 1).data, r: number[] = [], land: number[] = [];
        for (let x = 0; x < cv.width; x++) { r.push(+Math.max(0, Math.min(1, (255 - d[x * 4 + 3]) / 255 / REACH_A)).toFixed(2)); land.push(d[x * 4] >= 128 ? 1 : 0); }
        return { r, land }; },
      coverRow: (lat: number) => { if (!cur || !cur.cover) return null; const cv = cur.cover.image as HTMLCanvasElement, y = Math.max(0, Math.min(cv.height - 1, Math.floor((90 - lat) / 180 * cv.height)));
        return { w: cv.width, px: Array.from(cv.getContext('2d')!.getImageData(0, y, cv.width, 1).data) }; },
      landMask: (reach = false) => { U.uLandOut.value = reach ? 3 : 1; frame(performance.now(), true); U.uLandOut.value = 0; const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); kick(100); let o = '';
        // (with reach, 'r' for the land the sea covered at times)
        for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const i = (y * w + x) * 4; o += px[i + 3] < 200 ? '-' : px[i] > 127 ? (reach && px[i + 1] > 127 ? 'r' : 'l') : 's'; }
        return o; },
      // a place inland on the side facing the reader: of the land the maps put more than 300 m up, the cell with the most land within about
      // 4° (latitude, longitude at this moment), or null
      landLL: () => { if (!cur) return null; const c = camera.position.clone().normalize(), D = 180 / Math.PI; let best: [number, number] | null = null, bd = -1;
        const isLand = (gy: number, gx: number) => { if (gy < 0 || gy >= GH) return 0; const i = cur!.cellAt[gy * GW + ((gx % GW) + GW) % GW]; return i >= 0 && cur!.E[i] >= 0 ? 1 : 0; };
        for (let i = 0; i < cur.E.length; i++) { if (!(cur.E[i] > 300) || cur.U[i]) continue; const f = cur.P[i * 3] * c.x + cur.P[i * 3 + 2] * c.y - cur.P[i * 3 + 1] * c.z; if (f < 0.5) continue;
          const lat = Math.asin(Math.max(-1, Math.min(1, cur.P[i * 3 + 2]))) * D, lon = Math.atan2(cur.P[i * 3 + 1], cur.P[i * 3]) * D, gy = Math.round((lat + 90) * 2 - 0.5), gx = Math.round((lon + 180) * 2 - 0.5);
          let n = 0; for (let dy = -8; dy <= 8; dy += 2) for (let dx = -8; dx <= 8; dx += 2) n += isLand(gy + dy, gx + dx);
          if (n + f > bd) { bd = n + f; best = [lat, lon]; } }
        return best; },
      offset: () => view ? view.x1 : 0,
      // (names: the passes over the names so far, in full, carried, and skipped because nothing had changed)
      perf: () => ({ ...PERF, builds: PERF.builds.slice(), slices: PERF.slices.slice(), parts: { ...PARTS }, piece: { ...PIECE }, names: { full: MK.full, carried: MK.light, skipped: MK.skip }, px: drawnPR, canvasPx: renderer.getPixelRatio(), tris: (earth.geometry.index ? earth.geometry.index.count : earth.geometry.getAttribute('position').count) / 3,
        verts: earth.geometry.getAttribute('position').count, tex: cur ? { land: (cur.land.image as HTMLCanvasElement).width, cover: cur.cover ? (cur.cover.image as HTMLCanvasElement).width : 0 } : null }),
      // as a hand dragging the dial asks: each moment quickly, one after another (show(t, true)); go(t): one moment in full
      scrub: (ts: number[]) => { for (const x of ts) show(x, true); }, go: (x: number) => show(x),
      // n frames drawn now, the globe turning a little each time, and waited for: the time a frame takes, drawing included
      bench: (n: number) => { const g = renderer.getContext(), px = new Uint8Array(4), a = camera.position.clone(), t0 = performance.now();
        for (let i = 0; i < n; i++) { camera.position.copy(a).applyAxisAngle(new THREE.Vector3(0, 1, 0), (i + 1) * 0.01); frame(performance.now(), true); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }
        // (then the view as it was, drawn sharp and its names placed in full, before this returns: left to the next frame, a slow machine's
        //  moving frame had only carried the names from the last turned view — “The Parthenon” ran off the screen's edge in the look eval,
        //  and a picture taken then was the lighter, moving one)
        const ms = (performance.now() - t0) / n; camera.position.copy(a); frame(performance.now(), true); kick(100); return ms; },
      snap: () => { frame(performance.now(), true); return renderer.domElement.toDataURL('image/jpeg', 0.9); },
      // one lighter frame, as a turning hand gets (drawn smaller and stretched onto the canvas), read back; the sharp one follows by itself
      cam: () => camera.position.toArray(),   // (where the camera is: the checks time the slow turn)
      turnTo: (lat: number, lon: number, ms = 1400) => { touched.v = true; controls.autoRotate = false; turn = { a: camera.position.clone().normalize(), b: vOf(lon, lat).normalize(), from: performance.now(), dur: ms, d: camera.position.length() }; kick(ms + 200); },   // (a glide to a place, as Take me to… starts one)
      // (the hand: the point of the Earth under a point of the canvas, as the controls see it, [lat, lon]; their state, and the moving frames' pace)
      under: (x: number, y: number) => { const r = renderer.domElement.getBoundingClientRect(), v = controls.under({ x: r.left + x, y: r.top + y }); return v ? [+(Math.asin(v.y) * 180 / Math.PI).toFixed(3), +(Math.atan2(-v.z, v.x) * 180 / Math.PI).toFixed(3)] : null; },
      hand: (stop?: boolean) => { if (stop) controls.stop(); const q = camera.quaternion.clone().invert(), sun = U.uSun.value.clone().applyQuaternion(q);
        const cb = compassRef.current;
        return { ...controls.stats, holding: controls.holding, gliding: controls.gliding, prMove, prFull: PR_FULL, prMin: PR_MIN, fps: FPS.ema ? +(1000 / FPS.ema).toFixed(1) : null, crisp: U.uCrisp.value,
          roll: +(controls.roll * 180 / Math.PI).toFixed(2), sun: sun.toArray().map(x => +x.toFixed(4)), compass: cb ? { label: cb.getAttribute('aria-label'), turn: cb.style.getPropertyValue('--ro'), shown: getComputedStyle(cb).visibility !== 'hidden' } : null }; },
      centre: () => { const c = controls.centre(), r = renderer.domElement.getBoundingClientRect(); return [c.x - r.left, c.y - r.top]; },   // (where the Earth's middle is on the canvas)
      snapLight: () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } dirty = true; lastMove = performance.now(); frame(performance.now());
        const g = renderer.getContext(); return { px: drawnPR, w: g.drawingBufferWidth, h: g.drawingBufferHeight, url: renderer.domElement.toDataURL('image/jpeg', 0.9) }; },
    }; })
      .catch(() => setStatus('The globe could not load.'));
    return () => { live = false; cancelAnimationFrame(raf); overlay.remove(); ro.disconnect(); roCard.disconnect(); controls.dispose(); mc.port1.close(); moveRT.dispose(); renderer.dispose(); renderer.domElement.remove(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { api.current?.layers(layers); }, [layers]);
  useEffect(() => { api.current?.lens(sure); }, [sure, status]);   // (once the globe is there: a shared link may ask for the lens before it is)
  const chooseTown = (x: Town | null, keep = true) => { setTownState(x); setTownAsk(false); if (keep) try { if (x) localStorage.setItem(TOWN_KEY, JSON.stringify(x)); else localStorage.removeItem(TOWN_KEY); } catch { /* remembered on this device only, when it can be */ }
    api.current?.town(x, true); setInfo(null); setPick(x ? { town: true } : null); };
  // where the reader is, if their browser will say (asked only when they tap; kept on this device with the town, rounded to about a kilometre)
  const [locAsk, setLocAsk] = useState<'' | 'asking' | 'no'>('');
  const askHere = () => { setLocAsk('asking'); navigator.geolocation.getCurrentPosition(p => { setLocAsk(''); const lat = +p.coords.latitude.toFixed(2), lon = +p.coords.longitude.toFixed(2);
    chooseTown({ name: 'My place' + (nearTown(lat, lon) ? ' (' + nearTown(lat, lon) + ')' : ''), lat, lon }); }, () => setLocAsk('no'), { maximumAge: 0, timeout: 15000 }); };   // (where the reader is now, never a place remembered from earlier)
  const townFrom = (v: string) => { const n = v.trim().toLowerCase(), f = GLOBE.towns.find(([name]) => name.toLowerCase() === n); if (f) chooseTown({ name: f[0], lat: f[1], lon: f[2] }); };
  // the time control: the timeline bar (TimeScrub) or the zooming dial (TimeDial), the reader's choice remembered on the device
  const [bar, setBar] = useState<'scrub' | 'ruler'>(() => { try { if (localStorage.getItem(BAR_KEY) === 'ruler') TimeDial.want().catch(() => {}); return localStorage.getItem(BAR_KEY) === 'ruler' ? 'ruler' : 'scrub'; } catch { return 'scrub'; } });
  const chooseBar = (b: 'scrub' | 'ruler') => { setBar(b); try { localStorage.setItem(BAR_KEY, b); } catch { /* remembered on this device when it can be */ } };
  const [truth, setTruth] = useState(() => { try { return localStorage.getItem(TRUTH_KEY) === '1'; } catch { return false; } });
  const chooseTruth = (v: boolean) => { setTruth(v); try { localStorage.setItem(TRUTH_KEY, v ? '1' : '0'); } catch { /* remembered on this device when it can be */ } };
  // “How this globe is made”: the whole account, or the part a “?” beside a thing opens (GlobeHow.tsx); a part opened from a card is read over it,
  // and closing it shows the card again
  const HOW = useMemo<HowCtx>(() => ({ exag: EXAG, rangeKm: RANGE_KM, cite, temp: GLOBE.climate.papers.temp, sea: GLOBE.climate.papers.sea, seas: GLOBE.climate.papers.seas, you: GLOBE.you.papers, pangaea: GLOBE.climate.papers.pangaea, land: GLOBE.climate.papers.land, lpia: GLOBE.climate.papers.lpia, devIce: GLOBE.climate.papers.devIce, seeds: GLOBE.climate.papers.seeds, sil: GLOBE.climate.papers.sil, firstPlants: GLOBE.climate.papers.firstPlants, hirn: GLOBE.climate.papers.hirn, reach: REACH_P, pbdb: PBDB_P, time: GLOBE.climate.papers.time, found: GLOBE.climate.papers.found,
    prem: GLOBE.inside.papers.prem, crust: GLOBE.inside.papers.crust, roots: GLOBE.inside.papers.roots, drill: GLOBE.inside.papers.drill, innerAge: GLOBE.inside.papers.innerAge,
    tomo: GLOBE.inside.papers.tomo, litho: GLOBE.inside.papers.litho, llsvp: GLOBE.inside.papers.llsvp, colour: GLOBE.inside.papers.colour, slabs: GLOBE.inside.papers.slabs }), []);
  useEffect(() => { if (ms != null) wantCards(); }, [ms != null]);
  // (a “?” hands over the line it sits on, so its part can say what it explains: the part hides the card that line was on)
  const [asked, setAsked] = useState('');
  const openHow = (id: HowId, said = '') => { setAsked(said); setAbout(id); };
  const togglePlay = () => { const on = !playing; setPlaying(on); (api.current as unknown as { play: (on: boolean, from: number) => void })?.play(on, on && t < 0.00005 ? 540 : t); };
  const togglePlayRef = useRef(togglePlay); togglePlayRef.current = togglePlay;
  const liveRef = useRef(false), tNow = useRef(t); tNow.current = t;
  const roundT = (v: number) => v < 0.01 ? +v.toFixed(6) : v < 1 ? +v.toFixed(4) : v < 100 ? +v.toFixed(2) : +v.toFixed(1);
  const onScrub = (v: number, live: boolean) => { if (playRef.current.on) { playRef.current.on = false; setPlaying(false); }
    const r = roundT(v); liveRef.current = live; if (r === tNow.current) { if (!live) api.current?.show(r, false); } else setT(r); };
  const top = lv.length ? lv[lv.length - 1] : null, chosen = top && top.k === 'card' ? top.x : null;
  // from a place's card to one of its animals, and from an animal's card to the place of one of its sites: the way back, kept only while what
  // it came to is still what is open (the same animal at the same moment; the same ground)
  const [howAt, setHowAt] = useState<string | null>(null);   // (a famous place whose “How do we know?” was opened from its pin: its ground's card opens there)
  const [back, setBack] = useState<{ k: 'place'; info: Info; id: string } | { k: 'site'; pick: Pick; id: string } | { k: 'life'; lv: LifeView[]; at: [number, number, number] } | null>(null);
  const dialMarks = useMemo<(DialMark & { img?: string })[]>(() => [
    ...PLACES.map(P => ({ t: P.t, label: P.title, img: P.img, kind: (P.href.startsWith('#/site') ? 'site' : 'painting') as DialMark['kind'] })),
    ...GLOBE.sparks.map(x => ({ t: (x.from + x.to) / 2, to: x.to, label: x.name, kind: x.kind })),
    ...(chosen ? [{ t: chosen.t[0], to: chosen.t[1], label: chosen.n, kind: 'life' as const }] : []),
  ], [chosen]);
  // life: a pin, a row of the list or of a branch opens an animal's card; one not alive at this moment takes the globe to its time (the middle of its span)
  const lifeT = (x: Life) => { const m = homeT(x), r = m >= 10 ? Math.round(m) : m >= 1 ? +m.toFixed(1) : +m.toFixed(3); return Math.min(x.t[0], Math.max(x.t[1], r)); };
  // (stay: the card of the reader's ancestor's stand-in opens at the reader's moment, and offers the way to its own time)
  // (over: from a card's own companions and meals, the new card goes on top of it, so Back returns; going back and forth between two adds nothing)
  const openLife = (x: Life, push = true, stay = false, over = false) => { setPick(null); setInfo(null); setTownAsk(false); setThenOpen(false);
    if (!stay && !alive(x, t)) { if (playing) togglePlay(); liveRef.current = false; setT(lifeT(x)); }
    setLv(v => { const top = v[v.length - 1], under = v[v.length - 2];
      if (over && top && top.k === 'card') return top.x.id === x.id ? v : under && under.k === 'card' && under.x.id === x.id ? v.slice(0, -1) : [...v, { k: 'card', x }];
      return push && v.length && top.k !== 'card' ? [...v, { k: 'card', x }] : push && v.length ? [...v.slice(0, -1), { k: 'card', x }] : [{ k: 'card', x }]; }); };
  onLifeRef.current = x => openLife(x);
  useEffect(() => { api.current?.life(chosen ? chosen.id : null); }, [chosen]);
  useEffect(() => { if (info || (pick && !('town' in pick))) setLv([]); }, [info, pick]);
  // the family trees are fetched when the first animal's card opens (the card says which tree it hangs on)
  useEffect(() => { if (!trees && top && top.k !== 'list') loadTrees().then(setTrees).catch(() => { /* the card works without it */ }); }, [top, trees]);
  // where each animal is known from: fetched when the first card opens, then shaded on the globe round the chosen animal's dig sites
  useEffect(() => { if (!ranges && chosen) loadRanges().then(d => { setRanges(d); api.current?.ranges(d); }).catch(() => { /* the card works without it */ }); }, [chosen, ranges]);
  // animals together (GlobeTogether.tsx): who was found with whom, and the food webs, fetched when the first card or web opens
  useEffect(() => { if (!together && ((top && top.k === 'card') || info)) loadTogether().then(setTogether).catch(() => { /* the card works without it */ }); }, [top, together, info]);
  useEffect(() => { if (!webs && ((top && (top.k === 'card' || top.k === 'web')) || info)) loadWebs().then(setWebs).catch(() => { /* the card works without it */ }); }, [top, webs, info]);
  const lifeNow = life ? life.filter(x => alive(x, t)).length : null;
  // “Take me to…” (GlobeFind.tsx): everything the globe holds in one box; an answer takes the globe to its time, turns to it and opens its card.
  // Recorded history (empires, beliefs) is fetched when the box first opens.
  const [findOpen, setFindOpen] = useState(false);
  // a first visit's first step (the share eval, 16 Dec 2026: no word on the first screen said what this is): a line that says it, and what to try
  // first; the hint goes at the first touch, key or wheel, for this visit (on a phone the line goes with it, so the Earth keeps the screen)
  const [fresh, setFresh] = useState(true);
  const [over, setOver] = useState<Place | null>(null);   // close over a place that has a diorama: the page offers the view from above
  useEffect(() => { if (!fresh) return; const off = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('.scenes'))) setFresh(false); }, o = { capture: true, passive: true };   // (a press on the front door is a choice, not a dismissal: its own tap closes it)
    addEventListener('pointerdown', off, o); addEventListener('keydown', off, o); addEventListener('wheel', off, o);
    return () => { removeEventListener('pointerdown', off, o); removeEventListener('keydown', off, o); removeEventListener('wheel', off, o); }; }, [fresh]);
  useEffect(() => { if (findOpen && !hist) loadHist().then(d => { if (d) setHist(d); }); }, [findOpen, hist]);
  useEffect(() => { if (findOpen && !webs) loadWebs().then(setWebs).catch(() => { /* the box works without them */ }); }, [findOpen, webs]);
  useEffect(() => { const f = (e: KeyboardEvent) => { const el = e.target as HTMLElement; if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); setFindOpen(true); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const goTo = (v: number, A?: { text?: string; life?: Life; pick?: Pick; dive?: Place }, layer?: keyof Layers) => {
    if (playing) togglePlay(); liveRef.current = false;
    if (A || layer) { setInfo(null); setPick(null); setLv([]); setTownAsk(false); setAbout(false); setThenOpen(false); }   // (a time alone keeps what is open, as the moments always did: a card follows the time)
    if (layer) setLayers(l => l[layer] ? l : { ...l, [layer]: true });
    const r = roundT(v); if (A) api.current?.aim({ t: r, ...A }); setT(r); };
  const goRef = useRef(goTo); goRef.current = goTo;
  // straight into a live scene (GlobeDoor.tsx): the globe goes to its moment, comes down over its ground, and the scene opens. No card between. If the
  // moment takes too long to build, or less motion is asked for, the scene opens at once
  const [diving, setDiving] = useState(false), diveT = useRef(0); useEffect(() => () => clearTimeout(diveT.current), []);
  const diveTo = (P: Place) => { const h = sceneHref(P); setFresh(false); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { location.hash = h; return; }
    setDiving(true); goTo(P.t, { dive: P }); const at = location.hash; clearTimeout(diveT.current); diveT.current = window.setTimeout(() => { if (location.hash === at || location.hash.startsWith('#/globe3d') || !location.hash) location.hash = h; }, 3200); };
  sceneRef.current = diveTo;
  // a shared link: applied once, when the first moment is built and the cards it names can be found (the animals and recorded history are fetched)
  const shared = useRef<Shared | null>(readShare(location.hash)), [shareTick, setShareTick] = useState(0);
  useEffect(() => { const S = shared.current; if (!S || status) return;
    const [k, id] = S.open || ['', ''];
    if ((k === 'life' || k === 'web') && !life) return;
    if (k === 'web' && !webs) { loadWebs().then(setWebs).catch(() => { shared.current = { ...S, open: undefined }; setShareTick(n => n + 1); }); return; }
    if ((k === 'empire' || k === 'belief') && !hist) { loadHist().then(d => { if (d) setHist(d); else shared.current = { ...S, open: undefined }; }); return; }
    shared.current = null;
    if (S.sure) { setSure(S.sure); setSureOpen(true); }
    if (S.town) { chooseTown(S.town, false); if (k !== 'town') setPick(null); }
    const P = k === 'place' ? PLACES.find(x => x.id === id) : undefined, X = k === 'spark' ? GLOBE.sparks.find(x => x.name === id) : undefined, F = k === 'fact' ? GLOBE.firsts.find(x => x.id === id) : undefined;
    const E = k === 'empire' ? hist?.empires.find(x => x.id === id) : undefined, B = k === 'belief' ? hist?.beliefs.find(x => x.id === id) : undefined;
    const pick: Pick | undefined = P ? { place: P } : X ? { spark: X } : F ? { fact: F } : E ? { empire: E } : B ? { belief: B } : undefined;
    api.current?.aim({ t, view: S.view, pick, text: P ? P.title.replace(/^The [A-Z][a-z]+: /, '') : X ? X.name : E ? E.name : B ? B.name : undefined });
    const L = k === 'life' && life ? life.find(x => x.id === id) : undefined; if (L) openLife(L);
    if (k === 'then') setThenOpen(true);   // (“The Earth, then”, open as it was sent)
    if (k === 'web' && webs && webs.some(w => w.id === id)) setLv([{ k: 'web', id }]);   // (a food web, open as it was sent; the time is the link's)
  }, [status, life, hist, webs, shareTick]);
  // “Share”: a link to this moment as it is on the screen; a phone offers its own ways to send it, a computer copies it. A pin set with “Use where
  // I am” is never sent as it is: the nearest town on this atlas's list within 100 km stands in, or a place half a degree (about 50 km) away
  const [shareMsg, setShareMsg] = useState('');
  const shareUrl = () => { const v = api.current?.viewNow(), q: string[] = []; if (v) q.push('v=' + v.join(','));
    if (town) { let x = town; if (/^My place/.test(x.name)) { let best: Town | null = null, bd = 100; for (const [n, a, o] of GLOBE.towns) { const d = kmApart(x.lat, x.lon, a, o); if (d < bd) { bd = d; best = { name: n, lat: a, lon: o }; } }
        x = best || { name: 'A place ' + (nearTown(x.lat, x.lon) || 'far from any town on this atlas'), lat: Math.round(x.lat * 2) / 2, lon: Math.round(x.lon * 2) / 2 }; }
      q.push('town=' + encodeURIComponent(x.name).replace(/%20/g, '+') + ',' + x.lat + ',' + x.lon); }
    const open = pick ? ('place' in pick ? 'place:' + pick.place.id : 'spark' in pick ? 'spark:' + pick.spark.name : 'fact' in pick ? 'fact:' + pick.fact.id : 'empire' in pick ? 'empire:' + pick.empire.id
      : 'belief' in pick ? 'belief:' + pick.belief.id : 'town' in pick ? 'town:1' : '') : chosen ? 'life:' + chosen.id : top && top.k === 'web' ? 'web:' + top.id : thenOpen ? 'then' : '';
    if (open) q.push('open=' + encodeURIComponent(open).replace(/%3A/g, ':').replace(/%20/g, '+'));
    if (sure > 0) q.push('sure=' + Math.round(sure * 100) / 100);
    return location.href.split('#')[0] + '#/globe3d/' + t + (q.length ? '?' + q.join('&') : ''); };
  const share = async () => { const url = shareUrl(), title = 'Before Us: ' + (town ? town.name.replace(/^My place.*/, 'a place') + ', ' : '') + timeWords(t).replace(/^Today$/, 'today');
    const say = (m: string) => { setShareMsg(m); window.setTimeout(() => setShareMsg(''), 4000); };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url }); } catch { /* the reader closed it */ } return; }
    try { await navigator.clipboard.writeText(url); say('Link copied: paste it to send this moment'); } catch { say(url); } };
  const openInside = () => { setLayers(l => l.inside ? l : { ...l, inside: true }); setInsideOpen(true); setInfo(null); setPick(null); setLv([]); setThenOpen(false); setTownAsk(false); setAbout(false); };
  // “The Earth, then”: the moment in words and figures (the line under the period opens it; so does a line of “Take me to…” and a shared link)
  const openThen = () => { setInfo(null); setPick(null); setLv([]); setTownAsk(false); setAbout(false); setThenOpen(true); };
  const openYou = () => { setInfo(null); setPick(null); setTownAsk(false); setAbout(false); setThenOpen(false); setLv([{ k: 'list' }]); };
  // a food web (GlobeTogether.tsx), from “Take me to…” or a shared link: the globe goes to the web's own time unless it is already in its period
  // the way back from an animal's card, or a food web, to the place it was opened from (only while the moment is the same)
  const toPlace = (id: string) => { if (lv.length !== 1 || !back || back.k === 'life' || back.id !== id) return undefined;
    if (back.k === 'site') { const p = back.pick; return () => { setBack(null); setLv([]); setPick(p); }; }
    if (back.info.t !== t) return undefined; const at = back.info; return () => { setBack(null); setLv([]); setInfo(at); api.current?.retap(at.lat, at.lon); }; };
  const stepIn = (P: Place) => { if (P.href.startsWith('#/site') && api.current?.enter(P)) { setPick(null); setInfo(null); return true; } return false; };
  // a place's own food web, from its story (GlobeSite.tsx)
  const onSiteWeb = (id: string) => { const from = pick, at = info, go = (ws: Web[]) => { const w = ws.find(q => q.id === id); if (!w) return; openWeb(w); if (at) setBack({ k: 'place', info: at, id }); else if (from) setBack({ k: 'site', pick: from, id }); }; if (webs) go(webs); else loadWebs().then(ws => { setWebs(ws); go(ws); }).catch(() => {}); };
  const openWeb = (w: Web) => { setPick(null); setInfo(null); setTownAsk(false); setThenOpen(false); if (!(t <= w.from && t >= w.to)) goRef.current(w.at); setLv([{ k: 'web', id: w.id }]); };
  const findRef = useRef({ openLife, chooseTown, inside: openInside, then: openThen, you: openYou, web: openWeb }); findRef.current = { openLife, chooseTown, inside: openInside, then: openThen, you: openYou, web: openWeb };
  togRef.current = { t: together, w: webs };
  placeRef.current = info;
  const span = (a: number, b: number) => b >= 1 ? `${+a.toFixed(a < 10 ? 1 : 0)}–${+b.toFixed(b < 10 ? 1 : 0)} million years ago` : `${timeWords(a)} to ${b > 0 ? timeWords(b).toLowerCase() : 'today'}`;
  const findStart = useMemo<FindItem[]>(() => MOMENTS.map(m => ({ kind: 'moment', label: m.label, sub: timeWords(m.t), go: () => goRef.current(m.t) })), []);
  const findItems = useMemo<FindItem[]>(() => {
    const out: FindItem[] = [...findStart];
    for (const p of periodsJson as { id: string; name: string; start: number; end: number; color: string }[]) if (p.start <= T_MAX)
      out.push({ kind: 'period', label: p.name, sub: span(p.start, p.end), color: p.color, go: () => goRef.current((p.start + p.end) / 2) });
    for (const P of PLACES) out.push({ kind: 'painting', label: P.title, sub: timeWords(P.t) + (P.where ? ', ' + P.where : ''), keys: P.where,
      pic: P.img ? `url(${import.meta.env.BASE_URL}painted/thumbs/${P.img.split('/').pop()})` : undefined, go: () => goRef.current(P.t, { text: P.title.replace(/^The [A-Z][a-z]+: /, ''), pick: { place: P } }, 'places') });
    // (a place with a diorama: the same site seen from the sky, drawn in code; Diorama.tsx)
    for (const P of PLACES) if (P.dio) out.push({ kind: 'painting', word: Seen(P), label: P.title.replace(/^Life at the /, 'The ') + ', ' + seen(P), sub: timeWords(P.t) + (P.where ? ', ' + P.where : ''),
      keys: 'diorama bird eye sky above aerial view ' + (P.where || ''), go: () => { location.hash = '#/diorama/' + P.id + '/at/' + P.t; } });
    for (const x of GLOBE.sparks) out.push({ kind: x.kind, label: x.name, sub: span(x.from, x.to), keys: x.kind === 'impact' ? 'asteroid impact crater' : 'volcano eruption lava',
      go: () => goRef.current((x.from + x.to) / 2, { text: x.name, pick: { spark: x } }, 'places') });
    for (const [n, lat, lon] of GLOBE.towns) out.push({ kind: 'town', label: n, sub: 'where its ground lay', keys: 'town city', go: () => findRef.current.chooseTown({ name: n, lat, lon }) });
    for (const f of GLOBE.firsts) out.push({ kind: f.first != null ? 'first' : 'last', label: f.name, sub: (f.first != null ? 'first known ' : 'last seen ') + timeWords(f.first ?? f.last!).toLowerCase(),
      keys: (f.first != null ? 'first oldest earliest' : 'last extinct died out end') + ' ' + f.how, go: () => goRef.current(f.first ?? f.last!, { pick: { fact: f } }) });
    // beneath the ground: the Earth cut open (the layer turned on, its card opened; the time stays)
    out.push({ kind: 'inside', label: 'Beneath the ground', sub: 'the Earth cut open: crust, plates, mantle and core', keys: 'inside layers crust mantle core inner outer moho plates earth centre center earthquake',
      go: () => findRef.current.inside() });
    // the moment in words and figures, and the reader's own line at it (the time stays)
    out.push({ kind: 'moment', label: 'The Earth, then', sub: 'this moment in words and figures', keys: 'now climate temperature warmth warm cold ice sea level seas summary', go: () => findRef.current.then() });
    out.push({ kind: 'moment', label: 'Your ancestor, then', sub: 'your own line at this moment, first in the life list', keys: 'ancestors family line me you human', go: () => findRef.current.you() });
    if (life) for (const x of life) out.push({ kind: 'animal', label: x.n, word: x.g === 'plant' || x.g === 'micro' ? '' : undefined, sub: (GROUP[x.g] ? GROUP[x.g] + ' · ' : '') + span(x.t[0], x.t[1]), keys: [x.nick, x.tx].filter(Boolean).join(' '),
      pic: x.p ? silUrl(x.p[0]) : undefined, go: () => { const r = alive(x, tNow.current) ? tNow.current : lifeT(x); api.current?.aim({ t: r, life: x }); findRef.current.openLife(x); } });
    // who ate whom: one food web a period (fetched when the box opens)
    if (webs) for (const w of webs) out.push({ kind: 'period', word: 'Food web', less: 30, label: 'Who ate whom: ' + w.title, sub: w.period + ' · ' + w.where,
      keys: 'food web chain eat ate eaten prey hunter predator meal ' + w.period + ' ' + w.nodes.map(n => n.n).join(' '), go: () => findRef.current.web(w) });
    if (hist) {
      for (const e of hist.empires) out.push({ kind: 'empire', label: e.name, sub: `${fmtYear(e.from)} to ${fmtYear(e.to)}`, keys: e.where, color: e.color,
        go: () => goRef.current(Math.min(HIST_T, tOfYear(e.peak)), { text: e.name, pick: { empire: e } }, 'empires') });
      for (const b of hist.beliefs) out.push({ kind: 'belief', label: b.name, sub: `began ${b.year < -3700 ? 'before writing' : fmtYear(b.year)}${b.where ? ', ' + b.where : ''}`, keys: b.where,
        go: () => goRef.current(Math.min(HIST_T, tOfYear(Math.max(b.year, -3700) + (b.spread.length ? Math.min(400, (b.spread[b.spread.length - 1][0] - b.year) * 0.5) : 0))), { text: b.name, pick: { belief: b } }, 'beliefs') });
    }
    return out; }, [findStart, life, hist, webs]);
  const banner = t > 1800 ? (t > 4430 ? ['No map exists this far back', 'The young Earth’s surface may have been molten; there was liquid water by 4.4 billion years ago.']
    // (the line under the period says no one knows where the land was: the words on the Earth say what is drawn instead, and from when a map exists)
    : ['The globe shows only the sea', 'The oldest map of the continents begins 1.8 billion years ago.']) : null;
  useEffect(() => { if (!playRef.current.on) api.current?.show(t, liveRef.current); try { history.replaceState(null, '', '#/globe3d/' + t); } catch { /* the address is a convenience */ } }, [t]);
  useEffect(() => {                                     // a new address typed or followed (not the globe's own, which replaces it quietly)
    const f = () => { const m = location.hash.match(/^#\/globe3d\/([\d.]+)/); if (m) { const v = Math.min(T_MAX, +m[1]); liveRef.current = false; if (playRef.current.on) togglePlayRef.current(); setT(v);
      const S = readShare(location.hash); if (S.view || S.town || S.open || S.sure) { shared.current = S; setShareTick(k => k + 1); } } };   // (a shared link opened in a tab already here)
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  // (the moments were listed beside the title on a tall wide screen until 17 Dec 2026: they repeated the marks on the bar and the first offers of
  //  “Take me to…”, which still holds them; the line under the period says the moment instead)
  const sliceWords = (s0: number) => s0 < 3 ? 'the last 2.5 million years' : `rocks ${Math.max(0, s0 - 2.5)}–${s0 + 2.5} million years old`;
  const per = periodAt(t);
  const fossOn = layers.fossils || sure > 1, rockOn = layers.rocks || sure > 1;   // (the lens draws what was found, whatever the switches)
  const lensOnly = sure > 1 && !(layers.plates || layers.motion || layers.fossils || layers.rocks);   // (a legend only the lens asked for: a phone leaves it out)

  // a card is open: on a phone it takes the time panel's place at the bottom (the time panel steps aside), so the globe is covered no more
  // than before; on a wide screen the globe moves over, out from under it
  // (another card opening closes the inside card; the cut stays open while its layer is on)
  useEffect(() => { if (lv.length || pick || info || townAsk || thenOpen || about) setInsideOpen(false); }, [lv.length, pick, info, townAsk, thenOpen, about]);
  useEffect(() => { if (layers.inside) { setInsideOpen(true); setInfo(null); setPick(null); setLv([]); setThenOpen(false); setTownAsk(false); } else { setInsideOpen(false); setInsideSel(null); } }, [layers.inside]);
  // (before the paint, so the layer picked out on the cut and in the card change in the same frame)
  useLayoutEffect(() => { api.current?.inside(stretch, insideOpen ? insideSel : null); }, [stretch, insideSel, insideOpen, status]);
  onInsideDataRef.current = setInsideData;
  useEffect(() => { setInsideHere(null); }, [t, layers.inside]);   // (the point tapped belongs to its moment)
  onInsideRef.current = (id, here) => { setInsideSel(id); setInsideHere(here); setInsideOpen(true); setPick(null); setLv([]); setThenOpen(false); setTownAsk(false); setAbout(false); };
  useEffect(() => { if (lv.length || pick || info || townAsk) setThenOpen(false); }, [lv.length, pick, info, townAsk]);   // (one card at a time)
  // a card whose words run on below its lower edge says so with a fade there (styles.css, .g3-info[data-more], .g3-how[data-more]); none once it is read to its end
  const rightRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const R = rightRef.current; if (!R) return; let af = 0;
    const upd = () => { af = 0; for (const c of R.querySelectorAll<HTMLElement>('.g3-info, .g3-how')) { const more = c.scrollHeight - c.scrollTop - c.clientHeight > 8;
      if ((c.dataset.more === '1') !== more) { if (more) c.dataset.more = '1'; else delete c.dataset.more; } } };
    const ask = () => { if (!af) af = requestAnimationFrame(upd); };
    const mo = new MutationObserver(ask), ro = new ResizeObserver(ask); mo.observe(R, { childList: true, subtree: true, characterData: true }); ro.observe(R);
    R.addEventListener('scroll', ask, { capture: true, passive: true }); addEventListener('resize', ask); ask();
    return () => { mo.disconnect(); ro.disconnect(); R.removeEventListener('scroll', ask, { capture: true }); removeEventListener('resize', ask); if (af) cancelAnimationFrame(af); }; }, []);
  const laySheet = layOpen && laySheetNow(), otherCard = !!(lv.length || pick || info || townAsk || thenOpen || about || (insideOpen && layers.inside));
  useEffect(() => { if (otherCard && laySheetNow()) setLayOpen(false); }, [otherCard]);   // (one sheet at a time at a phone's foot)
  const carded = otherCard || laySheet;
  useEffect(() => { if (!carded) setSheetUp(false); api.current?.panel(carded); }, [carded, lv, pick, info, fresh]);   // (the globe moves out from under a card; again when the opener goes)
  // “The Earth, then”: the line under the period follows the time as it moves (it needs only the curve, the sea level and the ice tables); the card
  // is of the moment built, with the share of the continents under the sea that the build worked out, and the town where its ground lay then
  const lede = useMemo(() => eng ? ledeOf(thenIn(eng, t, null)) : '', [eng, t]);
  const thenI = useMemo(() => eng && clim ? thenIn(eng, clim.t, clim.share) : null, [eng, clim]);
  const townNow = useMemo(() => eng && clim && townCard && Math.abs(townCard.t - clim.t) < 1e-9 ? townSay(townCard, eng.underIce) : null, [eng, clim, townCard]);
  if (noGL) return <div className="g3 g3-nogl"><div className="g3-nogl-card">
    <span className="g3-kicker">Before Us · the living globe</span>
    <h1>This browser cannot draw the living globe</h1>
    <p>The globe is drawn with WebGL 2, which is turned off or missing here. The same evidence is drawn in the other views.</p>
    <p className="g3-views"><a className="g3-back" href={CLASSIC}>Classic view</a><a className="g3-back" href={'#/at/' + t}>The drawn globe</a></p></div></div>;
  // the Layers panel: the main switches, then the rest under “More layers” (the ones of the moment first: in recorded history its empires and cities,
  // before it the rocks). A popover above its button on a wide screen; on a phone a sheet in the time panel's place (laySheet), the Earth whole above it
  const layOn = LAYER_WORDS.filter(([k]) => layers[k]).length;
  const layPanel = () => { const row = ([k, w, note]: [keyof Layers, string, string]) => <div key={k} className="g3-layer">
      <button aria-pressed={layers[k]} aria-label={w} onClick={() => setLayers(l => ({ ...l, [k]: !l[k] }))}><i className="tg" /><span><b>{w}</b><small>{note}</small></span></button>
      <Q id={LAYER_HOW[k]} onOpen={(id, said) => { setLayOpen(false); openHow(id, said); }} label={w} /></div>;
    const hist = (k: keyof Layers) => ['empires', 'cities', 'beliefs', 'routes', 'works'].includes(k);
    const more = LAYER_WORDS.filter(([k]) => !LAYER_MAIN.has(k)).sort((a, b) => +(hist(a[0]) !== t <= HIST_T) - +(hist(b[0]) !== t <= HIST_T)), moreOn = more.filter(([k]) => layers[k]).length;
    return <div className="g3-layers" id="g3-layers" role="group" aria-label="Layers">{LAYER_WORDS.filter(([k]) => LAYER_MAIN.has(k)).map(row)}
      <button className="g3-laymore" aria-expanded={layMore} onClick={() => setLayMore(m => !m)}>{layMore ? 'Fewer layers' : <>More layers <small>{more.map(([, w]) => w.toLowerCase()).slice(0, 3).join(', ')}…{moreOn ? ` · ${moreOn} of these ${moreOn === 1 ? 'is' : 'are'} on` : ''}</small></>}</button>
      {layMore && more.map(row)}
      {/* (a faith's ring, a route and a great work are drawn only where they can be named: said here, so a switch that is on never shows nothing unexplained) */}
      {layMore && t <= HIST_T && <p className="g3-laynote">Faiths, trade routes and great works are drawn once the Earth is big enough on your screen to name them: come closer to see them.</p>}</div>; };
  return <div className={'g3' + (carded ? ' carded' : '') + (carded && sheetUp ? ' sheet-up' : '') + (findOpen ? ' finding' : '') + (fresh ? ' fresh' : '') + (diving ? ' diving' : '')}>
    <div ref={host} className="g3-host" />
    <header className="g3-head">
      <nav className="g3-views" aria-label="Other views"><button className="g3-findbtn" onClick={() => setFindOpen(true)} aria-label="Take me to… (an animal, a town, a time)" aria-expanded={findOpen}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4.5 4.5" /></svg><span>Take me to…</span></button></nav>
      <div className="g3-when"><span className="g3-kicker">Before Us<span className="g3-kick2"> · the living globe</span></span>
        <div className="g3-titlerow"><h1>{timeWords(t)}</h1><button className="g3-share" onClick={share} aria-label="Share this moment: a link to this time, this view and the card that is open" title="Share this moment">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5v10M6 6l4-4 4 4" /><path d="M4.5 10v6.5h11V10" /></svg></button></div>{per && <div className="g3-per" style={{ color: per.color }}>{per.name}{t > 0 && t <= HIST_T ? ' · ' + fmtYear(yearOf(t)) : ''}</div>}
        {/* the moment in a line (GlobeThen.tsx): the land, its warmth, the ice the map draws, the eruption or impact; a tap opens “The Earth, then” */}
        <div className={'g3-ledebox' + (thenOpen ? ' said' : '')}>{lede && (() => { const cut = lede.lastIndexOf(' '), now = t <= 0.00001;
          // (the last word and the arrow after it never part: the arrow is the word's own ::after, so the line's text is the lede and nothing else)
          return <button className="g3-lede" aria-expanded={thenOpen} onClick={() => thenOpen ? setThenOpen(false) : openThen()}
            aria-label={lede + (now ? ' Open The Earth, now: today in words and figures.' : ' Open The Earth, then: this moment in words and figures.')}
            title={now ? 'The Earth, now: today in words and figures' : 'The Earth, then: this moment in words and figures'}>
            <span className="g3-lede-t">{lede.slice(0, cut + 1)}<span className="g3-lede-e">{lede.slice(cut + 1)}</span></span></button>; })()}</div></div>
          {/* (in the header: on a phone it sits just under the title's block, whatever its height) */}
      <button className="g3-compass" ref={compassRef} onClick={() => api.current?.compass()} aria-label="North is up" title="North is up">
      <svg viewBox="0 0 40 40" aria-hidden="true"><path className="ring" d="M27.4 5.3A16.5 16.5 0 1 1 12.6 5.3" /><text x="20" y="11.6">N</text>
        <path className="nn" d="M20 14.2l3 6.6h-6z" /><path className="ns" d="M20 29l3-8.2h-6z" /><circle className="hub" cx="20" cy="20.8" r="1.3" /></svg>
      </button>
    </header>
    {findOpen && <GlobeFind items={findItems} start={findStart} onClose={() => setFindOpen(false)} />}
    {status && <div className="g3-status">{status}</div>}
    {shareMsg && <div className="g3-toast" role="status">{shareMsg}</div>}
    {banner && <div className="g3-banner" role="note"><b>{banner[0]}</b><span>{banner[1]}</span></div>}
    {/* a first visit's words, above the time panel: what this is, and what to try first; gone at the first touch, key or wheel */}
    <div className="g3-hint" role="note" aria-hidden={!fresh}><span className="g3-intro">{INTRO}</span><span className="g3-try">{t <= 0.00001 ? HINT_NOW : HINT}</span></div>
    {over && <a className="g3-over" href={'#/diorama/' + over.id + '/at/' + t}><span>You are over {over.title.replace(/^Life at /, '')}.</span> <b>See it {seen(over)} →</b></a>}
    <nav className="g3-time">{playing && <Speed rate={rate} rates={[0.25, 0.5, 1, 2, 4]} real="Usual speed" onRate={r => { playRef.current.rate = r; setRate(r); }} />}
      <SceneRow t={t} onGo={id => { const P = PLACES.find(q => q.id === id); if (!P) return false; sceneRef.current(P); return true; }} />
      {sureOpen && <SurePanel v={sure} onChange={setSure} onClose={closeSure} phone={typeof innerWidth !== 'undefined' && innerWidth < 600}
        help={<Q id="sure" onOpen={openHow} label="How sure are we?" />}
        words={sureWords(sure, { t, deep: !!stats?.deep, today: t <= 0.0001, iceAge: t >= 0.01 && t <= 2.6, finds: stats && !stats.deep ? stats.finds : null,
          rocks: rockN ? rockN.n.reduce((a, b) => a + b, 0) : null, life: lifeNow, inside: layers.inside })}
        marks={sure > 1 && stats && !stats.deep ? <><span><i className="sw fo" />a fossil find: blue in the sea, green at the shore, gold on land</span>{ROCK_KINDS.map((r, k) => <span key={k}><RockGlyph k={k} />{r.name}</span>)}</> : null} />}
      {(() => { const play = <button className="g3-play" onClick={togglePlay} aria-pressed={playing} aria-label={playing ? 'Pause the plates' : 'Watch the plates move, towards today'}>{playing ? '❚❚' : '▶'}</button>;
        const help = <Q id="bar" onOpen={openHow} label={bar === 'ruler' ? 'The zooming dial' : 'The timeline bar'} />;
        return bar === 'ruler' ? <TimeDial t={t} onScrub={onScrub} marks={dialMarks} lead={play} swap={<><button className="g3-swap" onClick={() => chooseBar('scrub')}
            title="All of time on one bar, dragged like a video">Timeline bar</button>{help}</>} />
          : <TimeScrub t={t} onScrub={onScrub} marks={dialMarks} lead={play} help={help} truth={truth} onTruth={chooseTruth} />; })()}
      <div className="g3-row"><button className="g3-findbtn g3-inrow g3-tool" onClick={() => setFindOpen(true)} aria-label="Take me to… (an animal, a town, a time)"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4.5 4.5" /></svg><span className="g3-lab">Find</span></button>
        <div className="g3-laywrap" ref={layRef}>
        <button className="g3-laybtn g3-tool" aria-expanded={layOpen} aria-controls="g3-layers" onClick={() => setLayOpen(o => !o)} aria-label={'Layers: ' + layOn + ' of ' + LAYER_WORDS.length + ' shown'} title={layOn + ' of the ' + LAYER_WORDS.length + ' layers are shown'}><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3l7 3.6-7 3.6-7-3.6z" /><path d="M3 10.2l7 3.6 7-3.6" /><path d="M3 13.8l7 3.6 7-3.6" /></svg><span className="g3-lab">Layers</span><b className="g3-ct">{layOn}</b></button>
        {layOpen && !laySheet && layPanel()}</div>
      <button onClick={() => { setPick(null); setInfo(null); setLv(v => v.length && v[0].k === 'list' ? [] : [{ k: 'list' }]); }} aria-expanded={!!lv.length && lv[0].k === 'list'} className="g3-lifebtn g3-tool"
        aria-label={'Life ' + (t <= 0.00001 ? 'today' : 'then') + (lifeNow != null ? ': ' + lifeNow + ' of this atlas’s animals and plants ' + (t <= 0.00001 ? 'are alive today' : 'lived at this moment') : '')}
        title={lifeNow != null ? lifeNow + ' of this atlas’s animals and plants ' + (t <= 0.00001 ? 'are alive today' : 'lived at this moment') : undefined}>
        <svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 15.5c0-6 4-10 11-11-.3 7-4.5 11-11 11z" /><path d="M4.5 15.5l6-6" /></svg><span className="g3-lab"><span className="g3-long">Life then</span><span className="g3-short">Life</span></span>{lifeNow != null && <b className="g3-ct">{lifeNow}</b>}</button>
      <button className="g3-surebtn g3-tool" onClick={() => sureOpen ? closeSure() : (setSureOpen(true), setLayOpen(false))} aria-expanded={sureOpen} title="How much of this globe was found, how much worked out from clues, and how much is painted">
        <svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 3a7 7 0 0 1 0 14z" /></svg><span className="g3-lab"><span className="g3-long">How sure are we?</span><span className="g3-short">How sure</span></span></button>
      <button className="g3-townbtn g3-tool" onClick={() => setTownAsk(a => !a)} aria-expanded={townAsk}><i className="ic" /><span className="g3-lab">{town ? town.name : <><span className="g3-long">Where was my town?</span><span className="g3-short">My town</span></>}</span></button>
      <button className="g3-about g3-tool" onClick={() => setAbout(a => a === true ? false : true)} aria-expanded={about === true} aria-label="How this globe is made"><svg className="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5c2.6-.6 5-.3 7 1.2v10.5c-2-1.5-4.4-1.8-7-1.2z" /><path d="M17 4.5c-2.6-.6-5-.3-7 1.2v10.5c2-1.5 4.4-1.8 7-1.2z" /></svg><span className="g3-lab"><span className="g3-long">How this globe is made</span><span className="g3-short">About</span></span></button></div>
    </nav>
    <div ref={rightRef} className={'g3-right' + (about && about !== true ? ' howing' : '')}>
    {carded && <button className="g3-grip" onClick={() => setSheetUp(u => !u)} aria-expanded={sheetUp} aria-label={sheetUp ? 'Lower the card' : 'Raise the card'}><i /></button>}
    {laySheet && <aside className="g3-info g3-laysheet" aria-label="Layers: what the globe shows">
      <button className="x" onClick={() => setLayOpen(false)} aria-label="Close">✕</button>
      <h2>Layers: what the globe shows</h2>
      <p className="g3-layon">{layOn} of the {LAYER_WORDS.length} {layOn === 1 ? 'is' : 'are'} on. Switch one and watch the Earth above.</p>
      {layPanel()}</aside>}
    {top && top.k === 'list' && <LifeList t={t} all={life} onPick={x => openLife(x)} onClose={() => setLv([])} help={<Q id="life" onOpen={openHow} />}
      lead={<YouRow t={t} life={life} onOpen={x => openLife(x, true, true)} help={<Q id="you" onOpen={openHow} />} />} />}
    {top && top.k === 'card' && (() => { const tr = life && trees ? treeOf(top.x, trees, life) : null;
      return <LifeCard x={top.x} t={t} onClose={() => setLv([])} onBack={lv.length > 1 ? () => setLv(v => v.slice(0, -1)) : toPlace(top.x.id)}
        backWord={toPlace(top.x.id) ? 'Back to the place' : undefined}
        onPlace={i => { const keep = lv, at = api.current ? api.current.place(top.x, i) : null; if (at) setBack({ k: 'life', lv: keep, at }); }}
        tree={tr} range={ranges ? ranges[top.x.id] || null : undefined} rangeKm={RANGE_KM} onTree={tr ? () => setLv(v => [...v, { k: 'tree', id: tr[0].id, sel: top.x.id }]) : undefined}
        onBranch={path => setLv(v => [...v, { k: 'branch', path }])} onSite={i => api.current?.site(top.x, i)}
        help={<Q id="beside" onOpen={openHow} />}
        you={<YouNote x={top.x} t={t} onTime={() => goTo(lifeT(top.x))} help={<Q id="you" onOpen={openHow} />} />}
        {...(() => { const X = top.x, here = alive(X, t), mv = api.current ? api.current.moved(X, here ? t : lifeT(X)) : null, say = mv ? movedWords(X, mv, here) : null;
          // (a site's place then is said only where the plates have moved it: 2° of latitude or more)
          const then = mv ? mv.then.map((p, i) => p && Math.abs(p[0] - X.s[i][0]) >= 2 ? (here ? 'at this moment ' : 'in its time ') + latWord(p[0]) : null) : null;
          return { world: <><Alongside x={X} data={together} all={life} onPick={o => openLife(o, true, false, true)} help={<Q id="together" onOpen={openHow} />} />
              <Meals x={X} webs={webs} all={life} onPick={o => openLife(o, true, false, true)} onWeb={id => setLv(v => [...v, { k: 'web', id, sel: X.id }])} help={<Q id="together" onOpen={openHow} />} /></>,
            siteThen: then, moved: say || (then && then.some(Boolean)) ? <p className="g3-note lf-moved">{say ? say + ' ' : ''}Where a site lay then is the plate model’s answer.<Q id="together" onOpen={openHow} /></p> : undefined }; })()} />; })()}
    {top && top.k === 'web' && life && webs && webs.some(w => w.id === top.id) && <WebView key={top.id} web={webs.find(w => w.id === top.id)!} webs={webs} all={life} t={t} sel={top.sel}
      onWeb={id => setLv(v => [...v.slice(0, -1), { k: 'web', id, sel: top.sel }])} onPick={x => openLife(x)} onTime={v => goTo(v)}
      onBack={lv.length > 1 ? () => setLv(v => v.slice(0, -1)) : toPlace(top.id)} backWord={toPlace(top.id) ? 'Back to the place' : undefined} onClose={() => setLv([])} help={<Q id="together" onOpen={openHow} />} />}
    {top && top.k === 'tree' && life && trees && trees.some(k => k.id === top.id) && <TreeView key={top.id} tree={trees.find(k => k.id === top.id)!} trees={trees} all={life} t={t} sel={top.sel}
      onTree={id => setLv(v => [...v.slice(0, -1), { k: 'tree', id, sel: top.sel }])} onPick={x => openLife(x)}
      onBack={lv.length > 1 ? () => setLv(v => v.slice(0, -1)) : undefined} onClose={() => setLv([])} />}
    {top && top.k === 'branch' && life && <Branch path={top.path} all={life} t={t} sel={lv.slice().reverse().find(v => v.k === 'card') && (lv.slice().reverse().find(v => v.k === 'card') as { x: Life }).x.id}
      onPick={x => openLife(x)} onBranch={path => setLv(v => [...v.slice(0, -1), { k: 'branch', path }])} onBack={lv.length > 1 ? () => setLv(v => v.slice(0, -1)) : undefined} onClose={() => setLv([])} />}
    {stats && stats.deep && (layers.plates || layers.motion || fossOn || rockOn) && <div className={'g3-legend' + (lensOnly ? ' bylens' : '')}><p>Before 540 million years ago this globe has only the plate model’s land: no plate blocks, motion, fossil finds or climate rocks are drawn.</p></div>}
    {stats && !stats.deep && (layers.plates || layers.motion || fossOn || rockOn) && <div className={'g3-legend' + (lensOnly ? ' bylens' : '')}>
        {layers.plates && <p><Q id="plates" onOpen={openHow} /><i className="sw pl" />{stats.plates} blocks of the plate model carry the land and the seas near it; a bright seam where two meet.</p>}
        {layers.motion && <p><Q id="plates" onOpen={openHow} /><i className="sw mo" />Where the plates were heading over the next million years; the fastest here {stats.fastest.toFixed(1)} cm a year.</p>}
        {fossOn && <p><Q id="plates" onOpen={openHow} /><i className="sw fo" />{stats.finds == null ? 'Gathering the finds…' : stats.finds ? `${stats.finds.toLocaleString('en')} fossil finds in ${sliceWords(stats.slice)}, where they lay then: blue in the sea, green at the shore, gold on land (Paleobiology Database).` : `No finds in ${sliceWords(stats.slice)} in this record.`}</p>}
        {rockOn && <p className="lg-rocks"><Q id="rocks" onOpen={openHow} />{!rockN ? 'Gathering the climate rocks…' : rockN.n.some(Boolean) ? <>Rocks that form in only one kind of climate, dated to this time, where they lay then:
          {ROCK_KINDS.map((r, k) => rockN.n[k] ? <span key={k}><RockGlyph k={k} />{r.name} {rockN.n[k]}</span> : null)}
          {rockN.src && <a href={'https://doi.org/' + rockN.src.d} target="_blank" rel="noopener">{rockN.src.a.split(',')[0]}, Chen &amp; Scotese {rockN.src.y}</a>}</> : 'No climate rocks of this age are mapped.'}</p>}
    </div>}
    {about && <aside className={'g3-card g3-how' + (about === true ? '' : ' part')} aria-live="polite">
      <button className="x" onClick={() => setAbout(false)} aria-label="Close">✕</button>
      {about === true ? <><h2>How this globe is made</h2>
        <HowWords c={HOW} />
        {ms != null && <p className="g3-note">This moment took {ms} ms to gather.</p>}</>
      : <><span className="g3-kicker">How this globe is made</span><h2>{HOW_TITLE[about]}</h2>
        {asked && <p className="g3-asked">This explains: <q>{asked}</q></p>}
        {about === 'bar' && <p className="g3-howbtns">{bar === 'ruler' ? <button onClick={() => { chooseBar('scrub'); setAbout(false); }}>Use the timeline bar</button>
          : <><button aria-pressed={truth} onClick={() => { chooseTruth(!truth); setAbout(false); }}>{truth ? 'Back to the stretched bar' : 'True scale'}</button>
            <button onClick={() => { chooseBar('ruler'); setAbout(false); }}>The zooming dial</button></>}</p>}
        <HowWords c={HOW} only={about} />
        <p className="src"><button className="link" onClick={() => setAbout(true)}>All of how this globe is made →</button></p></>}
    </aside>}
    {townAsk && <aside className="g3-info g3-town">
      <button className="x" onClick={() => setTownAsk(false)} aria-label="Close">✕</button>
      <h2>Where was my town?<Q id="town" onOpen={openHow} /></h2>
      <p>Choose a town, and see where its ground lay at this moment and how far its plate has carried it since.</p>
      <input list="g3-towns" placeholder="Type a town…" aria-label="A town" autoFocus onChange={e => townFrom(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') townFrom((e.target as HTMLInputElement).value); }} />
      <datalist id="g3-towns">{GLOBE.towns.map(([n]) => <option key={n} value={n} />)}</datalist>
      {'geolocation' in navigator && <p><button className="g3-here" onClick={askHere} disabled={locAsk === 'asking'}>{locAsk === 'asking' ? 'Finding where you are…' : 'Use where I am'}</button>
        {locAsk === 'no' && <span className="g3-note"> Your browser did not share where you are; type a town instead.</span>}</p>}
      <p className="src">Or tap any place on the globe and follow its ground. Where you are stays on this device.{town && <> <button className="link" onClick={() => chooseTown(null)}>Take the pin away</button></>}</p>
    </aside>}
    {pick && 'town' in pick && townCard && <aside className="g3-info g3-pick g3-towncard" aria-live="polite">
      <button className="x" onClick={() => setPick(null)} aria-label="Close">✕</button>
      <h2>{townCard.name}, {timeWords(townCard.t).replace(/^Today$/, 'today')}<Q id="town" onOpen={openHow} /></h2>
      {townCard.t < 0.5 ? <p>Pick a time to see where this ground lay, and how far its plate has carried it since.</p> : <dl>
        <dt>Where it lay</dt><dd>{townCard.then ? <>{deg(townCard.then[0], 'N', 'S')}, {deg(townCard.then[1], 'E', 'W')}</> : 'Not known'}<small>Today at {deg(townCard.today[0], 'N', 'S')}, {deg(townCard.today[1], 'E', 'W')}</small></dd>
        <dt>The ground</dt><dd>{townCard.ground}<small>Elevation maps, Scotese &amp; Wright 2018</small></dd>
        <dt>Since then</dt><dd>The plate has carried it about {townCard.km.toLocaleString('en')} km to where it is now<small>Plate model, Merdith et al. 2021: its place every million years, added up</small></dd>
      </dl>}
    </aside>}
    {pick && !('town' in pick) && <aside className="g3-info g3-pick" aria-live="polite">
      <button className="x" onClick={() => setPick(null)} aria-label="Close">✕</button>
      {'place' in pick ? (siteById(pick.place.id)) ? <SiteStory key={pick.place.id} site={siteById(pick.place.id)!} life={life} onWeb={onSiteWeb} onPainting={() => stepIn(pick.place)}
          onPick={x => { const keep = pick; openLife(x, false, true); setBack({ k: 'site', pick: keep, id: x.id }); }} onMeasure={() => { const P = pick.place; setPick(null); setHowAt(P.id); api.current?.placeToday(P.at[0], P.at[1]); }} /> : <>
        {pick.place.img && <a href={pick.place.href} className="pic"><img src={cardOf(pick.place.img)} alt="" decoding="async" /></a>}
        <h2>{pick.place.title}</h2>
        <p className="when">{timeWords(pick.place.t)}{pick.place.where ? ' · ' + pick.place.where : ''}</p>
        <p>{pick.place.text}</p>
        <a className="go" href={pick.place.href} onClick={e => { if (stepIn(pick.place)) e.preventDefault(); }}>{pick.place.href.startsWith('#/site') ? 'Step into it →' : 'See the painting →'}</a>
        {/* the same place from the sky, drawn in code with its animals moving (Diorama.tsx); its Back returns to this moment */}
        {pick.place.dio && <a className="go g3-dio" href={'#/diorama/' + pick.place.id + '/at/' + t}>See it {seen(pick.place)} →</a>}
      </> : 'empire' in pick ? (() => { const e = pick.empire, now = t <= HIST_T ? stageAt(e, yearOf(t)) : null; return <>
        <h2><i className="g3-sw" style={{ background: e.color }} />{e.name}</h2>
        <p className="when">{e.kind} · {fmtYear(e.from)} to {e.to >= NOW_YEAR ? 'today' : fmtYear(e.to)}</p>
        <p>{e.story}</p>
        <dl><dt>At its height</dt><dd>About {fmtYear(e.peak)}{e.area ? `, about ${e.area} million km²` : ''}</dd><dt>Chief city</dt><dd>{e.cap[2]}</dd><dt>Where</dt><dd>{e.where}</dd></dl>
        {e.staged && <div className="g3-stages"><h3>How its borders moved</h3><ul>{e.stages.map(st => <li key={st.year} className={st === now ? 'on' : ''}>
          <button className="link" onClick={() => { if (playing) togglePlay(); liveRef.current = false; setT(roundT(tOfYear(st.year))); }}>{fmtYear(st.year)}</button> {st.note}</li>)}</ul></div>}
        {e.legacy && <p><b>What it left us.</b> {e.legacy}</p>}
        {e.debate && <p><b>Still argued.</b> {e.debate}</p>}
        <p className="src">On the globe: {e.staged ? 'the shaded land is a rough sketch of what it held at each of the dates above. The border jumps from one sketch to the next: nobody surveyed it, and it is not drawn moving in between.'
          : e.stages.length ? `the shaded land is a rough sketch of its greatest reach, about ${fmtYear(e.peak)}. Real borders were fuzzy and kept moving; it was smaller before and after.`
          : 'its lands were scattered across the oceans, so only its name is shown, at its chief city.'}</p>
        <p className="src">{e.papers.length ? <>How we know: {cite(e.papers)}.</> : 'No paper about it has been checked for this atlas yet.'}</p>
      </>; })() : 'belief' in pick ? (() => { const b = pick.belief, y = yearOf(t), all = hist?.beliefs || [], fam = hist?.families.find(f => f.id === b.fam);
        const grew = b.grew.map(id => all.find(x => x.id === id)).filter((x): x is Belief => !!x), kids = all.filter(x => x.grew.includes(b.id)), kin = all.filter(x => x !== b && x.fam === b.fam);
        const toYear = (yr: number) => { if (playing) togglePlay(); liveRef.current = false; setT(roundT(Math.min(HIST_T, tOfYear(yr)))); };
        // another belief: its card, and the globe moved to its beginning (a little after, so its first travels show) unless it is already here
        const open = (x: Belief) => { setPick({ belief: x }); if (!(t <= HIST_T && belNow(x, y))) toYear(Math.max(x.year, -3700) + (x.spread.length ? Math.min(400, (x.spread[x.spread.length - 1][0] - x.year) * 0.5) : 0)); };
        const links = (xs: Belief[]) => xs.map((x, i) => <span key={x.id}>{i ? ', ' : ''}<button className="link" onClick={() => open(x)}>{x.name}</button></span>);
        return <>
        <h2><i className="g3-sw bel" />{b.name}</h2>
        <p className="when">{fam ? fam.name + ' · ' : ''}{b.when}</p>
        <p>{b.idea}</p>
        <dl><dt>Where it began</dt><dd>{b.origin ? b.origin[2] : b.where}</dd><dt>Who</dt><dd>{b.who}</dd></dl>
        {b.spread.length > 0 && <div className="g3-stages"><h3>How it travelled</h3><ul>{b.spread.map((sp, i) => <li key={i} className={sp[0] <= y && belNow(b, y) ? 'on' : ''}>
          <button className="link" onClick={() => toYear(sp[0])}>{fmtYear(sp[0])}</button> {sp[3]}</li>)}</ul></div>}
        {b.today && <p><b>Today.</b> {b.today}</p>}
        {b.know && <p><b>The evidence.</b> {b.know}</p>}
        {b.debate && <p><b>Still argued.</b> {b.debate}</p>}
        {grew.length > 0 && <p><b>Grew out of</b> {links(grew)}.</p>}
        {kids.length > 0 && <p><b>Later traditions that drew on it:</b> {links(kids)}.</p>}
        {kin.length > 0 && <p><b>{fam ? fam.name : 'Same family'}:</b> {links(kin)}.</p>}
        <p className="src">On the globe: where it began, and a dashed line to each place it had reached by the year shown. The years are when it arrived, roughly;
          beliefs travel with people, and many places are left out.</p>
        <p className="src">{b.papers.length ? <>How we know: {cite(b.papers)}.</> : 'No paper about it has been checked for this atlas yet.'}</p>
      </>; })() : 'route' in pick ? (() => { const r = pick.route; return <>
        <h2><i className="g3-sw" style={{ background: r.color }} />{r.name}</h2>
        <p className="when">A trade route · {fmtYear(r.from)} to {r.to >= NOW_YEAR ? 'today' : fmtYear(r.to)}</p>
        <p>{r.story}</p>
        <dl><dt>It carried</dt><dd>{r.goods}</dd></dl>
        {r.legacy && <p><b>What it changed.</b> {r.legacy}</p>}
        {r.know && <p><b>The evidence.</b> {r.know}</p>}
        {r.debate && <p><b>Still argued.</b> {r.debate}</p>}
        <p className="src">On the globe: the line joins its main stops with straight hops. Real caravans and ships wandered, and there were many side routes.</p>
        <p className="src">{r.papers.length ? <>How we know: {cite(r.papers)}.</> : 'No paper about it has been checked for this atlas yet.'}</p>
      </>; })() : 'work' in pick ? (() => { const w = pick.work; return <>
        <h2><i className="g3-sw work" />{w.name}</h2>
        <p className="when">{w.done > w.year ? <>Built from {fmtYear(w.year)} to {w.done >= NOW_YEAR ? 'today, and still growing' : fmtYear(w.done)}</> : <>Built about {fmtYear(w.year)}</>}{w.end != null ? ' · lost by about ' + fmtYear(w.end) : ''}</p>
        <p>{w.story}</p>
        <dl><dt>Where</dt><dd>{w.where}</dd><dt>Who</dt><dd>{w.who}</dd></dl>
        {w.wrong && <p><b>What people get wrong.</b> {w.wrong}</p>}
        {w.left && <p><b>Who gets left out.</b> {w.left}</p>}
        {w.legacy && <p><b>What it left us.</b> {w.legacy}</p>}
        {w.know && <p><b>The evidence.</b> {w.know}</p>}
        {w.debate && <p><b>Still argued.</b> {w.debate}</p>}
        {w.paths && <p className="src">On the globe: {w.line === 'wall' ? 'the wall' : 'the road'} is sketched through its main points; its real course bends with the land.</p>}
        <p className="src">{w.papers.length ? <>How we know: {cite(w.papers)}.</> : 'No paper about it has been checked for this atlas yet.'}</p>
      </>; })() : 'city' in pick ? (() => { const k = pick.city, differ = k.hi > k.lo * 1.15; return <>
        <h2><i className="g3-sw city" />{k.name}</h2>
        <p className="when">A great city{k.today ? ', today ' + k.today : ''} · {fmtYear(k.year)}</p>
        <p>About {differ ? peopleWords(k.lo) + ' to ' + peopleWords(k.hi) : peopleWords(k.pop)} people {k.at != null && k.at !== k.year ? 'in the count for ' + fmtYear(k.at) : 'in ' + fmtYear(k.year)}{differ ? ' (the two estimates differ)' : ''}:
          the {k.rank === 1 ? 'biggest city' : ordinal(k.rank) + ' biggest'} in these records then. At its biggest in them, about {peopleWords(k.peak[1] * 1000)} in {fmtYear(k.peak[0])}.</p>
        <p className="src">{k.sure === 1 ? '' : k.sure === 2 ? 'Its place is fairly sure. ' : 'Its place is not sure. '}Counts by the historians Tertius Chandler and George Modelski, gathered from old records of
          many kinds; many are rough. These records hold far fewer cities in the Americas and Africa than in Europe and Asia: where few numbers were written down, many great places are missing.</p>
        <p className="src">How we know: {cite(k.papers)}.</p>
      </>; })() : 'fact' in pick ? (() => { const f = pick.fact; return <>
        <h2>{f.name}</h2>
        <p className="when">{f.first != null ? 'First known ' + timeWords(f.first).replace(/^About /, 'about ') : 'Last seen ' + timeWords(f.last!).replace(/^About /, 'about ')}</p>
        <p>{f.first != null ? 'The oldest evidence found so far: ' : 'The youngest evidence found so far: '}{f.how}. {f.first != null ? 'Older finds may still turn up; this date moves earlier only with a new paper.' : 'Younger finds may still turn up.'}</p>
        <p className="src">How we know: {cite(f.papers)}.</p>
      </>; })() : <>
        <h2>{pick.spark.name}</h2>
        <p className="when">{pick.spark.kind === 'impact' ? 'An impact' : 'An eruption'} · {spanWords(pick.spark)}</p>
        <p>{pick.spark.note}</p>
        <p className="src">How we know: {pick.spark.papers.map((r, i) => <span key={r.key}>{i ? '; ' : ''}<a href={'https://doi.org/' + r.d} target="_blank" rel="noopener" title={r.t}>{authors(r.a, r.n, r.b)} {r.y}</a></span>)}.</p>
      </>}
    </aside>}
    {insideOpen && layers.inside && <InsideCard t={t} s={stretch} onStretch={setStretch} sel={insideSel} onSel={setInsideSel} onClose={() => setInsideOpen(false)}
      P={GLOBE.inside.papers} cite={cite} crustPx={crustPx} help={<Q id="inside" onOpen={openHow} />} today={insideData === 'yes' && tomoWeight(t) >= 0.5} here={insideHere} data={insideData} />}
    {thenOpen && thenI && <ThenCard I={thenI} town={townNow} life={life} onClose={() => setThenOpen(false)} onHow={openHow}
      onSpark={name => { const X = GLOBE.sparks.find(x => x.name === name); if (X) goTo(thenI.t, { text: X.name, pick: { spark: X } }, 'places'); }}
      onLife={x => openLife(x, false, true)} />}
    {info && (() => { const wm = clim && clim.t === info.t ? warmthOf(clim.T) : null, from = back && back.k === 'life' && back.at[0] === info.lat && back.at[1] === info.lon && back.at[2] === info.t ? back.lv : null, was = from && from[from.length - 1];
      // the place as one thought (GlobePlace.tsx): the weather, what the rocks here hold, who stands in, the cast by how each lived, what joins them
      const story = <PlaceStory key={info.lat + ',' + info.lon + ',' + info.t} t={info.t} land={!!info.land} warm={wm ? wm.say : null} rocks={info.rocks} kind={info.kind ? info.kind.kind : null} finds={info.cell >= 0 ? info.finds : undefined}
        cast={info.cast} all={life} together={together} webs={webs} help={<Q id="place" onOpen={openHow} />}
        onPick={x => { const keep = info; openLife(x, false, true); setBack({ k: 'place', info: keep, id: x.id }); }} onWeb={id => { const w = webs && webs.find(q => q.id === id); if (w) openWeb(w); }} />;
      const measured = info.cell >= 0 ? <><h3 className="pl-h pl-meas">This ground, measured</h3><dl>
        <dt>Where it lay</dt><dd>{deg(info.lat, 'N', 'S')}, {deg(info.lon, 'E', 'W')}{info.today && info.t > 0.5 && nearTown(info.today[0], info.today[1]) && <> · today this ground is at {deg(info.today[0], 'N', 'S')}, {deg(info.today[1], 'E', 'W')}</>}<small>Plate model, Merdith et al. 2021</small></dd>
        <dt>{info.e != null && info.e < 0 ? 'Depth' : 'Height'}<Q id="land" onOpen={openHow} /></dt><dd>{info.e == null || info.e !== info.e ? 'Not known' : info.unknown ? (info.e < 0 ? 'Sea, depth not known' : 'Land, height not known') : `${Math.abs(Math.round(info.e / 10) * 10).toLocaleString('en')} m ${info.e < 0 ? 'below' : 'above'} the sea of the time`}<small>Elevation maps, Scotese &amp; Wright 2018</small></dd>
        {info.reach != null && <><dt>The sea at times<Q id="reach" onOpen={openHow} /></dt><dd>{info.reach
          ? <>The maps of ancient coasts keep this ground dry, but {info.reach.digs === 1 ? 'a dig' : info.reach.digs + ' digs'} in the same square of the map, about 100 km across, in rocks of this age, held animals that live only in the sea: {info.reach.kinds.join('; ')}</>
          : 'Dry land most of the time, but when the sea rose highest in these 5 million years it came over this ground'}<small>{info.reach ? 'Paleobiology Database' : 'Coast maps, Kocsis & Scotese 2021'}</small></dd></>}
        {info.lake && <><dt>Water<Q id="waters" onOpen={openHow} /></dt><dd>{info.lake.name}: {info.lake.say}<small>{(GLOBE.lakes[info.lake.id] || []).map((r, i) => <span key={r.key}>{i ? '; ' : ''}<a href={'https://doi.org/' + r.d} target="_blank" rel="noopener" title={r.t}>{authors(r.a, r.n, r.b)} {r.y}</a></span>)}</small></dd></>}
        {info.held && <><dt>Held by<Q id="empires" onOpen={openHow} /></dt><dd>{info.held.in.length ? info.held.in.map((h, j) => <span key={h.name}>{j ? ', ' : ''}<i className="g3-sw" style={{ background: h.color }} />{h.name}</span>)
          : `None of the ${info.held.of} empires and kingdoms on this atlas; other peoples and kingdoms lived here that it does not draw`}<small>A rough sketch of its lands at this date, not a surveyed border</small></dd></>}
        <dt>Its plate<Q id="plates" onOpen={openHow} /></dt><dd>{info.cm != null ? <>Moving {info.cm.toFixed(1)} cm a year{info.heading && <> towards the {info.heading}</>}</> : 'Its speed is not known'}<small data-block={info.fam ?? undefined}>Plate model, Merdith et al. 2021</small></dd>
        {info.today && <><dt /><dd><button className="link" onClick={() => chooseTown({ name: groundName(info.today![0], info.today![1]), lat: info.today![0], lon: info.today![1] })}>Follow this ground through time →</button></dd></>}
        <dt>Fossils</dt><dd>{info.finds === undefined ? 'Gathering…' : info.finds ? `${info.finds.n.toLocaleString('en')} find${info.finds.n === 1 ? '' : 's'} at ${info.finds.sites} dig${info.finds.sites === 1 ? '' : 's'} in ${sliceWords(info.slice)}` : `None found here in ${sliceWords(info.slice)}`}<small>Paleobiology Database, within about 1° of here</small></dd>
        {info.rocks && <><dt>Climate rocks<Q id="rocks" onOpen={openHow} /></dt><dd>{info.rocks.some(Boolean) ? ROCK_KINDS.map((r, k) => info.rocks![k] ? <span key={k} className="rk-line"><RockGlyph k={k} />{r.name[0].toUpperCase() + r.name.slice(1)} ({info.rocks![k]}): {r.says.replace(' here', ' nearby')}</span> : null)
          : 'None of this age mapped within 600 km: the colour of the land here is only a sketch by latitude'}<small>Boucot, Chen &amp; Scotese 2013, within 600 km of where this ground lay</small></dd></>}
        <dt>How it is drawn</dt><dd className="g3-drawn">{info.t < 0.0003 ? <>Its colours as satellites saw them<Q id="today" onOpen={openHow} /></> : <>Its colours are a sketch of the climate<Q id="colours" onOpen={openHow} /></>}
          <> · the coast<Q id="coasts" onOpen={openHow} /></>{info.t <= 2.6 && info.t >= 0.0117 && <> · the ice<Q id="ice" onOpen={openHow} /></>} · anything under about 110 km is painted<Q id="painted" onOpen={openHow} /></dd>
      </dl></> : null, famous = siteAt(info.today, info.t);
      return <aside className={'g3-info g3-place' + (famous ? ' g3-famous' : '')} aria-live="polite">
      <button className="x" onClick={() => setInfo(null)} aria-label="Close">✕</button>
      {from && was && was.k === 'card' && <button className="lf-back" onClick={() => { setBack(null); setInfo(null); setLv(from); }}>← Back to {was.x.n}</button>}
      {famous ? <SiteStory key={famous.id} site={famous} life={life} onWeb={onSiteWeb} onPainting={() => { const P = PLACES.find(q => q.id === famous.id); return !!P && stepIn(P); }}
        onPick={x => { const keep = info; openLife(x, false, true); setBack({ k: 'place', info: keep, id: x.id }); }} measured={measured} startHow={howAt === famous.id} /> : <>
      <h2>This place, {timeWords(info.t).replace(/^Today$/, 'today')}</h2>
      {info.cell === -2 || info.cell === -3 ? <><p>{info.cell === -2 ? 'Land' : 'Sea'}, at {deg(info.lat, 'N', 'S')}, {deg(info.lon, 'E', 'W')}, as the plate model carries today’s coasts back (Merdith et al. 2021, and Cao et al. 2024 before 1,000 million years ago).</p>
        <p className="src">No elevation maps or fossil records reach this far back, so the land is drawn flat and bare.</p>{story}</>
      : info.cell === -4 ? <><p>Land, about {(Math.round((info.e || 0) / 100) * 100).toLocaleString('en')} m above the sea of the time, at {deg(info.lat, 'N', 'S')}, {deg(info.lon, 'E', 'W')}: a seam between two blocks of the plate model (Merdith et al. 2021).</p>
        <p className="src">The model carries today’s ground on rigid blocks, and this range has been squeezed shorter since, so going back in time its blocks part. The elevation maps of the time (Scotese &amp; Wright 2018) have land here; its height is filled from the ground on either side.</p>{story}</>
      : info.cell < 0 ? <><p>Open ocean. The plate model carries the continents and the seas near them; the deep ocean floor here is not on this map.</p>{story}</> : <>
        <p className="g3-lead">{placeLead(info)}</p>{story}{measured}</>}</>}
    </aside>; })()}
    </div>
  </div>;
}
