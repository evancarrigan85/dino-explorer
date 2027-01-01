// The places one can walk about in (content/play, docs/VISIT.md, “A whole place”): each a small file of its own, fetched when it is wanted.
import type { PlaySheet } from './roam';
import type { Find } from './answers';
import { calledOf } from './called';
const PLAYS = import.meta.glob<PlaySheet>('../content/play/*.json', { import: 'default' }), at = (id: string) => `../content/play/${id}.json`;
export const canWalk = (id: string) => at(id) in PLAYS;
export const playOf = (id: string): Promise<PlaySheet | null> => PLAYS[at(id)]?.() ?? Promise.resolve(null);
/** everything there is to find out there: what lies about, and each animal; `of`: under whose name the notebook keeps it */
export const findsOf = (p: PlaySheet, bands: { id: string; sheet: string; name: string; called?: string }[]): Find[] => [...p.things.map((q): Find => ({ by: 'side', says: q.says, status: q.status, of: 'things', thing: q.id, name: q.name, hint: q.hint })), ...(p.tracks ?? []).map((q): Find => ({ by: 'side', says: q.says, status: q.status, of: 'things', thing: 'print-' + q.foot, name: 'the footprints of ' + q.name, hint: q.hint })), ...bands.filter(b => p.who[b.id]).flatMap(b => p.who[b.id].sheet.finds.map((f): Find => ({ ...f, of: p.who[b.id].id ?? b.sheet, name: 'the ' + calledOf(b) })))];
