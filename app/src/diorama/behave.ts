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
import { hash, pose0, type Pose, type Walk } from './scene';

export type Doing = 'stand' | 'walk' | 'watch' | 'room';
interface Mind { x: number; y: number; h: number; gx: number; gy: number; sx: number; sy: number; v: number; gait: number; phase: number; doing: Doing; whom: number; until: number; walked: number; n: number }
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
  constructor(private W: Walk[], ties: [string, string, number][], private stage: ((x: number, y: number, len: number) => boolean) | null) {
    this.eats = W.map(a => W.map(b => ties.some(t => t[0] === a.c.name && t[1] === b.c.name)));
    this.rounds = W.flatMap(w => w.c.zone !== 'water' || w.c.len_m < 1 ? [] : Array.from({ length: 24 }, (_, s) => { const u = s / 24 * TAU, ex = w.still ? 0 : w.a * Math.cos(u), ey = w.still ? 0 : w.b * Math.sin(u); return [w.cx + ex * Math.cos(w.tilt) - ey * Math.sin(w.tilt), w.cy + ex * Math.sin(w.tilt) + ey * Math.cos(w.tilt), w.c.len_m]; }));
    this.walkers = W.flatMap((w, i) => !w.still && (w.c.zone === 'bank' || w.c.zone === 'edge') ? [i] : []);
    this.now = this.walkers.map(i => { const p = pose0(W[i], 0); return { x: p.x, y: p.y, h: p.h, gx: p.x, gy: p.y, sx: p.x, sy: p.y, v: 0, gait: 0, phase: 0, doing: 'stand', whom: -1, until: 0.8 + 3.2 * hash(i, 21), walked: 0, n: 0 }; });
    // (nobody starts on top of anybody: the first of each kind keep the places the scene gives them, biggest first; whoever is then too close stands on the nearest clear piece of its own ground)
    const set: number[] = [], clear = (k: number, x: number, y: number, r: number) => set.every(q => Math.hypot(this.now[q].x - x, this.now[q].y - y) >= r * this.room(this.walkers[k], this.walkers[q]));
    for (const k of this.now.map((_, k) => k).sort((a, b) => { const A = W[this.walkers[a]], B = W[this.walkers[b]]; return Math.min(A.k, 1) - Math.min(B.k, 1) || B.c.len_m - A.c.len_m || a - b; })) { const m = this.now[k], w = W[this.walkers[k]];
      if (!clear(k, m.x, m.y, 0.85)) { const on = this.stage && this.stage(m.x, m.y, 0); find: for (let r = 1; r < 40; r++) for (let q = 0; q < 16; q++) { const u = (q + hash(k, r, 41)) / 16 * TAU, x = m.x + Math.cos(u) * r * 0.5, y = m.y + Math.sin(u) * r * 0.5; if (!w.ok(x, y) || (on && !this.stage!(x, y, 0)) || !clear(k, x, y, 1)) continue; m.x = m.gx = m.sx = x; m.y = m.gy = m.sy = y; break find; } }
      set.push(k); }
    this.snaps.push(this.copy()); }
  private copy() { return this.now.map(m => ({ ...m })); }
  /** the one a herd animal follows (its place among the walkers), or -1 */
  private lead(k: number) { const w = this.W[this.walkers[k]]; if (w.c.lives !== 'herd' || !w.k) return -1; return this.walkers.findIndex(j => this.W[j].i === w.i && this.W[j].k === 0); }
  /** the room two animals leave between their middles (closer in a herd) */
  private room(i: number, j: number) { return (this.W[i].i === this.W[j].i && this.W[i].c.lives === 'herd' ? 0.44 : 0.56) * (this.W[i].c.len_m + this.W[j].c.len_m); }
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
      const score = 0.5 * Math.min(1, d / reach) - 0.35 * off(m.h, Math.atan2(y - m.y, x - m.x)) / Math.PI - 1.4 * Math.max(0, 1 - near / 2.2) + 0.7 * hash(i * 31 + a, m.n, Math.round(f * 10) + 30); if (score > best) { best = score; at = [x, y]; } }
    m.n++; const crowd = from >= 0 && Math.hypot(this.now[from].x - m.x, this.now[from].y - m.y) < (this.eats[this.walkers[from]][i] ? 3.4 : 1.7) * this.room(i, this.walkers[from]);
    if (at && l < 0 && w.c.lives === 'herd') this.now.forEach((o, q) => { if (this.lead(q) === k && o.v === 0) o.until = Math.min(o.until, T + 0.6 + 3 * hash(this.walkers[q], m.n, 37)); });   // (the leader is off: the others come after it, one by one)
    if (at) { m.sx = m.x; m.sy = m.y; m.gx = at[0]; m.gy = at[1]; m.doing = crowd ? 'room' : 'walk'; m.whom = crowd ? this.walkers[from] : -1; } else m.until = T + 3 + 3 * hash(i, m.n, 35); }
  private tick() { const T = this.step * DT;
    this.now.forEach((m, k) => { const i = this.walkers[k], w = this.W[i], len = w.c.len_m, most = 0.75 * Math.pow(Math.max(0.4, len), 0.22), spin = 1.5 / Math.pow(Math.max(0.5, len), 0.42) * DT;
      if (m.doing === 'walk' || m.doing === 'room') { const dx = m.gx - m.x, dy = m.gy - m.y, d = Math.hypot(dx, dy), to = Math.atan2(dy, dx); m.h = turnTo(m.h, to, spin); const face = Math.max(0, Math.cos(off(m.h, to)));
        const want = off(m.h, to) > 0.9 ? 0 : most * face * Math.min(1, 0.12 + d / (len * 0.5)); m.v += Math.max(-0.8 * DT, Math.min(0.5 * DT, want - m.v)); const go = Math.min(d, m.v * DT); if (d > 1e-9) { m.x += dx / d * go; m.y += dy / d * go; } m.walked += go; m.phase += go / strideM(w.c); m.gait = Math.min(1, m.v / most);
        if (d - go < 0.05) { m.gx = m.x; m.gy = m.y; m.v = 0; m.gait = 0; m.doing = 'stand'; m.whom = -1; m.until = T + Math.min(30, 5 + m.walked / most * (0.35 + 0.4 * hash(i, m.n, 36))); m.walked = 0; }
        return; }
      if (T >= m.until) { this.choose(k, T); return; }
      // standing: twice in five seconds or so it looks about. The nearest thing on the move, for its size, is worth turning to
      if (this.step % 24 === (i * 5) % 24) { let who = -1, bd = 1; this.W.forEach((o, j) => { if (j === i) return; const q = this.walkers.indexOf(j), p = q >= 0 ? this.now[q] : pose0(o, T); if (q >= 0 ? this.now[q].v < 0.2 : o.still || o.c.zone === 'air' || w.c.zone !== 'edge') return;
          const e = Math.hypot(p.x - m.x, p.y - m.y) / (4.5 * (len * 0.6 + o.c.len_m)) / (this.eats[j][i] ? 2 : this.eats[i][j] ? 1.6 : 1); if (e < bd) { bd = e; who = j; } }); m.whom = who; m.doing = who >= 0 ? 'watch' : 'stand';
        if (who >= 0 && this.eats[who][i] && bd < 0.35) m.until = Math.min(m.until, T + 1.5); }   // (what ate it is near: it will not stand long)
      if (m.doing === 'watch' && m.whom >= 0) { const q = this.walkers.indexOf(m.whom), p = q >= 0 ? this.now[q] : pose0(this.W[m.whom], T); m.h = turnTo(m.h, Math.atan2(p.y - m.y, p.x - m.x), spin * 0.6); } });
    this.step++; if (this.step % SNAP === 0 && this.snaps.length === this.step / SNAP) this.snaps.push(this.copy()); }
  /** what every walker is doing at a clock time */
  private to(t: number) { const want = Math.max(0, Math.floor(t / DT)); if (want < this.step) { const s = Math.min(this.snaps.length - 1, Math.floor(want / SNAP)); this.now = this.snaps[s].map(m => ({ ...m })); this.step = s * SNAP; } while (this.step < want) this.tick(); }
  pose(i: number, t: number): Pose { this.to(t); const m = this.now[this.walkers.indexOf(i)], f = Math.max(0, t / DT - Math.floor(t / DT)), d = Math.min(Math.hypot(m.gx - m.x, m.gy - m.y), m.v * DT * f), a = Math.atan2(m.gy - m.y, m.gx - m.x);
    return { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, h: m.h, phase: m.phase + d / strideM(this.W[i].c), alt: 0, still: false, rest: m.v === 0, gait: m.gait, doing: m.doing, whom: m.whom < 0 ? null : this.W[m.whom].c.name }; }
}
