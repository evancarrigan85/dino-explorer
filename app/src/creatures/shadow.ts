// The three children's ways with each other (docs/PARTY.md, “How they are with each other”). The little one is the middle one's shadow: his eyes go to him before they go to the animal, and whatever the middle one does he does
// too, half a second late and not quite right. The middle one plays along, with a little eye-roll first. The big one is motherly, and then the fun takes over; and she and the middle one tease each other, both ways and evenly.
//
// Three small scenes of their own (chase, copy, tease), which come between the scenes with the animal, and a layer over all the others (`over`): glances, copies on the way, a laugh caught from another's face. party.ts asks here
// for what each is about, as it asks its own scenes, and does the walking, the hands and the bodies as for those. What is quicker than a spring can follow (a hop, a breath, an eye that goes round) is laid on the body itself (`body`).
// Everything comes from the number of the visit (how often the round of scenes has been played, and which animal it is) and from the clock. Nobody is ever hurt, pushed or left out; it is never near the animal's feet.
import type { Act, Chan, Errand, Member, SceneId } from './party';
import type { Extra, Friend } from './friend';
import type { V3 } from './body/sculpt';
import type { Now } from './body/pose';

type At = [number, number];
/** what is used of the party (party.ts) */
interface Host {
  cast: Member[]; E: Member; T: Member; K?: Member; D?: Member; seed: number; still: boolean; wet: boolean; stop: number; clock: number; join: { y: number }; order: SceneId[]; rest: { eye: V3; back: number }; F: Friend; eats: boolean;
  sceneAt(n: number): SceneId; place(): { x: number; z: number }; shift(n: number): number; field(kind: 'rest' | 'meet' | 'walk'): { at(x: number, z: number): number }; tell(u: number): Extra['moves'];
  own(key: string, p: V3 | ((t: number) => V3), dir?: V3): Errand; onto(m: Member, bone: string, p: V3, dir?: V3): Errand; knees(m: Member, side: 1 | -1): Errand; shoulder(m: Member, side: 1 | -1): Errand; ground(x: number, z: number): Errand;
}
export type Ours = 'chase' | 'copy' | 'tease'; export const isOurs = (s: SceneId): s is Ours => s === 'chase' || s === 'copy' || s === 'tease';
/** what the middle one may do for the little one to copy */
export type Trick = 'hop' | 'hips' | 'wings' | 'tip' | 'stamp' | 'crouch'; const TRICKS: Trick[] = ['hop', 'wings', 'hips', 'stamp', 'tip', 'crouch'];
/** how they tease: walks (he walks behind her, doing her walk), tug (he tugs her sleeve and runs); tap (she taps his far shoulder and looks the other way), hold (she holds him off at arm's length). His and hers by turns */
export type Tease = 'walks' | 'hold' | 'tug' | 'tap'; const TEASES: Tease[] = ['walks', 'hold', 'tug', 'tap']; const HIS: Tease[] = ['walks', 'tug'];
/** somebody at a trick: which, how long since they began, how long it lasts; and whether it is the first time, a copy, or done again: bigger and sillier, or slower */
interface Doing { trick: Trick; q: number; long: number; how: 'first' | 'copy' | 'silly' | 'slow' }

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a: number, b: number, u: number) => a + (b - a) * u, wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const during = (u: number, a: number, b: number, s = 0.45, z = s) => sm(a, a + s, u) * (1 - sm(b - z, b, u)), arc = (u: number, a: number, b: number) => u > a && u < b ? 4 * (u - a) * (b - u) / (b - a) ** 2 : 0;

/** seconds into the stop. The copying: he does it (`first`); the little one does it `LATE` after; he feels it, and rolls his eyes; he does it again; and goes down to the little one's height */
const LATE = 0.7, FIRST_AT = 1.5, ROLL = 3.95, ROLLS = 0.85, AGAIN = 5.0, DOWN = 7.4, JOINS = 6.2;
/** the chase: off; caught; it gets to the big one; she is in it; she is caught; they hop; they fall in a heap; she remembers; she holds out her hand */
export const FUN = { off: 0.9, caught: 3.9, gets: 2.4, in: 4.8, held: 6.6, hop: 8.4, heap: 9.3, back: 10.7, hand: 12.4 };

export class Shadow {
  constructor(private P: Host) {}
  private spots = new Map<string, At>(); private been = new Map<string, At>(); private laughed: [number, number][] = [];

  // ── which, and when ──
  private get pair() { const { K, T, wet } = this.P; return !wet && !!K && T.id === 'middle'; }
  private get teasers() { const { E, T, wet } = this.P; return !wet && E.id === 'big' && T.id === 'middle'; }
  /** the scenes with the animal, and theirs between them: the first two are always with the animal */
  among(L: SceneId[]): SceneId[] { /* (for people who ask for less motion there is one picture, and with some animals it is one of these) */ if (this.P.still) { const k = Math.floor(this.P.seed * 5) % 5; return this.pair && k < 2 ? [L[0], k ? 'chase' : 'copy', ...L.slice(1)] : this.teasers && k === 2 ? [L[0], 'tease', ...L.slice(1)] : L; } const own: SceneId[] = [...(this.pair ? Math.floor(this.P.seed) % 2 ? ['chase', 'copy'] as SceneId[] : ['copy', 'chase'] as SceneId[] : []), ...(this.teasers ? ['tease'] as SceneId[] : [])], out = L.slice(0, 2); for (let i = 2; i < L.length || own.length; i++) { const o = own.shift(); if (o) out.push(o); if (i < L.length) out.push(L[i]); } return out; }
  /** the number of the visit: how often the round has been played, begun at another place for each animal */
  visit(n = this.P.stop) { return Math.floor(this.P.seed * 7) + Math.floor(n / Math.max(1, this.P.order.length)); }
  /** does the big one join in? rather more often than not */
  fun(n = this.P.stop) { const v = this.visit(n) % 5; return this.teasers && this.pair && v !== 1 && v !== 3; }
  /** is she in the copying too, at the end of it? She has watched with folded arms; and then she does it as well */
  joins(n = this.P.stop) { return this.fun(n) && this.rolls(n) && !this.P.still; }
  /** does he roll his eyes before he plays along? not every time */
  rolls(n = this.P.stop) { return this.P.still || this.visit(n) % 3 !== 2; }
  /** has he got it from the big one? */
  handed(n = this.P.stop) { return this.teasers && this.visit(n) % 2 === 1; }
  trick(n = this.P.stop): Trick { return TRICKS[this.visit(n) % TRICKS.length]; }
  tease(n = this.P.stop): Tease { return TEASES[this.visit(n) % TEASES.length]; }
  /** for people who ask for less motion each of them comes as far as the moment that tells it, and stays there */
  private calm(u: number, n: number) { if (!this.P.still) return u; const sc = this.P.sceneAt(n); return sc === 'copy' ? Math.min(u, ROLL + 0.55 * ROLLS) : sc === 'chase' ? Math.min(u, FUN.caught + 0.5) : sc === 'tease' ? Math.min(u, { walks: 4.4, hold: 4.2, tug: 2.2, tap: 2.3 }[this.tease(n)]) : u; }
  /** who begins it */
  begins(n = this.P.stop) { return HIS.includes(this.tease(n)) ? 'middle' : 'big'; }
  span(m: Member): [number, number] | null { const { E, T, K } = this.P, sc = this.P.sceneAt(this.P.stop); if (!isOurs(sc)) return null; const z = sc === 'chase' ? 12.9 : 10.7; return [m === E ? -0.4 : m === T ? -0.35 : m === K ? -0.25 : 0, m === E ? z : m === K ? z + 0.05 : m === T ? z + 0.3 : z + 0.2]; }
  /** when each is at a trick, `u` seconds into the nth stop, or (below 0) on the way to it */
  at(m: Member, u: number, n: number): Doing | null { const { E, T, K } = this.P; if (!this.pair || m.dog) return null; const one = (from: number, long: number, trick: Trick, how: Doing['how']): Doing | null => u >= from && u < from + long ? { trick, q: u - from, long, how } : null;
    if (this.P.sceneAt(n) === 'copy' && u > -0.4) { const t = this.trick(n), h = this.handed(n), silly = this.rolls(n) ? 'silly' : 'slow', a = FIRST_AT; return m === E ? E !== T ? (h ? one(a - 0.95, 1.5, t, 'first') : null) || (this.joins(n) ? one(JOINS, 2.2, t, t === 'hop' ? 'first' : 'silly') /* (she has longer legs: her hop is high enough) */ : null) : null : m === T ? one(a, 1.5, t, 'first') || one(AGAIN, 2.0, t, silly) : m === K ? one(a + LATE, 1.5, t, 'copy') || one(AGAIN + LATE, 2.0, t, 'copy') : null; }
    // (on the way: once in each stretch of it)
    if (u < 0 && !this.P.still) { const w = u + 11.5, way = ((n % 3) + 3) % 3, a = [4.2, 5.4, 7.7][way], t: Trick = (['wings', 'hips', 'tip'] as Trick[])[(n + Math.floor(this.P.seed)) % 3] ?? 'wings'; if (m === E || E === T) return null; return m === T ? w >= a && w < a + 1.6 ? { trick: t, q: w - a, long: 1.6, how: 'first' } : null : w >= a + LATE && w < a + LATE + 1.5 ? { trick: t, q: w - a - LATE, long: 1.5, how: 'copy' } : null; }
    return null; }

  // ── where ──
  /** the open ground beside the animal where they play: well clear of its feet, on the side the picture is taken from, near its head */
  get yard(): At { const P = this.P, sc = P.sceneAt(P.stop), k = P.stop + sc; let q = this.spots.get(k); if (!q) { const G = P.field('meet'), S = P.place(), zs = P.F.plan!.zs, need = sc === 'chase' ? 2.05 : 1.15, x = S.x + P.shift(P.stop) + 0.3; let z = S.z; for (let i = 0; i < 80 && G.at(x, z) < need; i++) z += zs * 0.05; q = [x, z]; if (this.spots.size > 30) this.spots.clear(); this.spots.set(k, q); } return q; }
  /** where somebody was when this part of it began: there they stay */
  private stay(m: Member, key: string): At { const k = this.P.stop + key + m.id; let q = this.been.get(k); if (!q) { if (this.been.size > 60) this.been.clear(); this.been.set(k, q = [m.p.x, m.p.z]); } return q; }
  forget() { this.spots.clear(); this.been.clear(); this.laughed.length = 0; }
  /** what the picture closes in on */
  focus(n: number): { from: number; to: number; y: number; z: number; up: number; zn: number } | null { const P = this.P, sc = P.sceneAt(n); if (!isOurs(sc)) return null; const held = P.stop; P.stop = n; const [x, z] = this.yard; P.stop = held; const dog = P.D ? 0.35 : 0, w = sc === 'chase' ? [1.25, 1.25] : sc === 'copy' ? [0.95, 0.9 + dog] : [1.25, 1.1 + dog]; return { from: x - w[0], to: x + w[1], y: 0, z, up: 1.5, zn: z + (sc === 'chase' ? 0.8 : 0.3) }; }

  /** the copying: nearer while he feels it, rolls his eyes and gives in; and a little back again, for whoever else is in it */
  lean(u: number, n: number): { k: number; x: number; y: number; z: number; wide: number; high: number } | null { if (this.P.sceneAt(n) !== 'copy' || !this.pair) return null; const [x, z] = this.yard, back = sm(5.1, 6.5, u); return { k: during(u, 2.3, 9.6, 1.5, 1.8), x: x + mix(0.54 - this.arm(n), 0.02, back), y: mix(0.80, 0.78, back), z, wide: mix(0.68 + this.arm(n), 1.9, back), high: mix(1.34, 1.62, back) }; }

  // ── the layer over everything ──
  /** what they are about, with their eyes on each other: the little one's go to the middle one first */
  over(m: Member, u: number, n: number, a: Act): Act { const P = this.P, { E, T, K } = P; if (P.wet || m.dog) return a; const sc = P.sceneAt(n), at = (q: Member, y = 0.88): V3 => [q.p.x, q.p.y + q.L * y * (1 - 0.4 * q.ch.squat.y - 0.45 * q.ch.sit.y - 0.38 * q.ch.lie.y), q.p.z];
    if (m === T) { const L = this.laughed; if (!L.length || P.clock > L[L.length - 1][0] + 1e-6) L.push([P.clock, a.ch?.laugh ?? 0]); while (L.length > 80) L.shift(); }
    if (isOurs(sc) && u < (this.span(m)![0]) && u > -3) { const [x, z] = this.yard, S = P.place(), k = sm(-3, -0.8, u), g = this.play(m, this.span(m)![0]); void x; a = { ...a, x: mix(a.x, g.x, k), z: mix(a.z + (z - S.z) * sm(-3, -1, u) * (1 - k), g.z, k), fast: 2.6, hold: a.hold && u < -1.8 }; if (m === K) { const d = Math.hypot(a.x - T.p.x, a.z - T.p.z); if (d > 0.72 && Math.hypot(a.x - E.p.x, a.z - E.p.z) > 0.72) a = { ...a, x: T.p.x + (a.x - T.p.x) * 0.72 / d, z: T.p.z + (a.z - T.p.z) * 0.72 / d }; } /* (he is there first, but never far from them) */ }
    if (m === T && this.teasers && !K && !isOurs(sc) && u > 9.9 && u < 11) return { ...a, look: at(E) };   // (the two of them alone: is she off already? He looks to her)
    if (m === K && u < -7 && P.join.y < 0.3 && isOurs(P.sceneAt(n - 1)) && Math.hypot(E.p.x - K.p.x, E.p.z - K.p.z) > 0.4) a = { ...a, quick: true };   // (they are off, and he spins round after them)
    if (m === K && E !== T && u < -3 && E.far < 1 && Math.hypot(T.p.x - E.p.x, T.p.z - E.p.z) > 1.3) { const d = Math.hypot(a.x - E.p.x, a.z - E.p.z); if (d > 0.9) a = { ...a, x: E.p.x + (a.x - E.p.x) * 0.9 / d, z: E.p.z + (a.z - E.p.z) * 0.9 / d }; }   // (the middle one is off on his own round the animal: he waits near the big one till he is back)
    if (m === E && K && K !== E && u < -9 && isOurs(P.sceneAt(n - 1)) && P.join.y > 0.3) a = { ...a, fast: Math.min(a.fast ?? 1.6, 0.6 + K.v) };   // (hand in hand from the game: she draws him along, she does not pull)
    if (m === E && this.pair && sc === 'beside' && !P.F.plan!.snake && P.F.plan!.flankAt[2] < 1 && u > 0 && u < 9 && a.R?.skin !== undefined) a = { ...a, z: a.z + 0.05 * Math.sign(a.z) };   // (a hand's breadth further off: she leans in as she reaches for its side. Beside the greatest of them it is a leg, and she stands straight)
    if (!this.pair || isOurs(sc) && u >= this.span(m)![0]) return a;
    const d = this.at(m, u, n); if (d) a = this.with(a, m, d, false); if (m === K && u < 0 && a.hold && this.at(m, u + 0.4, n)) a = { ...a, hold: false };   /* (he needs both his hands for it) */
    if (m === K) { // (his eyes: to the middle one first; and when something happens, to see what he makes of it)
      const w = (P.clock + 1.3) % 6.4, walking = a.doing === 'walk' || a.doing === 'trot', to = Math.hypot(T.p.x - m.p.x, T.p.z - m.p.z) < 2.7 ? at(T) : at(E) /* (he is far ahead: then it is the big one beside him) */; if (u < 0 || walking) a.look = d ? at(T) : w < 2.9 ? to : w < 4.2 ? P.rest.eye : w < 5.3 && E !== T ? at(E) : w < 5.8 ? null : to;
      else if (u > 0.5 && u < 1.5 || u > 2.7 && u < 3.5 || u > 8.5 && u < 9.7) a.look = to;
      const back = this.laughed.find(q => q[0] >= P.clock - 0.55); if (back && back[1] > 0.05 && u > 0) a = { ...a, ch: { ...a.ch, laugh: Math.max(a.ch?.laugh ?? 0, 0.8 * back[1]) } }; }
    // (he looks to the big one first, to see whether she saw it; and at the little one, when he has been copied)
    if (m === T && E !== T && K) { const c = this.at(K, u, n); if (d) a.look = d.q > 0.9 ? at(E) : a.look; else if (c && c.q > 0.8) a.look = at(K); }
    return a; }
  /** a trick laid on whatever they are about */
  private with(a: Act, m: Member, d: Doing, whole: boolean): Act { const q = this.do(m, d); return { ...a, ...(q.R ? { R: q.R } : {}), ...(q.L ? { L: q.L } : {}), ch: { ...a.ch, ...(whole ? q.ch : { ...q.ch, squat: a.ch?.squat ?? 0 }) } }; }
  /** a trick, as each of them does it: the little one's hands do not quite find the place, and he leans into it with all of him */
  private do(m: Member, d: Doing): { R?: Errand; L?: Errand; ch: Partial<Record<Chan, number>> } { const P = this.P, p = m.b.person!, sh = p.sho[1], hip = m.b.hind.at[1], q = d.q, Z = d.long, K = d.how === 'copy', silly = d.how === 'silly', on = during(q, 0, Z, 0.25, 0.35), both = (key: string, f: (side: 1 | -1, t: number) => V3, dir?: (side: 1 | -1) => V3) => ({ R: P.own(key, t => f(1, t), dir?.(1)), L: P.own(key, t => f(-1, t), dir?.(-1)) }), hands = { kR: on, kL: on };
    switch (d.trick) {
      case 'hop': return { ...both('hop', side => [0.12, sh + (K || silly ? 0.2 : 0.02), side * (K ? 0.22 : 0.26)]), ch: { ...hands, wide: K ? 1 : 0.4, laugh: K ? sm(0.5, 0.8, q) * on : silly ? on : 0.3 * on } };
      case 'wings': return { ...both('wings', (side, t) => [0.03, sh + (K ? 0.05 * side + 0.02 : 0.01) + (silly ? 0.13 * Math.sin(t * 7.5) : 0), side * (m.b.person!.kid!.who === 'little' ? 0.31 : 0.35)], side => [0, 0.05, side]), ch: { ...hands, wide: 0.7, cant: on * (K ? 0.16 * Math.sin(q * 5) : silly ? 0.2 * Math.sin(q * 3.4) : 0.05), laugh: K || silly ? 0.7 * on : 0.2 * on } };
      case 'hips': return { ...both('hips', side => K ? [0.075, hip + 0.055, side * 0.075] : [0.012, hip + 0.065, side * 0.108], side => K ? [0.4, -0.2, -side] : [0.75, -0.25, -side * 0.6]), ch: { ...hands, wide: K ? 1 : 0.5, cant: on * (silly ? 0.24 * Math.sin(q * 6.5) : K ? 0.07 : 0), stoop: K ? -0.08 * on : -0.03 * on, laugh: silly ? 0.8 * on : K ? 0.5 * on : 0 } };
      case 'stamp': return { ...both('stamp', side => [0.05, sh - 0.12, side * 0.25]), ch: { ...hands, wide: 0.8, laugh: K || silly ? 0.7 * on : 0.2 * on } };
      case 'tip': return { ch: { tip: on * (silly ? 1 * Math.cos(q * 3.2) : 0.95), cant: on * (K ? 0.22 : silly ? 0.12 * Math.cos(q * 3.2) : 0.03), wide: K ? 1 : 0.2, laugh: K || silly ? 0.7 * on : 0.2 * on } };
      case 'crouch': return { ...both('crouch', side => silly ? [0.2, 0.36, side * 0.12] : [0.2, 0.3, side * 0.1]), ch: { kR: on * 0.8, kL: on * 0.8, squat: on, wide: 0.6, laugh: K || silly ? 0.7 * on : 0.1 * on } }; } }

  // ── the three scenes ──
  play(m: Member, u: number): Act { u = this.calm(u, this.P.stop); const sc = this.P.sceneAt(this.P.stop) as Ours, a = sc === 'chase' ? this.chase(m, u) : sc === 'copy' ? this.copy(m, u) : this.teasing(m, u); return { ...a, ch: { kR: 1e-4, ...a.ch } }; }
  private go(p: At, face: Act['face'], more: Partial<Act> = {}): Act { return { x: p[0], z: p[1], face, quick: true, doing: this.P.sceneAt(this.P.stop), fast: 1.7, look: null, ...more }; }
  private eyes = (q: Member, y = 0.88): V3 => [q.p.x, q.p.y + q.L * y * (1 - 0.4 * q.ch.squat.y - 0.45 * q.ch.sit.y - 0.38 * q.ch.lie.y), q.p.z];
  private dog(p: At, face: Act['face'], L: [number, string][], u: number, look: V3): Act { let d = 'stand'; for (const [a, x] of L) if (u >= a) d = x; return this.go(p, face, { doing: d, look, side: 1, fast: 2.2 }); }
  /** towards us, a little turned */
  private get us() { return 1.28; }

  /** how far from the middle one the little one stands to copy him: with arms held out like wings they need more room, or a hand is in his face */
  private arm(n: number) { return this.trick(n) === 'wings' ? 0.84 : 0.62; }
  /** the middle one does something; the little one does it too; and he plays along */
  private copy(m: Member, u: number): Act { const P = this.P, { E, T, K } = P, [x, z] = this.yard, h = this.us, n = P.stop, d = this.at(m, u, n), look = this.eyes, roll = this.rolls(n), down = during(u, DOWN, 10.4, 0.7, 0.6), k = K!, put = (a: Act) => d ? this.with(a, m, d, true) : a;
    if (m === T) { const low = u > DOWN - 0.1; return put(this.go([x, z], low ? [k.p.x, k.p.z] : h, { look: d?.how === 'first' ? this.handed(n) && d.q < 0.5 ? look(E) : d.q > 1.1 ? look(E) : null : u > 3.0 && u < ROLL - 0.12 ? look(k) : u >= ROLL - 0.12 && u < ROLL + ROLLS ? null : u > ROLL + ROLLS ? look(k) : P.rest.eye, R: low && u > 8.6 ? P.onto(k, 's4', [0.03, k.b.person!.sho[1] + 0.035, 0.05]) : undefined, ch: { squat: 0.85 * down, stoop: 0.05 * down, laugh: 0.55 * during(u, 8.2, 9.6), kR: low ? during(u, 8.7, 10.1, 0.4) : 0 } })); }
    if (m === K) { const near = u > DOWN + 0.2, short = this.trick(n) === 'wings' && u < 1.6 ? 2 * cl(this.arm(n) - 0.02 - Math.hypot(T.p.x - m.p.x, T.p.z - m.p.z), 0, 0.2) : 0 /* (who has stopped a little too near goes on a step, before the arms go up) */; return put(this.go(near ? u > 8.7 || Math.hypot(T.p.x - m.p.x, T.p.z - m.p.z) < 0.46 ? this.stay(m, 'by') : [x - 0.2, z + 0.1] : [x - this.arm(n) - short, z + 0.12], u > 3 && u < 4.9 || near ? [T.p.x, T.p.z] : h - 0.45, { fast: 1.2, look: look(T), ch: { wide: 0.8, laugh: Math.max(during(u, 3.1, 4.7), during(u, 7.6, 9.4)) , up: u < 7 && Math.hypot(T.p.x - m.p.x, T.p.z - m.p.z) < 0.7 ? 0.3 : 0 } })); }
    if (m === E) return put(this.go([x + 0.62, z - 0.26], h + 0.15, { look: u < 0.6 ? P.rest.eye : u > 2.3 && u < 3.6 || u > 5.8 && u < 7 || u > 9 ? look(k) : look(T), ...this.folded(m), ch: { ...(d ? {} : this.fold(during(u, 3.2, this.joins(n) ? JOINS : 9.6, 0.6, 0.3) * (u > JOINS && this.joins(n) ? 0 : 1))), laugh: 0.6 * during(u, 5.4, 7.6) + 0.3 * during(u, 2.8, 3.8), cant: 0.05 * during(u, 7.6, 9.6, 0.8) } }));
    void roll; return this.dog([x + 1.12, z + 0.16], h + 0.9, [[0, 'stand'], [1.6, 'sit'], [5.4, 'tilt'], [8.4, 'wag']], u, look(T)); }
  private folded(m: Member) { const P = this.P, sh = m.b.person!.sho[1]; return { R: P.own('fold', [0.105, sh - 0.125, -0.062], [0.1, 0.16, -1]), L: P.own('fold', [0.092, sh - 0.155, 0.055], [0.2, 0.02, 1]) }; }
  private fold(k: number) { return { kR: k, kL: k }; }

  /** he runs, and lets himself be caught; and the big one watches, for as long as she can */
  private chase(m: Member, u: number): Act { const P = this.P, { E, T, K } = P, k = K!, [x, z] = this.yard, us = this.us, n = P.stop, dir = this.visit(n) % 2 ? 1 : -1, fun = this.fun(n), look = this.eyes, eye = P.rest.eye, alone = E === T, sh = m.dog ? 0 : m.b.person!.sho[1], R = 0.84, B = FUN;
    const ring = (a: number, r = R): At => [x + r * Math.cos(a), z + r * 0.92 * Math.sin(a)], angle = (q: Member) => Math.atan2((q.p.z - z) / 0.92, q.p.x - x), mid = Math.PI / 2, t0 = mid + dir * 0.55, k0 = mid - dir * 0.42;
    /** how fast he runs: off, and slower on purpose, so as to be caught */
    const run = 0.35 + 1.4 * sm(B.off, B.off + 0.3, u) * (1 - sm(B.caught - 1.3, B.caught - 0.5, u)), tangent = angle(m) + dir * mid, on = (r = R) => ring(angle(m) + dir * 0.8, r);
    /** round after somebody the way they went, and straight at them when they are near */
    const after = (o: Member, way: number, near: number): At => { const a = angle(m), gap = ((way * (angle(o) - a)) % 6.2832 + 6.2832) % 6.2832, d = Math.hypot(o.p.x - m.p.x, o.p.z - m.p.z); return d < 0.75 || gap > 5.6 ? [o.p.x + (m.p.x - o.p.x) / (d || 1) * near, o.p.z + (m.p.z - o.p.z) / (d || 1) * near] : ring(a + way * Math.min(gap, 0.95)); };
    /** close to somebody, on the side they come from */
    const by = (o: Member, near: number, of: At = [o.p.x, o.p.z]): At => { const d = Math.hypot(m.p.x - o.p.x, m.p.z - o.p.z) || 1; return [of[0] + (m.p.x - o.p.x) / d * near, of[1] + (m.p.z - o.p.z) / d * near]; };
    /** over the shoulder at whoever comes after */
    const towards = (o: Member) => { const f = wrap(Math.atan2(o.p.z - m.p.z, o.p.x - m.p.x) - us); return us + Math.sign(f) * Math.max(0, Math.abs(f) - 0.8); };   // (turned so far that they can see that one)
    const back = (o: Member): V3 => { const f = wrap(Math.atan2(o.p.z - m.p.z, o.p.x - m.p.x) - m.p.h), a = m.p.h + cl(f, -1.5, 1.5); return [m.p.x + Math.cos(a), o.L * 0.85, m.p.z + Math.sin(a)]; };
    /** both arms round somebody, at a height */
    const hug = (o: Member, y: number, r = 0.07): { R: Errand; L: Errand } => { const one = (side: 1 | -1): Errand => ({ key: 'hug' + o.id, at: () => { const dx = o.p.x - m.p.x, dz = o.p.z - m.p.z, l = Math.hypot(dx, dz) || 1; return [o.p.x - dx / l * 0.03 - dz / l * r * side, y, o.p.z - dz / l * 0.03 + dx / l * r * side]; }, dir: () => { const dx = o.p.x - m.p.x, dz = o.p.z - m.p.z, l = Math.hypot(dx, dz) || 1; return [dx / l * 0.8 + dz / l * 0.6 * side, 0, dz / l * 0.8 - dx / l * 0.6 * side]; } }); return { R: one(1), L: one(-1) }; };
    const claws = P.own('claws', t => [0.21, sh + 0.13 + 0.035 * Math.sin(t * 6 + m.seed), 0.16]), claws2 = P.own('claws', t => [0.21, sh + 0.13 - 0.035 * Math.sin(t * 6 + m.seed), -0.16]), arms = P.own('after', t => [0.24, sh + 0.05 + 0.03 * Math.sin(t * 11), 0.17]), arms2 = P.own('after', t => [0.24, sh + 0.05 - 0.03 * Math.sin(t * 11), -0.17]), up = (side: 1 | -1) => P.own('up', [0.08, sh + 0.24, side * 0.2]), away = (o: Member): Act['face'] => [o.p.x, o.p.z];
    const caught = u > B.caught - 0.5 && Math.hypot(k.p.x - T.p.x, k.p.z - T.p.z) < 0.46, held = (): At => this.keepAt('held', () => [x + 0.35 * (E.p.x - x), z + 0.35 * (E.p.z - z) + 0.06]), 
      /** the heap: each sits down on the side of her that they are on, before her or beside her, and with room between them. A bearing from her, 0 towards us */
      bear = (o: Member) => { const [a, b] = held(); return cl(wrap(Math.atan2(o.p.z - b, o.p.x - a) - mid), -1.5, 1.5); }, bT = () => this.keepAt('bT', () => [bear(T), 0])[0], bK = () => this.keepAt('bK', () => { const a = bT(), d = bear(k) - a, s = d < 0 ? -1 : 1, c = a + s * Math.max(Math.abs(d), 1.05); return [Math.abs(c) > 1.95 /* (a little behind her, rather than right round the two of them) */ ? a - s * 1.05 : c, 0]; })[0],
      seat = (b: number, far: number): At => { const [x0, z0] = held(); return [x0 + far * Math.cos(mid + b), z0 + far * Math.sin(mid + b)]; }, sT = () => bT() < 0 ? -1 : 1, sK = () => bK() < 0 ? -1 : 1, /** where they fall they sit, whether or not it is quite the place they were making for */ down = (p: At, late = 0): At => u > B.heap + late && (this.been.has(P.stop + 'heap' + m.id) || m.far < 0.2 || Math.hypot(m.p.x - E.p.x, m.p.z - E.p.z) > 0.5) ? this.stay(m, 'heap') : p, heap = (a: number, b: number) => sm(a, a + 0.3, u) * (1 - sm(b, b + 0.5, u)), bump = (a: number, b: number) => 0.6 * during(u, a - 0.35, a + 0.25, 0.3, 0.25) + 0.85 * during(u, b - 0.1, b + 0.75, 0.3, 0.4), rest = P.ground(-0.2, 0.15), rest2 = P.ground(-0.2, -0.15);
    /** turned towards something no further than it takes to see it over a shoulder */
    const round = (p: V3) => { const w = wrap(Math.atan2(p[2] - m.p.z, p[0] - m.p.x) - us); return us + w - cl(w, -0.95, 0.95); };
    const him = () => { const w = wrap(mid + bT() - us); return us + w - cl(w, -1, 1); };
    const t1 = fun ? B.in + 0.35 : B.caught + 1.1;   // (when it goes the other way round)
    if (m === T) {
      if (u < t1) { if (!caught) { const off = u > B.off; return this.go(!off ? ring(t0) : u > B.caught + 0.15 ? this.stay(m, 'caught') : on(), tangent, { fast: off ? run : 1.8, look: back(k), ch: { laugh: during(u, B.off - 0.6, B.off + 0.8) + during(u, 2.2, 5, 0.4), squat: 0.25 * during(u, 0.2, B.off + 0.1, 0.25) } }); }
        return this.go(this.stay(m, 'caught'), m.p.h, { look: back(k), R: P.onto(k, 's4', [0, k.b.person!.sho[1] + 0.05, 0]), ch: { kR: during(u, B.caught + 0.3, t1 - 0.05, 0.35), laugh: during(u, B.caught, t1 + 0.3, 0.2), cant: 0.05 } }); }
      if (fun) { if (u < B.held - 0.1) return this.go(on(), tangent, { fast: Math.hypot(k.p.x - m.p.x, k.p.z - m.p.z) > 0.8 ? 1.1 : 1.75, look: u < B.held - 0.9 ? back(E) : look(E), R: up(1), L: up(-1), ch: { laugh: 1, kR: 0.7 * during(u, t1, B.held, 0.3), kL: 0.7 * during(u, t1, B.held, 0.3), wide: 0.6, skip: 0.5 } });
        if (u < B.hop - 0.1) return this.go(by(E, 0.36, held()), away(E), { fast: 1.9, look: look(E), ...hug(E, 0.62 * E.L), ch: { ...this.fold(during(u, B.held + 0.6, B.hop, 0.3)), laugh: 1, stoop: 0.12 * during(u, B.held, B.hop) } });
        if (u < B.back + 0.5) return this.go(down(seat(bT(), 0.68)), us + 0.12 * sT(), { look: u > B.heap + 0.7 ? u < B.back - 0.4 ? look(E) : look(k) : null, R: u < B.heap ? up(1) : rest, L: u < B.heap ? up(-1) : rest2, ch: { ...this.fold(u < B.heap ? during(u, B.hop + 0.1, B.heap, 0.2) : during(u, B.heap + 0.2, B.back + 0.4)), sit: heap(B.heap + 0.12, B.back + 0.3), squat: bump(B.heap + 0.12, B.back + 0.4), legs: 0.9 * heap(B.heap + 0.2, B.back + 0.1), cant: -sT() * 0.24 * during(u, B.heap + 0.4, B.back + 0.2), laugh: during(u, B.hop - 0.2, B.back + 0.2) } });
        return this.go(down(seat(bT(), 0.68)), us + 0.12 * sT(), { look: u < 12.3 ? look(E) : eye, ch: { laugh: 0.2 } }); }
      // (she only minds them: then it goes the other way round, he after the little one, with great slow steps)
      if (u < 7.3) return this.go(u < t1 + 0.5 ? this.stay(m, 'caught') : ring(angle(k) - dir * 0.7), tangent, { fast: 1.6, look: look(k), R: claws, L: claws2, ch: { ...this.fold(during(u, t1 + 0.1, 7.3, 0.3)), skip: 0.8, wide: 0.8, laugh: 0.6 } });
      const e = this.keepAt('t2', () => { const d = Math.hypot(m.p.x - k.p.x, m.p.z - k.p.z) || 1; return [k.p.x + (m.p.x - k.p.x) / d * 0.42, k.p.z + (m.p.z - k.p.z) / d * 0.42]; }); return this.go(e, away(k), { look: u > 9.6 && !alone ? look(E) : look(k), R: P.onto(k, 's4', [0.02, k.b.person!.sho[1] + 0.04, -0.03]), hold: alone && u > 10.4, ch: { kR: during(u, 7.5, 9.8, 0.35), squat: 0.85 * during(u, 8.2, 10.2, 0.6), laugh: during(u, 7.2, 9.4) } }); }
    if (m === K) { const wide = 1;
      if (u < t1) { if (!caught) return this.go(u < B.off + 0.3 ? ring(k0) : after(T, dir, 0.29), away(T), { fast: 2.05, look: look(T, 0.8), R: arms, L: arms2, ch: { ...this.fold(sm(B.off + 0.1, B.off + 0.6, u)), wide, laugh: 0.75 * sm(B.off, B.off + 0.6, u), cant: 0.10 * Math.sin(P.clock * 6.2) * sm(B.off, B.off + 0.5, u) } });
        return this.go(by(T, 0.33), away(T), { fast: 0.9, look: look(T), ...hug(T, 0.40 * T.L, 0.055), ch: { ...this.fold(sm(B.caught - 0.5, B.caught - 0.1, u) * (1 - sm(t1 - 0.4, t1, u))), wide: 0.5, stoop: 0.16 * during(u, B.caught - 0.4, t1), laugh: 1, up: 0.4 } }); }
      if (fun) { if (u < B.held - 0.1) return this.go(u < t1 + 0.2 ? this.stay(m, 'k1') : on(), tangent, { fast: 1.75, look: u < t1 + 0.5 || u > B.held - 0.8 ? look(E) : back(E), R: arms, L: arms2, ch: { ...this.fold(0.9), wide, laugh: 1, cant: 0.10 * Math.sin(P.clock * 6.2) } });
        if (u < B.hop + 0.1) return this.go(by(E, 0.34, held()), away(E), { fast: 1.9, look: look(E), ...hug(E, 0.42 * E.L, 0.06), ch: { ...this.fold(during(u, B.held + 0.6, B.hop + 0.1, 0.3)), wide: 0.5, laugh: 1, up: 0.4 } });
        if (u < B.back + 0.7) return this.go(down(seat(bK(), 0.70), 0.4), us, { fast: 1.4, look: look(u < B.heap + 0.2 || u > B.back - 0.5 ? T : E), R: u < B.heap + 0.3 ? up(1) : rest, L: u < B.heap + 0.3 ? up(-1) : rest2, ch: { ...this.fold(u < B.heap + 0.3 ? during(u, B.hop + 0.3, B.heap + 0.3, 0.2) : during(u, B.heap + 0.6, B.back + 0.6)), sit: heap(B.heap + 0.4, B.back + 0.55), squat: bump(B.heap + 0.4, B.back + 0.65), legs: heap(B.heap + 0.5, B.back + 0.35), cant: sK() * 0.22 * during(u, B.heap + 0.7, B.back + 0.3), wide, laugh: during(u, B.hop - 0.2, B.back + 0.4) } });
        const s = bK() < bT() ? -1 : 1; return this.go(seat(s * Math.max(s * bK(), 0.85), 0.42) /* (beside her, and not on his side of her) */, us, { fast: 1.4, look: look(E), hold: u > B.hand - 0.35, ch: { wide: 0.6 } }); }
      if (u < 7.2) return this.go(on(R + 0.1 * (1 - sm(t1 + 0.4, t1 + 1, u))), tangent, { fast: u > 6.3 ? 0.9 : 1.5, look: u < t1 + 0.4 ? look(T) : back(T), R: arms, L: arms2, ch: { ...this.fold(0.9 * sm(t1, t1 + 0.4, u)), wide, laugh: 1, cant: 0.10 * Math.sin(P.clock * 6.2) } });
      if (u < 10.2) return this.go(this.stay(m, 'k2'), away(T), { look: look(T), ch: { sit: heap(7.6, 9.5), squat: bump(7.6, 9.6), legs: heap(7.7, 9.3), laugh: during(u, 7, 9.6), wide } });
      return this.go(alone ? this.stay(m, 'k3') : [E.p.x + (m.p.x < E.p.x ? -0.36 : 0.36), E.p.z + 0.12], us, { fast: 1.4, look: look(u < 11.4 && !alone ? E : T), hold: u > 10.6, ch: { wide: 0.6 } }); }
    if (m === E) { // (first she minds them: a glance for each, a hand ready behind the little one's back; folded arms; and it gets to her)
      const gets = B.gets, foldK = during(u, 1.5, fun ? B.in - 0.35 : 9.9, 0.5, 0.35), seen = u > gets + 1.2 && u < B.in - 0.35, who = u < 0.5 ? look(k) : u < 1.0 ? look(T) : u < 1.6 ? look(k) : seen && fun ? [x + 3 * Math.cos(us + (u < gets + 1.7 ? 1 : -1)), 1.2, z + 3 * Math.sin(us + (u < gets + 1.7 ? 1 : -1))] as V3 : Math.floor(u / 1.1) % 2 ? look(k) : look(T);
      if (!fun || u < B.in - 0.3) return this.go([x, z], us, { look: !fun && u > 9.9 ? u < 10.6 ? look(k) : u < 11.1 ? look(T) : eye : who, hold: !fun && u > 10.5, ...(u < 1.35 ? { R: P.onto(k, 's3', [-0.1, k.b.person!.sho[1] - 0.08, 0]) } : this.folded(m)), ch: { ...(u < 1.35 ? { kR: 0.75 * during(u, 0, 1.3, 0.35) } : this.fold(foldK)), laugh: fun ? 0.6 * sm(gets, B.in - 0.4, u) : 0.45 * during(u, 3.2, 9.8), up: 0 } });
      if (u < B.held) return this.go(u < t1 + 0.1 ? [x, z] : ring(angle(k) - dir * 1.0, 0.68), away(k), { fast: 1.75, look: look(k), R: claws, L: claws2, ch: { ...this.fold(sm(B.in - 0.3, B.in, u) * (1 - sm(B.held - 0.3, B.held, u))), wide: 0.7, skip: 0.9, laugh: 0.85, stoop: 0.1 * during(u, B.in - 0.3, t1 + 0.3), toes: 0.6 * during(u, B.in - 0.2, t1 + 0.1, 0.2) } });
      if (u < B.back) { const mine = (o: Member) => P.onto(o, 's4', [0, o.b.person!.sho[1] + 0.05, 0]), on = (o: Member) => (o.p.z - m.p.z) * Math.cos(m.p.h) - (o.p.x - m.p.x) * Math.sin(m.p.h), r = on(k) > on(T) ? k : T, l = r === k ? T : k; return this.go(held(), u < B.hop ? us : him() /* (so that she has him in the corner of her eye) */, { fast: 1.9, look: u < B.hop - 0.5 ? look(T) : u < B.hop + 0.2 ? look(k) : u > B.heap + 0.5 ? u < B.heap + 0.9 ? look(k) : look(T) : null, R: u < B.hop - 0.1 ? mine(r) : u < B.heap - 0.1 ? up(1) : rest, L: u < B.hop - 0.1 ? mine(l) : u < B.heap - 0.1 ? up(-1) : rest2, ch: { ...this.fold(u < B.hop - 0.1 ? during(u, B.held + 0.6, B.hop - 0.1, 0.3) : u < B.heap - 0.1 ? during(u, B.hop - 0.1, B.heap - 0.1, 0.2) : during(u, B.heap + 0.1, B.back)), laugh: 1, sit: heap(B.heap, B.back - 0.2), squat: bump(B.heap, B.back - 0.1), legs: 0.85 * heap(B.heap + 0.1, B.back - 0.4) } }); }
      // (then she remembers: up, a brush at her knees, one look that everybody is there and the animal is calm, and a hand held out)
      return this.go(held(), u < B.back + 0.4 ? him() : u < B.back + 1.2 ? round(eye) : towards(k), { look: u < B.back + 0.3 ? look(T) : u < B.back + 0.5 ? null : u < B.back + 1.3 ? eye : look(k), R: P.knees(m, 1), L: P.knees(m, -1), hold: u > B.hand - 0.35, ch: { ...this.fold(during(u, B.back + 0.25, B.back + 0.95, 0.25)), stoop: 0.42 * during(u, B.back + 0.15, B.back + 1.0, 0.3), squat: 0.7 * during(u, B.back - 0.4, B.back + 0.4, 0.3), laugh: 0.3 * (1 - sm(B.back, B.back + 0.8, u)) } }); }
    return this.dog(this.keepAt('dog', () => [x + 1.45, z - 0.45]), [x, z], [[0, 'sit'], [B.in, 'bow'], [B.in + 1.6, 'wag'], [9.4, 'sit']], u, look(k)); }
  /** something settled once in each stop, when it is first asked */
  private keepAt(key: string, f: () => At): At { const k = this.P.stop + key; let q = this.been.get(k); if (!q) this.been.set(k, q = f()); return q; }

  /** one of them teases the other; it is always answered, and ends with a grin on both faces */
  private teasing(m: Member, u: number): Act { const P = this.P, { E, T, K } = P, [x, z] = this.yard, us = this.us, kind = this.tease(), look = this.eyes, eye = P.rest.eye, sh = m.dog ? 0 : m.b.person!.sho[1], hip = m.dog ? 0 : m.b.hind.at[1], grin = during(u, 6.7, 9.6), to = (o: Member): Act['face'] => [o.p.x, o.p.z], sky: V3 = [x + 2.5 * Math.cos(us - 0.5), 3.4, z + 2.5 * Math.sin(us - 0.5)];
    const onHip = (side: 1 | -1) => P.own('hip', [0.012, hip + 0.065, side * 0.108], [0.75, -0.25, -side * 0.6]), late = u > 8.7;
    // (the little one would like to tease somebody too; but he is laughing before he gets there)
    const after = (a: Act): Act => !K || m !== K || !late ? a : this.go([T.p.x + (K.p.x < T.p.x ? -0.35 : 0.35), T.p.z + 0.14], to(T), { fast: 1.3, look: look(T), R: P.onto(T, 's1', [0.05, T.b.hind.at[1] + 0.1, 0]), ch: { kR: during(u, 9.3, 10.4, 0.3), wide: 0.8, laugh: 1 } }), dog = () => this.dog([x + 1.25, z + 0.1], [x, z], [[0, 'sit'], [6.8, 'wag']], u, look(T));
    /** turned to somebody, and as far towards us as leaves them in the corner of the eye */
    const toward = (o: Member) => { const a = Math.atan2(o.p.z - m.p.z, o.p.x - m.p.x); return a + cl(wrap(us - a), -0.9, 0.9); };
    const both = (a: Act): Act => u < 6.7 ? a : { ...a, look: late && K && u > 9.4 && m === T ? look(K) : look(m === E ? T : E), face: toward(m === E ? T : E), ch: { laugh: grin, cant: 0.06 * during(u, 7, 9) } };
    switch (kind) {
      case 'walks': { // (nose in the air, he walks behind her; she turns round, and he is admiring the sky. And again; and then she has him)
        const turned = u > 3.75 && u < 4.9 || u > 6.15, posing = during(u, 1.2, 3.85, 0.4, 0.15) + during(u, 5.15, 6.6, 0.3, 0.25), walks = u > 0.9 && u < 3.6 || u > 5 && u < 6, line = (o: Member, gap: number, z1: number): { p: At; fast: number } => walks && u > 1.05 ? { p: [m.p.x + 0.7, z1], fast: cl(0.52 + (o.p.x - m.p.x - gap) * 2.2, 0.05, 0.95) } : { p: [o.p.x - gap, u < 1.2 && m === T && m.p.x > o.p.x - 0.3 ? z + 0.55 * P.F.plan!.zs : z1], fast: u < 1.2 ? 1.6 : 0.8 }; /* (he comes in ahead of her, and goes round by the open side to get behind) */
        if (m === E) return both(this.go(walks ? [m.p.x + 0.7, z - 0.04] : u < 1 ? [x - 0.55, z - 0.04] : this.stay(m, 'w' + (u < 5 ? 1 : 2)), turned ? toward(T) : 0, { fast: 0.52, look: turned ? look(T) : null, L: onHip(-1), ch: { kL: during(u, 0.8, 4.9, 0.4) * 0.98, up: 0.25 * (turned ? 0 : 1) } }));
        if (m === T) { const l = line(E, 0.56, z + 0.04); return both(this.go(l.p, 0, { fast: l.fast, look: u > 3.8 && u < 5.0 ? sky : null, L: onHip(-1), R: u > 3.85 && u < 5 ? P.own('behind', [-0.09, hip + 0.03, 0.02], [0, -0.3, -1]) : P.own('flick', t => [0.12, sh + 0.02, 0.2 + 0.03 * Math.sin(t * 6)], [0.3, 0.7, 0.6]), ch: { kL: posing, kR: Math.max(posing, during(u, 3.95, 5, 0.25)), up: posing * 0.9, stoop: -0.09 * posing, cant: posing * 0.12 * Math.sin(P.clock * 5.2), laugh: during(u, 6.3, 7) } })); }
        if (m === K) { const l = line(T, 0.48, z + 0.14); return after(this.go(l.p, 0, { fast: l.fast, look: u < 6.6 ? look(T) : look(E), ch: { up: 0.5 * during(u, 1.8, 3.6), wide: 1, cant: 0.16 * Math.sin(P.clock * 5.2) * during(u, 1.8, 3.6), laugh: during(u, 3.2, 4.6) + during(u, 6.2, 9.6) } })); }
        return this.dog([x - 0.3, z + 0.75], 0.2, [[0, 'sit'], [3.8, 'tilt'], [6.8, 'wag']], u, look(T)); }
      case 'hold': { // (a hand on his head, and all his swimming brings him no nearer)
        const on = during(u, 1.9, 6.1, 0.4, 0.3), hug = u > 6.15;
        if (m === E) return both(this.go([x + 0.36, z - 0.05], Math.PI - 0.3, { look: u < 1.8 ? look(T) : u < 3 ? null : u < 4 ? look(T) : u < 5 ? sky : look(T), L: { key: 'crown', at: S => { const b = T.b, v = S.of(T, 'head', [b.spine[b.spine.length - 1][0] + 0.055, 0.985, 0]); return [v[0], v[1] + 0.012, v[2]]; }, dir: () => [-0.95, 0.12, 0.1] }, R: onHip(1), ch: { kL: on, kR: during(u, 2.6, 6, 0.4), laugh: 0.35 * during(u, 3.4, 6.2) } }));
        if (m === T) { const swim = (side: 1 | -1) => P.own('swim', t => [0.27 + 0.06 * Math.cos(t * 8 + (side > 0 ? 0 : Math.PI)), sh - 0.03 + 0.13 * Math.sin(t * 8 + (side > 0 ? 0 : Math.PI)), side * 0.15], [1, 0, 0]); return both(this.go(hug ? [E.p.x - 0.36, E.p.z + 0.06] : [x - 0.36, z + 0.02], hug ? to(E) : -0.05, { fast: hug ? 1.2 : 1.7, look: u < 5.8 ? [E.p.x, 0.8, E.p.z] : look(E), R: swim(1), L: swim(-1), ch: { ...this.fold(during(u, 2.1, 6.2, 0.35)), stoop: 0.3 * during(u, 2.1, 6.2, 0.5, 0.3), wide: 0.3, laugh: 0.5 * during(u, 2.8, 6.4) } })); }
        if (m === K) { const swim = (side: 1 | -1) => P.own('swim', t => [0.24 + 0.05 * Math.cos(t * 6 + (side > 0 ? 0 : 2.4)), sh + 0.11 * Math.sin(t * 6 + (side > 0 ? 0 : 2.4)), side * 0.17], [1, 0, 0]); return after(this.go([x - 0.92, z + 0.3], 0.35, { fast: 1.3, look: look(T), R: swim(1), L: swim(-1), ch: { ...this.fold(during(u, 3, 5.6, 0.4)), wide: 1, stoop: 0.16 * during(u, 3, 5.6), laugh: during(u, 3.4, 9.6) } })); } return dog(); }
      case 'tug': { // (a small tug at her sleeve, and he is off; she looks one way, and the other, and goes to get him)
        const run = u > 2.55 && u < 6.0, there: At = [x - 0.78, z + 0.34], got = u > 5.0;
        if (m === E) return both(this.go(u > 4.4 ? [T.p.x + 0.36, T.p.z - 0.1] : [x + 0.28, z - 0.08], u > 4.2 ? to(T) : us - 0.1, { fast: 0.9, look: u < 2.4 ? K ? eye : null : u < 2.95 ? [x - 0.3, 0.5, z] : u < 3.6 ? [x + 2, 1, z + 1] : look(T), R: u > 4.6 ? P.onto(T, 's2', [0.03, T.b.hind.at[1] + 0.15, 0.07]) : onHip(1), L: u > 4.6 ? P.onto(T, 's2', [0.03, T.b.hind.at[1] + 0.15, -0.07]) : onHip(-1), ch: { ...this.fold(u > 4.6 ? during(u, 5.0, 6.8, 0.3) : during(u, 3.5, 4.5, 0.3)), cant: -0.06 * during(u, 2.0, 2.6, 0.15), toes: 0.5 * during(u, 4.3, 5.2), laugh: 0.5 * during(u, 4.2, 6.8) } }));
        if (m === T) return both(this.go(u < 2.5 ? [x - 0.1, z - 0.14] : there, u < 2.5 ? us - 0.4 : us + 0.15, { fast: 2.2, look: u < 2.4 ? look(E) : run && u > 3.3 ? got ? look(E) : sky : null, R: u < 2.6 ? undefined : P.own('behind', [-0.09, hip + 0.03, 0.03], [0, -0.3, -1]), L: u < 2.6 ? P.onto(E, 'armR', E.b.person!.elb) : P.own('behind', [-0.09, hip + 0.05, -0.03], [0, -0.3, 1]), ch: { kL: u < 2.6 ? during(u, 1.4, 2.5, 0.35, 0.12) : during(u, 3.3, 5, 0.3), kR: during(u, 3.3, 5, 0.3), laugh: 0.5 * during(u, 1.2, 2.6) + during(u, 5.1, 6.9, 0.3), squat: 0.35 * during(u, 5.2, 6.4, 0.3), stoop: 0.12 * during(u, 5.2, 6.6, 0.3) } }));
        if (m === K) return after(this.go(u < 3.2 ? [x + 0.78, z + 0.2] : [x + 0.3, z + 0.36], u < 3.2 ? us + 0.35 : to(T), { fast: 1.3, look: u < 2.4 ? look(T) : u < 3.6 ? look(E) : look(T), R: P.own('reach', [0.3, sh + 0.02, 0.05], [1, 0.1, 0]), ch: { kR: during(u, 3.0, 4.3, 0.35), wide: 0.8, laugh: during(u, 2.6, 9.6) } })); return dog(); }
      default: { // (a tap on his far shoulder, and she is looking at the trees)
        const tap = during(u, 1.6, 3.0, 0.45, 0.3), again = during(u, 4.7, 5.7, 0.4, 0.25), far = this.P.shoulder(T, 1), knock: Errand = { key: 'tap', at: S => { const v = far.at(S), b = P.still ? 0 : 0.03 * Math.max(0, Math.sin(P.clock * 13)); return [v[0], v[1] + b, v[2]]; } };
        if (m === E) return both(this.go([x + 0.20, z - 0.17], us - 0.05, { look: u < 1.4 ? look(T) : u < 2.5 ? null : u < 4.6 ? sky : u < 5.2 ? look(T) : sky, R: knock, ch: { kR: Math.max(tap, again), cant: 0.07 * Math.max(tap, again), laugh: 0.4 * during(u, 3, 4.6) + during(u, 5.7, 7) } }));
        if (m === T) return both(this.go([x - 0.19, z + 0.03], u > 5.35 ? toward(E) : us + 0.1 + 0.8 * during(u, 2.5, 3.9, 0.35), { look: u < 2.4 ? eye : u < 3.7 ? [x - 2, 0.9, z - 0.3] : u < 4.7 ? look(E) : u < 5.35 ? null : look(E), R: P.own('scratch', t => [0.05, sh + 0.155 + 0.012 * Math.sin(t * 19), 0.135]), ch: { kR: during(u, 3.8, 5, 0.35), laugh: during(u, 5.6, 7) } }));
        if (m === K) return after(this.go([x - 0.82, z + 0.26], us - 0.6, { fast: 1.3, look: u < 1.6 ? look(T) : u < 2.7 ? look(E) : look(T), ch: { wide: 0.8, laugh: during(u, 2.8, 4.4) + during(u, 5.6, 9.6) } })); return dog(); } } }

  // ── what no spring is quick enough for ──
  /** hops, breaths, taps of a foot, and eyes that go up and round: on top of the body as party.ts has it at this moment */
  body(m: Member, N: Now, t: number): Now { const P = this.P; if (P.wet || m.dog) return N; const T0 = P.F.time(t), n = T0.n, u = this.calm(T0.u, n), { T, K } = P, sc = P.sceneAt(n), f = { ...N.face }, still = P.still, d = this.at(m, u, n), l = Math.max(0, m.ch.laugh.y);
    let hop = 0, sq = 0, shrug = still ? 0 : 0.55 * l * (0.5 + 0.5 * Math.sin(t * 15 + m.seed)); const lift = [...(N.lift ?? [0, 0])];
    if (d && !still) { const c = d.how === 'copy', q = d.q, jump = (a: number, up: number, deep: number) => { const s = Math.sqrt(8 * up / 9.8); hop += up / m.L * arc(q, a, a + s); sq = Math.max(sq, deep * during(q, a - 0.5, a + 0.05, 0.3, 0.1), deep * 0.55 * during(q, a + s - 0.03, a + s + 0.5, 0.09, 0.35)); };
      if (d.trick === 'hop') { if (c) { jump(0.62, 0.012, 0.95); if (d.long > 1.8) jump(1.42, 0.012, 0.9); } else { jump(0.5, d.how === 'silly' ? 0.13 : 0.09, m === P.E && d.long > 2 ? 0.25 : 0.45); if (d.how !== 'first') jump(1.32, d.how === 'silly' ? 0.15 : 0.06, 0.5); } }
      if (d.trick === 'crouch' && d.how === 'silly') jump(1.15, 0.12, 0.9);
      if (d.trick === 'stamp') { const one = (i: 0 | 1, a: number, y: number) => { lift[i] += y * arc(q, a, a + 0.42); sq = Math.max(sq, 0.16 * during(q, a + 0.38, a + 0.62, 0.05, 0.16)); }; if (c) for (let i = 0; i < d.long / 0.44 - 1; i++) one((i % 2) as 0 | 1, 0.15 + i * 0.44, 0.05); else { one(0, 0.35, 0.12); if (d.how !== 'first') { one(1, 0.85, 0.12); one(0, 1.35, 0.14); } } } }
    // the big one, minding them with folded arms: a foot taps, then the shoulders bounce; and in it she hops, he hops after her, and the little one hops too, nearly
    if (sc === 'chase' && !still && this.pair) { const a = this.fun(n), tap = m === P.E && m !== T ? during(u, FUN.gets, FUN.gets + 1.5, 0.3) : 0, up = a ? m === P.E ? [FUN.hop + 0.1, 0.12] : m === T ? [FUN.hop + 0.28, 0.1] : [FUN.hop + 0.62, 0.012] : null; if (tap) lift[0] += 0.022 * tap * Math.max(0, Math.sin((u - FUN.gets) * 15)); if (m === P.E && m !== T) shrug += 0.7 * during(u, FUN.gets + 0.7, a ? FUN.in : FUN.gets + 2.6) * Math.abs(Math.sin((u - FUN.gets) * 8)); if (up) { const s = Math.sqrt(8 * up[1] / 9.8), d = m === K ? 0.9 : 0.4; hop += up[1] / m.L * arc(u, up[0], up[0] + s); sq = Math.max(sq, d * during(u, up[0] - 0.4, up[0] + 0.05, 0.25, 0.1), d * 0.6 * during(u, up[0] + s - 0.03, up[0] + s + 0.4, 0.09, 0.3)); } }
    if (sc === 'tease' && !still && this.teasers && this.tease(n) === 'hold' && m === T) { const k = during(u, 2.3, 6, 0.3); for (const i of [0, 1]) lift[i] += 0.035 * k * Math.max(0, Math.sin(u * 14 + i * Math.PI)); }
    // the eye-roll: a beat of stillness; the eyes go up and round while the head hardly moves; one small breath in the shoulders; and the corner of the mouth gives him away
    if (m === T && sc === 'copy' && this.pair && this.rolls(n)) { const p = still ? 0.55 : (u - ROLL) / ROLLS; if (p > 0 && p < 1) { const e = sm(0, 0.2, p) * (1 - sm(0.8, 1, p)), a = Math.PI * cl((p - 0.1) / 0.8); f.gaze = [-0.5 * Math.cos(a) * e, 0.72 * (0.35 + 0.65 * Math.sin(a)) * e]; f.brow = mix(f.brow ?? 0, 0.55, e); f.oh = (f.oh ?? 0) * (1 - e); f.smile = mix(f.smile ?? 0.5, 0.30, e * (1 - sm(0.6, 1, p))); } const b = (u - ROLL - 0.15) / 0.8; if (!still) shrug += 0.9 * (b > 0 && b < 1 ? Math.sin(Math.PI * b) ** 2 : 0); const w = still ? 1 : during(u, ROLL + 0.5, AGAIN + 0.5, 0.35, 0.4); f.wry = w; f.smile = Math.max(f.smile ?? 0, still ? 0.7 : 0.62 * w); }
    return { ...N, face: f, ...(hop ? { hop: (N.hop ?? 0) + hop } : {}), ...(sq ? { squat: Math.max(N.squat ?? 0, sq) } : {}), ...(shrug ? { shrug } : {}), lift }; }

  // ── the animal ──
  /** it stands and eats, or does what it is given to do, and towards the end looks round to see what they are up to */
  animal(u: number, n: number, t: number, dist: number, go: number): Extra { const P = this.P, p = P.F.plan!, k = during(u, 1, 11.6, 1.2), see = during(u, 7.6, 11.8, 0.9); if (p.person) return { lid: 0, look: -0.45 * p.zs * k, nod: 0.03 * k, hands: { k: 0 } }; if (p.snake) return P.F.extra(-1, n, t, dist, go); return P.eats ? { feed: during(u, 1, 7.8, 1.6, 1.3), ...(p.big > 4.5 && P.rest.eye[1] > 3.4 ? { high: true } : {}), look: -0.4 * p.zs * see } : { alert: 0.25 * k, moves: P.tell(u - 2), look: -0.4 * p.zs * see }; }

  // ── the line under the picture ──
  line(u: number, n: number, c: { e: string; m: string; k: string }): string | null { u = this.calm(u, n); const P = this.P, sc = P.sceneAt(n), S = (s: string) => s[0].toUpperCase() + s.slice(1), { e, m, k } = c;
    if (u < 0 && this.pair) { const a = this.at(P.T, u, n), b = this.at(P.K!, u, n); return a || b ? S(k) + ' does everything ' + m + ' does.' : null; }
    if (sc === 'copy' && u > 0.3 && u < 10.6) return u < FIRST_AT && P.E !== P.T && this.handed(n) ? S(e) + ' shows ' + m + ' something.' : u < FIRST_AT + LATE ? S(m) + ' shows them something.' : u < ROLL ? S(k) + ' does everything ' + m + ' does. Nearly.' : u < AGAIN + 0.4 ? this.rolls(n) ? 'Again? Oh, all right.' : S(m) + ' has seen it.' : u < DOWN + (this.joins(n) ? 0.9 : 0) ? this.rolls(n) ? this.joins(n) && u > JOINS + 0.3 ? 'And now ' + e + ' is doing it too.' : 'Once more, and sillier.' : 'Once more, slowly, for ' + k + '.' : 'Nearly.';
    if (sc === 'chase' && u > 0.2 && u < 12.8) { const F = FUN, fun = this.fun(n), big = P.E !== P.T; return u < F.caught - 0.4 ? S(k) + ' is after ' + m + '.' : u < (fun ? F.in - 0.9 : F.caught + 1.1) ? 'Got you!' : !fun ? u < 7.4 ? 'And now the other way round.' : u < 9.8 ? S(k) + ' sits down with a bump.' : big ? S(e) + ' holds out a hand.' : 'On they go.' : u < F.in ? S(e) + ' is only watching.' : u < F.held + 0.7 ? 'Now ' + e + ' is after them both.' : u < F.heap ? 'They have caught ' + e + '.' : u < F.back ? 'All in a heap.' : S(e) + ' sees that everybody is there.'; }
    if (sc === 'tease' && u > 0.3 && u < 10.6) { const a = this.tease(n); if (this.P.K && u > 9) return S(k) + ' would like to tease somebody too.'; return a === 'walks' ? u < 3.7 ? S(m) + ' does ' + e + '’s walk.' : u < 5 ? 'Who, ' + m + '? Never.' : u < 6.3 ? S(m) + ' does it again.' : 'Caught.' : a === 'hold' ? u < 6.2 ? S(m) + ' cannot get any nearer.' : S(e) + ' lets go.' : a === 'tug' ? u < 2.6 ? S(m) + ' tugs at ' + e + '’s sleeve.' : u < 4.4 ? 'Who was that?' : 'It was ' + m + '.' : u < 2.6 ? 'Tap, tap.' : u < 4.6 ? 'Nobody there.' : u < 5.5 ? 'Tap, tap.' : 'It was ' + e + '.'; }
    return null; }

  // ── for the checks ──
  /** whom somebody is looking at at this moment, by the way their head is really turned */
  eyeing(m: Member): string { let best = 0.42, who = ''; for (const o of this.P.cast) { if (o === m || o.dog) continue; const a = this.off(m, o.p.x, o.p.z); if (Math.hypot(o.p.x - m.p.x, o.p.z - m.p.z) < 3.5 && a < best) { best = a; who = o.id; } } return who; }
  /** how far from the middle of their eyes a place is, in radians */
  off(m: Member, x: number, z: number) { return Math.abs(wrap(Math.atan2(z - m.p.z, x - m.p.x) - m.p.h + m.look.y)); }
  get roles() { return { E: this.P.E, T: this.P.T, K: this.P.K }; }
  get times() { return { LATE, FIRST_AT, ROLL, ROLLS, AGAIN, DOWN, JOINS, ...FUN }; }
}
