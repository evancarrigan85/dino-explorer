// The places that can be walked into: a land, everybody in it, its elements and where the camera goes (docs/ENGINE.md). Each is fetched when it is asked for.
import type { Place } from '../engine/troupe';
export const PLACES: Record<string, () => Promise<Place>> = { hellcreek: () => import('./hellcreek').then(m => m.place), laetoli: () => import('./laetoli').then(m => m.place), whitesands: () => import('./whitesands').then(m => m.place) };
import list from './ground.json';
/** the scenes that open on the ground, among the animals (Evan, 27 Dec 2026), and who is to be met there; the view from above is one tap away, at `/above`. The page's first lines go by the same list (vite.config.ts, index.html) */
export const GROUND: Record<string, string[]> = list;
/** does an address open this scene on the ground? Not if the view from above is asked for, nor for an animal that is only in that one */
export const grounded = (id: string, who?: string | null, hash = '') => !!GROUND[id] && !/\/above\b/.test(hash) && (!who || GROUND[id].includes(who));
