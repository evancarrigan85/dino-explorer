// Softer before poorer, poorer before slower, and never a jerk (docs/CORE.md). The one judge of how a scene is getting on, in place of the four there were. It knows only the time between frames. It asks nothing of the chip and touches
// nothing, so a check can put any device in front of it (app/scripts/core.mjs). What it changes is the canvas's own size: nothing that was baked, kept or sent over is made again for it.
import type { Quality } from './types';

const STEPS = [0.75, 0.875, 1, 1.25, 1.5, 2];
/** the frames it looks at before it lowers anything, and the good ones it wants before it dares to raise it */
const BAD = 30, GOOD = 200;
type Is = [at: number, extras: 0 | 1 | 2, fps: 60 | 30];
export class Governor { fps: 60 | 30 = 60; extras: 0 | 1 | 2 = 2; private at: number; private readonly top: number; private n = 0; private late = 0; private calm = 0; private skip = 20; private wait = GOOD; private downs = 0;
  /** how it was before it dared to raise something, until that has proved good */ private was: Is | null = null; /** how it was before the first of a run of lowerings */ private from: Is | null = null;
  constructor(dpr: number, start = 1) { this.top = Math.max(0, STEPS.reduce((a, s, i) => s <= Math.max(1, dpr) + 1e-6 ? i : a, 0)); this.at = Math.min(this.top, Math.max(0, STEPS.indexOf(start))); }
  /** the gaps between frames while nothing was drawn yet. A telephone that saves its battery gives thirty a second whatever one does: then thirty it is, and as sharp as ever, instead of soft for nothing */
  idle(gaps: number[]) { if (gaps.length >= 6 && [...gaps].sort((a, b) => a - b)[1] > 28) this.fps = 30; }
  get q(): Quality { return { scale: STEPS[this.at], extras: this.extras, fps: this.fps }; }
  /** forget what was seen: the page was away, or something else has just been opened */
  rest(frames = 20) { this.skip = frames; this.n = this.late = this.calm = 0; }
  private get is(): Is { return [this.at, this.extras, this.fps]; }
  private set([at, extras, fps]: Is) { const same = at === this.at && extras === this.extras && fps === this.fps; this.at = at; this.extras = extras; this.fps = fps; this.rest(8); return !same; }
  private down() { const { was } = this; if (was) { this.was = null; this.wait = Math.min(12000, this.wait * 3); return this.set(was); }   // (what had just been tried was too much: back at once, and long before it is tried again)
    if (!this.downs++) this.from = this.is; if (this.at) return this.set([this.at - 1, this.extras, this.fps]); if (this.extras) return this.set([0, (this.extras - 1) as 0 | 1, this.fps]); if (this.fps === 30) return false; this.downs = 0; return this.set([this.from![0], this.from![1], 30]); }   // (nothing helped: half as often, and as good as it was, which it may well carry then)
  private up() { this.was = this.is; this.downs = 0; if (this.at < Math.min(2, this.top)) return this.set([this.at + 1, this.extras, this.fps]); if (this.extras < 2) return this.set([this.at, (this.extras + 1) as 1 | 2, this.fps]); return this.at < this.top ? this.set([this.at + 1, this.extras, this.fps]) : this.set([this.at, 2, 60]); }
  /** a frame came `gap` milliseconds after the last. True: the quality has changed */
  push(gap: number): boolean { if (gap > 250) { this.rest(); return false; } if (this.skip > 0) { this.skip--; return false; }
    const late = gap > 1000 / this.fps * 1.45; this.n++; if (late) this.late++; this.calm = late ? Math.max(0, this.calm - 12) : this.calm + 1;
    if (this.was && this.calm > GOOD) { this.was = null; this.wait = GOOD; }
    if (this.n >= BAD) { const bad = this.late / this.n; this.n = this.late = 0; if (bad > 0.3) return this.down(); if (bad < 0.1 && !this.was) this.downs = 0; }
    return this.calm > this.wait && !this.was && (this.at < this.top || this.extras < 2 || this.fps < 60) ? this.up() : false; } }
