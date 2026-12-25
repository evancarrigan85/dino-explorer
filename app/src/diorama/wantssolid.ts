// Which scenes have land with thickness (solidland.ts), and what their files say of it. Kept apart from what works it out, so that the page of a scene can lay those words in without the scene engine (docs/SMOOTH.md).
import type { Decision, Part, Scene } from './scene';

/** what a scene file says of its solid land (`solid_land`). Heights in metres; how sure each is stands in `decisions`, in the same words as the rest of the scene */
export interface SolidLand { from: string; plain_m: number; bar_m?: number; levee_m?: number; cut_m?: number; roll?: number;
  sink?: Record<string, number>;       // a stretch of country (its part's name) that lies lower than the plain, in metres
  ramps?: number[][];                  // [x, y, radius]: places where the bank is a slope
  steep?: number[][];                  // [x, y, radius]: places where it is a cliff
  logs?: number[][]; stumps?: number[][]; blocks?: number[][];   // [x, y, length, which way it lies, thickness, 1 if its roots are on it]; [x, y, thickness, height]; [x, y, width]
  ground?: Part[]; decisions?: Record<string, Decision> }

/** is a scene's land to be drawn solid: when its file says so, or the address asks (?solid=1) */
export const wantsSolid = (s: Scene) => !!s.solid_land && !s.side && !s.stand && !/[?&]ground=plain/.test(location.hash) && (s.solid || /[?&](solid|core)=1/.test(location.hash));
/** the scene with its solid parts laid in: what lies about can then be tapped and is listed with how sure it is, like everything else in it */
export function solidScene(s: Scene): Scene { if (!wantsSolid(s)) return s; const q = s.solid_land!; return { ...s, solid: true, ground: [...s.ground, ...(q.ground || [])], decisions: { ...s.decisions, ...(q.decisions || {}) } }; }
