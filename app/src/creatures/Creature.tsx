// One creature on the page, alive: it breathes, blinks and looks about by the clock, rests when out of sight, and holds still for people who ask
// for less motion. `ppm`: at a true scale (pixels a metre), for a lineup; else it fills its box.
import { useEffect, useRef } from 'react';
import { SHEETS, draw, reach, type Sheet } from './index';
import { backdrop } from './backdrop';

const BY = new Map(SHEETS.map(s => [s.id, s]));
export const sheetOf = (id: string): Sheet | undefined => BY.get(id);
export function Creature({ id, className, ppm, fps = 20, scene, label }: { id: string; className?: string; ppm?: number; fps?: number; scene?: string; label?: string }) {
  const cv = useRef<HTMLCanvasElement>(null), s = BY.get(id);
  useEffect(() => { const c = cv.current; if (!c || !s) return; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!; let raf = 0, last = -1e9, seen = true, w = 0, h = 0, dpr = 1, back: HTMLCanvasElement | null = null;
    const paint = (now: number) => { if (!w || !h) return; const t = still ? 2 : now / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (back) g.drawImage(back, 0, 0, w, h); else g.clearRect(0, 0, w, h); draw(g, s, { x: 0, y: 0, w, h, t, still, ppm }); c.dataset.drawn = 'true'; };
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); if (scene) { back = document.createElement('canvas'); back.width = c.width; back.height = c.height; const b = back.getContext('2d')!; b.scale(dpr, dpr); backdrop(b, scene, w, h); } paint(performance.now()); };
    const loop = (now: number) => { raf = 0; if (now - last >= 1000 / fps - 2) { last = now; paint(now); } wake(); }, wake = () => { if (!raf && seen && !still && !document.hidden) raf = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); ro.observe(c); io.observe(c); document.addEventListener('visibilitychange', wake); size(); wake();
    return () => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', wake); if (raf) cancelAnimationFrame(raf); }; }, [s, ppm, fps, scene]);
  return s ? <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} /> : null;
}
/** how much room a creature takes at a scale: px wide and tall */
export const room = (s: Sheet, ppm: number) => { const r = reach(s); return { w: (r.f + r.b) * s.len * ppm, h: r.up * s.len * ppm }; };
