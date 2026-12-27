import { grounded } from './places';
// where a scene is looked at from, in the words every link to it uses: above, the side (a sea, a river or a cave cut away), or the ground (one you stand in; `who`: the animal the link goes to, which may be seen only from above)
export const seen = (p: { id?: string; side?: boolean; stand?: boolean }, who?: string) => p.stand || p.id && grounded(p.id, who) ? 'from the ground' : p.side ? 'from the side' : 'from above';
export const Seen = (p: { id?: string; side?: boolean; stand?: boolean }) => 'F' + seen(p).slice(1);
