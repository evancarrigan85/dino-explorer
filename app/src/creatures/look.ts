// How the children who walk along can look (docs/PARTY.md): skins, hairs, ways to wear it, and what to put on. No real child is described here.
// A look is kept on the device as places in these lists, so a new thing goes at the END of its list and nothing kept before changes; the chooser has an order of its own (Walkers.tsx).
import type { Sheet } from './draw';
import { CHILDREN, DRESSES, HAIRDOS, shapeOf, type Dress } from './cast';
import { HATNAMES } from './body/hats';
import type { KidId, Look } from './walkers';
export const SKINS = ['#f1cfb2', '#e3b48c', '#cb9166', '#a56f47', '#7c4c30', '#543122', '#fae1cf'], HAIRS = ['#1d1512', '#3a2416', '#6b4226', '#a8713a', '#d9b36a', '#93421f', '#cf5f22', '#8d6a49', '#b8955c', '#7e3a20', '#7f6a52', '#83593a'], STYLES = HAIRDOS, SHIRTS = ['#d8492c', '#2f8f83', '#e0a52c', '#4f7fc4', '#8a5bb0', '#5f9a3f'], HATS = HATNAMES;
/** a jacket printed with small dinosaurs: its cloth, and the two colours they are in (0 is the plain jacket, in the shirt's own colour) */
export const PRINTS: ({ cloth: string; one: string; two: string } | null)[] = [null, { cloth: '#ead9b4', one: '#c4512e', two: '#4c7f57' }, { cloth: '#27566b', one: '#e8b64c', two: '#e4dcc4' }, { cloth: '#5b3a5e', one: '#8fc0b0', two: '#e58a5c' }];
/** the knitted jumpers: the wool, and the two colours of the dinosaurs knitted into it */
export const KNITS: { cloth: string; one: string; two: string }[] = [{ cloth: '#2b3a5e', one: '#5c9a58', two: '#93bd6c' }, { cloth: '#dccba6', one: '#3f7a4f', two: '#c4632f' }, { cloth: '#9c4130', one: '#ecc981', two: '#e9dcc2' }, { cloth: '#2f5c49', one: '#eadfc4', two: '#e2aa45' }];
/** the best clothes there are, by the place that is kept: the playsuit, the jumper with a collar, the waistcoat */
export const CUTS: readonly Dress[] = ['velvet', 'smart', 'tartan'];
export const dressOf = (l: Look): Dress => l.wear === 3 ? CUTS[l.cut] ?? 'velvet' : DRESSES[l.wear] ?? 'shirt';
/** what goes with each: a grey-blue or a hazel eye with a light skin, brown with a dark one and with the fairest (picked by the skin, so a child keeps its eyes when its hair is changed; the fairest three have one each: grey, hazel, brown) */
const EYES = ['#5d7f92', '#6b7a45', '#6b4524', '#54331b', '#46291a', '#3a2217', '#6f4d30'], FAIR: Record<KidId, string> = { big: '#727d80', middle: '#6b5b3b', little: '#6f4929' }, GIVEN = new Map<string, Sheet>(), pick = <T>(L: readonly T[], i: number) => L[((Math.round(i) % L.length) + L.length) % L.length];
/** a hat in a colour that is not the shirt's, so that each is seen: a knitted one, a cloth one, a green dinosaur (an orange one over a green shirt) */
export const hatColour = (hat: number, shirt: number) => hat === 1 ? ['#2f6f86', '#c8502f', '#7b4f8f', '#d9772e', '#d8a02c', '#b8402f'][shirt % 6] : hat === 2 ? ['#d9b878', '#d3a86a', '#8fa27c', '#dcc08a', '#d9b878', '#d6a35c'][shirt % 6] : shirt === 5 ? '#c9702f' : '#6f9a45';
/** by the sea nobody wears a jacket or a hat */
export const seaside = (l: Look): Look => l.wear || l.hat ? { ...l, wear: 0, hat: 0 } : l;
/** the sheet a child is drawn from. `wet`: with a mask, for the sea. Its id says only what shape it is (who, how the hair is worn, a mask, winter clothes, a hat): colours are the painter's, and cost no new body. The same look gives the same sheet */
export function kidSheet(id: KidId, look0: Look, wet = false): Sheet { const look = wet ? seaside(look0) : look0, key = [id, look.as, look.skin, look.hair, look.style, look.shirt, look.freckles, look.wear, look.print, look.hat, look.cut, look.knit, wet].join(), had = GIVEN.get(key); if (had) return had; const dress = dressOf(look), hat = pick(HATS, look.hat), wool = dress === 'knit' || dress === 'smart', P = wool ? pick(KNITS, look.knit) : dress === 'winter' ? PRINTS[look.print] ?? null : null, name = shapeOf(id, pick(STYLES, look.style), wet, dress, hat), s = CHILDREN.find(q => q.id === name)!;
  const q: Sheet = { ...s, child: { ...s.child!, as: look.as, freckles: !!look.freckles, print: !P ? 0 : wool ? dress === 'knit' ? 1 : 0 : look.print, hatC: hatColour(look.hat, look.shirt), printC: P?.two, printA: P?.one, key }, tone: pick(SKINS, look.skin), mark: pick(HAIRS, look.hair), hide: P ? P.cloth : dress === 'velvet' ? '#2a2236' : dress === 'tartan' ? '#23405f' : pick(SHIRTS, look.shirt), eye: look.skin === 6 ? FAIR[id] : pick(EYES, look.skin) }; GIVEN.set(key, q); return q; }
