// Lays the ground of a land away from the page (land/world.ts), and then, as the camera goes along, sets out what grows round it (land/plants.ts).
import { COUNTRIES, groundOf, type Ground } from './world';
import { grown, type Spot } from './plants';
import '../places/lands';
let g: Ground | null = null; const strips = new Map<string, number[]>(), send = (m: unknown, t: Transferable[]) => (self as unknown as Worker).postMessage(m, t);
self.onmessage = (e: MessageEvent<string | Spot>) => { if (typeof e.data === 'string') { g = groundOf(e.data); const h = g.h.slice(); send({ h, pic: g.pic }, [h.buffer, g.pic.buffer]); return; } const r = grown(COUNTRIES[e.data.id], g!, e.data, strips); send(r, [r.tall.buffer, ...r.beds.flatMap(b => [b.I.buffer, b.az.buffer])]); };
