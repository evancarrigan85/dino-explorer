// The time dial (Evan, 7 Dec 2026: “Where is the full time scale slider — it can work like a zooming dial too”): the whole
// history of the Earth, 4,567 million years ago to today, as a ruler under a fixed needle. Drag it to move through time (it
// keeps a little momentum), zoom it like a dial (wheel, pinch, or − and +) from all of time down to a few centuries, and tap
// a band — an eon, an era, a period or an epoch — to fit it. The bands are the atlas's own periods (content/periods.json)
// and the epochs of the Age of Mammals (data_mammals.js); the moments on it are the globe's paintings, eruptions and impacts.
// Older than what the globe can draw is veiled and says so: no heights before 540 million years ago, no map of the land
// before 1,800.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import periodsJson from './content/periods.json';

const PERIODS = periodsJson as { id: string; name: string; start: number; end: number; color: string }[];
export const T_MAX = 4567;
type Band = { name: string; start: number; end: number; color: string };
const per = (id: string) => PERIODS.find(p => p.id === id)!;
const EONS: Band[] = [
  { name: 'Hadean', start: 4567, end: per('eoarchean').start, color: '#8e4a3a' },
  { name: 'Archean', start: per('eoarchean').start, end: per('siderian').start, color: '#8a5a8e' },
  { name: 'Proterozoic', start: per('siderian').start, end: per('cambrian').start, color: '#5f78a8' },
  { name: 'Phanerozoic', start: per('cambrian').start, end: 0, color: '#4f8f6a' },
];
const ERAS: Band[] = [
  ...['eoarchean', 'paleoarchean', 'mesoarchean', 'neoarchean'].map(id => { const p = per(id); return { name: p.name, start: p.start, end: p.end, color: p.color }; }),
  { name: 'Paleoproterozoic', start: per('siderian').start, end: per('calymmian').start, color: '#7f6fb0' },
  { name: 'Mesoproterozoic', start: per('calymmian').start, end: per('tonian').start, color: '#6683b5' },
  { name: 'Neoproterozoic', start: per('tonian').start, end: per('cambrian').start, color: '#5d97b8' },
  { name: 'Paleozoic', start: per('cambrian').start, end: per('triassic').start, color: '#4a9a78' },
  { name: 'Mesozoic', start: per('triassic').start, end: per('paleogene').start, color: '#3a9a8c' },
  { name: 'Cenozoic', start: per('paleogene').start, end: 0, color: '#c08a4a' },
];
const PERIOD_ROW: Band[] = PERIODS.filter(p => p.start <= per('siderian').start && p.id !== 'holocene')
  .map(p => ({ name: p.name, start: p.start, end: p.id === 'quaternary' ? 0 : p.end, color: p.color }));
const EPOCHS: Band[] = [
  { name: 'Paleocene', start: 66, end: 56, color: '#b07a4a' }, { name: 'Eocene', start: 56, end: 33.9, color: '#c48d52' },
  { name: 'Oligocene', start: 33.9, end: 23, color: '#cf9e5e' }, { name: 'Miocene', start: 23, end: 5.33, color: '#d9ad68' },
  { name: 'Pliocene', start: 5.33, end: 2.58, color: '#e2bd78' }, { name: 'Pleistocene', start: 2.58, end: per('holocene').start, color: '#8fbcd8' },
  { name: 'Holocene', start: per('holocene').start, end: 0, color: '#9fd49a' },
];
const ROWS: { bands: Band[]; y: number; h: number; font: number }[] = [
  { bands: EONS, y: 18, h: 13, font: 10 }, { bands: ERAS, y: 32, h: 15, font: 10.5 }, { bands: PERIOD_ROW, y: 48, h: 20, font: 12 }, { bands: EPOCHS, y: 69, h: 14, font: 10.5 },
];
const H = 104, TICK_Y = 84;
const STEPS = [2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002, 0.0001];
const MIN_SPAN = 0.0004, MAX_SPAN = T_MAX * 1.15;

/** a tick's words: 4 billion, 500 million, 20 thousand, 1,500 years, Today */
export function tickWords(v: number) {
  if (v <= 1e-9) return 'Today';
  if (v >= 1000) return +(v / 1000).toFixed(2) + ' billion';
  if (v >= 1) return +v.toFixed(2) + ' million';
  if (v >= 0.001) return +(v * 1000).toFixed(2) + ' thousand';
  return Math.round(v * 1e6).toLocaleString('en') + ' years';
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface DialMark { t: number; to?: number; label: string; kind: 'painting' | 'volcano' | 'impact' | 'site' | 'life' }
interface Props { t: number; onScrub: (t: number, live: boolean) => void; marks: DialMark[]; lead?: ReactNode; extra?: ReactNode; swap?: ReactNode }

export function TimeDial({ t, onScrub, marks, lead, extra, swap }: Props) {
  const cv = useRef<HTMLCanvasElement>(null), wrap = useRef<HTMLDivElement>(null);
  const span = useRef(t > 540 ? MAX_SPAN : Math.max(0.05, Math.min(620, t * 3 + 40))), tRef = useRef(t);
  const [, redraw] = useState(0); const [scaleWords, setScaleWords] = useState('');
  const scrubRef = useRef(onScrub); scrubRef.current = onScrub;
  tRef.current = t;
  const width = () => cv.current ? cv.current.clientWidth : 600;
  const ppm = () => width() / span.current;                       // pixels per million years
  // the time at the middle of the ruler: the needle's, except near today and the Earth's birth, where the ruler stops and the needle moves on
  const mid = () => { const s = span.current, lo = s * 0.44, hi = T_MAX + s * 0.06 - s / 2; return hi < lo ? T_MAX / 2 : clamp(tRef.current, lo, hi); };
  const xOf = (v: number) => width() / 2 - (v - mid()) * ppm();
  const tOfX = (x: number) => mid() - (x - width() / 2) / ppm();

  const draw = useCallback(() => {
    const c = cv.current; if (!c) return; const w = c.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(H * dpr); }
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H);
    const k = w / span.current, c0 = mid(), X = (v: number) => w / 2 - (v - c0) * k;
    // the bands, each named where it has room
    for (const R of ROWS) for (const b of R.bands) {
      const x0 = X(b.start), x1 = X(b.end); if (x1 < 0 || x0 > w || x1 - x0 < 0.6) continue;
      const a = Math.max(0, x0), bb = Math.min(w, x1), inside = tRef.current <= b.start && tRef.current >= b.end;
      g.globalAlpha = inside ? 0.95 : 0.55; g.fillStyle = b.color; g.fillRect(a, R.y, Math.max(0.6, bb - a - 0.6), R.h); g.globalAlpha = 1;
      g.font = `${inside ? 600 : 500} ${R.font}px system-ui, sans-serif`; const tw = g.measureText(b.name).width;
      if (bb - a > tw + 10) { g.fillStyle = 'rgba(255,250,240,0.95)'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 3;
        g.fillText(b.name, clamp((a + bb) / 2 - tw / 2, a + 4, bb - tw - 4), R.y + R.h / 2 + R.font * 0.36); g.shadowBlur = 0; }
    }
    // what the globe cannot draw, veiled: before 1,800 million years ago no map of the land; before 540 no heights
    for (const [from, to, alpha, words] of [[T_MAX + 1, 1800, 0.55, 'no map of the land'], [1800, 540, 0.25, 'the land without its heights']] as [number, number, number, string][]) {
      const x0 = Math.max(0, X(from)), x1 = Math.min(w, X(to)); if (x1 <= x0) continue;
      g.fillStyle = `rgba(6,9,16,${alpha})`; g.fillRect(x0, ROWS[0].y, x1 - x0, ROWS[3].y + ROWS[3].h - ROWS[0].y);
      g.font = 'italic 10px system-ui, sans-serif'; const tw = g.measureText(words).width;
      if (x1 - x0 > tw + 16) { g.fillStyle = 'rgba(214,190,150,0.75)'; g.fillText(words, clamp(x1 - tw - 8, x0 + 6, w - tw - 6), ROWS[3].y + ROWS[3].h - 3); }
    }
    // the ruler ends at today (nothing is drawn past it) and at the Earth's birth; where it runs on past an edge of the dial, its bands fade
    // out there instead of stopping short, so a cut band never looks like the end of time
    for (const [side, runs] of [[0, X(T_MAX) < -1], [1, X(0) > w + 1]] as [number, boolean][]) {
      if (!runs) continue; const fw = Math.min(28, w * 0.06), x0 = side ? w - fw : 0, gr = g.createLinearGradient(x0, 0, x0 + fw, 0);
      gr.addColorStop(side ? 0 : 1, 'rgba(0,0,0,0)'); gr.addColorStop(side ? 1 : 0, 'rgba(0,0,0,1)');
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(x0, ROWS[0].y, fw, ROWS[3].y + ROWS[3].h - ROWS[0].y); g.restore();
    }
    { const xn = X(0); if (xn > 0 && xn < w) { g.fillStyle = 'rgba(243,215,156,0.5)'; g.fillRect(Math.round(xn) - 0.5, ROWS[0].y, 1, ROWS[3].y + ROWS[3].h - ROWS[0].y); } }
    // the ticks, at a step that leaves room for their words
    const step = STEPS.slice().reverse().find(s => s * k >= (w < 500 ? 70 : 88)) || STEPS[0];
    g.strokeStyle = 'rgba(240,225,190,0.45)'; g.fillStyle = 'rgba(240,228,200,0.8)'; g.font = '10.5px system-ui, sans-serif'; g.lineWidth = 1;
    const lo = Math.max(0, c0 - (w / 2) / k), hi = Math.min(T_MAX, c0 + (w / 2) / k);   // the youngest and oldest times on the ruler
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      const x = Math.round(X(v)) + 0.5; g.beginPath(); g.moveTo(x, TICK_Y); g.lineTo(x, TICK_Y + 6); g.stroke();
      const s = tickWords(v), tw = g.measureText(s).width; g.fillText(s, clamp(x - tw / 2, 2, w - tw - 2), TICK_Y + 17);
    }
    for (let v = Math.ceil(lo / (step / 5)) * (step / 5); v <= hi + 1e-9; v += step / 5) { const x = Math.round(X(v)) + 0.5; g.beginPath(); g.moveTo(x, TICK_Y); g.lineTo(x, TICK_Y + 3); g.stroke(); }
    // the moments: paintings (gold diamonds), eruptions (ember), impacts (white)
    for (const m of marks) {
      if (m.kind === 'life') {                         // an animal's life: a green bar across its span, named when there is room
        const a = Math.max(-2, X(m.t)), b = Math.min(w + 2, X(m.to ?? m.t)); if (b < 0 || a > w) continue; const bw = Math.max(3, b - a);
        g.fillStyle = 'rgba(126, 214, 140, 0.9)'; g.beginPath(); g.roundRect(a, 5, bw, 9, 4.5); g.fill();
        const s = m.label, tw = g.measureText(s).width; if (bw > tw + 12) { g.fillStyle = '#0d1a10'; g.fillText(s, a + (bw - tw) / 2, 13); }
        else { g.fillStyle = 'rgba(160, 230, 170, 0.95)'; const lx = b + 5 + tw < w ? b + 5 : a - 5 - tw; g.fillText(s, Math.max(2, lx), 13); }
        continue;
      }
      const x = X(m.t); if (x < -6 || x > w + 6) continue;
      if (m.to != null) { const x1 = X(m.to); if (x1 - x > 3) { g.fillStyle = m.kind === 'impact' ? 'rgba(220,235,255,0.5)' : 'rgba(255,120,60,0.45)'; g.fillRect(x, 9, x1 - x, 4); } }
      g.fillStyle = m.kind === 'painting' ? '#f3d79c' : m.kind === 'impact' ? '#e8f2ff' : m.kind === 'site' ? '#ffcf70' : '#ff7a3c';
      g.beginPath(); if (m.kind === 'painting' || m.kind === 'site') { g.moveTo(x, 5); g.lineTo(x + 4.5, 10); g.lineTo(x, 15); g.lineTo(x - 4.5, 10); } else g.arc(x, 11, 3.4, 0, 7); g.fill();
    }
    // the needle
    const xc = X(tRef.current); g.fillStyle = '#f3d79c'; g.shadowColor = 'rgba(243,215,156,0.8)'; g.shadowBlur = 8; g.fillRect(xc - 1, 2, 2, TICK_Y + 6 - 2); g.shadowBlur = 0;
    g.beginPath(); g.moveTo(xc - 6, 0); g.lineTo(xc + 6, 0); g.lineTo(xc, 7); g.fill();
    { const sp = +span.current.toPrecision(2); setScaleWords(tickWords(sp) + (sp >= 0.001 ? ' years' : '') + ' across'); }
  }, [marks]);

  useEffect(() => { draw(); }, [t, draw]);
  useEffect(() => { const ro = new ResizeObserver(() => draw()); if (cv.current) ro.observe(cv.current); return () => ro.disconnect(); }, [draw]);

  // a drag moves time, with a little momentum after; a tap on a band fits it; a tap on a moment goes to it
  const P = useRef<{ id: number; x: number; y: number; t0: number; moved: boolean; hist: [number, number][] }[]>([]), pinch = useRef<{ d: number; s: number } | null>(null), coast = useRef(0);
  const zoomTo = (s: number) => { span.current = clamp(s, MIN_SPAN, MAX_SPAN); draw(); redraw(v => v + 1); };
  const go = (v: number, live: boolean) => { const nt = clamp(v, 0, T_MAX); tRef.current = nt; scrubRef.current(nt, live); draw(); };
  const onDown = (e: React.PointerEvent) => {
    cancelAnimationFrame(coast.current); (e.target as Element).setPointerCapture(e.pointerId);
    P.current.push({ id: e.pointerId, x: e.clientX, y: e.clientY, t0: tRef.current, moved: false, hist: [[performance.now(), e.clientX]] });
    if (P.current.length === 2) { const [a, b] = P.current; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: span.current }; }
  };
  const onMove = (e: React.PointerEvent) => {
    const p = P.current.find(q => q.id === e.pointerId); if (!p) return;
    if (pinch.current && P.current.length === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = P.current, d = Math.hypot(a.x - b.x, a.y - b.y); zoomTo(pinch.current.s * pinch.current.d / Math.max(10, d)); return; }
    const dx = e.clientX - p.hist[0][1]; if (Math.abs(dx) > 4) p.moved = true; if (!p.moved) return;
    p.hist.push([performance.now(), e.clientX]); if (p.hist.length > 6) p.hist.splice(1, 1);
    go(p.t0 + dx / ppm(), true);
  };
  const onUp = (e: React.PointerEvent) => {
    const i = P.current.findIndex(q => q.id === e.pointerId); if (i < 0) return; const p = P.current[i]; P.current.splice(i, 1);
    if (pinch.current) { if (!P.current.length) pinch.current = null; return; }
    if (!p.moved) { tap(e); return; }
    const h = p.hist, a = h[Math.max(0, h.length - 4)], b = h[h.length - 1], dt = Math.max(1, b[0] - a[0]);
    let v = (b[1] - a[1]) / dt / ppm();                              // million years per millisecond
    if (Math.abs(v * 16) * ppm() < 2) { go(tRef.current, false); return; }
    let last = performance.now();
    const step = (now: number) => { const d = now - last; last = now; v *= Math.pow(0.93, d / 16); const nt = clamp(tRef.current + v * d, 0, T_MAX);
      if (Math.abs(v * 16) * ppm() < 0.6 || nt === 0 || nt === T_MAX) { go(nt, false); return; } go(nt, true); coast.current = requestAnimationFrame(step); };
    coast.current = requestAnimationFrame(step);
  };
  const tap = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (y < 17) { let best: DialMark | null = null, bd = 12; for (const m of marks) { const d = Math.abs(xOf(m.t) - x); if (d < bd) { bd = d; best = m; } } if (best) { go(best.t, false); return; } }
    for (const R of ROWS) if (y >= R.y && y <= R.y + R.h) {
      const v = tOfX(x), b = R.bands.find(q => v <= q.start && v >= q.end); if (!b) return;
      span.current = clamp((b.start - b.end) * 1.25, MIN_SPAN, MAX_SPAN); tRef.current = (b.start + b.end) / 2; go(tRef.current, false); redraw(n => n + 1); return; }
    go(tOfX(x), false);
  };
  const onWheel = useCallback((e: WheelEvent) => {
    e.preventDefault(); cancelAnimationFrame(coast.current);
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { const d = (e.deltaX || e.deltaY) / ppm(); go(tRef.current - d, true); clearTimeout((onWheel as unknown as { k?: number }).k); (onWheel as unknown as { k?: number }).k = window.setTimeout(() => go(tRef.current, false), 220); return; }
    zoomTo(span.current * Math.pow(1.0018, e.deltaY * (e.deltaMode ? 30 : 1)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw]);
  useEffect(() => { const c = cv.current; if (!c) return; c.addEventListener('wheel', onWheel, { passive: false }); return () => c.removeEventListener('wheel', onWheel); }, [onWheel]);
  const onKey = (e: React.KeyboardEvent) => {
    const s = span.current / 40;
    if (e.key === 'ArrowLeft') go(tRef.current + s, false); else if (e.key === 'ArrowRight') go(tRef.current - s, false);
    else if (e.key === '+' || e.key === '=') zoomTo(span.current / 1.6); else if (e.key === '-' || e.key === '_') zoomTo(span.current * 1.6);
    else if (e.key === 'Home') go(T_MAX, false); else if (e.key === 'End') go(0, false); else return;
    e.preventDefault();
  };

  return <div className="td" ref={wrap}>
    <canvas ref={cv} className="td-cv" tabIndex={0} role="slider" aria-label="Time: drag to move, wheel or pinch to zoom" aria-valuemin={0} aria-valuemax={T_MAX}
      aria-valuenow={+t.toFixed(4)} aria-valuetext={tickWords(t) + (t > 0 ? ' years ago' : '')}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey} />
    <div className="td-zoom">
      {lead}
      <button onClick={() => zoomTo(span.current * 1.8)} aria-label="Zoom out: more of time">−</button>
      <span className="td-scale">{scaleWords}</span>
      {extra && <div className="td-mid">{extra}</div>}
      <button onClick={() => zoomTo(span.current / 1.8)} aria-label="Zoom in: less of time, more detail">+</button>
      <button className="td-all" onClick={() => zoomTo(MAX_SPAN)}>All of time</button>
      {swap}
    </div>
  </div>;
}
