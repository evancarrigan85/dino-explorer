// The timeline bar (Evan, 14 Dec 2026: “the slider for the timeline is still kind of not intuitive … best in class … really impressive and
// cutting edge”): all of Earth's history, 4,567 million years, always on one bar, scrubbed like a video. Drag the handle (or anywhere on the
// bar); slide the finger up, off the bar, and it moves slower and slower for fine steps (half, a quarter, a tenth), as a phone's video
// scrubber does. The periods are its chapters, coloured as in the rest of the atlas; a bubble over the finger names the moment, its period, the
// hour it would be if all of Earth's history were one day, and the painting it is near; letting go near a painting, an eruption or an impact
// settles on it. What has not happened yet at the moment is dimmed.
//
// The bar is stretched, and says so: all of time at one scale would leave the dinosaurs a sliver and the Ice Age a hair, so each great stretch
// of time has a share of the bar (PIECES), at one even scale inside it, except the Age of Mammals and the Ice Age, which widen towards today (a log scale) so the
// last 100,000 years are not a single pixel. “True scale” shows the bar as it really is, and says how thin the last parts become.
// Laid out as a video player's (Evan, 15 Dec 2026: “fix the time controls”): play, the bar, and a “?” that says how the bar works and holds
// its two choices, true scale and the zooming dial (TimeDial.tsx), each remembered on the device (Globe3D keeps them).
// The names under the bar zoom it (Evan, 16 Dec 2026, of the classic view: “select the different periods to quickly change the range of the
// slider? That's convenient”): a tap on “Mesozoic” makes the bar the Mesozoic, its names now its periods; a tap on “Jurassic” the Jurassic,
// its names its epochs; “‹” goes back up. A zoom is a window on the same bar (the same stretch inside it, so nothing jumps), and the moment
// stays where it is if it lies inside, else goes to the middle; when the moment moves outside by any other way, the bar zooms out to fit it.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import periodsJson from './content/periods.json';
import scaleJson from './content/timescale.json';
import { timeWords, periodAt } from './Home';
import type { DialMark } from './TimeDial';

const PERIODS = periodsJson as { id: string; name: string; start: number; end: number; color: string }[];
export const T_MAX = 4567;
const per = (id: string) => PERIODS.find(p => p.id === id)!;
/** the bar's great stretches of time and their shares of it, oldest first: each at one even scale, the Age of Mammals and the Ice Age widening towards today
 *  (Evan, 22 Dec 2026: “as we get closer to modern time, the scale and speed of time warp needs to slow down considerably”) */
export const PIECES: { a: number; b: number; u0: number; u1: number; log?: boolean; name: string; short?: string }[] = [
  { a: T_MAX, b: per('cambrian').start, u0: 0, u1: 0.06, name: 'Precambrian' },
  { a: per('cambrian').start, b: per('triassic').start, u0: 0.06, u1: 0.255, name: 'Paleozoic' },
  { a: per('triassic').start, b: per('paleogene').start, u0: 0.255, u1: 0.455, name: 'Mesozoic' },
  { a: per('paleogene').start, b: per('quaternary').start, u0: 0.455, u1: 0.655, log: true, name: 'Age of Mammals', short: 'Mammals' },
  { a: per('quaternary').start, b: per('holocene').start, u0: 0.655, u1: 0.84, log: true, name: 'Ice Age' },
  { a: per('holocene').start, b: 0, u0: 0.84, u1: 1, name: 'Holocene' },
];
/** how fast play goes at a moment, million years a second: it slows as today comes nearer, so each halving of the time left takes about ten seconds
 *  (it went at a million years in under two seconds up to the last day, and all the Ice Age passed in four seconds) */
export const playPace = (t: number) => t > 540 ? 60 : Math.min(9, Math.max(0.0012, t * (t > 100 ? 0.045 : 0.07)));
/** the moments play stops at on its way: about a hundredth of the time left apart */
export const playStep = (t: number) => { const s = Math.pow(10, Math.floor(Math.log10(Math.max(t, 1e-4))) - 1) / 2; return +(Math.round(t / s) * s).toPrecision(4); };
/** the chapters: the eons before the Cambrian, then the atlas's periods */
const CHAPTERS: { name: string; start: number; end: number; color: string }[] = [
  { name: 'Hadean', start: T_MAX, end: per('eoarchean').start, color: '#8e4a3a' },
  { name: 'Archean', start: per('eoarchean').start, end: per('siderian').start, color: '#8a5a8e' },
  { name: 'Proterozoic', start: per('siderian').start, end: per('cambrian').start, color: '#5f78a8' },
  ...PERIODS.filter(p => p.start <= per('cambrian').start).map(p => ({ name: p.name, start: p.start, end: p.end, color: p.color })),
];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** a stretch of time the bar can zoom to; kind says what lies inside it */
export type Span = { name: string; start: number; end: number; color?: string; kind: 'piece' | 'eon' | 'era' | 'period' | 'epoch' | 'age' };
const DIVS = scaleJson as { name: string; start: number; end: number; rank: number }[];
const EONS: Span[] = CHAPTERS.slice(0, 3).map(c => ({ ...c, kind: 'eon' }));
const PRO_ERAS: Span[] = [
  { name: 'Paleoproterozoic', start: per('siderian').start, end: per('calymmian').start, color: '#7f6fb0', kind: 'era' },
  { name: 'Mesoproterozoic', start: per('calymmian').start, end: per('tonian').start, color: '#6683b5', kind: 'era' },
  { name: 'Neoproterozoic', start: per('tonian').start, end: per('cambrian').start, color: '#5d97b8', kind: 'era' },
];
const within = (s: { start: number; end: number }) => (c: { start: number; end: number }) => c.start <= s.start + 1e-9 && c.end >= s.end - 1e-9 && (c.start !== s.start || c.end !== s.end);
const periodsIn = (s: Span): Span[] => PERIODS.filter(within(s)).map(p => ({ name: p.name, start: p.start, end: p.end, color: p.color, kind: 'period' }));
const divsIn = (s: Span, rank: number, kind: Span['kind']): Span[] => DIVS.filter(d => d.rank === rank).filter(within(s)).map(d => ({ name: d.name, start: d.start, end: d.end, kind }));
/** what a stretch is made of, oldest first (the names the bar shows when zoomed to it): all of time its great stretches; the Precambrian its
 *  eons, the Proterozoic its eras; the Paleozoic and Mesozoic their periods, each period its epochs (ICS 2024, as the classic timeline has
 *  them); the Age of Mammals its epochs; the Ice Age and the Holocene their ages */
export function partsOf(s: Span | null): Span[] {
  if (!s) return PIECES.map(p => ({ name: p.name, start: p.a, end: p.b, kind: 'piece' }));
  if (s.kind === 'piece') return s.name === 'Precambrian' ? EONS : s.name === 'Age of Mammals' ? divsIn(s, 1, 'epoch') : s.name === 'Ice Age' || s.name === 'Holocene' ? divsIn(s, 2, 'age') : periodsIn(s);
  if (s.kind === 'eon') return s.name === 'Proterozoic' ? PRO_ERAS : periodsIn(s);
  if (s.kind === 'era') return periodsIn(s);
  if (s.kind === 'period') return divsIn(s, 1, 'epoch');
  return [];
}
/** a part's colour: its own (eons, eras, periods), else its period's, a little darker every other one so neighbours part */
const colourOf = (s: Span, i: number) => s.color || `color-mix(in srgb, ${(PERIODS.find(p => (s.start + s.end) / 2 <= p.start && (s.start + s.end) / 2 >= p.end) || PERIODS[0]).color} ${i % 2 ? 66 : 84}%, #0b1020)`;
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

// the width of a name under the bar as the browser draws it (the type of .ts-eras), kept per text
const TW = new Map<string, number>(); let twCtx: CanvasRenderingContext2D | null = null;
const textW = (s: string, px = 12) => { const k = px + '|' + s, v = TW.get(k); if (v != null) return v;
  twCtx = twCtx || document.createElement('canvas').getContext('2d'); if (!twCtx) return s.length * px * 0.56;
  twCtx.font = px + 'px system-ui, sans-serif'; const m = Math.ceil(twCtx.measureText(s).width); TW.set(k, m); return m; };

export function TimeScrub({ t, onScrub, marks, lead, help, truth, onTruth }: Props) {
  const bar = useRef<HTMLDivElement>(null);
  // the zoom: the stretches the bar has been zoomed through, the last the one it shows (none: all of time); the true-scale bar is never zoomed
  const [path, setPath] = useState<Span[]>([]);
  const range = truth ? null : path[path.length - 1] || null;
  const [morph, setMorph] = useState(false), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setMorph(true); const k = window.setTimeout(() => setMorph(false), 750); return () => clearTimeout(k); }, [truth, range]);
  useEffect(() => { if (truth) setPath([]); }, [truth]);
  // the window: the zoomed stretch's place on the whole bar, so a zoom keeps the bar's own stretch inside it
  const W0 = range ? uOf(range.start, truth) : 0, W1 = range ? uOf(range.end, truth) : 1;
  const uIn = (x: number) => (uOf(x, truth) - W0) / (W1 - W0), tIn = (u: number) => tOf(W0 + clamp(u, 0, 1) * (W1 - W0), truth);
  const map = useRef({ uIn, tIn }); map.current = { uIn, tIn };
  const inRange = (x: number, s: Span) => { const e = Math.max(1e-7, (s.start - s.end) * 1e-3); return x <= s.start + e && x >= s.end - e; };
  // the moment moved outside the zoomed stretch by another way (search, a card, play, a link): zoom out until it fits
  useEffect(() => { setPath(p => { let k = p.length; while (k > 0 && !inRange(t, p[k - 1])) k--; return k === p.length ? p : p.slice(0, k); }); }, [t]);
  /** zoom the bar to a stretch (in: one of the names under it; or back up the path); the moment goes to its middle only if it lies outside */
  const zoomTo = (next: Span[]) => {
    const s = next[next.length - 1]; setPath(next);
    if (s && !inRange(t, s)) { const a = uOf(s.start, truth), b = uOf(s.end, truth); onScrub(tOf((a + b) / 2, truth), false); }
  };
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
    for (const m of pts) { const d = Math.abs(map.current.uIn(m.t) - u); if (d < bd) { bd = d; best = m; } }
    if (!best && u > 1 - px / Math.max(1, w) && map.current.tIn(1) < 1e-9) best = { t: 0, label: 'Today', kind: 'today' };
    return best;
  }, [pts, w]);

  // a hand on the bar: it grabs the handle where it is, or (away from it) moves it there; it then moves by how far the hand moves, slower the
  // higher the hand has slid above the bar; letting go settles on a painting, an eruption or an impact close by
  const H = useRef<{ id: number; x: number; u: number; moved: boolean; x0: number; touch: boolean; sp: number; box: DOMRect } | null>(null), wheelT = useRef(0), moveRaf = useRef(0); useEffect(() => () => cancelAnimationFrame(moveRaf.current), []);
  const tNow = useRef(t), tWas = useRef(t); if (!H.current && tWas.current !== t) tNow.current = t; tWas.current = t;
  const vib = () => { try { navigator.vibrate?.(8); } catch { /* not every device can */ } };
  const uAtX = (x: number) => { const r = bar.current!.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1); };
  const onDown = (e: React.PointerEvent) => {
    if (e.button > 0) return; (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const u0 = uIn(t), ux = uAtX(e.clientX), grab = Math.abs(ux - u0) * w < 18, u = grab ? u0 : ux;
    H.current = { id: e.pointerId, x: e.clientX, u, moved: false, x0: e.clientX, touch: e.pointerType !== 'mouse', sp: 1, box: bar.current!.getBoundingClientRect() };
    setDrag({ u, speed: SPEEDS[0] }); setHover(null);
    if (!grab) scrubRef.current(tIn(u), true);
  };
  const onMove = (e: React.PointerEvent) => {
    const h = H.current;
    if (!h || h.id !== e.pointerId) { if (e.pointerType === 'mouse' && !H.current) setHover(uAtX(e.clientX)); return; }
    const r = h.box, dy = Math.max(0, r.top + r.height / 2 - e.clientY - 12), sp = speedAt(dy);
    if (Math.abs(e.clientX - h.x0) > 3) h.moved = true;
    h.u = clamp(h.u + (e.clientX - h.x) / r.width * sp[1], 0, 1); h.x = e.clientX; h.sp = sp[1];
    // (once a frame, however often the hand reports)
    if (!moveRaf.current) moveRaf.current = requestAnimationFrame(() => { moveRaf.current = 0; const q = H.current; if (!q) return; setDrag({ u: q.u, speed: SPEEDS.find(s => s[1] === q.sp)! }); scrubRef.current(map.current.tIn(q.u), true); });
  };
  const onUp = (e: React.PointerEvent) => {
    const h = H.current; if (!h || h.id !== e.pointerId) return; H.current = null; cancelAnimationFrame(moveRaf.current); moveRaf.current = 0; setDrag(null);
    const s = h.sp < 1 ? null : snapAt(h.u, h.touch ? 10 : 7);   // (a hand slowed for fine steps lands where it is)
    if (s) { vib(); scrubRef.current(s.t, false); } else scrubRef.current(tIn(h.u), false);
  };
  const onLeave = () => { if (!H.current) setHover(null); };
  // the wheel nudges time along the bar (down or right towards today), and settles when it stops
  const onWheel = useCallback((e: WheelEvent) => {
    e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, k = e.deltaMode ? 30 : 1;
    const u = clamp(map.current.uIn(tNow.current) + d * k * 0.0001, 0, 1); tNow.current = map.current.tIn(u); scrubRef.current(tNow.current, true);
    clearTimeout(wheelT.current); wheelT.current = window.setTimeout(() => scrubRef.current(tNow.current, false), 220);
  }, []);
  useEffect(() => { const el = bar.current; if (!el) return; el.addEventListener('wheel', onWheel, { passive: false }); return () => el.removeEventListener('wheel', onWheel); }, [onWheel]);
  // the keys: ← and → a step older or younger (with Shift, a fine step); Page Up and Page Down the chapter (or part of the zoomed stretch)
  // before or after; Home and End its ends (the Earth's birth and today); Escape zooms out a step
  const parts = useMemo(() => partsOf(range), [range]);
  const onKey = (e: React.KeyboardEvent) => {
    const u = uIn(t), st = e.shiftKey ? 0.0008 : 0.006, ch = range ? (parts.length ? parts : [range]) : CHAPTERS;
    const into = (c: { start: number; end: number }) => c.start - Math.min(0.5, (c.start - c.end) * 0.002);
    const i = ch.findIndex(c => t <= c.start && t > c.end);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onScrub(tIn(u - st), false);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onScrub(tIn(u + st), false);
    else if (e.key === 'PageUp') onScrub(into(ch[Math.max(0, i - 1)]), false);
    else if (e.key === 'PageDown') onScrub(i < ch.length - 1 ? into(ch[i + 1]) : tIn(1), false);
    else if (e.key === 'Home') onScrub(tIn(0), false); else if (e.key === 'End') onScrub(tIn(1), false);
    else if (e.key === 'Escape' && path.length) zoomTo(path.slice(0, -1)); else return;
    e.preventDefault();
  };

  const uNow = drag ? drag.u : clamp(uIn(t), 0, 1), pct = (u: number) => (u * 100).toFixed(4) + '%';
  const at = drag ? drag.u : hover, tAt = at == null ? null : tIn(drag ? drag.u : at);
  const snap = at == null || (drag && drag.speed[1] < 1) ? null : snapAt(at, drag && H.current?.touch ? 10 : 7), tShow = tAt == null ? null : snap && !drag ? snap.t : tAt, pAt = tShow == null ? null : periodAt(tShow);
  // the names under the bar (the great stretches, or the parts of the stretch the bar is zoomed to), each a button that zooms the bar to
  // it, shown only where it has room: the one the moment is in first, then the widest; one that would touch a name already placed (or the
  // “‹” back up) is left out (a phone's bar is too narrow for all six)
  const cur = parts.find(p => t <= p.start && t >= p.end) || null, upTo = path.length ? (path.length > 1 ? path[path.length - 2].name : 'All of time') : '';
  // (the way back up names where it goes, unless that would push a name out: then it is a bare “‹”, its words in its title)
  const names = useMemo(() => {   // (the names' type, 12 px on every screen since the share eval, measured as the browser draws it)
    const label = (p: Span) => { const P = range ? null : PIECES.find(q => q.name === p.name); return w < 560 && P?.short ? P.short : p.name; };
    const span = (p: Span) => [clamp(uIn(p.start), 0, 1), clamp(uIn(p.end), 0, 1)];
    const box = (i: number): [number, number] => { const p = parts[i], tw = textW(label(p)), [a, b] = span(p);
      return !range && i === 0 ? [0, tw] : !range && i === parts.length - 1 ? [w - tw, w] : [clamp((a + b) / 2 * w - tw / 2, 0, w - tw), clamp((a + b) / 2 * w + tw / 2, tw, w)]; };
    const wide = (i: number) => span(parts[i])[1] - span(parts[i])[0];
    const order = parts.map((_, i) => i).sort((a, b) => (parts[a] === cur ? -1 : parts[b] === cur ? 1 : wide(b) - wide(a)));
    // a name with no room where it is centred may step aside a few pixels (at most 10), still covering the middle of its own stretch
    // (on a phone's bar the Paleozoic's name had been left out by half a pixel; further, a name pushed its neighbour out)
    const lay = (up: string) => { const ok = new Set<number>(), at: Record<number, [number, number]> = {}, boxes: [number, number][] = up ? [[0, textW(up, up === '‹' ? 15.6 : 12) + 4]] : [];
      for (const i of order) { const [a, b] = box(i), [s0, s1] = span(parts[i]), mid = (s0 + s1) / 2 * w;
        for (let k = 0; k <= 20; k++) { const d = k % 2 ? (k + 1) / 2 : -k / 2, x = a + d, y = b + d;
          if (x < 0 || y > w || (k && (mid < x + 3 || mid > y - 3))) continue;   // (where it stands by rule it always may: the first and last names sit at the bar's ends, which on a wide bar is off their stretch's middle)
          if (boxes.every(([p, q]) => y + 5 <= p || x >= q + 5)) { boxes.push([x, y]); ok.add(i); at[i] = [x, y]; break; } } }
      return { ok, at, up }; };
    const full = upTo ? lay('‹ ' + upTo) : lay(''), bare = upTo ? lay('‹') : full;
    return { ...(full.ok.size >= bare.ok.size ? full : bare), label }; }, [w, parts, cur, upTo, range, W0, W1]);
  // true scale, in words: how much of the bar the last stretches take, and how thin all of written history would be
  const sinceAst = (66 / T_MAX) * 100, histPx = w * 0.005 / T_MAX;
  const BW = Math.min(250, w), bx = at == null ? 0 : clamp(at * w - BW / 2, 0, w - BW);
  const veil = (from: number, to: number) => { const a = clamp(uIn(from), 0, 1), b = clamp(uIn(to), 0, 1); return { left: pct(a), width: pct(Math.max(0, b - a)) }; };
  const shown = (x: number) => { const u = uIn(x); return u >= -1e-6 && u <= 1 + 1e-6; };
  const segs: (Span & { c: string })[] = range ? [{ ...range, c: colourOf(range, 1) }, ...parts.map((p, i) => ({ ...p, c: colourOf(p, i) }))] : CHAPTERS.map(c => ({ ...c, kind: 'eon' as const, c: c.color }));

  return <div className={'ts' + (truth ? ' true' : '') + (morph ? ' morph' : '') + (drag ? ' dragging' : '')}>
    <div className="ts-main">
    {lead}
    <div className="ts-col">
    {at != null && tShow != null && <div className="ts-bub" style={{ left: bx, width: BW }} aria-hidden="true">
      {snap && snap.img && <img src={thumbOf(snap.img)} alt="" />}
      {snap && <div className="ts-bub-snap">{drag ? 'Let go to stop at: ' : ''}{snap.label}</div>}
      <b>{timeWords(tShow)}</b>
      {pAt && <span className="ts-bub-per" style={{ color: pAt.color }}>{pAt.name}</span>}
      {tShow > 1800 ? <span className="ts-bub-note">No map of the land this far back</span> : tShow > 540 ? <span className="ts-bub-note">The land without its heights</span> : null}
      <span className="ts-bub-day">Earth’s history as one day: <b>{dayClock(tShow)}</b></span>
      {drag && H.current?.touch && <span className="ts-bub-speed">{drag.speed[2]}</span>}
      {drag && !H.current?.touch && drag.speed[1] < 1 && <span className="ts-bub-speed">{drag.speed[2]}</span>}
    </div>}
    <div ref={bar} className="ts-bar" tabIndex={0} role="slider" aria-label={'Time' + (range ? ', zoomed to the ' + range.name : '') + ': drag along Earth’s history; slide up while dragging for finer steps' + (range ? '; Escape zooms out' : '')}
      aria-valuemin={range ? range.end : 0} aria-valuemax={range ? range.start : T_MAX} aria-valuenow={+t.toFixed(4)} aria-valuetext={timeWords(t) + (periodAt(t) ? ', ' + periodAt(t)!.name : '')}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onLeave} onKeyDown={onKey}>
      <div className="ts-marks">
        {life && (shown(life.t) || shown(life.to ?? life.t) || (life.t >= (range?.start ?? T_MAX) && (life.to ?? life.t) <= (range?.end ?? 0))) && <i className="ts-life" style={{ left: pct(clamp(uIn(life.t), 0, 1)),
          width: `max(4px, ${pct(clamp(uIn(life.to ?? life.t), 0, 1) - clamp(uIn(life.t), 0, 1))})` }} />}
        {pts.map((m, i) => shown(m.t) && <i key={i} className={'ts-mk ' + m.kind + (cur && m.t <= cur.start && m.t >= cur.end ? ' on' : '')} data-label={m.label} style={{ left: pct(uIn(m.t)) }} />)}
      </div>
      <div className="ts-track">
        {segs.map((c, j) => { const a = clamp(uIn(c.start), 0, 1), b = clamp(uIn(c.end), 0, 1), base = range && j === 0;
          const first = base || (range ? a < 1e-6 : PIECES.some(p => p.a === c.start)), last = base || (range ? b > 1 - 1e-6 : PIECES.some(p => p.b === c.end));
          return <i key={(base ? 'whole ' : '') + c.name} data-name={c.name} className={'ts-seg' + (base ? ' base' : '') + (!base && t <= c.start && t >= c.end ? ' on' : '')}
            style={{ left: `calc(${pct(a)} + ${first ? 2 : 0.5}px)`, width: `max(0px, calc(${pct(b - a)} - ${(first ? 2 : 0.5) + (last ? 2 : 0.5)}px))`, background: c.c }} />; })}
        <i className="ts-veil far" style={veil(T_MAX, 1800)} />
        <i className="ts-veil" style={veil(1800, 539)} />
        <i className="ts-ahead" style={{ left: pct(uNow) }} />
      </div>
      <i className="ts-knob" style={{ left: pct(uNow) }} />
    </div>
    {truth ? <div className="ts-eras ts-truthrow"><span className="ts-truth">At true scale the first four billion years, before the Cambrian, fill {Math.round(100 * (T_MAX - 539) / T_MAX)}% of the bar; everything
        since the asteroid is the last {sinceAst.toFixed(1)}%, and all of written history would be 1/{Math.round(1 / histPx).toLocaleString('en')} of a pixel wide.</span>
        <button className="link" onClick={() => onTruth(false)}>Back to the stretched bar</button></div>
      : <div className="ts-eras" role="group" aria-label="Zoom the bar to a stretch of time">
          {upTo && <button className={'ts-up' + (names.up === '‹' ? ' bare' : '')} onClick={() => zoomTo(path.slice(0, -1))} title={'Zoom the bar out to ' + (upTo === 'All of time' ? 'all of time' : 'the ' + upTo)}
            aria-label={'Zoom the bar out to ' + (upTo === 'All of time' ? 'all of time' : 'the ' + upTo)}>{names.up}</button>}
          {parts.map((p, i) => names.ok.has(i) && <button key={p.name} className={'ts-name' + (cur === p ? ' on' : '')} onClick={() => zoomTo([...path, p])}
            title={'Zoom the bar to the ' + p.name} style={{ left: (names.at[i][0] + names.at[i][1]) / 2 }}>{names.label(p)}</button>)}
          {range && !parts.length && <span className="ts-here">{range.name}</span>}
        </div>}
    </div>
    {help}
    </div>
  </div>;
}
