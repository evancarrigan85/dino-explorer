// “The Earth, then” and “Your ancestor, then” (17 Dec 2026). Evan, sending a screenshot of an app that says its moment in a headline, a sentence
// and three figures: “consider some features Google earth has or even apps like this one … We are getting on the right track”.
// One line under the period (the lede) says the moment in words: the shape of the land, its warmth against today, the ice as the map draws it,
// and the eruption or impact of the moment. A tap opens a card: the same in a paragraph whose bold values each open how they are known, at most
// three figures with today's beside each, what was already here, not yet and gone, and the temperature's curve with a sentence that reads it.
// The reader's own line (“Your ancestor then”, the classic page's YOU_LINE) closes the paragraph and leads the “Life then” list.
// Every word is a fixed template filled from numbers this atlas already holds with their papers: no AI and no chance, so the same moment
// gives the same words. A clause appears only when its data exists, and it says what the map draws where that is all the evidence supports
// (“the map draws no ice caps”, never “there was no ice”). app/scripts/check.cjs works every number out again from the engine and the exported
// data (the hook __globe3d.then()).
import { useState, type ReactNode } from 'react';
import { timeWords, periodAt } from './earth';
import { T_MAX } from './TimeDial';
import globeJson from './content/globe.json';
import { Sil, livedWords, alive, type Life, type Paper } from './GlobeLife';
import { Q, type HowId } from './GlobeHow';
import { authors } from './cite';

/** the firsts and lasts of life (content/eras.json, the guardrails): when each first appears in the fossil record, or when a group was last seen */
export interface First { id: string; name: string; first?: number; last?: number; how: string; papers: Paper[] }
/** a span of the reader's own line (tools/source/data_you.js): what their ancestors were then, and the card that stands in (a close cousin) */
export interface YouSpan { from: number; to: number; at: number; what: string; text: string; id: string | null }
const G = globeJson as unknown as { labels: [string, number, number, number, number, number][]; sparks: { name: string; from: number; to: number; kind: 'volcano' | 'impact' }[];
  firsts: First[]; climate: { temp: number[]; today: number; papers: { temp: Paper[]; sea: Paper[]; seas: Paper[] } }; you: { spans: YouSpan[]; papers: Paper[] } };

// what the engine says of a moment (tools/source/engine.js): the sea level of the last 3.6 million years, the share of the continents under the
// sea (540–3 million years ago), and how far the ice the map draws reaches from each pole (iceReach: the caps s, n and their sea ice ss, sn,
// approximate extents; rs, rn the great ice sheets of the Ice Age's records)
export interface IceReach { s: number; n: number; ss: number; sn: number; rs: number; rn: number }
export interface Share { pct: number; high: number; today: number; map: number }
export interface Engine { MAXT: number; seaLevel(t: number): number; seaShare(t: number): Share | null; iceReach(t: number): IceReach; underIce(lat: number, lon: number, t: number): number }
/** a moment's numbers: the temperature, the sea level, the seas over the continents (and today's share of them), the ice then and today, and
    where the oldest map of the land begins */
export interface ThenIn { t: number; T: number | null; sl: number | null; share: Share | null; seas0: number | null; ice: IceReach; ice0: IceReach; maxt: number }
// Earth's average temperature, °C (null before 540 million years ago, where the curve stops): one value a million years (Scotese et al. 2021),
// which hides the Ice Age's swings, so inside the Ice Age the cooling is worked out from the sea level, about 6 °C colder than today when the
// sea was 125 m down
export const tempAt = (t: number, sea: (t: number) => number) => { const C = G.climate; if (t > C.temp.length - 1) return null; if (t < 2.58) return C.today + 6.1 * sea(t) / 125;
  const i = Math.floor(t), k = t - i; return (C.temp[i] * (1 - k) + C.temp[Math.min(C.temp.length - 1, i + 1)] * k) / 10; };
const SEAS_ANY = 100;   // (any moment the coast maps cover: each answer carries today's share with it)
/** a moment's numbers, read from the engine (share: pass it when the globe has it already; null leaves it out, as the lede does) */
export const thenIn = (W: Engine, t: number, share?: Share | null): ThenIn => { const any = W.seaShare(SEAS_ANY);
  return { t, T: tempAt(t, W.seaLevel), sl: t <= 3.6 ? W.seaLevel(t) : null, share: share === undefined ? W.seaShare(t) : share, seas0: any ? any.today : null,
    ice: W.iceReach(t), ice0: W.iceReach(0), maxt: W.MAXT }; };

export const LEDE_MAX = 20, PARA_MAX = 60;   // words: a line on the globe, a paragraph on a card
const DEM_MAX = 540;                         // the elevation maps begin here: before, the land is drawn flat
const GREAT = 10;                            // an ice cap is “great” when it reaches this many degrees farther from its pole than today's
const SEA_SAME = 5, SEA_NEWS = 10;           // metres: the sea within 5 m of today's is “about where it stands now”; the line under the period speaks of it from 10 m
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const bare = (s: string) => s.replace(/\s*\(.*\)$/, '');
const NB = '\u00a0', degC = (v: number | string) => v + NB + '°C', metres = (v: number | string) => v + NB + 'm';   // (a number and its unit never part at a line’s end)
export const isToday = (t: number) => t <= 0.00001;
export const wordCount = (s: string) => (s.match(/\S+/g) || []).length;
const listAnd = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// ── the shape of the land: the atlas's own names for the lands of the age (globe.json labels, as lettered on the globe)
export interface Land { kind: 'none' | 'one' | 'two' | 'great' | 'three' | 'many' | 'ours' | 'shaping'; names: string[] }
export const landAt = (t: number, maxt: number): Land => {
  if (t > maxt) return { kind: 'none', names: [] };
  // (at an edge two names share, the one that begins there holds: 175 million years ago is Laurasia and Gondwana's, no longer Pangaea's)
  const L = G.labels.filter(l => t <= l[3] && (t > l[4] || l[4] === 0)).sort((a, b) => b[5] - a[5]);
  const names = [...new Set(L.map(l => bare(l[0])))];
  if (names.length < 3) return { kind: (['none', 'one', 'two'] as const)[names.length], names };
  const ours = L.filter(l => l[4] === 0).length;                                                       // (names that are today's)
  if (ours === L.length) return { kind: 'ours', names: [] };
  if (ours > 0) return { kind: 'shaping', names: [] };
  const great = [...new Set(L.filter(l => l[5] >= 14).map(l => bare(l[0])))].slice(0, 2);              // (the names the globe letters biggest)
  return great.length ? { kind: 'great', names: great } : names.length === 3 ? { kind: 'three', names } : { kind: 'many', names: names.slice(0, 2) };
};
// (in the line under the period, as a headline says it)
const landWords = (L: Land) => L.kind === 'one' ? `One great land, ${L.names[0]}` : L.kind === 'two' ? `Two great lands, ${listAnd(L.names)}`
  : L.kind === 'great' ? listAnd([...L.names, 'smaller lands']) : L.kind === 'three' ? `Lands named ${listAnd(L.names)}` : L.kind === 'many' ? listAnd([...L.names, 'other lands'])
  : L.kind === 'ours' ? 'The continents we know' : L.kind === 'shaping' ? 'The continents we know are taking shape' : '';

// ── warmth against today
export const warmthOf = (T: number | null) => { if (T == null) return null; const d = T - G.climate.today, n = Math.round(Math.abs(d)), same = Math.abs(d) < 0.75, dir = d > 0 ? 'warmer' : 'colder';
  return { T, d, n, same, dir, say: same ? 'about as warm as today' : `about ${degC(n)} ${dir} than today` }; };

// ── the ice, as the map draws it
export interface Ice { k: 'none' | 'sea' | 'land' | 'all'; say: string; pole: 'North' | 'South' | null; reach: number; today: number }
export const iceOf = (I: IceReach, I0: IceReach): Ice => {
  const N = Math.max(I.n, I.rn), S = Math.max(I.s, I.rs), N0 = Math.max(I0.n, I0.rn), S0 = Math.max(I0.s, I0.rs), pole0 = N0 >= S0 ? 'North' : 'South';
  if (N >= 89.5 && S >= 89.5) return { k: 'all', say: 'ice from pole to pole', pole: null, reach: 90, today: Math.max(N0, S0) };
  if (!(N > 0) && !(S > 0)) { const sn = I.sn > 0, ss = I.ss > 0, pole = I.sn > I.ss ? 'North' : 'South';
    if (!sn && !ss) return { k: 'none', say: 'no ice caps', pole: pole0, reach: 0, today: Math.max(N0, S0) };
    return { k: 'sea', say: sn && ss ? 'sea ice at both poles' : sn ? 'sea ice in the far north' : 'sea ice in the far south', pole, reach: Math.max(I.sn, I.ss), today: pole === 'North' ? N0 : S0 }; }
  const gN = N > 0 && N >= N0 + GREAT, gS = S > 0 && S >= S0 + GREAT, pole = N >= S ? 'North' : 'South';
  const say = N > 0 && S > 0 ? (gN && gS ? 'great ice caps at both poles' : gN ? 'great northern ice sheets' : gS ? 'a great southern ice cap' : 'ice at both poles')
    : S > 0 ? (gS ? 'a great southern ice cap' : 'an ice cap at the South Pole') : gN ? 'a great northern ice cap' : 'an ice cap at the North Pole';
  return { k: 'land', say, pole, reach: Math.max(N, S), today: pole === 'North' ? N0 : S0 };
};
/** how far from a pole, as a share of the way to the equator (90° is all of it): the plain words beside the figure's degrees */
export const wayWords = (deg: number) => { const f = deg / 90;
  return f < 0.2 ? 'a little way towards the equator' : f < 0.2917 ? 'about a quarter of the way to the equator' : f < 0.4167 ? 'about a third of the way to the equator'
    : f < 0.5833 ? 'about halfway to the equator' : f < 0.7083 ? 'about two thirds of the way to the equator' : f < 0.9 ? 'most of the way to the equator' : 'all the way to the equator'; };

// ── the eruption or impact of the moment (globe.json sparks, each with its papers): an impact before an eruption, the shorter window first
export const eventAt = (t: number) => { const on = G.sparks.filter(s => t <= s.from && t >= s.to).sort((a, b) => (a.kind === 'impact' ? 0 : 1) - (b.kind === 'impact' ? 0 : 1) || (a.from - a.to) - (b.from - b.to));
  if (!on.length) return null; const name = on[0].name, show = bare(name);
  return / Traps$/.test(name) ? { name, show, pre: 'The ', now: ' are erupting', then: ' were erupting' }
    : / eruptions$/.test(name) ? { name, show, pre: 'The ', now: ' are under way', then: ' were under way' }
    : / impact$| eruption$/.test(name) ? { name, show, pre: 'The ', now: ' happens about now', then: ' happened about now' }
    : { name, show, pre: '', now: ' erupts about now', then: ' erupted about now' }; };

// ── the sea level of the last 3.6 million years, against today's
export const seaOf = (I: ThenIn) => { if (I.sl == null || isToday(I.t)) return null; const m = Math.round(I.sl), a = Math.abs(m);
  return { m, a, dir: a < SEA_SAME ? 'same' as const : m < 0 ? 'lower' as const : 'higher' as const, news: a >= SEA_NEWS }; };

/** the line under the period: at most 20 words. Land. Warmth; ice. Event. — each only when its data exists */
export const ledeOf = (I: ThenIn): string => {
  if (isToday(I.t)) return `Our Earth today, as satellites see it. Drag the timeline to go back ${(T_MAX / 1000).toFixed(1)} billion years.`;
  if (I.t > I.maxt) return 'No one knows where the land was this far back.';
  const L = landAt(I.t, I.maxt), W = warmthOf(I.T), C = iceOf(I.ice, I.ice0), E = eventAt(I.t), S = seaOf(I), flat = I.t > DEM_MAX;
  const make = (o: { land: boolean; why: boolean; ice: boolean }) => {
    const names = o.land ? landWords(L) : '';
    // (in the Ice Age the sea's fall is the news about the land: the continents are the ones we know)
    const a = S && S.news ? `The sea stands ${metres(S.a)} ${S.dir}` : flat ? (names ? names + ', drawn flat' : 'The land is drawn flat') + (o.why ? ': no heights are known this far back' : '') : names;
    const w = W ? W.say : '', c = o.ice ? 'the map draws ' + C.say : '';
    return [a, w && c ? cap(w) + '; ' + c : cap(w || c), E ? E.pre + E.show + E.now : ''].filter(Boolean).map(s => s + '.').join(' ');
  };
  // over 20 words, the least news goes first: that the map draws no ice, why the land is flat, the lands' names, then the ice
  const ice = C.k !== 'none', tries = [{ land: true, why: true, ice: true }, { land: true, why: true, ice }, { land: true, why: false, ice }, { land: false, why: false, ice }, { land: false, why: false, ice: false }];
  for (const o of tries) { const s = make(o); if (wordCount(s) <= LEDE_MAX) return s; }
  return make(tries[tries.length - 1]);
};

// ── the reader's own line: every moment from 4,567 million years ago to today lies in exactly one span (at a shared edge the older span
// holds, as the classic page's youAt has it)
export const YOU = G.you;
export const youAt = (t: number) => G.you.spans.find(y => t <= y.from && t >= y.to) || G.you.spans[0];
export const youLead = (y: YouSpan) => /^(a|an|one)\b/i.test(y.what) ? 'Your ancestor then' : 'Your ancestors then';
/** under the line: which card is shown, that it is a close cousin and not the ancestor itself, and when it lived (it may be from another time) */
export const shownWords = (x: Life) => x.id === 'sapiens' ? `Shown: ${x.n}, our own species. Its card is for all of us, not the ancestor itself.`
  : `Shown: ${x.n}, a close cousin, not the ancestor itself. It lived ${low(livedWords(x.l))}.`;
/** a span of the line in words: “165 to 66 million years ago”, “4.6 to 1.8 billion years ago”, “300 thousand years ago to today” */
export const spanWords = (a: number, b: number) => { const big = (v: number) => +(v / 1000).toFixed(1), mil = (v: number) => v < 10 ? +v.toFixed(1) : Math.round(v);
  return isToday(b) ? `${low(timeWords(a))} to today` : b >= 1000 ? `${big(a)} to ${big(b)} billion years ago` : a >= 1000 && b >= 1 ? `${big(a)} billion to ${mil(b)} million years ago`
    : b >= 1 ? `${mil(a)} to ${mil(b)} million years ago` : a >= 1 ? `${mil(a)} million to ${Math.round(b * 1000)} thousand years ago` : `${Math.round(a * 1000)} to ${Math.round(b * 1000)} thousand years ago`; };

// ── the paragraph: the same clauses in sentences, at most 60 words; a value in bold opens how it is known
export type Seg = string | { v: string; how?: HowId; spark?: string; you?: true };
/** the reader's town at the moment: its latitude then (null: not on this map), whether that ground was land, and whether ice lay on it */
export interface TownSay { name: string; lat: number | null; land: boolean | null; ice: boolean }
const V = (v: string, how: HowId): Seg => ({ v, how });
const andSegs = (a: Seg[]) => a.flatMap((s, i) => i ? [i === a.length - 1 ? ' and ' : ', ', s] : [s]);
export const segText = (p: Seg[]) => p.map(s => typeof s === 'string' ? s : s.v).join('');
const landSegs = (L: Land): Seg[] => { const n = L.names.map(x => V(x, 'names'));
  return L.kind === 'one' ? ['There was one great land, ', n[0], '.'] : L.kind === 'two' ? ['There were two great lands, ', ...andSegs(n), '.']
    : L.kind === 'great' ? [...andSegs(n), n.length > 1 ? ' were the great lands' : ' was the great land', ', with smaller lands as well.']
    : L.kind === 'three' ? ['The lands named on the map are ', ...andSegs(n), '.'] : L.kind === 'many' ? ['The lands named on the map are ', ...andSegs([...n, 'others']), '.']
    : L.kind === 'ours' ? ['The continents were the ones we know.'] : L.kind === 'shaping' ? ['The continents we know were taking shape.'] : []; };
export const paraOf = (I: ThenIn, town: TownSay | null): Seg[] => {
  const C = iceOf(I.ice, I.ice0), y = isToday(I.t) ? null : youAt(I.t), you: Seg[] = y ? [youLead(y) + ': ', { v: y.what, you: true }, '.'] : [];
  if (isToday(I.t)) return ['This is our Earth today, as satellites see it. Its average warmth, about ', V(degC(G.climate.today), 'climate'), ', is the yardstick for every other moment. The map draws ', V(C.say, 'ice'), '.'];
  if (I.t > I.maxt) return ['No one knows where the land was this far back. The oldest map of the continents begins ', V(`${(I.maxt / 1000).toFixed(1)} billion years ago`, 'land'), '. ', ...you];
  const L = landAt(I.t, I.maxt), W = warmthOf(I.T), E = eventAt(I.t), S = seaOf(I), flat = I.t > DEM_MAX;
  const make = (o: { why: boolean; ice: boolean; who: boolean }) => {
    const out: Seg[][] = [], land = landSegs(L);
    if (land.length) out.push(land);
    if (flat) out.push(['The land is ', V('drawn flat', 'land'), o.why ? ': no heights are known this far back.' : '.']);
    if (S && S.dir !== 'same') out.push(['The sea stood ', V(`${metres(S.a)} ${S.dir}`, 'climate'), ' than today.']);
    const w: Seg[] = W ? (W.same ? ['Earth was ', V('about as warm', 'climate'), ' as today'] : ['Earth was about ', V(`${degC(W.n)} ${W.dir}`, 'climate'), ' than today']) : [];
    const c: Seg[] = o.ice ? [w.length ? ', and the map draws ' : 'The map draws ', V(C.say, 'ice')] : [];
    if (w.length || c.length) out.push([...w, ...c, '.']);
    if (E) out.push([E.pre, { v: E.show, spark: E.name }, E.then + '.']);
    if (town && town.lat != null) { const la = Math.round(Math.abs(town.lat)), ends = la < 2 || la > 87;
      const who = !o.who || /^Ground /.test(town.name) ? 'The ground you follow' : /^My place/.test(town.name) ? 'The ground under your place' : /^A place /.test(town.name) ? 'The ground under that place' : 'The ground under ' + town.name;
      out.push([who + ' lay ', V(la < 2 ? 'on the equator' : la > 87 ? `at the ${town.lat > 0 ? 'North' : 'South'} Pole` : `${la}° ${town.lat > 0 ? 'north' : 'south'}`, 'town'),
        (ends ? '' : ' of the equator') + (town.ice ? ', under the ice' : town.land === true ? ', on land' : town.land === false ? ', under the sea' : '') + '.']); }
    if (you.length) out.push(you);
    return out.flatMap((s, i) => i ? [' ', ...s] : s);
  };
  // over 60 words, the least news goes first: that the map draws no ice, why the land is flat, then a long name for the town
  const ice = C.k !== 'none', tries = [{ why: true, ice: true, who: true }, { why: true, ice, who: true }, { why: false, ice, who: true }, { why: false, ice, who: false }];
  for (const o of tries) { const p = make(o); if (wordCount(segText(p)) <= PARA_MAX) return p; }
  return make(tries[tries.length - 1]);
};

// ── at most three figures: a numeral, a line that says what it means, and today's beside it (at Today they are the yardsticks themselves)
export interface Fig { k: 'warmth' | 'sea' | 'seas' | 'ice'; label: string; num: string; line: string; today: string; how: HowId }
const sign = (v: number) => v > 0 ? '+' : v < 0 ? '−' : '';
export const figsOf = (I: ThenIn): Fig[] => {
  if (I.t > I.maxt) return [];
  const out: Fig[] = [], W = warmthOf(I.T), C = iceOf(I.ice, I.ice0), T0 = G.climate.today, now = isToday(I.t), S = seaOf(I);
  if (W) out.push(now ? { k: 'warmth', label: 'Warmth', num: degC(T0), line: 'Earth’s average warmth.', today: '', how: 'climate' }
    : { k: 'warmth', label: 'Warmth', num: W.same ? degC(0) : sign(W.d) + degC(W.n), line: W.same ? 'About as warm as today.' : `${cap(W.dir)} than today: about ${degC(Math.round(W.T))} on average.`, today: `Today about ${degC(T0)}.`, how: 'climate' });
  if (S) out.push({ k: 'sea', label: 'Sea level', num: sign(S.m) + metres(S.a), line: S.dir === 'same' ? 'About where the sea stands now.' : `The sea stood ${S.dir} than it does now.`, today: 'Measured from today’s sea.', how: 'climate' });
  else if (now && I.seas0 != null) out.push({ k: 'seas', label: 'Seas', num: `${Math.round(I.seas0)}%`, line: 'of the continents lie under the sea: their drowned edges.', today: '', how: 'climate' });
  else if (I.share) out.push({ k: 'seas', label: 'Seas', num: `${Math.round(I.share.pct)}%`, line: 'of the continents lay under the sea.', today: 'As the map of that time draws it.', how: 'climate' });
  const r0 = Math.round(C.today), today = now ? '' : r0 > 0 ? `Today about ${r0}°.` : 'Today the map draws none there.';
  out.push(C.k === 'none' ? { k: 'ice', label: 'Ice', num: 'None', line: 'The map draws no ice caps.', today: `Today its ice reaches about ${r0}° from the ${C.pole} Pole.`, how: 'ice' }
    : C.k === 'all' ? { k: 'ice', label: 'Ice', num: '90°', line: 'from each pole: the map draws ice from pole to pole.', today, how: 'ice' }
    : { k: 'ice', label: 'Ice', num: `${Math.round(C.reach)}°`, line: `from the ${C.pole} Pole, ${wayWords(C.reach)}: ${C.k === 'sea' ? 'sea ice only, as the map draws it' : 'how far the map draws ice'}. Approximate.`, today, how: 'ice' });
  return out;
};

// ── already here, not yet, gone: the guardrails' table (as each plate of “The periods, painted” shows it, in its words), the nearest few of each
export const gap = (d: number) => { const th = Math.round(d * 1000);   // (999,600 years is “1 million years”, never “1,000 thousand”)
  return th < 1000 ? th.toLocaleString('en') + ' thousand years' : d >= 1000 ? +(d / 1000).toFixed(1) + ' billion years' : (+(d < 10 ? d.toFixed(1) : Math.round(d))).toLocaleString('en') + ' million years'; };
export interface StageRow { id: string; name: string; say: string; at: number }
export const stageOf = (t: number) => { const near = (d: number) => d < Math.max(t * 0.02, 0.001), row = (f: First, say: string): StageRow => ({ id: f.id, name: bare(f.name), say, at: (f.first ?? f.last)! });
  return { here: G.firsts.filter(f => f.first != null && f.first >= t).sort((a, b) => a.first! - b.first!).slice(0, 3).map(f => row(f, near(f.first! - t) ? 'just appearing' : 'for ' + gap(f.first! - t))),
    yet: G.firsts.filter(f => f.first != null && f.first < t).sort((a, b) => b.first! - a.first!).slice(0, 2).map(f => row(f, 'in ' + gap(t - f.first!))),
    gone: G.firsts.filter(f => f.last != null && f.last > t).sort((a, b) => a.last! - b.last!).slice(0, 2).map(f => row(f, near(f.last! - t) ? 'just gone' : 'for ' + gap(f.last! - t))) }; };

// ── the curve, read in a sentence: where this moment's warmth stands among every million years of the record
export const tempRank = (T: number) => { let below = 0; for (const v of G.climate.temp) if (v / 10 < T) below++; return below / G.climate.temp.length; };
export const readTemp = (T: number | null) => { const span = `the last ${G.climate.temp.length - 1} million years`;
  if (T == null) return `The record of Earth’s warmth stops ${G.climate.temp.length - 1} million years ago. This atlas gives no temperature for this moment.`;
  const f = tempRank(T), k = Math.round(f * 10);
  return f >= 0.95 ? `Warmer than almost every moment of ${span}.` : f <= 0.05 ? `Colder than almost every moment of ${span}.` : k === 5 ? `Near the middle: warmer than about half the moments of ${span}.`
    : k > 5 ? `Warmer than about ${k} in 10 moments of ${span}.` : `Colder than about ${10 - k} in 10 moments of ${span}.`; };

/** everything the lede and the card say of a moment, as plain data (the hook __globe3d.then(): the checks work each number out again) */
export const thenOf = (I: ThenIn, town: TownSay | null, life: Life[] | null) => { const para = paraOf(I, town), y = isToday(I.t) ? null : youAt(I.t), x = y && y.id && life ? life.find(l => l.id === y.id) || null : null, lede = ledeOf(I);
  const C = iceOf(I.ice, I.ice0);
  return { t: I.t, lede, ledeWords: wordCount(lede), para: segText(para), paraWords: wordCount(segText(para)), bold: para.filter(s => typeof s !== 'string'), figs: figsOf(I), stage: stageOf(I.t), read: readTemp(I.T),
    you: y && { from: y.from, to: y.to, what: y.what, id: y.id, lead: youLead(y), shown: x ? shownWords(x) : null, alive: x ? alive(x, I.t) : null, lived: x ? x.l : null, hom: x ? !!x.hom : null },
    raw: { T: I.T, today: G.climate.today, sl: I.sl, share: I.share, seas0: I.seas0, ice: I.ice, ice0: I.ice0, iceSay: C.say, iceKind: C.k, land: landAt(I.t, I.maxt), event: eventAt(I.t)?.name ?? null,
      rank: I.T == null ? null : tempRank(I.T), maxt: I.maxt } }; };

const cite = (ps: Paper[]) => ps.map((r, i) => <span key={r.key}>{i ? '; ' : ''}<a href={'https://doi.org/' + r.d} target="_blank" rel="noopener" title={r.t}>{authors(r.a, r.n, r.b)} {r.y}</a></span>);

// the temperature through the last 540 million years, the moment marked
export const TempChart = ({ t, T }: { t: number; T: number | null }) => { const C = G.climate, n = C.temp.length - 1, W0 = 300, H0 = 84, L0 = 30, x = (a: number) => L0 + (n - a) / n * (W0 - L0 - 8), y = (v: number) => 6 + (34 - v) / 25 * (H0 - 22);
  return <svg className="g3-tc" viewBox={`0 0 ${W0} ${H0}`} role="img" aria-label="Earth’s average temperature over the last 540 million years, with this moment marked">
    {[30, 10].map(v => <text key={v} x={L0 - 4} y={y(v) + 3} textAnchor="end">{v} °C</text>)}
    <line x1={L0} x2={W0 - 8} y1={y(C.today)} y2={y(C.today)} className="today" />
    <path d={C.temp.map((v, a) => (a ? 'L' : 'M') + x(a).toFixed(1) + ' ' + y(v / 10).toFixed(1)).join('')} />
    {T != null && <><line x1={x(t)} x2={x(t)} y1={4} y2={H0 - 16} className="now" /><circle cx={x(t)} cy={y(T)} r={3.4} /></>}
    <text x={L0} y={H0 - 3}>540 million years ago</text><line x1={160} x2={176} y1={H0 - 6.5} y2={H0 - 6.5} className="today" /><text x={180} y={H0 - 3}>today’s {C.today} °C</text>
    <text x={W0 - 8} y={H0 - 3} textAnchor="end">now</text></svg>; };

/** the card: an eyebrow and a headline, the paragraph, the figures, what was here, and the curve with the sentence that reads it */
export function ThenCard({ I, town, life, onClose, onHow, onSpark, onLife }: { I: ThenIn; town: TownSay | null; life: Life[] | null; onClose: () => void; onHow: (id: HowId) => void;
  onSpark: (name: string) => void; onLife: (x: Life) => void }) {
  const [fact, setFact] = useState<string | null>(null);
  const t = I.t, per = periodAt(t), now = isToday(t), para = paraOf(I, town), figs = figsOf(I), st = stageOf(t), C = G.climate, y = now ? null : youAt(t), yx = y && y.id && life ? life.find(l => l.id === y.id) || null : null;
  const F = fact ? G.firsts.find(f => f.id === fact) : null, S = seaOf(I);
  const rows = (label: string, list: StageRow[], none: string) => <div className="th-grp" data-k={label}><h3>{label}</h3>
    {list.length ? <ul>{list.map(r => <li key={r.id}><button className="th-n" aria-expanded={fact === r.id} onClick={() => setFact(f => f === r.id ? null : r.id)}>{r.name}</button><span className="th-say">{r.say}</span></li>)}</ul>
      : <p className="th-say">{none}</p>}</div>;
  return <aside className="g3-info g3-then" aria-live="polite" aria-label={now ? 'The Earth, now' : 'The Earth, then'}>
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    {/* (the period and the time each keep to one line: on a narrow card the time goes under the period whole, and the “·” between them shows
        only while they share a line, so no “AGO” is left alone and no “·” ends a line) */}
    <div className="th-eyebrow"><i style={{ background: per ? per.color : undefined }} aria-hidden="true" /><span className="th-eb"><span className="th-ebs">
      {per && <span>{per.name}</span>}<span>{per && <span className="th-sep"> · </span>}{timeWords(t)}</span></span></span></div>
    <h2 className="th-head">{now ? 'The Earth, now' : 'The Earth, then'}<Q id="then" onOpen={onHow} /></h2>
    {/* (a value in bold opens how it is known: its “?” part with the papers, the eruption's own card, or the card of the ancestor's stand-in) */}
    <p className="th-para">{para.map((s, i) => { if (typeof s === 'string') return s; const go = () => s.how ? onHow(s.how) : s.spark ? onSpark(s.spark) : yx ? onLife(yx) : onHow('you');
      // (a span, not a button: a button is one box and cannot wrap, so a long value took a line of its own and left its full stop on the next)
      return <span key={i} role="button" tabIndex={0} className="th-v" data-opens={s.how || (s.spark ? 'spark' : yx ? 'life' : 'you')} onClick={go}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}>{s.v}</span>; })}</p>
    {figs.length > 0 && <div className="th-figs" data-n={figs.length}>{figs.map(f => <div className="th-fig" key={f.k} data-k={f.k}>
      <span className="th-lab"><i aria-hidden="true" />{f.label}<Q id={f.how} onOpen={onHow} /></span><b>{f.num}</b><span className="th-txt"><span className="th-line">{f.line}</span>{f.today && <span className="th-today">{f.today}</span>}</span></div>)}</div>}
    {now && figs.length > 0 && <p className="g3-note th-yard">These are today’s own. Every other moment is measured against them.</p>}
    <div className="th-stage">{rows('Already here', st.here, 'Nothing on this list yet.')}{rows('Not yet', st.yet, 'Everything on this list is here.')}{st.gone.length > 0 && rows('Gone', st.gone, '')}</div>
    {F && <p className="th-fact" role="status"><b>{bare(F.name)}.</b> {F.first != null ? 'First known ' : 'Last seen '}{low(timeWords(F.first ?? F.last!))}. {F.first != null ? 'The oldest evidence found so far: ' : 'The youngest evidence found so far: '}{F.how}.
      {' '}How we know: {cite(F.papers)}.</p>}
    <p className="g3-note th-rule">From the oldest fossil known of each, and the youngest of each that died out. Tap a name for its paper. A date here moves only with a new paper.</p>
    <div className="th-eyebrow th-sub">Warmth through time</div>
    <p className="th-read">{readTemp(I.T)}</p>
    <TempChart t={t} T={I.T} />
    {I.T != null && <p className="src">Earth’s average temperature {now ? <>is about {C.today} °C</> : <>was about {Math.round(I.T)} °C, against about {C.today} °C today</>}.
      {t < 2.58 && !now ? <> In the Ice Age the temperature swung with the ice, faster than this curve can show. So here it is worked out from the sea level: about 6 °C colder than today when the sea was 125 m down.</> : null}
      {' '}How we know: {cite(C.papers.temp)}. Worked out from the chemistry of fossil shells and from the rocks that only form in some climates.</p>}
    {S && <p className="src">{S.dir === 'same' ? 'The sea stood about where it stands today.' : `The sea stood about ${S.a} m ${S.dir} than today${S.m <= -SEA_NEWS ? ': land around today’s coasts, under the sea now, was dry ground' : ''}.`}
      {' '}How we know: {cite(C.papers.sea)}.</p>}
    {/* (no “today” set beside it: today's map is of the measured sea floor and the older maps are worked out, so the two shares do not count quite the
        same thing: between today's map and the one of 5 million years ago the share falls from about 25% to about 19%, more than the sea moved) */}
    {I.share && <p className="src">About {Math.round(I.share.pct)}% of the continents lay under the sea, as the map of that time draws it. When the sea rose highest in that time, about {Math.round(I.share.high)}%.
      The continents here include their drowned edges, down to about 1,400 m. From the map of the land and sea of about {I.share.map} million years ago.
      Today’s map, counted the same way, gives about {Math.round(I.share.today)}%, but it is not set beside this number: today’s sea floor is measured and an older one is worked out, so the two maps do not count quite the same thing. How we know: {cite(C.papers.seas)}.</p>}
    {now && I.seas0 != null && <p className="src">About {Math.round(I.seas0)}% of the continents lie under the sea today. The continents here include their drowned edges, down to about 1,400 m. How we know: {cite(C.papers.seas)}.</p>}
  </aside>;
}

/** the pinned first row of “Life then”: the reader's own line at the moment, and the card that stands in for it (words only where none does) */
export function YouRow({ t, life, onOpen, help }: { t: number; life: Life[] | null; onOpen: (x: Life) => void; help?: ReactNode }) {
  if (isToday(t)) return null;
  const y = youAt(t), x = y.id && life ? life.find(l => l.id === y.id) || null : null;
  const body = <><span className="lf-you-pic">{x ? <Sil x={x} size={34} /> : <i className="lf-you-dot" aria-hidden="true" />}</span>
    <span className="lf-you-txt"><span className="lf-you-k">{youLead(y)}</span><span className="lf-you-what">{cap(y.what)}</span>
      <span className="lf-you-shown">{x ? shownWords(x) : 'Words only: no card in this atlas stands in this far back.'}</span></span></>;
  return <div className="lf-you" data-id={y.id || ''}>{x ? <button className="lf-you-b" onClick={() => onOpen(x)} title={'Open ' + x.n}>{body}</button> : <div className="lf-you-b">{body}</div>}{help}</div>;
}

/** on the card of an animal that stands in for the reader's ancestor: the span's own words, that it is a cousin, the line's papers, and a way to its time */
export function YouNote({ x, t, onTime, help }: { x: Life; t: number; onTime: () => void; help?: ReactNode }) {
  const y = G.you.spans.find(s => s.id === x.id); if (!y) return null;
  return <div className="lf-you-note">
    <div className="th-eyebrow">Your ancestor, {spanWords(y.from, y.to)}{help}</div>
    <p>{y.text}</p>
    <p className="g3-note">{x.id === 'sapiens' ? 'This card is for our whole species, not the ancestor itself.' : <>{x.n} is shown as a close cousin from the fossil record, not the ancestor itself. The real ancestor has almost certainly never been found, and could not be told apart if it were.</>}
      {' '}The line follows {cite(G.you.papers)}.</p>
    {!alive(x, t) && <p className="lf-you-go"><button className="link" onClick={onTime}>Take me to its time →</button><span className="g3-note"> The gold area of its digs shows only while it is alive.</span></p>}
  </div>;
}
