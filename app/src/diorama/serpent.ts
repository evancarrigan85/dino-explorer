// Where every part of a snake lies, and how high (body/snake.ts lays its skin along this). On land its belly is on the ground. In water it floats low: the head
// up, the back out here and there and awash between, all of it seen through the water, the tail trailing under. Round what it holds, each loop goes over the back and under the belly.
import { halfWide } from '../creatures/body/snake';
interface Lies { len: number; ppm: number; sx: number; sy: number; h: number; phase: number; seed: number; t: number; deep?: number; body?: number[][] }
const sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** a place on its back, on the page: `s` 0 at the snout, 1 at the tail's tip. One the scene does not lay out slides along bends that stay where they are on the ground */
export function along(f: Lies, s: number): number[] { const B = f.body; if (B) { const m = s * (B.length - 1), j = Math.min(B.length - 2, Math.floor(m)), u = m - j, a = B[j], b = B[j + 1]; return a.map((v, k) => v + (b[k] - v) * u); }
  const S = f.len * f.ppm, u = f.phase * 0.45 - s, bend = 0.085 * Math.min(1, 0.25 + s * 3) * Math.sin(u * 9.4 + f.seed) + 0.055 * Math.min(1, s * 2) * Math.sin(u * 4.1 + 1.3 * f.seed), al = 0.42 - s * 0.84, hx = Math.cos(f.h), hy = -Math.sin(f.h); return [f.sx + S * (al * hx - bend * hy), f.sy + S * (al * hy + bend * hx), 0, 1, 0]; }
/** how many metres it has gone down, and whatever it holds with it */
export const sunk = (deep = 0) => 2 * deep * (0.5 + 0.5 * deep);
/** how high the middle of it is, in metres above the ground or the water's top */
export function high(f: Lies, s: number, g: number): number { const r = halfWide(s, g) * f.len, [, , under, , lift] = along(f, s), wet = under > 0.02 || (!!f.body && s < 0.13 && along(f, 0.16)[2] > 0.02);
  const swell = Math.sin(s * 17 + f.seed + 0.22 * f.t) * 0.5 + 0.5, back = r * 0.35 - r * (0.75 * sm(0.07, 0.17, s) + 1.05 * swell * sm(0.1, 0.24, s)) - 0.3 * sm(0.66, 1, s), low = Math.max(r - 1.3 * under, back);   // (the bottom of the shallows holds it up until it is deep enough to float)
  return (wet && s < 0.13 ? back : low) + (lift || 0) - sunk(f.deep); }
/** what the checks ask of a line: its sharpest bend between two joints (radians), its closest and widest joints against even ones, its lowest and highest part (metres) */
export function measured(P: number[][], len: number, joints: number, head: number) { const d = P.slice(1).map((p, i) => p.map((v, k) => v - P[i][k])), l = d.map(q => Math.hypot(...q)), even = (head + 0.5) / (joints - 1), y = P.map(p => p[1] * len); return { bend: Math.max(...d.slice(1).map((q, i) => Math.acos(Math.max(-1, Math.min(1, (q[0] * d[i][0] + q[1] * d[i][1] + q[2] * d[i][2]) / (l[i] * l[i + 1] || 1)))))), near: Math.min(...l) / even, far: Math.max(...l) / even, low: Math.min(...y), high: Math.max(...y) }; }
/** the line its joints lie on, the tail's tip first, in shares of its length from where it stands on the page */
export function laid(f: Lies, joints: number, head: number, g: number): [number, number, number][] { const S = f.len * f.ppm; return Array.from({ length: joints }, (_, i) => { const s = 0.5 - (-0.5 + (head + 0.5) * i / (joints - 1)), e = Math.min(0.02, s * 0.9, 1 - s), P = [-1, -0.5, 0, 0.5, 1].map(k => along(f, Math.min(1, s + k * e))), x = P.reduce((q, p) => q + p[0], 0) / 5, y = P.reduce((q, p) => q + p[1], 0) / 5; return [(x - f.sx) / S, high(f, s, g) / f.len, (y - f.sy) / S]; }); }
