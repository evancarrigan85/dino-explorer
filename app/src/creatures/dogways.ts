// What the two dogs are like, and what they are up to beside the children (docs/PARTY.md, The two dogs). dogs.ts knows how a dog sits, bows and barks; this knows why. party.ts asks it where a dog wants to be and gets it there.
// Declan is aloof. He is always on business of his own, never far, and never to be had: he lets a hand come within a hand’s breadth and hops away sideways. He is not unkind and not afraid. He paces, wide awake; the words say that he is tired.
// Stuart is a very small dog who is sure that he is a very big one. The children are his. Nearly everything else alarms him: he leaps, hides behind a leg, remembers who he is, and comes out in front of them.
// All of it is by the number of the stop and the clock, never chance. Metres, in the animal's own frame, as in party.ts: x the way it faces, z to its right, h grows as they turn to their right.
import type { DogId, KidId } from './walkers';
import type { Now } from './body/pose';
import type { Mover } from './body/mover';
import type { V3 } from './body/sculpt';
import type { Move, Pose } from '../engine/types';
import { BALL_AT, doDog, type DogDoing } from './dogs';
import { ON } from './friend';
import { HEARD } from './barks';

/** the little scenes that are about a dog: nobody pets Declan; Declan is tired; Declan has a ball, and keeps it; Stuart tells it who is in charge; Stuart and something very small; Stuart and an animal that is itself very small */
export type DogScene = 'aloof' | 'tired' | 'ball' | 'nose' | 'hunt' | 'held';
export const DOG_SCENES: DogScene[] = ['aloof', 'tired', 'ball', 'nose', 'hunt', 'held'];
/** what shows on him over whatever he is doing: the small moves of a gesture; `low` his nose to the ground; `shiver`; `dig` both front feet at it */
type Feel = Partial<Record<Move | 'low' | 'shiver' | 'dig', number>>;
/** one leap with all four feet off the ground. key: which one (each is made once); away: from where; far, up: metres; back: how much of it is backwards, 0 to 1; on: straight ahead instead; to: what he has turned to by the time he lands */
interface Leap { key: string; away?: [number, number]; far: number; up: number; back?: number; on?: boolean; to?: P2 }
type P2 = [number, number];
/** what party.ts wants to know of anybody (its Act), and a dog's own: how he feels, when he barks (seconds of this stop), a leap; ball: in his mouth, or put down before him; snug: right up against somebody */
export interface Way<R> { x: number; z: number; face: number | P2; fast?: number; look?: V3 | null; R?: R; L?: R; ch?: Record<string, number>; doing: string; hold?: boolean; side?: number; seat?: 'sit' | 'lie'; feel?: Feel; barks?: number[]; leap?: Leap; ball?: true | 'down'; snug?: boolean }
interface One { id: KidId | DogId; dog: DogId | null; L: number; p: { x: number; y: number; z: number; h: number }; v: number; far: number; lift: number; b: { neck: number; spine: readonly (readonly number[])[]; person?: { sho: V3 }; hind: { at: V3 } } }
interface Dog extends One { m: Mover; w: number; still: number }
/** what it is told by the party */
export interface Party0<M, R> { E: M; T: M; K?: M; dogs: M[]; seed: number; still: boolean; scene(n: number): string; /** the count of the scenes in their order */ round: number;
  /** where its nose is, its eye, how far forward it reaches; which side of it they walk on; is it no higher than a child's knee; is it a person; how low its head will come to a small dog, if it will */
  of(): { nose: V3; eye: V3; front: number; zs: number; small: boolean; person: boolean; low: V3 | null };
  /** the big one's place on the way just now; how clear of the animal a place is; the nearest place that is so clear of it; and one that is kept for the whole stop */
  place(u: number, n: number): { x: number; z: number }; clear(x: number, z: number): number; out(x: number, z: number, r: number): P2; spot(key: string, x: number, z: number, r: number): P2;
  own(key: string, p: V3, dir?: V3): R; onto(m: M, bone: string, p: V3): R; knees(m: M, side: 1 | -1): R; onShoulder(m: M): R }

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a: number, b: number, u: number) => a + (b - a) * u, wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; }, TAU = Math.PI * 2, during = (u: number, a: number, b: number, s = 0.45, z = s) => sm(a, a + s, u) * (1 - sm(b - z, b, u)), dist = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);
/** up and down the same few metres: each length of it a little quicker than the one before. When he turns, seconds after he began; `more`: how many times he has already done so today */
export const turnsOf = (long: number, more = 0): number[] => { const L = [0]; for (let i = 0; L[L.length - 1] < long; i++) L.push(L[L.length - 1] + Math.max(1.3, 2.2 - 0.12 * i - 0.12 * more)); return L; };
/** how tired the words say he is. They are quite calm about it */
export const TIRED = ['Declan is just tired.', 'Declan is still just tired.', 'Declan is very tired now.', 'He is so tired that he can hardly stand.', 'Any minute now he will lie down.', 'Declan is nearly asleep.'];
/** what makes Stuart leap, by the number of the stop */
const FRIGHTS = ['It sighed. Stuart was not ready for that.', 'A leaf fell. Stuart saw it.', 'It was a shadow. It may have been his own.', 'A drop of water fell, quite near Stuart.'];
/** when he takes fright: on the way (seconds since they set off), and at a stop */
const SHY = [6.6, 3.2], SHY_STOP = 3.4;
/** when he turns back from Declan's own scene, seconds into it: the hand comes near, he hops; from behind, he hops again; they give up */
const HOP1 = 3.7, HOP2 = 6.5, GIVE = 8.1;
/** when somebody reaches for the ball, and it is not to be had */
const SNATCH = 5;
/** when the great nose is too near; and when he pounces */
const NOSED = 4.95, POUNCE = 4.6;
/** chest out, neck up */
const PROUD: Feel = { raise: 0.7, puff: 0.8, ear: 0.7, flag: 0.5, crouch: -0.6 };

export class DogWays<M extends One, R> { private S = new Map<string, { feel: Record<string, number>; done: string; close: number; low: number; leap: { t: number; T: number; vx: number; vz: number; up: number; w: number } | null }>();
  constructor(private H: Party0<M, R>) { }
  private state(d: One) { let q = this.S.get(d.id); if (!q) this.S.set(d.id, q = { feel: {}, done: '', close: 0, low: 0, leap: null }); return q; }
  reset() { this.S.clear(); }

  // ── which scenes ──
  /** the animal's scenes, with the dog's own among them */
  among(L: string[], small: boolean): string[] { const mine: DogScene[] = this.H.dogs.some(d => d.dog === 'declan') ? ['aloof', 'tired', 'ball'] : small ? ['held'] : ['nose', 'hunt'], o = L.filter(x => x !== 'nose'); return [o[0], mine[0], ...o.slice(1, 2), ...mine.slice(1, 2), ...o.slice(2, 3), ...mine.slice(2), ...o.slice(3)]; }
  /** how often he has been tired before the nth stop */
  private before(n: number) { let k = 0; for (let i = 0; i < Math.min(n, 40); i++) if (this.turn(i) === 'pace' || this.H.scene(i) === 'tired') k++; return k; }
  /** what Declan does at a stop where the children have something else to do: he paces; and once in a long while, when nobody is looking, he lies down near them */
  private turn(n: number): 'pace' | 'near' | null { return n < 0 || (DOG_SCENES as string[]).includes(this.H.scene(n)) ? null : n % 8 === 6 ? 'near' : 'pace'; }

  // ── where a dog wants to be ──
  way(d: M, u: number, n: number, t: number): Way<R> { const a = d.dog === 'declan' ? this.outside(d, u, n, this.declan(d, u, n, t)) : this.past(d, u, n, this.stuart(d, u, n)), q = this.state(d); if (a.doing === 'sit' || a.doing === 'lie' || a.seat) return a;
    if (d.dog === 'declan' && !(u > 0 && ['aloof', 'ball', 'tired'].includes(this.H.scene(n))) && !this.up(d)) for (const k of [this.H.K, this.H.T, this.H.E]) { const x = k ? d.p.x - k.p.x : 9, z = k ? d.p.z - k.p.z : 9, l = Math.hypot(x, z) || 1; if (k && l < 0.7 && q.low === 0 && (u > 0.5 || this.H.clear(d.p.x, d.p.z) > 0.8 /* (not in under the animal) */)) { const [X, Z] = this.H.out(d.p.x + x / l * 0.7, d.p.z + z / l * 0.7, 0.3); return { ...a, x: X, z: Z, fast: 2, doing: 'stand' }; } }   // (whoever comes his way, he is not there any more)
    return q.low > 0 ? { ...a, x: d.p.x, z: d.p.z, face: d.p.h, fast: 0.2, doing: 'stand' } : d.dog === 'declan' && Math.min(...[this.H.E, this.H.T, this.H.K].map(k => k ? dist(k.p, d.p.x, d.p.z) : 9)) < 0.8 ? { ...a, fast: Math.min(a.fast ?? 9, 1.8) } : a; }   // (past a child he goes with care; one who has sat or lain gets up first, and then he goes)
  /** at a stop Declan never goes through between the children, or between them and the animal: out in front of them, and round */
  private outside(d: M, u: number, n: number, a: Way<R>): Way<R> { const kids = [this.H.E, this.H.T, this.H.K].filter((k): k is M => !!k), sc = this.H.scene(n), x = a.x - d.p.x, z = a.z - d.p.z, l = Math.hypot(x, z); if (u < 0 || u > 9 || l < 0.6 || sc === 'aloof' || sc === 'ball' || sc === 'tired') return a;
    if (!kids.some(k => { const p = k.p.x - d.p.x, q = k.p.z - d.p.z, on = (p * x + q * z) / l; return on > 0 && on < l + 0.2 && Math.abs(p * z - q * x) / l < 0.75; })) return a; const far = Math.max(...kids.map(k => k.p.x)); return { ...a, x: far + 1.1, z: d.p.x < far + 0.7 ? d.p.z : a.z }; }
  /** and Stuart goes round whoever stands in his way, on the side that is away from the animal: there is no room for him on the other */
  private past(d: M, u: number, n: number, a: Way<R>): Way<R> { const x = a.x - d.p.x, z = a.z - d.p.z, l = Math.hypot(x, z); if (u < 0 || l < 0.5 || a.snug || (DOG_SCENES as string[]).includes(this.H.scene(n)) /* (these have their own ways round) */) return a; for (const k of [this.H.E, this.H.T, this.H.K]) { if (!k) continue; const p = k.p.x - d.p.x, q = k.p.z - d.p.z, on = (p * x + q * z) / l; if (on < 0 || on > l || Math.abs(p * z - q * x) / l > 0.36) continue; const [A, B] = [1, -1].map((s): P2 => [k.p.x - z / l * 0.62 * s, k.p.z + x / l * 0.62 * s]), w = this.H.clear(...A) > this.H.clear(...B) ? A : B; return { ...a, x: w[0], z: w[1] }; } return a; }
  /** is he sitting or lying? Then nobody moves him: they go round */
  down(d: One) { return !!d.dog && this.state(d).low > 0; }
  /** how close up against somebody he is: 0 to 1. He comes to it, and away from it, gently */
  close(d: One) { return d.dog ? this.state(d).close : 0; }
  /** where he paces at a stop: from here to there. Behind them, where they are at its head; else between them and us */
  private lane(n: number): [P2, P2] { const H = this.H, { front, zs, nose, person } = H.of(), sc = H.scene(n), x0 = front + 1.15; if (sc === 'tired') return [H.spot('l0', x0 - 0.2, 1.35, 0.4), H.spot('l1', x0 + 1.95, 1.35, 0.4)]; const S = H.place(0, n); if (sc === 'beside' || sc === 'howbig' || sc === 'footprint') return [H.spot('l0', S.x - 0.3, S.z + zs * 1.75, 0.4), H.spot('l1', S.x + 1.7, S.z + zs * 1.75, 0.4)]; if (person) return [H.spot('l0', front + 0.75, 1.7, 0.4), H.spot('l1', front + 2.7, 1.6, 0.4)];   /* (not through between two who are touching hands) */ return [H.spot('l0', Math.max(front, nose[0]) + 0.75, nose[2] - 1.15, 0.4), H.spot('l1', Math.max(front, nose[0]) + 2.7, nose[2] - 1.0, 0.4)]; }
  /** up and down; a bark at each turn. `s`: since he began */
  private paces(n: number, s: number, from: number, more: number): Way<R> { const [a, b] = this.lane(n), T = turnsOf(12, more), i = Math.max(0, T.findIndex(q => q > s) - 1), to = i % 2 ? a : b, was = i % 2 ? b : a, l = Math.hypot(to[0] - was[0], to[1] - was[1]) || 1, c = (to[0] - was[0]) / l, k = (to[1] - was[1]) / l, quick = l / (T[i + 1] - T[i] - 0.45); return { x: to[0] + c * 0.7, z: to[1] + k * 0.7, face: Math.atan2(k, c), fast: Math.min(3.1, quick * 1.12), look: null, doing: 'stand', barks: T.slice(1).map(q => q + from), feel: { ear: 0.35, raise: 0.25, gape: 0.22 } }; }
  private declan(d: M, u: number, n: number, t: number): Way<R> { const H = this.H, { T, E, K } = H, { nose, eye, front } = H.of(), sc = H.scene(n), more = this.before(n); if (u < -0.4 || u > (this.turn(n) === 'near' ? 10.7 : 12.2) /* (he lets them go first: he is behind them) */) return this.roams(d, u, n, t);
    if (sc === 'aloof') return this.aloof(d, u, n);
    if (sc === 'ball') return this.brings(d, u, n);
    if (sc === 'tired') return u < 0.6 ? { ...this.paces(n, 0, 0.6, more), fast: 3 } : this.paces(n, u - 0.6, 0.6, more);
    const [a] = this.lane(n);
    if (this.turn(n) === 'near' && u > 3) { const last = K ?? E, p = H.spot('near', last.p.x + 0.95, last.p.z + 0.5, 0.4), away = Math.atan2(p[1] - E.p.z, p[0] - E.p.x); return { x: p[0], z: p[1], face: away, fast: 1.3, look: null, doing: 'lie', feel: { ear: u > 6.4 && u < 7.4 ? -0.4 : -0.1, turn: 0.9 * during(u, 6.4, 7.4) } }; }
    // (what is about to happen, he points at, just before it does. It is the only time that he is still)
    if (u < 2.5) return { x: a[0], z: a[1], face: [nose[0], nose[2]], fast: 3, look: eye, doing: dist(d.p, a[0], a[1]) < 0.3 ? 'point' : 'stand', side: 1 };
    void T; void front; return this.paces(n, u - 2.5, 2.5, more); }
  /** on the way: wide loops round the outside, and something to bark at; or right behind them, as nobody is trying; or up and down beside them */
  private roams(d: M, u: number, n: number, t: number): Way<R> { const H = this.H, w = u < 0 ? u + ON : -0.1, S = H.place(u, n), { zs, eye } = H.of(), way = ((n % 3) + 3) % 3, T = H.T, out = (x: number, z: number, more: Partial<Way<R>>): Way<R> => { for (const q of [H.E, H.T, H.K]) if (q && (Math.abs(q.p.x - d.p.x) < 0.9 || Math.abs(q.p.x - x) < 0.5)) z = zs * Math.max(zs * z, zs * q.p.z + 0.8); /* (past them on the outside, never through them) */ const [a, b] = H.out(x, z, 0.42); return { x: a, z: b, face: 0, doing: 'stand', fast: 3.2, look: null, ...more }; };
    if (way === 1 && w > 1.2 && w < 10.6) { const shy = w > 5.4 && w < 7.2, last = Math.min(H.E.p.x, H.K?.p.x ?? 9); return out(last - 1.15, S.z + zs * (shy ? 1.35 : 0.3), { look: [T.p.x, T.L * 0.9, T.p.z], fast: shy ? 3 : 2.6, barks: [6.3 - ON] }); }
    if (way === 2 && w > 0.8 && w < 11) { const L = turnsOf(12, 1), s = w - 0.8, i = Math.max(0, L.findIndex(q => q > s) - 1); return out(S.x + (i % 2 ? -1.35 : 1.55), S.z + zs * 1.35, { fast: 3.3, barks: L.slice(1).map(q => q + 0.8 - ON), feel: { ear: 0.3 } }); }
    // (a leaf; a stop, to say so; and on)
    const leaf = way === 0 && w > 6.9 && w < 8.1, a = TAU * (t + 0.35) / 5.4; if (leaf) return { x: d.p.x, z: d.p.z, face: d.p.h, fast: 0.2, doing: 'stand', look: null, feel: { ear: 0.8, nod: 0.75, crouch: 0.25 }, barks: [7.15 - ON, 7.6 - ON] };
    return out(S.x + 0.35 + 1.6 * Math.sin(a), S.z + zs * (1.3 + 0.55 * Math.cos(a)), { barks: way === 0 ? [2.2 - ON, 4.0 - ON, 9.7 - ON] : [1.1 - ON], look: w > 3.6 && w < 4.6 ? eye : null, feel: { ear: 0.2 } }); }
  /** where the one who tries stands, and which way he holds his hand out: across the picture */
  private stage(): { x: number; z: number } { const { front } = this.H.of(), [x, z] = this.H.spot('try', front + 1.15, 0.3, 0.25); return { x, z }; }
  /** the front of him, from his hips */
  nosed(d: One) { return (d.b.spine[d.b.spine.length - 1][0] + 0.075) * d.L; }
  private aloof(d: M, u: number, n: number): Way<R> { const H = this.H, { T, K } = H, A = this.stage(), hand = T.L * 0.47, tip = this.nosed(d), wait = A.x + hand + tip + 0.75, near = A.x + hand + tip + 0.08, look: V3 = [T.p.x + hand * 0.9, T.L * 0.5, T.p.z], face: P2 = [T.p.x, T.p.z], here: Partial<Way<R>> = { x: d.p.x, z: d.p.z };
    if (u < 1.6) return { x: wait, z: A.z, face, fast: 3.2, look: [T.p.x, T.L * 0.85, T.p.z], doing: 'stand', feel: { ear: 0.6 } };
    if (u < HOP1) return { x: near, z: A.z, face, fast: 0.55, look, doing: 'stand', feel: { ear: 0.5, reach: 0.35 * sm(2.6, 3.4, u), nod: 0.15, crouch: 0.2 } };   // (he might)
    if (u < HOP2) { const s = u - HOP1; return { ...here, face: s < 2.15 ? d.p.h : Math.atan2(0.55, 0.8), fast: 0.4, look: s < 1.7 ? [T.p.x, T.L * 0.8, T.p.z] : null, doing: s < 1.75 ? 'bow' : 'stand', side: 1, barks: [HOP1 + 0.75, HOP1 + 1.2, HOP1 + 2.35], leap: s < 0.2 ? { key: n + 'a', away: [A.x, A.z], far: 0.55, up: 0.17, back: 0.35, to: [A.x, A.z] } : s > 0.42 ? { key: n + 'b', away: [A.x, A.z], far: 0.38, up: 0.11, back: 0.3, to: [A.x, A.z] } : undefined, feel: s < 1.75 ? { ear: 0.3 } : { ear: -0.2, raise: 0.4 } } as Way<R>; }   // (and does not. Then he looks at something else, with great interest)
    if (u < GIVE + 0.35) { const s = u - HOP2; return { ...here, face: d.p.h, fast: 0.4, look: [T.p.x, T.L * 0.8, T.p.z], doing: s < 1.4 ? 'bow' : 'stand', side: -1, barks: [HOP2 + 0.8, HOP2 + 1.2], leap: { key: n + 'c', away: [T.p.x, T.p.z], far: 0.75, up: 0.19, back: 0, to: [T.p.x, T.p.z] }, feel: { ear: s < 1.4 ? 0.3 : 0.7 } } as Way<R>; }
    const p = H.out(T.p.x + 0.2 * Math.cos(T.p.h) - Math.cos(T.p.h) * (tip + 0.55), T.p.z - Math.sin(T.p.h) * (tip + 0.3) + 0.12, 0.3); void K; return { x: p[0], z: p[1], face: [T.p.x, T.p.z], fast: 2.2, look: [T.p.x, T.L * 0.95, T.p.z], doing: 'stand', feel: { ear: 0.7, tip: 0.5 * during(u, 9.6, 10.6) } }; }   // (they have turned away)
  /** he finds a ball in the grass, puts it down in front of whoever reaches for things, and hops off with it when they do; and then he puts it where nobody will ever find it */
  private brings(d: M, u: number, n: number): Way<R> { const H = this.H, { T } = H, A = this.stage(), lay = A.x + 0.5 + BALL_AT[0] * d.L, face: P2 = [T.p.x, T.p.z], look: V3 = [T.p.x, T.L * 0.85, T.p.z], here: Way<R> = { x: d.p.x, z: d.p.z, face: d.p.h, fast: 0.4, look: null, doing: 'stand' };
    if (u < 1) return { ...here, x: lay + 0.8, z: A.z, face, fast: 3.2 };
    if (u < 1.9) return { ...here, ball: u > 1.55 || undefined, feel: { low: u < 1.6 ? 1 : 0, ear: 0.4 } };
    if (u < 3.1) return { ...here, x: lay, z: A.z, face, fast: 1.2, look, ball: true, feel: { raise: 0.35, ear: 0.2 } };
    if (u < SNATCH) return { ...here, look: u > 3.7 && u < SNATCH - 0.3 ? look : null, ball: u > 3.5 ? 'down' : true, feel: u < 3.6 || u > SNATCH - 0.3 ? { low: 1, ear: 0.2 } : { ear: 0.7, raise: 0.2 } };   // (well?)
    if (u < 6.8) return { ...here, look, doing: u < 6.5 ? 'bow' : 'stand', side: 1, ball: true, leap: { key: n + 'g', away: [A.x, A.z], far: 0.6, up: 0.17, back: 0.4, to: [A.x, A.z] }, feel: { ear: 0.3 } };
    if (u < 8.3) { const [x, z] = H.spot('bury', A.x + 2.3, A.z + 0.3, 0.45); return { ...here, x, z, face: 0.35, fast: 2.2, ball: true, feel: { raise: 0.4, flag: 0.3 } }; }
    return u < 10 ? { ...here, ball: u < 9 || undefined, feel: { low: 1, dig: u > 8.7 ? 1 : 0, crouch: 0.2, flag: 0.4 } } : { ...here, look, side: -1, doing: 'back', feel: { ear: 0.4 } }; }
  /** what Stuart does at a stop that is not about him: takes fright and is brave; leans on the big one; lies down against the little one; or, where the animal is very small itself, keeps his distance and shakes */
  private mood(n: number): 'brave' | 'lean' | 'curl' | 'stare' | null { const H = this.H; if (n < 0 || (DOG_SCENES as string[]).includes(H.scene(n))) return null; if (H.of().small) return 'stare'; let k = 0; for (let i = 0; i < Math.min(n, 60); i++) if (!(DOG_SCENES as string[]).includes(H.scene(i))) k++; const what = (['brave', 'lean', 'curl'] as const)[k % 3], sc = H.scene(n); return sc === 'upyougo' ? null /* (she has her arms full) */ : what === 'curl' && !H.K || what === 'lean' && sc === 'small' ? 'brave' : what; }
  /** when on the way to a stop he takes fright; never, where they have a long way to run beside a giant and he would be left behind */
  private shy(n: number) { return Math.abs(this.H.place(0, n).x - this.H.place(-ON, n).x) > 9 ? 99 : SHY[((n % 2) + 2) % 2]; }
  /** he is frightened: when, and by when he is out in front of them again (seconds of this stop, or of the way to it) */
  fright(n: number): { at: number; by: number; walk: boolean }[] { const w = this.shy(n), sc = this.H.scene(n), walk = { at: w - ON, by: w + 4.3 - ON, walk: true }; return (sc === 'nose' ? [walk, { at: NOSED, by: 9.4, walk: false }] : this.mood(n) === 'brave' ? [walk, { at: SHY_STOP, by: 9.6, walk: false }] : [walk]).filter(q => q.at < 50); }
  /** where he stands to face it, at a stop that is not about him */
  stands(n: number): P2 { const H = this.H, S = H.place(0, n), { nose, zs } = H.of(); return ['beside', 'howbig', 'footprint'].includes(H.scene(n)) ? H.spot('s', S.x + 0.85, S.z - zs * 0.05, 0.3) : H.spot('s', nose[0] + 0.2, nose[2] + 0.85, 0.3); }
  readonly pounce = POUNCE;
  /** behind her legs, as it is seen from `from`: his head beside her knee */
  private behind(d: M, from: V3): P2 { const E = this.H.E, a = Math.atan2(E.p.z - from[2], E.p.x - from[0]); return this.H.out(E.p.x + Math.cos(a) * 0.4 - Math.sin(a) * 0.15, E.p.z + Math.sin(a) * 0.4 + Math.cos(a) * 0.15, 0.2) ?? [d.p.x, d.p.z]; }
  /** from the leap to the telling-off, `s` seconds after the fright: up, ears flat; behind a leg; one look out from there; and out in front, and shakes; and says so. `front`: where he stands to say it */
  private shies(d: M, s: number, at: number, key: string, front: P2, at0: V3, look: V3): Way<R> { const [x, z] = s < 0.4 ? [d.p.x, d.p.z] as P2 : s < 2.3 ? this.behind(d, at0) : front, there = dist(d.p, front[0], front[1]) < 0.3; if (s < 2.3) return { x, z, face: s < 0.4 ? d.p.h : [at0[0], at0[2]], fast: 2.9, look: s > 1.5 || s < 0.4 ? look : null, doing: 'stand', leap: { key, away: [at0[0], at0[2]], far: 0.2, up: 0.15, back: 1 }, feel: s < 0.4 ? { ear: -1, raise: 0.5, flag: -0.5 } : { ear: s > 1.5 ? 0.5 : -1, crouch: s > 1.5 ? 0.35 : 0.8, raise: s > 1.5 ? 0.3 : -0.4, flag: -0.8, shiver: 0.7, reach: s > 1.5 ? 0.4 : 0 } };
    const told = s > 4.3; return { x, z, face: [at0[0], at0[2]], fast: 2.6, look, side: 1, doing: !there ? 'stand' : told ? 'plant' : s > 2.9 && s < 4.3 ? 'shake' : 'stand', feel: told ? { ...PROUD, paw: 0.75, shiver: 0.35 } : PROUD, barks: [at + 4.7, at + 5.15, at + 6.1] }; }
  private stuart(d: M, u: number, n: number): Way<R> { const H = this.H, { E, T, K } = H, { nose, eye, front, low, zs } = H.of(), S = H.place(u, n), sc = H.scene(n);
    if (u < 0 || u > 10.7) { // (first in line beside his children; and once on the way something moves)
      const w = u < 0 ? u + ON : 0, f = w - this.shy(n), out = (x: number, z: number, more: Partial<Way<R>> = {}): Way<R> => { const [a, b] = H.out(x, z, 0.25); return { x: a, z: b, face: 0, fast: 2.7, look: null, doing: 'stand', feel: { raise: 0.3, puff: 0.3 }, ...more }; }, what: V3 = [d.p.x + 1.2, 0.15, d.p.z + zs * 0.8];
      if (f > 0 && f < 0.4) return out(d.p.x, d.p.z, { look: what, leap: { key: n + 'w', far: 0.1, up: 0.15, back: 1 }, feel: { ear: -1, raise: 0.5, flag: -0.5 } });
      if (f >= 0.4 && f < 2.1) return out(E.p.x - 0.62, E.p.z + zs * 0.16, { fast: 2.9, look: f > 1.4 ? what : null, feel: { ear: f > 1.4 ? 0.4 : -1, crouch: 0.6, flag: -0.8, shiver: 0.6, raise: f > 1.4 ? 0.3 : -0.3 } });
      if (f >= 2.1 && f < 5) return out(E.p.x + 0.85, S.z + zs * (K && d.p.x < K.p.x + 0.25 ? 0.95 : 0.52) /* (round the outside of the little one) */, { fast: 3, look: f > 2.9 ? what : null, feel: PROUD, barks: [w - f + 3.4 - ON, w - f + 3.8 - ON] });
      return out(S.x + 0.62, S.z + zs * 0.46, { look: (this.H.seed + w) % 5 < 1.2 ? [E.p.x, E.L * 0.9, E.p.z] : null }); }
    if (sc === 'nose') { const p: P2 = [(low ? low[0] : front) + this.nosed(d) + 0.42, low ? low[2] : 0.12]; const [x, z] = H.spot('n', p[0], p[1], 0.2); if (u >= NOSED) return this.shies(d, u - NOSED, NOSED, n + 'n', [x, z], [nose[0], 0, nose[2]], low && u < 7 ? low : eye); return { x, z, face: Math.PI, fast: 2.4, look: u > 3.9 && low ? low : eye, side: 1, doing: 'plant', barks: [1.9, 2.35, 3.2], feel: u > 4 ? { ear: -0.7 * sm(4.3, 4.9, u), reach: -0.7 * sm(4.1, 4.8, u), raise: 0.3, crouch: 0.3, shiver: 0.8 } : u > 1.4 ? { ...PROUD, paw: 0.8, shiver: 0.35 } : PROUD }; }
    if (sc === 'hunt') return this.hunts(d, u, n);
    if (sc === 'held') { const [x, z] = H.spot('h', front + 1.15, 0.12, 0.8); return { x, z, face: [nose[0], nose[2]], fast: 2.2, look: nose, doing: u > 1.4 ? 'sit' : 'stand', snug: true, feel: { ear: 1, reach: 0.6, shiver: 1 } }; }
    const side = sc === 'beside' || sc === 'howbig' || sc === 'footprint', p: P2 = [...this.stands(n)], at: V3 = side ? [p[0] - 0.15, 0, 0] : [nose[0], 0, nose[2]], what = this.mood(n), late = u < 3.3 && [E, T, K].some(q => q && q.far > 0.4); if (late) p[1] += zs * 0.6;   // (out of their way while they come up)
    if (what === 'stare') { const [x, z] = H.spot('st', front + 1.2, nose[2] + 0.75, 0.9); return { x, z, face: [nose[0], nose[2]], fast: 2.2, look: nose, doing: u > 4 ? 'sit' : 'stand', feel: { ear: 1, reach: 0.6, shiver: 1 } }; }
    if (what === 'lean' && u >= 9.2 && u < 10.3 && Math.hypot(d.p.x - E.p.x, d.p.z - E.p.z) < 0.7) return { x: E.p.x + (d.p.x - E.p.x) * 1.6, z: E.p.z + (d.p.z - E.p.z) * 1.6, face: E.p.h, fast: 1.2, doing: 'stand', look: null, feel: { raise: 0.3 } };   // (she goes first)
    if (what === 'lean' && u > 1.4 && u < 9.2 && E.far < 0.4) { const c = Math.cos(E.p.h), s = Math.sin(E.p.h), k = K && (K.p.x - E.p.x) * -s + (K.p.z - E.p.z) * c > 0.05 ? -1 : 1; return { x: E.p.x - s * 0.2 * k - c * 0.13, z: E.p.z + c * 0.2 * k - s * 0.13, face: E.p.h, fast: 1.2, doing: u > 2.6 ? 'lean' : 'stand', side: -k, snug: true, look: null, feel: { lid: 0.6 * sm(3.6, 4.6, u) } }; }
    if (what === 'curl' && K && u > 2.4 && K.far < 0.4) { const c = Math.cos(K.p.h), s = Math.sin(K.p.h), k = (E.p.x - K.p.x) * -s + (E.p.z - K.p.z) * c > 0 ? -1 : 1, face = K.p.h + 0.25 * k, round = this.down(d) || Math.abs(Math.atan2(Math.sin(face - d.p.h), Math.cos(face - d.p.h))) < 0.5 /* (first round, and then down) */; return { x: K.p.x - s * 0.22 * k - c * 0.03, z: K.p.z + c * 0.22 * k - s * 0.03, face, fast: 1.2, doing: u > 3.4 && round ? 'lie' : 'stand', snug: true, look: null, feel: { lid: sm(4.6, 5.6, u), ear: -0.2 } }; }
    void T; if (what === 'brave' && u >= SHY_STOP) return this.shies(d, u - SHY_STOP, SHY_STOP, n + 's', p, at, eye); return { x: p[0], z: p[1], face: [at[0], at[2]], fast: 2.6, look: eye, side: 1, doing: 'plant', feel: PROUD }; }
  /** where the very small thing is, and the way he comes at it: away from us, so that when he digs there is only his rear to be seen */
  private den(): { x: number; z: number; c: number; s: number } { const { front } = this.H.of(), [x, z] = this.H.spot('den', front + 2.55, 0.05, 0.9), a = -Math.PI / 2 + 0.5; return { x, z, c: Math.cos(a), s: Math.sin(a) }; }
  /** a dead leaf, or whatever it was: where it is at a moment of the scene; it stirs; and at the pounce it is off. null: gone, or nothing there. It has always got away */
  thing(u: number, n: number): { x: number; y: number; z: number; h: number; r: number } | null { const H = this.H; if (H.scene(n) !== 'hunt' || u < 0 || u > POUNCE + 1.7 || !H.dogs.length) return null; const R = this.den(), stir = during(u, 0.5, 0.95, 0.1) + during(u, 1.6, 2.1, 0.1) + during(u, 3.3, 3.7, 0.1), s = Math.max(0, u - POUNCE + 0.04), run = 2.3 * s * (1 - 0.18 * s); return { x: R.x + 0.03 * stir * Math.sin(u * 31) + 0.9 * run, y: 0.012 + 0.03 * stir * Math.abs(Math.sin(u * 23)) + (s > 0 ? 0.07 * Math.abs(Math.sin(s * 11)) : 0), z: R.z + 0.02 * stir * Math.sin(u * 27 + 1) - 0.42 * run, h: 0.6 + 0.5 * stir * Math.sin(u * 19) + 7 * s, r: 0.055 * (1 - sm(1.2, 1.7, s)) }; }
  private hunts(d: M, u: number, n: number): Way<R> { const H = this.H, R = this.den(), tip = this.nosed(d), to = (back: number): P2 => [R.x - R.c * (tip + back), R.z - R.s * (tip + back)], face: P2 = [R.x + R.c, R.z + R.s], look: V3 = [R.x, 0.02, R.z], way = (p: P2, more: Partial<Way<R>>): Way<R> => ({ x: p[0], z: p[1], face, look, doing: 'stand', fast: 2.4, ...more }), s = u - POUNCE;
    if (u < 1.0) return way(to(0.95), { feel: { ear: 0.8, raise: 0.2 } });
    if (u < 2.6) return way(to(0.95), { feel: { ear: 1, reach: 0.5, raise: 0.25, shiver: 0.9, tip: 0.45 * during(u, 1.4, 2.4, 0.2) } });   // (another dog)
    if (s < 0) return way(to(0.33), { fast: u > 4.1 ? 0.05 : 0.45, feel: { ear: 1, reach: 0.7, crouch: 0.95, nod: 0.25, flag: 0.3, shiver: u > 4.1 ? 1 : 0.25 } });   // (the stalk of a cat)
    if (s < 1.5) return way([d.p.x, d.p.z], { face: d.p.h, doing: s > 0.5 ? 'shake' : 'stand', leap: { key: n + 'h', on: true, far: 0.3, up: 0.2 }, feel: s < 0.35 ? { ear: 0.6, raise: 0.5, reach: 0.4 } : { low: 0.75, ear: 0.2, crouch: 0.3 } });
    if (s < 3.5) return way([d.p.x, d.p.z], { face: d.p.h, doing: 'stand', feel: { low: 1, dig: 1, crouch: 0.25, nod: 0.3, flag: 0.5, ear: 0.4 } });
    if (s < 4.5) return way([d.p.x, d.p.z], { face: d.p.h, doing: 'sneeze' });
    const [x, z] = H.spot('back', H.of().front + 1.9, 0.75, 0.3); return { x, z, face: [H.E.p.x, H.E.p.z], fast: 1.9, look: [H.E.p.x, H.E.L * 0.9, H.E.p.z], doing: 'plant', side: 1, feel: PROUD }; }
  /** when its head comes down to smell him, and goes up again: what second of a plain hello that is */
  nosing(u: number) { return u < 4.7 ? Math.min(3.25, 0.8 + (u - 3.3) * 1.75) : u < 5.4 ? 3.25 : 8.3 + (u - 5.4) * 1.7; }

  // ── what the children do about it ──
  /** in a scene of a dog's own; null in any other. (`u` 6 and 3.6 are asked for by the camera, for a dog too: from where to where he will be) */
  play(m: M, u: number, n: number): Way<R> | null { const H = this.H, sc = H.scene(n) as DogScene, { E, T, K } = H, { front, eye } = H.of(), sho = m.b.person?.sho[1] ?? 0, solo = E === T, go = (p: P2, face: number | P2, more: Partial<Way<R>> = {}): Way<R> => ({ x: p[0], z: p[1], face, doing: sc, fast: 1.7, look: eye, ...more }), at = (q: M, y = 0.86): V3 => [q.p.x, q.L * y, q.p.z];
    if (m.dog) { const [a, b] = this.lane(n), q = sc === 'aloof' ? [this.stage().x + (u > 5 ? 2.15 : 1.4), this.stage().z + 0.4] as P2 : sc === 'tired' ? u > 5 ? a : b : sc === 'ball' ? [this.stage().x + (u > 5 ? 1.9 : 1.2), this.stage().z + 0.2] as P2 : sc === 'hunt' ? [this.den().x + (u > 5 ? 0.5 : -0.2), this.den().z] as P2 : a; return go(q, 0); }
    if (!DOG_SCENES.includes(sc)) return null; const D = H.dogs[0], x0 = front + 1.15, dog: V3 = [D.p.x + Math.cos(D.p.h) * D.L * 0.5, D.L * 0.55, D.p.z + Math.sin(D.p.h) * D.L * 0.5];
    if (sc === 'aloof') { const A = this.stage(), gave = u > GIVE;
      if (m === T) { const sly = u > HOP1 + 1.5 && u < HOP2 + 0.15, was = u >= HOP2 + 0.15, s = during(u, HOP1 + 1.7, HOP2 + 0.5, 0.4), p: P2 = sly ? H.out(D.p.x - Math.cos(D.p.h) * 0.62 - 0.1, D.p.z - Math.sin(D.p.h) * 0.62, 0.25) : [A.x, A.z]; return go(was ? [m.p.x, m.p.z] : p, gave ? [eye[0], eye[2]] : sly || was ? [D.p.x, D.p.z] : 0, { fast: sly ? 0.75 : 2.4, look: gave ? u > 9.4 && u < 10.2 && !solo ? at(E) : eye : dog, R: H.own('try', sly || was ? [0.42, 0.44, 0.06] : [0.4, 0.42, 0.05], [1, -0.1, 0]), ch: { kR: gave ? 0 : Math.max(during(u, 1.2, HOP1 + 1.2, 0.5), s), lie: 0.85 * during(u, 1.1, HOP1 + 1.4, 0.6), stoop: 0.3 * s, squat: 0.25 * s, laugh: 0.8 * during(u, HOP1 + 0.4, HOP1 + 1.6, 0.3) + 0.8 * during(u, HOP2 + 0.4, GIVE - 0.1, 0.3) } }); }
      if (m === E) return go(H.spot('e', A.x - 0.42, A.z - 0.42, 0.2), [A.x + 1.2, A.z], { hold: !!K && u < 5, look: u > 2 && u < 3.4 || u > 8.6 && u < 9.8 ? at(T) : gave ? eye : dog, ch: { laugh: during(u, HOP1 + 0.5, HOP1 + 1.8) } });   // (she knows better: her hand hangs)
      return go(H.spot('k', A.x - 0.22, A.z + 0.42, 0.18), gave ? [eye[0], eye[2]] : [A.x + 1.4, A.z + 0.2], { fast: 1.4, look: gave ? eye : dog, R: H.own('whole', [0.36, sho + 0.03, 0.08], [1, 0.1, 0]), ch: { kR: during(u, 4.6, GIVE + 0.1, 0.4), wide: 0.6, cant: 0.12 * during(u, 5, 7.6), laugh: during(u, HOP2 + 0.3, GIVE) } }); }
    if (sc === 'ball') { const A = this.stage(), joy = during(u, SNATCH + 0.4, SNATCH + 2);
      if (m === T) { const k = during(u, 3.7, SNATCH + 0.7, 0.6); return go([A.x, A.z], 0, { fast: 2.4, look: u > 7.4 && u < 8.2 && !solo ? at(E) : u > 3.4 && u < SNATCH + 0.2 ? [A.x + 0.5, 0.05, A.z] : dog, R: H.own('ball', [0.3, 0.12, 0.05], [1, -0.4, 0]), ch: { kR: during(u, 3.9, SNATCH + 0.6, 0.6), squat: 0.8 * k, stoop: 0.3 * k, laugh: 0.9 * joy } }); }
      if (m === E) return go(H.spot('e', A.x - 0.42, A.z - 0.42, 0.2), [A.x + 1.2, A.z], { hold: !!K && u < 5, look: u > 2 && u < 3.2 || u > SNATCH + 0.6 && u < SNATCH + 1.4 || u > 8.8 && u < 9.8 ? at(T) : dog, ch: { laugh: 0.8 * joy } });
      return go(H.spot('k', A.x - 0.22, A.z + 0.42, 0.18), [A.x + 1.4, A.z + 0.2], { fast: 1.4, look: u > 7 && u < 7.8 ? at(T, 0.7) : dog, ch: { wide: 0.6, squat: 0.35 * during(u, 3.8, SNATCH + 0.4, 0.6), cant: 0.1 * during(u, 8.4, 10), laugh: joy } }); }
    if (sc === 'tired') { const S = 1.2; // (they watch him go up and down. It is the little one who gets tired)
      if (m === E) return go(H.spot('e', x0 + (solo ? 0.7 : 1.05), 0.05, 0.2), Math.PI / 2, { look: K && u > 6.8 && u < 7.8 ? at(K, 0.6) : !solo && u > 9 ? at(T) : dog, hold: false, ch: { stoop: 0.04 } });
      if (m === T) return go(H.spot('t', x0 + 0.35, 0.12, 0.2), Math.PI / 2, { look: u > 7.9 && u < 8.7 && K ? at(K, 0.6) : dog, R: H.knees(m, 1), L: H.knees(m, -1), ch: { sit: sm(S, S + 0.45, u) * (1 - sm(9.4, 10.1, u)), squat: 0.7 * during(u, S - 0.45, S + 0.3, 0.4, 0.3) + 0.8 * during(u, 9.2, 10.3, 0.4), kR: during(u, S + 0.6, 9.2, 0.5), kL: during(u, S + 0.7, 9.2, 0.5), stoop: 0.18 * during(u, 3, 9, 0.8) } });
      const nap = sm(4.4, 8, u) * (1 - sm(9.2, 9.5, u)); return go(H.spot('k', x0 + (solo ? 0.25 : 0.72), 0.3, 0.18), Math.PI / 2, { fast: 1.4, look: u < 5.6 ? dog : u > 9.5 ? at(E) : null, ch: { sit: sm(3, 3.35, u) * (1 - sm(9.3, 10, u)), squat: 0.6 * during(u, 2.6, 3.3, 0.35, 0.3) + 0.8 * during(u, 9.1, 10.2, 0.4), legs: 0.9 * sm(3.1, 3.5, u) * (1 - sm(8.8, 9.2, u)), wide: 0.8, lid: 1.05 * nap, stoop: 0.22 * nap, cant: 0.16 * nap } }); }
    const row = (k: string, dx: number, z: number): P2 => H.spot(k, x0 + dx, z, 0.22), chest = (): R => H.onto(D, 's' + D.b.neck, [D.b.spine[D.b.neck][0] + 0.05, D.b.spine[D.b.neck][1] - D.b.spine[D.b.neck][2] * 0.6, 0]);
    if (sc === 'nose') { const { low } = H.of(), x1 = (low ? low[0] : front) + this.nosed(D) + 0.42, z1 = low ? low[2] : 0.12, brave = u > 8.2, a: P2 = [eye[0], z1];
      if (m === E) return go(H.spot('e', x1 + 0.98, z1 - 0.12, 0.2), a, { hold: !!K, look: u > NOSED && u < 7.2 ? dog : u > 1.6 && u < 3 || brave ? dog : eye, ch: { laugh: 0.8 * during(u, 5.6, 7.2), stoop: 0.08 * during(u, 5.2, 7.4) } });
      if (m === K) return go(H.spot('k', x1 + 1.12, z1 - 0.6, 0.18), a, { fast: 1.4, hold: true, look: u > 2 && u < 3.6 || u > 5.2 && u < 7 || brave ? dog : eye, ch: { wide: 0.6, laugh: during(u, 6, 7.6), cant: -0.1 * during(u, 4, 5.4) } });
      return go(H.spot('t', x1 + 0.62, z1 - 0.6, 0.2), a, { look: u > 1.8 && u < 3.4 || u > NOSED && u < 7 || brave ? dog : eye, R: H.knees(m, 1), L: H.knees(m, -1), ch: { stoop: 0.42 * during(u, 2, 8.6, 0.7), squat: 0.16 * during(u, 2, 8.6, 0.7), kR: during(u, 2.4, 8.2, 0.5), kL: during(u, 2.5, 8.3, 0.5), laugh: 0.9 * during(u, 5.4, 7.4) } }); }
    if (sc === 'hunt') { const R = this.den(), to: P2 = [R.x, R.z], see: V3 = u < POUNCE - 0.6 ? u > 1.2 && u < 2.4 ? dog : [R.x, 0, R.z] : dog, joy = 0.9 * during(u, POUNCE + 0.7, POUNCE + 2.4);
      if (m === E) return go(row('e', 0.1, -0.12), to, { hold: !!K, look: u > 8 && u < 9 && K ? at(K) : see, ch: { laugh: during(u, 6.4, 8.4), stoop: 0.05 } });
      if (m === K) return go(row('k', 0.14, 0.34), to, { fast: 1.4, hold: true, look: see, ch: { wide: 0.6, laugh: joy, cant: 0.1 * during(u, 6, 8) } });
      return go(row('t', 0.62, 0.02), to, { look: see, R: H.knees(m, 1), L: H.knees(m, -1), ch: { squat: 0.75 * during(u, 1.2, 8.8, 0.7), stoop: 0.25 * during(u, 1.2, 8.8, 0.7), kR: during(u, 1.9, 8.4, 0.5), kL: during(u, 2, 8.5, 0.5), laugh: joy } }); }
    const by = H.spot('h', front + 1.15, 0.12, 0.8), { nose } = H.of(), it: P2 = [nose[0], nose[2]];   // (held: a hand on his chest)
    if (m === T) return go([by[0] + 0.16, by[1] - 0.33], it, { look: u > 3 && u < 4.6 || u > 7 && u < 8 ? dog : nose, L: chest(), ch: { lie: 0.9 * during(u, 1.3, 9.2, 0.8), kL: during(u, 2.5, 8.8, 0.6), stoop: 0.08 } });
    if (m === E) return go(H.spot('e', by[0] + 0.75, by[1] - 0.2, 0.2), it, { hold: !!K, look: u > 5 && u < 6.4 ? dog : nose }); return go(H.spot('k', by[0] + 0.78, by[1] + 0.24, 0.18), it, { fast: 1.4, hold: true, look: u > 4 && u < 5.6 ? dog : nose, ch: { wide: 0.6, stoop: 0.1 * during(u, 3, 8) } }); }
  /** and small things of theirs, wherever they are: on the way, with him right behind, the middle one lets a hand hang back, and does not look */
  answer(m: M, u: number, n: number, a: Way<R>): Way<R> { const H = this.H, w = u < 0 ? u + ON : -1, S = H.dogs.find(d => d.dog === 'stuart'), pet = S && m === H.K && this.mood(n) === 'curl' && u > 4.8 && u < 9.4 && dist(S.p, m.p.x, m.p.z) < 0.45 && Math.abs(S.p.z - m.p.z) + Math.abs(S.p.x - m.p.x) > 0.1; if (pet && H.scene(n) === 'looking') { const b = S.b, i = b.neck - 1, right = (S.p.x - m.p.x) * -Math.sin(m.p.h) + (S.p.z - m.p.z) * Math.cos(m.p.h) > 0, hand = H.onto(S, 's' + i, [b.spine[i][0], b.spine[i][1] + b.spine[i][2], 0]); return { ...a, [right ? 'R' : 'L']: hand, look: u > 6 && u < 7.4 ? [S.p.x, 0.1, S.p.z] : a.look, ch: { ...a.ch, [right ? 'kR' : 'kL']: during(u, 5, 9, 0.5) } }; }   /* (for as long as they like, his eyes shut) */ if (H.of().person || a.R || a.ch?.kR) return a; if (H.dogs.some(d => d.dog === 'declan') && m === H.T && !(m === H.E && H.K) && ((n % 3) + 3) % 3 === 1 && w > 4 && w < 6.6) return { ...a, R: H.own('back', [-0.14, 0.43, 0.24], [-0.5, -0.8, 0.2]), ch: { ...a.ch, kR: during(w, 4, 6.4, 0.5) } }; return a; }

  // ── his body ──
  /** one step of the clock: what he feels comes and goes; and if he is in the air he is carried on: true */
  step(d: Dog & M, a: Way<R>, dt: number, va: number, walked: number, u: number): boolean { const S = this.state(d), F = S.feel, to = a.feel || {}, H = this.H; for (const k of new Set([...Object.keys(F), ...Object.keys(to)])) F[k] = (F[k] ?? 0) + ((to[k as Move] ?? 0) - (F[k] ?? 0)) * (1 - Math.exp(-dt / (k === 'ear' ? 0.06 : k === 'lid' ? 0.35 : 0.13)));
    void u; S.close += ((a.snug ? 1 : 0) - S.close) * (1 - Math.exp(-dt / (a.snug ? 0.3 : 0.9))); S.low = a.doing === 'sit' || a.doing === 'lie' || a.seat ? S.low || d.v < 0.1 && d.far < 0.3 ? 0.5 : 0 : Math.max(0, S.low - dt); const q = a.leap; if (q && S.done !== q.key && !S.leap) { S.done = q.key; const T = 2 * Math.sqrt(2 * q.up / 9.8), h = d.p.h; let best = -1e9, at: P2 = [0, 0];
      // (to whichever side takes him further from the hand, and is clear)
      for (const s of q.on ? [0] : [1, -1]) for (const k of [1, 0.6, 0.25]) { const c = q.on ? h : h + s * mix(Math.PI / 2, Math.PI, q.back ?? 0), x = d.p.x + Math.cos(c) * q.far * k, z = d.p.z + Math.sin(c) * q.far * k, ok = H.clear(x, z) > 0.3 && H.clear(x + Math.cos(h) * d.L * 0.5, z + Math.sin(h) * d.L * 0.5) > 0.12, free = Math.min(...[H.E, H.T, ...(H.K ? [H.K] : [])].map(o => dist(o.p, x, z))), v = (ok ? 0 : -5) + (free < 0.55 ? -2 : 0) + k + (q.away ? Math.hypot(x - q.away[0], z - q.away[1]) : 0) + 0.4 * z /* (towards us, if it is all one) */; if (v > best) { best = v; at = [x - d.p.x, z - d.p.z]; } }
      S.leap = { t: 0, T, vx: at[0] / T, vz: at[1] / T, up: q.up, w: q.to ? cl(wrap(Math.atan2(q.to[1] - d.p.z - at[1], q.to[0] - d.p.x - at[0]) - h) / T, -4, 4) : 0 }; }
    const l = S.leap; if (!l) return false; l.t += dt; const k = cl(l.t / l.T), p = d.p; p.x += (l.vx - va) * dt; p.z += l.vz * dt; p.h = wrap(p.h + l.w * dt); d.lift = l.up * 4 * k * (1 - k); d.v = d.w = 0; d.still = 0; d.m.air(walked + p.x, p.z, p.h, dt); if (k >= 1) { S.leap = null; d.lift = 0; } return true; }
  /** is he in the air? */
  up(d: One) { return !!this.S.get(d.id)?.leap; }
  /** how long ago he began to bark, seconds; -1: he is not barking */
  barking(a: Way<R>, u: number) { for (const b of a.barks || []) if (u >= b - 0.24 && u < b + 0.5) return u - b + 0.24; return -1; }
  private told = { n: -99, scene: 0, visit: 0 };
  /** does a bark begin between these two moments of a stop, and is it one of the few that are heard? */
  heard(d: One & { act: { barks?: number[] } }, n: number, u0: number, u1: number) { if (!(u1 > u0) || u1 - u0 > 0.4 || !(d.act.barks || []).some(b => b - 0.12 > u0 && b - 0.12 <= u1)) return false; const S = this.told; if (S.n !== n) { S.n = n; S.scene = 0; } if (S.scene >= HEARD.scene || S.visit >= HEARD.visit) return false; S.scene++; S.visit++; return true; }
  /** all that shows on him, over what he does */
  over(d: One & M, a: Way<R>, t: number, u: number, q: Partial<Now>): Partial<Now> { const F = this.state(d).feel, id = d.dog!, still = this.H.still, moves: Pose = { ...q.moves }, o: Partial<Now> = { ...q, moves }, add = (k: Move, v: number) => { if (v) moves[k] = cl((moves[k] ?? 0) + v, -1, 1); }; for (const k of Object.keys(F)) if (k !== 'low' && k !== 'shiver' && k !== 'dig' && k !== 'gape' && k !== 'lid') add(k as Move, F[k]); if (F.gape) o.gape = Math.max(o.gape ?? 0, F.gape); if (F.lid) o.lid = Math.max(o.lid ?? 0, F.lid); if (F.low > 0.02) o.bow = Math.max(o.bow ?? 0, F.low);
    const tr = still ? 0 : F.shiver ?? 0; if (tr > 0.02) { add('tip', 0.05 * tr * Math.sin(t * TAU * 8.1)); add('ear', 0.12 * tr * Math.sin(t * TAU * 6.7)); add('paw', 0.07 * tr * Math.sin(t * TAU * 7.3) * Math.sign(moves.paw || 1)); add('tail', 0.1 * tr * Math.sin(t * TAU * 9)); }
    if ((F.dig ?? 0) > 0.05) { const f = [0, 1, 2, 3].map(i => q.lift?.[i] ?? 0); for (const i of [2, 3]) f[i] += 0.075 * F.dig * Math.max(0, Math.sin(still ? 1.2 : t * TAU * 3.6 + (i - 2) * Math.PI)); o.lift = f; }
    if (a.ball) { o.ball = a.ball === true || BALL_AT; if (a.ball === true) o.gape = 0.42; }
    const s = this.barking(a, u); if (s >= 0) { if (still) { o.gape = Math.max(o.gape ?? 0, 0.8); add('raise', 0.5); add('ear', -0.3); } else return doDog(id, 'bark' as DogDoing, s / 0.9, t, o); } return o; }

  // ── the words ──
  /** the line under the picture, while it is about the dog; null: about the children, as it would be without him. `m`: what the middle one is called; `it`: what the animal is */
  line(u: number, n: number, e: string, m: string, k: string, it: string): string | null { const H = this.H, D = H.dogs[0]?.dog, sc = H.scene(n), w = u < 0 ? u + ON : -1, Cap = (s: string) => s[0].toUpperCase() + s.slice(1); if (!D || H.of().person && D !== 'declan') return null;
    if (D === 'declan') { const more = this.before(n), tired = (i: number) => TIRED[Math.min(TIRED.length - 1, i)], way = ((n % 3) + 3) % 3;
      if (w >= 0) return way === 0 ? w > 7 && w < 9 ? 'Declan is barking at a leaf.' : w > 9.6 ? 'Declan is barking at nothing at all.' : null : way === 1 ? w > 3.4 && w < 5.6 ? 'Declan is right behind them. Nobody is trying to pet him.' : w >= 5.6 && w < 7.6 ? 'Somebody was trying to pet him.' : null : w > 2 && w < 6 ? tired(Math.max(1, more)) : null;
      if (sc === 'aloof') return u < 0.6 || u > 10.6 ? null : u < 2.2 ? Cap(m) + ' holds out a hand to Declan.' : u < HOP1 ? 'He is thinking about it.' : u < HOP2 ? 'Declan will not be petted.' : u < GIVE + 0.6 ? 'He would like you to keep trying.' : 'Now that they have stopped, he is right behind them.';
      if (sc === 'ball') return u < 0.6 || u > 10.6 ? null : u < 1.9 ? 'Declan has found a ball.' : u < 3.5 ? 'He is bringing it to ' + m + '.' : u < SNATCH + 0.1 ? 'He has put it down. It is for ' + m + '.' : u < 7 ? 'It is not for ' + m + '.' : u < 8.7 ? 'He would like it thrown. He would also like to keep it.' : 'Now it is quite safe.';
      if (sc === 'tired') return u < 0.6 || u > 10.6 ? null : tired(u < 3.2 ? Math.min(more, 1) : u < 5.8 ? 2 : u < 8.4 ? 4 : 5);
      if (this.turn(n) === 'near') return u > 5.4 && u < 9.8 ? 'Declan happens to be lying quite near them.' : null;
      return u > 8 && u < 10.6 ? tired(more) : null; }
    if (w >= 0) { const f = w - this.shy(n); return f > 0.1 && f < 2.2 ? FRIGHTS[((n % 4) + 4) % 4] : f > 2.7 && f < 4.8 ? 'Stuart has dealt with it.' : null; } if (u < 0.6 || u > 10.6) return null; const low = H.of().low;
    if (sc === 'nose') return u < 1.6 ? 'Stuart would like a word with ' + it + '.' : u < 3.6 ? 'Stuart is telling it who is in charge.' : u < NOSED + 0.1 ? low ? 'It comes down to see who that is.' : 'It has not noticed.' : u < 7.1 ? 'Stuart has something to see to behind ' + e + '.' : u < 9 ? 'Then he remembers who he is.' : 'Stuart has told ' + it + ' who is in charge.';
    if (sc === 'hunt') return u < 2.6 ? 'Something very small has moved.' : u < POUNCE ? 'Stuart is another dog now.' : u < 6.1 ? 'It has got away.' : u < 8.1 ? 'Stuart knows that it is down there.' : u < 9.2 ? 'It is not down there.' : 'Stuart did very well.';
    if (sc === 'held') return u < 3 ? 'It is about as big as Stuart.' : u < 6.4 ? 'He would very much like to, and he does not.' : 'A hand on his chest helps.';
    const what = this.mood(n); return what === 'brave' ? u > SHY_STOP + 0.1 && u < SHY_STOP + 2.2 ? FRIGHTS[(n + 1) % 4] : u > 7.6 ? 'Stuart has told ' + it + ' who is in charge.' : null : what === 'lean' ? u > 5 && u < 8 ? 'Stuart leans on ' + e + ', who belongs to him.' : null : what === 'curl' ? u > 6 && u < 9 ? 'Stuart has shut his eyes. ' + Cap(k) + ' may stay.' : null : what === 'stare' && u > 5.5 && u < 9 ? 'Stuart would very much like to, and he does not.' : null; } }
