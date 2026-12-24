// A scene opened the new way (docs/CORE.md): the only door between the page and the core. The page (Diorama.tsx) asks for it, hands it the canvas, and from then on has the land, the animals and a show to draw with. If there is no chip for it, or
// something it needs does not come, the page is told and draws the scene as it did before.
import { breathe } from '../engine/pace';
import { lay, reachOf, type Lay, type Scene, type Walk } from '../diorama/scene';
import { bodies } from './bodies';
import { offBoard, onBoard } from './camera';
import { Herd } from './crowd';
import { firstOf } from './first';
import { Chip } from './kit';
import { land } from './land';
import { bring } from './pack';
import { castOf } from './land/tiles';
import { Show } from './show';
import type { Facts } from './types';

export type { Hand } from './crowd';
export { Marks, type Mark } from './marks';
export interface Core { L: Lay; W: Walk[]; show: Show; close(): void }
export function factsOf(L: Lay): Facts { const s = L.scene, rot = (s.turn_deg || 0) * Math.PI / 180, on = onBoard(rot), R = reachOf(s), [x, y] = on(R.x, R.y); return { scene: s, L, rot, on, off: offBoard(rot), reach: [x - R.hw, y - R.hh, x + R.hw, y + R.hh], cast: castOf(on(L.sun[0], L.sun[1])) }; }
/** null: not here. It throws if something broke on the way */
export async function openCore(cv: HTMLCanvasElement, scene: Scene, on: () => boolean): Promise<Core | null> { const chip = Chip.on(cv); if (!chip) return null; let herd: Herd | null = null; const stop = () => { chip.close(); herd?.close(); };
  try { let show: Show | null = null; herd = new Herd(scene, new Worker(new URL('./crowd.worker.ts', import.meta.url), { type: 'module' }), e => show?.fail(e), bring(import.meta.env.BASE_URL + 'core/land/' + scene.id + '/steps.pack').then(firstOf).catch(() => null)); await breathe(); const L = lay(scene); await breathe(); const W = await herd.set(L); await herd.until(0); if (!on()) { stop(); return null; }
    show = new Show(chip, factsOf(L), W, herd, () => [bodies(), land()]); herd.more = () => show!.again(); return { L, W, show, close: () => show!.close() }; } catch (e) { stop(); throw e; } }
