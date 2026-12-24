// The view from above as a small living picture at the head of a famous place's card (Evan, 21 Dec 2026: “use some of the artwork for inspiration
// and lookbook but we need to lean into code visualizations”). The same scene, the same animals and the same drawing as the Diorama itself
// (diorama/scene.ts, diorama/draw.ts), framed by the scene file's own `card`: its middle in metres and the metres across. Drawn by the clock alone;
// a still picture where less motion is asked for, and it rests while it is out of sight.
import { useEffect, useRef } from 'react';
import { lay, fit, pose } from './diorama/scene';
import { fitSide } from './diorama/side';
import { paint, FPS, type View } from './diorama/draw';
import { loadCuts } from './diorama/figures';
import { dioramas } from './Diorama';

// (a still picture is painted once a visit and kept: the row of scenes stands on every page)
const KEPT = new Map<string, HTMLCanvasElement>();
// (one after another, when the page is idle, so a scene that is opening is not held up by the row under it)
let turn: Promise<void> = Promise.resolve();
const idle = () => new Promise<void>(r => { const w = window as unknown as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(() => r(), { timeout: 1500 }); else setTimeout(r, 60); });

// (`still`: one picture and no movement, for a row of several)
export function DioramaStrip(P: { id: string; label: string; still?: boolean; stand?: boolean }) { return P.stand ? <Stood id={P.id} label={P.label} /> : <Strip {...P} />; }
// (a scene you stand in is drawn by a card of its own: its picture here is the one kept by app/scripts/doors.cjs)
const Stood = ({ id, label }: { id: string; label: string }) => <img className="dio-stood" src={import.meta.env.BASE_URL + 'doors/' + id + '-card.webp'} alt={label} data-drawn="true" />;
function Strip({ id, label, still: stay }: { id: string; label: string; still?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = cv.current; if (!c) return; let on = true, stop = () => {};
    if (stay) { const put = (k: HTMLCanvasElement) => { c.width = k.width; c.height = k.height; c.getContext('2d')!.drawImage(k, 0, 0); c.dataset.drawn = 'true'; }, k = KEPT.get(id); if (k) { put(k); return; }
      turn = turn.then(async () => { if (!on) return; await idle(); const all = await dioramas(), scene = all.find(d => d.id === id); if (!on || !scene || !scene.card) return; if (KEPT.has(id)) { put(KEPT.get(id)!); return; }
        const L = lay(scene), W = scene.side ? fitSide(L) : fit(L), K = scene.card; await loadCuts(scene.cast); const m = document.createElement('canvas'), w = c.clientWidth || 78, h = c.clientHeight || 42, dpr = Math.min(2, devicePixelRatio || 1); m.width = Math.round(w * dpr); m.height = Math.round(h * dpr);
        paint(m, L, W, { w, h, dpr, ppm: w / K.wide_m, cx: K.x, cy: K.y, rot: (scene.turn_deg || 0) * Math.PI / 180 }, 0, { picked: null, names: false, all: true }); KEPT.set(id, m); if (on) put(m); }).catch(() => { /* (without its picture a scene still has its name) */ });
      return () => { on = false; }; }
    dioramas().then(async all => { const scene = all.find(d => d.id === id); if (!on || !scene || !scene.card) return;
      const L = lay(scene), W = scene.side ? fitSide(L) : fit(L), K = scene.card, still = !!stay || matchMedia('(prefers-reduced-motion: reduce)').matches; await loadCuts(scene.cast); if (!on) return;
      let raf = 0, last = -1e9, seen = true, v: View | null = null; const t0 = performance.now();
      const draw = () => { if (v) c.dataset.drawn = String(paint(c, L, W, v, still ? 0 : (performance.now() - t0) / 1000, { picked: null, names: false, all: true })); };
      const loop = (now: number) => { raf = 0; if (now - last >= 1000 / FPS - 2) { last = now; draw(); } wake(); };
      const wake = () => { if (!raf && on && seen && !still && !document.hidden) raf = requestAnimationFrame(loop); };
      const size = () => { const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w || !h) return; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
        v = { w, h, dpr, ppm: w / K.wide_m, cx: K.x, cy: K.y, rot: (scene.turn_deg || 0) * Math.PI / 180 }; draw();
        if (scene.side) c.dataset.lead = W.filter(q => { const p = pose(q, 0); return q.c.len_m >= 5 && Math.abs(p.x - K.x) < K.wide_m / 2 && Math.abs(p.y - K.y) < K.wide_m * h / w / 2; }).map(q => q.c.name).join(', '); };   // (who of the big ones is in the picture, for app/scripts/check.cjs)
      const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); });
      ro.observe(c); io.observe(c); document.addEventListener('visibilitychange', wake); size(); wake();
      stop = () => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', wake); if (raf) cancelAnimationFrame(raf); };
    }, () => { /* (without the scene the head is plain) */ });
    return () => { on = false; stop(); }; }, [id, stay]);
  return <canvas ref={cv} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
}
