// How a creature gets about, by the clock (Evan, 22 Dec 2026: “It can't be like a cardboard cutout floating around”). A planted foot stays where it is
// on the ground while the body passes over it; then it lifts, swings and is put down ahead. So the step, the speed and the ground below always agree.
// Speeds: an easy walk, set by T. rex's: about 1.28 m a second, two steps every three seconds, worked out from the spring of its tail (van Bijlert
// and others 2021). The others walk at the same share of their own hip height's pace (speed = 0.21 √(g × hip height)), so a giant strides slowly and
// a small animal patters. That sharing-out is an estimate; how each of these really moved is inferred, and the page says so.
import type { Sheet } from './draw';
export const DUTY = 0.62;                                                  // the share of a stride a foot is on the ground
/** how far a foot reaches before and behind the hip, as a share of the length */
export const swing = (s: Sheet) => s.plan === 'upright' ? s.hip * 0.36 * (s.stride ?? 1) : s.plan === 'theropod' ? s.hip * 0.32 * (s.stride ?? 1) : Math.min(s.hip * 0.3, (s.body ?? 0.3) * 0.33) * (s.stride ?? 1);
/** the ground covered in one stride, as a share of the length */
export const strideOf = (s: Sheet) => s.plan === 'theropod' || s.plan === 'upright' || s.plan === 'quad' ? swing(s) * 2 / DUTY : s.plan === 'serpent' ? (s.sweep ?? 0.62) / (s.bends ?? 2.6) : 0.6;
/** an easy pace, metres a second */
export const pace = (s: Sheet) => s.plan === 'upright' ? 0.33 * Math.sqrt(9.8 * s.hip * s.len) : s.plan === 'theropod' || s.plan === 'quad' ? 0.21 * Math.sqrt(9.8 * (s.nest ? 0.34 : s.hip) * s.len) : s.plan === 'serpent' ? 0.09 * s.len : 0.16 * s.len;
/** one foot in its stride: where it is before (+) or behind (-) the hip, how high, and how far through the lift */
export const foot = (ph: number, a: number, lift: number) => { const p = ph - Math.floor(ph); if (p < DUTY) return { x: a * (1 - 2 * p / DUTY), y: 0, k: 0, heel: Math.max(0, p / DUTY - 0.72) / 0.28 }; const q = (p - DUTY) / (1 - DUTY), e = q * q * (3 - 2 * q); return { x: a * (2 * e - 1), y: lift * Math.sin(Math.PI * Math.pow(q, 0.8)), k: Math.sin(Math.PI * q), heel: 1 - q }; };
/** walk a while, stop and do something of its own, walk on: how much it is walking now (0 to 1), how long it has walked in all, and which stop is next */
const ON = 9, OFF = 6.5, R = 1.8, ramp = (u: number) => u * u * (3 - 2 * u), ramped = (u: number) => u * u * u - u * u * u * u / 2;
export const walkAt = (t: number, on = ON, off = OFF) => { const ON = on, OFF = off, P = ON + OFF, n = Math.floor(t / P), u = t - n * P, each = ON - R, go = u < R ? ramp(u / R) : u < ON - R ? 1 : u < ON ? ramp((ON - u) / R) : 0;
  const here = u < R ? R * ramped(u / R) : u < ON - R ? u - R / 2 : u < ON ? each - R * ramped((ON - u) / R) : each; return { go, walked: n * each + here, stop: (n + 1) * each, last: n * each }; };
/** the stop it is in, if it has stopped: seconds since it did (below 0 while it walks), and which stop */
export const pauseAt = (t: number, on = ON, off = OFF) => { const ON = on, OFF = off, P = ON + OFF, n = Math.floor(t / P); return { u: t - n * P - ON, n }; };
