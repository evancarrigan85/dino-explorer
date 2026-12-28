// What every screen may need to know of the places, the paintings and the families: their names, their times and where they lie (content/index.json, 32 KB, made by scripts/export-content.mjs). All the rest of a place
// or of its scene is a file of its own and comes when it is opened (docs/SMOOTH.md, rule 6).
import short from './content/index.json';
import { castOut, kinOut } from './short.mjs';
import type { PaintedEvent } from './EventsView';
import type { Family } from './FamilyView';
import type { Scene } from './diorama/scene';
import type { Site, Status } from './types';

/** a place on the short list. `body`: the sheet an animal is drawn from in code; `own`: one of the first sheets (creatures/sheets.ts) */
export interface Place { id: string; name: string; where: string; at: [number, number]; t: number; when: string; blurb: string; dio?: boolean; side?: boolean; stand?: boolean; land?: string; painting: { f: string } | null; story: { from: number; to: number; short?: string } | null; cast: { name: string; body?: string; own?: boolean }[] }
export interface Kin { id: string; name: string; short: string; land: string; tall?: boolean; members: { id: string; name: string; t: [number, number]; land?: string }[] }
export const SITES = short.sites.map(s => ({ ...s, cast: castOut(s.cast) })) as unknown as Place[];
/** the paintings, each with the first sentence of its story */
export const EVENTS = short.events as unknown as Pick<PaintedEvent, 'id' | 'kind' | 'title' | 't' | 'text' | 'f' | 'at' | 'place'>[];
export const KIN = short.families.map(f => ({ ...f, members: kinOut(f.members) })) as Kin[];

const PLACES = import.meta.glob<Site>('./content/site/*.json', { import: 'default' }), DIORAMAS = import.meta.glob<Scene>('./content/diorama/*.json', { import: 'default' }), HOMES = import.meta.glob<Family>('./content/family/*.json', { import: 'default' });
const once = <T,>(from: Record<string, () => Promise<T>>, dir: string) => { const got = new Map<string, Promise<T | null>>(); return (id: string): Promise<T | null> => { let p = got.get(id); if (!p) { const f = from['./content/' + dir + '/' + id + '.json']; p = f ? f() : Promise.resolve(null); p.catch(() => got.delete(id)); got.set(id, p); } return p; }; };
/** everything about a place: its animals, story, brief and papers; null if there is none of that name */
export const siteOf = once(PLACES, 'site');
/** a place's scene, as its file has it (diorama/scene.ts measures it: `inUnits`); null if it has none */
export const sceneOf = once(DIORAMAS, 'diorama');
/** a family's page: its members, what is known of each and what each is like; null if there is none of that name */
export const membersOf = once(HOMES, 'family');
/** what the three words mean, said the same way on every scene */
export const SURE: Record<Status, string> = { documented: 'The rocks here show it.', inferred: 'Worked out from clues.', imagined: 'Imagined: nobody saw this moment.' };
