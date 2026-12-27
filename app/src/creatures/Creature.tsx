// One creature on the page: its place, its name, and at once the picture kept of it where there is one. What sculpts, moves and paints it (alive.ts) is asked for in the same moment and takes over on the same canvas, so
// that nothing blinks and no animal is ever missing meanwhile (docs/SMOOTH.md).
import { useEffect, useRef } from 'react';
import { bring, whole } from '../pieces';
import { layKept, keptOf, SMALL } from './kept';
import type { Sheet } from './draw';
import { castSheet } from './who';
type Alive = typeof import('./alive'); let A: Alive | null = null, asked: Promise<Alive> | null = null;
/** what makes them live, if it has come */
export const lively = () => A;
export const alive = () => asked ||= bring(() => import('./alive').then(whole)).then(m => A = m, e => { asked = null; throw e; });
export { castSheet as sheetOf } from './who';
export { room } from './reach';
/** `sheet`: one that the lists do not hold (a child as the reader dressed it), in place of the one its id names; the id then says only which kept picture is its own */
export function Creature({ id, sheet, className, ppm, fps = 30, scene, speed, label, bust: near, rest }: { bust?: boolean; rest?: boolean; id: string; sheet?: Sheet; className?: string; ppm?: number; fps?: number; scene?: string; speed?: number; label?: string }) {
  const cv = useRef<HTMLCanvasElement>(null), s = sheet || castSheet(id), bust = !!near && s?.plan === 'upright' && s.tool !== 'poles';   // (one who drags poles is as wide as they are: whole. Else: on a small tile a person is a portrait, head and shoulders: whole, they are a dark thread)
  useEffect(() => { const c = cv.current; if (!c || !s) return; const how = { id, bust, ppm, fps, scene, speed, rest }; if (A) return A.enliven(c, s, how); let on = true, stop = () => {}, pic: HTMLImageElement | null = null; const name = bust ? id + '-bust' : id;
    if (rest && SMALL[name] != null && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const I = new Image(); I.decoding = 'async'; I.onload = () => { const w = c.clientWidth, h = c.clientHeight; if (!on || !w || !h || c.dataset.drawn) return; pic = I; const d = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d')!; c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); layKept(g, I, w, h, bust, ppm, SMALL[name]); }; I.src = keptOf(name); }
    alive().then(m => { if (on) stop = m.enliven(c, s, how, pic); }, () => { /* (its picture and its name are still there) */ }); return () => { on = false; stop(); }; }, [s, id, ppm, fps, scene, speed, bust, rest]);
  return s ? <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} /> : null;
}
