// Creep up (docs/GAMES.md, docs/VISIT.md “Creep up”): the shy ones that eat plants. You walk while it eats, and stand still when its head comes up; so you come close, and then it eats out of your hand. If it sees you move it goes a few steps off and looks at you
// for a long time, and you may try again from where you stand: each time it makes it a little easier. (Only for those that draw back from somebody who runs at them. Nobody is hidden from a hunter by standing still, so this is never played with one)
import { STEP } from './visit';
import type { Beast, Near } from './beast';
/** nearer than this it lets you be there; and from further off than that it takes no notice, metres */
export const CLOSE = 1.25, FROM = 3 /* (from nearer than this there is nothing to creep: it has you in its eye already) */, FAR = 11;
export class Creep { /** is it being played? */ on = false; /** how often it has looked up, and how often it saw you move */ looks = 0; misses = 0; private moved = 0; private passed = false; private looked = false; private came = -99; private id = ''; private readonly friends = new Set<string>();
  /** shy of you still? */
  shy(id: string, b: Beast, you: string) { return !this.friends.has(id + you) && b.trusts(you) < 1.5; }
  /** its head is up, or comes up: whoever goes by themselves, to where one tapped, stands still for as long */
  static still(b: Beast) { return b.kind === 'creep' && b.doingWhat !== 'eats, and listens'; }
  /** one step. What has happened, if anything */
  step(t: number, id: string, shy: boolean, b: Beast, you: Near, gap: number, to: boolean): '' | 'begins' | 'caught' | 'close' { if (id !== this.id) { this.id = id; this.on = false; this.misses = 0; this.looks = 0; this.passed = this.looked = false; } if (!shy || !this.shy(id, b, you.id)) { this.on = false; return ''; } if (to) this.came = t; /* (it has looked, and saw nobody stir) */ const looks = b.kind === 'creep' && b.doingWhat === 'looks who is there'; if (this.looked && !looks && b.kind !== 'rush') this.passed = true; this.looked = looks; if (gap < CLOSE && this.on && this.passed && !looks) { this.on = false; this.friends.add(id + you.id); b.lets(you); return 'close'; }
    if (!this.on && gap < FROM || gap > FAR || t - this.came > (gap < CLOSE + 0.4 ? 9 : 5)) { if (this.on) { this.on = false; this.passed = false; b.unwary(); } return ''; } if (b.kind === 'creep' && b.doingWhat === 'looks who is there') { this.moved = you.v > 0.25 ? this.moved + STEP : 0; if (this.moved > 0.15) { this.moved = 0; this.misses++; this.looked = this.passed = false; b.caught(you); return 'caught'; } return ''; } this.moved = 0;
    /* (an answer that matters more goes first) */ if (b.wary(you, this.looks, Math.min(3, this.misses))) { this.looks++; if (!this.on) { this.on = true; return 'begins'; } } return ''; } }
