// Two things about a skull that posing and painting ask as well as sculpting: its outline, and where the mouth ends.
import type { Body } from './plans';
type Row = [number, number, number, number];
/** the skull's or the jaw's outline at u: 1 its upper edge, 2 its lower, 3 its half-width */
export const edge = (P: Row[], u: number, k: 1 | 2 | 3) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < u) i++; const p = P[i], q = P[i + 1], f = Math.max(0, Math.min(1, (u - p[0]) / (q[0] - p[0] || 1))); return p[k] + (q[k] - p[k]) * f; };
/** where the corner of its mouth is */
export const cornerOf = (b: Body) => b.lip ?? b.hinge[0] + 0.1;
