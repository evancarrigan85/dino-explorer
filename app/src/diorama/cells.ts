// The ground of a scene is asked the same few things many thousands of times a minute: how far is the nearest edge of this outline, is this point inside it, how far is the
// nearest tree. Going round a whole outline each time took most of a scene's time. Here the ground under each outline is shared out into squares, and a square remembers, the
// first time anybody asks about a point in it, the few sides that could be the nearest to any point of it. The answers are the same to the last digit, only sooner: whoever
// asks still measures those few in full, in the outline's own order. So nothing that is decided from them (behave.ts) changes.

const EPS = 1e-6;
/** squares over a stretch of ground, each with the few things worth asking about there. `far(i, x, y)`: how far thing i is from a point (it may change by no more than a metre in a metre);
 *  `most`: things further off than this never matter. `null`: the point is off the squares, and everything must be asked */
export function cells(n: number, far: (i: number, x: number, y: number) => number, x0: number, y0: number, x1: number, y1: number, most = Infinity) {
  const size = Math.max(1.5, Math.max(x1 - x0, y1 - y0) / 72), w = Math.ceil((x1 - x0) / size) + 1, h = Math.ceil((y1 - y0) / size) + 1, r = size * Math.SQRT1_2 + EPS, kept: (Int32Array | undefined)[] = new Array(w * h), asked = new Uint8Array(w * h), d = new Float64Array(n), all = Int32Array.from({ length: n }, (_, i) => i);
  return { r, ready: (id: number) => id >= 0 && !!kept[id], id: (x: number, y: number) => { const i = Math.floor((x - x0) / size), j = Math.floor((y - y0) / size); return i >= 0 && j >= 0 && i < w && j < h ? j * w + i : -1; }, mid: (id: number): [number, number] => [x0 + (id % w + 0.5) * size, y0 + (Math.floor(id / w) + 0.5) * size],
    few(id: number): Int32Array { if (id < 0) return all; const got = kept[id]; if (got) return got; if (asked[id]++ < 2) return all;   /* (a square asked about once or twice is not worth the sorting) */ const x = x0 + (id % w + 0.5) * size, y = y0 + (Math.floor(id / w) + 0.5) * size; let m = most; for (let i = 0; i < n; i++) { const v = d[i] = far(i, x, y); if (v < m) m = v; } const top = Math.min(m + 2 * r, most + r) + EPS; let c = 0; for (let i = 0; i < n; i++) if (d[i] <= top) c++; const out = new Int32Array(c); for (let i = 0, k = 0; i < n; i++) if (d[i] <= top) out[k++] = i; return kept[id] = out; } }; }

const plainInside = (poly: number[][], x: number, y: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const box = (p: number[][]) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of p) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };

/** an outline, ready to be asked: how far its nearest edge is, and whether a point is inside it */
export interface Ring { edge(x: number, y: number): number; has(x: number, y: number): boolean }
const RINGS = new WeakMap<number[][], Ring>();
export function ring(poly: number[][]): Ring { let R = RINGS.get(poly); if (R) return R; const n = poly.length, q = new Float64Array(n * 5); for (let i = 0, j = n - 1; i < n; j = i++) { const a = poly[j], b = poly[i], vx = b[0] - a[0], vy = b[1] - a[1]; q.set([a[0], a[1], vx, vy, vx * vx + vy * vy || 1], i * 5); }
  const to = (i: number, x: number, y: number) => { i *= 5; const vx = q[i + 2], vy = q[i + 3]; let u = ((x - q[i]) * vx + (y - q[i + 1]) * vy) / q[i + 4]; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = q[i] + vx * u - x, dy = q[i + 1] + vy * u - y; return Math.sqrt(dx * dx + dy * dy); };
  const B = n ? box(poly) : [0, 0, 1, 1], C = cells(n, to, B[0] - 42, B[1] - 42, B[2] + 42, B[3] + 42), side = new Map<number, 0 | 1 | 2>();   // (side: 0 all of the square is outside, 1 all of it inside, 2 the edge runs through it)
  R = { edge(x, y) { const few = C.few(C.id(x, y)); let m = Infinity, X = Infinity, Y = 0; for (let k = 0; k < few.length; k++) { const i = few[k] * 5, vx = q[i + 2], vy = q[i + 3]; let u = ((x - q[i]) * vx + (y - q[i + 1]) * vy) / q[i + 4]; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = q[i] + vx * u - x, dy = q[i + 1] + vy * u - y, d = dx * dx + dy * dy; if (d < m) { m = d; X = dx; Y = dy; } } return Math.hypot(X, Y); },
    has(x, y) { if (x < B[0] - EPS || y < B[1] - EPS || x > B[2] + EPS || y > B[3] + EPS || !n) return false; const id = C.id(x, y); let s = side.get(id); if (s === undefined) { if (!C.ready(id)) return plainInside(poly, x, y); const [mx, my] = C.mid(id), few = C.few(id); let m = Infinity; for (let k = 0; k < few.length; k++) { const v = to(few[k], mx, my); if (v < m) m = v; } side.set(id, s = m > C.r + EPS ? (plainInside(poly, mx, my) ? 1 : 0) : 2); } return s === 2 ? plainInside(poly, x, y) : s === 1; } };
  RINGS.set(poly, R); return R; }
