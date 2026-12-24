// where a scene is looked at from, in the words every link to it uses: above, the side (a sea, a river or a cave cut away), or the ground (one you stand in)
export const seen = (p: { side?: boolean; stand?: boolean }) => p.stand ? 'from the ground' : p.side ? 'from the side' : 'from above';
export const Seen = (p: { side?: boolean; stand?: boolean }) => 'F' + seen(p).slice(1);
