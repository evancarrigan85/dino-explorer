// An outing, for the picture of it (Stroll.tsx) and for the films and checks of it (app/scripts/party.mjs): one animal in its own land, the children and the dog who go along with it (party.ts), and the camera, which goes with
// them as one more friend would: low, a little ahead, all of the animal and its country first; then close, when they stop to meet, near enough to read their faces, with everybody and the animal's head in the picture; and then
// back again. Given a second, it says what the stage must paint. It knows nothing of the page.
import type { Sheet } from './draw';
import { hash, solidOf } from './crowd';
import { BODIES } from './body/plans';
import { roughOf } from './body/paint';
import type { Being, Layer, Scene } from '../engine/stage';
import { going, Party, printsOf, treads, type Faults, type Out, type SceneId, type Shown } from './party';
import { swimOf } from './body/swim';
import { lidOf } from './body/paint';
import { leafOf } from './leaf';
import type { Walkers } from './walkers';

const mix = (a: number, b: number, u: number) => a + (b - a) * u; export const FOV = 0.66; const LEAD = 14, TY = Math.tan(FOV / 2);
/** from which side we see each little scene, radians, + from ahead of the animal: where they stand before its nose we come round to its shoulder, and see their faces */
const FROM: Partial<Record<SceneId, number>> = { hello: -0.38, copycat: -0.38, small: -0.3, upyougo: -0.3, nose: -0.22, looking: -0.42 };
export interface Now2 { S: Scene; q: Shown; lid: number; go: number; u: number; n: number; faults: () => Faults }
export class Outing {
  readonly P: Party; readonly body: Sheet; readonly seed: number; readonly X0: number; private pose: ReturnType<typeof going>; private span: [number, number, number] | null = null; private near = new Map<number, ReturnType<Party['focus']>>(); private eyes: number; private T: ReturnType<typeof treads>;
  /** `ground`: how high the land is at a place; `under`: it is the floor of a sea */
  constructor(public s: Sheet, public land: string, who: Walkers, public still: boolean, public under: boolean, private ground: (x: number, z: number) => number, private boat?: (at: NonNullable<Party['afloat']>, X: number) => Layer[]) { const id = s.id, c = (i: number) => id.charCodeAt(i); this.body = solidOf(s)!; this.seed = hash(id.length, c(0), c(id.length - 1)) * 40; this.X0 = this.seed * 31;   /* (each has its own stretch of the country) */ this.pose = going(s, this.body, this.seed); this.eyes = Math.floor(hash(id.length, c(1), c(id.length - 2)) * 3); this.T = treads(this.body, s.len);
    this.P = new Party(s, this.body, who, (e, d, go, t) => this.pose(e, d, go, t, true).N, still, { wet: under, print: printsOf(this.body, s.len, this.X0) }); }
  ready() { return this.P.ready(); }
  /** the depth they swim at, by the floor under them */
  private get deep() { return this.ground(this.X0, 0) + 2.6 + Math.min(4, this.s.len * 0.16); }
  /** from where to where the animal and they reach along the way, and how high */
  private wide(): [number, number, number] { if (this.span) return this.span; const P = this.P.plan!, k = roughOf(this.body.id)!, n = k.pos.length / 3, len = this.s.len, g = this.P.seen; let l = 0, r = 0, up = 0; for (let i = 0; i < n; i++) { l = Math.min(l, k.pos[i * 3]); r = Math.max(r, k.pos[i * 3]); up = Math.max(up, k.pos[i * 3 + 1]); } const q = P.snake ? [P.noseAt[0] - len * 0.6, P.noseAt[0], this.P.tall] : [l * len, r * len, up * len]; return this.span = [Math.min(q[0], g.from), Math.max(q[1], g.to), Math.max(q[2], this.P.tall)]; }
  /** where the camera is. `e`: 0 all of them and the land, 1 close on those who meet; ax: how far the animal has come; aspect: how wide the picture is for its height */
  private shot(t: number, e: number, n: number, ax: number, aspect: number): Scene['eye'] & { D: number; low: number } { const P = this.P.plan!, L = this.P.tall, [l, r, up] = this.wide(), g = this.P.seen, tx = TY * aspect, eyes = this.eyes, a = (P.snake ? 0.95 : [0.42, 0.62, 0.26][eyes]) + 0.20 * Math.sin(t * 0.052 + this.seed); let C = this.near.get(n); if (!C) { if (this.near.size > 20) this.near.clear(); this.near.set(n, C = this.P.focus(n)); }
    const D1 = Math.max((r - l) * (0.54 * Math.cos(a) / tx + 0.5 * Math.sin(a)), up * 0.66 / TY, 3.2) + Math.max(0, g.z - 0.9) * (P.snake ? 1.9 : 0.8), y1 = [Math.min(Math.max(0.6, up * 0.24), 2.2), D1 * 0.26 + 0.5, Math.min(Math.max(0.42, up * 0.10), 1.1)][P.snake ? 1 : eyes], D2 = Math.max((C.to - C.from + 0.24) * 0.5 / tx, L / (2 * TY * 0.66), C.up / (2 * TY * 0.80)) + Math.max(0, C.zn - C.z), a2 = P.person ? 0.05 : this.under ? 0.12 : FROM[this.P.sceneAt(n)] ?? 0.12, k = D2 / D1 + 0.02 < 1 ? e : e * 0.4;
    const D = Math.exp(mix(Math.log(D1), Math.log(Math.min(D1, D2)), k)), th = mix(a, a2, k), v = D1 - D2 > 0.3 ? 1 - (D - D2) / (D1 - D2) : k, ex = mix((l + r) / 2, (C.from + C.to) / 2, v), ez = mix(0, C.z, v), X = this.X0 + ax + ex, at: [number, number, number] = [X + Math.sin(th) * D, 0, ez + Math.cos(th) * D], foot = mix([0.60, 0.52, 0.70][eyes], 0.84, k);
    if (this.under) { const Y = this.deep, y = Y + mix(0, C.y, v); at[1] = Math.max(y - mix(0.10 * D, 0, k), this.ground(at[0], at[2]) + 0.7); return { at, to: [X, y + mix(0.02 * D, 0, k), ez], fov: FOV, D, low: Y }; }
    at[1] = Math.max(mix(y1, Math.max(0.72, Math.min(1.1, C.up * 0.6)), k), this.ground(at[0], at[2]) + 0.45); const phi = Math.atan(-at[1] / D) + Math.atan(foot * TY); return { at, to: [X, at[1] + D * Math.tan(phi), ez], fov: FOV, D, low: 0 }; }
  private told = NaN;
  private then(t: number) { const P = this.P, T = P.time(t), go = this.still ? 0 : T.go, dist = T.walked * P.speed / this.s.len; P.to(t); this.told = t; const a = this.pose(P.extra(T.u, T.n, t, dist, go), dist, go, t, this.still); return { T, go, dist, a, q: P.now(t, a.N) }; }
  /** come to `t` seconds by living what leads up to it (they walk there on their own feet, and it plants its own), for no longer than `ms` at a time: false if there is more to live yet */
  live(t: number, ms = 1e9): boolean { if (!this.P.ready()) return false; if (!(t > this.told - 0.5 && t - this.told < 1.5)) { if (!(t > this.told && t - this.told < LEAD + 6)) this.told = Math.max(0, t - LEAD) - 0.1; const end = performance.now() + ms; while (this.told < t - 0.15) { this.then(this.told + 0.1); if (performance.now() > end) return this.told > t - 0.15; } } return true; }
  /** the whole of it at `t` seconds of the visit; null until everybody has a body */
  at(t: number, aspect: number): Now2 | null { const P = this.P, s = this.s, len = s.len; if (!P.ready()) return null; this.live(t); const { T, go, dist, a, q } = this.then(t), ax = dist * len, X = this.X0 + ax, Y = this.under ? this.deep : undefined, one = P.each * P.speed / len, off = s.nest ? Math.round(dist / one) * one - dist : 9, e = this.still ? 0.85 : q.meet, eye = this.shot(t, e, T.n, ax, aspect), far = this.shot(t, 0, T.n, ax, aspect).at, close = this.shot(t, 1, T.n, ax, aspect), C = this.near.get(T.n)!, [l, r] = this.wide(), hold = q.all.find(o => o.id === P.lead)!;
    const who: Being[] = [{ a, x: X, z: 0, y: Y, h: this.under && !this.still ? 0.10 * Math.sin(t * 0.29 + this.seed) * (1 - e) : 0, len }, ...q.all.map((o: Out): Being => ({ a: { s: o.s, N: o.N, V: a.V, S: 100 }, x: X + o.x, z: o.z, y: Y !== undefined ? Y + o.y : o.y > 0.001 ? this.ground(X + hold.x, hold.z) + o.y : undefined, h: o.h, len: o.L }))], tr = this.T;
    const leaf = this.under ? null : P.ways.thing(T.u, T.n), S: Scene = { land: this.land, eye, t, who, ...(tr && !this.under ? { tread: [X - len * 0.05, tr.stride, tr.apart, tr.r, tr.toes] as Scene['tread'] } : {}), clear: { z: Math.min(far[2] - 0.5, close.at[2] + 1), eye: far }, ...(Math.abs(off) < 4 ? { nest: [X + off * len, 0, len * 0.27] as Scene['nest'] } : {}), mid: [X + mix((l + r) / 2, (C.from + C.to) / 2, e), (Y || 0) + 0.8, mix(0, C.z, e)], reach: mix(Math.max(7, (r - l) * 0.75 + 2), Math.max(6, Math.min(14, (C.to - C.from) * 1.4 + 3)), e), ...(leaf ? { layers: [leafOf(leaf, X, this.ground(X + leaf.x, leaf.z))] } : {}), ...(P.afloat && this.boat ? { layers: this.boat({ ...P.afloat, y: Y! + P.afloat.y }, X) } : {}) };
    return { S, q, lid: lidOf(this.body, BODIES[this.body.id] || swimOf(this.body)!, a.N), go, u: T.u, n: T.n, faults: () => P.faults(q) }; }
}
export type { Out, SceneId };
