// Animals together (Evan, 21 Dec 2026: “more in depth of animal analysis interesting connections ways to show their relationship and how
// they live together in the world and how the world moved”). Three things a card can say about an animal's world, each for what it is:
//
//   Found alongside   which of the atlas's animals were dug up with it. FOUND where the Paleobiology Database lists both at the same dig
//                     sites (a count, “at least”); WORKED OUT where only their cards' fossil sites lie within a few tens of km. Either way
//                     the two lives overlap. It is a shared place and age of the Earth, never a claim that they met.
//   Who ate whom      the classic view's food webs, one real ecosystem a period. A link is “evidence found” (the meal left a trace: a
//                     stomach, bite marks, droppings, the chemistry of bones; or, for living animals, it is seen) and says what the evidence
//                     is, or “likely” (worked out from teeth, size and who lived beside it). A web with no verified paper says so.
//   How its ground moved   where each of its fossil sites lay in its time, and how far apart two of them were then and are now: the plate
//                     model's answer (Globe3D.tsx works it out with the engine; LifeCard shows it under the sites).
//
// The data are made by scripts/export-content.mjs (app/public/data/together.json, foodwebs.json) and fetched when the first card opens.
// Nothing here is chance, and nothing is new evidence: the digs are the database's, the webs the classic view's, the motion the plate model's.
import { useState, type ReactNode } from 'react';
import { Sil, ago, type Life, type Paper } from './GlobeLife';

export interface Together { km: number; long: number; papers: Paper[]; with: Record<string, [string, number, number][]> }
export interface WebNode { k: string; n: string; e: string; tier: number; id?: string }
export type WebLink = [string, string, 0 | 1, string?];
export interface Web { id: string; period: string; from: number; to: number; at: number; title: string; where: string; note: string; nodes: WebNode[]; links: WebLink[]; papers: Paper[]; site?: string; unknown?: string }
/** where an animal's fossil sites lay at a moment of its time, and the two that the plates have moved most against each other */
export interface Moves { t: number; then: ([number, number] | null)[]; far: { i: number; j: number; now: number; was: number } | null }

const get = <T,>(f: string) => fetch(import.meta.env.BASE_URL + 'data/' + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json() as Promise<T>; });
let TOGP: Promise<Together> | null = null, WEBP: Promise<Web[]> | null = null;
export const loadTogether = () => TOGP || (TOGP = get<Together>('together.json').catch(e => { TOGP = null; throw e; }));
export const loadWebs = () => WEBP || (WEBP = get<Web[]>('foodwebs.json').catch(e => { WEBP = null; throw e; }));

export const TIERS = ['Makes its own food', 'Plant-eaters and filter-feeders', 'Hunters', 'Top hunters'];
/** a level's name in one web: before there were animals the second level is bacteria, fungi and single cells, not plant-eaters; and a lowest
 *  level that holds dead or dissolved food does not all make its own */
export const tierName = (web: Web, tier: number) => tier === 1 && web.to >= 600 ? 'Lives off them' : tier === 0 && web.nodes.some(n => n.tier === 0 && /\b(dead|dissolved)\b/i.test(n.n)) ? 'Where the food starts' : TIERS[tier];
/** how a link is known, in a word or two: 1 the meal left a trace (seen, for living animals), 0 worked out */
export const linkWord = (web: Web, l: WebLink) => l[2] ? (web.id === 'holocene' ? 'Seen' : 'Evidence found') : 'Likely';
export const KEY_FOUND = 'the meal left a trace: in a stomach, as bite marks, in droppings or in the chemistry of bones',
  KEY_LIKELY = 'worked out from teeth, size and who lived beside it';
/** the gap in the evidence, said where a food web has no verified paper */
export const NO_PAPER = 'No paper is tied to this food web yet. Read it as this atlas’s sketch, drawn from its animals’ cards.';

export interface WithRow { o: Life; digs: number; site: string | null }
/** who an animal was found with, most shared digs first (the export's order) */
export function withRows(x: Life, data: Together | null, all: Life[] | null): WithRow[] {
  const rows = data && all ? data.with[x.id] || [] : [], out: WithRow[] = [];
  for (const [id, digs, si] of rows) { const o = all!.find(q => q.id === id); if (o) out.push({ o, digs, site: si >= 0 && x.s[si] ? x.s[si][2] : null }); }
  return out;
}
export const withWord = (r: WithRow) => r.digs ? (r.digs === 1 ? 'in one dig' : 'in ' + r.digs.toLocaleString('en') + ' digs') : 'same fossil site';
/** the small print under the list: only the kinds of evidence the list holds */
export function withNote(rows: WithRow[], data: Together) {
  const dug = rows.some(r => r.digs > 0), site = rows.some(r => !r.digs);
  return 'Found in the same place, in rock of about the same age.'
    + (dug ? ' “In … digs” counts the dig sites in the Paleobiology Database that list both, at least: this atlas’s copy keeps three kinds a dig.' : '')
    + (site ? ` “Same fossil site” means their cards name fossil sites within ${data.km} km of each other.` : '')
    + ' A dig can gather bones from thousands of years or more, so this shows a shared place and age, not that they met.';
}

/** “Found alongside” on an animal's card */
export function Alongside({ x, data, all, onPick, help }: { x: Life; data: Together | null; all: Life[] | null; onPick: (x: Life) => void; help?: ReactNode }) {
  const rows = withRows(x, data, all), [more, setMore] = useState(false), FEW = 6;
  if (!data || !rows.length) return null;
  const shown = more ? rows : rows.slice(0, FEW);
  return <>
    <h3>Found alongside{help}</h3>
    <ul className="lf-with">{shown.map(r => <li key={r.o.id}><button onClick={() => onPick(r.o)} title={r.site && !r.digs ? r.o.n + ': ' + r.site : r.o.n}>
      <Sil x={r.o} size={24} /><span className="lw-n">{r.o.n}</span><small className={r.digs ? 'lw-dug' : 'lw-site'}>{withWord(r)}</small></button></li>)}</ul>
    {rows.length > shown.length && <p className="lf-more"><button className="link" onClick={() => setMore(true)}>Show all {rows.length}</button></p>}
    <p className="g3-note lf-withnote">{withNote(rows, data)}</p>
  </>;
}

export interface Meal { web: Web; node: WebNode; ate: WebLink[]; by: WebLink[] }
/** an animal's place in the food webs: what it ate and what ate it, in each web that holds its card */
export function mealsOf(x: Life, webs: Web[] | null): Meal[] {
  const out: Meal[] = [];
  for (const web of webs || []) for (const node of web.nodes) if (node.id === x.id) out.push({ web, node, ate: web.links.filter(l => l[1] === node.k), by: web.links.filter(l => l[0] === node.k) });
  return out;
}
export const nodeOf = (web: Web, k: string) => web.nodes.find(n => n.k === k)!;
function Name({ web, k, all, onPick }: { web: Web; k: string; all: Life[] | null; onPick: (x: Life) => void }) {
  const n = nodeOf(web, k), o = n.id && all ? all.find(q => q.id === n.id) : undefined;
  return o ? <button className="link lm-name" onClick={() => onPick(o)}>{n.n}</button> : <b className="lm-name">{n.n}</b>;
}
export function MealLine({ web, l, mine, all, onPick }: { web: Web; l: WebLink; mine: string; all: Life[] | null; onPick: (x: Life) => void }) {
  const ate = l[1] === mine;
  return <li className={l[2] ? 'found' : 'likely'}><i className="lm-mark" aria-hidden="true" />
    <span>{ate ? 'Ate ' : 'Eaten by '}<Name web={web} k={ate ? l[0] : l[1]} all={all} onPick={onPick} />. <em>{linkWord(web, l)}{l[3] ? ':' : '.'}</em>{l[3] ? ' ' + l[3] : ''}</span></li>;
}

/** “What it ate, and what ate it” on an animal's card */
export function Meals({ x, webs, all, onPick, onWeb, help }: { x: Life; webs: Web[] | null; all: Life[] | null; onPick: (x: Life) => void; onWeb: (id: string) => void; help?: ReactNode }) {
  const mine = mealsOf(x, webs); if (!mine.length) return null;
  return <>
    <h3>What it ate, and what ate it{help}</h3>
    {mine.map(({ web, node, ate, by }) => <div className="lf-meals" key={web.id}>
      <p className="lm-where">In the food web of <b>{web.title}</b> ({web.where}):</p>
      {ate.length + by.length > 0
        ? <ul>{ate.map((l, i) => <MealLine key={'a' + i} web={web} l={l} mine={node.k} all={all} onPick={onPick} />)}{by.map((l, i) => <MealLine key={'b' + i} web={web} l={l} mine={node.k} all={all} onPick={onPick} />)}</ul>
        : <p className="g3-note">This food web does not say what it ate, or what ate it.</p>}
      {node.tier > 0 && !ate.length && by.length > 0 && <p className="g3-note">This food web does not say what it ate.</p>}
      {!web.papers.length && <p className="g3-note lm-nopaper">{NO_PAPER}</p>}
      <p className="lf-webgo"><button className="link" onClick={() => onWeb(web.id)}>The whole food web →</button></p>
    </div>)}
    <p className="g3-note lm-key"><b>Evidence found</b>: {KEY_FOUND}. <b>Likely</b>: {KEY_LIKELY}.</p>
  </>;
}

// ---- how the ground has moved (the numbers come from Globe3D.tsx, which asks the plate model) ----
const R_KM = 6371, RAD = Math.PI / 180;
export const kmApart = (p: [number, number], q: [number, number]) => { const h = Math.sin((q[0] - p[0]) * RAD / 2) ** 2 + Math.cos(p[0] * RAD) * Math.cos(q[0] * RAD) * Math.sin((q[1] - p[1]) * RAD / 2) ** 2; return 2 * R_KM * Math.asin(Math.sqrt(h)); };
/** a distance as the card says it: to the nearest hundred km over a thousand, the nearest fifty under */
export const roundKm = (k: number) => k >= 1000 ? Math.round(k / 100) * 100 : Math.round(k / 50) * 50;
export const latWord = (lat: number) => { const a = Math.round(Math.abs(lat)); return a < 1 ? 'on the equator' : 'about ' + a + '°' + (lat >= 0 ? 'N' : 'S'); };
/** two of an animal's sites the plates have moved against each other: the pair whose distance changed most, if by 300 km and 15% or more */
export function farOf(today: [number, number][], then: ([number, number] | null)[]): Moves['far'] {
  let far: Moves['far'] = null, most = 0;
  for (let i = 0; i < today.length; i++) for (let j = i + 1; j < today.length; j++) { const a = then[i], b = then[j]; if (!a || !b) continue;
    const now = kmApart(today[i], today[j]), was = kmApart(a, b), ch = Math.abs(now - was);
    if (ch >= Math.max(300, 0.15 * now) && ch > most) { most = ch; far = { i, j, now, was }; } }
  return far;
}
/** the sentence under an animal's sites, when the plates have moved two of them apart or together */
export function movedWords(x: Life, m: Moves, here: boolean) {
  if (!m.far) return null; const { i, j, now, was } = m.far, a = x.s[i][2], b = x.s[j][2], n = roundKm(now), w = roundKm(was); if (n === w) return null;
  return `${a} and ${b} are about ${n.toLocaleString('en')} km apart today. ${here ? 'At this moment' : 'In its time, ' + ago(m.t) + ' ago,'} they lay about ${w.toLocaleString('en')} km apart: `
    + `the plates have carried them ${w < n ? 'apart' : 'closer together'} since.`;
}
