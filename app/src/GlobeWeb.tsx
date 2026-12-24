// A whole food web, drawn and in words (GlobeTogether.tsx has the short of it, for an animal's own card): a piece of its own.
import { useState, type ReactNode } from 'react';
import { ago, alive, Sil, type Life } from './GlobeLife';
import { authors } from './cite';
import { KEY_FOUND, KEY_LIKELY, MealLine, nodeOf, NO_PAPER, tierName, type Web, type WebLink } from './GlobeTogether';
// the picture of a web: its levels as bands, the top hunters at the top; each living thing a disc under its own name; a line from each meal up
// to its eater, solid where evidence was found, dashed where it is worked out. Positions are a function of the web and of how wide the browser
// draws its names (measured, as the timeline bar measures its chapters: a wider font takes more lines, so a row is as tall as its names need):
// a level with more than three takes two rows, so every name has room; the picture is as tall as its rows need.
const DW = 340, DISC = 15, HEAD = 33, LINE = 15, CH = 7.4, PER = 3, GAP = 16, NAME_FONT = '12px system-ui, sans-serif', PLATE = 8;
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
