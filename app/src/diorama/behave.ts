// How the animals of a diorama decide what to do (Evan, 21 Dec 2026, sharing a film of a buffalo and an egret “driven by real-time decision-making
// through code, not pre-scripted animations”). Until then each walked a fixed round and none took any notice of another.
//
// Each animal that walks looks about it and chooses: where to go next on its own ground, when it has walked enough and stands, whom to turn and
// watch, and when to give a bigger one room. What it knows is the scene: its ground, its home, its length, and where the others are and are going.
// Whom it minds comes from the place's own relations (“the creature environment would leverage our systems and relations matrix to build believable
// behaviors”, Evan, 21 Dec 2026): the food web of who ate whom, found or worked out (`ties`). An animal keeps well away from what ate it and
// looks up for it first; a hunter looks first at what it ate; two that never fed on each other only keep from bumping.
// No chance (CLAUDE.md rule 5): the choices are worked out in equal steps from the first moment, so the same scene at the same clock time is
// always in the same state, and a moment already past can be asked for again. Where two choices are equally good, a fixed scramble picks.
//
// What it may never do is as important. No animal here chases, eats, fights or nests: a scene that has a fossil of such a thing must say so
// in its own file and be given its own rule. A `herd` is one such: only where a bone bed or trackway shows a kind together (the export holds the scene
// to it). Its first animal chooses for all; the others follow to places near it, the young on the side away from what would eat them. Everyone else is alone. Watching and giving room are imagined, and the page says so.
import { strideM } from '../creatures';
import { hash, pose0, type Card, type DoAct, type Doing, type Grid, type Pose, type Tie, type Walk } from './scene';

interface Mind { held: number; thirst: number; want: '' | 'water' | 'food' | 'young'; x: number; y: number; h: number; gx: number; gy: number; sx: number; sy: number; v: number; gait: number; phase: number; doing: Doing; whom: number; until: number; walked: number; n: number; act: DoAct | null; since: number; feed: number; alert: number; bored: number; boredBy: number; face: number; fast: number; meet: number; lie: number; brace: number; run: number; gape: number; br: number; gp: number }
/** two animals (their places among the walkers) in the middle of something: how it will go, how far it has got, and since when */
interface Meet { h: number; p: number; card: Card; st: 'come' | 'size' | 'stand' | 'go' | 'hold'; at: number; id: number; seen: boolean }
const GOING: Doing[] = ['walk', 'room', 'stalk', 'rush', 'chase', 'flee', 'off'];
/** what the ground offers, asked of the scene */
export interface Land { drink(x: number, y: number, len: number): number; green(x: number, y: number): number; tree(x: number, y: number): number; hid(x: number, y: number, len: number): number; turn: number; dry(x: number, y: number): boolean }
// (a hunter's shares of the room between two bodies, each a multiple of half their two lengths: when it is noticed, where it stops to look, where they stand off, where a rush stops short)
const SEEN = 2.4, SIZE = 1.15, STAND = 0.75, SHORT = 0.42, CLEAR = 2.6;
const DT = 0.1, SNAP = 100, TAU = Math.PI * 2;
const turnTo = (a: number, b: number, most: number) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + Math.max(-most, Math.min(most, d)); };
const off = (a: number, b: number) => Math.abs(((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI);
// the least distance between two straight walks (a standing animal's is a point)
const segPt = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => { const vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(ax + vx * u - x, ay + vy * u - y); };
const cross = (a: number[], b: number[]) => { const s = (p: number, q: number, r: number, t: number, x: number, y: number) => (r - p) * (y - q) - (t - q) * (x - p);
  return s(a[0], a[1], a[2], a[3], b[0], b[1]) * s(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && s(b[0], b[1], b[2], b[3], a[0], a[1]) * s(b[0], b[1], b[2], b[3], a[2], a[3]) < 0; };
const apart = (a: number[], b: number[]) => cross(a, b) ? 0 : Math.min(segPt(a[0], a[1], a[2], a[3], b[0], b[1]), segPt(a[0], a[1], a[2], a[3], b[2], b[3]), segPt(b[0], b[1], b[2], b[3], a[0], a[1]), segPt(b[0], b[1], b[2], b[3], a[2], a[3]));

export class Minds {
  private now: Mind[]; private step = 0; private snaps: { now: Mind[]; meets: Meet[]; last: number[]; next: number; hand: number[]; told: number }[] = [];
  private meets: Meet[] = []; private pairs: { h: number; p: number; deck: Card[]; q: number; small: boolean }[] = []; private last: number[] = []; private next = 0; private hand: number[] = []; private told = 1;
  readonly walkers: number[];
  private eats: boolean[][];   // eats[i][j]: i ate j
  private rounds: number[][];   // the rounds the bigger swimmers keep, as points: [x, y, length]
  constructor(private W: Walk[], ties: [string, string, number][], private stage: ((x: number, y: number, len: number) => boolean) | null, private grid?: Grid, private land?: Land) {
    this.eats = W.map(a => W.map(b => ties.some(t => t[0] === a.c.name && t[1] === b.c.name)));
    this.rounds = W.flatMap(w => w.c.zone !== 'water' || w.c.len_m < 1 ? [] : Array.from({ length: 24 }, (_, s) => { const u = s / 24 * TAU, ex = w.still ? 0 : w.a * Math.cos(u), ey = w.still ? 0 : w.b * Math.sin(u); return [w.cx + ex * Math.cos(w.tilt) - ey * Math.sin(w.tilt), w.cy + ex * Math.sin(w.tilt) + ey * Math.cos(w.tilt), w.c.len_m]; }));
    this.walkers = W.flatMap((w, i) => !w.still && (w.c.zone === 'bank' || w.c.zone === 'edge') ? [i] : []);
    this.now = this.walkers.map(i => { const p0 = pose0(W[i], 0), p = grid && (!W[i].k || !W[i].ok(p0.x, p0.y)) ? { ...p0, x: W[i].cx, y: W[i].cy } : p0; return { x: p.x, y: p.y, h: p.h, gx: p.x, gy: p.y, sx: p.x, sy: p.y, v: 0, gait: 0, phase: 0, held: 0, thirst: 40 * hash(i, 82), want: '', doing: 'stand', whom: -1, until: 0.8 + 3.2 * hash(i, 21), walked: 0, n: 0, act: null, since: 0, feed: 0, alert: 0, bored: 0, boredBy: -1, face: 0, fast: 1, meet: -1, lie: 0, brace: 0, run: 0, gape: 0, br: 0, gp: 0 }; });
    // (nobody starts on top of anybody: the first of each kind keep the places the scene gives them, biggest first; whoever is then too close stands on the nearest clear piece of its own ground)
    const set: number[] = [], clear = (k: number, x: number, y: number, r: number) => set.every(q => Math.hypot(this.now[q].x - x, this.now[q].y - y) >= (grid ? 1 : r) * this.room(this.walkers[k], this.walkers[q]));
    for (const k of this.now.map((_, k) => k).sort((a, b) => { const A = W[this.walkers[a]], B = W[this.walkers[b]]; return Math.min(A.k, 1) - Math.min(B.k, 1) || B.c.len_m - A.c.len_m || a - b; })) { const m = this.now[k], w = W[this.walkers[k]];
      if (!clear(k, m.x, m.y, 0.85)) { const on = this.stage && this.stage(m.x, m.y, 0); find: for (let r = 1; r < 40; r++) for (let q = 0; q < 16; q++) { const u = (q + hash(k, r, 41)) / 16 * TAU, x = m.x + Math.cos(u) * r * 0.5, y = m.y + Math.sin(u) * r * 0.5; if (!w.ok(x, y) || (on && !this.stage!(x, y, 0)) || !clear(k, x, y, 1)) continue; m.x = m.gx = m.sx = x; m.y = m.gy = m.sy = y; break find; } }
      set.push(k); }
    if (grid) { this.now.forEach((_, k) => this.settle(k, -4 * hash(this.walkers[k], 51))); this.deal(); }
    this.snaps.push(this.copy()); }
  private copy() { return { now: this.now.map(m => ({ ...m })), meets: this.meets.map(e => ({ ...e })), last: [...this.last], next: this.next, hand: [...this.hand], told: this.told }; }
  // who may meet whom, and the hand of ways it can go, in an order the scramble fixes. The scene may say which meeting is on when it opens.
  private deal() { const G = this.grid!, W = this.W, name = (k: number) => W[this.walkers[k]].c.name;
    for (const m of G.meets || []) this.now.forEach((_, h) => { if (name(h) !== m.hunter) return; this.now.forEach((_, p) => { if (name(p) !== m.prey || this.lead(p) >= 0) return;
      const deck = (Object.entries(m.cards) as [Card, number][]).flatMap(([c, n]) => Array.from({ length: n }, (_, j) => c)).map((c, j) => [hash(h * 9 + p, j, 71), c] as const).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.pairs.push({ h, p, deck, q: this.pairs.length, small: deck.every(c => c === 'dash' || c === 'freeze') }); this.last.push(-999); this.hand.push(0); }); });
    this.next = 24; const f = G.first?.[0], e = f && this.pairs.find(q => name(q.h) === f.hunter && name(q.p) === f.prey); if (!f || !e) return;
    this.begin(e.h, e.p, f.card, 'size', 0); const H = this.now[e.h], P = this.now[e.p]; H.h = Math.atan2(P.y - H.y, P.x - H.x); P.h = Math.atan2(H.y - P.y, H.x - P.x); for (const m of [H, P]) { m.alert = 1; m.doing = 'face'; m.act = null; } P.brace = P.br = 0.7; this.meets[0].seen = true; }
  private begin(h: number, p: number, card: Card, st: Meet['st'], T: number) { this.meets.push({ h, p, card, st, at: T, id: Math.round(T * 10) + h, seen: false }); this.now[h].meet = this.walkers[p]; this.now[p].meet = this.walkers[h]; this.now[h].act = null; this.now[h].whom = this.walkers[p]; }
  /** the grown one a young one keeps beside (its place among the walkers), or -1: each grown one of the herd has its own */
  private minder(k: number) { const w = this.W[this.walkers[k]], n = w.c.n || 1, y = w.c.young || 0; if (!this.grid || w.c.lives !== 'herd' || w.k < n - y) return -1; const a = (w.k - (n - y)) % Math.max(1, n - y); return this.walkers.findIndex(j => this.W[j].i === w.i && this.W[j].k === a); }
  // where to drink: the nearest place on its own ground, in a straight clear line, with water to one side of its head
  private water(k: number) { const i = this.walkers[k], m = this.now[k], len = this.W[i].c.len_m; return this.way(k, Math.max(2, len * 0.5), Math.max(26, len * 3.4), -1, (x, y, d) => this.land!.drink(x, y, len) ? -d / len + 0.4 * hash(i, m.n, 81) : -2e9); }
  // fresh food: green ground a little way off, not where it has just been cropping
  private pasture(k: number) { const i = this.walkers[k], m = this.now[k], w = this.W[i], len = w.c.len_m; return this.way(k, len * 0.9, Math.max(14, len * 2.4), -1, (x, y, d) => -(this.stage && this.stage(w.cx, w.cy, 0) && !this.stage(x, y, len) ? (this.stage(m.x, m.y, 0) ? 2e9 : 1 + 0.5 * Math.hypot(x - w.cx, y - w.cy) / len) : 0) + 2 * this.land!.green(x, y) - (len > 5 ? 1.6 : 0.8) * this.land!.hid(x, y, len) + 0.4 * Math.min(2, d / len) - 0.05 * Math.hypot(x - w.cx, y - w.cy) / len - (this.land!.drink(x, y, len) ? 1 : 0) + 0.7 * hash(i, m.n, Math.round(x * 3 + y)) - Math.max(0, ...this.now.map((o, q) => this.eats[this.walkers[q]][i] ? 3 - Math.hypot(o.x - x, o.y - y) / len : 0))); }
  // a herd bunches when a hunter is seen: the young go round behind the grown ones, and the rest close up
  private bunch(herd: number[], h: number) { const H = this.now[h]; for (const q of herd) { const g = this.minder(q); if (g < 0) continue; const o = this.now[g], a = Math.atan2(o.y - H.y, o.x - H.x), r = 0.49 * (this.W[this.walkers[g]].c.len_m + this.W[this.walkers[q]].c.len_m), m = this.now[q]; for (const da of [0, 0.5, -0.5, 1, -1]) { const x = o.x + Math.cos(a + da) * r, y = o.y + Math.sin(a + da) * r; if (Math.hypot(x - m.x, y - m.y) > 0.8 && [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].every(f => this.W[this.walkers[q]].ok(m.x + (x - m.x) * f, m.y + (y - m.y) * f)) && this.now.every((z, j) => j === q || j === g || Math.hypot(z.x - x, z.y - y) > 0.36 * (this.W[this.walkers[j]].c.len_m + this.W[this.walkers[q]].c.len_m))) { this.send(q, [x, y], 'room', this.walkers[h], 1.7); m.want = 'young'; break; } } } }
  /** the clear ground between two bodies, in halves of their two lengths */
  private gap(a: number, b: number) { const A = this.now[a], B = this.now[b], u = 0.5 * (this.W[this.walkers[a]].c.len_m + this.W[this.walkers[b]].c.len_m); return Math.hypot(A.x - B.x, A.y - B.y) / u - 1; }
  // the best of the places round an animal it could go to in a straight line over its own ground, clear of everyone but `but`
  private way(k: number, from: number, to: number, but: number, good: (x: number, y: number, d: number) => number, loose = false) { const m = this.now[k], i = this.walkers[k], w = this.W[i]; let best = -1e9, at: number[] | null = null;
    for (let a = 0; a < 20; a++) for (const f of [0, 0.35, 0.7, 1]) { const u = a / 20 * TAU, d = from + (to - from) * f, x = m.x + Math.cos(u) * d, y = m.y + Math.sin(u) * d, s = good(x, y, d); if (s <= best) continue; let ok = true; const S = Math.max(4, Math.ceil(d / 0.25));
      for (let q = 1; q <= S && ok; q++) ok = w.ok(m.x + (x - m.x) * q / S, m.y + (y - m.y) * q / S); if (!ok) continue;
      for (let q = 0; q < this.now.length && ok; q++) { if (q === k || q === but) continue; const o = this.now[q], g = segPt(m.x, m.y, x, y, o.x, o.y), had = Math.hypot(o.x - m.x, o.y - m.y), room = this.room(i, this.walkers[q]); if (loose && this.W[this.walkers[q]].i === this.W[i].i) { if (Math.hypot(o.gx - x, o.gy - y) < room * 0.9) ok = false; continue; } if (g < Math.min(room * 0.85, had * 0.98) || Math.hypot(o.gx - x, o.gy - y) < room * 0.9) ok = false; } if (!ok) continue; best = s; at = [x, y]; }
    return at; }
  private send(k: number, at: number[] | null, doing: Doing, whom: number, fast: number) { const m = this.now[k]; if (!at) return false; m.sx = m.x; m.sy = m.y; m.gx = at[0]; m.gy = at[1]; m.doing = doing; m.whom = whom; m.fast = fast; m.act = null; m.walked = 0; return true; }
  /** how many times its walk an animal's run is (what is hunted is always the faster) */
  private quick(k: number, prey: boolean) { const L = this.W[this.walkers[k]].c.len_m; return ((prey ? 4.2 : 3.3) + (prey ? 0.12 : 0.09) * L) / (0.75 * Math.pow(Math.max(0.4, L), 0.22)); }
  private band(p: number) { return this.now.map((_, q) => q).filter(q => q === p || this.lead(q) === p); }
  private flee(q: number, h: number) { const m = this.now[q], H = this.now[h], u = 0.5 * (this.W[this.walkers[q]].c.len_m + this.W[this.walkers[h]].c.len_m), l = this.lead(q), L = l >= 0 && this.now[l].doing === 'flee' ? this.now[l] : null, a = L ? Math.atan2(L.gy - L.y, L.gx - L.x) : Math.atan2(m.y - H.y, m.x - H.x); m.act = null;   // (a herd runs the way its leader runs)
   
    const run = (a0: number, a1: number) => this.way(q, u * a0, u * a1, h, (x, y, d) => segPt(m.x, m.y, x, y, H.x, H.y) < Math.hypot(H.x - m.x, H.y - m.y) * 0.8 ? -2e9 : d / u - 1.4 * off(a, Math.atan2(y - m.y, x - m.x)) + 0.3 * Math.abs(Math.cos(Math.atan2(y - m.y, x - m.x))), true); return this.send(q, run(1.1, CLEAR) || run(0.35, 1.1), 'flee', this.walkers[h], this.quick(q, true)); }
  // The meetings. One at a time over any piece of ground: a hunter walks up, is seen, stops, and the two take each other's measure; then it goes one of the ways the
  // grid gives, and always ends with the hunter giving up. Nobody is ever caught or touched.
  private play(T: number) {
    // (nobody it might have eaten lets it come close, meeting or none: a small one runs, a big one steps away)
    if (this.step % 7 === 0) for (const q of this.pairs) for (const k of this.band(q.p)) { const m = this.now[k], H = this.now[q.h]; if (m.meet >= 0 || GOING.includes(m.doing) && m.doing !== 'walk' || H.meet === this.walkers[q.p] || this.gap(q.h, k) > (q.small ? 0.8 : 0.5)) continue; if (q.small) this.flee(k, q.h); else { const a = Math.atan2(m.y - H.y, m.x - H.x), u = this.W[this.walkers[k]].c.len_m; this.send(k, this.way(k, u * 0.6, u * 1.8, q.h, (x, y, d) => d / u - 1.5 * off(a, Math.atan2(y - m.y, x - m.x))), 'room', this.walkers[q.h], 1.3); } }
    if (T >= this.next && this.meets.length < 1) { this.next = T + 4; let best = 1e9, e = null as null | typeof this.pairs[0];
      // (the scene sets how its first few meetings go; after that the hands are dealt)
      const told = this.grid!.first?.[this.told];
      for (const q of this.pairs) { const H = this.now[q.h], P = this.now[q.p]; if (told && (this.W[this.walkers[q.h]].c.name !== told.hunter || this.W[this.walkers[q.p]].c.name !== told.prey)) continue; if (H.meet >= 0 || P.meet >= 0 || H.v > 0 || H.lie > 0.05 || T - this.last[q.q] < 110) continue; const s = this.gap(q.h, q.p) + (this.last[q.q] > 0 ? 1.5 : 0) + (q.small ? 2.5 : 0) + hash(q.q, this.step, 72); if (s < best && this.gap(q.h, q.p) < 9) { best = s; e = q; } }
      if (e) { this.begin(e.h, e.p, told ? told.card : e.deck[this.hand[e.q]++ % e.deck.length], 'come', T); this.told++; this.last[e.q] = T; } }
    this.meets = this.meets.filter(e => { const H = this.now[e.h], P = this.now[e.p], hi = this.walkers[e.h], pi = this.walkers[e.p], herd = this.band(e.p), front = herd.reduce((a, q) => this.gap(e.h, q) < this.gap(e.h, a) - 0.05 ? q : a, e.p), gap = this.gap(e.h, front), u = 0.5 * (this.W[hi].c.len_m + this.W[pi].c.len_m), since = T - e.at, go = (st: Meet['st']) => { e.st = st; e.at = T; }, small = e.card === 'dash' || e.card === 'freeze';
      const nigh = (g: number, fast: number, doing: Doing, k: number) => { const m = this.now[k], o = this.now[k === e.h ? front : e.h]; return this.send(k, this.way(k, Math.max(0.5, (gap - g) * u * 0.55), Math.max(1, (gap - g) * u * 1.3), -1, (x, y) => { const d = Math.hypot(o.x - x, o.y - y) / u - 1; return d < g ? -2e9 : -Math.abs(d - g) * 2 + 0.8 * Math.abs(o.x - x) / Math.hypot(o.x - x, o.y - y); }), doing, k === e.h ? pi : hi, fast) || (m.doing = 'face', false); };
      const end = (hunterFast: number) => { const away = this.way(e.h, u * 1.4, u * 3, -1, (x, y) => Math.min(3.4, Math.hypot(P.x - x, P.y - y) / u - 1) - this.land!.hid(x, y, 2 * u) - 0.4 * off(H.h, Math.atan2(y - H.y, x - H.x)) / Math.PI - 0.7 * Math.hypot(x - this.W[hi].cx, y - this.W[hi].cy) / u); if (!this.send(e.h, away, 'off', pi, hunterFast)) { H.doing = 'watch'; H.bored = T + 3; } H.meet = P.meet = -1; H.br = H.gp = 0; for (const q of herd) { const m = this.now[q]; m.br = m.gp = 0; if (m.doing === 'face') { m.doing = 'watch'; m.whom = hi; m.bored = T + 5 + 4 * hash(q, e.id, 73); } } this.last[this.pairs.find(q => q.h === e.h && q.p === e.p)!.q] = T; this.next = T + (this.told < (this.grid!.first?.length || 0) ? 42 : 80) + 40 * hash(e.id, 74);   // (most of a day is not hunting: “it can be relaxing, foraging, resting, walking, just doing its own thing”, Evan, 22 Dec 2026)
        return false; };
      // what is hunted sees it coming: heads go up one after another, and one that was lying gets to its feet
      if (!e.seen && gap < SEEN * (small ? 1.6 : 1)) { e.seen = true; if (herd.length > 1) this.bunch(herd, e.h); }
      if (e.seen && e.st !== 'go') herd.forEach((q, n) => { const m = this.now[q]; if (T - e.at > n * 0.6 && !GOING.includes(m.doing) && m.doing !== 'face') { m.doing = 'face'; m.whom = hi; m.act = null; m.gx = m.x; m.gy = m.y; } });
      if (e.st === 'come') { if (since > 55) return end(1);
        if (H.doing !== 'stalk' && H.lie < 0.05) { if (gap < SIZE + 0.25 || H.doing === 'face' && (gap < 2 && since > 8 || gap < 3.4 && since > 24)) { H.doing = 'face'; go('size'); return true; } if (since < 0.3 || this.step % 10 === 0) { if (!nigh(gap > SIZE + 2 ? gap - 2 : SIZE, 1, 'stalk', e.h) && since > 6) return end(1); } }
        if (e.seen && small) { go('hold'); if (H.doing === 'stalk') { H.gx = H.x + (H.gx - H.x) * 0.1; H.gy = H.y + (H.gy - H.y) * 0.1; } if (e.card === 'dash') { this.flee(e.p, e.h); this.now.forEach((m, q) => { if (q !== e.p && this.W[this.walkers[q]].i === this.W[pi].i && Math.hypot(m.x - P.x, m.y - P.y) < u * 2.5) this.flee(q, e.h); }); } }
        return true; }
      if (e.st === 'size') { H.whom = this.walkers[front]; if (since < 3.4 + 2 * hash(e.id, 75) || P.lie > 0.05) return true; P.br = e.card === 'stand-off' || e.card === 'charge' || e.card === 'rush' ? 1 : 0;
        if (e.card === 'stare') { if (since < 7) return true; return end(1); }
        if (e.card === 'stand-off') { go('stand'); nigh(STAND, 0.7, 'stalk', e.h); return true; }
        if (e.card === 'drift') { herd.forEach(q => { const m = this.now[q], a = Math.atan2(m.y - H.y, m.x - H.x); this.send(q, this.way(q, u * 0.8, u * 1.8, e.h, (x, y, d) => d / u - 1.5 * off(a, Math.atan2(y - m.y, x - m.x))), 'room', hi, 1.25); }); go('hold'); return true; }
        if (since < (e.card === 'chase' ? 3.4 : 5.2)) return true; go('go');
        if (e.card === 'charge') { P.gp = 1; if (!nigh(SHORT, this.quick(e.p, true) * 0.8, 'rush', e.p)) go('stand'); }
        else if (e.card === 'rush') { H.gp = 1; nigh(SHORT, this.quick(e.h, false), 'rush', e.h); }
        else { herd.forEach(q => { this.flee(q, e.h); }); H.gp = 0.6; }
        return true; }
      if (e.st === 'stand') { H.gp = since > 2 && since < 5 ? 1 : 0; P.br = 1; return since < 8.5 ? true : end(1); }
      if (e.st === 'go') { if (e.card === 'chase') { // (it runs after the nearest, and stops well short of it)
          if (since < 0.6) return true; if (since > 5.6 || gap > CLEAR || H.doing === 'face' && since > 1.2) { H.gp = 0; H.doing = 'face'; H.gx = H.x; H.gy = H.y; H.whom = pi; go('hold'); return true; }
          const near = herd.reduce((a, q) => this.gap(e.h, q) < this.gap(e.h, a) ? q : a, e.p), o = this.now[near], d = Math.hypot(o.x - H.x, o.y - H.y), s = Math.max(0, Math.min(6, d - u * (1 + SHORT))) / (d || 1), x = H.x + (o.x - H.x) * s, y = H.y + (o.y - H.y) * s; const to = s * d > 0.6 && [0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1].every(f => this.W[hi].ok(H.x + (x - H.x) * f, H.y + (y - H.y) * f)) ? [x, y] : this.step % 5 ? null : this.way(e.h, 1.5, 7, near, (X, Y) => { const D = Math.hypot(o.x - X, o.y - Y); return D < u * (1 + SHORT) || D > d ? -2e9 : -D; }); if (to) this.send(e.h, to, 'chase', this.walkers[near], this.quick(e.h, false)); else if (H.doing !== 'chase') { H.doing = 'face'; H.gx = H.x; H.gy = H.y; } return true; }
        if (H.doing === 'rush' || P.doing === 'rush') { if (e.card === 'charge' && H.doing !== 'off') { const m = H, a = Math.atan2(H.y - P.y, H.x - P.x); if (gap < SIZE * 0.8) this.send(e.h, this.way(e.h, u * 0.4, u * 1.2, -1, (x, y, d) => d / u - 1.3 * off(a, Math.atan2(y - m.y, x - m.x))), 'off', pi, 1.9); } return true; }
        H.gp = 0; go('hold'); return true; }
      // it is over: they look at each other a moment longer, and the hunter goes its way
      P.gp = 0; if (e.card === 'freeze') return since < 9 ? true : end(1); return since < (e.card === 'dash' ? 3.5 : 2.6) || H.doing === 'stalk' ? true : end(1); }); }
  /** the one a herd animal follows (its place among the walkers), or -1 */
  private lead(k: number) { const w = this.W[this.walkers[k]]; if (w.c.lives !== 'herd' || !w.k) return -1; return this.walkers.findIndex(j => this.W[j].i === w.i && this.W[j].k === 0); }
  /** which row of the grid between two animals applies: what one is to the other */
  tie(i: number, j: number): Tie { const a = this.W[i], b = this.W[j]; return this.eats[j][i] ? 'fears' : this.eats[i][j] ? 'hunts' : a.i === b.i ? (a.c.lives === 'herd' ? 'herd' : 'own') : b.c.len_m > a.c.len_m * 1.3 && b.c.zone !== 'air' ? 'big' : 'other'; }
  // it has stopped: what it does here. Water in reach may mean a drink; else it feeds as its row of the grid says, in bouts, with a look about between
  private settle(k: number, T: number) { const i = this.walkers[k], w = this.W[i], m = this.now[k], g = this.grid?.animals[w.c.name]; m.since = T; m.act = null; m.fast = 1; if (!g || !this.land) return;
    // (it lies down only where nothing that hunts it is anywhere near, on dry open ground)
    if (g.rest && this.land.dry(m.x, m.y) && hash(i, m.n, 61) < g.rest / 12 && !this.now.some((o, q) => q !== k && this.eats[this.walkers[q]][i] && (Math.hypot(o.x - m.x, o.y - m.y) < 2.6 * (w.c.len_m + this.W[this.walkers[q]].c.len_m) / 2 || o.meet === i))) { m.act = 'rest'; m.until = T + 26 + 22 * hash(i, m.n, 62); return; }
    const d = this.land.drink(m.x, m.y, w.c.len_m), had = { ...g } as Partial<Record<DoAct, number>>; if (d && m.want === 'water') { m.act = 'drink'; m.face = d; m.thirst = 0; m.want = ''; m.until = T + 13 + 6 * hash(i, m.n, 53); return; } if (!d) had.drink = 0; else had.drink = (g.drink || 0) * 9; if (had.browse && this.land.tree(m.x, m.y) > w.c.len_m) had.browse = 0; if (!this.land.green(m.x, m.y)) had.graze = 0;
    const kinds = ['graze', 'browse', 'drink', 'sniff', 'look'] as const; let q = hash(i, m.n, 52) * kinds.reduce((a, z) => a + (had[z] || 0), 0); m.act = 'look'; for (const z of kinds) { q -= had[z] || 0; if (q < 0) { m.act = z; break; } }
    m.face = m.act === 'drink' ? d : 0; m.until = T + (m.act === 'look' ? 7 : 24) + 14 * hash(i, m.n, 53); }
  // the head goes down, comes up; the ears and eyes go to whatever it watches (0 to 1, a second or so each way)
  private body(m: Mind, i: number, T: number) { const ease = (a: number, b: number) => a + Math.max(-DT / 0.9, Math.min(DT / 0.9, b - a)), c = 9 + 5 * hash(i, 54), u = (T - m.since) % c, to = (a: number, b: number, s: number) => a + Math.max(-DT / s, Math.min(DT / s, b - a)), down = m.act && m.act !== 'look' && m.act !== 'rest' && m.doing === 'stand' && u > 0.5 && (!m.face || Math.abs(Math.sin(m.h - this.land!.turn)) < 0.12) && u < c - 2.8 && T < m.until - 1.1;
    m.feed = ease(m.feed, down ? 1 : 0); m.lie = to(m.lie, m.act === 'rest' && m.doing !== 'face' && !GOING.includes(m.doing) && T < m.until - 2.6 ? 1 : 0, 2.4); m.brace = to(m.brace, m.br, 0.9); m.gape = to(m.gape, m.gp, 0.5);
    m.alert = ease(m.alert, m.doing === 'watch' || m.doing === 'face' ? 1 : m.act === 'look' && m.doing === 'stand' ? 0.45 : 0); }
  // a swish at the flies, now and then, more for those that swish more: how far through it is (0: none)
  private swish(m: Mind, i: number, T: number) { const f = this.grid?.animals[this.W[i].c.name]?.flick || 0; if (!f || m.gait > 0.3) return 0; const per = 26 / (f + 1.5) + 3 * hash(i, 55), n = Math.floor(T / per + hash(i, 56)), u = (T / per + hash(i, 56) - n) * per - per * 0.4 * hash(i, n, 57); return u > 0 && u < 1.7 ? u / 1.7 : 0; }
  /** the room two animals leave between their middles (closer in a herd) */
  private room(i: number, j: number) { return (this.grid && (this.eats[i][j] || this.eats[j][i]) ? 0.74 : this.W[i].i === this.W[j].i && this.W[i].c.lives === 'herd' ? 0.44 : 0.56) * (this.W[i].c.len_m + this.W[j].c.len_m); }
  // what draws it to a place: plants, water when it has not drunk for a while, trees for one that picks at leaves
  private lure(i: number, m: Mind, x: number, y: number, len: number) { const g = this.grid?.animals[this.W[i].c.name]; if (!g || !this.land) return 0; return 0.5 * this.land.green(x, y) * Math.min(1, (g.graze || 0) / 5) + (g.drink && this.land.drink(x, y, len) ? 0.35 + 0.5 * hash(i, m.n, 58) : 0) + (g.browse && this.land.tree(x, y) < len ? 0.5 : 0); }
  // somewhere to go: places round its home, near and far, on its own ground all the way there and clear of where every other one is or is going
  private choose(k: number, T: number) {
    const i = this.walkers[k], w = this.W[i], m = this.now[k], len = w.c.len_m, reach = Math.min(34, Math.max(5, len * 1.9)); const l = this.lead(k), L = l < 0 ? null : this.now[l]; let best = -1e9, at: number[] | null = null, from = -1;
    const g = this.minder(k), M = g < 0 ? null : this.now[g], hx = M ? M.gx : L ? L.gx : w.cx, hy = M ? M.gy : L ? L.gy : w.cy, wide = M ? 0.62 * (len + this.W[this.walkers[g]].c.len_m) : L ? this.W[this.walkers[l]].c.len_m * (this.grid ? 1.35 : 1.9) : reach; m.want = M ? 'young' : '';
    // (what leads it: thirst, which grows as it stands about, takes it to the water's edge; a patch it has cropped sends it on to a greener one)
    if (this.grid && l < 0 && this.land) { const row = this.grid.animals[w.c.name], dry = m.thirst > 70 && row?.drink, to = dry ? this.water(k) : row?.graze ? this.pasture(k) : null; if (dry && !to) m.thirst = 30; if (to) { m.n++; this.send(k, to, 'walk', -1, 1); m.want = dry ? 'water' : 'food'; if (w.c.lives === 'herd') this.now.forEach((o, q) => { if (this.lead(q) === k && !GOING.includes(o.doing) && o.meet < 0) { o.until = Math.min(o.until, T + 0.8 + 2.6 * hash(this.walkers[q], m.n, 37)); o.want = m.want; } }); return; } }   // (a follower's ground is round where its leader is going)
    for (let a = 0; a < 14; a++) for (const f of [0.3, 0.6, 1]) { const u = (a + hash(i, m.n, 31)) / 14 * TAU, x = hx + Math.cos(u) * wide * f, y = hy + Math.sin(u) * wide * f, d = Math.hypot(x - m.x, y - m.y); if (d < len * 0.35 || d < 1) continue; if (!L && this.stage && this.stage(w.cx, w.cy, 0) && !this.stage(x, y, len)) continue;
      let good = true; const S = Math.max(6, Math.ceil(d / (this.grid ? 0.5 : 2))); for (let s = 1; s <= S && good; s++) good = w.ok(m.x + (x - m.x) * s / S, m.y + (y - m.y) * s / S); if (!good) continue;
      // (a wader keeps off the rounds of every swimmer a metre long or more: none is ever trodden on, and no hunt is drawn)
      if (w.c.zone === 'edge') { for (const [rx, ry, rl] of this.rounds) if (segPt(m.x, m.y, x, y, rx, ry) < Math.min(0.52 * (len + rl), Math.hypot(rx - m.x, ry - m.y) * 0.98)) { good = false; break; } if (!good) continue; }
      let near = 1e9; const mine = [m.x, m.y, x, y];
      for (let q = 0; q < this.now.length && good; q++) { if (q === k) continue; const o = this.now[q], r = this.room(i, this.walkers[q]), g = apart(mine, [o.x, o.y, o.gx, o.gy]), had = Math.hypot(o.x - m.x, o.y - m.y); if (g < Math.min(r, had * 0.98)) good = false;
        const fear = this.eats[this.walkers[q]][i]; if (fear || this.W[this.walkers[q]].c.len_m > len * 1.3) { const e = Math.hypot(o.gx - x, o.gy - y) / r / (fear ? 2 : 1); if (e < near) { near = e; from = q; } } }
      if (!good) continue;
      // (it likes a new view, an easy turn, and not to end beside a bigger animal)
      const score = 0.5 * Math.min(1, d / reach) - 0.35 * off(m.h, Math.atan2(y - m.y, x - m.x)) / Math.PI - 1.4 * Math.max(0, 1 - near / 2.2) + 0.7 * hash(i * 31 + a, m.n, Math.round(f * 10) + 30) + this.lure(i, m, x, y, len) - (this.land && this.grid ? 1.3 * this.land.hid(x, y, len) : 0); if (score > best) { best = score; at = [x, y]; } }
    m.n++; const crowd = from >= 0 && Math.hypot(this.now[from].x - m.x, this.now[from].y - m.y) < (this.eats[this.walkers[from]][i] ? 3.4 : 1.7) * this.room(i, this.walkers[from]);
    if (at && l < 0 && w.c.lives === 'herd') this.now.forEach((o, q) => { if (this.lead(q) === k && o.v === 0) o.until = Math.min(o.until, T + 0.6 + 3 * hash(this.walkers[q], m.n, 37)); });   // (the leader is off: the others come after it, one by one)
    if (at) { m.sx = m.x; m.sy = m.y; m.gx = at[0]; m.gy = at[1]; m.doing = crowd ? 'room' : 'walk'; m.whom = crowd ? this.walkers[from] : -1; }
    else if (this.grid && L && Math.hypot(hx - m.x, hy - m.y) > wide * 1.2 && this.send(k, this.way(k, len * 0.5, len * 2, l, (x, y) => -Math.hypot(hx - x, hy - y)), 'walk', -1, 1)) m.want = M ? 'young' : ''; else m.until = T + 3 + 3 * hash(i, m.n, 35); }
  private tick() { const T = this.step * DT; if (this.grid) for (const m of this.now) m.thirst += DT; if (this.pairs.length) this.play(T);
    this.now.forEach((m, k) => { const i = this.walkers[k], w = this.W[i], len = w.c.len_m, most = 0.75 * Math.pow(Math.max(0.4, len), 0.22), spin = 1.5 / Math.pow(Math.max(0.5, len), 0.42) * DT;
      if (GOING.includes(m.doing)) { if (m.lie > 0.04) { this.body(m, i, T); return; } const dx = m.gx - m.x, dy = m.gy - m.y, d = Math.hypot(dx, dy), to = Math.atan2(dy, dx); m.h = turnTo(m.h, to, spin); const face = Math.max(0, Math.cos(off(m.h, to)));
        // (one that finds another right in its way stops and lets it by; held up for long, it thinks again)
        let jam = false; const shut = this.grid && this.now.some((o, q) => { if (q === k) return false; const ex = o.x - m.x, ey = o.y - m.y, e = Math.hypot(ex, ey), j = this.walkers[q]; if ((this.eats[i][j] || this.eats[j][i]) && e < (1 + SHORT * 0.95) * 0.5 * (len + this.W[j].c.len_m) && ex * dx + ey * dy > 0.05 * e * d) { jam = m.fast > 1.5; return true; }   // (a hunter and what it hunted never come nearer than where a rush stops)
          if (e < 0.455 * (len + this.W[j].c.len_m) && ex * dx + ey * dy > 0.02 * e * d) { jam = true; return true; }   // (and nobody, not even in a running herd, ever pushes into another)
          if (m.doing === 'flee' && this.W[j].i === this.W[i].i) return e < 0.75 * this.room(i, j) && k > q && ex * dx + ey * dy > 0.3 * e * d; return e < 0.92 * this.room(i, this.walkers[q]) && (ex * dx + ey * dy) > 0.25 * e * d && (o.v === 0 || k > q); });
        if (shut) { m.held += DT; if (m.held > (m.fast > 1.5 ? 0.3 : 2.2)) { m.held = 0; m.gx = m.x; m.gy = m.y; } } else m.held = 0;
        const top = shut ? 0 : most * m.fast, hard = m.fast > 1.5 ? 3 : 1, want = off(m.h, to) > 0.9 ? 0 : top * face * Math.min(1, 0.12 + d / (len * 0.5 * hard)); m.v += Math.max(-0.8 * hard * 1.4 * DT, Math.min(0.5 * hard * hard * DT, want - m.v)); if (jam) m.v = 0; const go = Math.min(d, m.v * DT); if (d > 1e-9) { m.x += dx / d * go; m.y += dy / d * go; } m.walked += go; m.run = Math.max(0, Math.min(1, (m.v / most - 1.3) / 1.6)); m.phase += go / (strideM(w.c) * (1 + 0.55 * m.run)); m.gait = Math.min(1, m.v / most);
        if (d - go < 0.05) { m.gx = m.x; m.gy = m.y; m.v = 0; m.gait = 0; m.run = 0; m.fast = 1; const was = m.doing; if (this.grid && (was === 'stalk' || was === 'rush' || was === 'chase')) { m.doing = 'face'; m.walked = 0; this.body(m, i, T); return; }
          if (this.grid && was === 'flee') { m.doing = 'watch'; m.bored = T + 4 + 4 * hash(i, m.n, 76); m.walked = 0; this.body(m, i, T); return; } m.doing = 'stand'; m.whom = -1; m.until = T + Math.min(30, 5 + m.walked / most * (0.35 + 0.4 * hash(i, m.n, 36))); m.walked = 0; if (this.grid) this.settle(k, T); }
        if (this.grid) this.body(m, i, T); return; }
      if (this.grid) { this.body(m, i, T); if (m.doing === 'stand' && m.face) m.h = turnTo(m.h, this.land!.turn + (m.face > 0 ? 0 : Math.PI), spin); }
      if (m.doing === 'face') { if (m.lie < 0.3 && m.whom >= 0) { const o = this.now[this.walkers.indexOf(m.whom)]; m.h = turnTo(m.h, Math.atan2(o.y - m.y, o.x - m.x), spin); } return; }
      if (T >= m.until && m.feed < 0.05 && m.lie < 0.04) { this.choose(k, T); return; }
      if (this.grid) { this.mind(k, T, spin); return; }
      // standing: twice in five seconds or so it looks about. The nearest thing on the move, for its size, is worth turning to
      if (this.step % 24 === (i * 5) % 24) { let who = -1, bd = 1; this.W.forEach((o, j) => { if (j === i) return; const q = this.walkers.indexOf(j), p = q >= 0 ? this.now[q] : pose0(o, T); if (q >= 0 ? this.now[q].v < 0.2 : o.still || o.c.zone === 'air' || w.c.zone !== 'edge') return;
          const e = Math.hypot(p.x - m.x, p.y - m.y) / (4.5 * (len * 0.6 + o.c.len_m)) / (this.eats[j][i] ? 2 : this.eats[i][j] ? 1.6 : 1); if (e < bd) { bd = e; who = j; } }); m.whom = who; m.doing = who >= 0 ? 'watch' : 'stand';
        if (who >= 0 && this.eats[who][i] && bd < 0.35) m.until = Math.min(m.until, T + 1.5); }   // (what ate it is near: it will not stand long)
      if (m.doing === 'watch' && m.whom >= 0) { const q = this.walkers.indexOf(m.whom), p = q >= 0 ? this.now[q] : pose0(this.W[m.whom], T); m.h = turnTo(m.h, Math.atan2(p.y - m.y, p.x - m.x), spin * 0.6); } });
    this.step++; if (this.step % SNAP === 0 && this.snaps.length === this.step / SNAP) this.snaps.push(this.copy()); }
  // awareness, by the grid: every couple of seconds it takes in who is near. Each kind of neighbour has its own distance, its own length of look and its own
  // answer; what it has looked over and found quiet it leaves alone for a while. One of a herd that sees a neighbour staring looks the same way.
  private mind(k: number, T: number, spin: number) { const m = this.now[k], i = this.walkers[k], w = this.W[i], len = w.c.len_m, G = this.grid!.between, at = (j: number) => { const q = this.walkers.indexOf(j); return q >= 0 ? this.now[q] : pose0(this.W[j], T); };
    if (m.act === 'rest') return;   // (a resting animal lets the small comings and goings be; a hunter on its way up rouses it: `play`)
    if (m.doing === 'watch') { const p = at(m.whom), g = G[this.tie(i, m.whom)]; m.h = turnTo(m.h, Math.atan2(p.y - m.y, p.x - m.x), spin * 0.6);
      if (T > m.bored) { m.doing = 'stand'; m.boredBy = m.whom; m.bored = T + 34 + 22 * hash(i, this.step, 59); m.whom = -1; m.since = T; m.until = Math.max(m.until, T + 5); }
      else if (g.leave && Math.hypot(p.x - m.x, p.y - m.y) < g.leave * g.notice * 4.5 * (len * 0.6 + this.W[m.whom].c.len_m) / 2) m.until = Math.min(m.until, T + 1.5);
      return; }
    if (this.step % 12 !== (k * 5) % 12) return; let who = -1, bd = 1;
    this.W.forEach((o, j) => { if (j === i) return; const q = this.walkers.indexOf(j), p = at(j), tie = this.tie(i, j), g = G[tie];
      if (tie === 'herd') { const e = q >= 0 ? this.now[q] : null; if (e && e.doing === 'watch' && e.whom >= 0 && G[this.tie(j, e.whom)] === G.fears && Math.hypot(p.x - m.x, p.y - m.y) < (g.passes_m || 0) * len && !(m.boredBy >= 0 && this.W[m.boredBy].i === this.W[e.whom].i && T < m.bored) && bd > 0.5) { bd = 0.5; who = e.whom; } return; }
      if (!g.notice || (m.boredBy >= 0 && this.W[m.boredBy].i === o.i && T < m.bored) || (q >= 0 ? this.now[q].v < 0.2 && tie !== 'fears' : o.still || o.c.zone === 'air' || o.c.zone === 'water')) return;
      const e = Math.hypot(p.x - m.x, p.y - m.y) / (2.2 * (len * 0.6 + o.c.len_m) * g.notice); if (e < bd) { bd = e; who = j; } });
    if (who >= 0 && who !== i) { m.doing = 'watch'; m.whom = who; m.bored = T + G[this.tie(i, who)].stare_s * (0.8 + 0.5 * hash(i, this.step, 60)); if (m.until < m.bored) m.until = m.bored + 0.5; } }
  /** what every walker is doing at a clock time */
  private to(t: number) { const want = Math.max(0, Math.floor(t / DT)); if (want < this.step) { const s = Math.min(this.snaps.length - 1, Math.floor(want / SNAP)); const S = this.snaps[s]; this.now = S.now.map(m => ({ ...m })); this.meets = S.meets.map(e => ({ ...e })); this.last = [...S.last]; this.next = S.next; this.hand = [...S.hand]; this.told = S.told; this.step = s * SNAP; } while (this.step < want) this.tick(); }
  pose(i: number, t: number): Pose { this.to(t); const m = this.now[this.walkers.indexOf(i)], f = Math.max(0, t / DT - Math.floor(t / DT)), d = Math.min(Math.hypot(m.gx - m.x, m.gy - m.y), m.v * DT * f), a = Math.atan2(m.gy - m.y, m.gx - m.x);
    return { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, h: m.h, phase: m.phase + d / (strideM(this.W[i].c) * (1 + 0.55 * m.run)), alt: 0, still: false, rest: m.v === 0, gait: m.gait, doing: m.doing, whom: m.whom < 0 ? null : this.W[m.whom].c.name, ...(this.grid ? { act: m.lie > 0.3 ? 'rest' as const : m.feed > 0.3 ? m.act : null, feed: m.feed, alert: m.alert, flick: this.swish(m, i, t), want: m.want, lie: m.lie, brace: m.brace, run: m.run, gape: m.gape } : {}) }; }
}
