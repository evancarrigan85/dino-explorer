// One creature on the page, alive: it breathes, blinks and looks about by the clock, rests when out of sight, and holds still for people who ask
// for less motion. With a `scene` behind it, or a `speed` (metres a second: a family walks at one), it walks, stops, and walks on. `ppm`: at a true scale (pixels a metre), for a lineup; else it fills its box.
import { useEffect, useRef } from 'react';
import type React from 'react';
import { SHEETS, castSheet, draw, reach, scaleIn, walkAt, strideOf, pace, type Sheet } from './index';
import { country } from './backdrop';

const BY = new Map(SHEETS.map(s => [s.id, s]));
export const sheetOf = (id: string): Sheet | undefined => BY.get(id);
export function Creature({ id, className, ppm, fps = 30, scene, speed, label }: { id: string; className?: string; ppm?: number; fps?: number; scene?: string; speed?: number; label?: string }) {
  const cv = useRef<HTMLCanvasElement>(null), s = BY.get(id) || castSheet(id);
  useEffect(() => { const c = cv.current; if (!c || !s) return; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!; let raf = 0, last = -1e9, seen = true, w = 0, h = 0, dpr = 1, back: ReturnType<typeof country> | null = null, t0 = -1;
    const paint = (now: number) => { if (!w || !h) return; const t = still ? 2 : now / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (t0 < 0) t0 = now / 1000;
      const S = scaleIn(s, w, h, ppm), v = (speed ?? pace(s)) / s.len, W = !still && (scene || speed) ? walkAt(speed ? t : t - t0) : { go: 0, walked: 0, stop: 0, last: 0 }, dist = W.walked * v, near = Math.abs(W.walked - W.last) < Math.abs(W.stop - W.walked) ? W.last : W.stop;
      if (back) back(g, dist * S); else g.clearRect(0, 0, w, h); draw(g, s, { x: 0, y: 0, w, h, t, still, ppm, go: W.go, phase: dist / strideOf(s.nest ? { ...s, hip: 0.34 } : s), dist, nest: still ? 0 : (near * v - dist) }); c.dataset.go = W.go.toFixed(2); c.dataset.drawn = 'true'; };
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); if (scene) back = country(scene, w, h, dpr); paint(performance.now()); };
    const loop = (now: number) => { raf = 0; if (now - last >= 1000 / fps - 2) { last = now; paint(now); } wake(); }, wake = () => { if (!raf && seen && !still && !document.hidden) raf = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); ro.observe(c); io.observe(c); document.addEventListener('visibilitychange', wake); size(); wake();
    return () => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', wake); if (raf) cancelAnimationFrame(raf); }; }, [s, ppm, fps, scene, speed]);
  return s ? <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} /> : null;
}
/** how much room a creature takes at a scale: px wide and tall */
export const room = (s: Sheet, ppm: number) => { const r = reach(s); return { w: (r.f + r.b) * s.len * ppm, h: r.up * s.len * ppm }; };
/** the ground under a family on its way: it passes at the family's speed (px a second), by the same clock as their steps */
export function usePassing(at: React.RefObject<HTMLElement | null>, pxs: number) {
  useEffect(() => { const e = at.current; if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return; let raf = 0; const go = (now: number) => { if (!document.hidden) e.style.transform = 'translateX(' + (-((walkAt(now / 1000).walked * pxs) % 480)).toFixed(1) + 'px)'; raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf); }, [at, pxs]);
}
