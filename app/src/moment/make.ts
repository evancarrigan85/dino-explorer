// The page's side of the globe's moments: it asks for one and gets it made, in a worker of its own (worker.ts), or, where a browser has no worker with a canvas, here, a few milliseconds at a time (and only then does the page fetch the making itself, build.ts).
import type { Made, Region } from './build';
import type { Curve } from './temp';
import type { Answer, Order, Seas } from './worker';
export interface Moment { made: Made; ms: number; piece: number }   // (ms: what making it took; piece: the longest the page was kept waiting for it)
const SMALL = 1024; type Finds = (t: number, finds: number[][] | null) => void;
/** (`engine` is asked for only if the work has to be done on the page) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class Maker { private w: Worker | null = null; private n = 0; private asked = new Map<number, { t: number; mw: number; regions: Region[] | null; done: (m: Moment | null) => void }>(); private gone = false; private left = 0;
  /** the worker's own seas, traced off the page (null: it has made nothing yet) */ seas: Seas | null = null; onFinds: Finds = () => {}; /** every moment's finds, kept: they are told only once, and may come before the moment is on the screen */ told = new Map<number, number[][] | null>(); parts: Record<string, number> = {}; piece = { ms: 0, after: '' };
  constructor(private engine: () => Promise<any>, private temp: Curve) {   // eslint-disable-line @typescript-eslint/no-explicit-any
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof DecompressionStream === 'undefined') return;
    try { if (!new OffscreenCanvas(1, 1).getContext('2d')) return; const w = this.w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<Answer>) => this.heard(e.data); w.onerror = e => { e.preventDefault(); this.lost(); };
      this.tell({ k: 'begin', base: new URL(import.meta.env.BASE_URL, document.baseURI).href, temp }); } catch { this.w = null; } }
  private tell(o: Order) { this.w!.postMessage(o); }
  private heard(a: Answer) { if (a.k === 'no') { this.lost(); return; } if (a.k === 'finds') { this.told.set(a.t, a.finds); this.onFinds(a.t, a.finds); return; } const q = this.asked.get(a.id); if (!q) return; this.asked.delete(a.id); this.seas = a.seas; this.parts = a.parts; this.piece = a.piece; q.done({ made: a.made, ms: a.ms, piece: 0 }); }
  // (the worker could not do it: what was asked of it is made here instead)
  private lost() { if (!this.w) return; this.w.terminate(); this.w = null; this.seas = null; const L = [...this.asked.values()]; this.asked.clear(); for (const q of L) this.here(q.t, q.mw, q.regions).then(q.done); }
  /** a moment being made at more than the small size is not wanted any more: it comes back as null */
  drop() { this.left++; for (const [id, q] of this.asked) if (q.mw > SMALL) { this.asked.delete(id); this.tell({ k: 'drop', id }); q.done(null); } }
  make(t: number, mw: number, regions: Region[] | null): Promise<Moment | null> { if (!this.w) return this.here(t, mw, regions); const id = ++this.n; return new Promise(done => { this.asked.set(id, { t, mw, regions, done }); this.tell({ k: 'make', id, t, mw, regions }); }); }
  private async here(t: number, mw: number, regions: Region[] | null): Promise<Moment | null> { const left = this.left, { makeJob, PARTS, PIECE } = await import('./build'), W = await this.engine(), mc = new MessageChannel(), turn = () => new Promise<void>(r => { mc.port1.onmessage = () => r(); mc.port2.postMessage(0); }), rest = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
    try { for (;;) { const job = makeJob(W, t, mw, regions, this.temp); let ms = 0, piece = 0; for (;;) { if (this.gone) return new Promise(() => {}); if (mw > SMALL && left !== this.left) return null; const a = performance.now(); let r = job.next(); while (!r.done && r.value !== 'wait' && performance.now() - a < 8) r = job.next(); const d = performance.now() - a; ms += d; piece = Math.max(piece, d);
          if (!r.done) { await (r.value === 'wait' ? rest(16) : turn()); continue; } if (!r.value) { await rest(120); break; }
          this.parts = { ...PARTS }; this.piece = { ...PIECE }; if (r.value.finds === undefined) this.look(W, t); return { made: r.value, ms, piece }; } } } finally { mc.port1.close(); } }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private look(W: any, t: number) { setTimeout(() => { if (this.gone) return; const c = W.globeCells(t); if (!c || c.finds === undefined) this.look(W, t); else { this.told.set(t, c.finds); this.onFinds(t, c.finds); } }, 400); }
  stop() { this.gone = true; this.w?.terminate(); this.w = null; this.asked.clear(); } }
