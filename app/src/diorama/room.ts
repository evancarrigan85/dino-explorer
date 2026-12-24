// How much this device can carry of a scene. The first picture is painted a little softer than the screen, so that it is there soon; when a dozen frames in a row have come in good time it is made finer, a step at a time, up to
// all the screen has. One that cannot keep up stays soft, and then paints less often what moves least (`busy`). The land has its own measure (terrain.ts), and the pacer lowers what all of the app paints (engine/pace.ts).
const STEPS = [0.625, 0.75, 1]; let at = 0, good = 0, bad = 0, last = 0, gap = 70, wait = 12, slow = true;   // (it begins as if it could not: the first moments are for making things)
/** a picture is about to be painted, at `now` */
export function beat(now: number) { const g = now - last; last = now; if (g > 1500) return; gap += (g - gap) * 0.15; slow = slow ? gap > 44 : gap > 62; if (g < 45) { bad = 0; if (++good >= wait && at < STEPS.length - 1) { at++; good = 0; } } else { good = Math.max(0, good - 4); if (++bad > 6 && gap > 55 && at) { at--; bad = 0; wait = Math.min(600, wait * 6); } } }
/** as fine as the moving parts are painted now, against the finest */
export const fineness = () => STEPS[at];
/** it is not keeping up: what moves least takes turns */
export const busy = () => slow;
