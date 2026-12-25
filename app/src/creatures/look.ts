// How the children who walk along can look (docs/PARTY.md): skins, hairs, ways to wear it, and what to put on. No real child is described here.
// A look is kept on the device as places in these lists, so a new thing goes at the END of its list and nothing kept before changes; the chooser has an order of its own (Walkers.tsx).
import type { Sheet } from './draw';
import { CHILDREN, HAIRDOS, shapeOf } from './cast';
import { HATNAMES } from './body/hats';
import type { KidId, Look } from './walkers';
export const SKINS = ['#f1cfb2', '#e3b48c', '#cb9166', '#a56f47', '#7c4c30', '#543122', '#fae1cf'], HAIRS = ['#1d1512', '#3a2416', '#6b4226', '#a8713a', '#d9b36a', '#93421f', '#cf5f22', '#8d6a49', '#b8955c'], STYLES = HAIRDOS, SHIRTS = ['#d8492c', '#2f8f83', '#e0a52c', '#4f7fc4', '#8a5bb0', '#5f9a3f'], HATS = HATNAMES;
/** a jacket printed with small dinosaurs: its cloth, and the two colours they are in (0 is the plain jacket, in the shirt's own colour) */
export const PRINTS: ({ cloth: string; one: string; two: string } | null)[] = [null, { cloth: '#ead9b4', one: '#c4512e', two: '#4c7f57' }, { cloth: '#27566b', one: '#e8b64c', two: '#e4dcc4' }, { cloth: '#5b3a5e', one: '#8fc0b0', two: '#e58a5c' }];
/** what goes with each: a grey-blue or a hazel eye with a light skin, brown with a dark one and with the fairest (picked by the skin alone, so a child keeps its eyes when its hair is changed) */
const EYES = ['#5d7f92', '#6b7a45', '#6b4524', '#54331b', '#46291a', '#3a2217', '#6f4d30'], GIVEN = new Map<string, Sheet>(), pick = <T>(L: readonly T[], i: number) => L[((Math.round(i) % L.length) + L.length) % L.length];
/** a hat in a colour that is not the shirt's, so that each is seen: a knitted one, a cloth one, a green dinosaur (an orange one over a green shirt) */
export const hatColour = (hat: number, shirt: number) => hat === 1 ? ['#2f6f86', '#c8502f', '#7b4f8f', '#d9772e', '#d8a02c', '#b8402f'][shirt % 6] : hat === 2 ? ['#d9b878', '#d3a86a', '#8fa27c', '#dcc08a', '#d9b878', '#d6a35c'][shirt % 6] : shirt === 5 ? '#c9702f' : '#6f9a45';
/** by the sea nobody wears a jacket or a hat */
export const seaside = (l: Look): Look => l.wear || l.hat ? { ...l, wear: 0, hat: 0 } : l;
/** the sheet a child is drawn from. `wet`: with a mask, for the sea. Its id says only what shape it is (who, how the hair is worn, a mask, winter clothes, a hat): colours are the painter's, and cost no new body. The same look gives the same sheet */
export function kidSheet(id: KidId, look0: Look, wet = false): Sheet { const look = wet ? seaside(look0) : look0, key = [id, look.as, look.skin, look.hair, look.style, look.shirt, look.freckles, look.wear, look.print, look.hat, wet].join(), had = GIVEN.get(key); if (had) return had; const winter = !!look.wear, hat = pick(HATS, look.hat), P = winter ? PRINTS[look.print] ?? null : null, name = shapeOf(id, pick(STYLES, look.style), wet, winter, hat), s = CHILDREN.find(q => q.id === name)!;
  const q: Sheet = { ...s, child: { ...s.child!, as: look.as, freckles: !!look.freckles, print: P ? look.print : 0, hatC: hatColour(look.hat, look.shirt), printC: P?.two, printA: P?.one, key }, tone: pick(SKINS, look.skin), mark: pick(HAIRS, look.hair), hide: P ? P.cloth : pick(SHIRTS, look.shirt), eye: pick(EYES, look.skin) }; GIVEN.set(key, q); return q; }
