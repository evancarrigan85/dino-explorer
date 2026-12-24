// Who is where, at any moment, for whoever draws and for the page (types.ts Crowd). The deciding is done in a worker, ahead of the clock (crowd.worker.ts); its steps are kept here a few seconds back and a little way forward, and a frame is
// read between two of them. If the worker falls behind, the clock waits for it (Diorama.tsx): an animal may stand a moment longer, but it never jumps.
import type { Minds } from '../diorama/behave';
import type { You } from '../diorama/you';
import { fit, pose, type Cast, type Lay, type Pose, type Scene, type Walk } from '../diorama/scene';
import type { Answer, Ask } from './crowd.worker';
import { sign, type First, type Plain } from './first';
import { between, DT, LAND, read, SIZE, Words } from './steps';
import type { Crowd, Who } from './types';

/** what the page asks of the animal the reader is: You (diorama/you.ts), wherever it is worked out */
export type Hand = Pick<You, 'told' | 'nearest' | 'sprint' | 'rest' | 'stand' | 'pounce' | 'another' | 'push' | 'tap' | 'run'>;
const AHEAD = 14, BACK = 42, step = (t: number) => Math.floor(t / DT + 1e-6);

interface Row { a: Float32Array; o: number; w: Words }
export class Herd implements Crowd { who: Who[] = []; walks: Walk[] = []; private rows = new Map<number, Row>(); /** the first seconds, if they were worked out beforehand */ private first: First | null = null; private row: number[] = []; private words = new Words(); private n = 0; private run = 1; private low = 0; private asked = -1; private said: ReturnType<You['told']> | null = null; private nigh: { food: [number, number] | null; water: [number, number] | null } = { food: null, water: null }; private being = false; private started: Promise<Plain[]>; private walkers: number[] = []; private real: Walk[] | null = null;
  /** told when more has come: for a picture that stands still and waits for one moment */
  more: (() => void) | null = null;
  constructor(private scene: Scene, private w: Worker, failed: (e: unknown) => void, first: Promise<First | null> = Promise.resolve(null)) { const own = new Promise<Plain[]>((ok, no) => { w.onerror = e => { e.preventDefault(); const x = Error('the animals: ' + (e.message || 'their worker stopped')); no(x); failed(x); };
      w.onmessage = (e: MessageEvent<Answer>) => { const m = e.data; if ('walks' in m) { this.walkers = m.walkers; ok(m.walks); return; } this.words.add(m.words); if (m.run !== this.run) return; for (let i = 0; i < m.n; i++) this.rows.set(m.from + i, { a: m.rows, o: i * this.n * SIZE, w: this.words }); if (this.being && m.told) { this.said = m.told; if (m.near) this.nigh = m.near; } this.more?.(); }; }); this.ask({ scene }); own.catch(() => {});
    this.started = first.then(f => { if (!f || f.sign !== sign(scene)) return own; this.first = f; this.walkers = f.walkers; this.low = f.n; this.asked = f.n - 1; return f.walks; }); }
  private ask(q: Ask) { this.w.postMessage(q); }
  /** the animals of the scene as the page knows them, once the worker has set them in it. `L`: the page's own copy of the land */
  async set(L: Lay): Promise<Walk[]> { const P = await this.started, me = this, { cast } = this.scene, pages = new Map<string, Cast>(), page = (p: Plain) => { const k = p.i + JSON.stringify(p.own, (_, v) => v === undefined ? null : v); let c = pages.get(k); if (!c) pages.set(k, c = Object.keys(p.own).length ? { ...cast[p.i % cast.length], ...p.own } : cast[p.i % cast.length]); return c; }; this.n = P.filter(p => p.row >= 0).length; this.row = P.map(p => p.row); this.walks = P.map((p, i) => ({ ...p, c: page(p), land: L.solid, minds: undefined,
      ok: (x, y) => (me.real ||= fit(L))[i].ok(x, y) }));   // (where it may stand: only a check asks, and is told by the real ones)
    const minds = { pose: (at: number, t: number) => me.pose(this.seat[at], t), walkers: this.walkers, be: (at: number, t: number) => me.be(at, t), leave: () => me.leave() } as unknown as Minds; this.walks.forEach((w, i) => { if (this.row[i] >= 0) { w.minds = minds; this.seat[w.at!] = i; } });
    this.who = this.walks.map((w, i) => ({ i, k: w.k, c: w.c, kind: w.i % cast.length })); return this.walks; }
  private seat: number[] = [];
  /** one step: as the worker sent it, or from the first seconds (not while the reader is one of them: then they do otherwise) */
  private at(k: number): Row | undefined { const r = this.rows.get(k), f = this.first; return r || (f && !this.being && k >= 0 && k < f.n ? { a: f.rows, o: k * this.n * SIZE, w: f.words } : undefined); }
  want(t: number, rate: number) { const k = step(t), lead = this.being ? 2 : Math.ceil(AHEAD * Math.max(1, rate)); if (k < this.low && !this.at(k) || k > this.asked + 1) this.from(k); else if (this.asked - k >= (this.being ? 2 : lead * 0.6)) return; this.asked = k + lead; this.ask({ from: this.low, to: this.asked, run: this.run }); for (const s of this.rows.keys()) if (s < k - BACK) this.rows.delete(s); if (this.low < k - BACK) this.low = k - BACK; }
  /** begin again at a moment (the clock was set): what led up to it is worked out too, for legs that were walking */
  private from(k: number) { this.rows.clear(); this.run++; this.low = Math.max(0, k - 30); const f = this.being ? null : this.first; if (f && this.low < f.n) this.low = f.n; this.asked = this.low - 1; }
  /** wait for a moment */
  async until(t: number) { this.want(t, 1); await this.started; while (!this.has(t)) await new Promise<void>(r => { this.more = r; }); this.more = null; }
  has(t: number) { const k = step(t); return !this.n || !!this.at(k) && !!this.at(k + 1); }
  private pair(t: number): [Row, Row, number] | null { const k = step(t), A = this.at(k), B = this.at(k + 1); if (A && B) return [A, B, Math.max(0, Math.min(1, t / DT - k))]; let d = 1e9, best: Row | null = A || null; if (!best) for (const [s, r] of this.rows) if (Math.abs(s - k) < d) { d = Math.abs(s - k); best = r; } return best ? [best, best, 0] : null; }
  pose(i: number, t: number): Pose { const r = this.row[i]; if (r < 0) return pose(this.walks[i], t); const q = this.pair(t), w = this.walks[i]; return q ? read(q[0].a, q[0].o + r * SIZE, q[1].a, q[1].o + r * SIZE, q[2], q[0].w) : { x: w.cx, y: w.cy, h: 0, phase: 0, alt: 0, still: false, rest: true }; }
  /** its place on the plan, without the rest */
  spot(i: number, t: number, to: [number, number]) { const r = this.row[i], q = r < 0 ? null : this.pair(t); if (!q) { const p = this.pose(i, t); to[0] = p.x; to[1] = p.y; return; } to[0] = between(q[0].a, q[0].o + r * SIZE, q[1].a, q[1].o + r * SIZE, q[2], 0); to[1] = between(q[0].a, q[0].o + r * SIZE, q[1].a, q[1].o + r * SIZE, q[2], 1); }
  private land(i: number, t: number, k: number) { const r = this.row[i], q = r < 0 ? null : this.pair(t); return q ? between(q[0].a, q[0].o + r * SIZE, q[1].a, q[1].o + r * SIZE, q[2], LAND + k) : 0; }
  ground(i: number, t: number) { return this.land(i, t, 0); }
  wade(i: number, t: number) { return this.land(i, t, 1); }
  was(i: number, u: number): Pose | null { return u < 0 || !this.has(u) && this.row[i] >= 0 ? null : this.pose(i, u); }
  close() { this.w.terminate(); this.rows.clear(); this.more = null; }
  // ── the reader as one of them: the hand is here, the animal is over there ──
  private be(at: number, t: number): Hand | null { const i = this.seat[at], w = this.walks[i]; if (!this.scene.grid?.animals[w.c.name] || this.pose(i, t).dead) return null; this.leave(); this.being = true; this.said = null; this.nigh = { food: null, water: null }; const k = step(t), keep = this.at(k); this.from(k); this.low = k; this.asked = k - 1; if (keep) this.rows.set(k, keep); this.ask({ be: this.row[i], t, run: this.run });
    const hand = (h: 'sprint' | 'rest' | 'stand' | 'pounce' | 'another' | 'push' | 'tap') => (...a: unknown[]) => this.ask({ hand: h, with: a }), me = this;
    return { told: () => me.said as ReturnType<You['told']>, nearest: q => me.nigh[q], sprint: hand('sprint'), rest: hand('rest'), stand: hand('stand'), pounce: hand('pounce'), another: hand('another'), push: hand('push'), tap: hand('tap'), get run() { return !!me.said?.run; } }; }
  private leave() { if (!this.being) return; this.being = false; this.ask({ leave: true }); this.run++; this.rows.clear(); this.low = this.first?.n ?? 0; this.asked = this.low - 1; } }
