// An animal that has died (Evan, 22 Dec 2026: “you should be able to see like a carcass, a former kill, where like animals would go to eat. So like the
// ribs sticking up and like the lump of red and skin”). It has sunk down where it fell, legs under it and
// its head on the ground. `k`: how much has been eaten (0: just fallen, 1: opened to the ribs); `old`: days in the sun; `fall`: it going down (0 stands, 1 lies).
// Plain and quiet, as in a good nature film: no wounds on a living animal, nothing dripping, the eye shut.
import { type Sheet, type Pt, hash, mix, lerp } from './draw';
import { RIGS } from './rigs';
import { rigged } from './rig';
import { BODIES } from './body/plans';
import { restOn } from './body/pose';
import type { Spot } from './body/paint';
const TAU = Math.PI * 2, ease = (u: number) => { const q = Math.max(0, Math.min(1, u)); return q * q * (3 - 2 * q); };
export interface Dead { k: number; old?: number; fall?: number; dir?: number; solid?: Spot | null }
/** the colour going out of a dead animal */
export const paled = (s: Sheet, fall: number, old: number): Sheet => ({ ...s, tone: mix(s.tone, '#5c5046', 0.34 * fall + 0.42 * old), belly: mix(s.belly, '#6e6254', 0.36 * fall + 0.4 * old), ...(s.face ? { face: mix(s.face, '#5c5046', 0.25 * fall + 0.4 * old) } : {}) });
/** where the middle of its trunk is, forward of its hips */
export const trunkOf = (id: string) => { const b = BODIES[id]; return (b.spine[b.hip][0] + b.spine[b.neck][0]) / 2; };
const FLAT3 = 0.75, RISE3 = 0.8;   // (as in diorama/bodies.ts)
export const canLie = (s?: Sheet) => !!(s && RIGS[s.id]);
export function carcass(c: CanvasRenderingContext2D, s: Sheet, x: number, y: number, S: number, d: Dead) {
  const r = RIGS[s.id], B3 = d.solid ? BODIES[s.id] : null; if (!r && !B3) return; const fall = ease(d.fall ?? 1), k = ease(d.k), old = d.old ?? 0, body = B3 ? B3.spine.slice(B3.hip, B3.neck + 1) : r.spine.slice(r.tail, r.neck + 1), mid = (body[0][0] + body[body.length - 1][0]) / 2, flat = lerp(0.8, 0.76, fall), sink = fall * (r?.lie ?? 1) * Math.min(...body.map(n => n[1] - n[3])) * 0.97, foot = fall * S * 0.05, small = S < 90;
  const put = (X: number, Y: number): Pt => [(X - mid) * S, foot - (Y - sink) * S * flat];
  // a place on its flank: u from the hips (0) to the neck (1), v from the belly (-1) to the back (1)
  const x0 = body[0][0], x1 = body[body.length - 1][0], at = (u: number, v: number): Pt => { const X = lerp(x0, x1, Math.max(0, Math.min(1, u))); let i = 0; while (i < body.length - 2 && body[i + 1][0] < X) i++; const a = body[i], b = body[i + 1], f = Math.max(0, Math.min(1, (X - a[0]) / (b[0] - a[0] || 1))), Y = lerp(a[1], b[1], f); if (B3) { const w = lerp(a[4] ?? 0, b[4] ?? 0, f), side = v * lerp(v > 0 ? a[2] : a[3], v > 0 ? b[2] : b[3], f); return [(X - mid) * S, -(-(Y + side - B3.hind.at[1]) * FLAT3 + (restOn(B3) + w * Math.sqrt(Math.max(0, 1 - v * v)) * 0.94) * RISE3) * S]; } return put(X, Y + (v > 0 ? v * lerp(a[2], b[2], f) : v * lerp(a[3], b[3], f))); };
  const deep = Math.max(...body.map(n => n[2] + n[3])) * S * flat;
  c.save(); c.translate(x, y); c.scale(d.dir ?? 1, 1); c.rotate(fall * 0.03);
  // the ground under it, dark where it lay
  if (fall > 0.5) { const [a, b] = at(0.5, -0.6), n = small ? 40 : 200; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const h = hash(i, 3), q = Math.sqrt(hash(i, 4)), w = hash(i, 5) * TAU, X = a + Math.cos(w) * q * S * 0.42, Y = b + deep * 0.16 + Math.sin(w) * q * deep * 1.05, l = S * (0.05 + 0.09 * h); c.globalAlpha = (0.1 + 0.16 * k) * (1 - q * 0.6) * (fall - 0.5) * 2; c.strokeStyle = mix(h > 0.4 ? '#4a1a16' : '#3a261c', '#4a3a2a', 0.2 + 0.6 * old); c.lineWidth = S * (small ? 0.04 : 0.02); c.beginPath(); c.moveTo(X - l / 2, Y); c.lineTo(X + l / 2, Y + (h - 0.5) * l * 0.4); c.stroke(); } c.globalAlpha = 1; }
  // the animal itself, laid flat, its colour going
  if (d.solid) { const [X, Y, w, h, U, V, W, H] = d.solid.body; if (w) { c.save(); c.rotate(-fall * 0.03); c.scale(d.dir ?? 1, 1); c.drawImage(d.solid.cv, X, Y, w, h, U - mid * S * fall * (d.dir ?? 1), V, W, H); c.restore(); } }
  else { c.save(); c.scale(1, flat); const grey = paled(s, fall, old);
  rigged(c, grey, r, -mid * S, foot / flat, S, { t: 1.3, still: true, go: 0, lie: fall, feed: fall, dead: fall, small: true }); c.restore(); }
  if (k > 0.02) {
    // where it has been opened: the torn edge of the hide, then the dark red inside
    const u0 = lerp(0.34, 0.08, k), u1 = lerp(0.58, 0.9, k), top = lerp(0.05, 0.86, k), low = lerp(-0.3, -0.86, k), n = small ? 12 : 26, edge: Pt[] = []; for (let i = 0; i < n * 2; i++) { const t = i / n, h = (hash(i, 7) - 0.5) * 0.16, uu = t < 1 ? lerp(u0, u1, t) : lerp(u1, u0, t - 1), arch = Math.sqrt(Math.sin(Math.PI * Math.min(1, Math.max(0, (uu - u0) / (u1 - u0)))) + 0.04); edge.push(at(uu + h * 0.12, (t < 1 ? top : low) * arch + h)); }
    const P = new Path2D(); edge.forEach((p, i) => i ? P.lineTo(...p) : P.moveTo(...p)); P.closePath(); const red = mix('#7a2a22', '#5a4030', old * 0.55), deepRed = mix('#3c1214', '#2e2019', old * 0.6), bone = mix(mix('#eadbb8', '#f1e8d0', old), '#8a5a44', small ? 0.42 : 0.16);   // (far off, the ribs are stained and dim, not a white grille)
    c.lineJoin = 'round'; c.strokeStyle = mix(s.tone, '#1a100e', 0.55); c.lineWidth = Math.max(1.2, S * 0.012); c.stroke(P); c.strokeStyle = mix(s.belly, '#d8a890', 0.4); c.lineWidth = Math.max(0.7, S * 0.006); c.stroke(P); c.fillStyle = red; c.fill(P);
    c.save(); c.clip(P); { const [a, b] = at(0.5, -0.1), g = c.createRadialGradient(a, b, 0, a, b, (u1 - u0) * S * 0.3); g.addColorStop(0, deepRed); g.addColorStop(1, deepRed + '00'); c.fillStyle = g; c.fillRect(a - S, b - S, S * 2, S * 2); }
    c.lineCap = 'round'; for (let i = 0; i < (small ? 14 : 70); i++) { const u = lerp(u0, u1, hash(i, 11)), v = lerp(low, top, hash(i, 12)), A = at(u, v), l = S * (0.012 + 0.03 * hash(i, 13)); c.globalAlpha = 0.55; c.strokeStyle = i % 4 ? mix(red, i % 2 ? '#c0604a' : deepRed, 0.55) : mix(red, '#e0b090', 0.5); c.lineWidth = Math.max(0.7, S * 0.0055); c.beginPath(); c.moveTo(A[0] - l * 0.5, A[1]); c.quadraticCurveTo(A[0], A[1] + l * 0.25, A[0] + l * 0.5, A[1] - l * 0.1); c.stroke(); } c.globalAlpha = 1; c.restore();
    // the ribs, standing up out of it from the backbone and curving over
    const N = 10, show = ease((k - 0.2) / 0.65); if (show > 0) for (let i = 0; i < N; i++) { const f = i / (N - 1), u = lerp(0.2, 0.86, f); if (u < u0 + 0.03 || u > u1 - 0.02) continue; const big = Math.sin(Math.PI * (0.16 + 0.66 * f)), broke = [0.9, 1, 0.5, 0.94, 0.72, 1, 0.36, 0.86, 0.62, 0.8][i], tip = hash(i, 17) - 0.5, A = at(u, B3 ? 0.62 : 0.5), B = at(u - 0.07 + 0.05 * tip, -0.78 * big), h = deep * (B3 ? 0.3 : 0.85) * big * show * (0.8 + 0.7 * hash(i, 19)), Q: Pt[] = []; for (let j = 0; j <= 16; j++) { const t = j / 16 * broke, m = 1 - t; Q.push([m * m * m * A[0] + 3 * m * m * t * (A[0] + S * 0.012) + 3 * m * t * t * (lerp(A[0], B[0], 0.4) + S * 0.012) + t * t * t * B[0], m * m * m * A[1] + 3 * m * m * t * (lerp(A[1], B[1], 0.1) - h) + 3 * m * t * t * (lerp(A[1], B[1], 0.62) - h) + t * t * t * B[1]]); }
      const w = Math.max(1, S * 0.0078) * (0.8 + 0.3 * big); for (const [col, ww, dx] of [['#241210', w * 1.7, w * 0.25], [mix(bone, '#8a6248', 0.4), w, 0], [bone, w * 0.5, -w * 0.2]] as [string, number, number][]) { c.fillStyle = col; const L: Pt[] = [], R: Pt[] = []; Q.forEach((p, j) => { const a = Q[Math.max(0, j - 1)], b = Q[Math.min(16, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, z = ww * (1 - 0.55 * Math.pow(j / 16, 2)) * 0.62; L.push([p[0] + dx - (b[1] - a[1]) / l * z, p[1] + (b[0] - a[0]) / l * z]); R.unshift([p[0] + dx + (b[1] - a[1]) / l * z, p[1] - (b[0] - a[0]) / l * z]); }); c.beginPath(); [...L, ...R].forEach((p, j) => j ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); } }
    // the backbone showing along the top
    if (k > 0.5) { const m = 11, a = (k - 0.5) * 2; for (let i = 0; i < m; i++) { const u = lerp(u0 + 0.05, u1 - 0.04, i / (m - 1)), [X, Y] = at(u, B3 ? 0.64 : 0.5); c.globalAlpha = a; c.fillStyle = '#2a1614'; c.beginPath(); c.ellipse(X, Y, S * 0.0105, S * 0.0088, 0, 0, TAU); c.fill(); c.fillStyle = bone; c.beginPath(); c.ellipse(X - S * 0.001, Y - S * 0.0015, S * 0.0076, S * 0.006, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  }
  c.restore();
}
