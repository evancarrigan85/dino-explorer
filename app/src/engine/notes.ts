// The field notebook (Evan, 24 Dec 2026: “Some more tangible game elements too”; “It's a comfy game”): what you have seen with your own eyes, place by place. Nothing to win and nothing to lose: it fills as you look.
// It is kept on this device and nowhere else, and it holds no more than which animal was seen feeling what.
import { FEELS, type Regard } from './regard';
import { book, keep, leaf } from './book';
export { forget, onNote } from './book';
export interface Page { met: string[]; saw: Record<string, Partial<Record<Regard, string>>>; /** what was found out by oneself, in the visit one plays */ found: Record<string, string[]> }
export const page = (place: string): Page => leaf(place) as Page;
/** said hello to by a touch */
export function meetNote(place: string, name: string): boolean { const p = page(place); if (p.met.includes(name)) return false; book()[place] = { ...p, met: [...p.met, name] }; keep(); return true; }
/** seen feeling so about somebody: the words it was seen in are kept. True the first time */
export function sawNote(place: string, name: string, how: Regard, words: string): boolean { const p = page(place); if (!(how in FEELS) || p.saw[name]?.[how]) return false; book()[place] = { ...p, saw: { ...p.saw, [name]: { ...p.saw[name], [how]: words } } }; keep(); return true; }
export const count = (place: string) => Object.values(page(place).saw).reduce((n, s) => n + Object.keys(s).length, 0);
