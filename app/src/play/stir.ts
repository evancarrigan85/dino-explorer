// Something that happened, which others may notice (docs/VISIT.md). Everything that anybody does here is one of these, and whoever answers one answers it as they are. An answer is a stir too, a weaker one, so that one thing leads to another and
// dies away by itself: nobody answers one weaker than FAINT, and no chain is longer than LINKS. Nothing is ever begun by the clock alone: each says what it came of (`because`).
export interface Stir { /** call, run, hand, hop, stamp, bark, step, still … */ what: string; who: string; at: [number, number]; /** 0 to 1 */ strength: number; /** whom or what it is about */ about?: string; /** which one in its chain it is, 0 the first */ link: number; t: number; because: string }
export const FAINT = 0.15, ANSWER = 0.6, LINKS = 4;
/** the answer to a stir, or null if it would be too faint, or one too many */
export const answer = (s: Stir, what: string, who: string, at: [number, number], t: number, more: Partial<Stir> = {}): Stir | null => { const strength = s.strength * ANSWER; return strength < FAINT || s.link + 1 >= LINKS ? null : { what, who, at, strength, about: s.who, link: s.link + 1, t, because: s.what + ' by ' + s.who, ...more }; };
