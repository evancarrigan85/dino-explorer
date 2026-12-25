// What flies, in the round: a body, a neck, a head and a beak of its kind as rings round a backbone (swim.ts), and two wings that hang on a shoulder and a wrist. A
// bird's wing is its feathers, one by one: the long ones of the hand, those of the arm, and the small ones that cover their roots. A pterosaur's is skin stretched
// from one enormous finger to the ankle; a bat's is skin over four long fingers. Lengths are shares of the wingspan. The look of each is in diorama/flight.ts.
import type { FlyLook } from '../../diorama/flight';
import type { Sheet } from '../draw';
import type { V3 } from './sculpt';
import type { Ring, Swim, Tube } from './swim';
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** where a wing turns: at the shoulder, and at the wrist */
export const SHOULDER: V3 = [0.07, 0.006, 0.022], WRIST: V3 = [0.125, 0.006, 0.19];
export type Flown = Swim & { fly: FlyLook };

export function flyOf(s: Sheet & { fly?: FlyLook }): Flown { const L = s.fly!, bird = L.wing === 'feather', bat = L.wing === 'bat', bw = 0.036 * (L.body ?? 1), nk = L.neck ?? 0.05, hr = L.head ?? 0.028, bk = L.beak ?? 0.05, X = 0.1 + nk, nr = hr * (bird ? 0.62 : 0.5), wide = bird || bat ? 0.8 : 0.52;
  const r = (x: number, w: number, up = 0.92, down = 1.05): Ring => [x, w * up, -w * down, w], tl = L.tail ?? 0.14, tail: Ring[] = L.vane ? [r(-0.1 - tl, 0.002), r(-0.1 - tl * 0.5, 0.005), r(-0.14, 0.009)] : [r(-0.145, 0.004)];
  const R: Ring[] = [...tail, r(-0.09, bw * 0.62), r(-0.03, bw * 0.95), r(0.035, bw), r(0.08, bw * 0.8), r(0.105, Math.max(nr * 1.05, bw * 0.5))]; for (let i = 1; i < 4; i++) { const x = 0.105 + (X - hr * 0.9 - 0.105) * i / 4; if (x > R[R.length - 1][0] + 0.006) R.push(r(x, nr * (1.05 - 0.05 * i))); }
  R.push([X - hr * 0.35, hr * 0.78, -hr * 0.7, hr * wide * 0.95], [X + hr * 0.25, hr * 0.78, -hr * 0.62, hr * wide], [X + hr * 0.8, hr * 0.42, -hr * 0.45, hr * wide * 0.68], [X + hr * 1.05, hr * 0.12, -hr * 0.2, hr * wide * 0.3]);
  const e = X + hr + bk, b0 = X + hr * 0.45, hook = L.hook ? -hr * 0.5 : 0, bill: Ring[] = [[b0, hr * 0.42, -hr * 0.42, hr * wide * 0.74], [mix(b0, e, 0.35), hr * 0.26, -hr * 0.3, hr * (L.pouch ? 0.4 : 0.36)], [mix(b0, e, 0.75), hr * 0.14 + hook * 0.2, -hr * 0.16 + hook * 0.5, hr * (L.pouch ? 0.34 : 0.2)], [e, hr * 0.02 + hook, -hr * 0.06 + hook * 1.2, hr * 0.05]];
  const tubes: Tube[] = [{ at: R }, { at: bill, stuff: 2 }]; if (L.pouch) tubes.push({ at: [[X, -hr * 0.3, -hr * 0.7, hr * 0.4], [mix(X, e, 0.35), -hr * 0.1, -hr * 1.5, hr * 0.6], [mix(X, e, 0.7), -hr * 0.1, -hr * 0.9, hr * 0.46], [e - 0.006, -hr * 0.05, -hr * 0.14, hr * 0.1]], stuff: 2 });
  // (a crest is a thin blade of bone standing up along the head and back behind it)
  if (L.crest) tubes.push({ at: [[X - L.crest, hr * 0.7 + L.crest * 0.42, hr * 0.6 + L.crest * 0.36, 0.0025], [X - L.crest * 0.45, hr * 0.8 + L.crest * 0.3, hr * 0.45, 0.005], [X, hr * 0.95, 0, hr * 0.34], [X + hr * 1.1, hr * 0.42, 0, hr * 0.2]], stuff: 11 });
  const fins: Swim['fins'] = L.vane ? [{ a: [-0.1 - tl * 0.86, 0, 0], b: [-0.1 - tl * 0.97, 0.034, 0], fore: 0.034, aft: 0.028, thick: 0.004, blunt: 0.2 }, { a: [-0.1 - tl * 0.86, 0, 0], b: [-0.1 - tl * 0.97, -0.034, 0], fore: 0.034, aft: 0.028, thick: 0.004, blunt: 0.2 }] : [];
  return { id: s.id, swim: 'side', fly: L, tubes, fins, x0: R[0][0], x1: e, head: X - hr * 0.4, eye: [X + hr * 0.36, hr * 0.26, hr * wide * 0.84, hr * (bird ? 0.17 : 0.15)], seams: [], long: 4, beat: L.vane ? 0.03 : 0.003, skin: bird ? -1 : -2, roots: {} }; }

/** the places a picture of its wings must hold */
export const wingPoints = (b: Flown): [string, V3, number][] => [1, -1].flatMap(s => { const S = s > 0 ? 'R' : 'L', B = b.fly.broad ?? 1; return [['arm' + S, [0.13, 0, 0.13 * s], 0.03], ['arm' + S, [-0.12 * B, 0, 0.1 * s], 0.07], ['hand' + S, [0.12, 0, 0.2 * s], 0.05], ['hand' + S, [-0.12, 0, 0.3 * s], 0.1], ['hand' + S, [0.06, 0, 0.46 * s], 0.08], ['hand' + S, [-0.03, 0, 0.5 * s], 0.09]] as [string, V3, number][]; }).concat([['s0', [-0.1 - Math.max(b.fly.tail ?? 0.14, b.fly.legs ?? 0) - 0.03, 0, 0], 0.08]]);
