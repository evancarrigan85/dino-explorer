// Who walks along on the family pages (docs/PARTY.md): a big one, a middle one, a little one, and a dog. Each child can be a girl or a boy. The reader chooses, and says how each looks and what each is called. That is kept on this device
// only (localStorage) and is never sent anywhere: the code holds no real child.
export type KidId = 'big' | 'middle' | 'little'; export type DogId = 'stuart' | 'declan';
/** places in the lists of look.ts; name: at most 12 letters, on this device only */
export interface Look { as: 'girl' | 'boy'; skin: number; hair: number; style: number; shirt: number; /** 1: freckles */ freckles: number; /** what is worn outside: 0 a striped shirt and shorts, 1 for the winter */ wear: number; /** the winter jacket: 0 plain, or which print of small dinosaurs */ print: number; hat: number; name?: string }
export interface Walkers { kids: KidId[]; dog: DogId | null; looks: Record<KidId, Look> }
/** metres, by size alone (the middle one's crown comes to the big one's chin): the eldest comes first in every list, and takes the lead */
export const TALL: Record<KidId, number> = { big: 1.3, middle: 1.09, little: 0.91 };
export const KIDS: KidId[] = ['big', 'middle', 'little'], DOGS: DogId[] = ['stuart', 'declan'], NAME_MOST = 12;
/** the dogs, metres at the shoulder */
export const DOG_TALL: Record<DogId, number> = { stuart: 0.29, declan: 0.49 };
const PLAIN = { freckles: 0, wear: 0, print: 0, hat: 0 };
/** how many there are of each in look.ts: something kept that is not among them, or was not there to be chosen yet, is as it is at first */
export const HOW_MANY = { skin: 7, hair: 9, style: 9, shirt: 6, freckles: 2, wear: 2, print: 4, hat: 4 } as const; type Kind = keyof typeof HOW_MANY; const KINDS = Object.keys(HOW_MANY) as Kind[];
export const FIRST_WALKERS: Walkers = { kids: ['big', 'middle'], dog: null, looks: { big: { as: 'girl', skin: 2, hair: 1, style: 3, shirt: 0, ...PLAIN }, middle: { as: 'boy', skin: 2, hair: 1, style: 0, shirt: 2, ...PLAIN }, little: { as: 'boy', skin: 2, hair: 1, style: 1, shirt: 1, ...PLAIN } } };
const KEY = 'before-us-walkers', told = new Set<() => void>(); let W: Walkers | null = null;
/** a name as it is kept: plain text, one space between words, nothing unseen in it, twelve letters at the most */
export const cleanName = (s: unknown): string => typeof s !== 'string' ? '' : [...s.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MOST).join('').trim();
/** whatever was kept, made into a look that can be drawn: each part of it is a place in its list, else the first look's */
const lookOf = (k: KidId, q: unknown): Look => { const f = FIRST_WALKERS.looks[k], o = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>, name = cleanName(o.name), n = Object.fromEntries(KINDS.map(w => { const v = o[w]; return [w, typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < HOW_MANY[w] ? v : f[w]]; })) as Record<Kind, number>; return { as: o.as === 'girl' || o.as === 'boy' ? o.as : f.as, ...n, ...(name ? { name } : {}) }; };
/** the little one never goes alone, and nor does a dog: with nobody bigger chosen, the big one comes too */
const whole = (w: { kids: unknown; dog: unknown; looks?: unknown }): Walkers => { const c = Array.isArray(w.kids) ? w.kids : FIRST_WALKERS.kids, L = (w.looks && typeof w.looks === 'object' ? w.looks : {}) as Record<string, unknown>; return { kids: KIDS.filter(k => c.includes(k) || k === 'big' && !c.includes('middle')), dog: DOGS.find(d => d === w.dog) ?? null, looks: { big: lookOf('big', L.big), middle: lookOf('middle', L.middle), little: lookOf('little', L.little) } }; };
export function walkers(): Walkers { if (W) return W; try { const q = JSON.parse(localStorage.getItem(KEY) || 'null'); if (q && typeof q === 'object' && Array.isArray(q.kids)) W = whole(q); } catch { /* a page that may not keep anything still works, and so does one that kept something broken */ } return W ??= FIRST_WALKERS; }
export function setWalkers(w: Walkers) { W = whole(w); try { localStorage.setItem(KEY, JSON.stringify(W)); } catch { /* the same */ } told.forEach(f => f()); }
export const onWalkers = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
/** does this child look as it did before anybody chose? And has nothing been chosen at all? (The pictures kept as files show them so. A name changes nothing in a picture) */
export const usualLook = (w: Walkers, k: KidId) => (['as', ...KINDS] as const).every(q => w.looks[k][q] === FIRST_WALKERS.looks[k][q]);
export const usual = (w: Walkers) => w.dog === FIRST_WALKERS.dog && w.kids.join() === FIRST_WALKERS.kids.join() && w.kids.every(k => usualLook(w, k));
