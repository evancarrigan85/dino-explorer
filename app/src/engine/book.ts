// Where the field notebook is kept (engine/notes.ts): on this device and nowhere else. By itself, so that a page that only wants to know what you have found out does not bring the feelings of all the animals with it.
/** met: said hello to by a touch; saw: seen feeling so, and in which words; found: found out by oneself in the visit one plays, line by line as the animal's own page has it (docs/VISIT.md) */
export interface Leaf { met: string[]; saw: Record<string, Record<string, string>>; found: Record<string, string[]> }
const KEY = 'before-us-notebook'; let all: Record<string, Partial<Leaf>> | null = null; const ears = new Set<() => void>();
export const book = () => { if (all) return all; try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); all = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { all = {}; } return all!; };
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* kept until the page is closed */ } ears.forEach(f => f()); };
const sound = (v: unknown): v is Record<string, never> => !!v && typeof v === 'object' && !Array.isArray(v);
/** a page of it, whatever may be written there */
export const leaf = (place: string): Leaf => { const p = book()[place]; return { met: Array.isArray(p?.met) ? p.met : [], saw: sound(p?.saw) ? p.saw : {}, found: sound(p?.found) ? p.found : {} }; };
export const onNote = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const forget = (place: string) => { delete book()[place]; keep(); };
/** found out by doing it, about this animal: true the first time. Nothing is counted */
export function foundNote(place: string, name: string, line: string): boolean { const p = leaf(place), L = Array.isArray(p.found[name]) ? p.found[name] : []; if (L.includes(line)) return false; book()[place] = { ...p, found: { ...p.found, [name]: [...L, line] } }; keep(); return true; }
export const hasFound = (place: string, name: string): string[] => { const L = leaf(place).found[name]; return Array.isArray(L) ? L : []; };
/** and wherever it was, on whichever family's page: every line you found out about this animal */
export const foundOf = (name: string): string[] => [...new Set(Object.keys(book()).flatMap(p => hasFound(p, name)))];
