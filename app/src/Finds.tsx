// Where the fossils were found (Evan, 1 Dec 2026: "fossil locations identified"): the real dig sites of the animals in a
// site's painting, from the Paleobiology Database (content/sitefinds/<site>.json, tools/build_site_finds.py) — every one the
// database puts in the site's rock group with an animal of the painting. Drawn on a map of their own (their places in true
// proportion, with a scale) beside this atlas's own map of the region (app/scripts/capture-finds-map.cjs). How exactly each
// place is known is shown, not hidden: a dig placed only roughly is a dashed ring. Tap a dig for who dug it, when, in which
// rock, what of the painting was found there, and the paper the database took it from.
import { useMemo, useState } from 'react';
import type { Site, SiteFinds, Dig } from './types';

/** how exactly the database knows a dig's place, in words, and whether to draw it as a rough ring (and how wide, in km) */
export function placeWords(prec: string): { words: string; rough: boolean; km: number } {
  const [p, ...b] = prec.split(' '), basis = b.join(' ');
  const how = ({ 'stated in text': 'as the paper gives it', 'estimated from map': 'read off a map', 'based on nearby landmark': 'from a nearby landmark',
    'based on political unit': 'from the district it is in' } as Record<string, string>)[basis] || basis;
  if (basis === 'based on political unit') return { words: 'only the district is known (' + how + ')', rough: true, km: 25 };
  if (p === 'degrees') return { words: 'to the nearest degree, about 100 km (' + how + ')', rough: true, km: 55 };
  if (p === '1') return { words: 'to about 10 km (' + how + ')', rough: true, km: 6 };
  const km = p === 'minutes' ? 2 : p === 'seconds' ? 0.03 : p === '2' ? 1 : 0.1;
  const close = basis === 'stated in text' ? (km < 0.5 ? 'to within about ' + Math.max(30, Math.round(km * 1000)) + ' m' : 'to within about ' + km + ' km')
    : 'to within a few kilometres at best';
  return { words: close + ' (' + how + ')', rough: false, km };
}
const tidy = (n: string) => n.replace(/\s*\[(PROXY|general)\]/gi, '').replace(/\s*\[[^\]]*Fm\.\]/, '').trim();
const proxy = (n: string) => /\[PROXY\]/i.test(n);

/** digs a few km apart share one mark */
function groups(digs: Dig[]) {
  const out: { lat: number; lng: number; digs: Dig[] }[] = [];
  for (const d of digs) {
    const g = out.find(g => Math.hypot((g.lat - d.lat) * 111, (g.lng - d.lng) * 111 * Math.cos(d.lat * Math.PI / 180)) < 3);
    if (g) g.digs.push(d); else out.push({ lat: d.lat, lng: d.lng, digs: [d] });
  }
  return out;
}

export function FindsView({ site, focus, onClose, onAnimal }: { site: Site; focus: string | null; onClose: () => void; onAnimal: (name: string) => void }) {
  const F = site.finds as SiteFinds, M = site.findsMap;
  const [who, setWho] = useState<string | null>(focus), [open, setOpen] = useState<number | null>(null);
  const G = useMemo(() => groups(F.digs), [F]);
  // the dig map: true proportions (a degree of longitude shrunk by the cosine of the latitude), framed on every dig
  const V = useMemo(() => {
    const la = F.digs.map(d => d.lat), lo = F.digs.map(d => d.lng), pad = 0.18;
    const b = [Math.min(...la) - pad, Math.min(...lo) - pad, Math.max(...la) + pad, Math.max(...lo) + pad], k0 = Math.cos(((b[0] + b[2]) / 2) * Math.PI / 180);
    const W = 1000, wDeg = (b[3] - b[1]) * k0, hDeg = b[2] - b[0], s = W / wDeg, H = Math.round(hDeg * s);
    return { b, k0, s, W, H, x: (lng: number) => (lng - b[1]) * k0 * s, y: (lat: number) => (b[2] - lat) * s, kmPx: s / 111.2 };
  }, [F]);
  const has = (g: { digs: Dig[] }) => !who || g.digs.some(d => d.cast.includes(who));
  // names on the map: the busiest digs first, never over another name
  const labels = useMemo(() => {
    const boxes: number[][] = [], out = new Map<number, boolean>();
    [...G].map((g, i) => ({ g, i })).sort((a, b) => b.g.digs.reduce((n, d) => n + d.cast.length, 0) - a.g.digs.reduce((n, d) => n + d.cast.length, 0)).forEach(({ g, i }) => {
      const x = V.x(g.lng) + 20, y = V.y(g.lat) - 13, w = Math.min(330, tidy(g.digs[0].name).length * 12.5), h = 26;
      if (x + w > V.W - 4 || boxes.some(([a, b2, c, d]) => x < a + c && x + w > a && y < b2 + d && y + h > b2) || G.some(o => o !== g && Math.abs(V.x(o.lng) - x - w / 2) < w / 2 && Math.abs(V.y(o.lat) - y - 10) < 12)) return;
      boxes.push([x, y, w, h]); out.set(i, true);
    });
    return out;
  }, [G, V]);
  const sel = open !== null ? G[open] : null, count = (n: string) => F.cast[n]?.length || 0;
  const grat: number[] = []; for (let v = Math.ceil(V.b[0] * 2) / 2; v <= V.b[2]; v += 0.5) grat.push(v);
  const gratL: number[] = []; for (let v = Math.ceil(V.b[1] * 2) / 2; v <= V.b[3]; v += 0.5) gratL.push(v);
  const bar = 50 * V.kmPx;

  return <div className="finds" role="dialog" aria-label="Where the fossils were found">
    <header>
      <button className="x" onClick={onClose} aria-label="Close">✕</button>
      <h2>Where the fossils were found</h2>
      <p>{F.digs.length} dig sites in the {F.group} Group, south-east Morocco, where the animals in this painting were found — from the {F.source.replace(/ \(.*?\)/, '')}.
        The painting puts them together in one moment; these are the places their bones came out of the rock.</p>
      <div className="chips" role="group" aria-label="Show the digs of one animal">
        <button aria-pressed={!who} onClick={() => setWho(null)}>All ({F.digs.length})</button>
        {Object.keys(F.cast).map(n => <button key={n} aria-pressed={who === n} disabled={!count(n)} onClick={() => { setWho(n); setOpen(null); }}>{n} ({count(n)})</button>)}
      </div>
    </header>
    <div className="finds-body">
      <figure className="finds-map">
        <div className="map-wrap" style={{ aspectRatio: V.W + ' / ' + V.H }}>
        <svg viewBox={`0 0 ${V.W} ${V.H}`} role="img" aria-label={'A map of the ' + F.digs.length + ' dig sites'}>
          <rect width={V.W} height={V.H} className="paper" />
          {grat.map(v => <g key={'a' + v}><line x1={0} x2={V.W} y1={V.y(v)} y2={V.y(v)} className="grat" /><text x={6} y={V.y(v) - 4} className="gl">{v.toFixed(1)}°N</text></g>)}
          {gratL.map(v => <g key={'o' + v}><line y1={0} y2={V.H} x1={V.x(v)} x2={V.x(v)} className="grat" /><text x={V.x(v) + 4} y={V.H - 8} className="gl">{Math.abs(v).toFixed(1)}°W</text></g>)}
          {G.map((g, i) => { const rough = g.digs.every(d => placeWords(d.prec).rough), r = Math.max(18, Math.max(...g.digs.map(d => placeWords(d.prec).km)) * V.kmPx);
            return <g key={i} className={'dig' + (has(g) ? '' : ' faint') + (open === i ? ' on' : '')} transform={`translate(${V.x(g.lng)},${V.y(g.lat)})`}
              onClick={() => setOpen(i)} role="button" tabIndex={0} aria-label={g.digs.map(d => tidy(d.name)).join(', ')} onKeyDown={e => { if (e.key === 'Enter') setOpen(i); }}>
              {rough && <circle r={r} className="ring" />}
              <circle r={rough ? 8 : 14} className="mark" />
              {g.digs.length > 1 && <text className="n" y={6}>{g.digs.length}</text>}
              {(labels.get(i) || open === i) && <text className="nm" x={20} y={7}>{open === i ? g.digs.map(d => tidy(d.name)).join(', ') : tidy(g.digs[0].name) + (g.digs.length > 1 ? ' …' : '')}</text>}
            </g>; })}
          <g transform={`translate(${V.W - bar - 30},${V.H - 34})`} className="scale"><rect width={bar} height={6} /><text y={-6}>50 km</text></g>
          <g transform={`translate(${V.W - 36},40)`} className="north"><path d="M0,-22 L8,6 L0,0 L-8,6 Z" /><text y={24}>N</text></g>
        </svg>
        {M && <div className="where-inset" aria-label="Where on Earth"><img src={M.f} alt="This atlas’s map of north-west Africa today, with the dig area marked" />
          <i style={{ left: M.area[0] * 100 + '%', top: M.area[1] * 100 + '%', width: (M.area[2] - M.area[0]) * 100 + '%', height: (M.area[3] - M.area[1]) * 100 + '%' }} /></div>}
        </div>
        <figcaption>Solid marks: the place is known to within a few kilometres. Dashed rings: known only roughly, and the ring shows how roughly.
          A number: several digs within 3 km.</figcaption>
      </figure>
      <aside className="dig-card" aria-live="polite">
        {!sel ? <><h3>{who ? who + ': ' + count(who) + ' dig sites' : 'Tap a dig site'}</h3>
          <p>{who ? (F.notes[who] ? 'In the database it is ' + F.notes[who].replace(/^filed in the database as /, '') + '. ' : '') + 'Tap a mark to see who dug there and what else was found.' :
            'Each mark is a place where fossils of the animals in this painting were dug up. The busiest: ' + G.slice(0, 3).map(g => tidy(g.digs[0].name)).join(', ') + '.'}</p>
          {who && <button className="link" onClick={() => onAnimal(who)}>See {who} in the painting →</button>}</>
        : <>{sel.digs.map(d => { const w = placeWords(d.prec); return <section key={d.id}>
            <h3>{tidy(d.name)}</h3>
            {proxy(d.name) && <p className="warn">The database gives only a stand-in place for this dig.</p>}
            <p><b>The rock:</b> {d.formation ? d.formation + ' Formation, ' : ''}{d.group} Group{d.member ? ' (' + d.member + ')' : ''}.</p>
            {(d.by || d.when) && <p><b>Dug by</b> {d.by || 'collectors not recorded'}{d.when ? ', ' + d.when : ''}.</p>}
            <p><b>From the painting:</b> {d.cast.map((n, i) => <span key={n}>{i ? ', ' : ''}<button className="link" onClick={() => onAnimal(n)}>{n}</button>{F.notes[n] ? ' (' + F.notes[n] + ')' : ''}</span>)}.</p>
            {d.others.length > 0 && <p><b>Also found:</b> <i>{d.others.join(', ')}</i>{d.more ? ' and ' + d.more + ' more kinds' : ''}.</p>}
            <p><b>Where exactly:</b> {w.words}.</p>
            {d.ref && <p className="ref"><b>Entered from:</b> {d.ref}.</p>}
            <p><a href={`https://paleobiodb.org/data1.2/colls/single.txt?id=${d.id}&show=loc,strat,stratext,lith,env,ref,methods&vocab=pbdb`} target="_blank" rel="noopener">Its full record in the Paleobiology Database ↗</a></p>
          </section>; })}
          <button className="link" onClick={() => setOpen(null)}>← All dig sites</button></>}
        <p className="src">Dig sites: {F.source}, records as of {F.fetched}. Where-on-Earth map: this atlas’s own map of today.</p>
      </aside>
    </div>
  </div>;
}
