// Where a child's loose hair hangs and how far its hat reaches: what holds its picture and what sways ask these; the hair and the hats themselves are made by hair.ts.
import type { HatName } from './hats';
import type { V3 } from './sculpt';
/** half how wide the skull is, in heads: rounder the younger */
export const wideOf = (a: number) => 0.390 + 0.092 * a - 0.047 * a * a;
/** what hangs free: where it turns (on the head), how long it is, and places its picture must hold. Under a hat a ponytail is tied low */
export const TAILS: Record<string, (a: number, hat: boolean, /** she who is shaped from an open body wears hers fuller, and high enough to be seen from in front */ high?: boolean) => { root: V3; long: number; at: V3[] }> = {
  ponytail: (a, hat, high) => high && !hat ? { root: [-0.42, 0.95, 0], long: 1.0, at: [[-0.72, 1.0, 0], [-0.85, 0.55, 0], [-0.82, 0.1, 0]] } : hat ? { root: [-0.46, 0.38, 0], long: 0.66 - 0.1 * a, at: [[-0.66, 0.1, 0], [-0.62, -0.24, 0]] } : { root: [-0.5, 0.74, 0], long: 0.86 - 0.14 * a, at: [[-0.76, 0.42, 0], [-0.72, 0, 0]] }, braids: a => ({ root: [-0.25, 0.32, 0.385], long: 0.76 - 0.09 * a, at: [[-0.06, 0, 0.5], [0.04, -0.42, 0.53]] }),
  loose: a => ({ root: [-0.28, 0.32, 0], long: 1.0 - 0.24 * a, at: [[-0.4, 0, 0.32], [-0.42, -0.62 + 0.22 * a, 0.28]] }),
  long: a => ({ root: [-0.3, 0.3, 0], long: 0.86 - 0.16 * a, at: [[-0.4, 0, 0.3], [-0.42, -0.42, 0.25]] }), straight: a => ({ root: [-0.26, 0.34, 0], long: 0.56 - 0.08 * a, at: [[-0.36, 0, 0.36], [-0.36, -0.2, 0.32]] }) };
/** places a hat's picture must hold: on the head, and how far round each */
export const HATS_AT: Record<HatName, [V3, number][]> = { none: [], bobble: [[[-0.12, 1.2, 0], 0.2], [[0, 0.8, 0], 0.6]], sunhat: [[[-0.05, 0.75, 0], 0.98]], dino: [[[-0.05, 1.1, 0], 0.32], [[0, 0.8, 0], 0.68], [[-0.6, 0.6, 0], 0.2]] };
