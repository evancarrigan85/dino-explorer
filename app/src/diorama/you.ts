// The reader is one of the animals (Evan, 22 Dec 2026: “Can the user control one? Like a mini don't starve?”).
//
// One animal of a living scene stops choosing for itself and goes where it is sent. Everything else goes on by its own rules (behave.ts): the herd it leads
// comes after it, what it hunts runs from it, and what hunted it comes for it. It has to eat what its kind ate, drink where there is water, rest when it is
// spent, and last from first light to dark. What it may eat and who comes for it are the scene's food web and behaviour grid, nothing else. How fast it gets
// hungry, how long a day lasts and how a blow is taken are this game's, and the page says so. No chance: the same taps at the same moments give the same day.
// Never gore: one that is caught lies down as the picture goes dark.
import { hash } from './scene';
import type { Minds, Mind } from './behave';

export type End = 'dark' | 'caught' | 'hungry' | 'thirsty';
export interface Need { food: number; water: number | null; strength: number; health: number }
export interface Told { say: string; urgent: boolean; need: Need; day: number; f: number; over: End | null; by: string | null; can: { eat: boolean; drink: boolean; rest: boolean; face: boolean }; doing: 'eat' | 'drink' | 'rest' | null; run: boolean; did: { ate: number; drank: number; ran: number; caught: number; hits: number; m: number }; at: [number, number]; goal: [number, number] | null; chasing: string | null; hunter: { name: string; x: number; y: number; close: boolean } | null; meat: boolean; plants: boolean }
export const DAY_S = 210;   // a day, in seconds of play
const DT = 0.1, CELL = 4, DAWN = 28, BARE = 1;   // (a square of plants CELL metres a side is cropped bare in about seven seconds)

export class You {
  need: Need; over: End | null = null; by: string | null = null; day = 1; f = 0; goal: [number, number] | null = null; run = false;
  readonly did = { ate: 0, drank: 0, ran: 0, caught: 0, hits: 0, m: 0 };
  readonly name: string; readonly len: number; readonly meat: boolean; readonly plants: boolean;
  private t0 = -1; private mode: 'eat' | 'drink' | 'rest' | null = null; private prey = -1; private bare = new Map<string, number>(); private news = ''; private newsTo = 0; private newsBad = false; private spent = false;
  private hunt: { h: number; st: 'come' | 'rush' | 'done'; at: number; warned: number } | null = null; private nextHunt = 0; private hunts = 0;
  constructor(private M: Minds, readonly k: number) { const w = M.W[M.walkers[k]], g = M.grid!.animals[w.c.name]; this.name = w.c.name; this.len = w.c.len_m; this.plants = !!(g.graze || g.browse); this.meat = !!g.feed; this.need = { food: 0.62, water: g.drink ? 0.62 : null, strength: 1, health: 1 }; }
  private get me(): Mind { return this.M.now[this.k]; }
  private kind(q: number) { return this.M.W[this.M.walkers[q]].c; }
  /** may `h` hunt `p`: the food web has it, or the behaviour grid has them meet as hunter and hunted */
  private hunts2(h: number, p: number) { const M = this.M, a = this.kind(h).name, b = this.kind(p).name; return M.eats[M.walkers[h]][M.walkers[p]] || (M.grid!.meets || []).some(m => m.hunter === a && m.prey === b); }
  private young(q: number) { const w = this.M.W[this.M.walkers[q]]; return (w.c.young || 0) > 0 && w.k >= (w.c.n || 1) - (w.c.young || 0); }
  private horned(h: number, p: number) { const a = this.kind(h).name, b = this.kind(p).name; return (this.M.grid!.meets || []).some(m => m.hunter === a && m.prey === b && (m.cards.butt || 0) > 0); }
  private say(s: string, T: number, bad = false, long = 4.5) { this.news = s; this.newsTo = T + long; this.newsBad = bad; }
  private cell(x: number, y: number) { return Math.floor(x / CELL) + ',' + Math.floor(y / CELL); }
  private leaves(x: number, y: number) { const l = this.M.land!; if (!this.plants) return 0; const g = this.M.grid!.animals[this.name], v = Math.max(g.graze ? l.green(x, y) : 0, g.browse && l.tree(x, y) < this.len ? 0.9 : 0); return v * Math.max(0, BARE - (this.bare.get(this.cell(x, y)) || 0)); }
  /** the body it could eat from where it stands, or -1 */
  private body() { if (!this.meat) return -1; const m = this.me, M = this.M; let best = 1e9, n = -1; M.dead.forEach((b, i) => { if (b.of === this.name && b.k === this.k || !M.W.some((o, j) => o.c.name === b.of && (M.eats[M.walkers[this.k]][j] || (M.grid!.meets || []).some(z => z.hunter === this.name && z.prey === b.of)))) return; const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < 0.5 * this.len + 0.14 * b.len + 0.3 && d < best) { best = d; n = i; } }); return n; }

  // ---- finding a way. The ground as squares it can stand on, searched outward from where it is (so the nearest is found first); whoever is in the way is gone round
  private sips = new Map<string, [number, number] | null>();
  private stood = new Map<string, number>();
  private ground(k: number, c: number, i: number, j: number) { const w = this.M.W[this.M.walkers[k]], key = w.i + '|' + i + ',' + j; let v = this.stood.get(key); if (v == null) this.stood.set(key, v = w.ok(i * c, j * c) ? 1 : k === this.k && this.wades(i * c, j * c) ? 2.5 : 0); return v; }
  /** can the reader's animal stand there: where its kind walks, or in shallow water (a small stream stops nobody) */
  can0(x: number, y: number) { return this.M.W[this.M.walkers[this.k]].ok(x, y) || this.wades(x, y); }
  private wades(x: number, y: number) { return this.M.land!.ford(x, y, this.len); }
  /** will it step aside for the reader: anything that is not hunting it, nor stands its ground, nor is busy with a meeting */
  private mild(q: number) { const o = this.M.now[q]; return o.died < 0 && o.meet < 0 && o.bout < 0 && !this.hunts2(q, this.k); }
  /** how near the reader's animal may push past another (a share of their two lengths): a mild one is shouldered by, and steps away */
  berth(q: number) { const o = this.M.now[q]; if (q === this.prey || o.died >= 0 && this.meat) return 0; return o.died >= 0 || this.mild(q) ? (this.me.held > 0.9 ? 0.1 : 0.22) : 0.4; }
  private aside(x: number, y: number) { const M = this.M, m = this.me; if (M.step % 5) return; const a = Math.atan2(y - m.y, x - m.x), D = Math.min(Math.hypot(x - m.x, y - m.y), this.len * 0.8 + 3); M.now.forEach((o, q) => { if (q === this.k || q === this.prey || !this.mild(q) || o.v > 0.2) return; const L = this.kind(q).len_m, r = 0.5 * (this.len + L), dx = o.x - m.x, dy = o.y - m.y, u = Math.max(0, Math.min(D, dx * Math.cos(a) + dy * Math.sin(a))), px = dx - Math.cos(a) * u, py = dy - Math.sin(a) * u; if (Math.hypot(px, py) > r || u <= 0 && Math.hypot(dx, dy) > r) return;
      const b = Math.hypot(px, py) > 0.2 ? Math.atan2(py, px) : a + 1.4; M.part(q); M.send(q, M.way(q, L * 0.35, L * 1.3, this.k, (X, Y, d) => 1.2 * Math.min(1.4, Math.hypot(X - m.x - Math.cos(a) * u, Y - m.y - Math.sin(a) * u) / r) - 0.2 * d / L - 0.3 * Math.abs(Math.sin((Math.atan2(Y - o.y, X - o.x) - b) / 2)), true), 'room', M.walkers[this.k], 1.9); }); }
  /** the way from an animal to the first square that will do, or failing that to the one nearest (x, y): places to pass through, in order */
  private trail(k: number, x: number, y: number, will: ((x: number, y: number) => boolean) | null, reach = 90): number[][] | null { const M = this.M, m = M.now[k], len = this.kind(k).len_m, c = Math.max(0.5, Math.min(1.5, len * 0.32)), I = Math.round(m.x / c), J = Math.round(m.y / c), N = 2 * Math.ceil(reach / c) + 1, H = (N - 1) / 2, from = new Int32Array(N * N).fill(-2), cost = new Float32Array(N * N).fill(1e9);
    const rest = M.now.map((o, q) => [o.x, o.y, q === k || o.died >= 0 || o.v > 0.3 || q === this.prey && k === this.k || q === this.k ? 0 : Math.min((k === this.k && this.mild(q) ? 0.24 : 0.47) * (len + this.kind(q).len_m), Math.hypot(o.x - m.x, o.y - m.y) * 0.97)]).filter(o => o[2] > 0);
    const at = (i: number, j: number) => (j - J + H) * N + (i - I + H), rings: number[][] = [[at(I, J)]]; cost[at(I, J)] = 0; from[at(I, J)] = -1; let best = at(I, J), bd = Math.hypot(x - m.x, y - m.y), seen = 0; const goal = Math.max(0.3, c * 0.75);
    out: for (let d = 0; d < rings.length && seen < 22000; d++) for (const n of rings[d] || []) { if (Math.round(cost[n] * 2) !== d) continue; seen++; const i = n % N - H + I, j = Math.floor(n / N) - H + J, X = i * c, Y = j * c; if (will) { if (d && will(X, Y)) { best = n; bd = 0; break out; } } else { const e = Math.hypot(x - X, y - Y); if (e < bd - 1e-6) { bd = e; best = n; } if (e < goal) { best = n; break out; } }
      for (const [a, b, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.5], [1, -1, 1.5], [-1, 1, 1.5], [-1, -1, 1.5]]) { const p = i + a, q = j + b; if (Math.abs(p - I) > H || Math.abs(q - J) > H) continue; const z = at(p, q), g = cost[n] + w * (this.ground(k, c, p, q) || 1); if (g >= cost[z] || !this.ground(k, c, p, q) || rest.some(o => Math.hypot(o[0] - p * c, o[1] - q * c) < o[2])) continue; cost[z] = g; from[z] = n; const r = Math.round(g * 2); (rings[r] ||= []).push(z); } }
    if (will && bd > 0 || best === at(I, J)) return null; const way: number[][] = []; for (let n = best; n >= 0; n = from[n]) way.push([(n % N - H + I) * c, (Math.floor(n / N) - H + J) * c]); way.reverse(); return way; }
  /** is the straight line from an animal to a place open ground, with nobody standing on it */
  private open(k: number, X: number, Y: number) { const M = this.M, m = M.now[k], w = M.W[M.walkers[k]], len = w.c.len_m, D = Math.hypot(X - m.x, Y - m.y), S = Math.max(2, Math.ceil(D / 0.4)); for (let s = 1; s <= S; s++) { const x = m.x + (X - m.x) * s / S, y = m.y + (Y - m.y) * s / S; if (!(k === this.k ? this.can0(x, y) : w.ok(x, y))) return false; }
    return M.now.every((o, q) => { if (q === k || o.died >= 0 || k === this.k && q === this.prey || q === this.k) return true; const vx = X - m.x, vy = Y - m.y, u = Math.max(0, Math.min(1, ((o.x - m.x) * vx + (o.y - m.y) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(m.x + vx * u - o.x, m.y + vy * u - o.y) > Math.min((k === this.k && this.mild(q) ? 0.24 : 0.46) * (len + this.kind(q).len_m), Math.hypot(o.x - m.x, o.y - m.y) * 0.97); }); }
  /** the next straight leg of the way to a place, and how near to it the way comes */
  private leg(k: number, x: number, y: number): { to: number[]; miss: number } | null { if (this.open(k, x, y)) return { to: [x, y], miss: 0 }; const way = this.trail(k, x, y, null); if (!way) return null; const z = way[way.length - 1], miss = Math.hypot(z[0] - x, z[1] - y); for (let n = way.length - 1; n > 0; n -= n > 12 ? 3 : 1) if (this.open(k, way[n][0], way[n][1])) return { to: way[n], miss }; return way[1] ? { to: way[1], miss } : null; }

  /** water within reach of its mouth there, to the left (-1) or the right (1) of the page; 0: none. (A little more reach than the others' rule: a hand cannot place it to the hair) */
  private sip(x: number, y: number) { const l = this.M.land!; return l.drink(x, y, this.len) || l.drink(x, y, this.len * 1.12) || l.drink(x, y, this.len * 1.24) || l.drink(x, y, this.len * 1.36); }

  // ---- what the hand asks for
  /** a tap on the ground (or on an animal, `q` its place among the walkers) */
  tap(x: number, y: number, run: boolean, q = -1) { if (this.over) return; const M = this.M, w = M.W[M.walkers[this.k]], T = M.step * DT; this.mode = null; this.me.act = null; this.run = run; this.prey = -1;
    if (q >= 0 && q !== this.k && M.now[q].died < 0 && this.hunts2(this.k, q)) { if (this.young(q)) { this.say('The grown ones are guarding that young one.', T); return; } this.prey = q; this.goal = [M.now[q].x, M.now[q].y]; return; }
    if (q >= 0 && q !== this.k && this.meat && M.now[q].died < 0 && run) this.say('That is not one you hunt here.', T);
    // (a tap on a body: it stands beside it, its head over the meat)
    if (this.meat) { const c = Math.cos(M.land!.turn), s = Math.sin(M.land!.turn), m = this.me, b = M.dead.find(b => Math.hypot(b.x - x, b.y - y) < Math.max(1, 0.26 * b.len)); if (b && this.need.food < 0.98) { let bd = 1e9; for (const [u, v] of [[1, -0.1], [-1, -0.1], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7]]) { const dx = u * (0.45 * this.len + 0.08 * b.len), dy = Math.abs(v) > 0.5 ? v * (0.2 * b.len + 0.3 * this.len) : v * b.len, X = b.x + dx * c + dy * s, Y = b.y + dx * s - dy * c, d = Math.hypot(X - m.x, Y - m.y); if (d < bd && this.can0(X, Y)) { bd = d; this.goal = [X, Y]; } } if (bd > 0.6 && bd < 1e9) return; this.goal = null; } }
    // (a tap on water, on a tree or on a body means the nearest place it can stand beside it)
    const free = (X: number, Y: number) => this.can0(X, Y) && M.now.every((o, j) => j === this.k || o.died >= 0 || Math.hypot(o.x - X, o.y - Y) > (this.mild(j) ? 0.24 : 0.46) * (this.len + this.kind(j).len_m)); let at: [number, number] | null = free(x, y) ? [x, y] : null; const wet = !w.ok(x, y) && this.need.water != null;
    if (!at || wet) for (let r = 0.5; r < Math.max(30, this.len * 3) && !(at && !wet); r += 0.75) { let got: [number, number] | null = null; for (let a = 0; a < 28; a++) { const u = a / 28 * Math.PI * 2, X = x + Math.cos(u) * r, Y = y + Math.sin(u) * r; if (!free(X, Y)) continue; if (this.sip(X, Y)) { got = [X, Y]; break; } if (!at) at = [X, Y]; } if (got) { at = got; break; } if (at && r > this.len * 1.6) break; }
    this.goal = at; if (!at) this.say('You can’t get there.', T); }
  /** a push one way, from the keys: dx, dy in metres of ground */
  push(dx: number, dy: number, run: boolean) { if (this.over) return; const m = this.me, d = Math.hypot(dx, dy) || 1; for (const f of [1, 0.6, 0.3]) for (const a of [0, 0.4, -0.4, 0.9, -0.9]) { const c = Math.cos(a), s = Math.sin(a), X = m.x + (dx * c - dy * s) / d * this.len * 1.2 * f, Y = m.y + (dx * s + dy * c) / d * this.len * 1.2 * f; if (this.can0(X, Y)) { this.mode = null; m.act = null; this.prey = -1; this.run = run; this.goal = [X, Y]; return; } } }
  sprint(on: boolean) { this.run = on; }
  rest() { if (this.over) return; const m = this.me; if (this.mode === 'rest') { this.mode = null; m.act = null; return; } this.stop(); this.mode = 'rest'; m.act = 'rest'; m.since = this.M.step * DT; m.until = 1e9; }
  /** turn and face what is coming, head down: only for one that could */
  stand() { if (this.over || !this.hunt) return; this.stop(); const m = this.me, h = this.hunt.h; m.doing = 'face'; m.whom = this.M.walkers[h]; m.br = 1; m.act = null; this.mode = null; }
  another() { if (this.over !== 'dark') return; this.over = null; this.day++; this.t0 = this.M.step * DT; this.f = 0; this.need.health = Math.min(1, this.need.health + 0.3); this.need.strength = 1; this.need.food = Math.max(0.35, this.need.food - 0.2); if (this.need.water != null) this.need.water = Math.max(0.35, this.need.water - 0.2); this.bare.clear(); this.nextHunt = this.M.step * DT + DAWN * 0.7; this.hunt = null; }
  private stop() { const m = this.me; this.goal = null; this.prey = -1; m.gx = m.x; m.gy = m.y; m.v = m.gait = m.run = 0; m.doing = 'stand'; m.fast = 1; }

  // ---- a tenth of a second
  tick(T: number) { const m = this.me, n = this.need; if (this.t0 < 0) { this.t0 = T; this.nextHunt = T + DAWN; this.say('You are ' + (/^an? /.test(this.name) ? '' : /^[AEIOU]/.test(this.name) ? 'an ' : 'a ') + this.name + '. Tap where you want to go. Tap twice to run.', T, false, 7); }
    if (this.over) { if (this.over !== 'dark' && m.died < 0) { m.act = 'rest'; m.doing = 'stand'; m.until = 1e9; } return; }
    this.f = Math.min(1, (T - this.t0) / DAY_S); if (this.f >= 1) { this.over = 'dark'; this.stop(); this.mode = null; if (this.hunt) this.call(T); return; }
    // needs. Food lasts most of a day, water less; strength is for running, and comes back standing still, sooner lying down
    const running = m.v > 0 && m.fast > 3; n.food = Math.max(0, n.food - DT / 185 * (running ? 1.8 : 1)); if (n.water != null) n.water = Math.max(0, n.water - DT / 140 * (running ? 1.8 : 1));
    n.strength = Math.max(0, Math.min(1, n.strength + (running ? -DT / 13 : m.lie > 0.6 ? DT / 9 : m.v > 0 ? DT / 60 : DT / 26))); if (n.strength <= 0) this.spent = true; else if (n.strength > 0.3) this.spent = false;
    if (n.food <= 0 || n.water === 0) n.health = Math.max(0, n.health - DT / 34); else if (n.food > 0.3 && (n.water ?? 1) > 0.3) n.health = Math.min(1, n.health + DT / (m.lie > 0.6 ? 40 : 95));
    if (n.health <= 0) return this.end(n.water === 0 ? 'thirsty' : 'hungry', null);
    this.go(T); this.others(T); this.danger(T); this.keep(T); }
  private end(why: End, by: string | null) { this.over = why; this.by = by; this.stop(); this.mode = null; this.hunt = null; this.me.br = 0; }

  /** on its way: straight there if it can, else by the best way round, a leg at a time */
  private go(T: number) { const M = this.M, m = this.me; if (!this.goal) { if (m.doing === 'walk' || m.doing === 'strike') this.stop(); return; } if (this.prey >= 0) { const p = M.now[this.prey]; if (p.died >= 0) { this.stop(); return; } this.goal = [p.x, p.y]; }
    m.br = 0; const [x, y] = this.goal, d = Math.hypot(x - m.x, y - m.y), fast = this.run && !this.spent && (this.prey < 0 || M.gap(this.k, this.prey) < 3.6 || m.fast > 3 && m.v > 0), pace = fast ? M.quick(this.k, !this.meat || this.prey < 0) * (this.need.health < 0.3 ? 0.8 : 1) : 1.9;
    if (this.prey < 0 && d < 0.15) { this.stop(); return; } if (m.v > 0) this.did.m += m.v * DT;
    const doing = this.prey >= 0 && fast && M.gap(this.k, this.prey) < 3 ? 'strike' : 'walk', whom = this.prey >= 0 ? M.walkers[this.prey] : -1; m.fast = pace; if (m.doing === doing && M.step % (this.prey >= 0 ? 4 : 10) && Math.hypot(m.gx - m.x, m.gy - m.y) > 0.4 && this.last === this.goal[0] + this.goal[1]) return; this.last = this.prey >= 0 ? this.last : this.goal[0] + this.goal[1];
    const l = this.leg(this.k, x, y); if (!l || l.miss > 0 && l.miss >= d - Math.min(0.5, 0.2 * this.len)) { this.stop(); if (d > this.len) this.say('That is as near as you can get.', T); return; } const v = m.v; M.send(this.k, l.to, doing, whom, pace, true); m.v = v; this.aside(l.to[0], l.to[1]); }
  private last = 0; private ateAt = -99; private drankAt = -99;   // (a meal and a drink are counted once: twelve seconds without one, and the next is another)

  /** what it hunts, and what it does about it */
  private others(T: number) { const M = this.M, m = this.me; if (!this.meat) return; const loud = m.v > 0 && m.fast > 3;
    if (M.step % 5 === 0) M.now.forEach((o, q) => { if (q === this.k || o.died >= 0 || !this.hunts2(this.k, q) || o.meet >= 0) return; const near = M.gap(this.k, q), hard = this.horned(this.k, q) && !this.young(q); if (near < (loud ? 2.4 : 0.85) && o.doing !== 'flee' && !(hard && q === this.prey)) { M.flee(q, this.k); if (q === this.prey && !loud) this.say('It has seen you. Run!', T, true, 3); } });
    if (this.prey < 0) return; const p = this.prey, o = M.now[p], near = M.gap(this.k, p), pal = this.kind(p).name;
    if (this.horned(this.k, p)) { if (near < 1.5 && o.doing !== 'face') { o.doing = 'face'; o.whom = M.walkers[this.k]; o.act = null; o.gx = o.x; o.gy = o.y; o.br = 1; } if (near < 0.12) { o.hit = 0.6; o.br = 0; this.struck(0.34); this.stop(); this.say(pal + ' hit you with its horns. Get away!', T, true); o.doing = 'watch'; o.bored = T + 6; } return; }
    if (near < -0.3 && m.fast > 3) { const V = o; V.died = T; M.hold(); V.doing = 'down'; V.v = V.gait = V.run = V.feed = V.alert = V.brace = 0; V.gx = V.x; V.gy = V.y; V.meet = -1; V.act = null; V.whom = -1; V.want = ''; M.dead.push({ x: V.x, y: V.y, len: this.kind(p).len_m, of: pal, k: p, at: T, eaten: 0, old: 0 }); this.did.caught++; this.stop(); this.mode = 'eat'; this.say('You caught it. Eat.', T); }
    else if (this.spent) { this.stop(); this.say('Too tired to chase. It got away.', T); } else if (near > 5.5 && m.fast > 3 && m.v > 0) { this.stop(); this.say('It got away. Most hunts end like that.', T); } }
  private struck(by: number) { const m = this.me; m.hit = 1; m.hurt = 1; this.need.health = Math.max(0, this.need.health - by); this.did.hits++; }

  /** what hunted it, coming for it */
  private call(T: number) { const M = this.M, h = this.hunt; if (!h) return; const H = M.now[h.h]; H.meet = -1; H.gp = H.br = 0; H.want = ''; const a = Math.atan2(H.y - this.me.y, H.x - this.me.x), u = this.kind(h.h).len_m; if (!M.send(h.h, M.way(h.h, u * 1.2, u * 3.2, -1, (x, y, d) => d / u - 1.5 * Math.abs(Math.sin((Math.atan2(y - H.y, x - H.x) - a) / 2))), 'off', M.walkers[this.k], 1.3)) { H.doing = 'watch'; H.bored = T + 4; H.whom = M.walkers[this.k]; } this.hunt = null; this.nextHunt = T + Math.max(16, 36 - 5 * this.day) + 14 * hash(this.hunts, 3); this.me.br = 0; if (this.me.doing === 'face') this.me.doing = 'stand'; }
  private danger(T: number) { const M = this.M, m = this.me; if (!this.hunt) { if (T < this.nextHunt) return; this.nextHunt = T + 3; let best = 95, h = -1; M.now.forEach((o, q) => { if (q === this.k || o.died >= 0 || o.meet >= 0 || o.hurt > 0.3 || !this.hunts2(q, this.k)) return; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < best && d > 1.6 * (this.len + this.kind(q).len_m) * 0.5) { best = d; h = q; } }); if (h < 0) return; this.hunts++; M.part(h); const H = M.now[h]; H.meet = M.walkers[this.k]; H.act = null; H.body = -1; H.want = ''; this.hunt = { h, st: 'come', at: T, warned: 0 }; }
    const e = this.hunt, H = M.now[e.h], near = M.gap(e.h, this.k), who = this.kind(e.h).name, since = T - e.at; if (H.died >= 0) { this.hunt = null; return; }
    if (H.lie > 0.05) return; const pals = M.now.filter((o, q) => q !== this.k && o.died < 0 && M.W[M.walkers[q]].i === M.W[M.walkers[this.k]].i && !this.young(q) && Math.hypot(o.x - m.x, o.y - m.y) < 2.1 * this.len).length;
    const after = (doing: 'stalk' | 'strike', fast: number) => { const l = this.leg(e.h, m.x, m.y), v = H.v, d = Math.hypot(m.x - H.x, m.y - H.y); return !!l && l.miss < d - 0.5 && M.send(e.h, l.to, doing, M.walkers[this.k], fast) && (H.v = v, true); };
    if (!e.warned && near < 3.4) { e.warned = T; this.say(who + ' is coming. ' + (this.horned(e.h, this.k) ? 'Run, or turn and face it.' : 'Run, or get in among your herd.'), T, true, 5); if (this.mode === 'rest') { this.mode = null; m.act = null; } }
    if (e.st === 'come') { if (since > 60 || e.warned && T - e.warned > 18) { this.call(T); return; } if (M.step % 6 === 0) { if (!after('stalk', near > 3.4 ? 2.4 : 1.4) && since > 8) { this.call(T); return; } }
      if (near < 1.35) { if (pals >= 2 && hash(this.hunts, 5) < 0.75) { this.say('It looked at your herd and turned away.', T); this.call(T); return; } e.st = 'rush'; e.at = T; H.gp = 0.8; if (this.run || m.v > 0) this.did.ran++; } return; }
    // the rush: a few seconds, as fast as it can go. One that runs in time gets clear; one with horns that stands and faces it sends it off
    if (near < 0.03) { H.gp = 0; if (m.doing === 'face' && m.br && this.horned(e.h, this.k)) { m.hit = 0.6; H.hit = 1; H.hurt = 1; this.say('You hit it with your horns. ' + who + ' limps away.', T); this.call(T); return; }
      H.hit = 0.4; this.struck(0.55); if (this.need.health <= 0) { this.call(T); this.end('caught', who); return; } this.say(who + ' bit you. Keep away from it, and rest.', T, true, 5); this.need.strength = Math.max(this.need.strength, 0.5); this.spent = false; this.call(T); return; }
    if (since > 6.5 || near > 3) { this.say('It gave up. You are safe for now.', T); this.call(T); return; }
    if (M.step % 3 === 0) after('strike', M.quick(e.h, false)); }

  /** standing where there is food or water it helps itself, unless it is resting or on its guard */
  private keep(T: number) { const m = this.me, M = this.M, n = this.need; if (this.goal || m.doing === 'face') { if (this.mode && this.mode !== 'rest') { this.mode = null; m.act = null; } return; } if (this.mode === 'rest') { if (n.strength >= 1 && n.health >= 0.999) { this.mode = null; m.act = null; } return; }
    const c = this.can(), was = this.mode, set = (a: 'eat' | 'drink', act: Mind['act']) => { if (this.mode !== a || m.act !== act) { this.mode = a; m.act = act; m.since = T; m.until = 1e9; } };
    if (c.drink && (n.water! < 0.9 || was === 'drink' && n.water! < 1)) { set('drink', 'drink'); m.face = this.sip(m.x, m.y); m.h += Math.max(-0.1, Math.min(0.1, Math.atan2(Math.sin(M.land!.turn + (m.face > 0 ? 0 : Math.PI) - m.h), Math.cos(M.land!.turn + (m.face > 0 ? 0 : Math.PI) - m.h)))); if (m.feed > 0.5) { if (T - this.drankAt > 12) this.did.drank++; this.drankAt = T; n.water = Math.min(1, n.water! + DT / 9); if (n.water >= 1) { this.mode = null; m.act = null; } } return; }
    if (c.eat && (n.food < 0.9 || was === 'eat' && n.food < 1)) { const b = this.body(); m.face = 0; if (b >= 0) { set('eat', 'feed'); m.body = b; if (m.feed > 0.5) { if (T - this.ateAt > 12) this.did.ate++; this.ateAt = T; n.food = Math.min(1, n.food + DT / 16); if (n.food >= 1) { this.mode = null; m.act = null; } } return; }
      const key = this.cell(m.x, m.y), g = M.grid!.animals[this.name]; set('eat', g.graze ? 'graze' : 'browse'); if (m.feed > 0.5) { if (T - this.ateAt > 12) this.did.ate++; this.ateAt = T; n.food = Math.min(1, n.food + DT / 26 * (0.5 + 0.5 * Math.min(1, M.land!.green(m.x, m.y)))); const e = (this.bare.get(key) || 0) + DT / (7 * Math.max(1, Math.min(6, 6 / this.len))); this.bare.set(key, e); if (e >= BARE) { this.mode = null; m.act = null; this.say('Eaten bare. Find fresh plants.', T); } } return; }
    if (this.mode) { this.mode = null; m.act = null; m.body = -1; } }
  private can() { const m = this.me, h = this.hunt; return { eat: this.body() >= 0 || this.leaves(m.x, m.y) > 0.05, drink: this.need.water != null && this.sip(m.x, m.y) !== 0, rest: !this.hunt || this.M.gap(this.hunt.h, this.k) > 3.4, face: !!h && h.st !== 'done' && this.horned(h.h, this.k) && this.M.gap(h.h, this.k) < 3.4 }; }

  /** the nearest food and the nearest water from here, for the two arrows at the screen's edge: [x, y], or null */
  nearest(what: 'food' | 'water'): [number, number] | null { const M = this.M, m = this.me; if (what === 'food' && this.meat) { let best = 1e9, at: [number, number] | null = null; for (const b of M.dead) { const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < best && M.W.some((o, j) => o.c.name === b.of && M.eats[M.walkers[this.k]][j])) { best = d; at = [b.x, b.y]; } } if (at || !this.plants) return at; }
    const c = Math.max(0.5, Math.min(1.5, this.len * 0.32)); let spot: [number, number] | null = null;
    // (the strip where its mouth meets the water is narrow: each square is looked over in nine places)
    const wet = (x: number, y: number) => { const key = Math.round(x / c) + ',' + Math.round(y / c), was = this.sips.get(key); if (was !== undefined) { spot = was; return !!was; } this.sips.set(key, null); if (Math.abs(M.land!.shore(x, y)) > this.len * 1.1 + c) return false; for (const a of [0, 1, -1]) for (const b of [0, 1, -1]) { const X = x + a * c * 0.34, Y = y + b * c * 0.34; if (this.can0(X, Y) && this.sip(X, Y)) { spot = [X, Y]; this.sips.set(key, spot); return true; } } return false; };
    const way = this.trail(this.k, m.x, m.y, (x, y) => what === 'water' ? wet(x, y) : this.leaves(x, y) > 0.35, 120), z = way && way[way.length - 1]; return z ? spot || [z[0], z[1]] : null; }
  told(): Told { const T = this.M.step * DT, m = this.me, h = this.hunt, H = h && this.M.now[h.h], near = h ? this.M.gap(h.h, this.k) : 99; const n = this.need, low = n.water != null && n.water < 0.2 && n.water <= n.food ? 'You are very thirsty. Go down to the water.' : n.food < 0.2 ? this.meat ? 'You are very hungry. Find a body, or hunt.' : 'You are very hungry. Find fresh plants.' : ''; const busy = this.mode === 'eat' ? 'Eating.' : this.mode === 'drink' ? 'Drinking.' : this.mode === 'rest' ? 'Resting. Tap to get up.' : this.prey >= 0 ? (this.run ? 'Chasing ' : 'Creeping up on ') + this.kind(this.prey).name + '.' : '';
    return { say: T < this.newsTo ? this.news : low && !this.mode ? low : busy, urgent: T < this.newsTo ? this.newsBad : !!low && !this.mode, need: { ...this.need }, day: this.day, f: this.f, over: this.over, by: this.by, can: this.can(), doing: this.mode, run: this.run, did: { ...this.did }, at: [m.x, m.y], goal: this.goal, chasing: this.prey >= 0 ? this.kind(this.prey).name : null, hunter: h && H && h.warned > 0 && near < 5 ? { name: this.kind(h.h).name, x: H.x, y: H.y, close: h.st === 'rush' } : null, meat: this.meat, plants: this.plants }; }
}
