// The timeline bar (Evan, 14 Dec 2026: “the slider for the timeline is still kind of not intuitive … best in class … really impressive and
// cutting edge”): all of Earth's history, 4,567 million years, always on one bar, scrubbed like a video. Drag the handle (or anywhere on the
// bar); slide the finger up, off the bar, and it moves slower and slower for fine steps (half, a quarter, a tenth), as a phone's video
// scrubber does. The periods are its chapters, coloured as in the rest of the atlas; a bubble over the finger names the moment, its period, the
// hour it would be if all of Earth's history were one day, and the painting it is near; letting go near a painting, an eruption or an impact
// settles on it. What has not happened yet at the moment is dimmed.
//
// The bar is stretched, and says so: all of time at one scale would leave the dinosaurs a sliver and the Ice Age a hair, so each great stretch
// of time has a share of the bar (PIECES), at one even scale inside it, except the Ice Age, which widens towards today (a log scale) so the
// last 100,000 years are not a single pixel. “True scale” shows the bar as it really is, and says how thin the last parts become.
// Laid out as a video player's (Evan, 15 Dec 2026: “fix the time controls”): play, the bar, and a “?” that says how the bar works and holds
// its two choices, true scale and the zooming dial (TimeDial.tsx), each remembered on the device (Globe3D keeps them).
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import periodsJson from './content/periods.json';
import { timeWords, periodAt } from './Home';
import type { DialMark } from './TimeDial';

const PERIODS = periodsJson as { id: string; name: string; start: number; end: number; color: string }[];
export const T_MAX = 4567;
const per = (id: string) => PERIODS.find(p => p.id === id)!;
/** the bar's great stretches of time and their shares of it, oldest first: each at one even scale, the Ice Age widening towards today */
export const PIECES: { a: number; b: number; u0: number; u1: number; log?: boolean; name: string; short?: string }[] = [
  { a: T_MAX, b: per('cambrian').start, u0: 0, u1: 0.12, name: 'Precambrian' },
  { a: per('cambrian').start, b: per('triassic').start, u0: 0.12, u1: 0.31, name: 'Paleozoic' },
  { a: per('triassic').start, b: per('paleogene').start, u0: 0.31, u1: 0.555, name: 'Mesozoic' },
  { a: per('paleogene').start, b: per('quaternary').start, u0: 0.555, u1: 0.72, name: 'Age of Mammals', short: 'Mammals' },
  { a: per('quaternary').start, b: per('holocene').start, u0: 0.72, u1: 0.86, log: true, name: 'Ice Age' },
  { a: per('holocene').start, b: 0, u0: 0.86, u1: 1, name: 'Holocene' },
];
/** the chapters: the eons before the Cambrian, then the atlas's periods */
const CHAPTERS: { name: string; start: number; end: number; color: string }[] = [
  { name: 'Hadean', start: T_MAX, end: per('eoarchean').start, color: '#8e4a3a' },
  { name: 'Archean', start: per('eoarchean').start, end: per('siderian').start, color: '#8a5a8e' },
  { name: 'Proterozoic', start: per('siderian').start, end: per('cambrian').start, color: '#5f78a8' },
  ...PERIODS.filter(p => p.start <= per('cambrian').start).map(p => ({ name: p.name, start: p.start, end: p.end, color: p.color })),
];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** where a time lies on the bar, 0 (the Earth's birth) to 1 (today) */
export function uOf(t: number, truth = false) {
  t = clamp(t, 0, T_MAX); if (truth) return (T_MAX - t) / T_MAX;
  const P = PIECES.find(p => t <= p.a && t >= p.b) || PIECES[PIECES.length - 1];
  const f = P.log ? Math.log(P.a / Math.max(t, P.b)) / Math.log(P.a / P.b) : (P.a - t) / (P.a - P.b);
  return P.u0 + (P.u1 - P.u0) * f;
}
/** the time at a place on the bar */
export function tOf(u: number, truth = false) {
  u = clamp(u, 0, 1); if (truth) return T_MAX * (1 - u);
  const P = PIECES.find(p => u >= p.u0 && u <= p.u1) || PIECES[PIECES.length - 1], f = (u - P.u0) / (P.u1 - P.u0);
  return P.log ? P.a * Math.exp(-f * Math.log(P.a / P.b)) : P.a - f * (P.a - P.b);
}
/** the hour it would be if all of Earth's history were one day, from midnight to midnight; the last minute in seconds before midnight */
export function dayClock(t: number) {
  t = clamp(t, 0, T_MAX); if (t <= 1e-9) return 'midnight: now';
  const left = 86400 * t / T_MAX;
  if (left < 60) return `${left >= 10 ? Math.round(left) : left >= 1 ? +left.toFixed(1) : +left.toPrecision(1)} second${left >= 1 && Math.round(left * 10) === 10 ? '' : 's'} before midnight`;
  const s = Math.floor(86400 - left), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60, h12 = h % 12 || 12, am = h < 12 ? 'am' : 'pm';
  return `${h12}:${String(m).padStart(2, '0')}${left < 3600 ? ':' + String(sec).padStart(2, '0') : ''} ${am}`;
}
const thumbOf = (img?: string) => img ? 'painted/thumbs/' + img.split('/').pop() : '';
/** how far a finger has slid up off the bar slows the scrubbing: full speed, a half, a quarter, a tenth */
const SPEEDS: [number, number, string][] = [[40, 1, 'Slide up for finer steps'], [100, 0.5, 'Half speed'], [160, 0.25, 'Quarter speed'], [Infinity, 0.1, 'Fine: a tenth of the speed']];
const speedAt = (dy: number) => SPEEDS.find(s => dy < s[0])!;
export const TRUTH_KEY = 'beforeus.globe3d.truescale';

interface Props { t: number; onScrub: (t: number, live: boolean) => void; marks: (DialMark & { img?: string })[]; lead?: ReactNode; help?: ReactNode;
  truth: boolean; onTruth: (v: boolean) => void }

export function TimeScrub({ t, onScrub, marks, lead, help, truth, onTruth }: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const [morph, setMorph] = useState(false), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setMorph(true); const k = window.setTimeout(() => setMorph(false), 750); return () => clearTimeout(k); }, [truth]);
  const [w, setW] = useState(600);
  // the hand: where it is on the bar while dragging (u), how fast, and where the pointer hovers (desktop)
  const [drag, setDrag] = useState<{ u: number; speed: [number, number, string] } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const scrubRef = useRef(onScrub); scrubRef.current = onScrub;
  const truthRef = useRef(truth); truthRef.current = truth;
  useEffect(() => { const el = bar.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect(); }, []);

  const pts = useMemo(() => marks.filter(m => m.kind !== 'life'), [marks]);
  const life = marks.find(m => m.kind === 'life');
  /** a painting, eruption or impact within a few pixels of a place on the bar (what letting go there settles on), or the ends of time */
  const snapAt = useCallback((u: number, px = 10) => {
    let best: { t: number; label: string; kind: string; img?: string } | null = null, bd = px / Math.max(1, w);
    for (const m of pts) { const d = Math.abs(uOf(m.t, truthRef.current) - u); if (d < bd) { bd = d; best = m; } }
    if (!best && u > 1 - px / Math.max(1, w)) best = { t: 0, label: 'Today', kind: 'today' };
    return best;
  }, [pts, w]);

  // a hand on the bar: it grabs the handle where it is, or (away from it) moves it there; it then moves by how far the hand moves, slower the
  // higher the hand has slid above the bar; letting go settles on a painting, an eruption or an impact close by
  const H = useRef<{ id: number; x: number; u: number; moved: boolean; x0: number; touch: boolean; sp: number } | null>(null), wheelT = useRef(0);
  const tNow = useRef(t); if (!H.current) tNow.current = t;
  const vib = () => { try { navigator.vibrate?.(8); } catch { /* not every device can */ } };
  const uAtX = (x: number) => { const r = bar.current!.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1); };
  const onDown = (e: React.PointerEvent) => {
    if (e.button > 0) return; (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const u0 = uOf(t, truth), ux = uAtX(e.clientX), grab = Math.abs(ux - u0) * w < 18, u = grab ? u0 : ux;
    H.current = { id: e.pointerId, x: e.clientX, u, moved: false, x0: e.clientX, touch: e.pointerType !== 'mouse', sp: 1 };
    setDrag({ u, speed: SPEEDS[0] }); setHover(null);
    if (!grab) scrubRef.current(tOf(u, truth), true);
  };
  const onMove = (e: React.PointerEvent) => {
    const h = H.current;
    if (!h || h.id !== e.pointerId) { if (e.pointerType === 'mouse' && !H.current) setHover(uAtX(e.clientX)); return; }
    const r = bar.current!.getBoundingClientRect(), dy = Math.max(0, r.top + r.height / 2 - e.clientY - 12), sp = speedAt(dy);
    if (Math.abs(e.clientX - h.x0) > 3) h.moved = true;
    h.u = clamp(h.u + (e.clientX - h.x) / r.width * sp[1], 0, 1); h.x = e.clientX; h.sp = sp[1];
    setDrag({ u: h.u, speed: sp }); scrubRef.current(tOf(h.u, truth), true);
  };
  const onUp = (e: React.PointerEvent) => {
    const h = H.current; if (!h || h.id !== e.pointerId) return; H.current = null; setDrag(null);
    const s = h.sp < 1 ? null : snapAt(h.u, h.touch ? 10 : 7);   // (a hand slowed for fine steps lands where it is)
    if (s) { vib(); scrubRef.current(s.t, false); } else scrubRef.current(tOf(h.u, truth), false);
  };
  const onLeave = () => { if (!H.current) setHover(null); };
  // the wheel nudges time along the bar (down or right towards today), and settles when it stops
  const onWheel = useCallback((e: WheelEvent) => {
    e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, k = e.deltaMode ? 30 : 1;
    const u = clamp(uOf(tNow.current, truthRef.current) + d * k * 0.0001, 0, 1); tNow.current = tOf(u, truthRef.current); scrubRef.current(tNow.current, true);
    clearTimeout(wheelT.current); wheelT.current = window.setTimeout(() => scrubRef.current(tNow.current, false), 220);
  }, []);
  useEffect(() => { const el = bar.current; if (!el) return; el.addEventListener('wheel', onWheel, { passive: false }); return () => el.removeEventListener('wheel', onWheel); }, [onWheel]);
  // the keys: ← and → a step older or younger (with Shift, a fine step); Page Up and Page Down the chapter before or after; Home and End the
  // Earth's birth and today
  const onKey = (e: React.KeyboardEvent) => {
    const u = uOf(t, truth), st = e.shiftKey ? 0.0008 : 0.006;
    const into = (c: { start: number; end: number }) => c.start - Math.min(0.5, (c.start - c.end) * 0.002);
    const i = CHAPTERS.findIndex(c => t <= c.start && t > c.end);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onScrub(tOf(u - st, truth), false);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onScrub(tOf(u + st, truth), false);
    else if (e.key === 'PageUp') onScrub(into(CHAPTERS[Math.max(0, i - 1)]), false);
    else if (e.key === 'PageDown') onScrub(i < CHAPTERS.length - 1 ? into(CHAPTERS[i + 1]) : 0, false);
    else if (e.key === 'Home') onScrub(T_MAX, false); else if (e.key === 'End') onScrub(0, false); else return;
    e.preventDefault();
  };

  const uNow = drag ? drag.u : uOf(t, truth), pct = (u: number) => (u * 100).toFixed(4) + '%';
  const at = drag ? drag.u : hover, tAt = at == null ? null : drag ? tOf(drag.u, truth) : tOf(at, truth);
  const snap = at == null || (drag && drag.speed[1] < 1) ? null : snapAt(at, drag && H.current?.touch ? 10 : 7), tShow = tAt == null ? null : snap && !drag ? snap.t : tAt, pAt = tShow == null ? null : periodAt(tShow);
  const piece = PIECES.find(p => t <= p.a && t >= p.b);
  // the chapters' names under the bar, each only where it has room: the one the moment is in first, then the widest; one that would touch a
  // name already placed is left out (a phone's bar is too narrow for all six)
  const names = useMemo(() => { const fs = w < 520 ? 9.5 : 10.5, cw = fs * 0.56, ok = new Set<number>(), boxes: [number, number][] = [];
    const label = (p: typeof PIECES[number]) => w < 560 && p.short ? p.short : p.name;
    const box = (i: number): [number, number] => { const p = PIECES[i], tw = label(p).length * cw; return i === 0 ? [0, tw] : i === PIECES.length - 1 ? [w - tw, w] : [(p.u0 + p.u1) / 2 * w - tw / 2, (p.u0 + p.u1) / 2 * w + tw / 2]; };
    const order = PIECES.map((_, i) => i).sort((a, b) => (PIECES[a] === piece ? -1 : PIECES[b] === piece ? 1 : (PIECES[b].u1 - PIECES[b].u0) - (PIECES[a].u1 - PIECES[a].u0)));
    for (const i of order) { const [a, b] = box(i); if (boxes.every(([x, y]) => b + 6 <= x || a >= y + 6)) { boxes.push([a, b]); ok.add(i); } }
    return { ok, label }; }, [w, piece]);
  // true scale, in words: how much of the bar the last stretches take, and how thin all of written history would be
  const sinceAst = (66 / T_MAX) * 100, histPx = w * 0.005 / T_MAX;
  const BW = Math.min(250, w), bx = at == null ? 0 : clamp(at * w - BW / 2, 0, w - BW);
  const veil = (from: number, to: number) => ({ left: pct(uOf(from, truth)), width: pct(uOf(to, truth) - uOf(from, truth)) });

  return <div className={'ts' + (truth ? ' true' : '') + (morph ? ' morph' : '') + (drag ? ' dragging' : '')}>
    <div className="ts-main">
    {lead}
    <div className="ts-col">
    {at != null && tShow != null && <div className="ts-bub" style={{ left: bx, width: BW }} aria-hidden="true">
      {snap && snap.img && <img src={thumbOf(snap.img)} alt="" />}
      {snap && <div className="ts-bub-snap">{drag ? 'Let go for: ' : ''}{snap.label}</div>}
      <b>{timeWords(tShow)}</b>
      {pAt && <span className="ts-bub-per" style={{ color: pAt.color }}>{pAt.name}</span>}
      {tShow > 1800 ? <span className="ts-bub-note">No map of the land this far back</span> : tShow > 540 ? <span className="ts-bub-note">The land without its heights</span> : null}
      <span className="ts-bub-day">Earth’s history as one day: <b>{dayClock(tShow)}</b></span>
      {drag && H.current?.touch && <span className="ts-bub-speed">{drag.speed[2]}</span>}
      {drag && !H.current?.touch && drag.speed[1] < 1 && <span className="ts-bub-speed">{drag.speed[2]}</span>}
    </div>}
    <div ref={bar} className="ts-bar" tabIndex={0} role="slider" aria-label="Time: drag along Earth’s history; slide up while dragging for finer steps"
      aria-valuemin={0} aria-valuemax={T_MAX} aria-valuenow={+t.toFixed(4)} aria-valuetext={timeWords(t) + (periodAt(t) ? ', ' + periodAt(t)!.name : '')}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onLeave} onKeyDown={onKey}>
      <div className="ts-marks">
        {life && <i className="ts-life" style={{ left: pct(uOf(life.t, truth)), width: `max(4px, ${pct(uOf(life.to ?? life.t, truth) - uOf(life.t, truth))})` }} />}
        {pts.map((m, i) => <i key={i} className={'ts-mk ' + m.kind + (piece && m.t <= piece.a && m.t >= piece.b ? ' on' : '')} data-label={m.label} style={{ left: pct(uOf(m.t, truth)) }} />)}
      </div>
      <div className="ts-track">
        {CHAPTERS.map(c => { const a = uOf(c.start, truth), b = uOf(c.end, truth), first = PIECES.some(p => p.a === c.start), last = PIECES.some(p => p.b === c.end);
          return <i key={c.name} data-name={c.name} className={'ts-seg' + (t <= c.start && t >= c.end ? ' on' : '')}
            style={{ left: `calc(${pct(a)} + ${first ? 2 : 0.5}px)`, width: `max(0px, calc(${pct(b - a)} - ${(first ? 2 : 0.5) + (last ? 2 : 0.5)}px))`, background: c.color }} />; })}
        <i className="ts-veil far" style={veil(T_MAX, 1800)} />
        <i className="ts-veil" style={veil(1800, 539)} />
        <i className="ts-ahead" style={{ left: pct(uNow) }} />
      </div>
      <i className="ts-knob" style={{ left: pct(uNow) }} />
    </div>
    {truth ? <div className="ts-eras ts-truthrow"><span className="ts-truth">At true scale the first four billion years, before the Cambrian, fill {Math.round(100 * (T_MAX - 539) / T_MAX)}% of the bar; everything
        since the asteroid is the last {sinceAst.toFixed(1)}%, and all of written history would be 1/{Math.round(1 / histPx).toLocaleString('en')} of a pixel wide.</span>
        <button className="link" onClick={() => onTruth(false)}>Back to the stretched bar</button></div>
      : <div className="ts-eras" aria-hidden="true">{PIECES.map((p, i) => names.ok.has(i) && <span key={p.name} className={(piece === p ? 'on' : '') + (i === 0 ? ' first' : i === PIECES.length - 1 ? ' last' : '')}
          style={{ left: pct(p.u0), width: pct(p.u1 - p.u0) }}>{names.label(p)}</span>)}</div>}
    </div>
    {help}
    </div>
  </div>;
}
