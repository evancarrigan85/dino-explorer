// The globe's moments are made here, away from the page (build.ts says how). The atlas's map engine is written for a page, so it is given the little of one that it asks for: a canvas when it
// makes one, and addresses that start from the page's own folder.
import { makeJob, PARTS, PIECE, type Made, type Region } from './build';
import type { Curve } from './temp';
export type Order = { k: 'drop'; id: number } | { k: 'begin'; base: string; temp: Curve } | { k: 'make'; id: number; t: number; mw: number; regions: Region[] | null };
export interface Seas { on: boolean; failed: boolean; made: number; busy: unknown; cached: number[] }
export type Answer = { k: 'made'; id: number; made: Made; ms: number; parts: Record<string, number>; piece: { ms: number; after: string }; seas: Seas } | { k: 'finds'; t: number; finds: number[][] | null } | { k: 'no'; why: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const me = self as any; let W: any = null, temp: Curve | null = null, line: Promise<void> = Promise.resolve();
const say = (a: Answer, give: Transferable[] = []) => me.postMessage(a, give), rest = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const begin = async (base: string) => { const canvas = () => { const c = new OffscreenCanvas(1, 1), get = c.getContext.bind(c) as (k: string, o?: object) => unknown;
    // (every one of these canvases is read back in the end, so they are kept where they can be read at once, not on the graphics chip)
    (c as unknown as { getContext: unknown }).getContext = (k: string, o?: object) => get(k, k === '2d' ? { ...o, willReadFrequently: true } : o); return c; };
  me.window = me; me.document = { baseURI: base, hidden: false, createElement: (n: string) => { if (n !== 'canvas') throw new Error('no ' + n + ' here'); return canvas(); }, addEventListener() { /* no page */ } };
  const get = me.fetch.bind(me); me.fetch = (u: RequestInfo | URL, o?: RequestInit) => get(typeof u === 'string' ? new URL(u, base).href : u, o);
  const src = base + 'engine/worldmap.js'; try { me.importScripts(src); } catch { (0, eval)(await (await get(src)).text()); }
  W = await me.WorldMapReady; };
const left = new Set<number>(), mc = new MessageChannel(), turn = () => new Promise<void>(r => { mc.port1.onmessage = () => r(); mc.port2.postMessage(0); });
const buffersOf = (m: Made) => { const S = new Set<ArrayBuffer>(); for (const a of [m.cellAt, m.E, m.U, m.P, m.V, m.fam, m.LA, m.LO, m.hp, m.cp, m.pp, m.ith, m.seams, m.land.d, m.ice?.d, m.cover?.d, m.water?.d, m.deep?.mask]) if (a) S.add(a.buffer as ArrayBuffer); return [...S]; };
const make = async (o: Extract<Order, { k: 'make' }>) => { for (;;) { if (left.has(o.id)) { left.delete(o.id); return; } const a = performance.now(); let away = 0; const job = makeJob(W, o.t, o.mw, o.regions, temp!); let r = job.next(), last = performance.now();
    while (!r.done) { if (r.value !== 'wait' && performance.now() - last > 30) { await turn(); last = performance.now(); } if (left.has(o.id)) { left.delete(o.id); return; }   // (a moment that is not wanted any more is left where it is)
      if (r.value === 'wait') { const b = performance.now(); await rest(8); away += performance.now() - b; } r = job.next(); }
    if (!r.value) { await rest(40); continue; }   // (the engine is still fetching the maps of that time)
    const m = r.value; say({ k: 'made', id: o.id, made: m, ms: performance.now() - a - away, parts: { ...PARTS }, piece: { ...PIECE }, seas: W._seaWorker() }, buffersOf(m));
    if (m.finds === undefined) void (async () => { for (let i = 0; i < 100; i++) { await rest(200); const c = W.globeCells(o.t); if (c && c.finds !== undefined) { say({ k: 'finds', t: o.t, finds: c.finds }); break; } } })();   // (its fossils come when their file does; the next moment does not wait for them)
    return; } };
me.onmessage = (e: MessageEvent<Order>) => { const o = e.data; if (o.k === 'drop') { left.add(o.id); return; } if (o.k === 'begin') { temp = o.temp; line = begin(o.base); line.catch(x => say({ k: 'no', why: String(x) })); } else line = line.then(() => make(o)); line.catch(x => say({ k: 'no', why: String(x) })); };
