// How the children who walk along can look (docs/PARTY.md): a few skins, hairs, ways to wear it and shirts to choose from. No real child is described here.
import type { Sheet } from './draw';
import { CHILDREN, HAIRDOS } from './cast';
import type { KidId, Look } from './walkers';
export const SKINS = ['#f1cfb2', '#e3b48c', '#cb9166', '#a56f47', '#7c4c30', '#543122'], HAIRS = ['#1d1512', '#3a2416', '#6b4226', '#a8713a', '#d9b36a', '#93421f'], STYLES = HAIRDOS, SHIRTS = ['#d8492c', '#2f8f83', '#e0a52c', '#4f7fc4', '#8a5bb0', '#5f9a3f'];
/** what goes with each: a light eye with a light skin, brown with a dark one (picked by the skin alone, so a child keeps its eyes when its hair is changed) */
const EYES = ['#5d7f92', '#6b7a45', '#6b4524', '#54331b', '#46291a', '#3a2217'], GIVEN = new Map<string, Sheet>(), pick = <T>(L: readonly T[], i: number) => L[((Math.round(i) % L.length) + L.length) % L.length];
/** the sheet a child is drawn from. `wet`: with a mask, for the sea. Its id says only what shape it is (who, how the hair is worn, a mask): colours are the painter's, and cost no new body. The same look gives the same sheet */
export function kidSheet(id: KidId, look: Look, wet = false): Sheet { const key = [id, look.as, look.skin, look.hair, look.style, look.shirt, wet].join(), had = GIVEN.get(key); if (had) return had; const s = CHILDREN.find(q => q.id === 'kid-' + id + '-' + pick(STYLES, look.style) + (wet ? '-wet' : ''))!, q: Sheet = { ...s, child: { ...s.child!, as: look.as }, tone: pick(SKINS, look.skin), mark: pick(HAIRS, look.hair), hide: pick(SHIRTS, look.shirt), eye: pick(EYES, look.skin) }; GIVEN.set(key, q); return q; }
