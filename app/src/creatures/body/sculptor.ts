// Everything that sculpts, in one place: a plan goes in, a skin and how soft it is come out. It is worked beside the page (worker.ts), which has it all; the page itself asks for it only where no worker is to be had, or for a picture
// that must be whole at once (paint.ts, `sculptor`). So whoever only looks does not fetch it twice (docs/SMOOTH.md).
import { build } from './build';
import { softOf } from './softness';
import { buildSwim } from './swimskin';
import { BODIES } from './plans';
import type { Skin } from './sculpt';
import type { Soft } from './soft';
import type { Swim } from './swim';
/** a body made solid: `w` is a swimmer's plan, where it is one; `q`: 1 for a close look, more for a coarser one */
export const carve = (id: string, w: Swim | null, q: number): { s: Skin; t: Soft } => { const s = w ? buildSwim(w, q) : build(BODIES[id], q); return { s, t: softOf(w ?? BODIES[id], s) }; };
