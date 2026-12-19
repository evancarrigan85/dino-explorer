// The painting of a site — how a site is seen (Evan, 25 Nov 2026: "the whole scene as one painting should be the way
// that we look at those sites … hotspots … for collecting everything on the scenes"). Zoom and pan it like a map (wheel,
// drag, pinch, double-tap); every animal and every part of the place is a spot (site.spots): hover to see its name, tap to
// read about it and add it to what you have found. What you have found is remembered on this device only.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Site, Spot } from './types';
import { sizeText, BASIS_WORDS, type Units } from './size';
import { Badge, DecisionCard, decisionsFor, strongest, QUESTIONS, QuestionPanel, STATUS_WORDS } from './Evidence';
import { useSure, useRegionMap, partAt, SureCanvas, STOPS } from './Sure';

const PHONE = typeof window !== 'undefined' && window.innerWidth < 768;
const loadFound = (id: string): string[] => { try { const v = JSON.parse(localStorage.getItem('found:' + id) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const saveFound = (id: string, v: string[]) => { try { localStorage.setItem('found:' + id, JSON.stringify(v)); } catch { /* not kept: fine */ } };

export function spotTitle(site: Site, s: Spot) { return s.title || (s.cast && s.cast.length === 1 ? s.cast[0] : s.id); }

// Two views of the same painting (Evan, 25 Nov): The Scene — the painting alone, nothing competing with it; The Evidence —
// every part of it rests on decisions in the site's reconstruction brief, marked documented, inferred or imagined.
export function PaintingView({ site, units, unitsCtl, onOpen3D, onFinds, ask, look }: { site: Site; units: Units; unitsCtl?: ReactNode; onOpen3D?: (name?: string) => void; onFinds?: (name: string) => void;
  ask?: { name: string; n: number } | null; look: 'scene' | 'evidence' }) {
  const P = site.painting!, spots = site.spots || [];
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });         // scale (1 = cover the screen), and the picture's offset in px
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [open, setOpen] = useState<Spot | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [found, setFound] = useState<string[]>(() => loadFound(site.id));
  const [tray, setTray] = useState(false);
  const [question, setQuestion] = useState<string | null>(null);
  const ev = look === 'evidence', B = site.brief;
  // "How sure are we?": the slider (0 the painting, 1 without the artist's guesses, 2 only what was found) and the part tapped
  const sure = useSure(site), map = useRegionMap(sure ? sure.R : null), status = useMemo(() => sure ? sure.parts.map(p => p.status) : [], [sure]);
  const [v, setV] = useState(0), [part, setPart] = useState<number | null>(null), tween = useRef(0);
  const goTo = (t: number) => {
    cancelAnimationFrame(tween.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(t); return; }
    const from = v, t0 = performance.now(), step = (now: number) => { const k = Math.min(1, (now - t0) / 500), e = k * k * (3 - 2 * k); setV(from + (t - from) * e); if (k < 1) tween.current = requestAnimationFrame(step); };
    tween.current = requestAnimationFrame(step);
  };
  useEffect(() => { if (!ev) { setOpen(null); setTray(false); setQuestion(null); setPart(null); cancelAnimationFrame(tween.current); setV(0); } }, [ev]);

  // the picture's size on screen at scale 1: it covers the screen (on a phone, you pan along it)
  const base = useMemo(() => Math.max(size.w / P.w, size.h / P.h), [size, P]);
  // with detail tiles the painting holds 3x the pixels, so it can be zoomed further and stay sharp
  const HI = site.paintingHi, maxS = HI ? Math.max(3, (P.w * 3) / (P.w * base) * 0.9) : 3;
  const clamp = useCallback((v: { s: number; x: number; y: number }) => {
    const s = Math.min(maxS, Math.max(1, v.s)), w = P.w * base * s, h = P.h * base * s;
    return { s, x: Math.min(0, Math.max(size.w - w, v.x)), y: Math.min(0, Math.max(size.h - h, v.y)) };
  }, [P, base, size, maxS]);
  useEffect(() => {
    const el = box.current!; const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  // open centred on the scene's leading animal (the first spot), once the real size is known; after that, keep the view
  const first = spots[0], placed = useRef(false);
  useEffect(() => {
    if (size.w < 2) return;
    if (!placed.current) {
      placed.current = true;
      setView(clamp({ s: 1, x: first ? size.w / 2 - first.x * P.w * base : (size.w - P.w * base) / 2, y: first ? size.h / 2 - first.y * P.h * base : (size.h - P.h * base) / 2 }));
    } else setView(v => clamp(v));
  }, [size, base, clamp, P, first]);

  // zoom about a point on screen
  const zoomAt = (px: number, py: number, f: number) => setView(v => {
    const s = Math.min(maxS, Math.max(1, v.s * f)), k = s / v.s;
    return clamp({ s, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
  });
  // pointers: drag to pan, two fingers to pinch
  const ptr = useRef(new Map<number, { x: number; y: number }>()), last = useRef({ d: 0, moved: 0 });
  const onDown = (e: React.PointerEvent) => { if ((e.target as Element).closest('.sure-bar, aside, .tray')) return; (e.target as Element).setPointerCapture?.(e.pointerId); ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); last.current.moved = 0;
    if (ptr.current.size === 2) { const [a, b] = [...ptr.current.values()]; last.current.d = Math.hypot(a.x - b.x, a.y - b.y); } };
  const onMove = (e: React.PointerEvent) => {
    const p = ptr.current.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.current.size === 1) { last.current.moved += Math.abs(dx) + Math.abs(dy); setView(v => clamp({ ...v, x: v.x + dx, y: v.y + dy })); }
    else if (ptr.current.size === 2) {
      const [a, b] = [...ptr.current.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = box.current!.getBoundingClientRect();
      if (last.current.d) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / last.current.d); last.current.d = d; last.current.moved += 10;
    }
  };
  const onUp = (e: React.PointerEvent) => { ptr.current.delete(e.pointerId); if (ptr.current.size < 2) last.current.d = 0; };
  useEffect(() => {
    const el = box.current!; const wheel = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  });

  const collect = (s: Spot) => {
    if (last.current.moved > 8) return;                             // that was a drag, not a tap
    setOpen(s); setTray(false); setPart(null);
    if (!found.includes(s.id)) { const v = [...found, s.id]; setFound(v); saveFound(site.id, v); }
  };
  const all = spots.length, got = spots.filter(s => found.includes(s.id)).length;
  const W = P.w * base * view.s, H = P.h * base * view.s;
  const legend = ev && B ? <div className="legend" aria-hidden="true"><Badge s="documented" /><Badge s="inferred" /><Badge s="imagined" /></div> : null;
  const castOf = (n: string) => site.cast.find(c => c.name === n)!;
  // a tap anywhere on the painting (not a drag, not a button) says what that part is and how sure: one with a spot is that spot
  const tapPart = (e: React.MouseEvent) => {
    if (!ev || !sure || last.current.moved > 8 || (e.target as Element).closest('button, input, aside, .tray, .sure-bar')) return;
    const r = box.current!.getBoundingClientRect(), i = partAt(map, (e.clientX - r.left - view.x) / W, (e.clientY - r.top - view.y) / H); if (i < 0) return;
    const pr = sure.parts[i], one = pr.r.spots && pr.r.spots.length === 1 ? spots.find(s => s.id === pr.r.spots![0]) : undefined;
    if (one) collect(one); else { setOpen(null); setTray(false); setQuestion(null); setPart(i); }
  };
  const stop = Math.round(v), pr = sure && part !== null ? sure.parts[part] : null;
  // from the dig-site map: show that animal's part of the painting (its card, and the painting turned to it), without counting it as found
  useEffect(() => {
    if (!ask) return; const s = spots.find(x => (x.cast || []).includes(ask.name)); if (!s) return;
    setOpen(s); setPart(null); setTray(false); setQuestion(null);
    setView(v => clamp({ ...v, x: size.w / 2 - s.x * P.w * base * v.s, y: size.h / 2 - s.y * P.h * base * v.s }));
  }, [ask]);   // eslint-disable-line react-hooks/exhaustive-deps

  return <div className={'pview' + (v > 0.001 ? ' questioning' : '')} ref={box} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={tapPart}
    onDoubleClick={e => { const r = box.current!.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, view.s < 2.5 ? 1.8 : 1 / 3); }}>
    <div className="layer" style={{ width: W, height: H, transform: `translate(${view.x}px, ${view.y}px)` }}>
      <img src={P.f} alt={'A painting of ' + site.name.replace(/^The /, 'the ') + ', seen from the sky'} draggable={false} />
      {HI && W > P.w * 0.95 && v < 0.001 && Array.from({ length: HI.n * HI.n }, (_, i) => {   // the detail tiles in view, once the painting is shown bigger than its own pixels
        const r = Math.floor(i / HI.n), c = i % HI.n, tw = W / HI.n, th = H / HI.n, x = c * tw + view.x, y = r * th + view.y;
        if (x > size.w || y > size.h || x + tw < 0 || y + th < 0) return null;
        return <img key={i} className="hi" src={`${HI.dir}/${r}-${c}.jpg`} alt="" draggable={false} style={{ left: c * tw, top: r * th, width: tw + 0.5, height: th + 0.5 }} />;
      })}
      {ev && sure && map && v > 0.001 && <SureCanvas painting={P.f} pencil={sure.R.pencil} size={{ w: P.w, h: P.h }} map={map} status={status} v={v} />}
      {ev && spots.map(s => {
        const f = found.includes(s.id), on = hover === s.id || open?.id === s.id, st = B ? strongest(decisionsFor(B, s.id, s.cast)) : null;
        return <button key={s.id} className={'spot' + (f ? ' found' : '') + (on ? ' on' : '') + (st ? ' st-' + st : '')}
          style={{ left: s.x * W, top: s.y * H, width: 2 * s.r * W, height: 2 * s.r * W }}
          onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(h => h === s.id ? null : h)} onFocus={() => setHover(s.id)} onBlur={() => setHover(null)}
          onClick={e => { e.stopPropagation(); collect(s); }} aria-label={(f ? 'Found: ' : 'Find: ') + spotTitle(site, s)}>
          {(on || f) && <span className="tip">{f && '✓ '}{spotTitle(site, s)}</span>}
        </button>;
      })}
    </div>

    {legend}
    {ev && <button className="found-btn" onClick={() => setTray(t => !t)} aria-expanded={tray}>Found {got} of {all}</button>}
    {ev && B && <div className="questions" role="group" aria-label="Questions">
      {QUESTIONS.map(q => <button key={q.id} onClick={e => { e.stopPropagation(); setQuestion(q.id); setOpen(null); setTray(false); }} aria-pressed={question === q.id}>{q.q}</button>)}
    </div>}
    {ev && B && question && <QuestionPanel brief={B} q={QUESTIONS.find(q => q.id === question)!} onClose={() => setQuestion(null)} />}
    {ev && tray && <div className="tray" role="dialog" aria-label="What you have found">
      <b>{got === all ? 'You found everything at ' + site.name.replace(/^The /, 'the ') + '!' : 'Find everything in the painting: hover or tap on it.'}</b>
      <ul>{spots.map(s => <li key={s.id} className={found.includes(s.id) ? 'got' : ''}>
        {found.includes(s.id) ? <button className="link" onClick={() => { setOpen(s); setTray(false); }}>✓ {spotTitle(site, s)}</button> : <span>?</span>}</li>)}</ul>
      {got > 0 && <button className="link small" onClick={() => { setFound([]); saveFound(site.id, []); }}>Start again</button>}
    </div>}

    {ev && sure && <div className="sure-bar" role="group" aria-label="How sure are we?">
      <b>How sure are we?</b>
      <input type="range" min={0} max={2} step={0.01} value={v} aria-label="How sure are we?" aria-valuetext={STOPS[stop]}
        onChange={e => { cancelAnimationFrame(tween.current); setV(+e.target.value); }} onPointerUp={e => goTo(Math.round(+e.currentTarget.value))} onKeyUp={e => goTo(Math.round(+e.currentTarget.value))} />
      <div className="sure-stops">{STOPS.map((s, i) => <button key={s} aria-pressed={stop === i} onClick={() => goTo(i)}>{s}</button>)}</div>
      <p className="sure-cap">{PHONE ? sure.short[stop] : sure.caption[stop]}</p>
    </div>}
    {ev && pr && <aside className="panel spotcard part">
      <button className="x" onClick={() => setPart(null)} aria-label="Close">✕</button>
      <h2>{pr.title}</h2>
      <p className="how-sure"><Badge s={pr.status} /> {STATUS_WORDS[pr.status][1]}.</p>
      <ul className="decisions">{pr.ds.map(d => <DecisionCard key={d.id} d={d} brief={B!} />)}</ul>
    </aside>}

    {ev && open && <aside className="panel spotcard">
      <button className="x" onClick={() => setOpen(null)} aria-label="Close">✕</button>
      <h2>{spotTitle(site, open)}</h2>
      {B && (() => { const ds = decisionsFor(B, open.id, open.cast); return ds.length ? <ul className="decisions">{ds.map(d => <DecisionCard key={d.id} d={d} brief={B} />)}</ul> : null; })()}
      {open.cast ? open.cast.map(n => { const c = castOf(n); return <section key={n}>
        <h3>{c.name}</h3>
        <p className="size">{sizeText(c, units)}{unitsCtl}</p>
        <p>{c.note.replace(/^./, x => x.toUpperCase())}.</p>
        {c.look && <p className="basis"><b>As reconstructed today:</b> {c.look.text}.</p>}
        {c.basis && <p className="basis"><b>{BASIS_WORDS[c.basis.k]}:</b> {c.basis.text}.</p>}
        {onFinds && (site.finds?.cast[c.name] || []).length > 0 && <button className="link" onClick={() => onFinds(c.name)}>Where its fossils were found: {site.finds!.cast[c.name].length} dig site{site.finds!.cast[c.name].length > 1 ? 's' : ''} →</button>}
        {onOpen3D && <button className="link" onClick={() => onOpen3D(c.name)}>See it to scale in 3D →</button>}
      </section>; })
      : (B && decisionsFor(B, open.id).length ? null : <p>{open.text || (open.from ? site[open.from] : '')}</p>)}
    </aside>}
  </div>;
}
