// A scene of small things is measured in its own unit: its animals' lengths in it, and their real ones kept beside them for the words.
import type { Scene } from './scene';
export const inUnits = (s: Scene): Scene => { const u = s.unit_m; return !u || u === 1 || s.cast.some(c => c.real_m) ? s : { ...s, cast: s.cast.map(c => ({ ...c, real_m: c.len_m, len_m: c.len_m / u })) }; };
