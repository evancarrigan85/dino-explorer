// The places that can be walked into: a land, everybody in it, its elements and where the camera goes (docs/ENGINE.md). Each is fetched when it is asked for.
import type { Place } from '../engine/troupe';
export const PLACES: Record<string, () => Promise<Place>> = { hellcreek: () => import('./hellcreek').then(m => m.place),
  eastkirkton: () => import('./eastkirkton').then(m => m.place) };
