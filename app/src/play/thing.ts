// A picture of something that can be picked up (land/things.ts), for its card, the slip and the notebook: the very shape that lies on the ground there, seen from above at an angle, lit from the left. Drawn once, on a small canvas.
import { colourOf } from '../land/things';
import { shape, STEP } from '../land/shapes';
type V = [number, number, number];
const rgb = (c: string): V => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as V;
export function thingOf(c: HTMLCanvasElement, id: string, px: number) { const g = c.getContext('2d')!, n = Math.round(px * Math.min(2, devicePixelRatio || 1)), M = shape(('thing-' + id) as Parameters<typeof shape>[0], 0, false), [a, b] = colourOf(id).map(rgb); c.width = c.height = n;
  // (turned a little, and looked down on: across, up, and how near)
  const T = 0.55, L = 0.62, ct = Math.cos(T), st = Math.sin(T), cl = Math.cos(L), sl = Math.sin(L), P: V[] = []; for (let i = 0; i < M.v.length; i += STEP) { const x = M.v[i], y = M.v[i + 1], z = M.v[i + 2], X = x * ct - z * st, Z = x * st + z * ct; P.push([X, y * cl - Z * sl, y * sl + Z * cl]); }
  let l = 9, r = -9, u = -9, d = 9; for (const p of P) { l = Math.min(l, p[0]); r = Math.max(r, p[0]); d = Math.min(d, p[1]); u = Math.max(u, p[1]); } const S = 0.70 * n / Math.max(r - l, u - d), mx = (l + r) / 2, my = (u + d) / 2, F: { z: number; p: V[]; c: string }[] = [];
  for (let i = 0; i < M.i.length; i += 3) { const p = [P[M.i[i]], P[M.i[i + 1]], P[M.i[i + 2]]], e = p[1].map((v, k) => v - p[0][k]), f = p[2].map((v, k) => v - p[0][k]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = Math.hypot(...N); if (m < 1e-9) continue; const s = N[2] < 0 ? -1 : 1, lit = Math.max(0, (N[0] * -0.45 + N[1] * 0.62 + N[2] * 0.64) * s / m), k = 0.42 + 0.72 * lit, w = 0.5 + 0.5 * Math.sin((p[0][0] * 7 + p[0][1] * 5) * 2);
    F.push({ z: p[0][2] + p[1][2] + p[2][2], p, c: `rgb(${a.map((v, j) => Math.round(Math.min(255, (v + (b[j] - v) * w * 0.6) * k + 10 * lit))).join()})` }); }
  F.sort((p, q) => p.z - q.z); g.lineWidth = 0.7; g.lineJoin = 'round'; for (const f of F) { g.beginPath(); f.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](n / 2 + (p[0] - mx) * S, n / 2 - (p[1] - my) * S)); g.closePath(); g.fillStyle = g.strokeStyle = f.c; g.fill(); g.stroke(); } c.dataset.drawn = 'true'; }
