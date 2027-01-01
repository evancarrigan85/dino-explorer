// What the children on the open skeleton do (kidmove.ts moves them): each act says, for one moment of it, which clips are playing and what goes over the top. Invented ways of moving: no real child is described here.
import type { Want } from './kidmove';
/** how one child does everything: more or less of each thing than the clip has */
export interface Way { bounce: number; twist: number; swing: number; lift: number; out: number; quick: number }
export const PLAIN: Way = { bounce: 1, twist: 1, swing: 1, lift: 1, out: 0, quick: 1 };
/** t: seconds since it began; gone: lengths of a leg walked since then */
export interface Moment { t: number; gone?: number }
export type Act = (m: Moment, w: Way) => Want;
export const ACTS: Record<string, Act> = {};
/** and each child’s own way */
export const WAYS: Record<string, Way> = {};
