// Which body each kind of a scene's cast has, and what is baked of it. The script that bakes (app/scripts/bake-bodies.mjs), the layer that draws and the check that holds them together all ask here, so they cannot part.
import { drawnAs } from '../../creatures';
import type { Sheet } from '../../creatures/draw';
import { BODIES, bonesOf, build, type Body } from '../../creatures/body/plans';
import type { Skin } from '../../creatures/body/sculpt';
import { softOf } from '../../creatures/body/soft';
import { buildSwim, flies, swimBones, swimOf, type Swim } from '../../creatures/body/swim';
import { swumAs } from '../../creatures/swimmers';
import { flown } from '../../diorama/bodies';
import { planOf, type Plan } from '../../diorama/figures';
import type { Cast, Walk } from '../../diorama/scene';

export { softOf };
/** one kind: its place in the cast, its sheet, its body, the names of its bones, and what its files are called. A walker has a body with legs under it; the others swim, or lie on their bellies, or fly */
export type Kind = { i: number; c: Cast; file: string; sheet: Sheet; plan: Plan; bones: string[] } & ({ walks: true; b: Body } | { walks: false; wings: boolean; b: Swim });
export function kindOf(c: Cast, i: number): Kind | null { const plan = planOf(c as { plan?: string; zone: string }), low = c.zone === 'air', s = low ? null : drawnAs(c.name), named = (s: Sheet) => s.id.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (s && BODIES[s.id]) { const b = BODIES[s.id]; return { i, c, file: named(s), sheet: s, plan, bones: bonesOf(b), walks: true, b }; } const w = low ? flown({ c } as Walk, plan) : swumAs(c.name), b = w && swimOf(w); return w && b ? { i, c, file: named(w), sheet: w, plan, bones: swimBones(b), walks: false, wings: flies(b), b } : null; }
/** every kind of a cast, in its order. One that has no body stops the scene: an animal is never left out, and the page then draws it the way it did before */
export const kindsOf = (cast: Cast[]): Kind[] => cast.map((c, i) => { const k = kindOf(c, i); if (!k) throw Error('no body for ' + c.name); return k; });
/** how many triangles of the half that is kept there are in each size: close to, in the middle, far, and a speck. The animal has twice as many. One no longer than a man is never large in the first picture */
export const sizesOf = (k: Kind): [near: number, mid: number, far: number, speck: number] => k.c.len_m > 7 ? [7000, 2600, 1200, 420] : k.c.len_m > 2.5 ? [6000, 2400, 1000, 380] : [5000, 2000, 700, 300];
/** how many points across the coat is that comes first. The whole one, 512, comes after it */
export const firstOf = (k: Kind) => k.c.len_m > 5 ? 256 : 128;
/** from how many points long on the canvas a size is used: the middle one, the far one; below that, the speck. In the sun's map: the far one, or the speck */
export const FROM = { near: 460, mid: 190, far: 46, dark: 120 };
/** the skin all of them are cut from */
export const skinFor = (k: Kind): Skin => k.walks ? build(k.b, 1.45) : buildSwim(k.b, 1);
/** the twin of each bone on the other side; one in the middle is its own */
export const flipOf = (names: string[]) => names.map((n, i) => { const o = /R$/.test(n) ? n.slice(0, -1) + 'L' : /L$/.test(n) ? n.slice(0, -1) + 'R' : n, j = names.indexOf(o); return j < 0 ? i : j; });
/** how long and how wide the strokes of its coat are, in points of the square it is painted on */
export const handOf = (k: Kind): { long: number; wide: number } => k.c.len_m > 5 ? { long: 34, wide: 7 } : { long: 34, wide: 7.5 };
/** a mark of the body it was baked from, so that a body changed since is found out: how many points and triangles, how they lie in the main, and every word of its sheet */
export function markOf(k: Kind, s: Skin): { n: number[]; lies: number[]; sheet: string } { const m = [0, 0, 0, 0, 0, 0], n = s.pos.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const v = Math.abs(s.pos[i * 3 + j]); m[j] += v / n; m[3 + j] += v * v / n; } let h = 7; for (const c of JSON.stringify(k.sheet)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return { n: [n, s.tri.length / 3], lies: m.map(v => +v.toFixed(5)), sheet: (h >>> 0).toString(36) }; }
/** the tufts that stand out of its coat: how many on one side, and how long (shares of its length). None on scales */
export const tuftsOf = (k: Kind): { many: number; long: number } | null => k.sheet.coat === 'scales' ? null : !k.walks ? { many: 160, long: 0.018 } : k.sheet.coat === 'feathers' ? { many: 420, long: 0.036 } : { many: 460, long: 0.034 };
