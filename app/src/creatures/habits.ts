// Each animal's own habit, moment by moment, and whether it eats plants: from its character (content/characters), without the words and the papers. A family's file (content/family/<id>.json) has those of its own animals beside
// their words, and the page hands them in here as it opens, so that nobody fetches the habits of all eleven families to see one (docs/SMOOTH.md). Without a page, the scripts hand in all of them (content/habits.json).
import type { Pose } from '../engine/types';
export interface Habit { keys: [number, Pose][]; grazes?: 1 }
const KNOWN = new Map<string, Habit>();
export const learn = (all: { id: string; habit?: Habit }[]) => { for (const m of all) if (m.habit) KNOWN.set(m.id, m.habit); };
export const habitOf = (id: string) => KNOWN.get(id);
