// The animals. For now a box stands for each, with a smaller one for its head, at its true place, its true length, and turned the way it faces. The builder of the bodies makes this folder his own (docs/CORE.md, “Two builders”); what the rest of
// the core knows of it is this one function.
import { SWIMS, turned, WALKS } from '../camera';
import { Boxes } from '../stand';
import type { Layer } from '../types';

const PAINT = [[.44, .34, .24], [.55, .43, .29], [.36, .37, .29], [.50, .38, .32], [.42, .43, .36], [.60, .50, .36], [.33, .29, .25]];
export const bodies = (): Layer => { let B: Boxes; return { name: 'bodies',
  async open(k) { B = new Boxes(k, 300); },
  step(f) { B.clear(); for (const a of f.near) { const z = a.who.c.zone, L = a.who.c.len_m, low = z === 'air' || z === 'water' ? SWIMS : WALKS, h = turned(a.h, low.flat), c = PAINT[a.who.kind % PAINT.length], fall = a.p.dead?.fall ?? 0, tall = L * 0.26 * (1 - 0.6 * fall) * (1 - 0.45 * (a.p.lie || 0)), Z = a.Z + a.p.alt, u = L * 0.34;
      B.put(a.X, a.Y, Z, h, L * 0.62, L * 0.17, tall, c, low.flat, low.up); B.put(a.X + Math.cos(h) * u, a.Y + Math.sin(h) * u * low.flat, Z + tall * low.up * (0.62 - 0.5 * (a.p.feed || 0)), h, L * 0.2, L * 0.09, L * 0.1, c, low.flat, low.up); } B.send(); },
  dark() { B.draw(true); }, solid() { B.draw(); }, close() { /* the kit lets go of it */ } }; };
