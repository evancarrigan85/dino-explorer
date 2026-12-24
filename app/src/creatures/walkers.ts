// Who walks along on the family pages (docs/PARTY.md): a big one, a middle one, a little one, and a dog. Each child can be a girl or a boy. The reader chooses, and says how each looks and what each is called. That is kept on this device
// only (localStorage) and is never sent anywhere: the code holds no real child.
export type KidId = 'big' | 'middle' | 'little'; export type DogId = 'stuart' | 'declan';
/** places in the lists of look.ts; name: at most 12 letters, on this device only */
export interface Look { as: 'girl' | 'boy'; skin: number; hair: number; style: number; shirt: number; name?: string }
export interface Walkers { kids: KidId[]; dog: DogId | null; looks: Record<KidId, Look> }
/** metres, by size alone: the eldest comes first in every list, and takes the lead */
export const TALL: Record<KidId, number> = { big: 1.3, middle: 1.12, little: 0.91 };
export const KIDS: KidId[] = ['big', 'middle', 'little'], DOGS: DogId[] = ['stuart', 'declan'], NAME_MOST = 12;
/** the dogs, metres at the shoulder */
export const DOG_TALL: Record<DogId, number> = { stuart: 0.29, declan: 0.49 };
export const FIRST_WALKERS: Walkers = { kids: ['big', 'middle'], dog: null, looks: { big: { as: 'girl', skin: 2, hair: 1, style: 3, shirt: 0 }, middle: { as: 'boy', skin: 2, hair: 1, style: 0, shirt: 2 }, little: { as: 'boy', skin: 2, hair: 1, style: 1, shirt: 1 } } };
const KEY = 'before-us-walkers', told = new Set<() => void>(); let W: Walkers | null = null;
/** a name as it is kept: plain text, one space between words, nothing unseen in it, twelve letters at the most */
export const cleanName = (s: unknown): string => typeof s !== 'string' ? '' : [...s.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MOST).join('').trim();
/** whatever was kept, made into a look that can be drawn: each of its four is a place in a list of six, else the first look's */
const lookOf = (k: KidId, q: unknown): Look => { const f = FIRST_WALKERS.looks[k], o = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>, n = (w: 'skin' | 'hair' | 'style' | 'shirt') => { const v = o[w]; return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 6 ? v : f[w]; }, name = cleanName(o.name); return { as: o.as === 'girl' || o.as === 'boy' ? o.as : f.as, skin: n('skin'), hair: n('hair'), style: n('style'), shirt: n('shirt'), ...(name ? { name } : {}) }; };
/** the little one never goes alone, and nor does a dog: with nobody bigger chosen, the big one comes too */
const whole = (w: { kids: unknown; dog: unknown; looks?: unknown }): Walkers => { const c = Array.isArray(w.kids) ? w.kids : FIRST_WALKERS.kids, L = (w.looks && typeof w.looks === 'object' ? w.looks : {}) as Record<string, unknown>; return { kids: KIDS.filter(k => c.includes(k) || k === 'big' && !c.includes('middle')), dog: DOGS.find(d => d === w.dog) ?? null, looks: { big: lookOf('big', L.big), middle: lookOf('middle', L.middle), little: lookOf('little', L.little) } }; };
export function walkers(): Walkers { if (W) return W; try { const q = JSON.parse(localStorage.getItem(KEY) || 'null'); if (q && typeof q === 'object' && Array.isArray(q.kids)) W = whole(q); } catch { /* a page that may not keep anything still works, and so does one that kept something broken */ } return W ??= FIRST_WALKERS; }
export function setWalkers(w: Walkers) { W = whole(w); try { localStorage.setItem(KEY, JSON.stringify(W)); } catch { /* the same */ } told.forEach(f => f()); }
export const onWalkers = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
/** does this child look as it did before anybody chose? And has nothing been chosen at all? (The pictures kept as files show them so. A name changes nothing in a picture) */
export const usualLook = (w: Walkers, k: KidId) => (['as', 'skin', 'hair', 'style', 'shirt'] as const).every(q => w.looks[k][q] === FIRST_WALKERS.looks[k][q]);
export const usual = (w: Walkers) => w.dog === FIRST_WALKERS.dog && w.kids.join() === FIRST_WALKERS.kids.join() && w.kids.every(k => usualLook(w, k));
