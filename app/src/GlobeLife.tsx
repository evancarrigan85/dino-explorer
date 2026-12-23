// Life on the living globe (Evan, 7 Dec 2026: “For animals and species we should see timelines, branches etc”): every animal card of
// the atlas and every member of the human family (app/public/data/life.json, made by scripts/export-content.mjs from content/animals,
// data_hominins.js, the silhouettes, the fossil record and the verified papers). The globe pins each one's fossil sites where they lay
// (Globe3D.tsx); here are the list of life at a moment, each with its span on a strip of time, the card of one animal, and its branch of
// the family through time. Nothing here is new evidence: it is the old page's cards, said the same way.
import { Fragment, useState, type ReactNode, type CSSProperties } from 'react';
import { timeWords } from './Home';
import { authors } from './cite';
import { Beside, besideHasOutline } from './GlobeBeside';
import { Creature } from './creatures/Creature';
import { familyOf, familyHref, GoHome } from './FamilyView';

export interface Paper { key: string; a: string; b?: string; n: number; y: number; t: string; j: string; d: string }
export interface Home { id: string; name: string; t: number; who: string; side?: boolean }
export interface Life {
  id: string; n: string; nick?: string; e: string; t: [number, number]; g: string; c: string; d: string; sz: string; hab?: string; l: string; f: string; k?: string; db?: string;
  tx?: string; dis?: string; s: [number, number, string, [number, number, string]?][]; per?: string; hom?: boolean; pn?: number; refs: Paper[];
  p?: [string, number, number, number, string, number, string, string, [number, number, number, number, number, number, number]?];   // picture, level (0 the animal, 1 one of its group, 2 a relative), w, h, artist, licence, shows, PhyloPic id,
                                                                        // and the outline's own measures (tools/build_sil_extent.py): its length in pixels along the line of its body (0: cannot be laid to a length), upright or not, its ink's box x, y, w, h, its back's height
  w?: 'l' | 'f' | 's' | 'a';                                            // where it lived, read from its card (scripts/realm-of.mjs): on land, in or by fresh water, in the sea, in the air
  len?: number; lk?: 'w' | 't' | 's' | 'a' | 'sh'; lq?: string;         // the one size its drawing is laid out by, from the card's own words (scripts/size-of.mjs): metres; what it measures (none: long; w: a wingspan);
                                                                        // how the card hedges it (u up to, o or more, n under, p perhaps)
  sc?: Home[];                                                          // the living scenes it is in
  r?: [number, number, string, number, number, string];                 // fossils, dig sites, who named it, oldest and youngest rocks (Ma), its genus there
}
let LIFE: Promise<Life[]> | null = null;
export const loadLife = () => LIFE || (LIFE = fetch(import.meta.env.BASE_URL + 'data/life.json').then(r => { if (!r.ok) throw new Error('life ' + r.status); return r.json() as Promise<Life[]>; })
  .catch(e => { LIFE = null; throw e; }));
// alive at a moment, with a little slack (2% of the age; as the old page's timeline allows a few pixels), and never more than 50 years near
// today: a wider floor put the dodo, the thylacine and the last mammoths on today's globe and mammoths in Roman times
export const alive = (x: Life, t: number) => { const pad = Math.max(0.00005, t * 0.02); return t <= x.t[0] + pad && t >= x.t[1] - pad; };
// a fossil site may carry the age of its own rocks, with the paper that dated them (the fourth part of a card's site: oldest, youngest, key): it
// stands for the animal only within that age. A site with none stands for the animal's whole life, as before.
export const standsAt = (s: Life['s'][number], t: number) => !s[3] || (t <= s[3][0] && t >= s[3][1]);
/** the time to open an animal at, when it is not alive now: the middle of its life, or of its first site's rocks if no site is of that age */
export const homeT = (x: Life) => { const m = (x.t[0] + x.t[1]) / 2, a = x.s.length && !x.s.some(s => standsAt(s, m)) ? x.s[0][3]! : null, q = a ? (Math.min(a[0], x.t[0]) + Math.max(a[1], x.t[1])) / 2 : m; return q; };
export const GROUP: Record<string, string> = { dino: 'Dinosaurs', bird: 'Birds', ptero: 'Pterosaurs', marine: 'Sea reptiles', croc: 'Crocodile line', reptile: 'Reptiles',
  synapsid: 'Proto-mammals', mammal: 'Mammals', hominin: 'Human family', amphib: 'Amphibians', fish: 'Fishes', invert: 'Invertebrates', plant: 'Plants & fungi', micro: 'Microbes' };
const DIET: Record<string, string> = { unknown: 'How it fed is unknown', sun: 'Makes its own food from sunlight', absorb: 'Breaks down dead matter', herb: 'Plant-eater', carn: 'Meat-eater',
  omni: 'Eats both', pred: 'Predator', filter: 'Filter feeder' };
const LIC: [string, string][] = [['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'], ['public domain', 'https://creativecommons.org/publicdomain/mark/1.0/'],
  ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'], ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/']];
// (made absolute: a url() inside a CSS variable is read against the stylesheet that uses it, which the built app keeps in assets/)
export const silUrl = (k: string) => `url(${new URL(import.meta.env.BASE_URL + 'tiles/sil/p/' + k + '.png', document.baseURI).href})`;
export const ago = (t: number) => t <= 0.00001 ? 'today' : timeWords(t).replace(/ ago$/, '');
// (ages in words, as the rest of the atlas says them: “MYA” and “Myr” are a scientist's shorthand, and the share eval found them on the cards)
const short = (t: number, ago = ' ago') => t <= 0.00001 ? 'now' : t < 0.0117 ? Math.round(t * 1e6).toLocaleString('en') + ' years' + ago : t < 1 ? Math.round(t * 1000) + ' thousand years' + ago
  : (t < 10 ? +t.toFixed(1) : Math.round(t)) + ' million years' + ago;
const tick = (t: number) => short(t, '').replace(/ years$/, '');
// (the life list's axis as one line, “126 → 68 million years ago”: two ends in words did not fit beside each other on a phone)
const span = (a: number, b: number) => { const y = short(b); if (y === 'now') return short(a) + ' → now';
  const x = tick(a), u = x.match(/ (million|thousand)$/); return (u && y.endsWith(u[0] + ' years ago') ? x.slice(0, -u[0].length) : x) + ' → ' + y; };
/** a card's “when it lived”, from the cards' shorthand (“~68–66 MYA”) into words (“About 68–66 million years ago”) */
export const livedWords = (l: string) => {
  const bn = (x: string) => { const v = +x.replace(/,/g, ''); return v >= 1000 ? String(+(v / 1000).toFixed(2)) : x; };
  const w = l.replace(/(\d)-(\d)/g, '$1–$2').replace(/^(~?\s*[\d,.]+)–present$/i, '$1 MYA to today').replace(/\s*MYA–present$/i, ' MYA to today').replace(/\s*MYA–/g, ' million–')
    .replace(/([\d,.]+\+?)(–([\d,.]+))?\s*MYA\b/g, (m, a: string, _b, c?: string) => +a.replace(/,/g, '') >= 1000 && (!c || +c.replace(/,/g, '') >= 1000)
      ? bn(a) + (c ? '–' + bn(c) : '') + ' billion years ago' : a + (c ? '–' + c : '') + ' million years ago').replace(/~\s*/g, 'about ');
  return w.charAt(0).toUpperCase() + w.slice(1);
};
export const best = (a: Life, b: Life) => (b.pn || 0) - (a.pn || 0) || a.n.localeCompare(b.n);
export const pathOf = (x: Life) => x.c.split(' › ');

/** an animal's picture: its PhyloPic silhouette (a mask, so it takes the page's colour), or its emoji */
// a pin's letters where an animal has no outline (the classic view's `monogram`): the first letter of its name; for the human family the
// letters of its genus, as the books' tables abbreviate them. A colour emoji among the white outlines read as another manner of pin.
const HOM_MARK: Record<string, string> = { Homo: 'H', Australopithecus: 'Au', Paranthropus: 'P', Ardipithecus: 'Ar', Sahelanthropus: 'S', Orrorin: 'O', Kenyanthropus: 'K', Humans: 'H' };
export const monoOf = (x: Life) => { const g = x.n.replace(/^[^A-Za-z]+/, '').split(/[\s(]/)[0] || '?'; return x.g === 'hominin' ? HOM_MARK[g] || g.charAt(0).toUpperCase() : g.charAt(0).toUpperCase(); };
export function Sil({ x, size, className }: { x: Life; size: number; className?: string }) {
  if (!x.p) return <span className={'lf-sil lf-emoji ' + (className || '')} style={{ width: size, height: size, fontSize: size * 0.72 }} role="img" aria-label={x.n}>{x.e}</span>;
  const [k, , w, h] = x.p, sc = size / Math.max(w, h), u = silUrl(k);
  return <span className={'lf-sil ' + (className || '')} role="img" aria-label={x.n} style={{ width: size, height: size }}>
    <i style={{ width: w * sc, height: h * sc, WebkitMaskImage: u, maskImage: u }} /></span>;
}

/** what the Paleobiology Database holds of it (the old page's recLine, in words) */
function recWords(x: Life) {
  const r = x.r; if (!r) return null;
  const [n, sites, attr, fa, la, g] = r, m = /^(.*?)\s+(\d{4})$/.exec(attr || '');
  const rocks = la <= 0.0117 ? `in rocks from ${ago(fa)} old up to today` : fa < 1 ? `in rocks ${Math.round(fa * 1000)}–${Math.round(la * 1000)} thousand years old`
    : `in rocks ${fa < 10 ? +fa.toFixed(1) : Math.round(fa)}–${la < 1 ? Math.round(la * 1000) + ' thousand' : (la < 10 ? +la.toFixed(1) : Math.round(la))} million years old`;
  return <p className="lf-rec">The Paleobiology Database, where scientists record fossil finds, lists <b>{n === 1 ? 'one fossil' : n.toLocaleString('en') + ' fossils'}</b> of <i>{g}</i> from{' '}
    <b>{sites === 1 ? 'a single dig site' : sites.toLocaleString('en') + ' dig sites'}</b>, {n >= 5 ? 'most of them ' : ''}{rocks}.
    {m && <> It was named by {m[1].replace(/ et al\.$/, ' and colleagues')} in {m[2]}.</>}{' '}
    <a href={`https://paleobiodb.org/classic/checkTaxonInfo?taxon_name=${encodeURIComponent(g)}`} target="_blank" rel="noopener">See the record ↗</a></p>;
}

/** a strip of time from `from` (older, left) to `to`, with the moment marked: each row is one animal's span, cut where the strip ends */
function strip(from: number, to: number) { const x = (t: number) => Math.max(0, Math.min(100, (from - t) / (from - to) * 100)); return x; }

export function LifeList({ t, all, onPick, onClose, help, lead }: { t: number; all: Life[] | null; onPick: (x: Life) => void; onClose: () => void; help?: ReactNode; lead?: ReactNode }) {
  if (!all) return <aside className="g3-info lf"><button className="x" onClick={onClose} aria-label="Close">✕</button><h2>Life at this moment</h2><p className="g3-note">Gathering the animals…</p></aside>;
  const now = all.filter(x => alive(x, t)).sort(best);
  const hw = Math.max(t * 0.3, t < 0.05 ? 0.02 : 1), from = t + hw, to = Math.max(0, t - hw), X = strip(from, to);
  const groups = [...new Set(now.map(x => x.g))];
  return <aside className="g3-info lf" aria-label="Life at this moment">
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    <h2>Life {t <= 0.00001 ? 'today' : timeWords(t)}{help}</h2>
    <p className="lf-sub" title={groups.length > 1 ? groups.map(g => GROUP[g] || g).join(', ') : undefined}>{now.length ? <>{now.length} of this atlas’s animals and plants {t <= 0.00001 ? 'are alive today' : 'lived then'}. Best known first.</> : 'None of this atlas’s animals is known from this moment.'}</p>
    {/* (the reader's own line leads the list, GlobeThen.tsx YouRow; the count's sentence is shorter to make its room, the groups in its tooltip) */}
    {lead}
    {/* (the key to a row's bar and tick stands by the strip's own words, above the first row: at the list's foot, where the note says it in full,
        nobody had read it; the judges on a phone, 17 Dec 2026) */}
    {now.length > 0 && <div className="lf-axis keyed"><span className="lf-key"><i className="kb" aria-hidden="true" />when it lived<i className="kn" aria-hidden="true" />this moment</span><span className="lf-axspan">{span(from, to)}</span></div>}
    <ol className="lf-list">{now.map(x => { const a = X(x.t[0]), b = X(x.t[1]);
      return <li key={x.id}><button onClick={() => onPick(x)} title={x.n + ' — ' + livedWords(x.l)}>
        <Sil x={x} size={34} /><span className="lf-name">{x.n}</span>
        <span className="lf-track"><span className={'lf-bar' + (x.t[0] > from ? ' more-old' : '') + (x.t[1] < to ? ' more-new' : '')} style={{ left: a + '%', width: Math.max(1.5, b - a) + '%' }} /><span className="lf-now" style={{ left: X(t) + '%' }} /></span>
        {/* (a line of its own under the name and the bar, never cut: “Fishes · about 107–73 mil…” told nobody when) */}
        <small className="lf-when">{GROUP[x.g] || x.g} · {livedWords(x.l)}</small>
      </button></li>; })}</ol>
    {now.length > 0 && <p className="g3-note">Each bar is when it lived, on a strip from {ago(from)} to {to <= 0.00001 ? 'today' : ago(to)} ago; the line is this moment. Its fossil sites are pinned on the globe where they lay.</p>}
  </aside>;
}

// (world: “Found alongside” and “What it ate, and what ate it”, GlobeTogether.tsx; siteThen: where each fossil site lay in its time, in words,
// and moved: the sentence on two sites the plates have carried apart or together, both worked out by Globe3D.tsx from the plate model)
export function LifeCard({ x, t, tree, range, rangeKm, onTree, onBranch, onSite, onPlace, backWord, onBack, onClose, help, you, world, siteThen, moved }: { x: Life; t: number; tree?: [Tree, string] | null;
  range?: Ranges[string] | null; rangeKm?: number; onTree?: () => void; onBranch: (path: string) => void; onSite: (i: number) => void; onPlace?: (i: number) => void; backWord?: string; onBack?: () => void; onClose: () => void; help?: ReactNode; you?: ReactNode;
  world?: ReactNode; siteThen?: (string | null)[] | null; moved?: ReactNode }) {
  const path = pathOf(x), here = alive(x, t);
  const lv = x.p ? x.p[1] : 0;
  return <aside className="g3-info lf lf-card" aria-label={x.n}>
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    {onBack && <button className="lf-back" onClick={onBack}>← {backWord || 'Back'}</button>}
    <h2 className="lf-h2">{!besideHasOutline(x) && <Sil x={x} size={30} className="lf-h2sil" />}{x.n}</h2>{x.nick && <div className="lf-nick">{x.nick}</div>}
    {familyOf(x.id) && <a className="dio-fam" href={familyHref(x.id)}><Creature id={x.id} scene={familyOf(x.id)!.land} label={x.n + ', drawn in code'} /><b>Meet the {familyOf(x.id)!.short} family <span aria-hidden="true">→</span></b></a>}
    {x.sc && <GoHome h={x.sc[0]} folk={familyOf(x.id)?.tall} />}
    <Beside key={x.id} x={x} help={help} />
    <p className="lf-kind"><span>{[GROUP[x.g] || x.g, DIET[x.d] || x.d, ...(x.per && !x.hom ? [x.per[0].toUpperCase() + x.per.slice(1)] : [])].map((w, i) => <b key={i}>{w}</b>)}</span></p>
    <p className="lf-lived"><b>{livedWords(x.l)}</b>{here ? ' — alive at this moment.' : ' — not at this moment.'}</p>
    {/* (what the gold on the globe is, said where the card opens, not only far down it; the blind judges, 17 Dec 2026) */}
    {here && range !== undefined && (range || x.s.some(s => standsAt(s, t))) && <p className="lf-gold"><i className="lf-swatch" aria-hidden="true" />Gold on the globe: where its fossils have been found.</p>}
    <dl className="lf-dl"><dt>Size</dt><dd>{x.sz}</dd>{x.hab && <><dt>Lived in</dt><dd>{x.hab}</dd></>}</dl>
    {you}
    <p>{x.f}</p>
    {(x.k || x.r) && <><h3>How do we know?</h3>{x.k && <p>{x.k}</p>}{recWords(x)}</>}
    {x.db && <><h3>Still argued</h3><p>{x.db}</p></>}
    {world}
    <h3>Its branch of the family</h3>
    <nav className="lf-path" aria-label="Its family, from the widest group to the narrowest">{path.map((p, i) => <button key={i} onClick={() => onBranch(path.slice(0, i + 1).join(' › '))}>{p}</button>)}</nav>
    {tree && onTree && <p className="lf-treego"><button className="link" onClick={onTree}>Its family tree: {tree[1]}, on {tree[0].title.replace(/^The /, 'the ')} →</button></p>}
    {x.tx && <p className="g3-note">In the scientists’ terms: {x.tx}</p>}
    <h3>Where its fossils were found</h3>
    {range !== undefined && x.s.length > 0 && <p className="lf-range"><i className="lf-swatch" aria-hidden="true" />{here
      ? <>The gold area on the globe is where its fossils have been dug up: {range ? <>the places below and {range.n === 1 ? 'one dig site' : range.n + ' dig sites'} in the Paleobiology Database</> : 'the places below'}, each shown where it lay at this moment, with about {rangeKm} km round it.</>
      : <>At its own time, a gold area on the globe shows where its fossils have been dug up.</>}
      {' '}That is where it is known from, not all of where it lived: fossils turn up only where rock of its time survived and someone looked. The area takes in land and sea alike.
      {range && range.of > range.n && <> {range.of - range.n} more of the {range.of} dig sites the database lists for it are not drawn yet: this atlas’s copy keeps only the first three kinds found at each dig.</>}
      {!range && !x.hom && <> No dig site in this atlas’s copy of the Paleobiology Database lists it by name.</>}</p>}
    <ul className="lf-sites">{x.s.map((s, i) => <li key={i}><button onClick={() => onSite(i)}>{s[2]}</button><span>today {Math.abs(s[0]).toFixed(1)}°{s[0] >= 0 ? 'N' : 'S'}, {Math.abs(s[1]).toFixed(1)}°{s[1] >= 0 ? 'E' : 'W'}</span>
      {siteThen && siteThen[i] && <em className="lf-then">{siteThen[i]}</em>}
      {s[3] && <em className="lf-then">in rocks {s[3][0]} to {s[3][1]} million years old</em>}
      {onPlace && here && standsAt(s, t) && <button className="link lf-who" onClick={() => onPlace(i)}>Who else lived here? →</button>}</li>)}</ul>
    {moved}
    {x.dis && <><h3>Found by</h3><p>{x.dis}</p></>}
    {x.refs.length > 0 && <><h3>Papers</h3><ul className="lf-refs">{x.refs.map(r => <li key={r.key}>{authors(r.a, r.n, r.b)} ({r.y}). <i>{r.t}</i>. {r.j}. <a href={'https://doi.org/' + r.d} target="_blank" rel="noopener">doi:{r.d}</a></li>)}</ul></>}
    {x.p && <p className="g3-note lf-credit">{lv === 2 ? <>This is the outline of a relative, <i>{x.p[6]}</i>: there is no free drawing of {x.n} itself yet. </> : lv === 1 ? <>This is one member of the group, <i>{x.p[6]}</i>. </> : null}
      Silhouette by <a href={'https://www.phylopic.org/images/' + x.p[7]} target="_blank" rel="noopener">{x.p[4] || 'an unnamed artist'}</a>{' '}
      (<a href={(LIC[x.p[5]] || LIC[0])[1]} target="_blank" rel="noopener">{(LIC[x.p[5]] || LIC[0])[0]}</a>), from PhyloPic.</p>}
  </aside>;
}

/** one branch of the family through time: every member in this atlas as a bar, oldest at the top, the moment as a line; its narrower branches below */
export function Branch({ path, all, t, sel, onPick, onBranch, onBack, onClose }: { path: string; all: Life[]; t: number; sel?: string; onPick: (x: Life) => void; onBranch: (p: string) => void; onBack?: () => void; onClose: () => void }) {
  const parts = path.split(' › '), list = all.filter(x => x.c === path || x.c.startsWith(path + ' › ')).sort((a, b) => b.t[0] - a.t[0] || b.t[1] - a.t[1]);
  if (!list.length) return null;
  const t0 = Math.max(...list.map(x => x.t[0])), t1 = Math.min(...list.map(x => x.t[1])), span = Math.max(t0 - t1, 0.001);
  // ancient times squeezed, recent ones given room, as on the old page's kin chart (a square root), within this branch's own span
  const X = (v: number) => 100 * (1 - Math.sqrt(Math.max(0, Math.min(1, (v - t1) / span))));
  const kids = new Map<string, number>(); for (const x of list) { const q = x.c.split(' › '); if (q.length > parts.length) kids.set(q[parts.length], (kids.get(q[parts.length]) || 0) + 1); }
  const ticks: number[] = []; for (const v of [t0, 500, 300, 200, 100, 66, 50, 20, 10, 5, 2, 1, 0.1, 0.01, t1]) if (v <= t0 && v >= t1 && (!ticks.length || X(v) - X(ticks[ticks.length - 1]) >= 15)) ticks.push(v);
  const now = list.filter(x => alive(x, t)).length;
  return <aside className="g3-info lf lf-branch" aria-label={parts[parts.length - 1] + ' through time'}>
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    {onBack && <button className="lf-back" onClick={onBack}>← Back</button>}
    <nav className="lf-path up" aria-label="Wider branches">{parts.slice(0, -1).map((p, i) => <button key={i} onClick={() => onBranch(parts.slice(0, i + 1).join(' › '))}>{p}</button>)}</nav>
    <h2>{parts[parts.length - 1]} through time</h2>
    <p className="lf-sub">{list.length} in this atlas, from {ago(t0)} to {t1 <= 0.00001 ? 'today' : ago(t1) + ' ago'}{now ? ` · ${now} alive at this moment` : ' · none alive at this moment'}. Tap one to go to its time.</p>
    {kids.size > 0 && <div className="lf-kids" aria-label="Narrower branches">{[...kids].sort((a, b) => b[1] - a[1]).map(([k, n]) => <button key={k} onClick={() => onBranch(path + ' › ' + k)}>{k} <small>{n}</small></button>)}</div>}
    <div className="lf-chart">
      <div className="lf-ticks" aria-hidden="true">{ticks.map(v => <i key={v} style={{ left: X(v) + '%' }}>{tick(v)}</i>)}</div>
      <div className="lf-rows">
        {t <= t0 + 0.02 * t0 && t >= t1 - 0.02 * t0 && <span className="lf-cur" style={{ left: `calc(var(--lf-l) + (100% - var(--lf-l)) * ${X(t) / 100})` }} />}
        {list.map(x => <button key={x.id} className={(alive(x, t) ? 'now' : '') + (sel === x.id ? ' sel' : '')} onClick={() => onPick(x)} title={x.n + ' — ' + livedWords(x.l)}>
          <Sil x={x} size={22} /><span className="lf-nm">{x.n}</span>
          <span className="lf-track"><span className="lf-bar" style={{ left: X(x.t[0]) + '%', width: Math.max(1.2, X(x.t[1]) - X(x.t[0])) + '%' }} /></span></button>)}
      </div>
    </div>
    <p className="g3-note">Oldest at the top. The strip squeezes the deep past so the recent can be read; the gold line is this moment. A branch here is a group on this atlas’s cards, not every animal that ever lived in it.</p>
  </aside>;
}

// ── the family trees (app/public/data/trees.json, from the atlas page's data_trees.js): who branched from whom, each branch with the new feature it
// added; an animal hangs on the branch with the longest matching path, and each branch's time is worked out from the animals on it, as on the page
export interface TreeNode { n: string; sci?: string; step?: string; note?: string; debate?: string; paths?: string[]; kids?: TreeNode[]; trunk?: boolean; auto?: boolean; link?: string; twig?: boolean }
export interface Tree { id: string; icon: string; title: string; intro: string; debate: string; root: TreeNode; papers: Paper[] }
interface Node extends TreeNode { id: string; parent: Node | null; depth: number; own: Life[]; all: Life[]; t0: number; t1: number; kids?: Node[] }
let TREESP: Promise<Tree[]> | null = null;
// where each animal is known from (app/public/data/ranges.json, from tiles/finds by app/scripts/export-content.mjs): per card, the dig sites drawn
// (n), how many the database lists in all (of), and the cells: [latitude, longitude today, the middle of the rock's age, digs]
export type Ranges = Record<string, { n: number; of: number; c: [number, number, number, number][] }>;
let RANGESP: Promise<Ranges> | null = null;
export const loadRanges = () => RANGESP || (RANGESP = fetch(import.meta.env.BASE_URL + 'data/ranges.json').then(r => { if (!r.ok) throw new Error('ranges ' + r.status); return r.json() as Promise<Ranges>; })
  .catch(e => { RANGESP = null; throw e; }));
export const loadTrees = () => TREESP || (TREESP = fetch(import.meta.env.BASE_URL + 'data/trees.json').then(r => { if (!r.ok) throw new Error('trees ' + r.status); return r.json() as Promise<Tree[]>; })
  .catch(e => { TREESP = null; throw e; }));
const BUILT = new Map<string, { nodes: Node[]; max: number }>();
export function buildTree(T: Tree, all: Life[]) {
  const had = BUILT.get(T.id); if (had) return had;
  const cards = all.filter(x => !x.hom), nodes: Node[] = []; let seq = 0;
  const allPaths = (n: TreeNode): TreeNode[] => [n].concat((n.kids || []).flatMap(allPaths));
  const prep = (src: TreeNode, parent: Node | null, depth: number): Node => {
    const n: Node = { ...src, id: T.id + seq++, parent, depth, own: [], all: [], t0: 0, t1: 0, kids: undefined }; nodes.push(n);
    let kids = src.kids || [];
    if (src.auto && src.paths) {   // one folded-away twig for each group under this path that no branch claims
      const claimed = allPaths(T.root).flatMap(x => x.paths || []), top = src.paths[0];
      kids = [...new Set(cards.map(pathOf).filter(p => p[0] === top && p[1]).map(p => p[0] + ' › ' + p[1]))].filter(p => !claimed.includes(p)).map(p => ({ n: p.split(' › ')[1], paths: [p], twig: true }));
    }
    n.kids = kids.map(k => prep(k, n, k.trunk ? depth : depth + 1));
    return n;
  };
  const root = prep(T.root, null, 0);
  for (const x of cards) { const ps = x.c; let b: Node | null = null, len = -1;
    for (const n of nodes) for (const p of n.paths || []) if ((ps === p || ps.startsWith(p + ' › ')) && p.length > len) { b = n; len = p.length; }
    if (b) b.own.push(x); }
  const total = (n: Node): Life[] => { n.all = n.own.concat((n.kids || []).flatMap(total)); n.t0 = n.all.length ? Math.max(...n.all.map(x => x.t[0])) : 0; n.t1 = n.all.length ? Math.min(...n.all.map(x => x.t[1])) : 0; return n.all; };
  total(root);
  for (const n of nodes) if (n.auto && n.kids) n.kids.sort((a, b) => b.t0 - a.t0);
  const out = { nodes, max: root.t0 }; BUILT.set(T.id, out); return out;
}
/** which tree, and which branch, an animal hangs on (the first tree that has it) */
export function treeOf(x: Life, trees: Tree[], all: Life[]): [Tree, string] | null {
  if (x.hom) return null;
  for (const T of trees) { const n = buildTree(T, all).nodes.find(k => k.own.includes(x)); if (n) return [T, n.n]; }
  return null;
}
/** a family tree: the trunk straight down, side branches indented; each branch its new feature (＋), its time as a bar with the moment marked, and,
 *  opened, its note, what is argued, and its animals (the chosen one's branch opened) */
export function TreeView({ tree, trees, all, t, sel, onTree, onPick, onBack, onClose }: { tree: Tree; trees: Tree[]; all: Life[]; t: number; sel?: string;
  onTree: (id: string) => void; onPick: (x: Life) => void; onBack?: () => void; onClose: () => void }) {
  const B = buildTree(tree, all), chosen = sel ? all.find(x => x.id === sel) : undefined;
  const [open, setOpen] = useState<Record<string, boolean>>(() => { const o: Record<string, boolean> = {};
    for (const n of B.nodes) if (chosen && n.own.includes(chosen)) { o[n.id] = true; for (let p = n.parent; p; p = p.parent) if (p.auto) o[p.id] = true; } return o; });
  const x = (v: number) => 100 * (1 - v / B.max), pad = Math.max(0.00005, t * 0.02);
  const row = (n: Node): ReactNode => {
    if (n.twig && n.parent && !open[n.parent.id]) return null;
    const live = n.all.length > 0 && t <= n.t0 + pad && t >= n.t1 - pad, isOpen = !!open[n.id], kids = n.kids || [];
    const members = isOpen ? n.own.slice().sort((a, b) => b.t[0] - a.t[0]) : [];
    return <Fragment key={n.id}>
      <div className={'tn' + (n.trunk || !n.parent ? ' trunk' : '') + (n.twig ? ' twig' : '') + (live ? ' live' : '') + (isOpen ? ' open' : '')} style={{ '--d': n.depth + (n.twig ? 1 : 0) } as CSSProperties}>
        <button className="tn-head" aria-expanded={isOpen} onClick={() => setOpen(o => ({ ...o, [n.id]: !o[n.id] }))}>
          <span className="tn-name">{n.trunk && <i className="tn-arrow">↓</i>}{n.n}{n.sci && <em>{n.sci}</em>}</span>{!n.link && <span className="tn-n">{n.all.length}</span>}
          <span className="tn-bar">{n.all.length > 0 && <i style={{ left: x(n.t0) + '%', width: Math.max(1.2, x(n.t1) - x(n.t0)) + '%' }} />}{t <= B.max && <b style={{ left: x(t) + '%' }} />}</span>
        </button>
        {n.step && <div className="tn-step"><b>＋</b> {n.step}</div>}
        {n.link && <div className="tn-link">{n.note ? n.note + ' ' : ''}<button className="link" onClick={() => onTree(n.link!)}>Open {trees.find(k => k.id === n.link)?.title} →</button></div>}
        {isOpen && <div className="tn-body">{n.note && !n.link && <p>{n.note}</p>}{n.debate && <p className="tn-deb">Still argued: {n.debate}</p>}
          {n.all.length > 0 && <p className="tn-when">{ago(n.t0)} ago to {n.t1 <= 0.00001 ? 'today' : ago(n.t1) + ' ago'}, going by its {n.all.length} {n.all.length === 1 ? 'animal' : 'animals'} in this atlas</p>}
          {members.length > 0 && <div className="tn-mem">{members.map(m => <button key={m.id} className={(alive(m, t) ? 'now' : '') + (m.id === sel ? ' on' : '')} onClick={() => onPick(m)}><Sil x={m} size={18} />{m.n}</button>)}</div>}
          {n.auto ? <p className="tn-when">{kids.length} groups branch from here, listed below.</p> : !members.length && kids.length > 0 ? <p className="tn-when">Its members are on the branches below.</p> : null}</div>}
      </div>
      {kids.filter(k => !k.trunk).map(row)}{kids.filter(k => k.trunk).map(row)}
    </Fragment>;
  };
  return <aside className="g3-info lf lf-tree" aria-label={tree.title}>
    <button className="x" onClick={onClose} aria-label="Close">✕</button>
    {onBack && <button className="lf-back" onClick={onBack}>← Back</button>}
    <div className="lf-kids" role="group" aria-label="The family trees">{trees.map(k => <button key={k.id} aria-pressed={k.id === tree.id} onClick={() => onTree(k.id)}>{k.title}</button>)}</div>
    <h2>{tree.title}</h2>
    <p>{tree.intro}</p>
    <div className="tn-key"><span><i className="k-trunk" />the main trunk</span><span><b>＋</b> a new feature, inherited by everything below</span>
      <span><i className="k-bar" />when its members lived, from {Math.round(B.max)} million years ago at the left to today at the right; the gold line is this moment</span><span>the number: its animals in this atlas · tap a branch to open it</span></div>
    {row(B.nodes[0])}
    <h3>Where the experts disagree</h3><p>{tree.debate}</p>
    <h3>How we know</h3><ul className="lf-refs">{tree.papers.map(r => <li key={r.key}>{authors(r.a, r.n, r.b)} ({r.y}). <i>{r.t}</i>. {r.j}. <a href={'https://doi.org/' + r.d} target="_blank" rel="noopener">doi:{r.d}</a></li>)}</ul>
    <p className="g3-note">A branch here is a group on this atlas’s cards; the time of each is worked out from the animals on it, not from every animal that ever lived in it.</p>
  </aside>;
}
