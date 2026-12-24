// The land of a scene is worked out here, beside the page and not on it (heights.ts; asked by terrain.ts): a rough one at once, a twelfth of the work, and then the whole. A newer question puts an older one aside.
import { breathe } from '../engine/pace';
import { lay, type Lay, type Scene } from './scene';
import { making, N, type Land } from './heights';
type Ask = { scene?: Scene; id: number; x: number; y: number; span: number };
let L: Lay | null = null, newest = 0;
const send = (id: number, land: Land) => (postMessage as (m: unknown, t: Transferable[]) => void)({ id, land }, [land.h.buffer, land.c.buffer, land.k.buffer, land.lf.buffer]);
onmessage = async (e: MessageEvent<Ask>) => { const q = e.data; if (q.scene) { L = lay(q.scene); return; } if (!L) return; newest = q.id; const rough = making(L, q.x, q.y, q.span, 64).run(1e9)!; send(q.id, rough);
  const { run } = making(L, q.x, q.y, q.span, N); for (;;) { const d = run(12); if (d) { send(q.id, d); return; } await breathe(); if (newest !== q.id) return; } };
