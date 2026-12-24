// Sculpting takes a moment, so it is done beside the page, not on it: asked for an animal, this sends back its skin, and how soft each point of it is. What has been sculpted once is kept on the device (IndexedDB), so that
// the next visit has it at once: reading it back takes a few thousandths of a second, where making it takes a phone a second or more. The name of this file changes with every build that changes a body, and what an older one kept is let go.
import { BODIES, build } from './plans';
import { softOf } from './soft';
import { buildSwim, swimOf } from './swim';
import type { Skin } from './sculpt';
import type { Sheet } from '../draw';
interface Kept { s: Skin; t: ReturnType<typeof softOf> }
const NAME = 'before-us-bodies', MOST = 60e6, size = (k: Kept) => [k.s.pos, k.s.nor, k.s.info, k.s.bone, k.s.wt, k.s.tri, k.t.turn, k.t.soft].reduce((n, a) => n + a.byteLength, 0);
let held = 0;
const open = import.meta.env.DEV ? Promise.resolve(null) : new Promise<IDBDatabase | null>(ok => { try { const q = indexedDB.open(NAME, 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onerror = q.onblocked = () => ok(null); setTimeout(() => ok(null), 1500);
  q.onsuccess = () => { const db = q.result, s = db.transaction('b', 'readwrite').objectStore('b'), v = s.get('version'), n = s.get('size'); n.onsuccess = () => { held = +n.result || 0; if (v.result !== self.location.pathname || held > MOST) { s.clear(); s.put(self.location.pathname, 'version'); held = 0; } }; s.transaction.oncomplete = () => ok(db); s.transaction.onerror = s.transaction.onabort = () => ok(null); }; } catch { ok(null); } });
const look = async (key: string) => { const db = await open; return db && new Promise<Kept | null>(ok => { try { const q = db.transaction('b').objectStore('b').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch { ok(null); } }); };
const keep = async (key: string, k: Kept) => { const db = await open; if (!db || held > MOST) return; try { held += size(k); const s = db.transaction('b', 'readwrite').objectStore('b'); s.put(k, key); s.put(held, 'size'); await new Promise<void>(ok => { s.transaction.oncomplete = s.transaction.onerror = s.transaction.onabort = () => ok(); }); } catch { /* no room: it is made again next time */ } };
let queue: Promise<unknown> = Promise.resolve();
onmessage = (e: MessageEvent<{ id: string; q: number; sheet?: Sheet }>) => { const { id, q, sheet } = e.data, key = id + ' ' + q; queue = queue.then(async () => { let k = await look(key), fresh = !k; if (!k) { const b = sheet ? swimOf(sheet)! : BODIES[id], s = sheet ? buildSwim(swimOf(sheet)!, q) : build(BODIES[id], q); k = { s, t: softOf(b, s) }; } if (fresh) await keep(key, k); const { s, t } = k;
  (postMessage as (m: unknown, t: Transferable[]) => void)({ id, q, s, t }, [s.pos.buffer, s.nor.buffer, s.info.buffer, s.bone.buffer, s.wt.buffer, s.tri.buffer, t.turn.buffer, t.soft.buffer]); }).catch(err => setTimeout(() => { throw err; })); };
