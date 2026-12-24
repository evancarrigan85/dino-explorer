// The age of mammals before the ice: terror birds, hoofed giants, false sabre-tooths, walking whales. How to add one: docs/BRAND-BOOK.md, Recipes.
import type { Lump, Rod } from '../body/sculpt';
import type { Sheet } from '../draw';
type P3 = [number, number, number];
/** a muscle, a fold or a knob laid on a bone, melted in (a pair, if it is off the middle). On the head and jaw the measures are skull lengths: forward, up, out */
const on = (bone: string, c: P3, r: P3, rot = 0, k = 0.04, stuff?: number): Lump => ({ kind: 'lump', c, r, rot, bone, k, both: c[2] > 0, stuff });
/** the same, scooped out */
const dent = (bone: string, c: P3, r: P3, rot = 0, k = 0.06): Lump => ({ kind: 'lump', c, r, rot, bone, k, cut: true, both: c[2] > 0 });
/** a long one, from here to there, this thick and then that thick */
const bar = (bone: string, a: P3, b: P3, ra: number, rb: number, k = 0.04, stuff?: number): Rod => ({ kind: 'rod', a, b, ra, rb, bone, k, both: a[2] > 0 || b[2] > 0, stuff });
const M = { plan: 'quad', coat: 'fuzz' as const, tailUp: -0.12, bend: 0.03, line: 0.0045 };
const V = { ...M, head: 'rhino', coat: 'scales' as const, fur: 0, noseHorn: 0.001, tail: 0.12, stub: 3, tuck: 1, even: true };
const H = { ...M, head: 'goat', hip: 0.52, shoulder: 0.5, body: 0.42, girth: 0.105, tail: 0.14, stub: 6, neck: 0.2, neckR: 0.06, neckUp: 0.8, skull: 0.2, pitch: 0.35, leg: 0.026, fur: 0.005, ears: 0.15, tuck: 0.95 };
/** a rhino-type head's shut mouth: cheeks over the hinge, a soft upper lip, a chin that meets it */
const MOUTH = [on('head', [0.2, -0.2, 0.13], [0.24, 0.2, 0.085], 0.2, 0.1), bar('head', [0.4, -0.17, 0.14], [0.9, -0.17, 0.09], 0.045, 0.05, 0.09), on('head', [0.95, -0.14, 0], [0.08, 0.06, 0.1], 0, 0.06), on('jaw', [0.89, -0.25, 0], [0.1, 0.055, 0.1], 0, 0.05), bar('jaw', [0.3, -0.24, 0.1], [0.85, -0.26, 0.07], 0.07, 0.06, 0.06)];
/** the same for a narrow, long-nosed head (goat, horse): a deep round cheek, a socket the eye sits in, lips along the whole mouth */
const LONG = [on('head', [0.13, -0.21, 0.12], [0.23, 0.2, 0.105], 0.2, 0.1), on('head', [0.34, 0.14, 0.085], [0.16, 0.08, 0.07], -0.2, 0.07), bar('head', [0.4, -0.13, 0.11], [0.92, -0.12, 0.07], 0.045, 0.048, 0.09), bar('jaw', [0.26, -0.2, 0.08], [0.88, -0.2, 0.05], 0.065, 0.052, 0.06), on('jaw', [0.9, -0.18, 0], [0.085, 0.05, 0.075], 0, 0.05)];
export const DAWN: Sheet[] = [
  // ---- The hoofed giants ----
  // Paraceratherium: the giant rhino with no horn, long in the neck and high in the shoulder. One small gentle head a very long way up. (That it had skin like a rhino’s, and its grey, are guesses.)
  //   wants: the one good leaf right at the top · pair: towering and polite · tell: lifts its chin and feels the twig all over with its lip before it takes a leaf
  { ...V, id: 'paraceratherium-indricotherium', len: 7.4, hip: 0.6, shoulder: 0.67, body: 0.37, girth: 0.118, chest: 1.12, neck: 0.33, neckR: 0.066, neckUp: 0.8, skull: 0.175, pitch: 0.3, leg: 0.04, foreleg: 1.05, tail: 0.18, ears: 0.22, earAt: [-0.02, 0.2], tone: '#948877', belly: '#c2b398', mark: '#5a5048', eye: '#3a2618', pattern: 'plain', mood: 'calm', more: {
    meat: [on('s4', [0.15, 0.46, 0], [0.18, 0.1, 0.1], 0, 0.08), on('s6', [0.35, 0.67, 0], [0.12, 0.06, 0.05], -0.15), on('s6', [0.33, 0.6, 0.075], [0.05, 0.13, 0.03], -0.3, 0.06), on('s3', [0.0, 0.59, 0.045], [0.08, 0.05, 0.04], 0.35), on('thighR', [0.035, 0.42, 0.085], [0.07, 0.13, 0.045], 0.25), bar('s8', [0.4, 0.55, 0], [0.55, 0.68, 0], 0.075, 0.05, 0.05)],
    bits: [...MOUTH, on('head', [0.24, 0.2, 0], [0.24, 0.13, 0.15], -0.2, 0.08), dent('head', [0.72, -0.02, 0.28], [0.3, 0.3, 0.11], 0, 0.12), bar('head', [0.88, 0.03, 0], [1.06, -0.15, 0], 0.13, 0.08, 0.08)] } },
  // Uintatherium: six blunt knobs in three pairs, and a pair of long teeth that hang down against a flange of the jaw. Low, long and mossy: a hippo that has collected things on its head.
  //   wants: a wet place and no visitors · pair: knobbly and peaceful · tell: shows you one side of its head, then the other, then forgets why
  { ...V, id: 'uintatherium', len: 3.7, hip: 0.43, shoulder: 0.455, body: 0.42, girth: 0.138, neck: 0.1, neckR: 0.09, neckUp: 0.02, skull: 0.24, pitch: 0.2, leg: 0.045, tail: 0.18, ears: 0.17, earAt: [-0.03, 0.1], eyeAt: [0.36, 0.05], tone: '#6d5c42', belly: '#b7a27c', mark: '#443726', eye: '#3a2618', pattern: 'plain', mood: 'calm', more: {
    meat: [on('s4', [0.17, 0.275, 0], [0.2, 0.1, 0.115]), on('s6', [0.385, 0.435, 0], [0.12, 0.06, 0.06], -0.1), on('s6', [0.37, 0.38, 0.076], [0.05, 0.11, 0.03], -0.3, 0.06), on('s3', [0.0, 0.41, 0.045], [0.08, 0.05, 0.04], 0.3), on('thighR', [0.03, 0.27, 0.1], [0.07, 0.11, 0.045], 0.25)],
    bits: [...MOUTH, bar('head', [0.02, 0.2, 0.12], [-0.05, 0.46, 0.17], 0.085, 0.085, 0.07), bar('head', [0.6, 0.12, 0.11], [0.58, 0.36, 0.13], 0.07, 0.055, 0.07), bar('head', [0.92, 0.08, 0.05], [1.02, 0.2, 0.06], 0.05, 0.038, 0.05), on('jaw', [0.62, -0.35, 0.1], [0.12, 0.14, 0.035], 0.1, 0.06)],
    horns: [{ at: [0.68, -0.08, 0.15], a: -1.62, out: 0.1, l: 0.38, w: 0.05, bend: -0.25, stuff: 4 }] } },
  // Megacerops: all hump, and then a nose like a slingshot. The great hump holds up the head; the fork is bone with skin over it, not horn.
  //   wants: the whole of the bank to itself · pair: thunderous and patient · tell: puts its fork to the ground and leans, slowly, as if it were shoving a door
  { ...V, id: 'megacerops', len: 4.7, hip: 0.43, shoulder: 0.49, body: 0.42, girth: 0.128, chest: 1.12, neck: 0.1, neckR: 0.1, neckUp: -0.2, skull: 0.21, pitch: 0.3, leg: 0.045, tail: 0.15, ears: 0.24, earAt: [-0.04, 0.17], eyeAt: [0.5, 0.05], tone: '#7d4f38', belly: '#b98e6a', mark: '#40291f', eye: '#3a2618', pattern: 'plain', mood: 'calm', more: {
    meat: [on('s4', [0.17, 0.27, 0], [0.18, 0.09, 0.11]), on('s6', [0.34, 0.5, 0], [0.17, 0.1, 0.065], -0.12, 0.06), on('s6', [0.37, 0.42, 0.078], [0.055, 0.13, 0.03], -0.3, 0.06), on('s3', [0.0, 0.41, 0.045], [0.08, 0.05, 0.04], 0.3), on('thighR', [0.03, 0.27, 0.1], [0.07, 0.11, 0.045], 0.25)],
    bits: [...MOUTH, on('head', [0.24, -0.05, 0.19], [0.2, 0.12, 0.09], 0.1, 0.08), bar('head', [0.8, 0.14, 0.05], [0.98, 0.44, 0.17], 0.11, 0.085, 0.08), bar('head', [0.98, 0.44, 0.17], [1.0, 0.52, 0.2], 0.085, 0.08, 0.05)] } },
  // Arsinoitherium: two huge horns side by side, hollow bone all the way up, over a small sleepy face. They are why it looks cross. It is not cross.
  //   wants: a nap in warm mud · pair: armed and sleepy · tell: rests the end of its nose on the bank and lets out a very long breath
  { ...V, id: 'arsinoitherium', len: 3.2, hip: 0.5, shoulder: 0.5, body: 0.4, girth: 0.14, neck: 0.09, neckR: 0.1, neckUp: 0.12, skull: 0.235, pitch: 0.2, leg: 0.05, tail: 0.14, ears: 0.26, earAt: [-0.08, 0.16], eyeAt: [0.36, 0.02], tone: '#5d4e4c', belly: '#8d7b70', mark: '#362b2a', plate: '#a08d72', eye: '#3a2618', pattern: 'plain', mood: 'calm', more: {
    meat: [on('s4', [0.17, 0.32, 0], [0.18, 0.1, 0.12], 0, 0.08), on('s6', [0.35, 0.47, 0], [0.12, 0.06, 0.06], -0.1), on('s6', [0.36, 0.41, 0.08], [0.05, 0.12, 0.03], -0.3, 0.06), on('s3', [0.0, 0.46, 0.045], [0.08, 0.05, 0.04], 0.3), on('thighR', [0.03, 0.32, 0.1], [0.075, 0.12, 0.045], 0.25)],
    bits: [...MOUTH, on('head', [0.68, 0.1, 0], [0.26, 0.14, 0.2], 0.1, 0.08), bar('head', [0.36, 0.18, 0.11], [0.35, 0.3, 0.13], 0.055, 0.035, 0.05)],
    horns: [{ at: [0.66, 0.13, 0.11], a: 1.0, out: 0.17, l: 1.05, w: 0.18, bend: 0.1 }] } },
  // Elasmotherium: shaggy, high in the hump and low in the head, with a broad rough boss on its forehead. No long horn has ever been found, so it does not have one here.
  //   wants: the tufts nobody has trodden on · pair: shaggy and fussy · tell: sweeps its nose along the ground as if it had dropped a coin
  { ...V, id: 'elasmotherium-siberian-unicorn', len: 4.6, coat: 'shaggy', fur: 0.02, hip: 0.47, shoulder: 0.52, body: 0.42, girth: 0.128, chest: 1.12, neck: 0.16, neckR: 0.095, neckUp: -0.12, skull: 0.21, pitch: 1.0, leg: 0.042, tail: 0.16, ears: 0.24, earAt: [-0.02, 0.2], tone: '#a98a58', belly: '#cdb588', mark: '#4b3a2a', plate: '#a5845a', eye: '#3a2618', pattern: 'cape', mood: 'calm', more: {
    meat: [on('s4', [0.17, 0.32, 0], [0.18, 0.09, 0.11], 0, 0.08), on('s6', [0.36, 0.54, 0], [0.15, 0.12, 0.06], -0.2, 0.06), on('s6', [0.36, 0.44, 0.078], [0.055, 0.13, 0.03], -0.3, 0.06), on('s3', [0.0, 0.45, 0.045], [0.08, 0.05, 0.04], 0.3), on('thighR', [0.03, 0.3, 0.1], [0.07, 0.12, 0.045], 0.25)],
    bits: [...MOUTH, on('head', [0.42, 0.18, 0], [0.32, 0.15, 0.2], -0.12, 0.08), on('head', [0.42, 0.26, 0], [0.24, 0.13, 0.165], -0.12, 0.05, 2)] } },
  // Sivatherium: a giraffe built like a moose. Heavy in front, sloping behind, small spikes over the eyes and a great open palm of horn over each ear.
  //   wants: to be looked at · pair: grand and ticklish · tell: flicks one ear, then the other, then its whole neck, at a fly that is not there
  { ...H, id: 'sivatherium', len: 3, hip: 0.6, shoulder: 0.69, body: 0.4, girth: 0.12, chest: 1.18, neck: 0.25, neckR: 0.085, neckUp: 0.95, skull: 0.215, pitch: 0.36, leg: 0.034, foreleg: 1.1, tail: 0.2, ears: 0.34, earAt: [-0.04, 0.06], tone: '#8f4f2c', belly: '#ead9b8', mark: '#3b2418', face: '#c98f5e', plate: '#7d5a40', eye: '#2a1a10', pattern: 'cape', mood: 'proud', more: {
    meat: [on('s4', [0.15, 0.47, 0], [0.17, 0.08, 0.085], 0, 0.08), on('s6', [0.36, 0.69, 0], [0.13, 0.08, 0.055], -0.2, 0.06), on('s6', [0.36, 0.6, 0.07], [0.055, 0.14, 0.03], -0.3, 0.06), bar('s8', [0.42, 0.55, 0], [0.5, 0.74, 0], 0.09, 0.075, 0.06), on('thighR', [0.02, 0.45, 0.06], [0.07, 0.13, 0.045], 0.2)],
    bits: [...LONG, on('head', [0.82, -0.01, 0], [0.19, 0.13, 0.135], -0.1, 0.08), on('head', [0.96, -0.1, 0], [0.07, 0.06, 0.09], 0, 0.05), bar('head', [0.36, 0.2, 0.09], [0.38, 0.4, 0.13], 0.065, 0.042, 0.05, 7), on('head', [0.06, 0.24, 0.1], [0.13, 0.12, 0.09], 0, 0.08), bar('head', [0.05, 0.3, 0.13], [-0.07, 0.54, 0.26], 0.09, 0.09, 0.05, 7), on('head', [-0.1, 0.63, 0.31], [0.14, 0.16, 0.08], 0.2, 0.08, 7), on('head', [-0.18, 0.77, 0.36], [0.28, 0.13, 0.075], 0.35, 0.08, 7)],
    horns: [-1, -0.5, 0, 0.5, 1].map(q => ({ at: [-0.2 + q * 0.2, 0.83 + q * 0.07, 0.37] as P3, a: 1.92 - q * 0.85, out: 0.2, l: 0.24 - Math.abs(q) * 0.05, w: 0.07, stuff: 7 })) } },
  // Macrauchenia: a camel’s neck, a rhino’s three toes and a big soft nose. Pale, long in the leg, dark in the face: the one who has heard something.
  //   wants: to know what that noise was · pair: gangly and watchful · tell: stops in the middle of a step, one foot up, to look back the way it came
  { ...H, id: 'macrauchenia', len: 2.4, head: 'horse', hip: 0.57, shoulder: 0.6, body: 0.41, girth: 0.112, neck: 0.36, neckR: 0.056, neckUp: 1.12, skull: 0.185, pitch: 0.3, leg: 0.032, tail: 0.18, ears: 0.2, earAt: [0.0, 0.16], tone: '#c9b083', belly: '#efe0bd', mark: '#4b3b30', eye: '#2a1a10', pattern: 'cape', mood: 'curious', more: {
    meat: [on('s4', [0.15, 0.42, 0], [0.18, 0.08, 0.085], 0, 0.08), on('s6', [0.37, 0.6, 0], [0.11, 0.05, 0.04], -0.15), on('s6', [0.36, 0.53, 0.06], [0.045, 0.12, 0.025], -0.3, 0.06), on('thighR', [0.02, 0.42, 0.06], [0.07, 0.12, 0.04], 0.2)],
    bits: [...LONG, on('head', [0.84, 0.02, 0], [0.21, 0.17, 0.13], -0.35, 0.08), on('head', [1.0, -0.12, 0], [0.085, 0.13, 0.1], 0.1, 0.07), on('head', [0.55, 0.1, 0], [0.16, 0.07, 0.08], -0.15, 0.07)] } },
  // Chalicotherium: a horse’s head on a gorilla’s slope. Long arms, short legs, and claws folded back under the hand so that they stay sharp. Dark, with a silver back.
  //   wants: the branch just out of reach · pair: mighty and dainty · tell: hooks a branch down and goes on holding it after the leaves are gone
  { ...H, id: 'chalicothere', len: 2.6, head: 'horse', coat: 'shaggy', fur: 0.018, noseHorn: 0.001, hip: 0.5, shoulder: 0.72, body: 0.37, girth: 0.135, chest: 1.1, neck: 0.2, neckR: 0.075, neckUp: 0.62, skull: 0.21, pitch: 0.34, leg: 0.046, foreleg: 0.95, tail: 0.1, ears: 0.21, earAt: [-0.02, 0.21], tone: '#3f3632', belly: '#6d5a4c', mark: '#a59a8c', face: '#75594a', plate: '#c4ad86', eye: '#2a1a10', pattern: 'saddle', mood: 'calm', more: {
    meat: [on('s4', [0.12, 0.38, 0], [0.17, 0.13, 0.12], 0.5, 0.08), on('s6', [0.33, 0.71, 0], [0.11, 0.07, 0.06], 0.15, 0.06), on('s6', [0.35, 0.61, 0.09], [0.06, 0.13, 0.035], -0.2, 0.06), on('thighR', [0.02, 0.36, 0.09], [0.075, 0.12, 0.045], 0.25)],
    bits: [...LONG, on('head', [0.64, 0.1, 0], [0.42, 0.1, 0.13], -0.1, 0.08), on('head', [0.9, 0.0, 0], [0.14, 0.13, 0.13], -0.2, 0.08)],
    spikes: [0.052, 0.072, 0.092].map(z => ({ at: [0.4, 0.026, z] as P3, d: [-1, 0.12, -0.12] as P3, l: 0.075, w: 0.013, curl: [0, 0.35, 0] as P3, bone: 'ftoeR', both: true })) } },
  // Synthetoceras: neat, tawny and small, with two horns over its eyes and one more on its nose that splits in two.
  //   wants: to be on the other side of the hill, quickly · pair: springy and vain · tell: tips its nose up and holds it there, as if it were balancing something on the fork
  { ...H, id: 'synthetoceras', len: 1.9, hip: 0.5, shoulder: 0.49, body: 0.41, girth: 0.1, neck: 0.19, neckR: 0.056, neckUp: 0.72, skull: 0.215, pitch: 0.34, leg: 0.025, tail: 0.08, ears: 0.28, earAt: [-0.04, 0.1], tone: '#c0803f', belly: '#f2e4cc', mark: '#4a2f20', eye: '#2a1a10', pattern: 'saddle', mood: 'cheeky', more: {
    meat: [on('s4', [0.15, 0.375, 0], [0.17, 0.075, 0.075], 0, 0.08), on('s6', [0.37, 0.49, 0], [0.1, 0.045, 0.035], -0.15), on('thighR', [0.02, 0.38, 0.05], [0.065, 0.1, 0.038], 0.2)],
    bits: [...LONG, bar('head', [0.7, 0.08, 0], [0.76, 0.2, 0], 0.085, 0.06, 0.07), bar('head', [0.76, 0.2, 0], [0.92, 0.56, 0], 0.056, 0.05, 0.02, 2)],
    horns: [{ at: [0.24, 0.26, 0.1], a: 1.9, out: 0.5, l: 0.42, w: 0.055, curl: [-0.5, -0.1, -0.45] }, { at: [0.875, 0.46, 0.0], a: 1.15, out: 0.42, l: 0.66, w: 0.072, curl: [-0.12, 0.05, -0.05] }] } },
];
