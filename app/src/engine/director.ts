// Where the camera is (docs/BRAND-BOOK.md, 7; docs/ENGINE.md). It is a companion, not a camera crew: a child who came along. It stands at a child’s eye (and crouches for small things), sees the land first, then the
// whole of the animal, and only then goes close. It never cuts and never jumps; it goes round, not through; the animal looks into the open side of the picture, the skyline lies on a third, and when nothing
// happens it sways two parts in a hundred, as someone does who is breathing.
// It keeps no memory. Each thing asked of it is a place to stand, worked out from where everybody is and has been these last few seconds; and it is on its way from one place to the next by a spring that arrives without a bump.
//   direct(asked, t, { aspect, ground, others }) → the eye.   `asked(t)`: all that has been asked for by then, in order, each with everybody where they are at that moment (the middle of them: `seen`)
// The land lies as in land/world.ts: a path along x, the country beyond it towards -z. The camera keeps to the near side (+z).
import type { Eye, Sec, Shot } from './types';
import { settle } from './spring';

const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, u: number) => a + (b - a) * u, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, over = (a: number, b: number, k: number) => (a + b + Math.hypot(a - b, k)) / 2;   // (over: the higher of the two, with the corner rounded off)
type One = Shot['who'][number];
/** An animal as the camera wants it, and touch.ts: where the middle of it is, how long it is and how tall. A body stands over its hind feet, and those are seldom in the middle: a T. rex has most of itself behind them, a bear nearly all of it in
 *  front. From its body (creatures/body/plans.ts) and how long it is:   const it = seen(BODIES[id], metres);   it({ x, z, h }) → one for `who` */
export const seen = (b: { spine: readonly (readonly number[])[]; K: number; pitch: number }, len: number): (p: { x: number; z: number; h: number }) => One => { const e = b.spine[b.spine.length - 1]; let from = 1e9, to = e[0] + Math.cos(b.pitch) * b.K, top = e[1] - Math.sin(b.pitch) * b.K; for (const n of b.spine) { from = Math.min(from, n[0]); to = Math.max(to, n[0]); top = Math.max(top, n[1] + n[3]); } const mid = (from + to) / 2 * len, l = (to - from) * len, tall = top * len; return p => ({ x: p.x + Math.cos(p.h) * mid, z: p.z + Math.sin(p.h) * mid, h: p.h, len: l, tall }); };
/** the picture: how wide it is for its height; the ground, so that the camera stands on it; others it must not walk through, though it is not looking at them; still: for people who ask for less motion.
 *  head: how high the top of its head is at a moment (metres), for the one that meets somebody: the camera comes in as that comes down to the child, and makes room as it goes up again */
export interface Room { aspect: number; ground?: (x: number, z: number) => number; others?: readonly One[]; still?: boolean; head?: (t: Sec) => number }
/** a child’s eye, standing and crouching (metres); how far from the middle the skyline lies (shares of half the picture) */
export const EYE = 1.1, LOW = 0.55, THIRD = 1 / 3;
/** how high a picture it sees, for how wide it is: more in a tall one, or nobody long would fit (half of it, as a slope) */
const tall = (aspect: number) => Math.min(0.6, 0.343 * Math.max(1, 1.2 / aspect));
/** how soon it follows, turns a second. (0.35 is most of the way in a second. The glides, inside `stand`, are slower: they are a walk, not a step) */
const PACE: Record<Shot['kind'], number> = { arrive: 0.3, along: 0.35, meet: 0.32, wide: 0.28, rest: 0.34 }, DONE = 16;
/** It goes along as somebody walking beside does: a breath late when they set off, half a step further when they stop; and when they turn round it takes four seconds over walking round them. So it looks back over the last
 *  few seconds, and weighs what it saw: [how long ago, how much it counts for where they are, how much for how they stand] */
const GLANCES: [Sec, number, number][] = [[0.1, 0.5, 0], [0.3, 0.85, 0], [0.7, -0.35, 0], ...Array.from({ length: 8 }, (_, i): [Sec, number, number] => [(i + 0.5) / 2, 0, (1 - Math.cos(Math.PI * 2 * (i + 0.5) / 8)) / 8])];

/** a place to stand: what it looks at (x, z), from which way round (0: from +z, more towards +x), from how far, how high its eye is, where on the picture the skyline and the animal are (-1 to 1) */
interface Stand { x: number; z: number; a: number; d: number; e: number; v: number; s: number }
interface Cam { x: number; y: number; z: number; yaw: number; pitch: number }

/** everybody asked for, whole: from in front of them and to one side, so that they come towards us and look into the open side */
function whole(who: readonly One[], R: Room): Stand { const ty = tall(R.aspect), tx = ty * R.aspect, thin = 1 - sm(0.6, 1.5, R.aspect), share = mix(0.74, 0.86, thin); let x = 0, z = 0, w = 0, T = 0, L = 0, face = 0; for (const o of who) { x += o.x * o.len; z += o.z * o.len; w += o.len; T = Math.max(T, o.tall); L = Math.max(L, o.len); face += Math.cos(o.h) * o.len; } x /= w; z /= w;
  const a = mix(0.62, 0.8, thin) * (face / w) * (who.length > 1 ? 0.7 : 1), ca = Math.cos(a), sa = Math.sin(a), e = mix(LOW, EYE, sm(0.25, 0.9, T));
  // (it looks slightly up at those bigger than a child, if they have room that way, and slightly down at the rest: so the skyline is on the lower third, or on the upper)
  const v = T > 2 * e || T > 1.2 * e && 0.5 * L / (share * tx) > e / (ty * (0.86 - THIRD)) ? -THIRD : THIRD;
  // (from the first of them to the last, as the camera sees them, with room to turn round in; and how far towards us they reach: what is nearer looks bigger)
  let lo = 1e9, hi = -1e9, near = 0, turn = 0; for (const o of who) { const c = Math.cos(o.h + a), q = Math.sin(o.h + a), X = (o.x - x) * ca - (o.z - z) * sa, half = o.len * (0.38 + 0.15 * Math.abs(c)); lo = Math.min(lo, X - half); hi = Math.max(hi, X + half); near = Math.max(near, (o.x - x) * sa + (o.z - z) * ca + 0.5 * o.len * Math.abs(q)); turn += c * o.len / w; } const mid = (lo + hi) / 2;
  const d = Math.max((hi - lo) / 2 / (share * tx) + 0.6 * near, (T - e) / (ty * (0.86 - v)) + near, e / (ty * (0.86 + v)) + near, 1.7); return { x: x + mid * ca, z: z - mid * sa, a, d, e, v, s: -Math.min(0.2, 0.95 - (hi - lo) / 2 / (tx * (d - 0.6 * near))) * cl(turn * 1.4, -1, 1) }; }
/** close: the two of them who meet, and as much of the big one as is next to the small one: its head and its neck, or its side; with room for it to lift its head, but never from further off than all of it was seen from. (One alone: its face) */
function close(who: readonly One[], W: Stand, R: Room, t: Sec): Stand { const [o, k] = who, c = Math.cos(o.h), s = Math.sin(o.h), L = 0.5 * o.len, a = W.a * 0.45, ca = Math.cos(a), sa = Math.sin(a), u = k ? cl((k.x - o.x) * c + (k.z - o.z) * s, -L, L) : L, ty = tall(R.aspect), top = Math.max(R.head ? R.head(t) + 0.04 * o.tall : 1.08 * o.tall, k?.tall ?? 0), lo = Math.max(-L, u - 0.52 * L - 0.3), hi = Math.min(L, u + 0.52 * L);
  const across = (x: number, z: number) => (x - o.x) * ca - (z - o.z) * sa, ends = [across(o.x + c * lo, o.z + s * lo), across(o.x + c * hi, o.z + s * hi), ...(k ? [across(k.x, k.z) - 0.4, across(k.x, k.z) + 0.4] : [])], from = Math.min(...ends), to = Math.max(...ends), mid = (from + to) / 2, x = k ? (o.x + c * u + k.x) / 2 : o.x + c * u, z = k ? (o.z + s * u + k.z) / 2 : o.z + s * u, more = mid - across(x, z), near = k ? Math.max(0, (k.x - x) * sa + (k.z - z) * ca) + 0.15 : 0;   // (near: how much nearer to us than the middle of the two the small one stands: its feet belong in the picture)
  return { ...W, x: x + more * ca, z: z - more * sa, a, d: Math.min(W.d * 0.9, k && k.len < o.len ? Math.max(whole([o], R).d, W.e / (ty * (0.9 + W.v)) + near) : 1e9, Math.max((to - from) / 2 / (0.8 * ty * R.aspect), W.e / (ty * (0.9 + W.v)) + near, (top - W.e) / (ty * (0.95 - W.v)), 1.5)), s: k ? 0 : W.s * 0.5 }; }
/** the same place, as someone stands there who breathes, and shifts from one foot to the other */
const alive = (F: Stand, t: Sec): Stand => ({ ...F, a: F.a + 0.02 * Math.sin(t * 0.33 + 1), d: F.d * (1 + 0.02 * Math.sin(t * 0.46)), e: F.e * (1 + 0.02 * Math.sin(t * 0.57 + 2)) });
/** where it will come to rest for a shot */
const rests = (S: Shot, R: Room, t: Sec): Stand => { const W = whole(S.who, R); return S.kind === 'meet' ? close(S.who, W, R, t) : S.kind === 'arrive' ? W : risen(W, S); };
/** the same place, from a rise */
const risen = (F: Stand, S: Shot): Stand => S.up ? { ...F, e: F.e + S.up, v: THIRD } : F;
/** a walk up to somebody: it sets off, keeps an even pace, and comes to a halt */
const stroll = (u: number) => { const v = cl(u), a = 0.22, m = 1 / (1 - a); return v < a ? m * v * v / (2 * a) : v > 1 - a ? 1 - m * (1 - v) * (1 - v) / (2 * a) : m * (v - a / 2); };
/** how long a way it is from one place to another: a long one takes it longer, or it would rush */
const trip = (p: Stand, q: Stand) => 1 + 0.45 * Math.min(2, Math.hypot(p.x - q.x, p.z - q.z) / Math.max(p.d, q.d) + Math.abs(Math.log(p.d / q.d)) + 0.5 * Math.abs(p.a - q.a));
/** where it stands for a shot, `u` seconds after that was asked for; and where it then goes by itself, and how far it has got. `then(j)`: the same shot, j glances ago; `apart`: how far off they were when it was asked for, 0 to 1 */
function stand(S: Shot, u: Sec, t: Sec, R: Room, apart: number, then: (j: number) => Shot): [Stand, Stand, number] { if (R.still) { const F = rests(S, R, t); return [F, F, 0]; }
  const zero = (): Stand => ({ x: 0, z: 0, a: 0, d: 0, e: 0, v: 0, s: 0 }), add = (to: Stand, q: Stand, n: number, l: number) => { to.x += n * q.x; to.z += n * q.z; to.d += n * q.d; to.a += l * q.a; to.e += l * q.e; to.v += l * q.v; to.s += l * q.s; }, W = zero(), C = S.kind === 'meet' ? zero() : null; GLANCES.forEach(([ago, n, l], j) => { const { who } = then(j), F = whole(who, R); add(W, F, n, l); if (C) add(C, close(who, F, R, t - Math.min(ago, u)), n, l); });
  const A = alive(S.kind === 'arrive' ? W : risen(W, S), t); if (S.kind === 'arrive') return [alive(risen({ ...W, a: W.a * 0.5 + 0.12, d: W.d + Math.min(1.2 * W.d, Math.max(6.5, 0.32 * W.d)), s: W.s * 1.3 }, S), t), A, stroll((u - 0.6) / 8)];
  // (to two who meet it goes round in one slow curve; but if they are a long way off, it goes and sees them first, all of them, and then goes close)
  if (C) return [A, alive(C, t), settle(u - 0.5 - 5 * apart, 'camera', 1, 0.13)]; if (S.kind === 'wide') W.d *= 1.15; else if (S.kind === 'rest') W.d *= 1.08; else return [A, A, 0]; const far = alive(risen(W, S), t); return [far, far, 0]; }

const flat = () => 0;
/** the lie of the ground round a place, without its small bumps */
const lie = (g: (x: number, z: number) => number, x: number, z: number, r: number) => (2 * g(x, z) + g(x + r, z) + g(x - r, z) + g(x, z + r) + g(x, z - r)) / 6;
const put = (F: Stand, R: Room): Cam => { const g = R.ground ?? flat, ty = tall(R.aspect), x = F.x + F.d * Math.sin(F.a), z = F.z + F.d * Math.cos(F.a); return { x, z, y: over(lie(g, F.x, F.z, 1.5) + F.e, lie(g, x, z, 1.2) + 0.6 * F.e, 0.2 * F.e), yaw: F.a + Math.atan(F.s * ty * R.aspect), pitch: -Math.atan(F.v * ty) }; };   // (yaw: 0 is towards -z; + is to the left)
/** part of the way from where it is to the next place: round what it is going to look at, not straight through. (Should that lie behind it, there are two ways round, and it takes neither: it goes straight) */
const between = (A: Cam, F: Stand, w: number, R: Room): Cam => { const B = put(F, R); if (w >= 1) return B; const dx = A.x - F.x, dz = A.z - F.z, d0 = Math.max(1e-3, Math.hypot(dx, dz)), a = mix(Math.atan2(dx, dz), F.a, w), d = Math.exp(mix(Math.log(d0), Math.log(F.d), w)), q = sm(-0.6, 0.2, dz / d0); return { x: mix(mix(A.x, B.x, w), F.x + d * Math.sin(a), q), z: mix(mix(A.z, B.z, w), F.z + d * Math.cos(a), q), y: mix(A.y, B.y, w), yaw: mix(A.yaw, B.yaw, w), pitch: mix(A.pitch, B.pitch, w) }; };
/** how far it steps back for those it is told of: it keeps to the near side of everybody, and as one comes past it makes way in good time */
const way = (C: Cam, who: readonly One[]) => { let p = 0; for (const o of who) { const c = Math.abs(Math.cos(o.h)), s = Math.abs(Math.sin(o.h)), l = 0.55 * o.len + 0.5, b = 0.2 * o.len + 0.6, w = 1 - sm(1.05, 2.2 + 1.5 / o.len, Math.abs(C.x - o.x) / Math.hypot(l * c, b * s)); if (w > 0) p += Math.pow(w * over(o.z + Math.hypot(l * s, b * c) - C.z, 0, 0.3), 6); } return Math.pow(p, 1 / 6); };

/** where the eye is, and what it looks at */
export function direct(asked: (t: Sec) => readonly Shot[], t: Sec, R: Room): Eye { const shots = asked(t), fov = 2 * Math.atan(tall(R.aspect)), g = R.ground ?? flat, back: (readonly Shot[])[] = [], who: [readonly One[], number][] = []; let C: Cam | null = null, far = 5, i = shots.length - 1; while (i > 0 && (shots[i].since > t || t - shots[i].since < DONE && !R.still)) i--;   // (what was asked for before that is over and done with)
  for (; i < shots.length; i++) { const S = shots[i], u = Math.max(0, t - S.since); if (S.since > t && C) break; let first: Shot | undefined; const find = (L: readonly Shot[]) => L.find(o => o.since === S.since && o.kind === S.kind) ?? S;
    const from = C && !R.still ? asked(S.since) : null, long = from ? trip(rests(from[from.indexOf(find(from)) - 1] ?? S, R, S.since), rests(find(from), R, S.since)) : 1; if (from) first = find(from);
    const [o, k] = first?.who ?? S.who, apart = Math.max(sm(1.6, 1.75, long), k ? sm(0.3, 0.9, (Math.hypot(k.x - o.x, k.z - o.z) - 0.5 * (o.len + k.len)) / (0.8 * o.len + 1)) : 0);   // (0: they stand nose to nose, and it was with one of them already)
    const [A, B, w] = stand(S, u, t, R, apart, j => { const [ago] = GLANCES[j]; return ago < u ? find(back[j] ??= asked(t - ago)) : first ??= find(asked(S.since)); }), on: number = C && !R.still ? settle(u, 'camera', 1, (S.kind === 'meet' ? mix(0.15, PACE.meet, apart) : PACE[S.kind]) / long) : 1;
    // (when they meet right beside it, it does not step back first to see them all: it has been looking at them all along. It goes straight in, in one curve)
    const by: number = C && S.kind === 'meet' && !R.still ? on * apart : on; C = C ? by > 0 ? between(C, A, by, R) : C : put(A, R); if (w > 0) C = between(C, B, w, R); far = mix(far, mix(A.d, B.d, w), on); for (const d of who) d[1] *= 1 - on; who.push([S.who, on]); }
  if (!C) return { at: [0, EYE, 8], to: [0, EYE, 0], fov }; let push = R.others ? Math.pow(way(C, R.others), 6) : 0; for (const [them, on] of who) push += Math.pow(on * way(C, them), 6);
  const z = C.z + Math.pow(push, 1 / 6), y = over(C.y, g(C.x, z) + 0.4, 0.1), p = Math.cos(C.pitch) * far; return { at: [C.x, y, z], to: [C.x - Math.sin(C.yaw) * p, y + Math.sin(C.pitch) * far, z - Math.cos(C.yaw) * p], fov }; }
