// Sculpting takes a moment, so it is done beside the page, not on it: asked for an animal, this sends back its skin, and how soft each point of it is.
import { BODIES, build } from './plans';
import { softOf } from './soft';
onmessage = (e: MessageEvent<{ id: string; q: number }>) => { const { id, q } = e.data, s = build(BODIES[id], q), t = softOf(BODIES[id], s); (postMessage as (m: unknown, t: Transferable[]) => void)({ id, q, s, t }, [s.pos.buffer, s.nor.buffer, s.info.buffer, s.bone.buffer, s.wt.buffer, s.tri.buffer, t.turn.buffer, t.soft.buffer]); };
