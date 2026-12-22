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
import { authors } from './cite';
import { Sil, alive, ago, type Life, type Paper } from './GlobeLife';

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
const nodeOf = (web: Web, k: string) => web.nodes.find(n => n.k === k)!;
function Name({ web, k, all, onPick }: { web: Web; k: string; all: Life[] | null; onPick: (x: Life) => void }) {
  const n = nodeOf(web, k), o = n.id && all ? all.find(q => q.id === n.id) : undefined;
  return o ? <button className="link lm-name" onClick={() => onPick(o)}>{n.n}</button> : <b className="lm-name">{n.n}</b>;
}
function MealLine({ web, l, mine, all, onPick }: { web: Web; l: WebLink; mine: string; all: Life[] | null; onPick: (x: Life) => void }) {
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

// the picture of a web: its levels as bands, the top hunters at the top; each living thing a disc under its own name; a line from each meal up
// to its eater, solid where evidence was found, dashed where it is worked out. Positions are a function of the web and of how wide the browser
// draws its names (measured, as the timeline bar measures its chapters: a wider font takes more lines, so a row is as tall as its names need):
// a level with more than three takes two rows, so every name has room; the picture is as tall as its rows need.
const DW = 340, DISC = 15, HEAD = 27, LINE = 15, CH = 7.4, PER = 3, GAP = 16, NAME_FONT = '12px system-ui, sans-serif', PLATE = 8;
let ruler: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();
/** how wide the browser draws a word of a name, in px (a wide guess where there is no canvas) */
const textW = (word: string) => { let w = widths.get(word); if (w != null) return w;
  if (ruler === undefined) { ruler = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d'); if (ruler) ruler.font = NAME_FONT; }
  w = ruler ? ruler.measureText(word).width : word.length * CH; widths.set(word, w); return w; };
type Spot = { x: number; y: number; w: number };
type Lay = { pos: Record<string, Spot>; bands: { tier: number; top: number; h: number }[]; h: number };
const linesOf = (name: string, box: number) => { const w = box - PLATE, gap = textW(' '); let n = 1, run = 0;
  for (const word of name.split(' ')) { const k = textW(word) * 1.03; if (run && run + gap + k > w) { n++; run = k; } else run += (run ? gap : 0) + k; if (k > w) { n += Math.floor(k / w); run = k % w; } }
  return Math.min(5, n); };
export function place(web: Web): Lay {
  const pos: Record<string, Spot> = {}, bands: Lay['bands'] = []; let y = 0;
  for (const tier of [3, 2, 1, 0]) { const all = web.nodes.filter(n => n.tier === tier); if (!all.length) continue;
    // (one row, or two past three names, and one more whenever a word would not fit its place whole: “Carcharodontosaur-us” broke, 21 Dec 2026)
    const top = y, cut = (r: number) => { const per = Math.ceil(all.length / r); return Array.from({ length: Math.ceil(all.length / per) }, (_, i) => all.slice(i * per, (i + 1) * per)); };
    const roomFor = (r: number) => cut(r).every(row => row.every(n => n.n.split(' ').every(q => textW(q) * 1.03 + PLATE <= DW / row.length - 6)));
    let nr = all.length <= PER ? 1 : 2; while (nr < all.length && !roomFor(nr)) nr++; const rows = cut(nr); y += HEAD;
    rows.forEach((row, ri) => { const slot = DW / row.length, even = rows.length === 2 && rows[0].length === rows[1].length, long = Math.max(...row.flatMap(n => n.n.split(' ').map(q => textW(q) * 1.03 + PLATE))), shift = even ? Math.max(0, Math.min(20, (slot - 6 - long) / 2)) * (ri ? 1 : -1) : 0, w = slot - 6 - Math.abs(shift) * 2;
      const lines = Math.max(...row.map(n => linesOf(n.n, w * 0.88)));
      row.forEach((n, i) => { pos[n.k] = { x: slot * (i + 0.5) + shift, y: y + lines * LINE + 3 + DISC, w }; });
      y += lines * LINE + 3 + DISC * 2 + GAP; });
    bands.push({ tier, top, h: y - top }); }
  return { pos, bands, h: y };
}
function Diagram({ web, all, focus, onFocus }: { web: Web; all: Life[]; focus: string | null; onFocus: (k: string) => void }) {
  const lay = place(web), pos = lay.pos, H = lay.h, pc = (v: number, of: number) => (v / of * 100).toFixed(3) + '%';
  const near = (k: string) => !focus || k === focus || web.links.some(l => (l[0] === focus && l[1] === k) || (l[1] === focus && l[0] === k));
  // a line bends round any other disc that lies on its way, so it never reads as joined to it
  const path = (l: WebLink, i: number) => { const a = pos[l[0]], b = pos[l[1]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    let side = 0, close = 1e9;
    for (const n of web.nodes) { if (n.k === l[0] || n.k === l[1]) continue; const c = pos[n.k], u = ((c.x - a.x) * dx + (c.y - a.y) * dy) / (d * d); if (u < 0.08 || u > 0.92) continue;
      const cross = (dx * (c.y - a.y) - dy * (c.x - a.x)) / d; if (Math.abs(cross) < DISC + 8 && Math.abs(cross) < close) { close = Math.abs(cross); side = Math.abs(cross) < 0.5 ? (i % 2 ? 1 : -1) : cross > 0 ? -1 : 1; } }
    const off = side ? side * 64 : Math.abs(dy) < 4 ? 52 : 0, cx = (a.x + b.x) / 2 - dy / d * off, cy = (a.y + b.y) / 2 + dx / d * off;
    const d1 = Math.hypot(cx - a.x, cy - a.y) || 1, d2 = Math.hypot(b.x - cx, b.y - cy) || 1;
    const x1 = a.x + (cx - a.x) / d1 * DISC, y1 = a.y + (cy - a.y) / d1 * DISC, x2 = b.x - (b.x - cx) / d2 * (DISC + 5), y2 = b.y - (b.y - cy) / d2 * (DISC + 5);
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  return <div className="wb" style={{ aspectRatio: `${DW} / ${H}` }}>
    {lay.bands.map(bd => <div key={bd.tier} className={'wb-band b' + bd.tier} style={{ top: pc(bd.top, H), height: pc(bd.h, H) }} />)}
    <svg viewBox={`0 0 ${DW} ${H}`} role="img" aria-label={'Food web: ' + web.title + '. The list below says the same in words.'}>
      <defs><marker id="wbF" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" className="wb-af" /></marker>
        <marker id="wbL" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" className="wb-al" /></marker></defs>
      {web.links.map((l, i) => <path key={i} d={path(l, i)} className={(l[2] ? 'found' : 'likely') + (focus && (l[0] === focus || l[1] === focus) ? ' on' : focus ? ' off' : '')} markerEnd={`url(#${l[2] ? 'wbF' : 'wbL'})`} />)}
    </svg>
    {lay.bands.map(bd => <span key={'l' + bd.tier} className="wb-level" style={{ top: pc(bd.top, H) }}>{tierName(web, bd.tier)}</span>)}
    {web.nodes.map(n => { const p = pos[n.k];
      return <span key={'n' + n.k} className={'wb-name' + (n.k === focus ? ' on' : near(n.k) ? '' : ' off')} aria-hidden="true" onClick={() => onFocus(n.k)}
        style={{ left: pc(p.x, DW), bottom: pc(H - (p.y - DISC - 3), H), width: pc(p.w, DW) }}><i>{n.n}</i></span>; })}
    {web.nodes.map(n => { const o = n.id ? all.find(q => q.id === n.id) : undefined, p = pos[n.k];
      return <button key={n.k} className={'wb-node t' + n.tier + (n.k === focus ? ' on' : near(n.k) ? '' : ' off')} style={{ left: pc(p.x, DW), top: pc(p.y, H) }} aria-pressed={n.k === focus} aria-label={n.n} title={n.n} onClick={() => onFocus(n.k)}>
        {o ? <Sil x={o} size={20} /> : <span className="wb-e" aria-hidden="true">{n.e}</span>}</button>; })}
  </div>;
}

/** a whole food web: its picture, then the same in words, level by level */
export function WebView({ web, webs, all, t, sel, onWeb, onPick, onTime, onBack, backWord, onClose, help }: { web: Web; webs: Web[]; all: Life[]; t: number; sel?: string;
  onWeb: (id: string) => void; onPick: (x: Life) => void; onTime: (t: number) => void; onBack?: () => void; backWord?: string; onClose: () => void; help?: ReactNode }) {
  const first = web.nodes.find(n => n.id && n.id === sel), [focus, setFocus] = useState<string | null>(first ? first.k : null);
  const i = webs.indexOf(web), older = webs[i - 1], newer = webs[i + 1], inTime = t <= web.from && t >= web.to;
  const f = focus ? nodeOf(web, focus) : null, fo = f && f.id ? all.find(q => q.id === f.id) : undefined;
  const found = web.links.filter(l => l[2]).length;
  return <aside className="g3-info lf lf-webv" aria-label={'Who ate whom: ' + web.title}>
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    {onBack && <button className="lf-back" onClick={onBack}>← {backWord || 'Back'}</button>}
    <h2>Who ate whom: {web.title}{help}</h2>
    <p className="lf-sub">{web.period} · {web.where}</p>
    <p>{web.note}</p>
    {!inTime && <p className="lf-webgo"><button className="link" onClick={() => onTime(web.at)}>Take the globe to its time, {ago(web.at)} ago →</button></p>}
    <Diagram web={web} all={all} focus={focus} onFocus={k => setFocus(v => v === k ? null : k)} />
    <p className="wb-say" aria-live="polite">{f ? <><b>{f.n}</b>{fo ? <> · <button className="link" onClick={() => onPick(fo)}>open its card →</button></> : null}</> : 'Tap a disc to see what it ate and what ate it.'}</p>
    <p className="g3-note wb-key"><i className="k-found" aria-hidden="true" /><b>Solid line: evidence found</b> ({found} of {web.links.length}): {KEY_FOUND}{web.id === 'holocene' ? ', or it is seen today' : ''}.{' '}
      <i className="k-likely" aria-hidden="true" /><b>Dashed line: likely</b>: {KEY_LIKELY}. Each line runs from a meal to its eater.</p>
    {[3, 2, 1, 0].map(tier => { const row = web.nodes.filter(n => n.tier === tier); if (!row.length) return null;
      return <section key={tier} className="wl-tier"><h3>{tierName(web, tier)}</h3>
        <ul className="wl">{row.map(n => { const o = n.id ? all.find(q => q.id === n.id) : undefined, ate = web.links.filter(l => l[1] === n.k), by = web.links.filter(l => l[0] === n.k);
          return <li key={n.k} className={n.k === focus ? 'on' : ''}>
            <div className="wl-head">{o ? <Sil x={o} size={24} /> : <span className="wl-e" aria-hidden="true">{n.e}</span>}
              {o ? <button className="link wl-n" onClick={() => onPick(o)}>{n.n}</button> : <b className="wl-n">{n.n}</b>}{o && !alive(o, t) && inTime && <small> · not at this moment</small>}</div>
            {web.site && !(ate.length + by.length) && <p className="g3-note">Not known: too little has been found to say what it ate, or what ate it.</p>}
            {ate.length + by.length > 0 && <ul className="lf-meals in">{ate.map((l, j) => <MealLine key={'a' + j} web={web} l={l} mine={n.k} all={all} onPick={onPick} />)}{by.map((l, j) => <MealLine key={'b' + j} web={web} l={l} mine={n.k} all={all} onPick={onPick} />)}</ul>}
          </li>; })}</ul></section>; })}
    {web.unknown && <p className="wb-unknown"><b>Not known:</b> {web.unknown}</p>}
    <h3>How we know</h3>
    {web.papers.length > 0 ? <ul className="lf-refs">{web.papers.map(r => <li key={r.key}>{authors(r.a, r.n, r.b)} ({r.y}). <i>{r.t}</i>. {r.j}. <a href={'https://doi.org/' + r.d} target="_blank" rel="noopener">doi:{r.d}</a></li>)}</ul>
      : <p className="lm-nopaper">{NO_PAPER}</p>}
    <p className="g3-note">{web.site ? 'This web is one place and its thirteen best-known animals.' : 'This web gathers life of the ' + web.period + ', from the place or places named above; other places and times had other animals.'} Two animals joined by a line lived at the same time, going by their cards. A food web is never complete: it holds only the links this atlas can say something about.</p>
    <nav className="wb-nav" aria-label="Other food webs">{older && <button className="link" onClick={() => onWeb(older.id)}>← {older.site ? older.title : older.period}</button>}{newer && <button className="link" onClick={() => onWeb(newer.id)}>{newer.site ? newer.title : newer.period} →</button>}</nav>
  </aside>;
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
