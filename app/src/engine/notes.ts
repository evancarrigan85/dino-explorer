// The field notebook (Evan, 24 Dec 2026: “Some more tangible game elements too”; “It's a comfy game”): what you have seen with your own eyes, place by place. Nothing to win and nothing to lose: it fills as you look.
// It is kept on this device and nowhere else, and it holds no more than which animal was seen feeling what, who came to you, and what you found.
import { FEELS, type Regard } from './regard';
export interface Page { met: string[]; saw: Record<string, Partial<Record<Regard, string>>>; /** who came to your hand, and in what words */ came: Record<string, string>; /** what you picked up from the ground, by name (engine/finds.ts) */ found: string[] }
const KEY = 'before-us-notebook'; let all: Record<string, Page> | null = null; const ears = new Set<() => void>();
const book = () => { if (all) return all; try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); all = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { all = {}; } return all!; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* kept until the page is closed */ } ears.forEach(f => f()); };
export const page = (place: string): Page => { const p = book()[place]; return { met: Array.isArray(p?.met) ? p.met : [], saw: p?.saw && typeof p.saw === 'object' ? p.saw : {}, came: p?.came && typeof p.came === 'object' ? p.came : {}, found: Array.isArray(p?.found) ? p.found : [] }; };
/** said hello to by a touch */
export function meetNote(place: string, name: string): boolean { const p = page(place); if (p.met.includes(name)) return false; book()[place] = { ...p, met: [...p.met, name] }; keep(); return true; }
/** it came to you (engine/fern.ts); once it has taken the fern, that is what is remembered. True when it is news */
export function cameNote(place: string, name: string, words: string): boolean { const p = page(place); if (p.came[name] === words || p.came[name] && words.includes('half way')) return false; book()[place] = { ...p, met: p.met.includes(name) ? p.met : [...p.met, name], came: { ...p.came, [name]: words } }; keep(); return true; }
/** found on the ground. True the first time */
export function foundNote(place: string, id: string): boolean { const p = page(place); if (p.found.includes(id)) return false; book()[place] = { ...p, found: [...p.found, id] }; keep(); return true; }
/** seen feeling so about somebody: the words it was seen in are kept. True the first time */
export function sawNote(place: string, name: string, how: Regard, words: string): boolean { const p = page(place); if (!(how in FEELS) || p.saw[name]?.[how]) return false; book()[place] = { ...p, saw: { ...p.saw, [name]: { ...p.saw[name], [how]: words } } }; keep(); return true; }
export const count = (place: string) => Object.values(page(place).saw).reduce((n, s) => n + Object.keys(s).length, 0);
export const onNote = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const forget = (place: string) => { delete book()[place]; keep(); };
