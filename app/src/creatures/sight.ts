// Whose hands we really see, from where we stand: past the animal's own skin, past everybody's bodies, and inside the picture. The line under the picture tells of a hand only while it is to be seen (party.ts, `caption`): with Protoceratops it
// once said that everybody had a hand on it, and two of the three were behind its back (26 Dec 2026). Metres, in the animal's own frame.
import type { V3 } from './body/sculpt';

/** a round stick from a to b, r thick: a trunk, an arm, a leg; a head is a very short one */
export type Stick = [V3, V3, number];
const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cl = (x: number) => Math.max(0, Math.min(1, x));
/** how near two straight lines come to each other, each from its beginning to its end */
export function between(p: V3, q: V3, a: V3, b: V3) { const u = less(q, p), v = less(b, a), w = less(p, a), A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), n = A * C - B * B; let s = n > 1e-9 ? cl((B * E - C * D) / n) : 0; const t = C > 1e-9 ? cl((B * s + E) / C) : 0; s = A > 1e-9 ? cl((B * t - D) / A) : 0; return Math.hypot(...w.map((x, i) => x + u[i] * s - v[i] * t)); }
/** is there nothing between the eye and a place on a hand? (The last hand's breadth does not count: that is the hand itself, and what it lies on) */
export function clear(eye: V3, at: V3, sticks: Stick[], skin: { V: V3[]; tri: Uint32Array } | null): boolean { const d = less(at, eye), l = Math.hypot(...d), D: V3 = [d[0] / l, d[1] / l, d[2] / l], end = l - 0.035, to: V3 = [eye[0] + D[0] * (l - 0.06), eye[1] + D[1] * (l - 0.06), eye[2] + D[2] * (l - 0.06)];
  for (const [a, b, r] of sticks) if (between(eye, to, a, b) < r) return false; if (!skin) return true; const { V, tri } = skin;
  for (let i = 0; i < tri.length; i += 3) { const a = V[tri[i]], x = a[0] - eye[0], y = a[1] - eye[1], z = a[2] - eye[2], k = x * D[0] + y * D[1] + z * D[2], p = x - D[0] * k, q = y - D[1] * k, r = z - D[2] * k; if (k < 0 || k > end + 0.6 || p * p + q * q + r * r > 0.36) continue;
    const e = less(V[tri[i + 1]], a), f = less(V[tri[i + 2]], a), h: V3 = [D[1] * f[2] - D[2] * f[1], D[2] * f[0] - D[0] * f[2], D[0] * f[1] - D[1] * f[0]], det = dot(e, h); if (Math.abs(det) < 1e-12) continue; const s: V3 = [-x, -y, -z], u = dot(s, h) / det; if (u < 0 || u > 1) continue; const g: V3 = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = dot(D, g) / det; if (v < 0 || u + v > 1) continue; const t = dot(f, g) / det; if (t > 0.1 && t < end) return false; } return true; }
