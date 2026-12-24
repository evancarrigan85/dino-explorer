// One creature on the page, alive, a solid body (crowd.ts; drawn flat only where the device cannot paint one): it breathes, blinks and looks about by the clock, rests when out of sight, and holds still for people who ask
// for less motion. With a `scene` behind it, or a `speed` (metres a second: a family walks at one), it walks, stops, and walks on. `ppm`: at a true scale (pixels a metre), for a lineup; else it fills its box.
import { useEffect, useRef } from 'react';
import type React from 'react';
import { SHEETS, castSheet, draw, reach, scaleIn, walkAt, strideOf, pace, type Sheet } from './index';
import { country } from './backdrop';
import { loadPacks, packsIn } from '../textures/packs';
import { along, askFor, extent, hash, join, moverFor, nest, solidOf, type One } from './crowd';
import { run, wake } from '../engine/pace';
import { pauseAt } from './gait';

const BY = new Map(SHEETS.map(s => [s.id, s]));
export const sheetOf = (id: string): Sheet | undefined => BY.get(id);
/** `sheet`: one that the lists do not hold (a child as the reader dressed it), in place of the one its id names */
export function Creature({ id, sheet, className, ppm, fps = 30, scene, speed, label, bust: near }: { bust?: boolean; id: string; sheet?: Sheet; className?: string; ppm?: number; fps?: number; scene?: string; speed?: number; label?: string }) {
  const cv = useRef<HTMLCanvasElement>(null), s = sheet || BY.get(id) || castSheet(id), bust = !!near && s?.plan === 'upright';   // (on a small tile a person is a portrait, head and shoulders: whole, they are a dark thread)
  useEffect(() => { const c = cv.current; if (!c || !s) return; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, body = solidOf(s), seed = hash(s.id.length, s.id.charCodeAt(0), s.id.charCodeAt(s.id.length - 1)) * 40, m = body ? moverFor(body, seed) : null; let last = -1, seen = true, w = 0, h = 0, dpr = 1, back: ReturnType<typeof country> | null = null, t0 = -1, tried = -1, done = false, fit: { l: number; r: number; up: number; low: number } | null = null;
    // where it is on its way at this moment: walking, or stopped to do something
    const moment = (now: number) => { const t = still ? 2 : now / 1000; if (t0 < 0) t0 = now / 1000; const S = fit ? Math.min(w * 0.9 / (fit.r - fit.l), h * (s.plan === 'serpent' ? 0.5 : 0.74) / (s.plan === 'serpent' ? fit.up - fit.low : fit.up)) * (bust ? 5 : 1) : scaleIn(s, w, h, ppm), v = (speed ?? pace(s)) / s.len, at = speed ? t : t - t0, walks = !still && !!(scene || speed), W = walks ? walkAt(at) : { go: 0, walked: 0, stop: 0, last: 0 }, dist = W.walked * v, near = Math.abs(W.walked - W.last) < Math.abs(W.stop - W.walked) ? W.last : W.stop, q = pauseAt(walks ? at : t + seed); return { t, S, W, dist, nest: still ? 0 : near * v - dist, u: q.u, n: q.n }; };
    const ground = (d: number) => { g.setTransform(dpr, 0, 0, dpr, 0, 0); if (back) back(g, d); else g.clearRect(0, 0, w, h); };
    const told = (go: number, solid: boolean) => { c.dataset.go = go.toFixed(2); c.dataset.solid = String(solid); c.dataset.drawn = 'true'; };
    const flat = (now: number) => { const { t, S, W, dist, nest: ne } = moment(now); ground(dist * S); draw(g, s, { x: 0, y: 0, w, h, t, still, ppm, go: W.go, phase: dist / strideOf(s.nest ? { ...s, hip: 0.34 } : s), dist, nest: ne }); told(W.go, false); };
    const me: One = { still, awake: () => !!w && seen && !(still && done), due: now => { if (!me.awake()) return false; if (!ppm && !fit) { fit = extent(me.ask(now)); if (!fit) { if (tried < 0) tried = now; if (now - tried > 6000) flat(now); return false; } tried = -1; } const f = Math.floor(now * fps / 1000); if (f === last) return false; last = f; return true; },
      ask: now => { const { t, S, W, dist, u, n } = moment(now); const a = askFor(s, body!, { t, S, still, go: W.go, dist, u, n, seed, m, sits: s.nest ? 1 - Math.min(1, W.go * 2.5) : 0, scene: !!scene }); return bust ? { ...a, lit: 1.75 } : a; },
      show: (q, now) => { const { S, W, dist, nest: ne } = moment(now); if (!q) { if (tried < 0) tried = now; if (now - tried > 6000) flat(now); return; } tried = -1; done = true; ground(dist * S); const R = reach(s), x = fit ? (w - (fit.r + fit.l) * S) / 2 : (w - (R.f + R.b) * S) / 2 + R.b * S, afloat = s.plan === 'swimmer' || s.plan === 'whale' || s.plan === 'fish' || s.plan === 'shark' || s.plan === 'seaturtle' || !!s.mask, y0 = bust && fit ? h * 0.07 + fit.up * S : s.plan === 'swimmer' && !ppm ? h * 0.48 + R.up * S / 2 : h * (ppm ? 0.95 : 0.9), y = afloat ? (fit ? h * 0.5 + (fit.up + fit.low) * S / 2 : y0 - R.up * S * 0.5) : fit && s.plan === 'serpent' ? h * 0.93 + fit.low * S : y0, put = ([a, b, e, f, X, Y, G, H]: number[]) => { if (e) g.drawImage(q.cv, a, b, e, f, x + X, y + Y, G, H); }, egg = !s.nest ? 0 : ppm ? Math.max(0, Math.min(1, 1.5 - Math.abs(ne) * 5)) : Math.abs(ne) < 4 ? 1 : 0 /* (in the row it fades as she steps away: there is no room beside her for it to pass by) */, eggs = egg > 0, laid = (near: boolean) => { g.globalAlpha = egg; nest(g, x + ne * S, y, S, near); g.globalAlpha = 1; };
        g.globalAlpha = 0.34; put(q.shade); g.globalAlpha = 1; if (eggs) laid(false); put(q.body); if (S < 70) put(q.body); /* (a tiny one, true to scale beside a giant, is mostly soft edge: laid down twice it is solid enough to be seen) */ if (eggs) laid(true); told(W.go, true); } };
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); if (scene) back = country(scene, w, h, dpr); last = -1; done = false; ground(0); if (body) wake(); else flat(performance.now()); };
    const go = () => wake();
    const leave = body ? join(me) : run({ part: 'side', fps, awake: () => !!w && seen && !still, paint: flat }), ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; go(); }); ro.observe(c); io.observe(c); let off = false; if (scene && !packsIn()) loadPacks().then(ok => { if (ok && !off) size(); }); size();
    return () => { off = true; leave(); ro.disconnect(); io.disconnect(); }; }, [s, ppm, fps, scene, speed, bust]);
  return s ? <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} /> : null;
}
/** how much room a creature takes at a scale: px wide and tall */
export const room = (s: Sheet, ppm: number) => { const r = reach(s); return { w: (r.f + r.b) * s.len * ppm, h: r.up * s.len * ppm }; };
/** the ground under a family on its way: it passes at the family's speed (px a second), by the same clock as their steps */
export function usePassing(at: React.RefObject<HTMLElement | null>, pxs: number) {
  useEffect(() => { const e = at.current; if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return; return along(now => { e.style.transform = 'translateX(' + (-((walkAt(now / 1000).walked * pxs) % 480)).toFixed(1) + 'px)'; }); }, [at, pxs]);
}
