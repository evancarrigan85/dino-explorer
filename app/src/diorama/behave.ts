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
import { hash, pose0, type DoAct, type Grid, type Pose, type Tie, type Walk } from './scene';

export type Doing = 'stand' | 'walk' | 'watch' | 'room';
interface Mind { x: number; y: number; h: number; gx: number; gy: number; sx: number; sy: number; v: number; gait: number; phase: number; doing: Doing; whom: number; until: number; walked: number; n: number; act: DoAct | null; since: number; feed: number; alert: number; bored: number; boredBy: number; face: number }
/** what the ground offers, asked of the scene */
export interface Land { drink(x: number, y: number, len: number): number; green(x: number, y: number): number; tree(x: number, y: number): number; turn: number }
const DT = 0.1, SNAP = 100, TAU = Math.PI * 2;
const turnTo = (a: number, b: number, most: number) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + Math.max(-most, Math.min(most, d)); };
const off = (a: number, b: number) => Math.abs(((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI);
// the least distance between two straight walks (a standing animal's is a point)
const segPt = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => { const vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(ax + vx * u - x, ay + vy * u - y); };
const cross = (a: number[], b: number[]) => { const s = (p: number, q: number, r: number, t: number, x: number, y: number) => (r - p) * (y - q) - (t - q) * (x - p);
  return s(a[0], a[1], a[2], a[3], b[0], b[1]) * s(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && s(b[0], b[1], b[2], b[3], a[0], a[1]) * s(b[0], b[1], b[2], b[3], a[2], a[3]) < 0; };
const apart = (a: number[], b: number[]) => cross(a, b) ? 0 : Math.min(segPt(a[0], a[1], a[2], a[3], b[0], b[1]), segPt(a[0], a[1], a[2], a[3], b[2], b[3]), segPt(b[0], b[1], b[2], b[3], a[0], a[1]), segPt(b[0], b[1], b[2], b[3], a[2], a[3]));

export class Minds {
  private now: Mind[]; private step = 0; private snaps: Mind[][] = [];
  readonly walkers: number[];
  private eats: boolean[][];   // eats[i][j]: i ate j
  private rounds: number[][];   // the rounds the bigger swimmers keep, as points: [x, y, length]
  constructor(private W: Walk[], ties: [string, string, number][], private stage: ((x: number, y: number, len: number) => boolean) | null, private grid?: Grid, private land?: Land) {
    this.eats = W.map(a => W.map(b => ties.some(t => t[0] === a.c.name && t[1] === b.c.name)));
    this.rounds = W.flatMap(w => w.c.zone !== 'water' || w.c.len_m < 1 ? [] : Array.from({ length: 24 }, (_, s) => { const u = s / 24 * TAU, ex = w.still ? 0 : w.a * Math.cos(u), ey = w.still ? 0 : w.b * Math.sin(u); return [w.cx + ex * Math.cos(w.tilt) - ey * Math.sin(w.tilt), w.cy + ex * Math.sin(w.tilt) + ey * Math.cos(w.tilt), w.c.len_m]; }));
    this.walkers = W.flatMap((w, i) => !w.still && (w.c.zone === 'bank' || w.c.zone === 'edge') ? [i] : []);
    this.now = this.walkers.map(i => { const p = pose0(W[i], 0); return { x: p.x, y: p.y, h: p.h, gx: p.x, gy: p.y, sx: p.x, sy: p.y, v: 0, gait: 0, phase: 0, doing: 'stand', whom: -1, until: 0.8 + 3.2 * hash(i, 21), walked: 0, n: 0, act: null, since: 0, feed: 0, alert: 0, bored: 0, boredBy: -1, face: 0 }; });
    // (nobody starts on top of anybody: the first of each kind keep the places the scene gives them, biggest first; whoever is then too close stands on the nearest clear piece of its own ground)
    const set: number[] = [], clear = (k: number, x: number, y: number, r: number) => set.every(q => Math.hypot(this.now[q].x - x, this.now[q].y - y) >= r * this.room(this.walkers[k], this.walkers[q]));
    for (const k of this.now.map((_, k) => k).sort((a, b) => { const A = W[this.walkers[a]], B = W[this.walkers[b]]; return Math.min(A.k, 1) - Math.min(B.k, 1) || B.c.len_m - A.c.len_m || a - b; })) { const m = this.now[k], w = W[this.walkers[k]];
      if (!clear(k, m.x, m.y, 0.85)) { const on = this.stage && this.stage(m.x, m.y, 0); find: for (let r = 1; r < 40; r++) for (let q = 0; q < 16; q++) { const u = (q + hash(k, r, 41)) / 16 * TAU, x = m.x + Math.cos(u) * r * 0.5, y = m.y + Math.sin(u) * r * 0.5; if (!w.ok(x, y) || (on && !this.stage!(x, y, 0)) || !clear(k, x, y, 1)) continue; m.x = m.gx = m.sx = x; m.y = m.gy = m.sy = y; break find; } }
      set.push(k); }
    if (grid) this.now.forEach((_, k) => this.settle(k, -4 * hash(this.walkers[k], 51)));
    this.snaps.push(this.copy()); }
  private copy() { return this.now.map(m => ({ ...m })); }
  /** the one a herd animal follows (its place among the walkers), or -1 */
  private lead(k: number) { const w = this.W[this.walkers[k]]; if (w.c.lives !== 'herd' || !w.k) return -1; return this.walkers.findIndex(j => this.W[j].i === w.i && this.W[j].k === 0); }
  /** which row of the grid between two animals applies: what one is to the other */
  tie(i: number, j: number): Tie { const a = this.W[i], b = this.W[j]; return this.eats[j][i] ? 'fears' : this.eats[i][j] ? 'hunts' : a.i === b.i ? (a.c.lives === 'herd' ? 'herd' : 'own') : b.c.len_m > a.c.len_m * 1.3 && b.c.zone !== 'air' ? 'big' : 'other'; }
  // it has stopped: what it does here. Water in reach may mean a drink; else it feeds as its row of the grid says, in bouts, with a look about between
  private settle(k: number, T: number) { const i = this.walkers[k], w = this.W[i], m = this.now[k], g = this.grid?.animals[w.c.name]; m.since = T; m.act = null; if (!g || !this.land) return;
    const d = this.land.drink(m.x, m.y, w.c.len_m), had = { ...g } as Partial<Record<DoAct, number>>; if (!d) had.drink = 0; else had.drink = (g.drink || 0) * 9; if (had.browse && this.land.tree(m.x, m.y) > w.c.len_m) had.browse = 0; if (!this.land.green(m.x, m.y)) had.graze = 0;
    const kinds = ['graze', 'browse', 'drink', 'sniff', 'look'] as const; let q = hash(i, m.n, 52) * kinds.reduce((a, z) => a + (had[z] || 0), 0); m.act = 'look'; for (const z of kinds) { q -= had[z] || 0; if (q < 0) { m.act = z; break; } }
    m.face = m.act === 'drink' ? d : 0; m.until = T + (m.act === 'look' ? 7 : 16) + 12 * hash(i, m.n, 53); }
  // the head goes down, comes up; the ears and eyes go to whatever it watches (0 to 1, a second or so each way)
  private body(m: Mind, i: number, T: number) { const ease = (a: number, b: number) => a + Math.max(-DT / 0.9, Math.min(DT / 0.9, b - a)), c = 9 + 5 * hash(i, 54), u = (T - m.since) % c, down = m.act && m.act !== 'look' && m.doing === 'stand' && u > 0.5 && u < c - 2.8 && T < m.until - 1.1;
    m.feed = ease(m.feed, down ? 1 : 0); m.alert = ease(m.alert, m.doing === 'watch' ? 1 : m.act === 'look' && m.doing === 'stand' ? 0.45 : 0); }
  // a swish at the flies, now and then, more for those that swish more: how far through it is (0: none)
  private swish(m: Mind, i: number, T: number) { const f = this.grid?.animals[this.W[i].c.name]?.flick || 0; if (!f || m.gait > 0.3) return 0; const per = 26 / (f + 1.5) + 3 * hash(i, 55), n = Math.floor(T / per + hash(i, 56)), u = (T / per + hash(i, 56) - n) * per - per * 0.4 * hash(i, n, 57); return u > 0 && u < 1.7 ? u / 1.7 : 0; }
  /** the room two animals leave between their middles (closer in a herd) */
  private room(i: number, j: number) { return (this.W[i].i === this.W[j].i && this.W[i].c.lives === 'herd' ? 0.44 : 0.56) * (this.W[i].c.len_m + this.W[j].c.len_m); }
  // what draws it to a place: plants, water when it has not drunk for a while, trees for one that picks at leaves
  private lure(i: number, m: Mind, x: number, y: number, len: number) { const g = this.grid?.animals[this.W[i].c.name]; if (!g || !this.land) return 0; return 0.5 * this.land.green(x, y) * Math.min(1, (g.graze || 0) / 5) + (g.drink && this.land.drink(x, y, len) ? 0.35 + 0.5 * hash(i, m.n, 58) : 0) + (g.browse && this.land.tree(x, y) < len ? 0.5 : 0); }
  // somewhere to go: places round its home, near and far, on its own ground all the way there and clear of where every other one is or is going
  private choose(k: number, T: number) {
    const i = this.walkers[k], w = this.W[i], m = this.now[k], len = w.c.len_m, reach = Math.min(34, Math.max(5, len * 1.9)); const l = this.lead(k), L = l < 0 ? null : this.now[l]; let best = -1e9, at: number[] | null = null, from = -1;
    const hx = L ? L.gx : w.cx, hy = L ? L.gy : w.cy, wide = L ? this.W[this.walkers[l]].c.len_m * 1.9 : reach;   // (a follower's ground is round where its leader is going)
    for (let a = 0; a < 14; a++) for (const f of [0.3, 0.6, 1]) { const u = (a + hash(i, m.n, 31)) / 14 * TAU, x = hx + Math.cos(u) * wide * f, y = hy + Math.sin(u) * wide * f, d = Math.hypot(x - m.x, y - m.y); if (d < len * 0.35 || d < 1) continue; if (!L && this.stage && this.stage(w.cx, w.cy, 0) && !this.stage(x, y, len)) continue;
      let good = true; const S = Math.max(6, Math.ceil(d / 2)); for (let s = 1; s <= S && good; s++) good = w.ok(m.x + (x - m.x) * s / S, m.y + (y - m.y) * s / S); if (!good) continue;
      // (a wader keeps off the rounds of every swimmer a metre long or more: none is ever trodden on, and no hunt is drawn)
      if (w.c.zone === 'edge') { for (const [rx, ry, rl] of this.rounds) if (segPt(m.x, m.y, x, y, rx, ry) < Math.min(0.52 * (len + rl), Math.hypot(rx - m.x, ry - m.y) * 0.98)) { good = false; break; } if (!good) continue; }
      let near = 1e9; const mine = [m.x, m.y, x, y];
      for (let q = 0; q < this.now.length && good; q++) { if (q === k) continue; const o = this.now[q], r = this.room(i, this.walkers[q]), g = apart(mine, [o.x, o.y, o.gx, o.gy]), had = Math.hypot(o.x - m.x, o.y - m.y); if (g < Math.min(r, had * 0.98)) good = false;
        const fear = this.eats[this.walkers[q]][i]; if (fear || this.W[this.walkers[q]].c.len_m > len * 1.3) { const e = Math.hypot(o.gx - x, o.gy - y) / r / (fear ? 2 : 1); if (e < near) { near = e; from = q; } } }
      if (!good) continue;
      // (it likes a new view, an easy turn, and not to end beside a bigger animal)
      const score = 0.5 * Math.min(1, d / reach) - 0.35 * off(m.h, Math.atan2(y - m.y, x - m.x)) / Math.PI - 1.4 * Math.max(0, 1 - near / 2.2) + 0.7 * hash(i * 31 + a, m.n, Math.round(f * 10) + 30) + this.lure(i, m, x, y, len); if (score > best) { best = score; at = [x, y]; } }
    m.n++; const crowd = from >= 0 && Math.hypot(this.now[from].x - m.x, this.now[from].y - m.y) < (this.eats[this.walkers[from]][i] ? 3.4 : 1.7) * this.room(i, this.walkers[from]);
    if (at && l < 0 && w.c.lives === 'herd') this.now.forEach((o, q) => { if (this.lead(q) === k && o.v === 0) o.until = Math.min(o.until, T + 0.6 + 3 * hash(this.walkers[q], m.n, 37)); });   // (the leader is off: the others come after it, one by one)
    if (at) { m.sx = m.x; m.sy = m.y; m.gx = at[0]; m.gy = at[1]; m.doing = crowd ? 'room' : 'walk'; m.whom = crowd ? this.walkers[from] : -1; } else m.until = T + 3 + 3 * hash(i, m.n, 35); }
  private tick() { const T = this.step * DT;
    this.now.forEach((m, k) => { const i = this.walkers[k], w = this.W[i], len = w.c.len_m, most = 0.75 * Math.pow(Math.max(0.4, len), 0.22), spin = 1.5 / Math.pow(Math.max(0.5, len), 0.42) * DT;
      if (m.doing === 'walk' || m.doing === 'room') { const dx = m.gx - m.x, dy = m.gy - m.y, d = Math.hypot(dx, dy), to = Math.atan2(dy, dx); m.h = turnTo(m.h, to, spin); const face = Math.max(0, Math.cos(off(m.h, to)));
        const want = off(m.h, to) > 0.9 ? 0 : most * face * Math.min(1, 0.12 + d / (len * 0.5)); m.v += Math.max(-0.8 * DT, Math.min(0.5 * DT, want - m.v)); const go = Math.min(d, m.v * DT); if (d > 1e-9) { m.x += dx / d * go; m.y += dy / d * go; } m.walked += go; m.phase += go / strideM(w.c); m.gait = Math.min(1, m.v / most);
        if (d - go < 0.05) { m.gx = m.x; m.gy = m.y; m.v = 0; m.gait = 0; m.doing = 'stand'; m.whom = -1; m.until = T + Math.min(30, 5 + m.walked / most * (0.35 + 0.4 * hash(i, m.n, 36))); m.walked = 0; if (this.grid) this.settle(k, T); }
        if (this.grid) this.body(m, i, T); return; }
      if (this.grid) { this.body(m, i, T); if (m.doing === 'stand' && m.face) m.h = turnTo(m.h, this.land!.turn + (m.face > 0 ? 0 : Math.PI), spin); }
      if (T >= m.until && m.feed < 0.05) { this.choose(k, T); return; }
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
    if (m.doing === 'watch') { const p = at(m.whom), g = G[this.tie(i, m.whom)]; m.h = turnTo(m.h, Math.atan2(p.y - m.y, p.x - m.x), spin * 0.6);
      if (T > m.bored) { m.doing = 'stand'; m.boredBy = m.whom; m.bored = T + 16 + 10 * hash(i, this.step, 59); m.whom = -1; m.since = T; m.until = Math.max(m.until, T + 5); }
      else if (g.leave && Math.hypot(p.x - m.x, p.y - m.y) < g.leave * g.notice * 4.5 * (len * 0.6 + this.W[m.whom].c.len_m) / 2) m.until = Math.min(m.until, T + 1.5);
      return; }
    if (this.step % 12 !== (k * 5) % 12) return; let who = -1, bd = 1;
    this.W.forEach((o, j) => { if (j === i) return; const q = this.walkers.indexOf(j), p = at(j), tie = this.tie(i, j), g = G[tie];
      if (tie === 'herd') { const e = q >= 0 ? this.now[q] : null; if (e && e.doing === 'watch' && e.whom >= 0 && G[this.tie(j, e.whom)] === G.fears && Math.hypot(p.x - m.x, p.y - m.y) < (g.passes_m || 0) * len && !(m.boredBy === e.whom && T < m.bored) && bd > 0.5) { bd = 0.5; who = e.whom; } return; }
      if (!g.notice || (m.boredBy === j && T < m.bored) || (q >= 0 ? this.now[q].v < 0.2 && tie !== 'fears' : o.still || o.c.zone === 'air' || o.c.zone === 'water')) return;
      const e = Math.hypot(p.x - m.x, p.y - m.y) / (2.2 * (len * 0.6 + o.c.len_m) * g.notice); if (e < bd) { bd = e; who = j; } });
    if (who >= 0 && who !== i) { m.doing = 'watch'; m.whom = who; m.bored = T + G[this.tie(i, who)].stare_s * (0.8 + 0.5 * hash(i, this.step, 60)); if (m.until < m.bored) m.until = m.bored + 0.5; } }
  /** what every walker is doing at a clock time */
  private to(t: number) { const want = Math.max(0, Math.floor(t / DT)); if (want < this.step) { const s = Math.min(this.snaps.length - 1, Math.floor(want / SNAP)); this.now = this.snaps[s].map(m => ({ ...m })); this.step = s * SNAP; } while (this.step < want) this.tick(); }
  pose(i: number, t: number): Pose { this.to(t); const m = this.now[this.walkers.indexOf(i)], f = Math.max(0, t / DT - Math.floor(t / DT)), d = Math.min(Math.hypot(m.gx - m.x, m.gy - m.y), m.v * DT * f), a = Math.atan2(m.gy - m.y, m.gx - m.x);
    return { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, h: m.h, phase: m.phase + d / strideM(this.W[i].c), alt: 0, still: false, rest: m.v === 0, gait: m.gait, doing: m.doing, whom: m.whom < 0 ? null : this.W[m.whom].c.name, ...(this.grid ? { act: m.feed > 0.3 ? m.act : null, feed: m.feed, alert: m.alert, flick: this.swish(m, i, t) } : {}) }; }
}
