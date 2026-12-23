// Sculpting takes a moment, so it is done beside the page, not on it: asked for an animal, this sends back its skin.
import { BODIES, build } from './plans';
onmessage = (e: MessageEvent<{ id: string; q: number }>) => { const { id, q } = e.data, s = build(BODIES[id], q); (postMessage as (m: unknown, t: Transferable[]) => void)({ id, q, s }, [s.pos.buffer, s.nor.buffer, s.info.buffer, s.bone.buffer, s.wt.buffer, s.tri.buffer]); };
