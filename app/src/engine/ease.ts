// How sharp a land one stands in is painted, on whatever device this is (docs/SMOOTH.md: “softer before slower”). It begins small, so that the first picture is there at once and nobody waits for a sharpness their device cannot
// carry; it grows a step whenever a few pictures in a row have come in good time, which on a phone with room to spare takes about a second in all; and where a step was too much it goes back one and stays there, until all has been well for so long that it is worth another try.
// It is judged by nothing but the time between pictures: nothing here ever asks the graphics chip.
import { sharp } from './pace';
const STEPS = [0.62, 0.8, 1, 1.25, 1.5], KEY = 'before-us-land'; let at = 0, top = STEPS.length - 1, last = 0, good = 0, bad = 0, seen = 0, spare = 0, rest = 240;   // (spare: pictures in good time since it came to its top; rest: how many before a step beyond it is tried, twice as many after each try)
try { const q = sessionStorage.getItem(KEY); if (q != null) at = top = Math.max(0, Math.min(top, +q || 0)); } catch { /* found out again */ }
/** so many pixels to a point of the page, while it moves */
export const grain = (dpr: number) => Math.min(dpr, STEPS[at], 1.5 * Math.max(0.5, sharp()));
/** is it so slow that the land should leave out what is hardly seen? */
export const weary = () => at < 1;
/** should the ground be laid out in larger pieces, and the bodies built no finer than so small a picture can show? One step longer than `weary`, so that a climb does not bring everything back in the same moment */
export const lean = () => at < 2;
/** a picture was painted at `now`, and `want` milliseconds is what lies between two of them when all is well */
export function eased(now: number, want: number) { const gap = now - last; last = now; if (gap > 5000 || gap <= 0) { good = bad = seen = 0; return; }   /* (the page was away) */ if (++seen < 4) return;   /* (the first few carry the making of things) */
  // (below one pixel to a point a picture begins to look poor: that far it goes only where the time between two of them can be felt)
  if (gap < (at < 2 ? Math.max(want * 1.3, 70) : want * 1.3)) { bad = 0; if (++good >= 7 && at < top) { at++; good = seen = 0; } else if (at === top && top < STEPS.length - 1 && ++spare >= rest) { at = ++top; good = seen = spare = 0; rest *= 2; try { sessionStorage.setItem(KEY, String(at)); } catch { /* the same */ } } } else if (gap > (at < 3 ? Math.max(want * 1.8, 120) : want * 1.8)) { good = 0; if (++bad >= 4 && at > 0) { at--; top = at; bad = seen = spare = 0; try { sessionStorage.setItem(KEY, String(at)); } catch { /* the same */ } } } }
/** it is another picture now: what it can carry is found out again */
export const afresh = () => { last = 0; good = bad = seen = 0; };
