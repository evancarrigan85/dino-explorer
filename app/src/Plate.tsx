// A painting opens as a plate (Evan, 2 Dec 2026: "how do we make it more dynamic when you click … make it like a beautiful pop-up
// scene"; docs/ART.md › How a painting tells a story). It rises over whatever was behind it in a frame, the light comes up, and,
// where the painting was built from a composition brief, the view travels slowly to each of its beats — the place the eye should
// land, the second thing, the thing that ties it to us — with a caption for each, then settles on the whole picture and its label:
// what happened, how we know, where the painting is the artist's, the papers. A painting without beats drifts slowly instead.
// Readers who ask for less motion get the painting at rest, its beats as numbered marks. Esc closes; the arrows step the beats.
import { useEffect, useRef, useState } from 'react';
import { Checked } from './Checked';
import { when, type PaintedEvent } from './EventsView';

const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOLD = 6200, OPEN = 1500;           // ms on each beat; ms for the plate to rise and its light to come up

/** where the view sits for a beat: scaled about the centre, moved so the beat is in the middle — never past the painting's edge */
const viewOf = (b?: { x: number; y: number; z: number }) => {
  if (!b) return 'scale(1) translate(0%, 0%)';
  const lim = 50 - 50 / b.z, dx = Math.max(-lim, Math.min(lim, (0.5 - b.x) * 100)), dy = Math.max(-lim, Math.min(lim, (0.5 - b.y) * 100));
  return `scale(${b.z}) translate(${dx}%, ${dy}%)`;
};

export function Plate({ e, onClose }: { e: PaintedEvent; onClose: () => void }) {
  const beats = e.beats || [], still = reduce();
  // stage: -1 opening, 0..n-1 a beat, n the whole picture with its label
  const [stage, setStage] = useState(still || !beats.length ? beats.length : -1), [paused, setPaused] = useState(false), [closing, setClosing] = useState(false);
  const timer = useRef(0), shut = useRef<HTMLButtonElement>(null);
  const close = () => { if (still) return onClose(); setClosing(true); setTimeout(onClose, 420); };
  useEffect(() => {
    clearTimeout(timer.current);
    if (paused || stage >= beats.length) return;
    timer.current = window.setTimeout(() => setStage(s => s + 1), stage < 0 ? OPEN : HOLD);
    return () => clearTimeout(timer.current);
  }, [stage, paused, beats.length]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close();
      else if (ev.key === 'ArrowRight') setStage(s => Math.min(beats.length, s + 1));
      else if (ev.key === 'ArrowLeft') setStage(s => Math.max(0, s - 1));
    };
    addEventListener('keydown', k); shut.current?.focus(); const was = document.title; document.title = e.title + ' · Before Us';
    return () => { removeEventListener('keydown', k); document.title = was; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const cap = (x: { label: string; text: string }) => <><span className="n">{stage + 1} <i>of</i> {beats.length}</span><b>{x.label}</b><p>{x.text}</p></>;
  const touring = stage >= 0 && stage < beats.length, b = touring ? beats[stage] : undefined, done = stage >= beats.length;
  return <div className={'plate' + (closing ? ' closing' : '') + (still ? ' still' : '')} role="dialog" aria-modal="true" aria-label={e.title}
    onClick={ev => { if (ev.target === ev.currentTarget) close(); }}>
    <button className="plate-close" ref={shut} onClick={close} aria-label="Close">✕</button>
    <div className={'plate-frame' + (done ? ' done' : '')}>
      <div className="plate-art">
        <div className="plate-pic" style={{ ['--ar' as string]: e.w / e.h }}>
          <div className={'plate-move' + (stage < 0 ? ' dark' : '') + (!beats.length && !still ? ' drift' : '')} style={{ transform: viewOf(b) }}>
            <img src={e.f} alt={'A painting of ' + e.title} draggable={false} />
            {done && beats.map((x, i) => <button key={i} className="plate-mark" style={{ left: x.x * 100 + '%', top: x.y * 100 + '%' }}
              onClick={() => { setPaused(false); setStage(i); }} aria-label={`${i + 1}: ${x.label}`}>{i + 1}</button>)}
          </div>
          {touring && b && <div className="plate-cap on-pic" key={stage} aria-live="polite">{cap(b)}</div>}
        </div>
        {touring && b && <div className="plate-cap under" key={'u' + stage}>{cap(b)}</div>}
        {beats.length > 0 && <div className="plate-ctl">
          {touring ? <>
            <button onClick={() => setStage(s => Math.max(0, s - 1))} disabled={stage <= 0} aria-label="Back">‹</button>
            <button onClick={() => setPaused(p => !p)} aria-label={paused ? 'Go on' : 'Pause'}>{paused ? '▶' : '❚❚'}</button>
            <button onClick={() => setStage(s => s + 1)} aria-label="Next">›</button>
            <button className="txt" onClick={() => setStage(beats.length)}>See it whole</button>
          </> : done ? <button className="txt" onClick={() => { setPaused(false); setStage(0); }}>▶ Look again, step by step</button> : null}
        </div>}
      </div>
      <aside className="plate-label">
        <span className="plate-kind">{when(e.t)}</span>
        <h2>{e.title}</h2>
        {e.sentence && <p className="plate-line">{e.sentence}</p>}
        <p>{e.text}</p>
        {beats.length > 0 && <ol className="plate-beats">{beats.map((x, i) => <li key={i}><button className="link" onClick={() => { setStage(i); setPaused(true); }}><b>{x.label}.</b></button> {x.text}</li>)}</ol>}
        <p className="differs"><b>Where the painting is the artist’s:</b> {e.differs}</p>
        <Checked c={e.check} />
        <p className="credit">Painted by AI ({e.model === 'gemini-3-pro-image' ? 'Google’s Gemini 3 Pro Image' : e.model}) in the manner of Charles R. Knight{e.beats ? ', composed from a brief that sets its story, light and viewpoint' : ''}, from the words above.</p>
        <details className="prompt"><summary>What the painter was asked</summary><div>{e.prompt}</div></details>
        {e.papers.length > 0 && <><h3>The evidence</h3><ul className="papers">{e.papers.map(p => <li key={p.key}>{p.authors[0]}{p.authors.length > 1 ? ' et al.' : ''} ({p.year}). {p.title}. <i>{p.journal}</i>. <a href={'https://doi.org/' + p.doi} target="_blank" rel="noopener">doi:{p.doi}</a></li>)}</ul></>}
      </aside>
    </div>
  </div>;
}
