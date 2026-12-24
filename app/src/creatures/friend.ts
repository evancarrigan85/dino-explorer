// A child who visits the families (Evan, 24 Dec 2026: “in every scene for Meet the Family, the child has to walk along [with] very convincingly natural movement … charming, beautiful movement …
// and then … touch on the side or face to face, like have … a friendly interaction”). They walk beside the animal, look up at it, skip now and then; it stops, and they meet: by turns face to face, a
// hand held out to its nose, and at its side, a hand on its flank. Everything here is by the clock. It is a pretend visit, and the page says so: nobody ever met these animals.
// All of it is in metres, in the animal's own frame: x the way it faces, z to its right, y up; the child finds its own way to where it wants to be, on its own feet.
import type { Sheet } from './draw';
import { hash } from './draw';
import { BODIES, bonesOf, skullAt } from './body/plans';
import { Mover } from './body/mover';
import { pose3, type Now } from './body/pose';
import { poseSwim, swimBones, swimOf, type Stroke } from './body/swim';
import { roughOf } from './body/paint';
import type { Skin, V3 } from './body/sculpt';
import { walkAt, pauseAt, pace } from './gait';
import { crawl } from './crowd';

export const ON = 11.5, OFF = 13.5, FIRST = 6.7;   // (seconds walking, seconds together, and how far into a walk the page opens)
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; }, ease = (now: number, to: number, dt: number, s: number) => now + (to - now) * (1 - Math.exp(-dt / s));
type Moment = Now & Stroke; type Extra = Partial<Moment>;
/** where every bone of an animal is, whichever kind of body it has */
const poseOf = (s: Sheet, N: Moment) => { const b = BODIES[s.id]; return b ? pose3(b, N) : poseSwim(swimOf(s)!, N); };
/** where a place on its skin is at this moment, metres */
const on = (k: Skin, M: Float32Array, i: number, len: number): V3 => { const q: V3 = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = k.wt[i * 4 + j]; if (!w) continue; const b = k.bone[i * 4 + j] * 12; for (let r = 0; r < 3; r++) q[r] += w * (M[b + r * 4] * k.pos[i * 3] + M[b + r * 4 + 1] * k.pos[i * 3 + 1] + M[b + r * 4 + 2] * k.pos[i * 3 + 2] + M[b + r * 4 + 3]); } return [q[0] * len, q[1] * len, q[2] * len]; };
interface Place { x: number; y: number; z: number; h: number }
/** the skin in front of a child who stands at `p`, at the height `y`, and how far they must shift to reach it */
const grasp = (V: V3[], p: Place, L: number, y: number, may: (i: number) => boolean) => { const S = [p.x + Math.cos(p.h) * 0.36 * L, y, p.z + Math.sin(p.h) * 0.36 * L]; let best = 1e9, at = 0; for (let i = 0; i < V.length; i++) { const v = V[i], d = Math.hypot(v[0] - S[0], (v[1] - S[1]) * 1.3, v[2] - S[2]); if (d < best && may(i)) { best = d; at = i; } } const m = (q: number) => cl(q, -0.5 * L, 0.5 * L); return { i: at, dx: m(V[at][0] - S[0]), dz: m(V[at][2] - S[2]) }; };
/** how they meet, worked out once for each animal and each child */
interface Plan { station: Place; face: Place; side: Place; nose: number; flank: number; bow: number; nod: number; low: number; lowSide: number; both: boolean; zs: 1 | -1; round: number; big: number; person: boolean; kneel: number; wet: boolean; snake: boolean; soft: number; eye: number; n: number; noseAt: V3; flankAt: V3; seen: [number, number, number] }
export interface Told { at: Place; go: number; N: Now; meet: number; way: 'face' | 'side'; touch: number }

export class Friend {
  readonly kid: Sheet; plan: Plan | null = null; private p: Place = { x: 0, y: 0, z: 0, h: 0 }; private v = 0; private m: Mover; private T = -1; private lookY = 0; private nodY = 0; private hand = 0; private crouch = 0; private near = 0; private tip = 1; private swimGo = 0; private lag = 0; private last = -1; private lift = [0, 0]; private foot = -1; private picked = -1; private sway: V3 = [0, 0, 0]; private footU = 0; private vy = 0;
  /** `at`: how the animal is posed at a moment (its own sheet's ask) */
  constructor(public s: Sheet, public body: Sheet, public L: number, kid: Sheet, private at: (extra: Extra, dist: number, go: number, t: number) => Moment, public still = false) { this.kid = kid; this.m = new Mover(BODIES[kid.id], L, 3); }
  /** which way they meet at the nth stop */
  way(n: number): 'face' | 'side' { return this.s.nest ? 'face' : this.still || n % 2 ? 'side' : 'face'; }   // (one that sits on its eggs is met from outside the nest)
  time(t: number) { const u = t + FIRST, W = walkAt(u, ON, OFF), q = pauseAt(u, ON, OFF); return { go: W.go, walked: W.walked, u: q.u, n: q.n }; }
  /** seconds of full walking between one stop and the next */
  readonly each = walkAt(ON, ON, OFF).walked;
  get speed() { return pace(this.s); }
  ready(): boolean { if (this.plan) return true; if (!BODIES[this.body.id]) swimOf(this.body); const k = roughOf(this.body.id); if (!k) return false; this.plan = this.think(k, 0); this.p = { ...this.plan.station }; return true; }
  /** what the animal does about it: it lowers its head to the child, or looks round at them */
  extra(u: number, n: number, t = 0, dist = 0, go = 0): Extra { const P = this.plan; if (!P) return {}; const way = this.way(n), k = sm(0.8, 3.2, u) * (1 - sm(OFF - 5.2, OFF - 3, u)), nuz = this.still ? 0 : sm(3.8, 4.4, u) * (1 - sm(5.2, 5.7, u)) * Math.sin((u - 3.8) * 3.2) * 0.8 * P.soft - 2.2 * this.nudge(u) * P.soft, swing = this.still ? 1 : k;
    if (P.person) return { lie: P.kneel * k, hands: { k: sm(2.6, 3.6, u) * (1 - sm(OFF - 5.6, OFF - 4.8, u)), R: this.palm(u) }, nod: 0.05 * k + (this.still ? 0 : 0.11 * sm(4.4, 4.8, u) * (1 - sm(6.2, 6.8, u)) * Math.sin((u - 4.4) * 5.2)), look: 0.1 * k };
    if (P.wet) return way === 'face' ? { climb: 0.05 * k + 0.03 * nuz } : { lean: P.zs * -0.12 * swing };
    if (P.snake) return { line: crawl(this.body.girth!, dist, this.still ? 0.8 : (1 - go) * (way === 'side' ? 0.35 : 0.8 + 0.12 * Math.sin(t * 0.7) * (1 - k)), way === 'side' ? -0.7 * P.zs * swing : 0.04 * nuz) };
    if (way === 'face') return { bow: P.bow * k * (1 + 0.05 * nuz), nod: P.nod * k + 0.05 * nuz, look: 0.05 * nuz, flick: this.wag(u) };
    return { look: -P.zs * 0.62 * swing + 0.06 * nuz, bow: 0.12 * P.bow * k, nod: -0.06 * k, flick: this.wag(u) }; }
  /** twice it gives the child's hand a small push, and they rock back on their heels and laugh */
  private nudge(u: number) { if (this.still) return 0; const b = (a: number) => sm(a, a + 0.28, u) * (1 - sm(a + 0.4, a + 0.95, u)); return b(5.7) + 0.8 * b(6.8); }
  private wag(u: number) { const a = (u - 6) / 1.7; return !this.still && a > 0 && a < 1 ? a : 0; }
  /** a person's palm goes to the child's, half way between them */
  private palm(u: number): V3 { const P = this.plan!, len = this.s.len, up = this.still ? 0 : 0.03 * sm(5, 5.4, u) * (1 - sm(7.2, 7.8, u)) * Math.sin((u - 5) * 7); return [(P.face.x - this.L * 0.37) / len, P.face.y / len + this.L * ((P.kneel ? 0.63 : 0.8) + up) / len, 0.02]; }
  private think(k: Skin, stop: number): Plan { const { s, body, L } = this, b = BODIES[body.id], sw = b ? null : swimOf(body)!, len = s.len, person = !!b?.person, snake = body.plan === 'coils', wet = !b && !snake, n = k.pos.length / 3, stuff = (i: number) => Math.round(k.info[i * 4 + 2]), names = b ? bonesOf(b) : swimBones(sw!), hb = names.indexOf('head'), way = (stop + 1) * this.each * this.speed / len;
    const held = (e: Extra): V3[] => { const M = poseOf(body, this.at({ ...(snake ? { line: crawl(body.girth!, way, 0.8, 0) } : {}), ...e, still: true }, way, 0, 0)); return Array.from({ length: n }, (_, i) => on(k, M, i, len)); };
    // the place on its nose that a hand goes to
    const headed = (i: number) => { if (b) { for (let j = 0; j < 4; j++) if (k.bone[i * 4 + j] === hb && k.wt[i * 4 + j] > 0.6) return true; return false; } return k.pos[i * 3] > sw!.x1 - (sw!.x1 - sw!.x0) * (snake ? 0.016 : 0.1); }, soft = (i: number) => { const q = stuff(i); return q !== 1 && q !== 3 && q !== 4 && q !== 13 && q !== 22; };
    let nose = 0; { const H = b && !person ? skullAt(b)(b.nose[0], b.nose[1], b.nose[2]) : null; let best = 1e9; for (let i = 0; i < n; i++) { if (!soft(i)) continue; const x = k.pos[i * 3], y = k.pos[i * 3 + 1], z = k.pos[i * 3 + 2], d = H ? headed(i) ? Math.hypot(x - H[0], y - H[1], (z - H[2]) * 0.6) : 1e9 : -x + Math.abs(z) * 0.5 - (snake || wet ? y * 0.4 : 0); if (d < best) { best = d; nose = i; } } }
    // (one whose head already hangs something at a child's height, a mammoth's trunk, holds that out and does not stoop)
    let bow = 0, nod = 0, V = held({}); const want = L * 0.76; let trunk = -1; if (b && !person && V[nose][1] > L * 1.2) { let best = L * 0.3; for (let i = 0; i < n; i++) if (headed(i) && soft(i) && stuff(i) !== 2) { const d = Math.abs(V[i][1] - L * 0.66) - (V[i][0] - V[nose][0]) * 0.5; if (Math.abs(V[i][1] - L * 0.66) < L * 0.12 && d < best) { best = d; trunk = i; } } } if (trunk >= 0) nose = trunk; const y0 = V[nose][1];
    if (trunk < 0 && b && !person && y0 > want) { let best = 1e9; for (let q = 0; q <= 1.001; q += 0.05) { const e = { bow: q, nod: q * 0.55 }, y = held(e)[nose][1], d = Math.abs(y - want); if (d < best) { best = d; bow = q; } } nod = bow * 0.55; V = held({ bow, nod }); }
    // (one that cannot get its nose down to a child, like a mammoth, holds down what it can: the lowest thing on its head)
    if (b && !person && V[nose][1] > L * 1.12) { let best = 1e9; for (let i = 0; i < n; i++) if (headed(i) && soft(i) && stuff(i) !== 2) { const d = Math.abs(V[i][1] - L * 0.72) - V[i][0] * 0.4; if (d < best) { best = d; nose = i; } } }
    // (a long snout is touched at its tip, wherever the nostrils are)
    { let tip = nose; for (let i = 0; i < n; i++) if (b && !person && trunk < 0 && headed(i) && soft(i) && stuff(i) !== 2 && V[i][0] > V[tip][0]) tip = i; if (V[tip][0] - V[nose][0] > L * 0.2) nose = tip; }
    // (its push is a hand's breadth or so, however long its neck)
    let gentle = snake ? 0.12 : 1; if (b && !person) { const q = held({ bow: bow * 0.89, nod: nod - 0.11 })[nose]; gentle = Math.min(1, 0.15 / Math.max(0.01, Math.hypot(q[0] - V[nose][0], q[1] - V[nose][1]))); }
    const at = V[nose], big = Math.max(...V.map(v => v[1])), front = Math.max(...V.filter(v => Math.abs(v[2] - at[2]) < 0.3 && v[1] > (wet ? -9 : L * 0.25) && v[1] < (wet ? 9 : L * 1.05)).map(v => v[0]), at[0]), drop = 0.8 - 0.3 * cl((L * 0.66 - at[1]) / (L * 0.34)) - at[1] / L, reach = L * Math.sqrt(Math.max(0.05, 0.36 ** 2 - (wet ? 0 : drop * drop + 0.017)));
    const low = wet || person ? 0 : cl((L * 0.66 - at[1]) / (L * 0.34)), kneel = person ? s.len > L * 1.12 ? 1 : 0 : 0, blocked = front - at[0] > L * 0.3 && !wet;
    // face to face; where horns or tusks are in the way, beside the nose instead
    const back = wet ? L * 0.34 : reach + low * L * 0.1, ahead = person ? (kneel ? 0.34 : 0.42) * s.len + L * 0.36 : 0, face: Place = blocked ? { x: at[0] + L * 0.06, y: 0, z: at[2] - L * 0.36, h: Math.PI / 2 + 0.35 } : { x: person ? ahead : Math.max(at[0] + back, front + L * (bow > 0.05 ? 0.24 : 0.14)), y: wet ? at[1] - L * 0.7 : 0, z: person ? -0.05 * L : at[2] * 0.4 - (wet ? 0 : 0.13 * L), h: Math.PI - (person ? 1.2 : wet ? 0.8 : 1) };
    // at its side: a place on the skin that a hand can lie on, near the shoulder. Little ones are met from the far side, so that both can be seen
    const W0 = held({}), tall = Math.max(...W0.filter((_, i) => !headed(i)).map(v => v[1])), zs: 1 | -1 = tall < L * 0.62 && !wet && !person ? -1 : 1, hip = b ? b.spine[b.hip][0] * len : 0, neck = b ? b.spine[b.neck][0] * len : sw!.head * len, tx = wet ? (sw!.head - (sw!.x1 - sw!.x0) * 0.1) * len : snake ? W0[nose][0] - Math.min(1.6, len * 0.2) : hip + (neck - hip) * (big < L * 0.9 ? 0.4 : 0.72), hy = wet ? W0[nose][1] + 0.05 : Math.min(tall * (zs < 0 ? 1 : 0.86), L * 0.74);
    let flank = 0; { let best = 1e9; for (let i = 0; i < n; i++) { if (headed(i) || !soft(i) || stuff(i) === 2) continue; const v = W0[i], d = Math.abs(v[1] - hy) * 2.4 + Math.abs(v[0] - tx) * (tall > L * 1.6 ? 0.35 : 0.9) - v[2] * zs * (zs < 0 ? 0.3 : 1.1); if (d < best) { best = d; flank = i; } } } const f = W0[flank];
    const wide = Math.max(...W0.filter(v => Math.abs(v[0] - f[0] + L * 0.27) < L * 0.2 && v[1] < L).map(v => v[2] * zs), 0), lowSide = wet || person ? 0 : cl((L * 0.6 - f[1]) / (L * 0.34)), side: Place = person ? { ...face } : { x: f[0] - L * (wet ? 0.12 : 0.27), y: wet ? f[1] - L * 0.55 : 0, z: zs * (wet ? Math.abs(f[2]) + L * 0.34 : Math.max(Math.abs(f[2]) + L * 0.15, wide + L * 0.13)), h: wet ? -zs * 0.5 : -zs * 0.62 };
    // (then the hand goes to whatever skin is in front of the child there, and they stand just near enough to reach it)
    let hold = f; if (!wet && !person) { const q = grasp(W0, side, L, snake ? f[1] : Math.min(hy, L * 0.76), i => (!headed(i) || snake) && soft(i) && stuff(i) !== 2); flank = q.i; hold = W0[flank]; side.x += q.dx; side.z += q.dz; }
    // the place beside it on the way: by its shoulder and a little ahead, where the child can be seen
    const chest = b ? neck : tx, st = person ? 0.1 * L : wet ? Math.min(at[0], chest) : chest + (Math.max(0, at[0] - chest)) * (big > L * 1.7 ? 0.45 : 0.2), room = Math.max(...W0.filter(v => Math.abs(v[0] - st) < L * 0.4 && v[1] < L * 1.1).map(v => v[2] * zs), 0) + L * 0.27, station: Place = person ? { x: L * 0.62, y: 0, z: 0.2 * L, h: 0 } : { x: st, y: wet ? W0[nose][1] + 0.1 - L * 0.5 : 0, z: zs * room, h: 0 };
    // (where its eye is as it meets them: the picture keeps that in it)
    let eye = at[0]; for (let i = 0; i < n; i++) if ((stuff(i) === 1 || stuff(i) === 22) && V[i][2] * 1 >= 0) { eye = V[i][0]; break; }
    const both = !person && !blocked && big > L * 0.9;
    return { station, face, side, nose, flank, bow, nod, low, lowSide, both, zs, round: front + L * 0.45, big, person, kneel, wet, snake, soft: gentle, eye, n: stop, noseAt: at, flankAt: hold, seen: [Math.min(station.x, 0) - L * 0.3, station.x + L * 0.34, L * 1.02] }; }
  /** the child's way along: steer for the place, at the pace that takes, and turn to face what they came for */
  private step(t: number, dt: number) { const { go, walked, u, n } = this.time(t), way = this.way(n), L = this.L, k0 = this.plan!.snake && this.plan!.n !== n ? roughOf(this.body.id) : null; if (k0) this.plan = this.think(k0, n); const meet = u > -0.4 && u < OFF - 4.2, P = this.plan!, goal = !meet ? P.station : way === 'face' ? P.face : P.side, p = this.p, va = this.speed * go, dist = walked * this.speed, drift = !meet && !P.wet ? 0.16 * L * Math.sin(t * 0.5) : 0;
    const sw = meet && u > 1 && (P.wet || P.snake) ? this.sway : [0, 0, 0]; let gx = goal.x + drift + sw[0], gz = goal.z + sw[2]; const ahead = way === 'face' && Math.abs(P.face.x - P.station.x) > 0.1 && !P.person;
    // (round the front of its nose, not through it)
    const blocked = P.face.z * P.station.z < -0.02 && way === 'face' && Math.abs(P.face.z) > 0.1; if (blocked && ahead) { if (meet && p.z * P.zs > -0.05 && p.x < P.round - 0.12) { gx = P.round; gz = p.x > P.round - L * 0.5 ? -P.zs * 0.2 : P.station.z; } else if (!meet && u > 0 && p.z * P.zs < 0.1) { gx = P.round; gz = p.x > P.round - 0.15 ? P.station.z : p.z; } else if (!meet && u < 0 && p.z * P.zs < 0) { gx = P.round; gz = P.station.z; } }
    // (on foot they keep to the near side of a head that is on its way down, and are not walked into by it)
    if (meet && way === 'face' && !P.wet && !P.person && P.bow > 0.05 && P.zs > 0) gz += L * 0.75 * cl((goal.x - p.x) / (0.9 * L) - 0.15);
    // (a swimmer goes round under its chin, never across its mouth)
    const go1 = P.face.x + this.sway[0] - P.station.x, under = P.wet && way === 'face' && u > -0.4 && u < OFF ? 1.05 * L * Math.sqrt(Math.sin(Math.PI * cl((p.x - P.station.x) / (go1 || 1), 0, 0.9999))) : 0;
    const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz), far = Math.max(1.25, Math.min(P.wet ? 3.6 : 3.1, Math.hypot(P.face.x - P.station.x, P.face.z - P.station.z) / (P.wet ? 2.2 : 2.4))), k = Math.min(far, d * 1.5) / (d || 1), wx = va + dx * k, wz = dz * k, w = Math.hypot(wx, wz), there = d < 0.05 * L + 0.02 && va < 0.05;
    const aim = there || w < 0.1 || P.wet && meet && d < 0.45 * L ? goal.h : Math.atan2(wz, wx), da = wrap(aim - p.h), spin = cl(da * 5, -3.6, 3.6); p.h = wrap(p.h + spin * dt); this.v = ease(this.v, there ? 0 : w * Math.max(0, Math.cos(da)) ** 2, dt, 0.16);
    if (P.wet && meet && d < 0.45 * L) { p.x += dx * Math.min(1, dt * 4); p.z += dz * Math.min(1, dt * 4); this.v = ease(this.v, 0, dt, 0.2); } else { p.x += (Math.cos(p.h) * this.v - va) * dt; p.z += Math.sin(p.h) * this.v * dt; } if (P.wet) { this.vy = ease(this.vy, (goal.y + sw[1] - under + (meet ? 0 : 0.12 * L * Math.sin(t * 0.7)) - p.y) * (d < L * 0.5 ? 3.2 : 1.8), dt, d < L * 0.5 ? 0.12 : 0.25); p.y += this.vy * dt; }
    if (!P.wet) { this.m.to(dist + p.x, p.z, p.h, dt, aim); this.settle(dt); } this.lag = ease(this.lag, da, dt, 0.3); this.swimGo = ease(this.swimGo, cl(this.v / 0.6), dt, 0.4); this.tip = ease(this.tip, meet && there ? 0.12 : 1, dt, 0.7);
    const close = meet && d < (P.wet ? 0.35 : 0.12) * L + 0.06 && Math.abs(da) < 0.5; this.near = ease(this.near, close ? 1 : 0, dt, 0.16); this.hand = cl(this.hand + (close && u < OFF - 5.4 ? dt / 0.9 : -dt / 0.5)); this.crouch = ease(this.crouch, close && u < OFF - 5.2 ? (way === 'face' ? P.low : P.lowSide) : 0, dt, 0.4); }
  /** stopped with their feet apart, or crossed after turning, they bring them back under themselves, one small step at a time */
  private settle(dt: number) { this.lift = [0, 0]; if (this.m.go > 0.3) { this.foot = -1; return; } if (this.foot < 0) { const i = this.m.out(0) > this.m.out(1) ? 0 : 1; if (this.m.out(i) < 0.03) return; this.foot = i; this.footU = 0; } this.footU += dt / 0.34; this.lift[this.foot] = 0.045 * Math.sin(Math.PI * cl(this.footU)); this.m.home(this.foot, 1 - Math.exp(-dt / 0.07)); if (this.footU >= 1) this.foot = -1; }
  /** move the visit on to `t` seconds */
  to(t: number, all = this.still) { if (this.T < 0) this.T = 0; if (all && t < this.T - 0.5) { this.T = 0; this.p = { ...this.plan!.station }; this.v = this.vy = this.hand = this.crouch = this.near = 0; this.tip = 1; this.picked = -1; this.sway = [0, 0, 0]; this.m = new Mover(BODIES[this.kid.id], this.L, 3); } if (t - this.T > 3 && !all) this.T = t - 0.02; const h = 1 / 60; while (this.T < t) { this.step(this.T, h); this.T += h; } }
  /** the child at this moment, given where the animal's bones are (`N`: its moment) */
  now(t: number, animal: Moment): Told { const P = this.plan!, L = this.L, len = this.s.len, { u, n } = this.time(t), way = this.way(n), p = this.p, k = roughOf(this.body.id)!, M = poseOf(this.body, animal), c = Math.cos(p.h), s = Math.sin(p.h), local = (v: V3): V3 => { const x = v[0] - p.x, z = v[2] - p.z; return [(x * c + z * s) / L, (v[1] - p.y) / L, (-x * s + z * c) / L]; };
    // (once it has come to rest on whichever foot it did: the place on its side that is really in front of them)
    if (way === 'side' && !P.wet && !P.snake && !P.person && u > 1 && u < OFF - 6 && this.picked !== n) { this.picked = n; const W = Array.from({ length: k.pos.length / 3 }, (_, i) => on(k, M, i, len)), y = P.flankAt[1], q = grasp(W, P.side, L, y, i => { const f = Math.round(k.info[i * 4 + 2]); return Math.abs(W[i][1] - y) < 0.12 * L && f !== 1 && f !== 2 && f !== 3 && f !== 4 && f !== 13 && f !== 22; }); if (W[q.i]) { P.flank = q.i; P.side.x += q.dx; P.side.z += q.dz; } }
    const nose = on(k, M, P.nose, len), spot = P.person ? this.palm(u).map((v, i) => v * len + (i === 0 ? L * 0.02 : 0)) as V3 : way === 'face' ? nose : on(k, M, P.flank, len);
    if (P.wet || P.snake) { const was = way === 'face' ? P.noseAt : P.flankAt; this.sway = spot.map((v, i) => cl(v - was[i], -4 * L, 4 * L)) as V3; }   // (in the water nothing keeps still: they go with it)
    // the hand strokes, slowly, along the way the hair or the scales lie
    const pat = this.still ? 0 : sm(1.2, 2.2, this.hand * 2.4) * Math.sin(t * 2.3), T: V3 = P.person ? spot : way === 'face' ? [spot[0] + 0.015, spot[1] + 0.03 * L + 0.02 * L * pat, spot[2]] : [spot[0] + 0.055 * L * pat, spot[1] + 0.02 * L * Math.abs(pat), spot[2] + P.zs * 0.01], h = local(T), both = P.both && way === 'face';
    // where they look: at its eye, mostly; now and then where they are going
    const glance = u > 0 && u < OFF - 3.4 ? 1 : this.still ? 1 : sm(0.1, 0.5, Math.sin(t * 0.9 + 0.6)), E = local(P.person ? [0.02, len * (P.kneel && u > 1 ? 0.62 : 0.9), 0] : nose), yaw = cl(-Math.atan2(E[2], Math.max(E[0], -0.2)), -1.05, 1.05) * glance * (way === 'face' && u > 1.5 && u < OFF - 4 ? 0.35 : 1), up = cl(Math.atan2(E[1] - 0.86 * (1 - 0.35 * this.crouch), Math.max(0.25, Math.hypot(E[0], E[2]))), -0.6, 0.62) * glance; if (this.still) { this.lookY = yaw; this.nodY = up; } else { const dt = cl(t - this.last, 0, 0.2); this.lookY = ease(this.lookY, yaw, dt, 0.35); this.nodY = ease(this.nodY, up, dt, 0.35); } this.last = t;
    // pleased: two small jumps, before they go on; and a skip in the step on the way back and now and then as they walk
    const J = (u - (OFF - 4.9)) / 0.42, joy = !this.still && !P.wet && u < OFF - 3.9 && J > 0 && J < 2 ? Math.sin(Math.PI * (J % 1)) : 0, glad = !this.still && !P.wet ? sm(0, 0.35, J) * (1 - sm(1.8, 2.4, J)) : 0, skip = this.still || P.wet ? 0 : u > OFF - 4 ? 0.9 : u < 0 && hash(n, 5) > 0.35 ? sm(-5.6, -5, u) * (1 - sm(-2.6, -2, u)) : 0, e = this.hand * this.hand * (3 - 2 * this.hand);
    const push = P.person || P.wet ? 0 : this.nudge(u) * this.near, laugh = this.still || P.wet ? 0 : sm(6, 6.4, u) * (1 - sm(7.8, 8.4, u)) * this.near;
    const hands = glad > 0.02 ? { k: Math.max(glad, 0), R: [0.13, 1.06 + 0.05 * joy, 0.2] as V3, L: [0.13, 1.06 + 0.05 * joy, -0.2] as V3 } : e > 0.01 ? { k: e, R: h, ...(both ? { L: [h[0], h[1] - 0.05, h[2] - 0.13] as V3 } : {}) } : undefined;
    const more: Partial<Now> = { seed: 3, still: false, look: this.lookY, nod: this.nodY * 0.85 + 0.04 + 0.1 * laugh + 0.035 * laugh * Math.sin(t * 17), lie: this.crouch, lift: this.lift, stoop: this.still || P.wet ? 0 : 0.045 * e * (1 - this.crouch) - 0.06 * push + 0.008 * laugh * Math.sin(t * 17 + 0.8), hop: joy * 0.075, skip, hands };
    const N: Now = P.wet ? { t, go: this.swimGo, phase: 0, swim: 1, tip: 0.1 + 1.28 * this.tip, ...more, look: this.lookY * 0.7, nod: 0.5 * this.tip + this.nodY * 0.4 } : this.m.now(t, more);
    return { at: { ...p }, go: this.v, N, meet: sm(0.2, 2.8, u) * (1 - sm(OFF - 4.4, OFF - 1.6, u)), way, touch: e }; }
  /** how far the child's hand is from the place on the animal it goes to, metres (for the checks) */
  gap(q: Told, animal: Moment) { const P = this.plan!, L = this.L, p = q.at, len = this.s.len, kid = BODIES[this.kid.id], M = pose3(kid, q.N), b = bonesOf(kid).indexOf('palmR') * 12, r = kid.person!.tip, h = [0, 1, 2].map(i => (M[b + i * 4] * r[0] + M[b + i * 4 + 1] * r[1] + M[b + i * 4 + 2] * r[2] + M[b + i * 4 + 3]) * L), c = Math.cos(p.h), s = Math.sin(p.h), at = P.person ? this.palm(this.time(this.last).u).map(v => v * len) : on(roughOf(this.body.id)!, poseOf(this.body, animal), q.way === 'face' ? P.nose : P.flank, len); return Math.hypot(p.x + h[0] * c - h[2] * s - at[0], p.y + h[1] - at[1], p.z + h[0] * s + h[2] * c - at[2]); }
  /** what the picture closes in on when they meet: from where to where along it, and how high, metres. Face to face it holds the animal's eye as well as the child */
  focus(way: 'face' | 'side'): { from: number; to: number; y: number; z: number } { const P = this.plan!, L = this.L, g = way === 'face' ? P.face : P.side; return P.person ? { from: -0.3 * L, to: g.x + 0.3 * L, y: 0, z: 0 } : way === 'face' ? { from: Math.max(Math.min(P.eye, g.x - L * 0.9), g.x - L * 3) - L * 0.22, to: g.x + L * 0.36, y: g.y + L * 0.5, z: g.z } : { from: g.x - L * (P.big > L * 1.3 ? 1.1 : 0.9), to: g.x + L * (P.big > L * 1.3 ? 1.9 : 1.2), y: g.y + L * 0.5, z: g.z }; }
}
