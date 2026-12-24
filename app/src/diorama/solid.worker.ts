// Solid land is worked out here, beside the page and not on it (solidland.ts; asked by solid.ts): first everything that stands on it, then the ground a square at a time, a rough one before the whole. A newer question puts an older one aside.
import { breathe } from '../engine/pace';
import { lay, type Lay, type Scene } from './scene';
import { solidGround, solidShapes, solidSquare } from './solidland';
type Ask = { scene?: Scene; id: number; x: number; y: number; span: number; n: number; ppm: number };
let L: Lay | null = null, newest = 0;
const send = (m: unknown, t: Transferable[]) => (postMessage as (m: unknown, t: Transferable[]) => void)(m, t);
onmessage = async (e: MessageEvent<Ask>) => { const q = e.data; if (q.scene) { L = lay(q.scene); L.solid ||= solidGround(L); return; } if (!L) return; newest = q.id; const old = async () => { await breathe(); return newest !== q.id; };
  const ground = (n: number) => { const land = solidSquare(L!, q.x, q.y, q.span, n); send({ id: q.id, land }, [land.r.buffer, land.f.buffer, land.c.buffer, land.k.buffer, land.lf.buffer]); };
  ground(80); if (await old()) return; ground(q.n); if (await old()) return; const shapes = solidShapes(L, [q.x, q.y, q.span], q.ppm); send({ id: q.id, shapes }, [shapes.v.buffer, shapes.i.buffer, shapes.leaves.buffer]); };
