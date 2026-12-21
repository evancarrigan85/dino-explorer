// A place, told whole (Evan, 21 Dec 2026, of a write-up of eastern Canada 50 to 40 million years ago that he pasted: “this cohesion is what we
// want” · “A complete thought”). A tap on the globe had answered with measurements. Here the place card says a place the way that write-up
// did: what the land and the weather were, what the rocks here hold, which fossil sites stand in where they hold nothing, and then the whole
// cast of the place together, grouped by how each lived, with what joins them.
//
// Nothing here is new evidence, and nothing is chance: the same place at the same moment gives the same words.
//   the cast      the atlas's animals alive at the moment (their cards' dates), each placed where its nearest fossil site lay then (the site
//                 tied to its plate at the animal's own age, as its pin is; Globe3D.tsx works that out with the engine). The reach widens
//                 (REACH) until it holds MIN_CAST animals, and the card says how far that is: a far site says what lived in the wider
//                 region, not on this spot, and the words say so. “Across the sea” is the maps' sea of the time on the straight way there.
//   the groups    from each card's diet, and from where it lived (life.json `w`, read from the card by scripts/realm-of.mjs).
//   together      the food web of the time (who ate whom: evidence found, or likely) and the digs that list two of them (found alongside).
//   the weather   the world's warmth then (Scotese et al. 2021, as “The Earth, then” gives it) and the climate rocks within 600 km.
import { useState, type ReactNode } from 'react';
import { Sil, type Life } from './GlobeLife';
import { sizeWords } from './GlobeBeside';
import { linkWord, type Together, type Web, type WebLink } from './GlobeTogether';

/** one animal of a place's cast: its card, which of its sites lay nearest (an index into its `s`), how far that lay from the place at the
 *  moment (km), which way (0 north, then clockwise by eighths), and whether the maps' sea of the time lies on the straight way there */
export interface CastRow { id: string; si: number; km: number; dir: number; sea: boolean }
/** a place's cast: its animals nearest first, how far the reach had to go, whether the place is land, and how many animals of the moment
 *  have a site that could be placed at all */
export interface Cast { rows: CastRow[]; reach: number; land: boolean; of: number }
export const REACH = [500, 1000, 2000, 4000], MIN_CAST = 4, HERE_KM = 150, FEW = 3, TIES = [3, 2];   // (TIES: at most so many “ate” and “found together” lines)

/** the cast from every animal of the moment with its nearest site, nearest first: the smallest reach that holds MIN_CAST of them */
export function castOf(near: CastRow[], land: boolean): Cast {
  let reach = REACH[REACH.length - 1];
  for (const R of REACH) if (near.filter(r => r.km <= R).length >= MIN_CAST) { reach = R; break; }
  return { rows: near.filter(r => r.km <= reach), reach, land, of: near.length };
}

export type Row = CastRow & { x: Life };
const dry = (x: Life) => x.w === 'l' || x.w === 'f';
/** is the place told as land? As the maps have it, unless the fossils right here say otherwise: where the maps draw sea but more land animals
 *  than sea animals have a fossil site within SPOT_KM, the fossils win (the maps are drawn to about a degree; La Brea's cell is mostly ocean) */
export const SPOT_KM = 60;
export function landOf(cast: Cast, all: Life[]) {
  if (cast.land) return true; const here = rowsOf(cast, all).filter(r => r.km < SPOT_KM);
  return here.filter(r => dry(r.x)).length > here.filter(r => r.x.w === 's').length; }
export interface Group { k: string; title: string; rows: Row[] }
const hunts = (x: Life) => x.d === 'pred' || x.d === 'carn';
// the biggest first, by the one size each card's drawing is laid out by (a card with none goes last), then the nearest
const bySize = (a: Row, c: Row) => (c.x.len || 0) - (a.x.len || 0) || a.km - c.km || (a.x.n < c.x.n ? -1 : 1);
export const rowsOf = (cast: Cast, all: Life[]): Row[] => { const out: Row[] = []; for (const r of cast.rows) { const x = all.find(q => q.id === r.id); if (x) out.push({ ...r, x }); } return out; };

/** the cast in groups, by how each lived. On land: the human family, hunters, plant-eaters, the rest, those in and by the water, those in the
 *  air, what grew there, and the sea nearby. At sea: its hunters, the rest of its life, the air, and the land nearby. */
export function groupsOf(cast: Cast, all: Life[]): Group[] {
  const rows = rowsOf(cast, all), of = (f: (x: Life) => boolean) => rows.filter(r => f(r.x)).sort(bySize);
  const fam = (x: Life) => !!x.hom || x.g === 'hominin', grows = (x: Life) => x.g === 'plant';
  const G: Group[] = landOf(cast, all) ? [
    { k: 'family', title: 'The human family', rows: of(x => x.w === 'l' && fam(x)) },
    { k: 'hunt', title: 'Meat-eaters', rows: of(x => x.w === 'l' && hunts(x) && !fam(x) && !grows(x)) },
    { k: 'herb', title: 'Plant-eaters', rows: of(x => x.w === 'l' && x.d === 'herb' && !fam(x) && !grows(x)) },
    { k: 'other', title: 'Others on land', rows: of(x => x.w === 'l' && !hunts(x) && x.d !== 'herb' && !fam(x) && !grows(x)) },
    { k: 'water', title: 'In and by the water', rows: of(x => x.w === 'f') },
    { k: 'air', title: 'In the air', rows: of(x => x.w === 'a') },
    { k: 'grows', title: 'Growing there', rows: of(x => x.w === 'l' && grows(x)) },
    { k: 'sea', title: 'In the sea nearby', rows: of(x => x.w === 's') },
  ] : [
    { k: 'hunt', title: 'Meat-eaters of the sea', rows: of(x => x.w === 's' && hunts(x)) },
    { k: 'other', title: 'Others in the sea', rows: of(x => x.w === 's' && !hunts(x)) },
    { k: 'air', title: 'In the air', rows: of(x => x.w === 'a') },
    { k: 'land', title: 'On the land nearby', rows: of(x => x.w === 'l' || x.w === 'f') },
  ];
  return G.filter(g => g.rows.length);
}

const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const listAnd = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/** a distance as the card says it: to the nearest 50 km under a thousand, the nearest hundred beyond */
export const kmWords = (km: number) => 'about ' + (km < 1000 ? Math.max(50, Math.round(km / 50) * 50) : Math.round(km / 100) * 100).toLocaleString('en') + ' km';
/** where a row's site lay from the place: “here”, or how far and which way, and whether a sea of the time lay between */
export const whereWords = (r: CastRow) => r.km < SPOT_KM ? 'here' : `${kmWords(r.km)} to the ${DIRS[r.dir]}${r.sea ? ', across the sea' : ''}`;
/** a site's name without the note some cards add after a dash (“Meudon, France — first find, 1855”) */
export const siteName = (r: Row) => { const s = r.x.s[r.si]; return s ? s[2].split(' — ')[0] : ''; };

/** a row's size in a few words, from the one size its card's drawing is laid out by, with the card's own hedge: “up to 13 m long”, “2 m tall” */
export const castSize = (x: Life) => { const L = x.len || 0; if (!(L > 0)) return ''; const q = x.lq || '', k = x.lk;
  const dim = k === 't' ? ' tall' : k === 's' ? ' at the shoulder' : k === 'a' ? ' across' : k === 'w' ? ' wingspan' : k === 'sh' ? ' shell' : ' long';
  return (q.includes('p') ? 'perhaps ' : '') + (q.includes('n') ? 'under ' : q.includes('u') && !q.includes('o') ? 'up to ' : '') + sizeWords(L) + dim + (q.includes('o') ? ' or more' : ''); };

/** what the rocks here hold, from the fossil finds within about a degree: said plainly, a gap as a gap */
export function recordSay(f: { n: number; sites: number } | null | undefined, t = 0, here = 0) {
  if (f === undefined || t > 540) return null;   // (the fossil finds are mapped back to 540 million years ago, no further)
  if (!f && here > 0) return null;               // (nothing listed in the database's rocks of this age, but this atlas has a site right here: no gap to claim)
  return f ? `Fossils have been dug up right here in rocks of this age: ${f.n.toLocaleString('en')} find${f.n === 1 ? '' : 's'} at ${f.sites.toLocaleString('en')} dig${f.sites === 1 ? '' : 's'} within about 100 km.`
    : 'No fossils are listed here in rocks of this age: a gap in the rocks, not proof that nothing lived here.';
}
/** which fossil sites stand in for the place: how many animals within the reach when the nearest is close, the nearest two sites by name when
 *  it is far, and that nothing is near when nothing is */
export function standSay(cast: Cast, all: Life[]) {
  const rows = rowsOf(cast, all), far = REACH[REACH.length - 1].toLocaleString('en');
  if (!rows.length) return `No animal on this atlas has a fossil site of this age within ${far} km of here.`;
  const n = rows.length, count = `${n} of this atlas’s animals of this age`;
  if (rows[0].km <= REACH[0]) { const near = rows.filter(r => r.km <= REACH[0]).length;
    return cast.reach <= REACH[0] ? `Fossil sites within about ${cast.reach.toLocaleString('en')} km of here hold ${count}.`
      : `Fossil sites within about ${REACH[0]} km of here hold only ${near} of this atlas’s animals of this age, so this looks farther: ${n} within ${cast.reach.toLocaleString('en')} km. The farther a site, the less sure it is that the same animals lived here.`; }
  const seen = new Set<string>(), sites: string[] = [];
  for (const r of rows) { const s = siteName(r); if (!s || seen.has(s)) continue; seen.add(s); sites.push(`${s}, ${whereWords(r)}`); if (sites.length === 2) break; }
  return `The nearest fossil sites of this age on this atlas stand in for it: ${sites.join('; and ')}. Sites within ${cast.reach.toLocaleString('en')} km hold ${count}. The farther a site, the less sure it is that the same animals lived here.`;
}
/** where the maps and the fossils do not sit together, said plainly: land animals' sites right at a place the maps draw as sea (the maps are
 *  drawn to about a degree), sea animals' fossils on ground the maps draw as land, and, before 540 million years ago, land drawn without its seas */
export function edgeSay(cast: Cast, all: Life[], t: number) {
  const rows = rowsOf(cast, all).filter(r => r.km < SPOT_KM), sea = rows.some(r => r.x.w === 's'), land = rows.some(r => dry(r.x));
  if (cast.land && sea) return t > 540 ? 'This far back the globe draws the land without its seas: the sea life found here lived in seas that covered this ground.'
    : 'Sea animals’ fossils lie right here too: the sea covered this ground at times.';
  if (!cast.land && land) return 'The maps draw this spot as sea, but land animals’ fossil sites lie right here. The maps are drawn to about a degree, about 100 km, so the coast was near and this was land.';
  return '';
}
/** the heading of the cast: only as near as its sites are */
export const castTitle = (cast: Cast) => !cast.rows.length ? '' : cast.rows[0].km <= HERE_KM ? (cast.reach <= REACH[0] ? 'Who lived here' : cast.reach <= REACH[1] ? 'Who lived here and nearby' : 'Who lived here, and the nearest others')
  : cast.reach <= REACH[1] ? 'Who lived nearby' : 'The nearest known life';

// what each kind of climate rock says, and the rock that says it (Boucot, Chen & Scotese 2013), in the order of Globe3D.tsx ROCK_KINDS
const ROCK_SAY: [string, string][] = [['a swampy forest grew nearby', 'coal'], ['it was dry', 'salt or desert crust'], ['it was hot and wet', 'clays that form in the heat'], ['there was ice', 'rubble dropped by glaciers']];
/** the climate rocks within 600 km, as a sentence. 600 km is a wide circle and a rock's age a long time, so they can disagree: the
 *  commonest is said first, as what they “mostly say” when it outnumbers the rest together, and each kind gives its count */
export function rocksSay(n: number[]): string {
  const k = n.map((c, i) => [c, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]); if (!k.length) return '';
  const one = (x: number[], first: boolean) => `${ROCK_SAY[x[1]][0]} (${ROCK_SAY[x[1]][1]}, at ${x[0].toLocaleString('en')}${first ? (x[0] === 1 ? ' place' : ' places') : ''})`;
  if (k.length === 1) return `Rocks of this age within 600 km say ${one(k[0], true)}.`;
  const rest = k.slice(1).reduce((a, x) => a + x[0], 0);
  return k[0][0] > rest ? `Rocks of this age within 600 km mostly say ${one(k[0], true)}; others say ${listAnd(k.slice(1).map(x => one(x, false)))}.`
    : `Rocks of this age within 600 km say different things: ${listAnd(k.map((x, i) => one(x, i === 0)))}.`;
}
/** the land as the globe draws it, in words a reader knows (the sketch's classes, Globe3D.tsx `landKind`). No word names a plant before
 *  its time: the sketch gives forest only after the oldest fossil forest and grassland only once grass had spread, and high ground is
 *  “open”, not “above the trees”, since it is drawn in ages with no trees too */
export const LAND_WORD: Record<string, string> = { rainforest: 'wet tropical forest', swamp: 'swamp forest', forest: 'forest', boreal: 'cold-climate forest',
  tundra: 'cold, treeless ground', grassland: 'open grassland', scrub: 'dry scrub', desert: 'desert', bare: 'bare ground', moss: 'low green growth',
  alpine: 'high, open ground', rock: 'bare high rock' };
/** do the rocks and the sketch disagree? Where one kind of climate rock outnumbers the rest together and says dry while the land is drawn as
 *  a forest, or says wet (coal, hot-climate clays) while it is drawn as desert or scrub, the card says so instead of claiming the sketch
 *  follows the rocks (the sketch is pushed by the rocks within about 400 km, not set by them: Morrison, Colorado, 150 Ma) */
export function landOdd(kind: string, n: number[]): boolean {
  const tot = n.reduce((a, c) => a + c, 0), lead = n.findIndex(c => c > tot - c); if (lead < 0) return false;
  const wet = /^(rainforest|swamp|forest|boreal)$/.test(kind), dry = /^(desert|scrub)$/.test(kind);
  return (lead === 1 && wet) || ((lead === 0 || lead === 2) && dry);
}
/** the weather and the land of the place, from what the atlas holds: the world's warmth against today, what the climate rocks of the age
 *  within 600 km say, and what the globe draws the land here as — said as the sketch it is */
export function weatherSay(i: { t: number; land: boolean; warm: string | null; rocks?: number[] | null; kind?: string | null }) {
  const out: string[] = [], w = i.land && i.kind ? LAND_WORD[i.kind] : '';
  if (i.warm && i.t >= 0.0117) out.push(`The world was ${i.warm}.`);
  const says = i.rocks ? rocksSay(i.rocks) : '';
  if (says) out.push(says);
  if (w && says && landOdd(i.kind!, i.rocks!)) out.push(`The globe draws the land here as ${w}. ${i.rocks!.filter(c => c > 0).length > 1 ? 'Most of those rocks say' : 'Those rocks say'} otherwise: the globe’s colours are a sketch of the climate, not a record.`);
  else if (w) out.push(says ? `The globe draws the land here as ${w}: a sketch from the climate of the time and those rocks, not a record.`
    : i.rocks ? `The globe draws the land here as ${w}. That is only a sketch, from how far the place lay from the equator and the sea: no climate rocks of this age are mapped within 600 km.`
    : `The globe draws the land here as ${w}: a sketch of the climate of the time, not a record.`);
  else if (i.rocks && !says && i.land && i.t >= 0.0117) out.push('No climate rocks of this age are mapped within 600 km, so the colour of the land here is only a sketch.');
  return out.join(' ');
}

/** what joins two of the cast: one ate the other in the food web of the time (found, or likely), or the same digs list both */
export interface Tie { k: 'ate' | 'dug'; a: Life; b: Life; found: boolean; word: string; how: string; digs: number }
export function tiesOf(rows: Row[], t: number, together: Together | null, webs: Web[] | null): { ties: Tie[]; web: Web | null } {
  const by = new Map(rows.map(r => [r.x.id, r.x] as [string, Life])), ties: Tie[] = [];
  let web: Web | null = null;
  for (const w of webs || []) { if (!(t <= w.from && t >= w.to)) continue;
    const idOf = (k: string) => { const n = w.nodes.find(q => q.k === k); return n && n.id ? by.get(n.id) : undefined; };
    if (w.nodes.some(n => n.id && by.has(n.id))) web = web || w;
    for (const l of w.links as WebLink[]) { const meal = idOf(l[0]), eater = idOf(l[1]); if (meal && eater) ties.push({ k: 'ate', a: eater, b: meal, found: !!l[2], word: linkWord(w, l), how: l[3] || '', digs: 0 }); } }
  ties.sort((p, q) => +q.found - +p.found);
  const dug: Tie[] = [];
  if (together) for (const a of by.values()) for (const [id, digs] of together.with[a.id] || []) { const b = by.get(id); if (b && digs > 0 && a.id < b.id) dug.push({ k: 'dug', a, b, found: true, word: '', how: '', digs }); }
  dug.sort((p, q) => q.digs - p.digs || (p.a.n + p.b.n < q.a.n + q.b.n ? -1 : 1));
  return { ties: [...ties.slice(0, TIES[0]), ...dug.slice(0, TIES[1])], web };
}

const NOTE = 'Alive at this moment by their cards’ dates, each placed where its nearest fossil site lay then, biggest first. A far site shows the life of the wider region, not of this spot. A shared place and age is not proof that two animals met.';

/** the place as one thought: the weather, what the rocks hold, who stands in, the cast by how each lived, and what joins them */
export function PlaceStory({ t, land, warm, rocks, kind, finds, cast, all, together, webs, onPick, onWeb, help }: { t: number; land: boolean; warm: string | null; rocks?: number[] | null; kind?: string | null;
  finds: { n: number; sites: number } | null | undefined; cast: Cast | null | undefined; all: Life[] | null; together: Together | null; webs: Web[] | null;
  onPick: (x: Life) => void; onWeb: (id: string) => void; help?: ReactNode }) {
  const [more, setMore] = useState(false);
  const hereN = cast && all ? rowsOf(cast, all).filter(r => r.km < SPOT_KM).length : 0;
  const weather = weatherSay({ t, land, warm, rocks, kind }), record = recordSay(finds, t, hereN);
  const groups = cast && all ? groupsOf(cast, all) : [], rows = cast && all ? rowsOf(cast, all) : [];
  const edge = cast && all ? edgeSay(cast, all, t) : '';
  const { ties, web } = tiesOf(rows, t, together, webs), hidden = groups.reduce((n, g) => n + Math.max(0, g.rows.length - FEW), 0);
  return <div className="pl-story">
    {/* two short paragraphs, not one long one: the weather and the land, then what the rocks here hold and which sites stand in */}
    {weather && <p className="pl-say pl-weather">{weather}</p>}
    {(record || (cast && all)) && <p className="pl-say pl-record">{record}{record && cast && all ? ' ' : ''}{cast && all ? standSay(cast, all) : ''}{edge ? ' ' + edge : ''}</p>}
    {cast && all && groups.length > 0 && <>
      <h3 className="pl-h">{castTitle(cast)}{help}</h3>
      {groups.map(g => <div className="pl-group" key={g.k} data-k={g.k}>
        <h4>{g.title}</h4>
        <ul className="pl-cast">{(more ? g.rows : g.rows.slice(0, FEW)).map(r => <li key={r.x.id}><button onClick={() => onPick(r.x)} title={r.x.n + ': ' + siteName(r)}>
          <Sil x={r.x} size={26} /><span className="pc-n">{r.x.n}</span><small className="pc-at">{castSize(r.x) && <><b className="pc-sz">{castSize(r.x)}</b> · </>}{siteName(r) + '\u00a0·\u00a0' + whereWords(r)}</small></button></li>)}</ul>
      </div>)}
      {!more && hidden > 0 && <p className="lf-more"><button className="link pl-all" onClick={() => setMore(true)}>Show all {rows.length}</button></p>}
      {(ties.length > 0 || web) && <>
        <h3 className="pl-h">How they lived together</h3>
        {ties.length > 0 && <div className="lf-meals pl-ties"><ul>{ties.map((x, i) => x.k === 'ate'
          ? <li key={i} className={x.found ? 'found' : 'likely'}><i className="lm-mark" aria-hidden="true" /><span><button className="link lm-name" onClick={() => onPick(x.a)}>{x.a.n}</button> ate <button className="link lm-name" onClick={() => onPick(x.b)}>{x.b.n}</button>. <em>{x.word}{x.how ? ':' : '.'}</em>{x.how ? ' ' + x.how : ''}</span></li>
          : <li key={i} className="found dug"><i className="lm-mark" aria-hidden="true" /><span><button className="link lm-name" onClick={() => onPick(x.a)}>{x.a.n}</button> and <button className="link lm-name" onClick={() => onPick(x.b)}>{x.b.n}</button>. <em>Found together:</em> {x.digs === 1 ? 'one dig lists' : x.digs.toLocaleString('en') + ' digs list'} both, at least.</span></li>)}</ul></div>}
        {web && <p className="lf-webgo"><button className="link" onClick={() => onWeb(web.id)}>Who ate whom then: the whole food web →</button></p>}
      </>}
      <p className="g3-note pl-note">{NOTE}</p>
    </>}
  </div>;
}
