// What the children on the open skeleton do (kidmove.ts moves them): each act says, for one moment of it, which clips are playing and what goes over the top. Invented ways of moving: no real child is described here.
// A clip is somebody grown, and calm. A child steps quicker, bounces, swings from the shoulders and holds the back up straight; goes down all the way to look at something small; and points with the whole body.
import { soft, type Want } from './kidmove';
/** how one child does everything: more or less of each thing than the clip has; which way it stands */
export interface Way { stand: string; bounce: number; twist: number; swing: number; lift: number; out: number; quick: number; up: number }
export const PLAIN: Way = { stand: 'stand', bounce: 1.5, twist: 1.5, swing: 1.45, lift: 1.25, out: 0.05, quick: 1, up: 0.05 };
/** and each child’s own way: the first strides out, easy in the hips; the second is all spring, up on the balls of his feet; the third goes neatly, small steps, elbows in */
export const WAYS: Record<string, Way> = { A: PLAIN, B: { stand: 'standB', bounce: 2.2, twist: 1.25, swing: 1.8, lift: 1.7, out: 0.11, quick: 1.1, up: 0.0 }, C: { stand: 'standC', bounce: 1.25, twist: 1.9, swing: 0.95, lift: 1.05, out: 0.0, quick: 1.05, up: 0.07 } };
/** t: seconds since it began */
export interface Moment { t: number }
export type Act = (m: Moment, w: Way) => Want;
const TAU = Math.PI * 2, step = (t: number, a: number, b: number) => soft((t - a) / (b - a)), wave = (t: number, secs: number, late = 0) => Math.sin((t / secs - late) * TAU), within = (t: number, secs: number) => t - Math.floor(t / secs) * secs;
/** there and back: up by b, down again from c to d */
const held = (t: number, a: number, b: number, c: number, d: number) => step(t, a, b) * (1 - step(t, c, d));
/** a little past it and back, as anything quick does */
const snap = (t: number, a: number, b: number) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 1.35) * Math.exp(-u * 4.2) * (1 - u); };
const LOOSE = { k: 1, curl: 0.42, spread: 0.15, thumb: 0.3 }, OPEN = { k: 1, curl: 0.22, spread: 0.8, thumb: 0.05 };

const AKIMBO: Partial<Want> = { R: { at: [0.030, 0.585, 0.112], k: 1, along: [0.80, -0.30, -0.42], back: [0.35, 0.30, 0.9], elbow: [-0.55, -0.2, 1] }, fingR: { k: 1, curl: 0.5, spread: 0.3, thumb: -0.5 } };

export const ACTS: Record<string, Act> = {
  // (the first has a hand on the hip)
  stand: ({ t }, w) => { const u = within(t, 6.4), look = held(u, 1.2, 1.7, 3.6, 4.1), other = held(u, 4.3, 4.8, 5.7, 6.2); return { play: [{ clip: w.stand, at: 0, k: 1 }], over: { clip: 'idle', at: t / 2.5, k: 1.7 }, shift: [0.004 * wave(t, 6.4), -0.003 + 0.003 * wave(t, 2.5), 0.007 * wave(t, 6.4, 0.2)], spine: [0, 0.10 * look - 0.08 * other, 0.02 * wave(t, 6.4)], neck: [-0.03 * look, 0.24 * look - 0.2 * other, 0], head: [-0.05 * look + 0.1 * other, 0.34 * look - 0.3 * other, 0.07 * look - 0.06 * other], fingL: LOOSE, ...(w.stand === 'stand' ? AKIMBO : {}) }; },
  walk: ({ t }, w) => ({ play: [{ clip: 'walk', at: t / (1.14 / w.quick), k: 1 }], more: { bounce: w.bounce, twist: w.twist, swing: w.swing, lift: w.lift, head: 0.55, stride: 1.06 }, spine: [-w.up, 0, 0], head: [0.02, 0, 0.04 * wave(t, 2.28 / w.quick)], out: w.out, fingR: LOOSE, fingL: LOOSE }),
  run: ({ t }, w) => ({ play: [{ clip: 'run', at: t / (0.66 / w.quick), k: 1 }], more: { bounce: 1.15, twist: 1.25, swing: 1.1 + 0.15 * (w.swing - 1), lift: 1, head: 0.6 }, spine: [-0.16 - w.up, 0, 0], neck: [0.05, 0, 0], head: [-0.10, 0, 0.05 * wave(t, 1.32 / w.quick)], out: 0.14 + w.out, fingR: LOOSE, fingL: OPEN }),
  // on tiptoe past something asleep: each foot is held up a moment before it is put down
  creep: ({ t }, w) => { const u = t / 3, at = u - 0.072 * Math.sin((u * 2 - 0.62) * TAU), up = Math.sin(u * 2 * TAU); return { play: [{ clip: 'creep', at, k: 1 }], upper: [{ clip: 'creepP', at: 0, k: 1 }], upperK: 0.86, more: { lift: 3.2 * (w.lift / 1.25), stride: 0.9, bounce: 1.3 }, down: -0.24, hips: [-0.12, 0, 0], spine: [-0.10 + 0.03 * up, 0.12 * Math.sin(u * TAU), 0], head: [-0.02, 0.26 * wave(t, 6), 0.05 * wave(t, 6, 0.2)], clavR: [0, 0.06 * up], clavL: [0, 0.06 * up] }; },
  // right down on the heels, and one finger to see what it does
  crouch: ({ t }) => { const u = within(t, 3.6), poke = held(u, 0.5, 0.85, 1.0, 1.35) + held(u, 1.6, 1.9, 2.05, 2.5); return { play: [{ clip: 'crouch', at: 0, k: 1 }], over: { clip: 'low', at: t / 2.93, k: 1.3 }, shift: [0.008 * poke, 0.003 * wave(t, 1.8), 0], spine: [0.05 * poke, 0, 0.03 * wave(t, 3.6)], head: [0.04 * poke, 0, 0.16 * step(u, 2.4, 2.8) * (1 - step(u, 3.3, 3.6))], R: { at: [0.335 + 0.02 * poke, 0.115 - 0.055 * poke, 0.055], k: 1, along: [0.75, -0.62, -0.12], back: [0.5, 0.8, 0.3], elbow: [-0.2, -0.3, 1] }, fingR: { k: 1, curl: 1.15, point: 0.12, thumb: 0.8 } }; },
  // “look!”: down and back first, then all of them goes along the arm; and then again, in case nobody saw
  point: ({ t }, w) => { const u = within(t, 4.2), wind = held(u, 0.25, 0.5, 0.52, 0.72), out = u < 3.3 ? snap(u, 0.5, 1.0) : 1 - step(u, 3.3, 3.9), jab = Math.max(0, Math.sin(Math.max(0, Math.min(1, (u - 1.5) / 1.2)) * TAU * 2)) * 1; return { play: [{ clip: w.stand, at: 0, k: 1 - Math.min(1, out) }, { clip: 'point', at: 0, k: Math.min(1, out) }], over: { clip: 'idle', at: t / 2.5, k: 1 }, down: 0.055 * wind - 0.02 * jab, spine: [-0.14 * wind + 0.10 * (out > 1 ? out - 1 : 0) + 0.05 * jab, -0.22 * wind, 0], head: [-0.05 * wind, -0.12 * wind, 0], clavR: [-0.1 * wind + 0.12 * jab, 0.05 * jab], fingR: { k: Math.min(1, out), curl: 1.2, point: 0.03, thumb: 0.75 } }; },
  // a hand held out flat, and kept there, to something shy
  offer: ({ t }) => { const u = within(t, 5), coax = held(u, 1.5, 1.9, 2.1, 2.6) + held(u, 2.8, 3.1, 3.3, 3.8); return { play: [{ clip: 'offer', at: 0, k: 1 }], over: { clip: 'idle', at: t / 2.5, k: 1.2 }, spine: [0.06 * coax, 0, 0], down: 0.03 * coax, head: [0.05 * coax, 0, 0.10 * step(u, 1, 1.5) * (1 - step(u, 4.2, 4.8))], clavR: [0.08 * coax, 0], fingR: { k: 1, curl: 0.20 + 0.22 * coax, spread: 0.3, thumb: -0.15 } }; },
  // down on one knee, pick it up, and up again to see what it is
  collect: ({ t }, w) => { const u = within(t, 5.2), down = step(u, 0.3, 1.25), up = step(u, 2.1, 3.1), at = up > 0 ? 0.82 + 0.18 * up : 0.24 * down, take = held(u, 0.95, 1.45, 2.0, 2.45), shut = step(u, 1.5, 1.72) * (1 - step(u, 4.6, 4.9)), see = held(u, 2.25, 2.95, 4.5, 5.0), low = held(u, 0.3, 0.55, 2.75, 3.15); return { play: [{ clip: w.stand, at: 0, k: 1 - low }, { clip: 'kneel', at, k: low }], upper: [{ clip: 'found', at: 0, k: 1 }], upperK: see, over: { clip: 'idle', at: t / 2.5, k: 1 }, R: { at: [0.30, 0.045, 0.02], k: take, along: [0.55, -0.82, -0.1], back: [0.8, 0.5, 0.2], elbow: [-0.3, 0.1, 1] }, head: [0.05 * see, 0, 0.14 * step(u, 3.2, 3.6) * (1 - step(u, 4.3, 4.7))], fingR: { k: 1, curl: 0.3 + 0.75 * shut, spread: 0.5 * (1 - shut), thumb: 0.1 + 0.6 * shut } }; },
  // for joy
  dance: ({ t }, w) => ({ play: [{ clip: 'dance', at: t / 0.95, k: 1 }], more: { bounce: w.bounce, twist: 1.5, swing: 1.35, head: 1.4, lift: 1.6 }, spine: [-0.05, 0, 0], out: 0.12, fingR: OPEN, fingL: OPEN }) };
