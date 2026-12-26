// Whom one can play with: every animal that walks about on land. Not yet: whoever swims, snakes, people, and one that sits on its nest and must not be made to leave it.
import { castSheet } from '../creatures/index';
import { solidOf } from '../creatures/crowd';
import { BODIES } from '../creatures/body/plans';
import { COUNTRIES } from '../land/world';
export const playable = (id: string, land: string, folk = false): boolean => { const s = castSheet(id), b = s && solidOf(s), C = COUNTRIES[land]; return !!s && !!b && !!C && !C.under && !folk && !s.nest && s.plan !== 'upright' && s.plan !== 'serpent' && b.plan !== 'coils' && b.id in BODIES; };
