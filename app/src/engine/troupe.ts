// Everybody in a place, and where they are at any moment (docs/ENGINE.md). “Every animal has a personality, behaviors, loops, and a purpose.” “Herd animals huddle up and move together to different places so that
// there's food … Animals go to the water's edge to drink sometimes.” (Evan) A band is one animal or a herd of a kind. It has a round: a ring of places on the land where it stops, and what it does at each; its mind
// (mind.ts) says when it does what, and how far it has walked says where on its round it is. Its round takes as long as the scene's (or a whole share of it), so what the words under the picture say is true each time.
//   const T = new Troupe(place, ground);   T.at(t, events) → everybody: where, which way, doing what
// Worked out, not remembered: the same second is the same place for everyone, however it is reached.
import { mind, hash, describe, type Thinker, type Thought } from './mind';
import type { Character, Doing, Event, Sec, Shot } from './types';
import type { Land, LandElements } from './elements';
import type { Air } from '../land/world';

/** a stop on its round: where (metres; for a swimmer or a flier the third number is how high above the ground under it), what it does there and for how many seconds (at its own pace), and which way it faces meanwhile
 *  (radians, 0 towards +x, growing towards +z). With nothing to do, it is only a bend in the way */
export interface Stop { at: [x: number, z: number, up?: number]; do?: [Doing, Sec][]; face?: number }
export interface Band {
  id: string;
  /** which of the scene's animals it is (content/dioramas, `cast`), which body it wears (creatures), and who it is (content/characters) */
  name: string; sheet: string; who: Character;
  /** metres from nose to tail; how many grown ones, how many young, and how big those are for a grown one */
  len: number; n?: number; young?: number; small?: number;
  round: Stop[]; seed: number;
  /** how it gets about: a walk, unless it swims, soars, wades, creeps or goes its rounds. And how many times round while the scene goes round once */
  goes?: Doing; times?: number;
  /** seconds into the scene that it comes to its first stop; how much room they give one another (lengths); do they stand in a row (along the water, say) or anyhow */
  starts?: Sec; room?: number; row?: boolean }
/** what the camera is asked for, and when (seconds into the round); `who`: bands, by id; `one`: only the nth of the first of them; `still`: a good one to hold for people who ask for less motion */
export interface Cue { at: Sec; kind: Shot['kind']; who: string[]; one?: number; /** from a rise, so many metres up (types.ts, Shot) */ up?: number }
/** one place, whole: its land, its elements, everybody in it and what the camera is asked for */
export interface Place { id: string; land: string; /** seconds once round */ round: Sec; bands: Band[]; cues: Cue[]; elements: Partial<Land>; seed: number;
  /** who looks up when who goes by, and from how many metres */
  notice?: [watcher: string, passer: string, metres: number][];
  /** a good second to hold it at, for people who ask for less motion */
  still: Sec;
  /** what else is painted here (engine/stage.ts, Layer), made when the place is first shown */
  /** what the air does while the round goes round: from each of these to the next, and from the last to the first (land/world.ts, Air; the sun itself stands still). Rain here is rain on the water and on their backs too */
  sky?: { at: Sec; air: Partial<Air> }[];
  layers?: (T: Troupe, E: LandElements) => import('./stage').Layer[] }
/** one animal at a moment. x, z: where its hips are; h: which way it faces; far: how many metres it has come; go: how much of a walk it is in; up: a swimmer's or a flier's height above the ground (undefined: it stands on it) */
export interface One { id: string; band: Band; i: number; young: boolean; len: number; hip: number; x: number; z: number; h: number; up?: number; climb: number; far: number; go: number }

const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const cr = (a: number, b: number, c: number, d: number, u: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);

/** the way round: a smooth closed line through the stops, measured, so that metres walked say where on it one is */
class Way { readonly P: [number, number, number][] = []; readonly S: number[] = [0]; readonly stops: number[] = []; readonly long: number;
  constructor(R: Stop[]) { const n = R.length, B = 24, at = (i: number) => R[((i % n) + n) % n].at; if (n < 2) { this.P.push([at(0)[0], at(0)[1], at(0)[2] ?? 0]); this.stops.push(0); this.long = 0; return; }
    for (let i = 0; i < n; i++) { this.stops.push(this.S[this.S.length - 1]); const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = i ? 1 : 0; k <= B; k++) { const u = k / B, p: [number, number, number] = [cr(a[0], b[0], c[0], d[0], u), cr(a[1], b[1], c[1], d[1], u), (b[2] ?? 0) + ((c[2] ?? 0) - (b[2] ?? 0)) * u * u * (3 - 2 * u)], q = this.P[this.P.length - 1]; if (q) this.S.push(this.S[this.S.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); this.P.push(p); } } this.long = this.S[this.S.length - 1]; }
  at(s: number): [number, number, number] { if (!this.long) return this.P[0]; const q = s - Math.floor(s / this.long) * this.long; let a = 0, b = this.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.S[m] <= q) a = m; else b = m; } const u = (q - this.S[a]) / (this.S[b] - this.S[a] || 1), A = this.P[a], Z = this.P[b]; return [A[0] + (Z[0] - A[0]) * u, A[1] + (Z[1] - A[1]) * u, A[2] + (Z[2] - A[2]) * u]; }
}
/** where one of them keeps among the others: how far behind the first and to its side as they walk (metres), and its own spot where they stop */
interface Keep { lag: number; side: number; sx: number; sz: number; turn: number }
interface Member { i: number; young: boolean; mum?: number; len: number; hip: number; m: Thinker; k: Keep }

/** one band on its round */
export class Company { readonly all: Member[] = []; readonly way: Way; private shift = 0; private beats: { stop: number; from: number; to: number }[] = []; private L: number; readonly pace: number; readonly trouble: string[] = [];
  constructor(readonly band: Band, round: Sec, hipOf: (sheet: string, len: number) => number, E: LandElements | null) { const B = band, n = B.n ?? 1, L = this.L = B.len, hip = Math.max(0.05, hipOf(B.sheet, L)), R = B.round, way = this.way = new Way(R), going = B.goes ?? 'walk', herd = { n, hip }, stops = R.map((s, j) => j).filter(j => R[j].do?.length), lasts = round / (B.times ?? 1), small = B.small ?? 0.45;
    // its loop: what it does at each stop, and between them the way. The seconds of each walk are worked out from the metres, by its own easy pace; what is left of the round is shared out among the stops
    const loop: [Doing, Sec][] = [], legs: number[] = [], dist: number[] = []; stops.forEach((j, g) => { const from = loop.length; for (const [d, s] of R[j].do!) loop.push([d, s]); if (way.long) { legs.push(loop.length); loop.push([going, 20]); const a = way.stops[j], b = g + 1 < stops.length ? way.stops[stops[g + 1]] : way.long + way.stops[stops[0]]; dist.push(b - a); } this.beats.push({ stop: j, from, to: loop.length }); });
    const make = () => mind({ ...B.who, loop: loop.map(b => [...b] as [Doing, number]) }, B.seed, hip, { i: 0, herd }), own = loop.map(b => b[1]); let m = make(); if (!loop.length) throw Error(B.id + ' has nothing to do');
    for (let q = 0; q < 7; q++) { const { each, lasts: T } = m.road; let walks = 0; legs.forEach((j, g) => { const drift = each.slice(this.beats[g].from, j).reduce((s, v) => s + v, 0), per = each[j] / Math.max(1, loop[j][1] - 2.2); loop[j][1] = Math.max(3.3, 2.2 + Math.max(0.1, dist[g] - drift) / Math.max(1e-6, per)); walks += loop[j][1]; }); const K = T / loopSum(m.c.loop), rest = lasts / K - walks, had = own.reduce((s, v, j) => legs.includes(j) ? s : s + v, 0); const z = rest / had; if (z < 0.35) { if (q === 6) this.trouble.push(`${B.id} has too far to walk: ${Math.round(walks * K)} of its ${Math.round(lasts)} seconds`); } own.forEach((s, j) => { if (!legs.includes(j)) loop[j][1] = Math.max(2, s * Math.max(0.2, z)); }); m = make(); }
    this.pace = m.pace; const { starts } = m.road; this.shift = starts - (B.starts ?? 0);
    // where each keeps. Those in front go first; two and two, never in step, the young ones on the inside by their mothers
    const room = B.room ?? 1; for (let i = 0; i < n; i++) { const r = (a: number) => hash(Math.floor(B.seed * 97) + i, a, 5) - 0.5, row = Math.floor((i + 1) / 2), s = i ? (i % 2 ? 1 : -1) : 0, a = i * 2.39996 + B.seed, q = Math.sqrt(i) * L * 0.80 * room; this.all.push({ i, young: false, len: L * (1 - 0.1 * Math.max(0, r(1))), hip, m, k: { lag: row * L * 0.80 * room + (i && i % 2 ? 0 : i ? 0.3 * L : 0) + r(2) * L * 0.12 * (i ? 1 : 0), side: s * L * (row % 2 ? 0.34 : 0.68) + r(3) * L * 0.06, sx: B.row ? r(4) * L * 0.25 : i ? Math.cos(a) * q : 0, sz: B.row ? (i % 2 ? 1 : -1) * row * L * 0.55 * room : i ? Math.sin(a) * q * 0.8 : 0, turn: B.row ? r(6) * 0.3 : i ? r(6) * 1.1 : r(6) * 0.3 } }); }
    for (let y = 0; y < (B.young ?? 0); y++) { const mum = this.all[Math.min(n - 1, n > 1 ? 1 + y * 2 % (n - 1) : 0)], s = y % 2 ? -1 : 1, l = L * small; this.all.push({ i: n + y, young: true, mum: mum.i, len: l, hip: hip * small, m, k: { lag: mum.k.lag + L * 0.12 + l * 0.2, side: mum.k.side + s * (L * 0.15 + l * 0.22), sx: mum.k.sx - L * 0.10, sz: mum.k.sz + s * (L * 0.19 + l * 0.32), turn: mum.k.turn + s * 0.35 } }); }
    const c = { ...B.who, loop: loop.map(b => [...b] as [Doing, number]) }; for (const o of this.all) { o.m = mind(c, B.seed, o.hip, { i: o.i, herd, mum: o.mum, where: t => this.spot(o, t - this.shift), wind: E ? (x, z, t) => E.wind(x, z, t - this.shift) : undefined, who: (by, t) => this.sees?.(by, t - this.shift) ?? null }); } }
  /** where somebody of another band is, so that eyes can follow them (set by the troupe) */
  sees?: (by: string | undefined, t: Sec) => { x: number; z: number } | null;
  private late(L: readonly Event[]) { if (!L.length) return L; let q = this.moved.get(L); if (!q || q.length !== L.length) this.moved.set(L, q = L.map(e => this.own(e))); return q; }
  private moved = new WeakMap<readonly Event[], Event[]>(); private one = new WeakMap<Event, Event>(); private own(e: Event) { let q = this.one.get(e); if (!q) this.one.set(e, q = { ...e, at: e.at + this.shift }); return q; }
  thought(o: Member, t: Sec, L: readonly Event[]): Thought { return o.m.at(t + this.shift, this.late(L)); }
  past(o: Member, t: Sec, L: readonly Event[]) { return o.m.past(t + this.shift, this.late(L)); }
  far(o: Member, t: Sec, L: readonly Event[]) { return o.m.road.from + o.m.far(t + this.shift, this.late(L)); }
  /** its place on the land when it has come `s` metres round */
  private put(o: Member, s: number): { x: number; z: number; up: number; h: number; near: number } { const W = this.way, R = this.band.round, k = o.k, L = this.L; if (!W.long) { const f = R[0].face ?? 0, c = Math.cos(f), n = Math.sin(f); return { x: W.P[0][0] + k.sx * c - k.sz * n, z: W.P[0][1] + k.sx * n + k.sz * c, up: W.P[0][2], h: f + k.turn, near: 1 }; }
    const spot = (s: number): [number, number, number, number, number] => { // (on the way: behind the first and to the side; at a stop: on its own spot. From one to the other by degrees, as it comes up)
      let best = 1e9, j = 0, d = 0; for (const b of this.beats) { const z = s - W.stops[b.stop], g = z - Math.round(z / W.long) * W.long; if (Math.abs(g) < Math.abs(best)) { best = g; j = b.stop; } } d = Math.abs(best); const reach = Math.max(2.5 * L, 2.6 * (Math.abs(k.lag) + Math.hypot(k.sx, k.sz) * 0.7)), leg = this.beats.length > 1 ? 0.5 * W.long / this.beats.length : W.long / 2, w = 1 - sm(0, Math.min(reach, leg * 1.3), d - 0.12 * L), a = s - k.lag * (1 - w), p = W.at(a), q = W.at(a + 0.2), r = W.at(a - 0.2), tx = q[0] - r[0], tz = q[1] - r[1], l = Math.hypot(tx, tz) || 1, f = R[j].face ?? Math.atan2(W.at(W.stops[j] + 0.3)[1] - W.at(W.stops[j] - 0.3)[1], W.at(W.stops[j] + 0.3)[0] - W.at(W.stops[j] - 0.3)[0]), c = Math.cos(f), n = Math.sin(f);
      return [p[0] - tz / l * k.side * (1 - w) + (k.sx * c - k.sz * n) * w, p[1] + tx / l * k.side * (1 - w) + (k.sx * n + k.sz * c) * w, p[2], f + k.turn, 1 - sm(0.05 * L, 0.9 * L, d)]; };
    const e = 0.12 * L + 0.1, a = spot(s - e), b = spot(s + e), m = spot(s), dx = b[0] - a[0], dz = b[1] - a[1], t = Math.atan2(dz, dx); return { x: m[0], z: m[1], up: m[2], h: t + wrap(m[3] - t) * m[4], near: m[4] }; }
  spot(o: Member, t: Sec): { x: number; z: number; h: number } { return this.put(o, o.m.road.from + o.m.far(t + this.shift)); }
  one_(o: Member, t: Sec, L: readonly Event[]): One { const s = this.far(o, t, L), p = this.put(o, s), v = (this.far(o, t + 0.15, L) - this.far(o, t - 0.15, L)) / 0.3, up = this.band.round[0].at[2] !== undefined, q = up ? this.put(o, s + 0.5).up - this.put(o, s - 0.5).up : 0; return { id: this.band.id + o.i, band: this.band, i: o.i, young: o.young, len: o.len, hip: o.hip, x: p.x, z: p.z, h: p.h, up: up ? p.up : undefined, climb: q * cl(v), far: s, go: cl(v / (this.pace || 1)) }; }
}
const loopSum = (L: readonly [Doing, number][]) => L.reduce((s, b) => s + b[1], 0);

/** Nobody walks through anybody: each is a row of three rounds along its back, and where two would overlap both make way, the lighter one more. All at once and softly, a few times over, so that it depends only on where they are, and nobody jumps */
function apart(L: One[]): One[] { const R = (o: One) => (o.young ? 0.11 : 0.15) * o.len, P = L.map(o => ({ x: o.x, z: o.z })), U = [-0.32, 0, 0.32]; for (let q = 0; q < 14; q++) { const D = L.map(() => [0, 0]); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], reach = (a.len + b.len) * 0.62; if (Math.abs(P[i].x - P[j].x) > reach || Math.abs(P[i].z - P[j].z) > reach) continue; const high = 1 - sm(0.12, 0.3, Math.abs((a.up ?? 0) - (b.up ?? 0)) / (a.len + b.len) * 2); if (high <= 0) continue; const m = b.len * b.len / (a.len * a.len + b.len * b.len), need = R(a) + R(b); let most = 0; for (const u of U) for (const v of U) { const dx = P[i].x + Math.cos(a.h) * a.len * u - P[j].x - Math.cos(b.h) * b.len * v, dz = P[i].z + Math.sin(a.h) * a.len * u - P[j].z - Math.sin(b.h) * b.len * v, d = Math.hypot(dx, dz), over = need - d; if (over <= 0) continue; most = Math.max(most, over); const k = 0.5 * over * high * sm(0, 0.25 * need, over + 0.12 * need) / Math.max(d, 0.25 * need); D[i][0] += dx * k * m; D[i][1] += dz * k * m; D[j][0] -= dx * k * (1 - m); D[j][1] -= dz * k * (1 - m); }
    if (most > 0) { const X = P[i].x - P[j].x, Z = P[i].z - P[j].z, l = Math.hypot(X, Z), w = sm(0, 0.3 * need, l), x = X / (l || 1) * w - Math.sin(b.h) * (1 - w), z = Z / (l || 1) * w + Math.cos(b.h) * (1 - w), k = 0.4 * most * high; D[i][0] += x * k * m; D[i][1] += z * k * m; D[j][0] -= x * k * (1 - m); D[j][1] -= z * k * (1 - m); } }   // (two that lie across each other are pushed every way at once, and would stay: so also straight apart)
     D.forEach((d, i) => { P[i].x += d[0]; P[i].z += d[1]; }); } L.forEach((o, i) => { o.x = P[i].x; o.z = P[i].z; }); return L; }
export class Troupe { readonly bands: Company[]; private heard = new Map<number, Map<string, Event[]>>();
  constructor(readonly place: Place, hipOf: (sheet: string, len: number) => number, readonly E: LandElements | null) { this.bands = place.bands.map(b => new Company(b, place.round, hipOf, E)); for (const c of this.bands) c.sees = (by, t) => { const o = by && this.bands.find(q => q.band.id === by); return o ? o.spot(o.all[0], t) : null; }; }
  /** what everybody has noticed lately: those who go by, and thunder. Block by block, 40 seconds each, worked out from where the bands are; so it is the same list whenever it is asked for */
  private block(n: number): Map<string, Event[]> { let M = this.heard.get(n); if (M) return M; M = new Map(); const D = 40, put = (id: string, e: Event) => { const L = M!.get(id) || []; L.push(e); M!.set(id, L); }; for (const [a, b, r] of this.place.notice || []) { const A = this.bands.find(q => q.band.id === a), B = this.bands.find(q => q.band.id === b); if (!A || !B) continue; const gap = (t: Sec) => { const p = A.spot(A.all[0], t), q = B.spot(B.all[0], t); return Math.hypot(p.x - q.x, p.z - q.z); }; let was = gap(n * D - 1) < r; for (let i = 0; i < D; i++) { const t = n * D + i, now = gap(t) < r; if (now && !was) { const q = B.spot(B.all[0], t); put(a, { at: t, what: 'passer', x: q.x, z: q.z, by: b }); } was = now; } }
    const T = this.E?.heard(n * D, n * D + D) || []; for (const c of this.bands) for (const e of T) put(c.band.id, e); if (this.heard.size > 12) this.heard.clear(); this.heard.set(n, M); return M; }
  /** all that one of them has to do with: what the land brought, and what fingers did (`own`: by the animal's id) */
  news(id: string, band: string, t: Sec, own?: ReadonlyMap<string, readonly Event[]>): readonly Event[] { const n = Math.floor(t / 40), key = id + '|' + n, mine = own?.get(id), had = this.lists.get(key); if (had && had.mine === mine && had.many === (mine?.length ?? 0)) return had.L; const L = [...this.block(n - 1).get(band) || [], ...this.block(n).get(band) || [], ...mine || []].sort((a, b) => a.at - b.at); if (this.lists.size > 400) this.lists.clear(); this.lists.set(key, { L, mine, many: mine?.length ?? 0 }); return L; }
  private lists = new Map<string, { L: Event[]; mine?: readonly Event[]; many: number }>();
  /** everybody, at a moment */
  at(t: Sec, own?: ReadonlyMap<string, readonly Event[]>): One[] { const L: One[] = []; for (const c of this.bands) for (const o of c.all) L.push(c.one_(o, t, this.news(c.band.id + o.i, c.band.id, t, own))); return apart(L); }
  /** what one of them has on its mind */
  mind(o: One, t: Sec, own?: ReadonlyMap<string, readonly Event[]>) { const c = this.bands.find(q => q.band === o.band)!, m = c.all[o.i], L = this.news(o.id, o.band.id, t, own); return { mood: c.thought(m, t, L), past: c.past(m, t, L) }; }
  says(o: One, t: Sec, own?: ReadonlyMap<string, readonly Event[]>) { return describe(this.mind(o, t, own).mood, o.band.who); }
  /** what the camera has been asked for by `t` (a herd is shown by the first few of it, and fewer on a narrow screen: the rest walk in and out of the picture, or they would all be specks): the place's cues, round after round; `asked` ones (a reader picked somebody) come over them until they are let go */
  shots(t: Sec, tall: (o: One) => number, aspect = 1.6, picks: readonly { id: string; since: Sec; until: Sec }[] = [], own?: ReadonlyMap<string, readonly Event[]>): Shot[] { const { round, cues } = this.place, most = aspect < 0.9 ? 2 : aspect < 1.3 ? 3 : 5, seen = new Map<string, Shot['who'][number]>(), where = (c: Company, o: Member) => { const id = c.band.id + o.i; let q = seen.get(id); if (!q) { const p = c.one_(o, t, this.news(id, c.band.id, t, own)); seen.set(id, q = { x: p.x, z: p.z, len: p.len, tall: tall(p), h: p.h }); } return q; }, who = (c: Cue) => c.who.flatMap(id => { const b = this.bands.find(q => q.band.id === id); return b ? (c.one !== undefined ? b.all.slice(c.one, c.one + 1) : b.all.filter(o => (o.young ? o.mum! : o.i) < most)).map(o => where(b, o)) : []; });
    // (only the last few count: the camera has forgotten what was asked for a minute ago)
    const Q: { since: Sec; kind: Shot['kind']; c?: Cue; id?: string }[] = [], m = Math.floor(t / round); for (const g of [m - 1, m]) for (const c of cues) { const since = g * round + c.at; if (since <= t && since >= 0) Q.push({ since, kind: c.kind, c }); } while (Q.length > 1 && Q[1].since < t - 45) Q.shift();
    for (const p of picks) { if (p.since > t) continue; for (let i = Q.length; i--;) if (Q[i].since > p.since && Q[i].since < p.until) Q.splice(i, 1); Q.push({ since: p.since, kind: 'along', id: p.id }); if (p.until <= t) { const c = cues.filter(q => q.at <= p.until % round).pop() ?? cues[0]; Q.push({ since: p.until, kind: 'wide', c }); } } Q.sort((a, b) => a.since - b.since);
    return Q.map(q => { if (q.c) return { who: who(q.c), kind: q.kind, since: q.since, up: q.id || q.kind !== q.c.kind ? 0 : q.c.up }; for (const b of this.bands) for (const o of b.all) if (b.band.id + o.i === q.id) return { who: [where(b, o)], kind: q.kind, since: q.since }; return { who: who(cues[0]), kind: q.kind, since: q.since }; }); }
}
