// How the children who walk along can look (docs/PARTY.md): a few skins, hairs, ways to wear it and shirts to choose from. No real child is described here.
import type { Sheet } from './draw';
import { castSheet } from './index';
import type { KidId, Look } from './walkers';
export const SKINS = ['#f1cfb2', '#e3b48c', '#cb9166', '#a56f47', '#7c4c30', '#543122'], HAIRS = ['#1d1512', '#3a2416', '#6b4226', '#a8713a', '#d9b36a', '#a8401f'], STYLES = ['short', 'curls', 'bob', 'ponytail', 'braids', 'long'] as const, SHIRTS = ['#d8492c', '#2f8f83', '#e0a52c', '#4f7fc4', '#8a5bb0', '#5f9a3f'];
/** the sheet a child is drawn from. `wet`: with a mask, for the sea. (Bodies and coats are kept by a sheet's id: each different look needs an id of its own that BODIES knows) */
export function kidSheet(_id: KidId, _look: Look, wet = false): Sheet { return castSheet(wet ? 'kid-swims' : 'kid')!; }
