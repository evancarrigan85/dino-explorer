// Every animal's sheet, by its id and by the name a scene knows it by: words and numbers only, so that a page can say who somebody is and how big before anything that paints has come.
import type { Sheet } from './draw';
import { CAST, DRAWN } from './cast';
import { SHEETS } from './sheets';
export { SHEETS } from './sheets';
export { CAST, DRAWN } from './cast';
export const ALL = new Map([...SHEETS, ...CAST].map(s => [s.id, s]));
export const castSheet = (id: string): Sheet | undefined => ALL.get(id);
/** the sheet an animal of a scene is drawn from, if it has one */
export const drawnAs = (name: string): Sheet | undefined => ALL.get(DRAWN[name] || '');
