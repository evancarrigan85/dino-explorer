// A painting opens as a plate (Evan, 2 Dec 2026: "how do we make it more dynamic when you click … make it like a beautiful pop-up
// scene"; docs/ART.md › How a painting tells a story). It rises over whatever was behind it in a frame, the light comes up, and,
// where the painting was built from a composition brief, the view travels slowly to each of its beats — the place the eye should
// land, the second thing, the thing that ties it to us — with a caption for each, then settles with its label: what happened, how
// we know, where the painting is the artist's, the papers. A painting without beats drifts slowly instead.
// A period's plate is a panorama (Evan, 2 Dec: "they can start with a narrower view but all can be like panoramic ultra wide where you
// can expand and explore"): the frame is a window onto it. It opens on the centre, where the story is; the tour travels across it;
// then the reader drags to look around, zooms (wheel, pinch, double-click), widens the frame to the whole panorama, or taps the strip
// beneath, which shows the whole of it and where the window is.
// Readers who ask for less motion get the painting at rest, its beats as numbered marks. Esc closes; the arrows step the beats.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Checked } from './Checked';
import { when, type PaintedEvent } from './EventsView';
import { authorList } from './cite';
import { cardOf } from './pictures';

const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOLD = 6200, OPEN = 1500;           // ms on each beat; ms for the plate to rise and its light to come up
const WINDOW = 16 / 9, ZMAX = 4;          // the frame's shape before it is widened; the closest zoom
type View = { x: number; y: number; z: number };   // the point of the painting in the middle of the frame (0–1), and the zoom (1 = it fills the frame)

export function Plate({ e, onClose }: { e: PaintedEvent; onClose: () => void }) {
  const beats = e.beats || [], still = reduce(), ar = e.w / e.h, pano = ar > 2.4;
  const core = e.pano?.core || [0, 1], home: View = { x: (core[0] + core[1]) / 2, y: 0.5, z: 1 };
  // stage: -1 opening, 0..n-1 a beat, n the whole picture with its label
  const [stage, setStage] = useState(still || !beats.length ? beats.length : -1), [paused, setPaused] = useState(false), [closing, setClosing] = useState(false);
  const [wide, setWide] = useState(false), [free, setFree] = useState<View | null>(null), [grab, setGrab] = useState(false);
  const [box, setBox] = useState<[number, number]>([0, 0]);
  const key = e.key || [], [showKey, setShowKey] = useState(false), [hl, setHl] = useState<number | null>(null);   // the painting's key (Evan, 3 Dec)
  const timer = useRef(0), wt = useRef(0), shut = useRef<HTMLButtonElement>(null), pic = useRef<HTMLDivElement>(null);
  const close = () => { if (still) return onClose(); setClosing(true); setTimeout(onClose, 420); };
  const go = (s: number) => { setFree(null); setStage(s); };
  useEffect(() => {
    clearTimeout(timer.current);
    if (paused || stage >= beats.length) return;
    timer.current = window.setTimeout(() => go(stage + 1), stage < 0 ? OPEN : HOLD);
    return () => clearTimeout(timer.current);
  }, [stage, paused, beats.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close();
      else if (ev.key === 'ArrowRight') { setFree(null); setStage(s => Math.min(beats.length, s + 1)); }
      else if (ev.key === 'ArrowLeft') { setFree(null); setStage(s => Math.max(0, s - 1)); }
    };
    addEventListener('keydown', k); shut.current?.focus(); const was = document.title; document.title = e.title + ' · Before Us';
    return () => { removeEventListener('keydown', k); document.title = was; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = pic.current; if (!el) return;
    const f = () => setBox([el.clientWidth, el.clientHeight]); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);

  const touring = stage >= 0 && stage < beats.length, b = touring ? beats[stage] : undefined, done = stage >= beats.length;
  // the frame's shape: a window onto a panorama, or, widened, the whole panorama
  const shape = wide ? ar : Math.min(ar, WINDOW);
  const [bw, bh] = box, fit = bw && bh ? Math.max(1, bw / (bh * ar)) : 1;          // the painting covers the frame at zoom 1
  const view: View = free || (b ? { x: b.x, y: b.y, z: b.z } : wide ? { x: 0.5, y: 0.5, z: 1 } : home);
  const ih = bh * view.z * fit, iw = ih * ar;
  const place = (c: number, size: number, frame: number) => size <= frame ? (frame - size) / 2 : Math.max(frame - size, Math.min(0, frame / 2 - c * size));
  const left = place(view.x, iw, bw), top = place(view.y, ih, bh);
  const clampV = (v: View): View => { const z = Math.max(1, Math.min(ZMAX, v.z)), h = bh * z * fit, w = h * ar;
    const cx = w <= bw ? 0.5 : Math.max(bw / 2 / w, Math.min(1 - bw / 2 / w, v.x)), cy = h <= bh ? 0.5 : Math.max(bh / 2 / h, Math.min(1 - bh / 2 / h, v.y));
    return { x: cx, y: cy, z }; };
  // where the frame actually looks now, as fractions of the painting (for the strip, and to start a drag from)
  const seen: View = { x: iw ? (bw / 2 - left) / iw : 0.5, y: ih ? (bh / 2 - top) / ih : 0.5, z: view.z };

  // look around: drag, pinch, wheel, double-click — a hand on the painting pauses the tour
  const pts = useRef(new Map<number, [number, number]>()), start = useRef<{ v: View; p: [number, number]; d: number } | null>(null);
  const centre = () => { const a = [...pts.current.values()]; return [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length] as [number, number]; };
  const spread = () => { const a = [...pts.current.values()]; return a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0; };
  const down = (ev: React.PointerEvent) => {
    if ((ev.target as HTMLElement).closest('button')) return;
    (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId); pts.current.set(ev.pointerId, [ev.clientX, ev.clientY]);
    start.current = { v: seen, p: centre(), d: spread() }; setGrab(true); if (touring) setPaused(true);
  };
  const move = (ev: React.PointerEvent) => {
    if (!pts.current.has(ev.pointerId) || !start.current) return;
    pts.current.set(ev.pointerId, [ev.clientX, ev.clientY]);
    const s = start.current, c = centre(), d = spread(), z = s.d && d ? s.v.z * d / s.d : s.v.z, h = bh * z * fit, w = h * ar;
    setFree(clampV({ x: s.v.x - (c[0] - s.p[0]) / w, y: s.v.y - (c[1] - s.p[1]) / h, z }));
  };
  const up = (ev: React.PointerEvent) => { pts.current.delete(ev.pointerId); start.current = pts.current.size ? { v: seen, p: centre(), d: spread() } : null; if (!pts.current.size) setGrab(false); };
  /** zoom by k about a point of the frame (px), keeping the painting under it still */
  const zoomAt = (k: number, px: number, py: number) => {
    const fx = (px - left) / iw, fy = (py - top) / ih, z = Math.max(1, Math.min(ZMAX, seen.z * k)), h = bh * z * fit, w = h * ar;
    setFree(clampV({ x: fx - (px - bw / 2) / w, y: fy - (py - bh / 2) / h, z })); if (touring) setPaused(true);
  };
  useEffect(() => {   // the wheel zooms the painting, not the page (a passive listener could not stop the page scrolling)
    const el = pic.current; if (!el) return;
    const w = (ev: WheelEvent) => { ev.preventDefault(); const r = el.getBoundingClientRect(); setGrab(true); zoomAt(Math.exp(-ev.deltaY * 0.0015), ev.clientX - r.left, ev.clientY - r.top); clearTimeout(wt.current); wt.current = window.setTimeout(() => setGrab(false), 160); };
    el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w);
  });
  const dbl = (ev: React.MouseEvent) => { const r = pic.current!.getBoundingClientRect(); if (seen.z > 1.5) setFree(clampV({ ...seen, z: 1 })); else zoomAt(2.2, ev.clientX - r.left, ev.clientY - r.top); };

  const cap = (x: { label: string; text: string }) => <><span className="n">{stage + 1} <i>of</i> {beats.length}</span><b>{x.label}</b><p>{x.text}</p></>;
  return <div className={'plate' + (closing ? ' closing' : '') + (still ? ' still' : '') + (wide ? ' has-wide' : '')} role="dialog" aria-modal="true" aria-label={e.title}
    onClick={ev => { if (ev.target === ev.currentTarget) close(); }}>
    <button className="plate-close" ref={shut} onClick={close} aria-label="Close">✕</button>
    <div className={'plate-frame' + (done ? ' done' : '') + (wide ? ' wide' : '') + (pano ? ' pano' : '')}>
      <div className="plate-art">
        <div className={'plate-pic' + (grab ? ' grab' : '')} ref={pic} style={{ ['--ar' as string]: shape }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={dbl}>
          <div className={'plate-move' + (stage < 0 ? ' dark' : '') + (!beats.length && !still && !free && !pano ? ' drift' : '')} data-x={view.x.toFixed(3)} data-z={view.z}
            style={{ width: iw / view.z || '100%', height: ih / view.z || '100%', transform: `translate(${left}px, ${top}px) scale(${view.z})`, ['--z' as string]: view.z }}>
            <img src={e.f} alt={'A painting of ' + e.title} draggable={false} decoding="async" style={{ backgroundImage: `url(${cardOf(e.f)})`, backgroundSize: '100% 100%' }} />
            {done && beats.map((x, i) => <button key={i} className="plate-mark" style={{ left: x.x * 100 + '%', top: x.y * 100 + '%' }}
              onClick={() => { setPaused(false); go(i); }} aria-label={`${i + 1}: ${x.label}`}>{i + 1}</button>)}
            {done && key.map((k, i) => (showKey || hl === i) && <button key={'k' + i} className={'plate-key-dot' + (hl === i ? ' on' : '')} style={{ left: k.x * 100 + '%', top: k.y * 100 + '%' }}
              onMouseEnter={() => setHl(i)} onMouseLeave={() => setHl(null)} onFocus={() => setHl(i)} onBlur={() => setHl(null)}
              onPointerDown={ev => ev.stopPropagation()} onClick={() => setHl(h => h === i ? null : i)} aria-label={`${i + 1}: ${k.name}. ${k.text}`}>
              {i + 1}{hl === i && <span className={'plate-key-tip' + (k.x > 0.7 ? ' left' : '')}><b>{k.name}</b>{k.text}</span>}</button>)}
          </div>
          {touring && b && <div className="plate-cap on-pic" key={stage} aria-live="polite">{cap(b)}</div>}
          {done && pano && !free && !wide && <p className="plate-hint">Drag to look around · the land runs on {e.pano!.core[0] <= 0 ? "to the right" : e.pano!.core[1] >= 1 ? "to the left" : "both ways"}</p>}
        </div>
        {touring && b && <div className="plate-cap under" key={'u' + stage}>{cap(b)}</div>}
        {pano && bw > 0 && <div className="plate-mini" role="slider" aria-label="Where you are looking in the panorama" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(seen.x * 100)}
          onPointerDown={ev => { const r = ev.currentTarget.getBoundingClientRect(); setFree(clampV({ ...seen, x: (ev.clientX - r.left) / r.width, y: (ev.clientY - r.top) / r.height })); if (touring) setPaused(true); }}>
          <img src={e.f} alt="" draggable={false} />
          <span className="win" style={{ left: Math.max(0, -left / iw) * 100 + '%', width: Math.min(1, bw / iw) * 100 + '%', top: Math.max(0, -top / ih) * 100 + '%', height: Math.min(1, bh / ih) * 100 + '%' }} />
        </div>}
        {(beats.length > 0 || pano) && <div className="plate-ctl">
          {touring ? <>
            <button onClick={() => go(Math.max(0, stage - 1))} disabled={stage <= 0} aria-label="Back">‹</button>
            <button onClick={() => setPaused(p => !p)} aria-label={paused ? 'Go on' : 'Pause'}>{paused ? '▶' : '❚❚'}</button>
            <button onClick={() => go(stage + 1)} aria-label="Next">›</button>
            <button className="txt" onClick={() => go(beats.length)}>See it whole</button>
          </> : done ? <>
            {beats.length > 0 && <button className="txt" onClick={() => { setPaused(false); go(0); }}>▶ Look again, step by step</button>}
            {key.length > 0 && <button className="txt" onClick={() => setShowKey(k => !k)} aria-pressed={showKey}>{showKey ? 'Hide the key' : `◎ Key · ${key.length}`}</button>}
            {pano && <button className="txt widen" onClick={() => { setFree(null); setWide(w => !w); }} aria-pressed={wide}>{wide ? '⟷ Back to the window' : '⟷ Widen to the whole panorama'}</button>}
          </> : null}
        </div>}
      </div>
      <aside className="plate-label">
        <span className="plate-kind">{when(e.t)}{e.place ? ' · ' + e.place : ''}</span>
        <h2>{e.title}</h2>
        {e.sentence && <p className="plate-line">{e.sentence}</p>}
        {e.essence && <p className="plate-essence"><b>The period:</b> {e.essence}</p>}
        <p>{e.text}</p>
        {beats.length > 0 && <ol className="plate-beats">{beats.map((x, i) => <li key={i}><button className="link" onClick={() => { go(i); setPaused(true); }}><b>{x.label}.</b></button> {x.text}</li>)}</ol>}
        {key.length > 0 && <><h3>In the painting</h3><ol className="plate-key-list">{key.map((k, i) => <li key={i} className={hl === i ? 'on' : ''}
          onMouseEnter={() => done && setHl(i)} onMouseLeave={() => setHl(null)}><button className="link" onClick={() => { if (!done) go(beats.length); setHl(i); if (pano) setFree(clampV({ x: k.x, y: k.y, z: 1.6 })); }}><b>{k.name}.</b></button> {k.text}</li>)}</ol>
          <p className="plate-key-note">Placed by eye on the painting; every name comes from its brief.</p></>}
        <p className="differs"><b>Where the painting is the artist’s:</b> {e.differs}</p>
        <Checked c={e.check} />
        <p className="credit">Painted by AI ({e.model === 'gemini-3-pro-image' ? 'Google’s Gemini 3 Pro Image' : e.model}) in the manner of Charles R. Knight{e.beats ? ', composed from a brief that sets its story, light and viewpoint' : ''}{pano ? '; its centre was painted first, then widened to each side from the brief’s words for what lay there, each join checked by measure' : ''}, from the words above.</p>
        <details className="prompt"><summary>What the painter was asked</summary><div>{e.prompt}</div></details>
        {e.papers.length > 0 && <><h3>The evidence</h3><ul className="papers">{e.papers.map(p => <li key={p.key}>{authorList(p.authors)} ({p.year}). {p.title}. <i>{p.journal}</i>. <a href={'https://doi.org/' + p.doi} target="_blank" rel="noopener">doi:{p.doi}</a></li>)}</ul></>}
      </aside>
    </div>
  </div>;
}
