// The card of “The Earth, then” (GlobeThen.tsx works out its words): the paragraph, the figures, what was here, and the warmth through time. Part of the cards' own piece (GlobeCards.ts).
import { useState } from 'react';
import { timeWords, periodAt } from './earth';
import type { Life } from './GlobeLife';
import { Q, type HowId } from './GlobeHow';
import { bare, cite, figsOf, G, isToday, low, paraOf, readTemp, SEA_NEWS, seaOf, stageOf, youAt, type StageRow, type ThenIn, type TownSay } from './GlobeThen';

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
