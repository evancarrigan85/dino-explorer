// How a child on the open skeleton moves (tools/kid_foundation.py builds them, tools/kid_motion.py brings the clips: the Universal Animation Library by Quaternius, CC0 1.0).
// A clip says how somebody grown turns their bones. What makes a child of it is here: the feet are put down on the child's own shorter legs, where they were put down in the clip, so that none of them slides; then whatever a child does more of
// (bounce, swing, twist) is made more, whatever hangs comes a little after what carries it, and over the top goes what this child is doing: looking, pointing, a hand held out.
// Everything comes from the moment it is given, and nothing from chance: the same moment is always the same pose.
// Lengths are shares of the standing height: x forward, y up, z to its right. A turn is x, y, z, w, of a bone in the world against how it is at rest.
export type V = [number, number, number];
export type Turn = [number, number, number, number];
export interface Rig { bones: string[]; parent: number[]; joints: V[]; sole: { heel: V; ball: V; toe: V } }
export interface Clip { secs: number; loop: boolean; n: number; /** how much ground goes by in one round, in lengths of a leg */ stride: number; /** the middle of the hips, and of each foot where the ankle is over the ground and how far off it the sole is; all in lengths of a leg */ hip: V[]; foot: number[][]; q: number[][][] }
export interface Clips { bones: string[]; clips: Record<string, Clip> }
/** forward, to its own right, over to its own right: radians */
export type Lean = [number, number, number];
export interface Reach { /** where the middle of the palm goes */ at: V; /** how nearly, 0 to 1 */ k: number; /** which way the fingers point, and which way the back of the hand faces */ along?: V; back?: V; /** where the elbow would rather be */ elbow?: V }
export interface Fingers { k: number; curl: number; spread?: number; /** the first finger by itself, as a share of the curl; and the thumb, 0 out to 1 over the palm */ point?: number; thumb?: number }
/** what is asked of a body at one moment */
export interface Want {
  /** which clips, where each is in its round (0 to 1), and how much of it */
  play: { clip: string; at: number; k: number }[];
  /** from the waist up, another (k: how much of it in all) */ upper?: { clip: string; at: number; k: number }[]; upperK?: number;
  /** and only what moves in a clip, on top of that: a breath, a shift of weight */ over?: { clip: string; at: number; k: number };
  /** how much more than in the clip: the hips up and down, the trunk turning, the arms swinging, the knees and feet lifted */
  more?: { bounce?: number; twist?: number; swing?: number; lift?: number; head?: number; stride?: number };
  hips?: Lean; spine?: Lean; neck?: Lean; head?: Lean; /** shoulders: forward, up */ clavR?: [number, number]; clavL?: [number, number];
  /** the hips moved, and how much further down the whole of them */ shift?: V; down?: number;
  /** each foot: forward, up, out to its own side, toes turned out, heel up */ footR?: number[]; footL?: number[];
  R?: Reach; L?: Reach; fingR?: Fingers; fingL?: Fingers;
  /** the arms held further out from the sides, radians */ out?: number;
  /** off the ground */ air?: number }

/** the clips as they are kept (kid-moves.ts), opened up once */
export function opened(moved: string[], kept: Record<string, { secs: number; loop: boolean; n: number; stride: number; hip: string; foot: string; q: string }>): Clips { const i16 = (s: string) => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), rows = (a: Int16Array, n: number, w: number) => Array.from({ length: n }, (_, i) => Array.from(a.subarray(i * w, i * w + w), v => v / 1e4)), clips: Record<string, Clip> = {};
  for (const [k, c] of Object.entries(kept)) { const q = rows(i16(c.q), c.n * moved.length, 4); clips[k] = { secs: c.secs, loop: c.loop, n: c.n, stride: c.stride, hip: rows(i16(c.hip), c.n, 3) as V[], foot: rows(i16(c.foot), c.n, 6), q: Array.from({ length: c.n }, (_, i) => q.slice(i * moved.length, (i + 1) * moved.length)) }; }
  return { bones: moved, clips }; }

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const soft = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V) => Math.hypot(a[0], a[1], a[2]), unit = (a: V): V => mul(a, 1 / (len(a) || 1)), cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mixV = (a: V, b: V, u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const then = (a: Turn, b: Turn): Turn => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const undo = (q: Turn): Turn => [-q[0], -q[1], -q[2], q[3]], norm = (q: number[]): Turn => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const by = (q: Turn, v: V): V => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const about = (a: V, t: number): Turn => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; };
const part = (q: Turn, k: number): Turn => { const s = q[3] < 0 ? -1 : 1, v: V = [q[0] * s, q[1] * s, q[2] * s], l = len(v); return l < 1e-7 ? [0, 0, 0, 1] : about(mul(v, 1 / l), 2 * Math.atan2(l, q[3] * s) * k); };   // (k times as far; over 1, further)
const between = (a: Turn, b: Turn, u: number): Turn => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -u : u; return norm([0, 1, 2, 3].map(i => a[i] * (1 - u) + b[i] * s)); };
const from = (a: V, b: V): Turn => { const u = unit(a), v = unit(b), c = cross(u, v), d = dot(u, v); return d < -0.9999 ? about(Math.abs(u[1]) < 0.9 ? unit(cross(u, [0, 1, 0])) : [1, 0, 0], Math.PI) : norm([c[0], c[1], c[2], 1 + d]); };
/** forward, to its right, over to its right */
export const leaning = (t: Lean): Turn => then(then(about([0, 0, 1], -t[0]), about([0, 1, 0], -t[1])), about([1, 0, 0], t[2]));

/** a row read between its entries, smoothly; a round goes on from its end to its beginning */
const read = (n: number, loop: boolean, at: number): [number, number, number, number, number[]] => { const x = loop ? (at - Math.floor(at)) * n : cl(at) * (n - 1), i = Math.floor(x), u = x - i, k = (j: number) => loop ? ((j % n) + n) % n : Math.max(0, Math.min(n - 1, j)), u2 = u * u, u3 = u2 * u; return [k(i - 1), k(i), k(i + 1), k(i + 2), [-0.5 * u3 + u2 - 0.5 * u, 1.5 * u3 - 2.5 * u2 + 1, -1.5 * u3 + 2 * u2 + 0.5 * u, 0.5 * u3 - 0.5 * u2]]; };
const turnAt = (c: Clip, b: number, at: number): Turn => { const r = read(c.n, c.loop, at), a0 = c.q[r[1]][b], o = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { const q = c.q[r[j] as number][b], s = a0[0] * q[0] + a0[1] * q[1] + a0[2] * q[2] + a0[3] * q[3] < 0 ? -1 : 1; for (let k = 0; k < 4; k++) o[k] += q[k] * s * r[4][j]; } return norm(o); };
const rowAt = (c: Clip, R: number[][], at: number): number[] => { const r = read(c.n, c.loop, at); return R[0].map((_, k) => r[4].reduce((s, w, j) => s + w * R[r[j] as number][k], 0)); };

interface Ready { at: Map<string, number>; clip: number[]; leg: number; mid: V; /** how each bone is turned on its parent, on the whole, in each clip */ calm: Map<string, Turn[]>; level: Map<string, number> }
const READY = new WeakMap<Rig, Ready>();
const ready = (r: Rig, C: Clips): Ready => { let q = READY.get(r); if (q) return q; const at = new Map(r.bones.map((b, i) => [b, i])), J = (b: string) => r.joints[at.get(b)!], far = (a: string, b: string) => len(sub(J(a), J(b))), calm = new Map<string, Turn[]>(), level = new Map<string, number>(), clip = r.bones.map(b => C.bones.indexOf(b));
  for (const [k, c] of Object.entries(C.clips)) { level.set(k, c.hip.reduce((s, h) => s + h[1], 0) / c.n); calm.set(k, r.bones.map((_, i) => { const me = clip[i], pa = r.parent[i] >= 0 ? clip[r.parent[i]] : -1; if (me < 0) return [0, 0, 0, 1]; const o = [0, 0, 0, 0]; let f: Turn | null = null; for (const row of c.q) { const l = pa < 0 ? norm(row[me]) : then(undo(norm(row[pa])), norm(row[me])); f ??= l; const s = f[0] * l[0] + f[1] * l[1] + f[2] * l[2] + f[3] * l[3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) o[j] += l[j] * s; } return norm(o); })); }
  q = { at, clip, leg: far('thigh_r', 'calf_r') + far('calf_r', 'foot_r'), mid: mul(add(J('thigh_r'), J('thigh_l')), 0.5), calm, level }; READY.set(r, q); return q; };
/** the length of a leg: what a clip's stride is counted in */
export const legOf = (r: Rig, C: Clips) => ready(r, C).leg;

const ARMS = /^(upperarm|lowerarm|hand)_/, FING = /^(thumb|index|middle|ring|pinky)_/, HEAD = /^(neck_01|head)$/;
/** where every bone is: for each, three rows of a matrix (turned about where it rests, and moved), as pose3 gives them */
export function moveKid(r: Rig, C: Clips, W: Want, out?: Float32Array): Float32Array { const K = ready(r, C), n = r.bones.length, J = r.joints, I = (b: string) => K.at.get(b)!, M = out ?? new Float32Array(n * 12), all = W.play.reduce((s, p) => s + p.k, 0) || 1, m = W.more ?? {}, L: Turn[] = [], G: Turn[] = [], P: V[] = [];
  // each bone on its parent, out of the clips; more or less of it; the arms a little after the trunk, the hands and the head a little after them
  for (let i = 0; i < n; i++) { const b = r.bones[i], me = K.clip[i], pa = r.parent[i] >= 0 ? K.clip[r.parent[i]] : -1; if (me < 0) { L.push([0, 0, 0, 1]); continue; }
    const late = ARMS.test(b) ? (b[0] === 'h' ? 0.045 : b[0] === 'l' ? 0.03 : 0.012) : FING.test(b) ? 0.06 : HEAD.test(b) ? 0.02 : 0, g = ARMS.test(b) || b.startsWith('clav') ? m.swing ?? 1 : b.startsWith('spine') || b === 'pelvis' ? m.twist ?? 1 : HEAD.test(b) ? m.head ?? 1 : 1; let q: Turn | null = null, k0 = 0;
    const waist = b !== 'pelvis' && !/^(thigh|calf|foot|ball)_/.test(b), take = (list: Want['play']) => { q = null; k0 = 0; for (const p of list) { if (p.k <= 0) continue; const c = C.clips[p.clip], at = c.loop ? p.at - late : p.at; let l = pa < 0 ? turnAt(c, me, at) : then(undo(turnAt(c, pa, at)), turnAt(c, me, at)); if (g !== 1) { const o = K.calm.get(p.clip)![i]; l = then(o, part(then(undo(o), l), g)); } k0 += p.k; q = q ? between(q, l, p.k / k0) : l; } return q; };
    let l = take(W.play) ?? [0, 0, 0, 1] as Turn; if (waist && W.upper?.length && (W.upperK ?? 1) > 0) l = between(l, take(W.upper)!, W.upperK ?? 1);
    if (W.over) { const c = C.clips[W.over.clip], o = K.calm.get(W.over.clip)![i], at = W.over.at - late; l = then(l, part(then(undo(o), pa < 0 ? turnAt(c, me, at) : then(undo(turnAt(c, pa, at)), turnAt(c, me, at))), W.over.k)); }
    L.push(l); }
  const extra = (b: string, t?: Lean, k = 1) => { if (t) { const i = I(b); L[i] = then(leaning([t[0] * k, t[1] * k, t[2] * k]), L[i]); } };
  extra('pelvis', W.hips); for (const b of ['spine_01', 'spine_02', 'spine_03']) extra(b, W.spine, 1 / 3); extra('neck_01', W.neck); extra('head', W.head);
  for (const [s, c] of [['r', W.clavR], ['l', W.clavL]] as const) if (c) { const i = I('clavicle_' + s), d = s === 'r' ? 1 : -1; L[i] = then(then(about([0, 1, 0], d * c[0]), about([1, 0, 0], -d * c[1])), L[i]); }
  // where the hips and the feet are
  const row = (f: (c: Clip, at: number, k: string) => number[]) => { const o: number[] = []; for (const p of W.play) f(C.clips[p.clip], p.at, p.clip).forEach((v, j) => { o[j] = (o[j] ?? 0) + v * p.k / all; }); return o; };
  const hip = row((c, at, k) => { const h = rowAt(c, c.hip, at), y = K.level.get(k)!; return [h[0], y + (h[1] - y) * (m.bounce ?? 1), h[2]]; }), feet = row((c, at) => rowAt(c, c.foot, at)), sh = W.shift ?? [0, 0, 0], mid: V = [hip[0] * K.leg + sh[0], (hip[1] - (W.down ?? 0)) * K.leg + sh[1], hip[2] * K.leg + sh[2]];
  const grow = (i: number) => { const p = r.parent[i]; if (p < 0 || r.bones[i] === 'pelvis') { G[i] = L[i]; } else { G[i] = then(G[p], L[i]); P[i] = add(P[p], by(G[p], sub(J[i], J[p]))); } };
  const pel = I('pelvis'); for (let i = 0; i < n; i++) { if (i < pel) { G[i] = [0, 0, 0, 1]; P[i] = J[i]; } else if (i === pel) { G[i] = L[i]; P[i] = add(mid, by(G[i], sub(J[i], K.mid))); } else grow(i); }
  const air = W.air ?? 0;
  // the legs: the foot as it is turned in the clip, its sole as far off the ground as there, and the knee where it was pointing
  const legs = (['r', 'l'] as const).map(s => { const d = s === 'r' ? 1 : -1, o = s === 'r' ? 0 : 3, t = I('thigh_' + s), c = I('calf_' + s), f = I('foot_' + s), bl = I('ball_' + s), w = (s === 'r' ? W.footR : W.footL) ?? [], heel = w[4] ?? 0, yaw = w[3] ?? 0; let q = G[f]; if (yaw) q = then(about([0, 1, 0], -d * yaw), q); if (heel) q = then(q, about([0, 0, 1], -heel)); const qb = then(q, then(L[bl], about([0, 0, 1], heel * 0.9)));
    const S = (p: V): V => [p[0], 0, p[2] * d], low = Math.min(...[r.sole.heel, r.sole.ball].map(p => by(q, sub(S(p), J[f]))[1]), add(by(q, sub(J[bl], J[f])), by(qb, sub(S(r.sole.toe), J[bl])))[1]), lift = feet[o + 1] * (feet[o + 1] > 0.02 ? 1 + ((m.lift ?? 1) - 1) * soft((feet[o + 1] - 0.02) / 0.1) : 1);
    return { s, d, t, c, f, bl, q, qb, to: [feet[o] * K.leg * (m.stride ?? 1) + (w[0] ?? 0), Math.max(0, lift) * K.leg - low + (w[1] ?? 0) + air, feet[o + 2] * K.leg + d * (w[2] ?? 0)] as V }; });
  // (the hips come down as far as the legs are too short, both of them together and not all at once)
  const reachOf = (g: typeof legs[0]) => { const a = len(sub(J[g.c], J[g.t])) + len(sub(J[g.f], J[g.c])), h = P[g.t], x = g.to[0] - h[0], z = g.to[2] - h[2], up = Math.sqrt(Math.max(0, (a * 0.9975) ** 2 - x * x - z * z)) + g.to[1]; return h[1] - up; }, w0 = 0.006, drop = legs.map(reachOf).map(v => v <= -w0 ? 0 : v >= w0 ? v : (v + w0) ** 2 / (4 * w0)).reduce((a, b) => Math.max(a, b), 0); if (drop > 0) for (let i = pel; i < n; i++) P[i] = [P[i][0], P[i][1] - drop, P[i][2]];
  for (const g of legs) { const l1 = len(sub(J[g.c], J[g.t])), l2 = len(sub(J[g.f], J[g.c])), h = P[g.t], k0 = by(G[g.t], sub(J[g.c], J[g.t])), a0 = add(k0, by(G[g.c], sub(J[g.f], J[g.c]))), fw = by(G[g.t], [1, 0, 0]), e0 = unit(a0), bend = add(sub(k0, mul(e0, dot(k0, e0))), mul(fw, 0.02)), E = bentAt(h, g.to, l1, l2, bend); set(g.t, h, sub(J[g.c], J[g.t]), sub(E.knee, h)); set(g.c, E.knee, sub(J[g.f], J[g.c]), sub(E.end, E.knee)); G[g.f] = g.q; P[g.f] = E.end; G[g.bl] = g.qb; P[g.bl] = add(E.end, by(g.q, sub(J[g.bl], J[g.f]))); }
  // the arms: as in the clip, held out a little; or a hand put where it is wanted
  function set(i: number, at: V, rest: V, dir: V) { G[i] = then(from(by(G[i], rest), dir), G[i]); P[i] = at; }
  for (const s of ['r', 'l'] as const) { const d = s === 'r' ? 1 : -1, u = I('upperarm_' + s), f = I('lowerarm_' + s), h = I('hand_' + s), w = s === 'r' ? W.R : W.L, fg = s === 'r' ? W.fingR : W.fingL; if (W.out) { G[u] = then(about([1, 0, 0], -d * W.out), G[u]); for (const i of [f, h]) { G[i] = then(G[r.parent[i]], L[i]); P[i] = add(P[r.parent[i]], by(G[r.parent[i]], sub(J[i], J[r.parent[i]]))); } }
    if (w && w.k > 0) { const k = soft(w.k), l1 = len(sub(J[f], J[u])), l2 = len(sub(J[h], J[f])), mid1 = I('middle_01_' + s), idx = I('index_01_' + s), pk = I('pinky_01_' + s), fd = unit(sub(J[mid1], J[h])), kn = unit(sub(J[idx], J[pk])), nr = unit(mul(cross(kn, fd), -d)) /* (out of the back of the hand) */, palm = len(sub(J[mid1], J[h])) * 0.62;
      // the hand first: how it lies decides where the wrist has to be
      const al = unit(w.along ?? sub(w.at, P[f])), bk0 = w.back ?? by(G[h], nr), bk = unit(sub(bk0, mul(al, dot(bk0, al)))), q1 = from(fd, al), n1 = by(q1, nr), tw = Math.atan2(dot(cross(n1, bk), al), dot(n1, bk)), qh = between(G[h], then(about(al, tw), q1), k), wr0 = add(P[u], sub(P[h], P[u])), goal = sub(w.at, mul(al, palm)), wr = arcTo(P[u], wr0, goal, k, d), pole = w.elbow ?? [-0.3, -1, d * 0.45], now = sub(P[f], P[u]), ax = unit(sub(wr, P[u])), b0 = unit(sub(now, mul(ax, dot(now, ax)))), b1 = unit(sub(pole, mul(ax, dot(pole, ax)))), E = bentAt(P[u], wr, l1, l2, mixV(b0, b1, k)); set(u, P[u], sub(J[f], J[u]), sub(E.knee, P[u])); set(f, E.knee, sub(J[h], J[f]), sub(E.end, E.knee)); P[h] = E.end; G[h] = qh; }
    for (let i = 0; i < n; i++) { const b = r.bones[i]; if (!FING.test(b) || !b.endsWith('_' + s)) continue; if (fg && fg.k > 0) L[i] = between(L[i], finger(r, K.at, b, s, d, fg), soft(fg.k)); G[i] = then(G[r.parent[i]], L[i]); P[i] = add(P[r.parent[i]], by(G[r.parent[i]], sub(J[i], J[r.parent[i]]))); } }
  for (let i = 0; i < n; i++) { const [x, y, z, w] = G[i], o = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], j = J[i]; for (let k = 0; k < 3; k++) { M[i * 12 + k * 4] = o[k * 3]; M[i * 12 + k * 4 + 1] = o[k * 3 + 1]; M[i * 12 + k * 4 + 2] = o[k * 3 + 2]; M[i * 12 + k * 4 + 3] = P[i][k] - (o[k * 3] * j[0] + o[k * 3 + 1] * j[1] + o[k * 3 + 2] * j[2]); } }
  return M; }

/** two lengths from a to b, bent towards `to`; if b is too far off, as near to it as they reach */
function bentAt(a: V, b: V, l1: number, l2: number, to: V): { knee: V; end: V } { const v = sub(b, a), far = len(v) || 1e-6, x = unit(v), d = cl(far, Math.abs(l1 - l2) * 1.02 + 1e-5, (l1 + l2) * 0.9995), p = unit(sub(to, mul(x, dot(to, x)))), c = cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); return { knee: add(a, add(mul(x, l1 * c), mul(p, l1 * Math.sqrt(1 - c * c)))), end: add(a, mul(x, d)) }; }
/** a hand on its way from where it was to where it is wanted: round the shoulder, and not through the chest */
function arcTo(sh: V, a: V, b: V, k: number, d: number): V { if (k >= 0.9999) return b; const u = sub(a, sh), v = sub(b, sh), lu = len(u), lv = len(v), q = part(from(u, v), k), w = unit(by(q, u)), out = 4 * k * (1 - k) * 0.03; return add(sh, add(mul(w, lu + (lv - lu) * k), [out, 0, d * out])); }
/** one joint of a finger, bent as it is asked to be */
function finger(r: Rig, at: Map<string, number>, b: string, s: string, d: number, f: Fingers): Turn { const J = (k: string) => r.joints[at.get(k + '_' + s)!], [name, no] = b.split('_'), fd = unit(sub(J('middle_01'), J('hand'))), k0 = sub(J('index_01'), J('pinky_01')), ac = unit(sub(k0, mul(fd, dot(k0, fd)))), nr = mul(cross(ac, fd), d), sp = f.spread ?? 0, i = +no - 1;
  if (name === 'thumb') { const t = f.thumb ?? 0.25; return then(about(fd, -d * t * (i === 0 ? 0.9 : 0)), about(nr, d * (i === 0 ? 0.15 * sp : -t * 0.6))); }
  const j = ['index', 'middle', 'ring', 'pinky'].indexOf(name), c = f.curl * (name === 'index' ? f.point ?? 1 : 1) * (1 + 0.1 * j) * [0.75, 1.1, 0.75][i]; return then(about(ac, d * c), i === 0 ? about(nr, d * sp * [0.16, 0.04, -0.08, -0.2][j]) : [0, 0, 0, 1]); }
