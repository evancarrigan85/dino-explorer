// The pace of the whole app (docs/SMOOTH.md; Evan, 24 Dec 2026: “Needs to run smoothly in browser it's so slow and [chugging]”). One clock turns everything that moves. The picture the reader is
// looking at comes first; the small ones beside it take turns, one a frame, and only when there is time left. A device that cannot keep up gets a softer picture, then a steady slower one, never a jerky one;
// and when it has kept up for some seconds it is tried a step sharper again. A screen that shows only thirty pictures a second is not a slow device: whether it is the painting or the screen is seen by letting a few beats go by unpainted.
// Heavy work that need not be done at this moment waits its turn (`later`), in slices short enough that a finger is always answered.
export interface Runner {
  /** paint this moment. `now` as requestAnimationFrame gives it, `dt` seconds since its last (never more than a fifth of one) */
  paint(now: number, dt: number): void;
  /** is there anything to move, and can it be seen? */
  awake(): boolean;
  /** main: what the reader is looking at. side: a small picture beside it */
  part: 'main' | 'side';
  /** the most times a second it wants (a side picture gets 12 at the most) */
  fps?: number;
  /** a main picture that wants the device to itself: the side ones hold still while it is awake */
  alone?: boolean;
  /** a main picture that watches its own pace (the globe: it paints smaller and sends nothing to a chip that is still busy): it is turned at every beat, never held to twenty a second, for a hand is on it */
  own?: boolean;
  /** a side picture that is not there at all yet: it gets a turn four times a second even beside one that is alone, until it is */
  empty?(): boolean;
  /** it judges its own frames and softens itself (core/governor.ts): the pacer only turns it */
  own?: boolean }
const STEPS = [1, 0.82, 0.68, 0.56, 0.46], ALL = new Map<Runner, number>(), JOBS: { f: () => unknown; done: (v: unknown) => void; no: (e: unknown) => void }[] = [], KEY = 'before-us-pace';
let raf = 0, last = 0, step = 0, half = false, gaps: number[] = [], finger = 0, turn = 0, idle = 0;
try { step = Math.min(STEPS.length - 1, Math.max(0, +(sessionStorage.getItem(KEY) || 0) || 0)); } catch { /* begins sharp */ }
/** the share of the full width and height to paint at: 1, or less on a device that cannot keep up */
export const sharp = () => STEPS[step];
/** for the checks: what the pacer has decided */
export const paceIs = () => ({ sharp: STEPS[step], half, running: ALL.size, waiting: JOBS.length });
/** is a finger on the picture, or was it a moment ago? (side pictures and waiting work hold still for it) */
const held = (now: number) => now - finger < 180;
export { held as fingered };
let stuck = 0, tick = 0, hold: { n: number; least: number; mid: number; late: number; want: number } | null = null, skip = false, calm = 0, since = 1e9, rest = 8000;   // (tick: the time between two pictures of this screen, as last seen with nothing painted; hold: it is being looked at now; calm: for how long all has been well; since: how long ago a step up was tried; rest: how long all must be well before the next try, twice as long after each that failed)
const put = (n: number) => { step = n; try { sessionStorage.setItem(KEY, String(step)); } catch { /* the same */ } };
/** what lies between two pictures that want `want` milliseconds, on a screen that has only whole beats of `tick` */
const due = (want: number) => tick ? Math.max(want, Math.ceil((want - 3) / tick) * tick) : want, well = (mid: number, late: number, want: number) => mid < due(want) * 1.25 && late < due(want) * 2.1;
const softer = () => { if (since < 10000) rest = Math.min(rest * 2, 600000); calm = 0; since = 1e9; if (step < STEPS.length - 1) put(step + 1); else half = true; };
const sharper = () => { calm = 0; since = 0; if (half) half = false; else put(step - 1); };
/** a beat with nothing painted in it: is the screen itself this slow? A faster one says at once that it is not */
const looked = (gap: number) => { const h = hold!; h.least = Math.min(h.least, gap); if (++h.n < 6 && h.least > h.mid * 0.6) return false; hold = null; skip = true; tick = h.least <= 45 ? h.least : 0; if (!well(h.mid, h.late, h.want)) softer(); return true; };
const settle = (gap: number, want: number, now: number) => { if (skip) { skip = false; return; } if (gap > 400 && ++stuck < 4) return;   /* (the page was away, or something long came in between: that says nothing about painting; four in a row do) */
  if (gap > 400) gaps = Array(39).fill(gap); stuck = 0;
  gaps.push(gap); if (gaps.length < 40) return; const s = gaps.sort((a, b) => a - b), mid = s[20], late = s[34], all = s.reduce((a, b) => a + b, 0); gaps = []; since += all; if (mid < tick * 0.8) tick = 0;
  if (well(mid, late, want)) { calm += all; if (calm >= rest && (step || half)) sharper(); return; }
  calm = 0; if (step === STEPS.length - 1 && half) return; if (held(now)) softer(); else hold = { n: 0, least: 1e9, mid, late, want }; };   /* (a finger is not kept waiting for a look at the screen) */
const beat = (now: number) => { raf = 0; const gap = last ? now - last : 16; if (hold && !(last && looked(gap)) && hold) { last = now; raf = requestAnimationFrame(beat); return; } let main = false, alone = false;
  for (const [r, was] of ALL) { if (r.part !== 'main' || !r.awake()) continue; main = true; alone ||= !!r.alone; const want = 1000 / (half && !r.own ? Math.min(30, r.fps ?? 60) / 1.5 : r.fps ?? 60); if (now - was < want - 3) continue; if (was && !r.own) settle(now - was, want, now); ALL.set(r, now); r.paint(now, was ? Math.min(0.2, (now - was) / 1000) : 0); }
  if (!held(now)) { const busy = main && gap >= 40, L = [...ALL].filter(([r, was]) => r.part === 'side' && r.awake() && (!alone || !!r.empty?.()) && now - was >= (alone ? 250 : busy ? 1000 : 1000 / Math.min(12, r.fps ?? 12) - 3))   /* (beside a large one that is slow, a small one still gets its turn, once a second: or it would never be there at all) */.sort((a, b) => a[1] - b[1]), n = main ? 1 : 2, began = performance.now(); for (const [r, was] of L.slice(0, n)) { ALL.set(r, now); r.paint(now, was ? Math.min(0.2, (now - was) / 1000) : 0); if (performance.now() - began > 6) break; } turn++; }
  last = now; wake(); if (!raf) last = 0; };
/** set everything going again, if any of it is awake */
export const wake = () => { if (raf || document.hidden) return; for (const r of ALL.keys()) if (r.awake()) { raf = requestAnimationFrame(beat); return; } };
/** let the clock turn this; what comes back takes it off again */
export const run = (r: Runner) => { ALL.set(r, 0); gaps = []; half = false; hold = null; tick = 0; wake(); return () => { ALL.delete(r); }; };
const slice = () => { idle = 0; const began = performance.now(); while (JOBS.length && performance.now() - began < 7 && !held(performance.now())) { const j = JOBS.shift()!; try { j.done(j.f()); } catch (e) { j.no(e); } } if (JOBS.length) ask(); };
const ask = () => { if (idle) return; const w = window as unknown as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number }; idle = w.requestIdleCallback ? w.requestIdleCallback(slice, { timeout: 250 }) : window.setTimeout(slice, 24); };
/** one piece of work that can wait: done when the page has a moment, one after another. Each piece must be short (under 8 ms on a laptop): cut longer ones up */
export const later = <T>(f: () => T): Promise<T> => new Promise((done, no) => { JOBS.push({ f, done: done as (v: unknown) => void, no }); ask(); });
/** inside long work written as an async function: `await breathe()` every few milliseconds gives the page back */
export const breathe = () => new Promise<void>(r => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); r(); }; m.port2.postMessage(0); });
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { last = 0; gaps = []; hold = null; tick = 0; wake(); }); for (const k of ['pointerdown', 'pointermove', 'wheel', 'touchmove']) addEventListener(k, e => { if (k !== 'pointermove' || (e as PointerEvent).buttons) finger = performance.now(); }, { passive: true, capture: true }); }
