// Who walks along on the family pages (docs/PARTY.md): a big one, a middle one, a little one, and a dog. Each child can be a girl or a boy. The reader chooses, and says how each looks and what each is called. That is kept on this device
// only (localStorage) and is never sent anywhere: the code holds no real child.
export type KidId = 'big' | 'middle' | 'little'; export type DogId = 'stuart' | 'declan';
/** places in the lists of look.ts; name: at most 12 letters, on this device only */
export interface Look { as: 'girl' | 'boy'; skin: number; hair: number; style: number; shirt: number; name?: string }
export interface Walkers { kids: KidId[]; dog: DogId | null; looks: Record<KidId, Look> }
/** metres, by size alone: the eldest comes first in every list, and takes the lead */
export const TALL: Record<KidId, number> = { big: 1.3, middle: 1.12, little: 0.91 };
export const KIDS: KidId[] = ['big', 'middle', 'little'];
export const FIRST_WALKERS: Walkers = { kids: ['big', 'middle'], dog: null, looks: { big: { as: 'girl', skin: 2, hair: 1, style: 3, shirt: 0 }, middle: { as: 'boy', skin: 2, hair: 1, style: 0, shirt: 2 }, little: { as: 'boy', skin: 2, hair: 1, style: 1, shirt: 1 } } };
const KEY = 'before-us-walkers', told = new Set<() => void>(); let W: Walkers | null = null;
/** the little one never goes alone: with nobody older chosen, the big one comes too */
const whole = (w: Walkers): Walkers => ({ ...w, kids: KIDS.filter(k => w.kids.includes(k) || k === 'big' && !w.kids.includes('middle')) });
export function walkers(): Walkers { if (W) return W; try { const q = JSON.parse(localStorage.getItem(KEY) || 'null'); if (q && Array.isArray(q.kids)) W = whole({ kids: q.kids, dog: q.dog === 'stuart' || q.dog === 'declan' ? q.dog : null, looks: Object.fromEntries(KIDS.map(k => [k, { ...FIRST_WALKERS.looks[k], ...(q.looks?.[k] || {}) }])) as Walkers['looks'] }); } catch { /* a page that may not keep anything still works */ } return W ??= FIRST_WALKERS; }
export function setWalkers(w: Walkers) { W = whole(w); try { localStorage.setItem(KEY, JSON.stringify(W)); } catch { /* the same */ } told.forEach(f => f()); }
export const onWalkers = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
