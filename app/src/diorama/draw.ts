// How a diorama is drawn: the manner. PLACEHOLDER until Evan has chosen between the candidates (20 Dec 2026): flat grounds and plain
// marks, enough to prove the scene, the clock and the checks. The chosen manner replaces this file and keeps its three exports.
import { pose, type Lay, type Walk } from './scene';

export interface View { w: number; h: number; dpr: number; ppm: number; cx: number; cy: number }   // CSS pixels; pixels a metre; the scene's point at the screen's middle
export interface Opts { picked: string | null; names: boolean }
export const FPS = 30;   // how often a moving picture is drawn again

export const toScreen = (v: View, x: number, y: number): [number, number] => [v.w / 2 + (x - v.cx) * v.ppm, v.h / 2 - (y - v.cy) * v.ppm];
export const toScene = (v: View, sx: number, sy: number): [number, number] => [v.cx + (sx - v.w / 2) / v.ppm, v.cy - (sy - v.h / 2) / v.ppm];

export function paint(cv: HTMLCanvasElement, L: Lay, W: Walk[], v: View, t: number, o: Opts) {
  const c = cv.getContext('2d')!; c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  const P = (p: number[]) => toScreen(v, p[0], p[1]), path = (pts: number[][]) => { c.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
  c.fillStyle = '#d9c39a'; c.fillRect(0, 0, v.w, v.h);
  path([...L.west, ...L.east.slice().reverse()]); c.fillStyle = '#6f8a6e'; c.fill();
  for (const b of [L.bank, L.bar]) if (b.length) { path(b); c.fillStyle = '#e6d6b0'; c.fill(); }
  for (const tr of L.trees) { const [x, y] = P(tr), r = 5 * v.ppm, [sx, sy] = P([tr[0] + L.sun[0] * 25, tr[1] + L.sun[1] * 25]);
    c.strokeStyle = 'rgba(40,30,20,.25)'; c.lineWidth = r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(sx, sy); c.stroke(); c.fillStyle = '#4c6a45'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  for (const w of W) { const p = pose(w, t), [x, y] = P([p.x, p.y]), len = Math.max(2, w.c.len_m * v.ppm), a = -p.h;
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = w.c.zone === 'water' ? 'rgba(30,45,40,.55)' : '#5b4630';
    c.beginPath(); c.ellipse(0, 0, len / 2, Math.max(1, len / (w.c.zone === 'air' ? 1.6 : 7)), 0, 0, 7); c.fill(); c.restore();
    if (o.picked === w.c.name) { c.strokeStyle = '#ffb300'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, len / 2 + 6, 0, 7); c.stroke(); } }
}
