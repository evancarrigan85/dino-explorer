// The animals of a diorama, drawn in code (Evan, 20 Dec 2026: “you could see the animals like doing that”; his reference, kept in his
// design book under Style E: small animals in a lot of open ground, the only bright colour on them, soft shadows).
//
// The ground of a diorama is a plan seen from straight above. An animal seen from straight above is a sliver, so anything with a
// height is drawn standing up the page: a point `z` metres above the ground is drawn `z × UP` metres further up the screen (mapmakers
// call this a plan oblique view). An animal's place on the ground, its length along the ground and its shadow stay true to the plan.
//
// Since 22 Dec 2026 the animals that walk are drawn afresh in code, mid-stride, from ../creatures (`posed`); what follows holds for any that has no sheet there.
// The animals that walk are cut-outs of the site's own outlines (PhyloPic's, the ones the site's list shows; the page names each
// artist, and says when an outline is a relative's): as the figures of a museum diorama, an outline keeps its own shape, stands on
// its place on the plan at the length the site's list gives, faces the way it walks and throws its own shape as a shadow (`Cut`,
// below). What is seen from straight above or through the water is drawn in code instead: a body is a line of beads from the tail's
// tip to the snout, each bead with a height, a depth and a width, all as shares of the animal's own length. Those shapes are broad
// kinds (a fish, a floating crocodile relative, a gliding pterosaur), not portraits, and an outline not yet loaded is drawn that way
// too. The colours are chosen for the picture and no fossil here keeps one: the page says both.
// Nothing here uses chance: a pose is a function of the animal, where it is and the clock.
import { solidBody, solidShade, solidShadeOf } from './bodies';
import { along, sunk } from './serpent';
import { croc } from './crocs';
import { drawnAs, drawAt, reach, strideOf } from '../creatures';
import { hash } from './scene';
import { SUN, vn } from './lands';
import { flier, type FlyLook } from './flight';

export const UP = 0.8;            // how far up the page a metre of height is drawn, as a share of a metre along the ground
export const ACCENT = '#f2542d';  // the one bright colour: only ever on an animal
const SAIL = '#b9683f', INK = 'rgba(30,30,36,.82)', SHADOW = 'rgba(20,24,46,.2)', UNDER = 'rgba(140,192,208,.74)';

type Bead = [u: number, z: number, r: number, w?: number];   // along the body (−0.5 the tail's tip, 0.5 the snout), height of its middle, half its depth, half its width
export interface Plan {
  kind: 'walk' | 'wade' | 'float' | 'swim' | 'fly' | 'shell' | 'snake' | 'stand' | 'person';
  form?: 'leaf' | 'spindle' | 'bush' | 'mop' | 'cone' | 'sponge' | 'coil' | 'jelly' | 'heap' | 'millipede';   // what stands or lies in one place (see `standing`)
  spine: Bead[];
  legs?: [u: number, w: number][];        // a pair of legs: where along the body, how far out from its middle line
  sail?: [u: number, h: number][];        // a sail along the back: its height above the back
  wing?: [u: number, v: number][];        // one wing's outline, from the shoulder round the tip to the hip (v: out from the body)
  mark: [u0: number, u1: number, where: 'body' | 'top'];   // where the bright colour goes
  tone: string;
  fish?: { head: number; plates?: boolean; fins: [u: number, l: number, back: number][]; jaw?: boolean; shrimp?: boolean; long?: boolean; dorsal?: number; coat?: 'mottle' | 'plain' | 'shell' | 'ribs' | 'rings' | 'scales';
    // the parts some animals have besides: two jointed arms in front; a trunk with a claw; eyes on stalks, or five of them; long horns or spines in pairs [where, how long, how far back]; feelers; a saw; a whale's tail; a spike of a tail
    arms?: number; trunk?: number; stalks?: boolean; five?: boolean; horns?: number[][]; feelers?: number; saw?: number; fluke?: number; spike?: number };   // drawn whole, from above (see `fishBody`): how far back its head goes, armour plates, its side fins
  fly?: FlyLook;                          // what flies, painted (flight.ts)
  sway: number;                           // how far the tail swings, as a share of the length
}

// The broad kinds. A scene's animal names one (`plan`), else its zone picks one.
export const PLANS: Record<string, Plan> = {
  // a big two-legged meat-eater: the body level over the hips, the tail held off the ground
  theropod: { kind: 'walk', tone: '#7b6c52', sway: 0.035, mark: [0.385, 0.5, 'body'], legs: [[0.0, 0.05]],
    spine: [[-0.5, 0.25, 0.004], [-0.34, 0.255, 0.016, 0.012], [-0.16, 0.265, 0.042, 0.03], [0.0, 0.275, 0.07, 0.05], [0.13, 0.28, 0.074, 0.054], [0.25, 0.3, 0.046, 0.034], [0.33, 0.335, 0.034, 0.026], [0.4, 0.345, 0.046, 0.03], [0.5, 0.33, 0.02, 0.014]] },
  // a slender, long-legged one
  runner: { kind: 'walk', tone: '#8a7a5c', sway: 0.04, mark: [0.4, 0.5, 'body'], legs: [[0.0, 0.04]],
    spine: [[-0.5, 0.29, 0.003], [-0.32, 0.295, 0.011, 0.009], [-0.14, 0.3, 0.03, 0.022], [0.0, 0.31, 0.05, 0.036], [0.13, 0.315, 0.05, 0.036], [0.25, 0.335, 0.03, 0.022], [0.35, 0.37, 0.022, 0.018], [0.42, 0.375, 0.03, 0.02], [0.5, 0.36, 0.013, 0.01]] },
  // a sturdy, short-necked mammal on four legs, its head carried low
  beast: { kind: 'walk', tone: '#7a6a50', sway: 0.01, mark: [0, 0, 'body'], legs: [[-0.24, 0.05], [0.2, 0.05]],
    spine: [[-0.5, 0.2, 0.006, 0.005], [-0.42, 0.27, 0.05, 0.04], [-0.26, 0.29, 0.092, 0.07], [0.0, 0.29, 0.1, 0.078], [0.18, 0.29, 0.088, 0.066], [0.3, 0.28, 0.06, 0.046], [0.42, 0.22, 0.042, 0.034], [0.5, 0.18, 0.022, 0.018]] },
  // a long-necked plant-eater on four legs, the neck held a little above level
  sauropod: { kind: 'walk', tone: '#7d7866', sway: 0.03, mark: [0.2, 0.47, 'top'], legs: [[0.0, 0.05], [0.185, 0.045]],
    spine: [[-0.5, 0.07, 0.003], [-0.33, 0.13, 0.011, 0.009], [-0.15, 0.185, 0.034, 0.026], [0.0, 0.21, 0.062, 0.052], [0.11, 0.212, 0.066, 0.056], [0.2, 0.215, 0.05, 0.04], [0.3, 0.25, 0.026, 0.02], [0.4, 0.29, 0.019, 0.015], [0.465, 0.31, 0.02, 0.014], [0.5, 0.305, 0.012, 0.009]] },
  // a long, low hunter with a sail along its back and a deep tail, wading
  spinosaur: { kind: 'wade', tone: '#6c7461', sway: 0.05, mark: [-0.1, 0.2, 'top'], legs: [[-0.08, 0.04]],
    spine: [[-0.5, 0.035, 0.006, 0.003], [-0.38, 0.06, 0.032, 0.007], [-0.23, 0.09, 0.04, 0.014], [-0.08, 0.11, 0.046, 0.036], [0.06, 0.115, 0.05, 0.04], [0.18, 0.12, 0.04, 0.032], [0.28, 0.138, 0.026, 0.02], [0.36, 0.148, 0.023, 0.016], [0.5, 0.13, 0.01, 0.007]],
    sail: [[-0.14, 0], [-0.07, 0.066], [0.02, 0.098], [0.1, 0.098], [0.17, 0.06], [0.225, 0]] },
  // a long-snouted relative of crocodiles, afloat: seen from above, only its back out of the water
  croc: { kind: 'float', tone: '#56604c', sway: 0.06, mark: [0.3, 0.34, 'body'],
    spine: [[-0.5, 0, 0, 0.004], [-0.3, 0, 0, 0.02], [-0.1, 0, 0, 0.046], [0.05, 0, 0, 0.056], [0.18, 0, 0, 0.046], [0.26, 0, 0, 0.03], [0.32, 0, 0, 0.027], [0.5, 0, 0, 0.011]] },
  // fish, seen through the water
  sawfish: { kind: 'swim', tone: UNDER, sway: 0.05, mark: [0, 0, 'body'],
    spine: [[-0.5, 0, 0, 0.012], [-0.43, 0, 0, 0.05], [-0.37, 0, 0, 0.014], [-0.16, 0, 0, 0.032], [0.0, 0, 0, 0.1], [0.09, 0, 0, 0.112], [0.19, 0, 0, 0.05], [0.24, 0, 0, 0.022], [0.5, 0, 0, 0.016]] },
  'fish-stout': { kind: 'swim', tone: UNDER, sway: 0.06, mark: [0, 0, 'body'],
    spine: [[-0.5, 0, 0, 0.05], [-0.43, 0, 0, 0.074], [-0.36, 0, 0, 0.036], [-0.1, 0, 0, 0.09], [0.15, 0, 0, 0.1], [0.35, 0, 0, 0.075], [0.5, 0, 0, 0.022]] },
  // fish of clear water, seen from above with their own markings
  armoured: { kind: 'swim', tone: '#8a6f4e', sway: 0.07, mark: [0, 0, 'body'], fish: { head: 0.06, plates: true, fins: [[0.1, 0.15, 0.7], [-0.14, 0.07, 0.6]] },
    spine: [[-0.5, 0, 0, 0.006], [-0.3, 0, 0, 0.03], [-0.1, 0, 0, 0.075], [0.08, 0, 0, 0.13], [0.26, 0, 0, 0.135], [0.4, 0, 0, 0.1], [0.5, 0, 0, 0.045]] },
  whiptail: { kind: 'swim', tone: '#7d8464', sway: 0.12, mark: [0, 0, 'body'], fish: { head: 0.2, plates: true, fins: [[0.18, 0.2, 0.75], [-0.02, 0.09, 0.7]] },
    spine: [[-0.5, 0, 0, 0.003], [-0.3, 0, 0, 0.014], [-0.05, 0, 0, 0.05], [0.16, 0, 0, 0.1], [0.32, 0, 0, 0.1], [0.44, 0, 0, 0.07], [0.5, 0, 0, 0.035]] },
  'lobe-fin': { kind: 'swim', tone: '#5c6650', sway: 0.07, mark: [0, 0, 'body'], fish: { head: 0.24, jaw: true, fins: [[0.2, 0.12, 0.9], [-0.16, 0.08, 0.9], [-0.3, 0.06, 0.9]] },
    spine: [[-0.5, 0, 0, 0.01], [-0.36, 0, 0, 0.035], [-0.1, 0, 0, 0.07], [0.12, 0, 0, 0.082], [0.3, 0, 0, 0.078], [0.42, 0, 0, 0.058], [0.5, 0, 0, 0.03]] },
  'slim-fish': { kind: 'swim', tone: '#9fb3b0', sway: 0.08, mark: [0, 0, 'body'], fish: { head: 0.32, fins: [[0.26, 0.07, 0.8], [-0.1, 0.04, 0.8]] },
    spine: [[-0.5, 0, 0, 0.005], [-0.3, 0, 0, 0.025], [0.0, 0, 0, 0.05], [0.25, 0, 0, 0.055], [0.42, 0, 0, 0.042], [0.5, 0, 0, 0.018]] },
  // the big swimmers of the open sea, from above
  mosasaur: { kind: 'swim', tone: '#4c5a58', sway: 0.1, mark: [0, 0, 'body'], fish: { head: 0.27, coat: 'mottle', long: true, fins: [[0.17, 0.13, 0.85], [-0.12, 0.1, 0.9]] },
    spine: [[-0.5, 0, 0, 0.004], [-0.42, 0, 0, 0.014], [-0.33, 0, 0, 0.018], [-0.2, 0, 0, 0.03], [-0.05, 0, 0, 0.052], [0.08, 0, 0, 0.062], [0.19, 0, 0, 0.052], [0.27, 0, 0, 0.036], [0.33, 0, 0, 0.041], [0.41, 0, 0, 0.026], [0.47, 0, 0, 0.016], [0.5, 0, 0, 0.007]] },
  plesiosaur: { kind: 'swim', tone: '#5f6a62', sway: 0.03, mark: [0, 0, 'body'], fish: { head: 0.3, coat: 'plain', long: true, fins: [[0.12, 0.25, 0.62], [-0.2, 0.23, 0.72]] },
    spine: [[-0.5, 0, 0, 0.006], [-0.38, 0, 0, 0.028], [-0.24, 0, 0, 0.08], [-0.06, 0, 0, 0.112], [0.1, 0, 0, 0.098], [0.2, 0, 0, 0.05], [0.27, 0, 0, 0.034], [0.32, 0, 0, 0.04], [0.4, 0, 0, 0.02], [0.5, 0, 0, 0.008]] },
  shark: { kind: 'swim', tone: '#667480', sway: 0.09, mark: [0, 0, 'body'], fish: { head: 0.25, coat: 'plain', dorsal: 0.04, fins: [[0.16, 0.2, 0.74], [-0.2, 0.07, 0.8]] },
    spine: [[-0.5, 0, 0, 0.006], [-0.4, 0, 0, 0.016], [-0.3, 0, 0, 0.022], [-0.12, 0, 0, 0.055], [0.08, 0, 0, 0.08], [0.25, 0, 0, 0.074], [0.38, 0, 0, 0.052], [0.46, 0, 0, 0.028], [0.5, 0, 0, 0.01]] },
  'big-fish': { kind: 'swim', tone: '#6d8791', sway: 0.08, mark: [0, 0, 'body'], fish: { head: 0.33, coat: 'plain', dorsal: -0.2, fins: [[0.28, 0.1, 0.8], [-0.12, 0.05, 0.8]] },
    spine: [[-0.5, 0, 0, 0.008], [-0.42, 0, 0, 0.014], [-0.2, 0, 0, 0.036], [0.05, 0, 0, 0.05], [0.28, 0, 0, 0.052], [0.4, 0, 0, 0.042], [0.47, 0, 0, 0.03], [0.5, 0, 0, 0.018]] },
  'sea-turtle': { kind: 'swim', tone: '#6f6a48', sway: 0.01, mark: [0, 0, 'body'], fish: { head: 0.27, coat: 'shell', fins: [[0.2, 0.42, 0.6], [-0.26, 0.17, 0.86]] },
    spine: [[-0.5, 0, 0, 0.012], [-0.4, 0, 0, 0.08], [-0.25, 0, 0, 0.2], [-0.02, 0, 0, 0.27], [0.16, 0, 0, 0.23], [0.25, 0, 0, 0.13], [0.3, 0, 0, 0.066], [0.4, 0, 0, 0.07], [0.5, 0, 0, 0.022]] },
  diver: { kind: 'swim', tone: '#4d5156', sway: 0.02, mark: [0, 0, 'body'], fish: { head: 0.24, coat: 'plain', long: true, fins: [[-0.3, 0.17, 0.96]] },
    spine: [[-0.5, 0, 0, 0.012], [-0.38, 0, 0, 0.06], [-0.2, 0, 0, 0.1], [0.0, 0, 0, 0.09], [0.12, 0, 0, 0.045], [0.24, 0, 0, 0.022], [0.32, 0, 0, 0.026], [0.38, 0, 0, 0.014], [0.5, 0, 0, 0.005]] },
  seabird: { kind: 'fly', tone: '#f2efe4', sway: 0, mark: [0, 0, 'body'], fly: { wing: 'feather', tone: '#cfc8b6', tip: '#3c3a3c', neck: 0.03, head: 0.03, beak: 0.05, beakC: '#d98f3a', tail: 0.12, tailW: 0.35, broad: 0.85, glide: 0.45 },
    spine: [[-0.24, 0, 0, 0.05], [-0.14, 0, 0, 0.03], [0.0, 0, 0, 0.05], [0.12, 0, 0, 0.035], [0.2, 0, 0, 0.028], [0.3, 0, 0, 0.005]], wing: [[0.12, 0.03], [0.17, 0.22], [0.02, 0.5], [-0.05, 0.24], [-0.06, 0.04]] },
  // whales and other big swimmers, from above
  whale: { kind: 'swim', tone: '#56636a', sway: 0.035, mark: [0, 0, 'body'], fish: { head: 0.34, coat: 'mottle', long: true, fluke: 0.085, fins: [[0.27, 0.08, 0.8]] },
    spine: [[-0.5, 0, 0, 0.006], [-0.4, 0, 0, 0.014], [-0.2, 0, 0, 0.03], [0.05, 0, 0, 0.042], [0.22, 0, 0, 0.044], [0.32, 0, 0, 0.034], [0.38, 0, 0, 0.03], [0.44, 0, 0, 0.02], [0.5, 0, 0, 0.007]] },
  'small-whale': { kind: 'swim', tone: '#6a767a', sway: 0.04, mark: [0, 0, 'body'], fish: { head: 0.28, coat: 'plain', long: true, fluke: 0.11, fins: [[0.19, 0.12, 0.8]] },
    spine: [[-0.5, 0, 0, 0.008], [-0.38, 0, 0, 0.026], [-0.18, 0, 0, 0.066], [0.05, 0, 0, 0.084], [0.2, 0, 0, 0.076], [0.28, 0, 0, 0.056], [0.34, 0, 0, 0.05], [0.42, 0, 0, 0.032], [0.5, 0, 0, 0.012]] },
  seacow: { kind: 'swim', tone: '#7a7468', sway: 0.03, mark: [0, 0, 'body'], fish: { head: 0.32, coat: 'plain', fluke: 0.12, fins: [[0.22, 0.13, 0.85], [-0.2, 0.07, 0.9]] },
    spine: [[-0.5, 0, 0, 0.012], [-0.36, 0, 0, 0.05], [-0.14, 0, 0, 0.12], [0.08, 0, 0, 0.13], [0.24, 0, 0, 0.095], [0.34, 0, 0, 0.06], [0.44, 0, 0, 0.052], [0.5, 0, 0, 0.03]] },
  sawray: { kind: 'swim', tone: '#8d8560', sway: 0.05, mark: [0, 0, 'body'], fish: { head: 0.16, coat: 'plain', dorsal: -0.2, saw: 0.24, fins: [[0.08, 0.15, 0.6], [-0.14, 0.07, 0.8]] },
    spine: [[-0.5, 0, 0, 0.008], [-0.4, 0, 0, 0.022], [-0.2, 0, 0, 0.05], [0.0, 0, 0, 0.085], [0.12, 0, 0, 0.088], [0.2, 0, 0, 0.066], [0.26, 0, 0, 0.034], [0.3, 0, 0, 0.018], [0.5, 0, 0, 0.012]] },
  catfish: { kind: 'swim', tone: '#7b7a62', sway: 0.09, mark: [0, 0, 'body'], fish: { head: 0.24, coat: 'mottle', dorsal: 0.12, feelers: 0.24, fins: [[0.2, 0.13, 0.8], [-0.12, 0.05, 0.8]] },
    spine: [[-0.5, 0, 0, 0.008], [-0.38, 0, 0, 0.02], [-0.1, 0, 0, 0.055], [0.15, 0, 0, 0.08], [0.34, 0, 0, 0.086], [0.45, 0, 0, 0.066], [0.5, 0, 0, 0.03]] },
  'snout-fish': { kind: 'swim', tone: '#8fa39c', sway: 0.07, mark: [0, 0, 'body'], fish: { head: 0.24, coat: 'scales', long: true, fins: [[0.18, 0.07, 0.8], [-0.24, 0.05, 0.8]] },
    spine: [[-0.5, 0, 0, 0.01], [-0.36, 0, 0, 0.028], [-0.1, 0, 0, 0.044], [0.14, 0, 0, 0.046], [0.27, 0, 0, 0.036], [0.35, 0, 0, 0.018], [0.5, 0, 0, 0.004]] },
  'big-amphibian': { kind: 'swim', tone: '#6c6a4c', sway: 0.12, mark: [0, 0, 'body'], fish: { head: 0.26, coat: 'mottle', fins: [[0.16, 0.12, 0.7], [-0.14, 0.12, 0.8]] },
    spine: [[-0.5, 0, 0, 0.004], [-0.3, 0, 0, 0.026], [-0.12, 0, 0, 0.07], [0.08, 0, 0, 0.092], [0.22, 0, 0, 0.082], [0.32, 0, 0, 0.1], [0.42, 0, 0, 0.08], [0.5, 0, 0, 0.04]] },
  horseshoe: { kind: 'swim', tone: '#7c6a48', sway: 0.02, mark: [0, 0, 'body'], fish: { head: 0.1, coat: 'plain', spike: 0.36, fins: [] },
    spine: [[-0.16, 0, 0, 0.05], [-0.08, 0, 0, 0.13], [0.04, 0, 0, 0.17], [0.12, 0, 0, 0.23], [0.3, 0, 0, 0.24], [0.42, 0, 0, 0.19], [0.5, 0, 0, 0.08]] },
  // animals of the Cambrian sea floor, from above
  anomalocaris: { kind: 'swim', tone: '#a0563c', sway: 0.03, mark: [0, 0, 'body'], fish: { head: 0.24, coat: 'rings', arms: 0.26, stalks: true, fins: [[0.2, 0.1, 0.9], [0.13, 0.13, 0.95], [0.06, 0.145, 1], [-0.01, 0.145, 1.02], [-0.08, 0.135, 1.05], [-0.15, 0.115, 1.1], [-0.22, 0.09, 1.15], [-0.36, 0.11, 1.35], [-0.42, 0.1, 1.5]] },
    spine: [[-0.5, 0, 0, 0.012], [-0.4, 0, 0, 0.03], [-0.2, 0, 0, 0.055], [0.0, 0, 0, 0.075], [0.16, 0, 0, 0.078], [0.26, 0, 0, 0.07], [0.34, 0, 0, 0.05], [0.38, 0, 0, 0.025]] },
  opabinia: { kind: 'swim', tone: '#8a7a54', sway: 0.04, mark: [0, 0, 'body'], fish: { head: 0.2, coat: 'rings', trunk: 0.26, five: true, fins: [[0.14, 0.09, 0.9], [0.07, 0.1, 0.95], [0, 0.1, 1], [-0.07, 0.095, 1.05], [-0.14, 0.08, 1.1], [-0.3, 0.12, 1.4], [-0.36, 0.11, 1.5]] },
    spine: [[-0.45, 0, 0, 0.015], [-0.3, 0, 0, 0.04], [-0.1, 0, 0, 0.07], [0.08, 0, 0, 0.075], [0.18, 0, 0, 0.066], [0.27, 0, 0, 0.04], [0.3, 0, 0, 0.02]] },
  marrella: { kind: 'swim', tone: '#6f5f86', sway: 0.02, mark: [0, 0, 'body'], fish: { head: 0.26, coat: 'rings', feelers: 0.4, horns: [[0.34, 0.62, 1.55], [0.24, 0.5, 1.75]], fins: [[0.14, 0.14, 0.9], [0.02, 0.13, 1], [-0.1, 0.1, 1.1]] },
    spine: [[-0.42, 0, 0, 0.008], [-0.2, 0, 0, 0.03], [0.05, 0, 0, 0.055], [0.22, 0, 0, 0.07], [0.34, 0, 0, 0.075], [0.42, 0, 0, 0.03]] },
  hallucigenia: { kind: 'swim', tone: '#8d8a72', sway: 0.05, mark: [0, 0, 'body'], fish: { head: 0.34, coat: 'plain', horns: [[0.18, 0.24, 1.2], [0.08, 0.27, 1.15], [-0.02, 0.27, 1.1], [-0.12, 0.26, 1.05], [-0.22, 0.24, 1.0], [-0.31, 0.2, 0.95]], fins: [] },
    spine: [[-0.45, 0, 0, 0.012], [-0.3, 0, 0, 0.026], [0, 0, 0, 0.03], [0.22, 0, 0, 0.024], [0.36, 0, 0, 0.03], [0.5, 0, 0, 0.014]] },
  wiwaxia: { kind: 'swim', tone: '#7f8f8a', sway: 0.01, mark: [0, 0, 'body'], fish: { head: 0.4, coat: 'scales', horns: [[0.2, 0.3, 1.1], [0.05, 0.36, 1.05], [-0.1, 0.36, 1.05], [-0.25, 0.3, 1.15]], fins: [] },
    spine: [[-0.5, 0, 0, 0.1], [-0.35, 0, 0, 0.23], [0, 0, 0, 0.3], [0.3, 0, 0, 0.24], [0.5, 0, 0, 0.08]] },
  pikaia: { kind: 'swim', tone: '#a89a8c', sway: 0.13, mark: [0, 0, 'body'], fish: { head: 0.44, coat: 'rings', feelers: 0.06, fins: [] },
    spine: [[-0.5, 0, 0, 0.008], [-0.3, 0, 0, 0.05], [0, 0, 0, 0.062], [0.3, 0, 0, 0.045], [0.46, 0, 0, 0.018], [0.5, 0, 0, 0.01]] },
  worm: { kind: 'swim', tone: '#a8695a', sway: 0.14, mark: [0, 0, 'body'], fish: { head: 0.42, coat: 'rings', fins: [] },
    spine: [[-0.5, 0, 0, 0.03], [-0.2, 0, 0, 0.06], [0.15, 0, 0, 0.062], [0.34, 0, 0, 0.05], [0.44, 0, 0, 0.066], [0.5, 0, 0, 0.03]] },
  trilobite: { kind: 'swim', tone: '#6b6156', sway: 0.01, mark: [0, 0, 'body'], fish: { head: 0.2, coat: 'ribs', feelers: 0.3, fins: [] },
    spine: [[-0.48, 0, 0, 0.1], [-0.38, 0, 0, 0.19], [-0.1, 0, 0, 0.25], [0.18, 0, 0, 0.28], [0.34, 0, 0, 0.28], [0.44, 0, 0, 0.2], [0.5, 0, 0, 0.07]] },
  // what stands or lies in one place
  leaf: { kind: 'stand', form: 'leaf', tone: '#8d8a78', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.1], [0.5, 0.5, 0, 0.1]] },
  spindle: { kind: 'stand', form: 'spindle', tone: '#9a8f7a', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.1], [0.5, 0, 0, 0.1]] },
  bush: { kind: 'stand', form: 'bush', tone: '#93887c', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.3], [0.5, 0.4, 0, 0.3]] },
  mop: { kind: 'stand', form: 'mop', tone: '#8a8f86', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.1], [0.5, 0.4, 0, 0.1]] },
  cone: { kind: 'stand', form: 'cone', tone: '#a39a88', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.1], [0.5, 0.4, 0, 0.1]] },
  sponge: { kind: 'stand', form: 'sponge', tone: '#b08a5c', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.2], [0.5, 0.4, 0, 0.2]] },
  coil: { kind: 'stand', form: 'coil', tone: '#c9b48c', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.4], [0.5, 0, 0, 0.4]] },
  jelly: { kind: 'swim', form: 'jelly', tone: '#dfe9ee', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.5], [0.5, 0, 0, 0.5]] },
  heap: { kind: 'stand', form: 'heap', tone: '#c9bfa4', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.4], [0.5, 0, 0, 0.4]] },   // (drawn by the ground itself: terrain.ts, `cones`)
  millipede: { kind: 'walk', form: 'millipede', tone: '#7d3f2c', sway: 0, mark: [0, 0, 'body'], legs: [], spine: [[-0.5, 0, 0, 0.13], [0.5, 0, 0, 0.13]] },   // a giant millipede: Arthropleura
  person: { kind: 'person', tone: '#7a5236', sway: 0, mark: [0, 0, 'body'], spine: [[-0.18, 0.5, 0.1, 0.1], [0.18, 0.5, 0.1, 0.1]] },
  shrimp: { kind: 'swim', tone: '#b98468', sway: 0.03, mark: [0, 0, 'body'], fish: { head: 0.0, shrimp: true, fins: [] },
    spine: [[-0.5, 0, 0, 0.012], [-0.38, 0, 0, 0.03], [-0.15, 0, 0, 0.055], [0.0, 0, 0, 0.075], [0.12, 0, 0, 0.11], [0.32, 0, 0, 0.1], [0.45, 0, 0, 0.05], [0.5, 0, 0, 0.015]] },
  'fish-eel': { kind: 'swim', tone: UNDER, sway: 0.09, mark: [0, 0, 'body'],
    spine: [[-0.5, 0, 0, 0.006], [-0.3, 0, 0, 0.04], [0.0, 0, 0, 0.07], [0.3, 0, 0, 0.07], [0.45, 0, 0, 0.05], [0.5, 0, 0, 0.02]] },
  'fish-slender': { kind: 'swim', tone: UNDER, sway: 0.07, mark: [0, 0, 'body'],
    spine: [[-0.5, 0, 0, 0.03], [-0.44, 0, 0, 0.046], [-0.38, 0, 0, 0.02], [0.0, 0, 0, 0.05], [0.25, 0, 0, 0.045], [0.33, 0, 0, 0.02], [0.5, 0, 0, 0.01]] },
  // a snake, from above: its body follows its own curves (see `snake`)
  snake: { kind: 'snake', tone: '#6f6a3c', sway: 0, mark: [0, 0, 'body'], spine: [[-0.5, 0, 0, 0.004], [0, 0, 0, 0.022], [0.5, 0, 0, 0.012]] },
  // a turtle on the sand: its shell from above
  turtle: { kind: 'shell', tone: '#6d6a50', sway: 0, mark: [0, 0, 'body'],
    spine: [[-0.5, 0.05, 0.03, 0.08], [-0.3, 0.08, 0.07, 0.3], [0.0, 0.1, 0.09, 0.38], [0.28, 0.08, 0.07, 0.3], [0.4, 0.05, 0.04, 0.12], [0.5, 0.05, 0.03, 0.06]] },
  // a pterosaur gliding: `len` is its wingspan, and it is seen from above
  pterosaur: { kind: 'fly', tone: '#efe7d2', sway: 0, mark: [0.2, 0.31, 'body'], fly: { wing: 'skin', tone: '#b58d62', tip: '#6d4a35', neck: 0.09, head: 0.024, beak: 0.13, beakC: '#e0b45e', crest: 0.05, crestC: '#c8642e', glide: 0.62 },
    spine: [[-0.2, 0, 0, 0.008], [-0.1, 0, 0, 0.03], [0.05, 0, 0, 0.036], [0.14, 0, 0, 0.018], [0.22, 0, 0, 0.03], [0.42, 0, 0, 0.006]],
    wing: [[0.1, 0.03], [0.16, 0.24], [-0.02, 0.5], [-0.06, 0.22], [-0.14, 0.03]] },
};
let SHEET: HTMLCanvasElement | null = null;
const BY_ZONE: Record<string, string> = { bank: 'theropod', edge: 'spinosaur', water: 'fish-slender', sand: 'turtle', air: 'pterosaur' };
// each flier's own look, from its kind of wing; those with no bones to say otherwise keep to the plain pterosaur or seabird above
const bird = (fly: Partial<FlyLook>): Plan => ({ ...PLANS.seabird, fly: { ...PLANS.seabird.fly!, ...fly } }), ptero = (fly: Partial<FlyLook>): Plan => ({ ...PLANS.pterosaur, fly: { ...PLANS.pterosaur.fly!, ...fly } });
Object.assign(PLANS, {
  teratorn: bird({ tone: '#3f3732', tip: '#1d1a1b', face: '#c98a70', nape: '#d8cdbb', beakC: '#d9c7a0', hook: true, slots: 5, broad: 1.45, tail: 0.11, tailW: 0.45, body: 1.15, neck: 0.03, head: 0.026, beak: 0.035, glide: 0.86 }),
  eagle: bird({ tone: '#6e4c2c', tip: '#2f2118', face: '#a9793c', nape: '#c9974a', beakC: '#3a332c', hook: true, slots: 5, broad: 1.3, tail: 0.15, tailW: 0.34, body: 1.05, head: 0.027, beak: 0.026, glide: 0.8 }),
  pelican: bird({ tone: '#d9d2c2', tip: '#35322f', face: '#ece6d8', beakC: '#dba04a', pouch: true, beak: 0.16, neck: 0.05, head: 0.03, broad: 1.25, slots: 3, tail: 0.07, body: 1.35, glide: 0.6 }),
  booby: bird({ tone: '#e4dfd0', tip: '#3d3230', face: '#efe9da', nape: '#e4dfd0', beakC: '#c9a05a', beak: 0.07, broad: 0.86, tail: 0.13, tailW: 0.2, body: 1.05, glide: 0.62 }),
  tern: bird({ tone: '#d5d6d2', tip: '#4a4c54', face: '#35333a', beakC: '#c9a24a', beak: 0.075, broad: 0.72, tail: 0.12, tailW: 0.24, legs: 0.05, glide: 0.35 }),
  plumes: bird({ tone: '#5b6470', tip: '#23262e', face: '#3a3f4a', nape: '#8a8f98', beakC: '#2e2a28', beak: 0.05, broad: 1.02, tail: 0.44, tailW: 0.05, slots: 2, body: 1.2, head: 0.034, glide: 0.35 }),
  hummer: bird({ tone: '#3f7f6a', tip: '#2a3b3e', face: '#2f6a5c', beakC: '#2b2622', beak: 0.2, broad: 0.8, tail: 0.18, tailW: 0.3, body: 1.7, head: 0.05, glide: 0 }),
  bat: ptero({ wing: 'bat', tone: '#7a5c4a', tip: '#3c2b26', neck: 0.03, head: 0.045, beak: 0.012, beakC: '#5a4238', crest: 0, body: 1.5, glide: 0.1 }),
  insect: ptero({ wing: 'insect', tone: '#c9b487', tip: '#5a3a24', neck: 0.02, head: 0.02, body: 0.9, glide: 0 }),
  pteranodon: ptero({ tone: '#a7927a', tip: '#5b4a46', crest: 0.13, crestC: '#c65a35', beak: 0.15, beakC: '#d9bd7a', neck: 0.05, glide: 0.8 }),
  azhdarchid: ptero({ tone: '#b89468', tip: '#5e4636', neck: 0.17, beak: 0.17, crest: 0.03, body: 1.1, legs: 0.08, glide: 0.75 }),
  rhamph: ptero({ tone: '#8e7a62', tip: '#4d3b34', vane: true, tail: 0.3, crest: 0, neck: 0.03, beak: 0.07, crestC: '#c8743a', glide: 0.4 }),
  pterodactyl: ptero({ tone: '#a98a5e', tip: '#5b4230', neck: 0.08, beak: 0.1, crest: 0.03, glide: 0.4 }),
} satisfies Record<string, Plan>);
export const planOf = (c: { plan?: string; zone: string }): Plan => PLANS[c.plan || ''] || PLANS[BY_ZONE[c.zone]] || PLANS.theropod;

// a colour made a little lighter (k > 0) or darker (k < 0)
const shade = (hex: string, k: number) => { if (hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };

// the spine, with more points between its beads (Catmull–Rom), each [u, z, r, w]
const fine = (sp: Bead[], per: number) => { const n = sp.length, out: number[][] = [], at = (i: number) => sp[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t, q: number[] = [];
      for (let d = 0; d < 4; d++) { const a = p0[d] ?? p0[2], b = p1[d] ?? p1[2], c = p2[d] ?? p2[2], e = p3[d] ?? p3[2]; q.push(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t2 + (3 * b - a - 3 * c + e) * t3)); }
      q[2] = Math.max(0, q[2]); q[3] = Math.max(0.002, q[3]); out.push(q); } }
  const l = sp[n - 1]; out.push([l[0], l[1], l[2], l[3] ?? l[2]]); return out; };
const FINE = new Map<Plan, number[][]>();
// (an animal that stands is drawn a little deeper and wider than its bones alone would make it: flesh, and so it reads when small)
const beads = (p: Plan) => { let f = FINE.get(p); if (!f) { f = fine(p.spine, 4); if (p.kind === 'walk' || p.kind === 'wade') for (const b of f) { b[2] *= 1.4; b[3] *= 1.25; } FINE.set(p, f); } return f; };

// ── The cut-outs ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// An outline is made ready once: its ink's box is measured (the animal's length is the box's width; the feet stand on its lowest row),
// then it is filled with the animal's tone, lighter along the back, with short strokes of a lighter and a darker tone, and a line of
// the one bright colour along the top of the head, neck and shoulders, fading out along the back. The outlines all face left; one that walks to the
// right is turned over.
export interface Cut { w: number; h: number; x0: number; x1: number; y0: number; y1: number; body: HTMLCanvasElement; dark: HTMLCanvasElement; legs: Leg[]; trunk: [HTMLCanvasElement, HTMLCanvasElement] | null; posed: [HTMLCanvasElement, HTMLCanvasElement] }
// one leg of an outline: its own picture (body tone and dark), and the joint it swings from
export interface Leg { px: number; py: number; body: HTMLCanvasElement; dark: HTMLCanvasElement }
const CUTS = new Map<string, Cut>(), WADE = 0.15;   // (how much of a wader's height is under the water)
export const stands = (p: Plan) => p.kind === 'walk' || p.kind === 'wade';
// An animal with a drawn body (creatures/) is not a cut-out at all: each moment it is drawn afresh, joints and all, mid-stride or standing in its own
// way (Evan, 22 Dec 2026: “It can't be like a cardboard cutout floating around”). It is handed on as a picture facing left, as the outlines are.
// Finished poses are kept and shared, so a herd costs little: 24 to a stride, and a quiet six seconds of standing, there and back, each animal at its own
// place in it. The least lately used go first once they fill about 16 million pixels. One seen large is drawn afresh.
// While the clock runs, new poses may take only so much of each picture's time (`hurry`, milliseconds; paint sets it): past that an animal keeps the pose it had
// a moment ago and gets its new one in the next picture. A picture asked for at an exact moment always has every pose.
export const hurry = { left: Infinity }; const LAST = new Map<string, Cut>();
const POSED = new Map<string, Cut>(), KEEP = 16e6, BIG = 330; let kept = 0; const big0 = (px: number) => px > BIG, mkCanvas = () => document.createElement('canvas');
export function posed(name: string, who: number, px: number, phase: number, go: number, t: number, busy?: { feed?: number; alert?: number; flick?: number; act?: string | null; lie?: number; brace?: number; run?: number; gape?: number; hurt?: number; nose?: number }): Cut | null { const s = drawnAs(name); if (!s) return null;
  const st = big0(px) ? 12 : 5, fd = busy && !go ? Math.round((busy.feed || 0) * st) / st : 0, al = busy && !go ? Math.round((busy.alert || 0) * st) / st : 0, fl = busy ? Math.round((busy.flick || 0) * 12) / 12 : 0, q8 = (v?: number) => Math.round((v || 0) * st * (big0(px) ? 2 : 1)) / st / (big0(px) ? 2 : 1), ly = busy ? q8(busy.lie) : 0, br = busy ? q8(busy.brace) : 0, rn = busy ? q8(busy.run) : 0, gp = busy ? q8(busy.gape) : 0, hu = busy?.hurt ? Math.ceil(busy.hurt * 2) / 2 : 0, no = busy && !go ? q8(busy.nose) : 0, doing = busy ? [fd, al, fl, busy.act === 'browse', ly, br, rn, gp, hu, no].join('/') : '', hi = fd && s.plan === 'theropod' ? (s.tail ?? 0.52) * 0.75 : fl || al ? 0.06 : 0;
  const S = Math.min(640, Math.max(24, Math.ceil(px / 12) * 12)), big = S > BIG, g4 = Math.round(go * 4) / 4, turns = big ? 64 : 24, ph = g4 ? (((Math.round(phase * turns) % turns) + turns) % turns) / turns : 0, rate = big ? 20 : 4, half = big ? 10 : 6;
  const at = (t + who * 3.7) % (2 * half), T = g4 === 1 && !big ? 1.3 : Math.round((at > half ? 2 * half - at : at) * rate) / rate, sheet = s.id + ':' + s.len, id = big ? 'big:' + name + ':' + who : [sheet, S, ph, g4, g4 && !big ? 1.3 : T, doing].join();
  let c = POSED.get(id); if (c && !big) { POSED.delete(id); POSED.set(id, c); LAST.set(name + ':' + who, c); return c; }
  const R = reach(s), w = Math.ceil((R.f + R.b) * S * 1.06) + 6, h = Math.ceil((R.up * 1.12 + hi) * S) + 8; if (c && c.body.dataset.key === [S, ph, g4, T, doing].join()) return c;
  const mine = name + ':' + who, was = LAST.get(mine); if (hurry.left <= 0 && was && was.x1 - was.x0 + 1 === S) return was;
  const began = performance.now();
  if (!c) { const body = mkCanvas(), dark = mkCanvas(); c = { w, h, x0: 0, x1: 0, y0: 0, y1: 0, body, dark, legs: [], trunk: null, posed: [body, dark] }; } else { kept -= c.w * c.h * 1.25; c.w = w; c.h = h; }
  c.body.dataset.key = [S, ph, g4, T, doing].join(); c.body.width = w; c.body.height = h; c.dark.width = Math.ceil(w / 2); c.dark.height = Math.ceil(h / 2);
  const foot = h - 4, mid = (R.f - R.b) / 2 * S, g = c.body.getContext('2d')!; g.setTransform(-1, 0, 0, 1, w, 0); drawAt(g, s, w / 2 - mid, foot, S, { t: g4 && !big ? 1.3 : T, still: false, go: g4, phase: ph, dist: ph * strideOf(s), nest: 9, small: true, ...(busy ? { feed: fd, alert: al, flick: fl, high: busy.act === 'browse', lie: ly, brace: br, run: rn, gape: gp, hurt: hu, nose: no } : {}) });
  if (hu) { const y = foot - s.hip * S * (s.plan === 'theropod' ? 1.0 : 0.86), x = w / 2 - mid + 0.045 * S; g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round'; for (const [col, k] of [['#4a1814', 1.6], ['#93302a', 0.8]] as [string, number][]) { g.strokeStyle = col; g.beginPath(); g.lineWidth = Math.max(0.7, S * 0.005 * k); for (const o of [0, 1, 2]) { const l = [0.05, 0.062, 0.036][o] * S, X = x + o * 0.016 * S, Y = y - (o - 1) * 0.006 * S; g.moveTo(X + l * 0.55, Y - l * 0.6); g.quadraticCurveTo(X + l * 0.12, Y - l * 0.18, X - l * 0.3, Y + l * 0.45); } g.stroke(); } g.globalCompositeOperation = 'source-over'; }   // (three scratches on its thigh)
  const d = c.dark.getContext('2d')!; d.drawImage(c.body, 0, 0, w / 2, h / 2); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#1c1e2a'; d.fillRect(0, 0, w, h);   // (its shadow's picture, at half the size)
  c.w = w; c.h = h; c.x0 = Math.round((w - S) / 2); c.x1 = c.x0 + S - 1; c.y1 = foot - 1; c.y0 = Math.max(0, Math.round(foot - R.up * S)); POSED.set(id, c); kept += w * h * 1.25;
  for (const [k, q] of POSED) { if (kept <= KEEP) break; if (k === id) continue; POSED.delete(k); kept -= q.w * q.h * 1.25; }
  LAST.set(mine, c); hurry.left -= performance.now() - began; return c; }
/** the room a drawn animal takes, for where it is seen and tapped (a thousand units to its length) */
export const boxOf = (name: string): Cut | null => { const s = drawnAs(name); return s ? { x0: 0, x1: 999, y0: 0, y1: reach(s).up * 1000 } as Cut : null; };
export const cutOf = (c: { name?: string; sil?: string | null; plan?: string; zone: string }): Cut | null => (isCut(c) && c.sil && CUTS.get(c.sil)) || null;
// (does this animal stand as a cut-out of an artist's outline? the page asks, to credit the artist)
export const isCut = (c: { name?: string; sil?: string | null; plan?: string; len_m?: number; zone: string }) => !!c.sil && !planOf(c).form && !((c.len_m ?? 1) < 0.02) && !drawnAs(c.name || '') && stands(planOf(c));
// What gives an outline a body (Evan, 21 Dec 2026: “the creatures need more than just a cut out”): `look` in the scene's file. The hide's pattern, the
// eye and the mouth (as shares of the outline's own box) are this picture's, imagined: no fossil here keeps them, and the page says so.
export interface Look { eye?: [number, number]; mouth?: [number, number, number, number]; coat?: 'bands' | 'blotch' | 'dapple' | 'armour' | 'plain'; mend?: boolean }
// (an outline drawn with its bones showing is made whole: gaps up to a few pixels are closed, small holes filled)
function mend(px: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray { const R = 5; let m: Uint8Array = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = px[i * 4 + 3] > 100 ? 1 : 0; const was = m.slice();
  const pass = (a: Uint8Array, v: number) => { const o = a.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (a[y * w + x] !== v) continue; for (let e = -R; e <= R; e++) for (let f = -R; f <= R; f++) { if (e * e + f * f > R * R) continue; const X = x + e, Y = y + f; if (X >= 0 && Y >= 0 && X < w && Y < h) o[Y * w + X] = v; } } return o; };
  m = pass(pass(m, 1), 0); const seen = new Uint8Array(w * h); for (let s = 0; s < w * h; s++) { if (m[s] || seen[s]) continue; const st = [s], own: number[] = []; let edge = false; seen[s] = 1; while (st.length) { const q = st.pop()!, x = q % w, y = (q / w) | 0; own.push(q); if (!x || !y || x === w - 1 || y === h - 1) edge = true; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < w && b < h && !m[b * w + a] && !seen[b * w + a]) { seen[b * w + a] = 1; st.push(b * w + a); } } if (!edge && own.length < 900) for (const q of own) m[q] = 1; }
  const out = new Uint8ClampedArray(px); for (let i = 0; i < w * h; i++) if (m[i] || was[i]) out[i * 4 + 3] = was[i] ? px[i * 4 + 3] : 255; return out; }
// The body in light: the outline is swelled into a rounded form (its depth goes by how far a point lies from the edge), lit from above and a little
// from the front, and built of short strokes that run along the form; the hide's pattern, a paler belly, then the eye and the mouth.
// (its colours as sunlight makes them: towards gold where it faces the sun, towards a cool violet where it turns away; never just paler and darker)
const mixTo = (hex: string, to: string, u: number) => { if (hex[0] !== '#') return hex; const p = parseInt(hex.slice(1), 16), q = parseInt(to.slice(1), 16), m = (s: number) => Math.round((p >> s & 255) * (1 - u) + (q >> s & 255) * u); return '#' + (m(16) << 16 | m(8) << 8 | m(0)).toString(16).padStart(6, '0'); };
const COATS = ['bands', 'blotch', 'dapple'] as const;
function flesh(b: CanvasRenderingContext2D, px: Uint8ClampedArray, w: number, h: number, [x0, x1, y0, y1]: number[], tone: string, seed: number, look?: Look) {
  const inkAt = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 100, D = new Float32Array(w * h); let deep = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) D[y * w + x] = inkAt(x, y) ? 1 + Math.min(x && y ? D[(y - 1) * w + x - 1] + 0.41 : 0, y ? D[(y - 1) * w + x] : 0, x ? D[y * w + x - 1] : 0, y && x < w - 1 ? D[(y - 1) * w + x + 1] + 0.41 : 0) : 0;
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!D[i]) continue; const f = (a: number, c: number) => a >= 0 && c >= 0 && a < w && c < h ? D[c * w + a] : 0; D[i] = Math.min(D[i], 1 + Math.min(f(x + 1, y), f(x, y + 1), f(x + 1, y + 1) + 0.41, f(x - 1, y + 1) + 0.41)); if (D[i] > deep) deep = D[i]; }
  let Z = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const u = Math.min(1, D[i] / deep); Z[i] = D[i] ? deep * 0.95 * Math.sqrt(1 - (1 - u) * (1 - u)) : 0; }
  for (let n = 0; n < 3; n++) for (const [ax, ay] of [[1, 0], [0, 1]]) { const o = new Float32Array(w * h), R = Math.max(2, Math.round(deep * 0.12)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!D[i]) continue; let s = 0, c = 0; for (let e = -R; e <= R; e++) { const X = x + e * ax, Y = y + e * ay; if (X >= 0 && Y >= 0 && X < w && Y < h) { s += Z[Y * w + X]; c++; } } o[i] = s / c; } Z = o; }
  const z = (x: number, y: number) => Z[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))], coat = look?.coat || COATS[seed % 3], L = x1 - x0, G = Math.max(3.4, L / 92), ramp = [mixTo(tone, '#17142c', 0.66), mixTo(tone, '#221d38', 0.46), mixTo(tone, '#352b3c', 0.22), tone, mixTo(tone, '#f5cf8e', 0.34), mixTo(tone, '#ffe9b8', 0.62)], pal = mixTo(tone, '#1a1420', 0.52), B: Record<string, number[]> = {};
  b.globalCompositeOperation = 'source-atop'; b.lineCap = 'round';
  for (let n = 0; n < 2; n++) for (let gy = Math.floor(y0 / G) - 1; gy <= y1 / G + 1; gy++) for (let gx = Math.floor(x0 / G) - 1; gx <= x1 / G + 1; gx++) { const x = (gx + hash(gx, gy, seed + n)) * G, y = (gy + hash(gx, gy, seed + 2 + n)) * G, X = Math.round(x), Y = Math.round(y); if (!inkAt(X, Y)) continue;
      const q = hash(gx, gy, seed + 4 + n), e = 2, sx = (z(X + e, Y) - z(X - e, Y)) / (2 * e), sy = (z(X, Y + e) - z(X, Y - e)) / (2 * e), m = Math.hypot(sx, sy, 1), lit = (sx * 0.42 + sy * 0.92 + 0.42) / m;   // (y runs down: ground that climbs downwards faces up, to the light)
      const u = (x - x0) / L, up = sy > -0.25, no = vn(x / (L * 0.05) + 9, y / (L * 0.05) + 5, seed + 21); let c = Math.max(0, Math.min(5, Math.floor((lit + 0.36) * 4.5 + (q - 0.5) * 1.1)));
      let col = ramp[c]; if (sy < -0.5 && D[Y * w + X] > 2 && deep > 12 && q < 0.5 && y < y0 + 0.75 * (y1 - y0)) col = shade(tone, 0.12);   // (a belly a little paler than its own shade)
      if (coat === 'bands' && up && Math.sin((u + 0.03 * (no - 0.5)) * 58 + 1.2 * sy) > 0.42 && u > 0.1) col = c > 3 ? ramp[2] : pal;
      if (coat === 'blotch' && up && no > 0.6) col = c > 3 ? ramp[2] : pal;
      if (coat === 'dapple' && up && no > 0.66) col = c > 2 ? ramp[5] : ramp[3];
      const a = Math.atan2(sx, -sy) + (q - 0.5) * 0.5, l = G * (0.7 + 0.7 * q) * (Math.hypot(sx, sy) < 0.12 ? 0.8 : 1.15); (B[col] ||= []).push(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l); }
  b.lineWidth = G * 0.95; for (const [col, s] of Object.entries(B)) { b.strokeStyle = col; b.beginPath(); for (let i = 0; i < s.length; i += 4) { b.moveTo(s[i], s[i + 1]); b.lineTo(s[i + 2], s[i + 3]); } b.stroke(); }
  if (coat === 'armour') for (let r = 0; r < 5; r++) for (let i = 0; i < 26; i++) { const x = x0 + L * (0.12 + 0.72 * (i + (r % 2) * 0.5) / 26); let top = y0; while (top < y1 && !inkAt(Math.round(x), top)) top++; const y = top + deep * (0.2 + 0.3 * r); if (!inkAt(Math.round(x), Math.round(y + 3))) continue; const s = L * (0.0085 - 0.0009 * r); b.fillStyle = pal; b.beginPath(); b.ellipse(x, y + s * 0.5, s * 1.25, s * 1.05, 0, 0, 6.2832); b.fill(); b.fillStyle = ramp[5]; b.beginPath(); b.ellipse(x, y, s, s * 0.75, 0, 0, 6.2832); b.fill(); }   // rows of bony knobs
  const at = (u: number, v: number): [number, number] => [x0 + u * L, y0 + v * (y1 - y0)];
  if (look?.mouth) { const [a, c, d, e] = look.mouth; b.strokeStyle = 'rgba(24,18,20,.75)'; b.lineWidth = Math.max(1, L * 0.0035); b.beginPath(); b.moveTo(...at(a, c)); b.quadraticCurveTo(...at((a + d) / 2, Math.max(c, e) + 0.02), ...at(d, e)); b.stroke(); }
  if (look?.eye) { const [x, y] = at(...look.eye), s = Math.max(1.7, L * 0.0075); b.fillStyle = ramp[0]; b.beginPath(); b.ellipse(x, y, s * 1.9, s * 1.5, 0, 0, 6.2832); b.fill(); b.fillStyle = '#e2b13c'; b.beginPath(); b.arc(x, y, s * 1.05, 0, 6.2832); b.fill(); b.fillStyle = '#14100e'; b.beginPath(); b.ellipse(x, y, s * 0.55, s * 0.85, 0, 0, 6.2832); b.fill(); }
}
function makeCut(img: HTMLImageElement, tone: string, seed: number, look?: Look): Cut | null {
  const w = img.naturalWidth, h = img.naturalHeight, mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
  const dark = mk(), d = dark.getContext('2d')!; d.drawImage(img, 0, 0);
  let px: Uint8ClampedArray; try { px = d.getImageData(0, 0, w, h).data; } catch { return null; }
  let x0 = w, x1 = -1, y0 = h, y1 = -1, ink = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 100) { ink++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 - x0 < 8 || y1 - y0 < 4) return null;
  if (look?.mend) { px = mend(px, w, h); d.clearRect(0, 0, w, h); d.putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0); }
  d.globalCompositeOperation = 'source-in'; d.fillStyle = '#1c1e2a'; d.fillRect(0, 0, w, h);
  const body = mk(), b = body.getContext('2d')!; b.drawImage(dark, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = tone; b.fillRect(0, 0, w, h);
  flesh(b, px, w, h, [x0, x1, y0, y1], tone, seed, look);
  const rim = mk(), r = rim.getContext('2d')!; r.drawImage(dark, 0, 0); r.globalCompositeOperation = 'destination-out'; r.drawImage(dark, 0, Math.max(3, Math.min(6, 0.1 * ink / (x1 - x0 + 1)))); r.globalCompositeOperation = 'source-in';   // (a thin line: the body under it has its own light)
  const ga = r.createLinearGradient(x0, 0, x1, 0); ga.addColorStop(0, ACCENT); ga.addColorStop(0.14, ACCENT); ga.addColorStop(0.24, 'rgba(255,226,164,.95)'); ga.addColorStop(0.7, 'rgba(255,226,164,.8)'); ga.addColorStop(1, 'rgba(255,226,164,.2)'); r.fillStyle = ga; r.fillRect(0, 0, w, h);
  b.drawImage(rim, 0, 0);
  // Its legs: below the lowest row that is mostly body, each piece of ink that reaches the ground. Each becomes a picture of its own that swings
  // from its top as the animal walks; standing, the outline is the artist's, untouched. (An outline whose legs cannot be told apart keeps them still.)
  const legs: Leg[] = [], H = y1 - y0 + 1, ink1 = (x: number, y: number) => px[(y * w + x) * 4 + 3] > 100; let hip = y1; while (hip > y0) { let n = 0; for (let x = x0; x <= x1; x++) if (ink1(x, hip)) n++; if (n > 0.34 * (x1 - x0)) break; hip--; }
  if (y1 - hip > 0.12 * H) { const seen = new Uint8Array(w * h);
    for (let x = x0; x <= x1; x++) for (let y = y1; y > y1 - 0.14 * H; y--) { if (!ink1(x, y) || seen[y * w + x]) continue; const st = [[x, y]], own: number[] = []; let top = y, sx = 0, n = 0; seen[y * w + x] = 1;
      while (st.length) { const [a, q] = st.pop()!; own.push(q * w + a); if (q < top) top = q; if (q <= hip + 3) { sx += a; n++; } for (const [i, j] of [[a + 1, q], [a - 1, q], [a, q + 1], [a, q - 1]]) if (i >= 0 && i < w && j > hip && j < h && !seen[j * w + i] && ink1(i, j)) { seen[j * w + i] = 1; st.push([i, j]); } }
      if (own.length < 30 || !n || top > hip + 3) continue; const cut = (from: HTMLCanvasElement) => { const cv = mk(), k = cv.getContext('2d')!, m = k.createImageData(w, h); for (const o of own) m.data[o * 4 + 3] = px[o * 4 + 3];
        k.putImageData(m, 0, 0); k.globalCompositeOperation = 'source-in'; k.drawImage(from, 0, 0); return cv; };
      legs.push({ px: sx / n, py: hip, body: cut(body), dark: cut(dark) }); } }
  const good = legs.length >= 2 && legs.length <= 4, without = (from: HTMLCanvasElement, of: 'body' | 'dark') => { const cv = mk(), k = cv.getContext('2d')!; k.drawImage(from, 0, 0); k.globalCompositeOperation = 'destination-out'; for (const l of legs) k.drawImage(l[of], 0, 0); return cv; };
  return { w, h, x0, x1, y0, y1, body, dark, legs: good ? legs : [], trunk: good ? [without(body, 'body'), without(dark, 'dark')] : null, posed: [mk(), mk()] };
}
// The outline alive: each leg swung from its joint as it walks, opposite ones in turn, a foot lifted a little as it comes forward (the outlines face
// left); the neck and head rise and dip, the tail sways after them, and the chest swells a little as it breathes. The body is laid in upright slices,
// each moved a little up or down, so the outline stays whole. All of it goes by the clock; still, for a reader who asks for less motion.
// (it is made at the size it is seen, `fine` of the outline's own pixels to one, so a small animal costs little)
const inStep = (cut: Cut, phase: number, gait: number, t: number, seed: number, fine: number): [HTMLCanvasElement, HTMLCanvasElement] => { const P = cut.posed, from = cut.trunk || [cut.body, cut.dark] as [HTMLCanvasElement, HTMLCanvasElement];
  const n = cut.legs.length, L = cut.x1 - cut.x0, H = cut.y1 - cut.y0, N = Math.max(14, Math.min(40, Math.round(L * fine / 7))), W2 = Math.max(1, Math.ceil(cut.w * fine)), H2 = Math.max(1, Math.ceil(cut.h * fine)), sw = (L + 8) / N, walk = Math.sin(phase * 12.566), slow = Math.sin(t * 0.55 + seed * 1.7), slower = Math.sin(t * 0.21 + seed * 2.9), breath = Math.sin(t * 1.5 + seed);
  [0, 1].forEach(k => { const cv = P[k]; if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; } const c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W2, H2);
    cut.legs.forEach((l, i) => { const a = (phase + (n === 4 ? [0, 0.5, 0.25, 0.75][i] : n === 3 ? [0, 0.35, 0.65][i] : i * 0.5)) * 6.2832, s = Math.sin(a) * 0.24 * gait, up = Math.max(0, Math.cos(a)) * 0.035 * H * gait;
      c.setTransform(fine, 0, 0, fine, 0, 0); c.translate(l.px, l.py - up); c.rotate(s); c.translate(-l.px, -l.py + 2); c.drawImage(k ? l.dark : l.body, 0, 0); });
    c.setTransform(fine, 0, 0, fine, 0, 0);
    for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, x = cut.x0 - 4 + i * sw, head = Math.max(0, 1 - u / 0.3) ** 1.6, tail = Math.max(0, (u - 0.52) / 0.48) ** 1.7;
      const dy = H * (head * (0.05 * slow * (1 - gait) + 0.045 * slower + 0.022 * walk * gait) + tail * (0.075 * Math.sin(t * 0.8 + seed - u * 5) + 0.03 * Math.sin(phase * 6.2832 - u * 4) * gait)), chest = Math.max(0, 1 - Math.abs(u - 0.36) / 0.18), s = 1 + 0.012 * breath * chest, mid = cut.y0 + H * 0.35;
      c.drawImage(from[k], x, 0, sw + 1, cut.h, x, dy + mid - mid * s, sw + 1, cut.h * s); } }); return P; };
// Make ready the outlines of a scene's animals that stand (the others are drawn in code). The answer is how many are ready.
export function loadCuts(cast: { name?: string; sil?: string | null; plan?: string; tone?: string; zone: string; look?: Look }[]): Promise<number> {   // (one that is drawn in code needs none, and is ready)
  return Promise.all(cast.map((c, i) => { const key = c.sil, plan = planOf(c); if (!key || !stands(plan)) return Promise.resolve(false); if (CUTS.has(key) || drawnAs(c.name || '')) return Promise.resolve(true);
    return new Promise<boolean>(res => { const img = new Image(); img.onload = () => { const cut = makeCut(img, c.tone || plan.tone, i * 13 + 3, c.look); if (cut) CUTS.set(key, cut); res(!!cut); }; img.onerror = () => res(false); img.src = key; }); })).then(a => a.filter(Boolean).length);
}
// How a cut-out lies on the screen: `k`, screen pixels to one of the outline's own; `xs`, its scale across, below 0 when turned over
// (as an animal turns to walk up or down the page its cut-out narrows, turns over and widens again, as a card figure would); the
// middle of its ink; its feet's row; and how many of its rows are under the water.
function cutLie(p: Plan, f: Fig) { const cut = f.cut!, k = f.len * f.ppm / (cut.x1 - cut.x0 + 1), hx = Math.cos(f.h), s = Math.max(-1, Math.min(1, hx / 0.3));
  return { cut, k, xs: -(s < 0 ? -1 : 1) * Math.max(0.45, Math.abs(s) ** 0.6) * k, mid: (cut.x0 + cut.x1 + 1) / 2, feet: cut.y1 + 1, under: p.kind === 'wade' && f.wet ? WADE * (cut.y1 - cut.y0) : f.ford ? WADE * f.ford * (cut.y1 - cut.y0) : 0 }; }
function cutShadow(p: Plan, f: Fig) {
  const c = f.c, { cut, k, xs, mid, feet, under } = cutLie(p, f), top = feet - under, ux = f.sun[0], uy = Math.abs(f.sun[1]) < 0.22 ? (f.sun[1] < 0 ? -0.22 : 0.22) : f.sun[1];
  if (!under) { const S = f.len * f.ppm; c.fillStyle = 'rgba(20,24,46,.3)'; c.beginPath(); c.ellipse(f.sx, f.sy + 1, S * 0.2 * Math.abs(xs) / k, Math.max(1.5, S * 0.014), 0, 0, 6.2832); c.fill(); }   // where its feet touch the ground
  c.save(); c.transform(xs, 0, -k * ux, -k * uy, f.sx - mid * xs + top * k * ux, f.sy + top * k * uy); c.globalAlpha = under ? 0.18 : 0.4; const dk = cut.posed[0] === cut.body ? 0.5 : 1; c.drawImage(cut.dark, 0, 0, cut.w * dk, top * dk, 0, 0, cut.w, top); c.restore();
}
// how strongly a wader's underwater part shows through the water (a check sets it to 0 to compare the two pictures)
const SEEN = { a: 0.3 };
export const seenThrough = (a?: number) => { if (a != null) SEEN.a = a; return SEEN.a; };
function cutout(p: Plan, f: Fig) {
  const c = f.c, { cut, k, xs, mid, feet, under } = cutLie(p, f), ys = k * UP, S = f.len * f.ppm, own = cut.posed[0] === cut.body, dir = xs < 0 ? -1 : 1, limp = (f.hurt || 0) * (f.gait || 0) * Math.max(0, Math.sin((f.phase + 0.12) * 6.2832)) ** 2, hit = Math.sin(Math.PI * (f.hit || 0)), jolt = Math.sin(Math.PI * Math.max(0, 2.4 * (f.jolt || 0) - 1.4)),
    // (a limp: once in each stride it drops onto the sore leg and pitches; a blow rocks it back on its heels; a start of fright lifts it off the ground)
    bob = (own ? 0 : Math.abs(Math.sin(f.phase * 6.2832)) * 0.006 * S) - limp * 0.03 * S + jolt * 0.06 * S, rock = (own ? 0 : Math.sin(f.phase * 6.2832) * 0.012 * dir) + dir * (limp * 0.05 - hit * 0.1 - jolt * 0.06), back = -dir * hit * 0.05 * S;
  const [body, dark] = !cut.trunk && cut.posed[0] === cut.body ? cut.posed : inStep(cut, f.phase, f.gait || 0, f.t, f.seed, 2 ** Math.min(0, Math.ceil(Math.log2(k * (f.dpr || 1) * 1.15) * 2) / 2));
  c.save(); c.translate(f.sx + back, f.sy);
  // (a wader's legs and the low end of its tail are under the water: they are seen through it, faint, as the fish are, so the
  // animal keeps its whole shape; Spinosaurus's deep tail read as a thin one when the water simply cut it off)
  if (under && SEEN.a > 0) { c.save(); c.beginPath(); c.rect(-S, 0, S * 2, S); c.clip(); c.translate(0, under * ys - bob); c.rotate(rock); c.transform(xs, 0, 0, ys, 0, 0); c.globalAlpha = SEEN.a; c.drawImage(body, -mid, -feet, cut.w, cut.h); c.restore(); }
  if (under) { c.beginPath(); c.rect(-S, -S * 2, S * 2, S * 2); c.clip(); }   // (above the water it is drawn whole)
  c.translate(0, under * ys - bob); c.rotate(rock); c.transform(xs, 0, 0, ys, 0, 0); c.imageSmoothingQuality = 'high';
  if (S > 12 && !own) { c.globalAlpha = S > 60 ? 0.42 : 0.6; for (const [ox, oy] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) c.drawImage(dark, -mid + ox / xs, -feet + oy / ys, cut.w, cut.h); c.globalAlpha = 1; }   // a thin dark line round it
  c.drawImage(body, -mid, -feet, cut.w, cut.h); c.restore();
  if (under) { const q = 0.5 + 0.5 * Math.sin(f.t * 0.9 + f.seed); c.lineCap = 'round';   // where it meets the water: the water stirred pale round its legs and tail, breathing by the clock
    c.fillStyle = 'rgba(120,176,196,' + (0.2 + 0.06 * q).toFixed(3) + ')'; c.beginPath(); c.ellipse(f.sx + 0.06 * S * dir, f.sy + 1, S * (0.34 + 0.015 * q), S * 0.028, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(223,233,232,' + (0.55 + 0.25 * q).toFixed(3) + ')'; c.lineWidth = 1.3; c.beginPath();
    // (short curls of different lengths: four even dashes had read as a road marking, the judges, 21 Dec 2026)
    for (const [e, m] of [[-0.24, 0.6], [-0.05, 1.25], [0.11, 0.75], [0.27, 1]]) { const x = f.sx + e * S * dir, l = (0.034 + 0.012 * q) * S * m; c.moveTo(x - l, f.sy + 0.6); c.quadraticCurveTo(x, f.sy + 1 + 0.03 * S, x + l, f.sy + 0.6); } c.stroke(); }
}

// an outline round a row of screen points [x, y, half width]
function hull(c: CanvasRenderingContext2D, pts: number[][]) {
  const n = pts.length, Lx: number[] = [], Ly: number[] = [], Rx: number[] = [], Ry: number[] = []; let hx = 0, hy = 0, tx0 = 0, ty0 = 0;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    Lx.push(p[0] - ty * p[2]); Ly.push(p[1] + tx * p[2]); Rx.push(p[0] + ty * p[2]); Ry.push(p[1] - tx * p[2]); if (i === n - 1) { hx = p[0] + tx * p[2]; hy = p[1] + ty * p[2]; } if (i === 0) { tx0 = p[0] - tx * p[2]; ty0 = p[1] - ty * p[2]; } }
  c.beginPath(); c.moveTo(tx0, ty0); for (let i = 0; i < n; i++) c.lineTo(Lx[i], Ly[i]); c.quadraticCurveTo(hx, hy, Rx[n - 1], Ry[n - 1]); for (let i = n - 2; i >= 0; i--) c.lineTo(Rx[i], Ry[i]); c.closePath();
}

// (h: the heading as the screen sees it, 0 to the right, turning towards the top; sun: which way a shadow falls on the screen, x right and y down, per metre of height)
export interface Fig { c: CanvasRenderingContext2D; ppm: number; sx: number; sy: number; len: number; h: number; phase: number; gait?: number; alt: number; wet: boolean; seed: number; sun: [number, number]; t: number; deep?: number; top?: boolean; load?: boolean; child?: boolean; cut?: Cut | null; dpr?: number; tone?: string; ford?: number; hurt?: number; hit?: number; jolt?: number; wade?: number; body?: number[][]; gape?: number; croc?: import('./crocs').Croc; over?: boolean; stir?: number; solid?: import('../creatures/body/paint').Spot; swum?: 'wet' | 'dry' | 'air' | 'snake'; loops?: import('../creatures/body/paint').Spot }   // (body: a snake’s line on the screen, its head first)

// Where the beads of an animal are on the screen at this pose: [x, y, half width as seen, u, height in pixels up the page].
function place(p: Plan, f: Fig) {
  const S = f.len * f.ppm, fx = Math.cos(f.h), fy = -Math.sin(f.h), lx = -Math.sin(f.h), ly = -Math.cos(f.h), B = beads(p), out: number[][] = [], lift = f.alt * f.ppm * UP;
  const swim = p.kind === 'swim' || p.kind === 'float';
  for (const b of B) { const u = b[0], tail = Math.max(0, Math.min(1, (-u - 0.04) / 0.46)), head = Math.max(0, (u - 0.3) / 0.2);
    const v = p.sway * (swim ? 0.25 + 0.75 * tail : tail * tail - 0.25 * head) * Math.sin(f.phase * 6.2832 * (swim ? 1.4 : 1) - u * (swim ? 7 : 5));
    out.push([f.sx + S * (u * fx + v * lx), f.sy + S * (u * fy + v * ly) - S * b[1] * UP - lift, 0, u, S * b[1] * UP + lift, S * b[3], S * b[2] * UP, S * v]); }
  // the half width as the eye sees it: the bead's width across the body and its depth up the page, measured across the drawn line of the body
  for (let i = 0; i < out.length; i++) { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = -ty, ny = tx, q = out[i]; q[2] = Math.max(0.5, Math.hypot(q[5] * (lx * nx + ly * ny), q[6] * ny)); }
  return { pts: out, S, fx, fy, lx, ly };
}
const lerpAt = (pts: number[][], u: number) => { let i = 0; while (i < pts.length - 2 && pts[i + 1][3] < u) i++; const a = pts[i], b = pts[i + 1], t = Math.max(0, Math.min(1, (u - a[3]) / ((b[3] - a[3]) || 1))); return a.map((v, k) => v + (b[k] - v) * t); };

// The shadow an animal casts on the ground: its beads dropped to the ground and moved along the light by their height.
export function shadow(p: Plan, f: Fig) {
  if (p.form && f.solid && f.swum) { solidShade(f); return; }
  if (p.form === 'millipede') { const c = f.c, Q = crawl(f), S = f.len * f.ppm; c.strokeStyle = 'rgba(14,12,26,.34)'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = Math.max(2, S * 0.27); c.beginPath(); Q.forEach(([x, y], i) => { const X = x + f.sun[0] * S * 0.05, Y = y + f.sun[1] * S * 0.05 + 1; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.stroke(); return; }
  if (p.kind === 'person' && !f.solid) { const S = f.len * f.ppm, c = f.c; c.strokeStyle = SHADOW; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, S * 0.17); c.beginPath(); c.moveTo(f.sx, f.sy); c.lineTo(f.sx + f.sun[0] * S * 0.9, f.sy + f.sun[1] * S * 0.9); c.stroke(); return; }
  if (p.kind === 'stand') { if (p.form === 'heap' || p.form === 'coil') return; const S = f.len * f.ppm, c = f.c, l = p.form === 'spindle' ? 0.06 : 0.62, m = Math.hypot(f.sun[0], f.sun[1]) || 1, ux = f.sun[0] / m, uy = f.sun[1] / m, k = Math.min(1.1, m); c.fillStyle = 'rgba(4,10,18,.36)'; c.beginPath(); if (p.form === 'spindle') c.ellipse(f.sx + ux * S * 0.05, f.sy + uy * S * 0.05 + 1, S * 0.5, S * 0.22, -f.h, 0, 6.2832); else c.ellipse(f.sx + ux * S * l * k * 0.6, f.sy + uy * S * l * k * 0.6, S * l * k * 0.62, S * 0.15, Math.atan2(uy, ux), 0, 6.2832); c.fill(); return; }
  if (f.solid && f.swum === 'air') { solidShadeOf(f.c, f.solid, f.sx + f.sun[0] * (f.alt || 0) * f.ppm, f.sy + f.sun[1] * (f.alt || 0) * f.ppm, 0.26); return; }
  if (f.solid && f.swum === 'snake') { solidShadeOf(f.c, f.solid, f.sx, f.sy, (f.body ? 0.26 : 0.4) * (1 - (f.deep || 0))); return; }
  if (f.solid && f.swum) { if (f.swum === 'dry') solidShade(f); return; }
  if (p.kind === 'swim' || p.kind === 'snake' || (f.croc && f.len * f.ppm > 12)) return;   // (a snake and a crocodile bring their own)
  if (p.kind === 'float' || (p.kind === 'wade' && f.wet && !f.cut)) { // the water it stands or floats in, stirred: a paler patch under it, breathing slowly by the clock
    const c = f.c, S = f.len * f.ppm, a = -f.h, q = 0.5 + 0.5 * Math.sin(f.phase * 1.3 + f.seed); c.fillStyle = 'rgba(120,176,196,' + (0.16 + 0.06 * q).toFixed(3) + ')';
    c.beginPath(); c.ellipse(f.sx, f.sy, S * (0.36 + 0.02 * q), S * (p.kind === 'float' ? 0.075 : 0.085), a, 0, 6.2832); c.fill(); if (p.kind === 'float') return; }
  if (f.solid) { solidShade(f); return; }
  if (f.cut) { cutShadow(p, f); return; }
  const c = f.c, S = f.len * f.ppm, fx = Math.cos(f.h), fy = -Math.sin(f.h), B = beads(p), g: number[][] = [], top: number[][] = [];
  const sun = (z: number): [number, number] => [f.sun[0] * z * f.ppm, f.sun[1] * z * f.ppm];   // (the light's way on the screen, for a height in metres)
  c.fillStyle = SHADOW;
  if (p.fly) { const [ox, oy] = sun(f.alt); // (drawn whole and dark on a sheet of its own, then laid down faint, so its feathers' shadows don't add up)
    const R = Math.ceil(S * 0.8) + 8, X = f.sx + ox, Y = f.sy + oy; if (X < -R || Y < -R || X > c.canvas.width + R || Y > c.canvas.height + R) return; const k = f.dpr || 1, q = SHEET || (SHEET = mkCanvas()), g = q.getContext('2d')!; q.width = q.height = Math.ceil(2 * R * k * 0.5); g.setTransform(k * 0.5, 0, 0, k * 0.5, 0, 0);
    flier(g, p.fly, R, R, S, f.h, f.t, f.seed, f.len, f.sun, '#1f1a2c'); c.save(); c.globalAlpha = 0.26; c.drawImage(q, X - R, Y - R, 2 * R, 2 * R); c.restore(); return; }
  if (p.kind === 'fly') { const [ox, oy] = sun(f.alt), k = 0.97 + 0.03 * Math.cos(f.phase * 1.9), g2 = { ...f, sx: f.sx + ox, sy: f.sy + oy, alt: 0 }; wings(c, p, g2, k); c.fill(); hull(c, place(p, g2).pts); c.fill(); return; }
  for (const b of B) { const z = b[1] * f.len, [ox, oy] = sun(z); g.push([f.sx + S * b[0] * fx + ox, f.sy + S * b[0] * fy + oy, Math.max(0.8, S * b[3] * 0.95)]); }
  hull(c, g); c.fill();
  if (p.sail) { c.beginPath(); p.sail.forEach(([u, h], i) => { const b = lerpBead(B, u), [ox, oy] = sun((b[1] + b[2]) * f.len); const x = f.sx + S * u * fx + ox, y = f.sy + S * u * fy + oy; if (i) c.lineTo(x, y); else c.moveTo(x, y); top.push([u, h, b[1] + b[2]]); });
    for (let i = top.length - 1; i >= 0; i--) { const [u, h, z0] = top[i], [ox, oy] = sun((z0 + h) * f.len); c.lineTo(f.sx + S * u * fx + ox, f.sy + S * u * fy + oy); } c.closePath(); c.fill(); }
}
const lerpBead = (B: number[][], u: number) => { let i = 0; while (i < B.length - 2 && B[i + 1][0] < u) i++; const a = B[i], b = B[i + 1], t = Math.max(0, Math.min(1, (u - a[0]) / ((b[0] - a[0]) || 1))); return a.map((v, k) => v + (b[k] - v) * t); };

// a flier's two wings, seen from above (its body is drawn over where they meet)
function wings(c: CanvasRenderingContext2D, p: Plan, f: Fig, k: number) {
  const S = f.len * f.ppm, fx = Math.cos(f.h), fy = -Math.sin(f.h), lx = -Math.sin(f.h), ly = -Math.cos(f.h), lift = f.alt * f.ppm * UP;
  c.beginPath(); for (const s of [1, -1]) { p.wing!.forEach((w, i) => { const x = f.sx + S * (w[0] * fx + w[1] * k * s * lx), y = f.sy + S * (w[0] * fy + w[1] * k * s * ly) - lift; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); }
}

// One animal. Its ground place is (sx, sy) on the screen; `h` its heading on the ground (0 east, turning towards north).
// A snake seen from above. It moves as living ones do: every part of the body follows the part before it along the same curves, so the bends stay where
// they are on the ground as the animal slides through them (`phase` counts body lengths gone). Low in the water, with its back out; a paler flank, dark
// saddles down the back, a narrow neck, a blunt head. Its colours and pattern are imagined, as every animal's here are.
/** the water about a solid one: soft lines that spread from its sides and run along with it, a spreading V behind a head that moves, and what a struggle throws up */
function stirred(f: Fig) { const c = f.c, S = f.len * f.ppm, A = 1 - 0.94 * (f.deep || 0); if (S < 60) return; c.save(); c.lineCap = 'round'; const N = 46; for (let i = 1; i < N; i++) { const s = i / N, q = along(f, s), n = along(f, Math.min(1, s + 0.02)); if (q[2] < 0.06) continue; const d = Math.hypot(n[0] - q[0], n[1] - q[1]) || 1, ox = -(n[1] - q[1]) / d, oy = (n[0] - q[0]) / d;
    for (const e of [1, -1]) for (const k of [0, 1]) { const g = (f.t * 0.16 + hash(i, k + e, 151)) % 1, r = S * (0.024 * (1 - 0.6 * s) + 0.03 * g), l = S * (0.012 + 0.012 * hash(i, k, 153)); c.globalAlpha = A * 0.42 * Math.min(1, g * 6) * (1 - g); c.strokeStyle = '#e2f0e8'; c.lineWidth = Math.max(0.8, S * 0.0028); c.beginPath(); c.moveTo(q[0] + ox * r * e, q[1] + oy * r * e); c.lineTo(q[0] + ox * r * e + (n[0] - q[0]) / d * l, q[1] + oy * r * e + (n[1] - q[1]) / d * l); c.stroke(); } }
  // going down or coming up: rings that open from the middle of it and close over
  const g0 = f.deep || 0, on = Math.min(1, g0 * 8) * Math.min(1, (1 - g0) * 8); if (on > 0 && f.body) { const m = along(f, 0.22); for (let i = 0; i < 5; i++) { const u = (f.t * 0.3 + i / 5) % 1; c.globalAlpha = on * 0.5 * Math.min(1, u * 5) * (1 - u); c.strokeStyle = '#dcebe6'; c.lineWidth = Math.max(1, S * 0.005 * (1.3 - u)); for (let k = 0; k < 3; k++) { const a = hash(i, k, 157) * 6.2832; c.beginPath(); c.ellipse(m[0], m[1], S * (0.04 + 0.16 * u), S * (0.033 + 0.13 * u), 0, a, a + 1.1 + hash(i, k, 159)); c.stroke(); } } }
  c.restore(); splash(f, A); }
function splash(f: Fig, A: number) { if (!f.stir || !f.body) return; const c = f.c, S = f.len * f.ppm, m = along(f, 0.3); c.save(); for (let i = 0; i < 46; i++) { const g = (f.t * (0.9 + 0.5 * hash(i, 1, 161)) + hash(i, 2, 161)) % 1, a = hash(i, 3, 161) * 6.2832, r = S * (0.06 + 0.075 * g + 0.02 * hash(i, 4, 161)), x = m[0] + Math.cos(a) * r, y = m[1] + Math.sin(a) * r * 0.86 - S * 0.03 * Math.sin(g * Math.PI) * hash(i, 5, 161); c.globalAlpha = A * f.stir * (1 - g) * 0.8; c.fillStyle = i % 3 ? '#eef6ee' : '#7a6444'; c.beginPath(); c.ellipse(x, y, S * (0.004 + 0.007 * hash(i, 6, 161)), S * 0.004, a, 0, 6.2832); c.fill(); } c.restore(); }
function snake(p: Plan, f: Fig) {
  const c = f.c, S = f.len * f.ppm, tone = f.tone || p.tone, N = Math.max(24, Math.min(90, Math.round(S / 3))), hx = Math.cos(f.h), hy = -Math.sin(f.h), go = f.phase * 0.45, P: number[][] = [];
  for (let i = 0; i <= N; i++) { const s = i / N, u = go - s, bend = 0.085 * Math.min(1, 0.25 + s * 3) * Math.sin(u * 9.4 + f.seed) + 0.055 * Math.min(1, s * 2) * Math.sin(u * 4.1 + 1.3 * f.seed), al = 0.42 - s * 0.84;   // s: 0 at the snout, 1 at the tail's tip
    const w = s < 0.035 ? 0.0095 + 0.13 * s : s < 0.075 ? 0.014 - 0.05 * (s - 0.035) : 0.012 + 0.0145 * Math.sin(Math.PI * Math.min(1, (s - 0.075) / 0.72)) ** 0.8 * 1, tail = s > 0.72 ? 1 - ((s - 0.72) / 0.28) ** 1.4 * 0.93 : 1;
    const B = f.body, m = B ? s * (B.length - 1) : 0, j = Math.min((B?.length || 2) - 2, Math.floor(m)), at = B && [B[j][0] + (B[j + 1][0] - B[j][0]) * (m - j), B[j][1] + (B[j + 1][1] - B[j][1]) * (m - j)];   // (where the scene says its body lies: ambush.ts)
    P.push([at ? at[0] : f.sx + S * (al * hx - bend * hy), at ? at[1] : f.sy + S * (al * hy + bend * hx), Math.max(0.7, S * w * tail * 1.12), s]); }
  // (one whose body the scene lays out may cross over itself: it is painted in short lengths, the tail first, each with its own edge; what is under water is dim)
  const A = 1 - 0.94 * (f.deep || 0); c.save(); c.globalAlpha = A; const thick = S * 0.026, B = f.body, under = (i: number) => { if (!B) return 0; return B[Math.min(B.length - 1, Math.round(i / N * (B.length - 1)))][2] || 0; };
  const run = (dx: number, dy: number, grow: number, col: string, k = 1, a = 0, z = N) => { c.fillStyle = col; c.beginPath(); const L: number[][] = [], R: number[][] = []; for (let i = a; i <= z; i++) { const q = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / d * (q[2] * k + grow), oy = (b[0] - a[0]) / d * (q[2] * k + grow); L.push([q[0] + ox + dx, q[1] + oy + dy]); R.push([q[0] - ox + dx, q[1] - oy + dy]); } for (const q of L) c.lineTo(q[0], q[1]); for (const q of R.reverse()) c.lineTo(q[0], q[1]); c.closePath(); c.fill(); };
  const over = (i: number) => !!B && !!B[Math.min(B.length - 1, Math.round(i / N * (B.length - 1)))][3];
  if (f.over) { } else if (f.wet) run(0, thick * 0.35, thick * 0.55, 'rgba(120,150,150,.22)'); else run(thick * 0.5 * f.sun[0], thick * 0.6, 0, 'rgba(18,16,30,.32)');
  // (a length of it: under water it is blue-green, soft at the edge and a little see-through; where its back stands clear, bright and sharp)
  const paint = (a: number, z: number) => { const mid = (a + z) / 2, u = under(Math.round(mid)), wetIn = u > 0.12, dim = (col: string) => wetIn ? mixTo(col, '#2f5a55', 0.3 + u * 0.5) : col, A1 = c.globalAlpha;
    if (B && !wetIn) run(thick * 0.5 * f.sun[0], thick * 0.5, 0, 'rgba(18,16,30,.34)', 1, a, z);
    if (wetIn) { c.globalAlpha = A1 * 0.3; run(0, 0, thick * 0.16, '#16302e', 1, a, z); c.globalAlpha = A1 * (0.92 - u * 0.4); } else run(0, 0, 0.9, '#16150f', 1, a, z);
    run(0, 0, 0, dim(mixTo(tone, '#000000', 0.3)), 1, a, z); run(-0.12 * thick, -0.2 * thick, 0, dim(mixTo(tone, '#ffffff', 0.02)), 0.74, a, z); if (!wetIn) run(-0.2 * thick, -0.34 * thick, 0, mixTo(tone, '#ffffff', 0.26), 0.26, a, z);
    if (S > 40) { const M = 30; for (let j = 2; j < M; j++) { const i = Math.round((j + 0.3 * (hash(f.seed, j, 141) - 0.5)) / M * N); if (i < a || i >= z) continue; const q = P[Math.min(N - 1, i)], n = P[Math.min(N, i + 1)], g = Math.atan2(n[1] - q[1], n[0] - q[0]); c.fillStyle = dim(mixTo(tone, '#000000', 0.62)); c.beginPath(); c.ellipse(q[0], q[1], q[2] * 0.95, q[2] * 0.62, g, 0, 6.2832); c.fill(); c.fillStyle = dim(mixTo(tone, '#000000', 0.36)); c.beginPath(); c.ellipse(q[0] - 0.12 * thick, q[1] - 0.16 * thick, q[2] * 0.5, q[2] * 0.26, g, 0, 6.2832); c.fill(); } }
    c.globalAlpha = A1; };
  // (what the water does about it: a broken bright line where its back comes through, ripples that run along with it, a spreading V behind a head that moves)
  const water = () => { if (!B || S < 60) return; const A1 = c.globalAlpha; c.lineCap = 'round'; for (let i = 1; i < N - 2; i++) { const u = under(i); if (u < 0.12) continue; const q = P[i], n = P[i + 1], d = Math.hypot(n[0] - q[0], n[1] - q[1]) || 1, ox = -(n[1] - q[1]) / d, oy = (n[0] - q[0]) / d, s = i / N, back = Math.sin(s * 21 + f.seed + 0.25 * Math.sin(f.t * 0.7)) * 0.5 + 0.5;
      if (back > 0.42 && s < 0.8) { const w = q[2] * 0.6 * Math.sqrt(Math.min(1, (back - 0.42) * 2.2)) * (1 - 0.5 * s), k = hash(f.seed, Math.floor(s * 30), 141); c.globalAlpha = A1 * 0.92; c.strokeStyle = mixTo(tone, '#000000', (s * 30) % 1 < 0.55 ? 0.5 + 0.1 * k : 0.12); c.lineWidth = w * 1.7; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(n[0], n[1]); c.stroke(); c.strokeStyle = mixTo(tone, '#fff2c0', 0.22); c.lineWidth = Math.max(0.8, w * 0.22); c.beginPath(); c.moveTo(q[0] - w * 0.25, q[1] - w * 0.4); c.lineTo(n[0] - w * 0.25, n[1] - w * 0.4); c.stroke(); c.strokeStyle = '#eaf6ee'; c.lineWidth = Math.max(0.8, S * 0.0028); c.globalAlpha = A1 * (0.2 + 0.45 * hash(i, f.seed, 152)); for (const e of [1, -1]) { c.beginPath(); c.moveTo(q[0] + ox * w * e, q[1] + oy * w * e); c.lineTo(n[0] + ox * w * e, n[1] + oy * w * e); c.stroke(); } }
      if (i % 3 === 0) for (const e of [1, -1]) for (const k of [0, 1]) { const g = (f.t * 0.22 + hash(i, k, 151)) % 1, r = q[2] * (1.25 + 1.5 * g); c.globalAlpha = A1 * 0.34 * (1 - g); c.strokeStyle = '#dcefe6'; c.lineWidth = Math.max(0.7, S * 0.003); c.beginPath(); c.moveTo(q[0] + ox * r * e, q[1] + oy * r * e); c.lineTo(q[0] + ox * r * e + oy * thick * 0.9, q[1] + oy * r * e - ox * thick * 0.9); c.stroke(); } } c.globalAlpha = A1; };
  // (the struggle: water and mud thrown up round it, by the clock)
  const foam = () => splash(f, A);
  if (!f.over) foam();
  if (!B) paint(0, N); else for (let z = N, st = Math.max(3, Math.round(N / 26)); z > 0; z -= st) if (!f.over || (z < N * 0.62 && over(Math.max(0, z - (st >> 1))))) paint(Math.max(0, z - st - 1), z);
  if (!f.over && !f.stir) water();
  if (f.over && !over(0)) { c.restore(); return; }
  // its head: a wedge, broad behind the eyes and blunt at the snout. When it strikes, the lower jaw drops wide and the pale lining shows all round the upper one
  const h = P[0], e = P[Math.max(1, Math.round(N * 0.03))], a = Math.atan2(h[1] - e[1], h[0] - e[0]), hw = S * 0.0165, g = f.gape || 0; c.translate(e[0], e[1]); c.rotate(a);
  const wedge = (k: number, l: number, w: number) => { c.beginPath(); c.moveTo(-hw * 1.5, hw * 0.62 * w); c.quadraticCurveTo(-hw * 0.7, hw * 1.12 * w * k, hw * 0.2, hw * 0.92 * w * k); c.quadraticCurveTo(hw * 1.5 * l, hw * 0.72 * w * k, hw * 2.1 * l, hw * 0.3 * w * k); c.quadraticCurveTo(hw * 2.35 * l, 0, hw * 2.1 * l, -hw * 0.3 * w * k); c.quadraticCurveTo(hw * 1.5 * l, -hw * 0.72 * w * k, hw * 0.2, -hw * 0.92 * w * k); c.quadraticCurveTo(-hw * 0.7, -hw * 1.12 * w * k, -hw * 1.5, -hw * 0.62 * w); c.closePath(); };
  if (g) { wedge(1 + 0.75 * g, 1 + 0.5 * g, 1); c.fillStyle = '#17160f'; c.fill(); wedge(1 + 0.6 * g, 1 + 0.42 * g, 1); c.fillStyle = '#f0c3b2'; c.fill(); c.fillStyle = '#a8484a'; c.beginPath(); c.ellipse(hw * 1.9, 0, hw * 0.75 * g, hw * 0.62 * g, 0, 0, 6.2832); c.fill(); }
  const up = 1 - 0.34 * g; wedge(1, up, 1); c.fillStyle = '#17160f'; c.lineWidth = 1.6; c.strokeStyle = '#17160f'; c.stroke(); c.fillStyle = mixTo(tone, '#000000', 0.1); c.fill(); wedge(0.62, up * 0.93, 0.8); c.fillStyle = mixTo(tone, '#fff2c0', 0.2); c.fill();
  if (S > 70) for (const s of [1, -1]) { c.strokeStyle = mixTo(tone, '#000000', 0.66); c.lineWidth = Math.max(1, hw * 0.24); c.beginPath(); c.moveTo(hw * 0.95 * up, hw * 0.6 * s); c.lineTo(-hw * 1.2, hw * 0.72 * s); c.stroke(); const x = hw * 0.95 * up, y = s * hw * 0.52; c.fillStyle = '#efbf45'; c.beginPath(); c.arc(x, y, Math.max(1, hw * 0.21), 0, 6.2832); c.fill(); c.fillStyle = '#14100e'; c.beginPath(); c.arc(x, y, Math.max(0.6, hw * 0.1), 0, 6.2832); c.fill(); }
  c.restore();
}
/** the water about one that swims at the top */
function wake(f: Fig, pts: number[][], S: number) { const c = f.c, seed = f.seed, at = (u: number) => { const a = lerpAt(pts, u - 0.02), b = lerpAt(pts, u + 0.02), m = lerpAt(pts, u), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [m[0], m[1], m[2], (b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  // at the top: water breaking where the back comes through it, in patches, and a wake that spreads and thins behind
    c.strokeStyle = '#eef8f4'; c.lineCap = 'round'; const N = Math.min(150, Math.round(50 + S * 0.5)); for (const w of [0, 1, 2]) { c.lineWidth = [3.4, 2, 1.1][w] * Math.min(1, 0.5 + S / 300); c.globalAlpha = [0.2, 0.45, 0.85][w]; c.beginPath(); for (let i = 0; i < N; i++) { const q = (hash(i, w, 341) + f.t * 0.07) % 1, u = 0.4 - q * 1.35, s = i % 2 ? 1 : -1; if (vn(u * 9 + f.t * 0.3, s * 3 + 7, seed + 347) < 0.34 + 0.2 * q + (w === 2 ? 0.08 : 0)) continue;
        const [x, y, ww, dx, dy] = at(Math.max(-0.49, u)), past = Math.max(0, -0.49 - u), o = ww * (0.86 + 0.3 * hash(i, w, 343)) + S * (0.1 * Math.max(0, 0.15 - u) ** 1.2 + 0.03 * q * (hash(i, w, 344) - 0.4)), l = S * (0.008 + 0.022 * hash(i, w, 345)) * Math.sin(Math.PI * Math.min(1, q * 1.05)), X = x - dy * s * o - dx * past * S, Y = y + dx * s * o - dy * past * S, k = 0.35 * s + 0.5 * (hash(i, w, 346) - 0.5), a = dx * Math.cos(k) + dy * Math.sin(k), b = dy * Math.cos(k) - dx * Math.sin(k); c.moveTo(X - a * l, Y - b * l); c.lineTo(X + a * l, Y + b * l); } c.stroke(); } c.globalAlpha = 1; }
// A swimmer seen from above, painted as a solid thing: its back is a rounded body laid in short strokes, each lit by the way the body turns there to the
// sun; a dark back that pales to the flanks; its own markings; fins with a lit leading edge. The deeper it swims (`deep`, 0 to 1), the more the water's
// own colour lies over it. One that is at the top leaves a wake.
const WATER = '#14496a';
function swimmer(p: Plan, f: Fig, pts: number[][], S: number) { const c = f.c, F = p.fish!, deep = f.deep || 0, base = f.tone || p.tone, tone = mixTo(base, WATER, 0.72 * deep), seed = f.seed;
  const at = (u: number) => { const a = lerpAt(pts, u - 0.02), b = lerpAt(pts, u + 0.02), m = lerpAt(pts, u), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [m[0], m[1], m[2], (b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const soft = 1 - 0.75 * deep, drop = S * (0.1 + 0.1 * (1 - deep)) * (f.top ? 0.22 : 0.6); c.globalAlpha = (f.top ? 0.34 : 0.22) * soft;   // (one at the top lies in the water, not over it: its shade is close about it)
  hull(c, pts.map(q => [q[0] + drop * 0.8, q[1] + drop, q[2] * 1.05])); c.fillStyle = '#04182c'; c.fill(); c.globalAlpha = 1;
  // fins
  const beat = f.phase * 5 + seed; F.fins.forEach(([u, l, back], k) => { for (const s of [1, -1]) { const [x, y, w0, dx, dy] = at(u), sw = 0.24 * Math.sin(beat - k * 1.1), a = Math.atan2(dy, dx) + s * (Math.PI - (Math.PI / 2) * back * 1.25 + sw), L = l * S * 1.22, w = L * (F.coat === 'shell' ? 0.24 : 0.3); c.save(); c.translate(x - dy * s * w0 * 0.66, y + dx * s * w0 * 0.66); c.rotate(a);
      const lead = -s, shape = (z: number) => { c.beginPath(); c.moveTo(0, lead * w * 0.5 * z); c.bezierCurveTo(L * 0.35, lead * w * 0.95 * z, L * 0.8, lead * w * 0.55 * z, L * z, -lead * w * 0.25); c.bezierCurveTo(L * 0.7, -lead * w * 0.5 * z, L * 0.3, -lead * w * 0.62 * z, 0, -lead * w * 0.5 * z); c.closePath(); };
      shape(1); c.fillStyle = mixTo(tone, '#14121e', 0.42); c.fill(); c.save(); c.clip(); c.lineCap = 'round'; for (const [col, lo] of [[mixTo(tone, '#14121e', 0.2), 0], [tone, 1], [mixTo(tone, '#ffe6b0', 0.34 * soft), 2]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(1.3, L * 0.06); c.beginPath(); const m = Math.min(34, Math.round(L * 0.7)); for (let i = 0; i < m; i++) { const q = hash(seed + i, k, 311 + lo), v = hash(seed + i, k, 314 + lo) * 2 - 1; if (lo === 2 ? v * lead < 0.35 : lo === 1 ? v * lead < -0.3 : false) continue; const X = q * L, Y = v * w * 0.8 * (1 - q * 0.6); c.moveTo(X - L * 0.07, Y); c.lineTo(X + L * 0.07, Y - lead * L * 0.012); } c.stroke(); } c.restore(); c.restore(); } });
  const edge = mixTo(tone, '#0c1420', 0.62), limb = (P: number[][], w0: number, w1: number) => { c.lineCap = 'round'; for (const [col, k] of [[edge, 1.5], [mixTo(tone, '#e9dcb4', 0.12), 1]] as [string, number][]) { c.strokeStyle = col; for (let i = 1; i < P.length; i++) { c.lineWidth = Math.max(0.7, (w0 + (w1 - w0) * i / P.length) * k + (k > 1 ? 0.8 : 0)); c.beginPath(); c.moveTo(P[i - 1][0], P[i - 1][1]); c.lineTo(P[i][0], P[i][1]); c.stroke(); } } };
  // (a curved part that leaves the body at `u`, on side `s`: `a0` the way it sets out from the body's own line, `turn` how it bends, `l` its length)
  const curl = (u: number, s: number, a0: number, turn: number, l: number, off = 0.7) => { const [x, y, w, dx, dy] = at(u), P: number[][] = []; let X = x - dy * s * w * off, Y = y + dx * s * w * off, a = Math.atan2(dy, dx) + s * a0; for (let i = 0; i <= 9; i++) { P.push([X, Y]); X += Math.cos(a) * l * S / 9; Y += Math.sin(a) * l * S / 9; a += s * turn / 9; } return P; };
  if (F.spike) { const [x, y, , dx, dy] = at(-0.14); limb([[x, y], [x - dx * F.spike * S * 0.5, y - dy * F.spike * S * 0.5], [x - dx * F.spike * S, y - dy * F.spike * S]], S * 0.035, S * 0.006); }
  if (F.fluke) for (const s of [1, -1]) { const [x, y, , dx, dy] = at(-0.47), l = F.fluke * S * (1 + 0.12 * Math.sin(beat)); c.beginPath(); c.moveTo(x + dx * l * 0.5, y + dy * l * 0.5); c.quadraticCurveTo(x - dy * s * l * 0.7, y + dx * s * l * 0.7, x - dx * l * 0.55 - dy * s * l * 1.35, y - dy * l * 0.55 + dx * s * l * 1.35); c.quadraticCurveTo(x - dx * l * 0.3 - dy * s * l * 0.5, y - dy * l * 0.3 + dx * s * l * 0.5, x - dx * l * 0.22, y - dy * l * 0.22); c.closePath(); c.fillStyle = mixTo(tone, '#1a1830', s * (SUN[0] * -dy + SUN[1] * dx) > 0 ? 0.1 : 0.4); c.fill(); }
  for (const [u, l, back] of F.horns || []) for (const s of [1, -1]) limb(curl(u, s, back, 0.42, l), S * 0.022, S * 0.004);
  if (F.feelers) for (const s of [1, -1]) limb(curl(0.42, s, 0.35 + 0.08 * Math.sin(beat * 0.6), 0.7, F.feelers, 0.4), Math.max(0.8, S * 0.008), 0.6);
  if (F.arms) for (const s of [1, -1]) { const A = curl(0.35, s, 0.55 + 0.1 * Math.sin(beat * 0.5), -1.9, F.arms, 0.5); limb(A, S * 0.034, S * 0.012); c.strokeStyle = edge; c.lineWidth = Math.max(0.6, S * 0.006); c.beginPath(); for (let i = 1; i < 9; i++) { const [x0, y0] = A[i - 1], [x1, y1] = A[i], d = Math.hypot(x1 - x0, y1 - y0) || 1; c.moveTo(x1, y1); c.lineTo(x1 + (y1 - y0) / d * s * S * 0.035, y1 - (x1 - x0) / d * s * S * 0.035); } c.stroke(); }
  if (F.trunk) { const T = curl(0.28, 1, 0.2 * Math.sin(beat * 0.4), 0.9 * Math.sin(beat * 0.3), F.trunk, 0); limb(T, S * 0.026, S * 0.016); const [x, y] = T[9], a = Math.atan2(y - T[8][1], x - T[8][0]); for (const s of [1, -1]) limb([[x, y], [x + Math.cos(a + s * 0.6) * S * 0.04, y + Math.sin(a + s * 0.6) * S * 0.04]], S * 0.016, S * 0.006); }
  if (F.saw) { const a = at(0.29), b = at(0.5); c.strokeStyle = edge; c.lineWidth = Math.max(0.8, S * 0.007); c.beginPath(); for (let i = 0; i < 15; i++) { const u = i / 14, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, l = S * 0.024; c.moveTo(x - a[4] * l, y + a[3] * l); c.lineTo(x + a[4] * l, y - a[3] * l); } c.stroke(); }
  // the back: strokes along the body
  hull(c, pts.map(q => [q[0], q[1], q[2] + 0.8])); c.fillStyle = mixTo(mixTo(tone, '#0c1420', 0.62), WATER, f.top ? 0.45 : 0); c.fill();
  const tones = [mixTo(tone, '#0f1026', 0.6), mixTo(tone, '#1a1830', 0.36), mixTo(tone, '#26222e', 0.14), mixTo(tone, '#d8c79a', 0.14), mixTo(tone, '#f4d9a0', 0.4 * (0.4 + 0.6 * soft)), mixTo(tone, '#fff0c8', 0.68 * (0.3 + 0.7 * soft))], dark = mixTo(tone, '#0d0f1c', 0.4), pale = mixTo(tone, '#e9dcb4', 0.36 * soft), B: Record<string, number[]> = {}, G = Math.max(2.5, S / 74);
  const rows = Math.round(S / G), sunx = SUN[0], suny = SUN[1]; for (let i = 0; i <= rows; i++) { const u = -0.495 + 0.99 * i / rows, [x, y, w, dx, dy] = at(u), m = Math.max(1, Math.round(w * 2 / G * 1.25)); for (let j = 0; j < m; j++) { const h1 = hash(i, j + seed * 40, 321), h2 = hash(i, j + seed * 40, 323), h3 = hash(i, j + seed * 40, 325), v = ((j + h1) / m) * 2 - 1, nx = -dy * v, ny = dx * v, z = Math.sqrt(Math.max(0, 1 - v * v)); if (w < 1.6 && j) continue;
      const lit = (nx * sunx + ny * suny) * 0.95 + z * 0.42 - 0.08 + (h3 - 0.5) * 0.42; let k = Math.max(0, Math.min(5, Math.floor((lit + 0.62) * 3.6))), col = tones[k];
      if (F.coat === 'mottle') { const q = vn(u * 26 + 9, v * 2.4 + 5, seed + 331); if (Math.abs(v) < 0.72 && q > 0.56) col = k > 3 ? tones[2] : dark; else if (Math.abs(v) > 0.7 && k > 1) col = pale; }
      if (F.coat === 'shell') { const row = Math.abs(v) < 0.36 ? 0 : 0.5, q = (u + 0.5) * 7.5 + row, edge = Math.abs(q - Math.round(q)) < 0.13 || Math.abs(Math.abs(v) - 0.36) < 0.05; if (u < F.head - 0.06) col = edge ? tones[1] : Math.abs(v) > 0.86 ? pale : tones[Math.min(5, k + (hash(Math.round(q - 0.5), Math.sign(v) * (row ? 1 : 0), seed) > 0.55 ? 1 : 0))]; }
      if (F.coat === 'rings') { const q = u * 24; if (Math.abs(q - Math.round(q)) < 0.2) col = tones[Math.max(0, k - 2)]; }
      if (F.coat === 'ribs') { const q = u * 19, mid = Math.abs(v) < 0.34; if (Math.abs(Math.abs(v) - 0.36) < 0.05) col = dark; else if (u < F.head && Math.abs(q - Math.round(q)) < 0.22) col = dark; else if (mid) col = tones[Math.min(5, k + 1)]; }
      if (F.coat === 'scales') { const q = u * 15 + (Math.round(v * 5) % 2 ? 0.5 : 0); if (Math.abs(q - Math.round(q)) < 0.18) col = tones[Math.max(0, k - 2)]; else if (h3 > 0.8) col = tones[Math.min(5, k + 2)]; }
      // (at the top only its back is dry: the water lies over its sides and its tail)
      if (f.top) { const s = Math.round(4 * Math.max(0, Math.min(1, v * v * 0.85 + Math.max(0, -0.06 - u) * 1.9 + (h2 - 0.5) * 0.3))) / 4; if (s) col = mixTo(col, WATER, 0.62 * s); }
      const X = x - dy * v * w * 0.93, Y = y + dx * v * w * 0.93, l = G * (0.55 + 0.6 * h2), bend = (h2 - 0.5) * 0.5, ex = dx * Math.cos(bend) - dy * Math.sin(bend), ey = dy * Math.cos(bend) + dx * Math.sin(bend); (B[col] ||= []).push(X - ex * l, Y - ey * l, X + ex * l, Y + ey * l); } }
  c.lineCap = 'round'; c.lineWidth = G * 1.12; for (const [col, b] of Object.entries(B)) { c.strokeStyle = col; c.beginPath(); for (let i = 0; i < b.length; i += 4) { c.moveTo(b[i], b[i + 1]); c.lineTo(b[i + 2], b[i + 3]); } c.stroke(); }
  if (F.plates) { c.strokeStyle = mixTo(tone, '#0d0f1c', 0.6); c.lineWidth = Math.max(1, S * 0.009); c.beginPath(); for (const [u, bow] of [[F.head, -0.05], [F.head + 0.15, 0.03]]) { const [x, y, w, dx, dy] = at(u); c.moveTo(x - dy * w * 0.96, y + dx * w * 0.96); c.quadraticCurveTo(x + dx * bow * S, y + dy * bow * S, x + dy * w * 0.96, y - dx * w * 0.96); } const a = at(F.head), b = at(F.head + 0.36); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  // a fin that stands up from its back is seen edge on, a thin blade with its shadow
  if (F.dorsal != null) { const [x, y, , dx, dy] = at(F.dorsal), l = S * 0.055; c.fillStyle = mixTo(tone, '#0d0f1c', 0.5); c.beginPath(); c.moveTo(x + dx * l, y + dy * l); c.quadraticCurveTo(x - dy * l * 0.2, y + dx * l * 0.2, x - dx * l * 1.3, y - dy * l * 1.3); c.quadraticCurveTo(x + dy * l * 0.34, y - dx * l * 0.34, x + dx * l, y + dy * l); c.fill(); }
  // the head: a line of the jaw on each side, and its eyes
  const [ex, ey, ew, hx, hy] = at(F.long ? F.head + 0.085 : 0.38); if (F.long) { c.strokeStyle = mixTo(tone, '#0d0f1c', 0.6); c.lineWidth = Math.max(0.8, S * 0.0045); for (const s of [1, -1]) { c.beginPath(); for (let i = 0; i <= 5; i++) { const [x, y, w, dx, dy] = at(F.head + 0.05 + (0.47 - F.head) * i / 5); c.lineTo(x - dy * s * w * 0.72, y + dx * s * w * 0.72); } c.stroke(); } }
  if (F.five) { const [x, y, w, dx, dy] = at(0.24); for (const [o, q] of [[0.7, 0], [-0.7, 0], [0.3, 0.05], [-0.3, 0.05], [0, -0.03]]) { const X = x - dy * o * w + dx * q * S, Y = y + dx * o * w + dy * q * S; c.fillStyle = '#12100f'; c.beginPath(); c.arc(X, Y, S * 0.017, 0, 6.2832); c.fill(); c.fillStyle = '#d8b46a'; c.beginPath(); c.arc(X + SUN[0] * S * 0.005, Y + SUN[1] * S * 0.005, S * 0.008, 0, 6.2832); c.fill(); } }
  if (F.stalks) for (const s of [1, -1]) { const A = curl(0.3, s, 1.1, 0.1, 0.075, 0.8); limb(A, S * 0.02, S * 0.018); const [x, y] = A[9]; c.fillStyle = '#12100f'; c.beginPath(); c.arc(x, y, S * 0.024, 0, 6.2832); c.fill(); c.fillStyle = '#d8b46a'; c.beginPath(); c.arc(x + SUN[0] * S * 0.007, y + SUN[1] * S * 0.007, S * 0.01, 0, 6.2832); c.fill(); }
  // (small and dark, on the sides of the head, where they are; they had been two yellow rings on top, and every animal looked like a toy: a judge, 22 Dec 2026)
  const er = Math.max(0.7, Math.min(S * 0.0075, ew * 0.17)), ea = Math.atan2(hy, hx); if (S > 46 && (F.coat !== 'rings' && F.coat !== 'scales' || F.long)) for (const s of [1, -1]) { const x = ex - hy * s * ew * 0.8, y = ey + hx * s * ew * 0.8; c.fillStyle = '#0e0d10'; c.beginPath(); c.ellipse(x, y, er * 1.5, er * 0.95, ea, 0, 6.2832); c.fill(); if (S > 150) { c.fillStyle = mixTo('#cfd8d2', WATER, 0.6 * deep); c.beginPath(); c.arc(x + SUN[0] * er * 0.45, y + SUN[1] * er * 0.45, er * 0.3, 0, 6.2832); c.fill(); } }
  if (deep > 0.02) { c.globalAlpha = 0.3 * deep; hull(c, pts.map(q => [q[0], q[1], q[2] + 1.5])); c.fillStyle = WATER; c.fill(); c.globalAlpha = 1; }
  if (f.top) wake(f, pts, S); }
// A fish or a shrimp-like animal seen from above through clear water: its shadow on the bottom, its fins sculling, a dark back that pales to the
// flanks, plates over the head of an armoured one, scales down the back of the others, and two eyes.
function fishBody(p: Plan, f: Fig, pts: number[][], S: number) { const c = f.c, F = p.fish!, tone = f.tone || p.tone, n = pts.length, dirAt = (u: number): [number[], number, number] => { const a = lerpAt(pts, u - 0.03), b = lerpAt(pts, u + 0.03), m = lerpAt(pts, u), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [m, (b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const drop = S * 0.16; hull(c, pts.map(q => [q[0] + drop * 0.8, q[1] + drop, q[2]])); c.fillStyle = 'rgba(6,34,50,.26)'; c.fill();
  const scull = Math.sin(f.phase * 4.4 + f.seed); for (const [u, l, back] of F.fins) for (const s of [1, -1]) { const [m, dx, dy] = dirAt(u), a = Math.atan2(dy, dx) + s * (Math.PI - (Math.PI / 2) * back * 1.25 + 0.18 * scull), bx = m[0] - dy * s * m[2] * 0.7, by = m[1] + dx * s * m[2] * 0.7, L = l * S * 1.25, w = L * 0.34; c.save(); c.translate(bx, by); c.rotate(a); c.beginPath(); c.moveTo(0, -w * 0.45); c.quadraticCurveTo(L * 0.6, -w, L, 0); c.quadraticCurveTo(L * 0.6, w, 0, w * 0.45); c.closePath(); c.fillStyle = shade(tone, -0.24); c.globalAlpha = 0.88; c.fill(); c.globalAlpha = 1; if (S > 60) { c.strokeStyle = shade(tone, -0.5); c.lineWidth = 0.8; c.beginPath(); for (const k of [-0.4, 0, 0.4]) { c.moveTo(L * 0.15, w * k * 0.6); c.lineTo(L * 0.85, w * k * 0.7); } c.stroke(); } c.restore(); }
  hull(c, pts.map(q => [q[0], q[1], q[2] + 1])); c.fillStyle = 'rgba(14,22,28,.9)'; c.fill(); hull(c, pts); c.fillStyle = shade(tone, 0.12); c.fill(); hull(c, pts.map(q => [q[0], q[1], q[2] * 0.66])); c.fillStyle = shade(tone, -0.16); c.fill();
  if (S > 26) { c.strokeStyle = shade(tone, -0.48); c.lineWidth = Math.max(0.8, S * 0.008); c.beginPath(); const across = (u: number, k: number, bow = 0) => { const [m, dx, dy] = dirAt(u), w = m[2] * k; c.moveTo(m[0] - dy * w, m[1] + dx * w); c.quadraticCurveTo(m[0] + dx * bow * S, m[1] + dy * bow * S, m[0] + dy * w, m[1] - dx * w); };
    if (F.shrimp) for (let u = -0.42; u < 0; u += 0.07) across(u, 0.95, -0.02); else if (F.plates) { across(F.head, 0.98, -0.05); across(F.head + 0.15, 0.98, 0.03); const [a] = dirAt(F.head), [b] = dirAt(F.head + 0.36); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); for (let u = F.head - 0.07; u > -0.4; u -= 0.05) across(u, 0.5, 0.02); } else for (let u = F.head; u > -0.44; u -= 0.045) across(u, 0.72, 0.025); c.stroke();
    // light along its back
    c.strokeStyle = shade(tone, 0.5); c.globalAlpha = 0.5; c.lineWidth = Math.max(1, S * 0.014); c.beginPath(); for (let i = Math.round(n * 0.3); i < n - 1; i++) { const q = pts[i]; c.lineTo(q[0] - q[2] * 0.22, q[1] - q[2] * 0.3); } c.stroke(); c.globalAlpha = 1; }
  if (F.shrimp) { const [m, dx, dy] = dirAt(-0.47), l = S * 0.13; c.strokeStyle = shade(tone, -0.2); c.lineWidth = Math.max(1, S * 0.02); c.beginPath(); for (const s of [0.45, 0, -0.45]) { c.moveTo(m[0], m[1]); c.lineTo(m[0] - (dx * Math.cos(s) - dy * Math.sin(s)) * l, m[1] - (dy * Math.cos(s) + dx * Math.sin(s)) * l); } const [h, hx, hy] = dirAt(0.44); c.moveTo(h[0], h[1]); for (const s of [0.35, -0.35]) { c.moveTo(h[0], h[1]); c.lineTo(h[0] + (hx * Math.cos(s) - hy * Math.sin(s)) * S * 0.2, h[1] + (hy * Math.cos(s) + hx * Math.sin(s)) * S * 0.2); } c.stroke(); }
  if (S > 16) for (const s of [1, -1]) { const [m, dx, dy] = dirAt(F.jaw ? 0.36 : 0.38), r = Math.max(0.9, S * (p === PLANS.whiptail ? 0.026 : 0.018)), x = m[0] - dy * s * m[2] * 0.78, y = m[1] + dx * s * m[2] * 0.78; c.fillStyle = '#e6d8a4'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); c.fillStyle = '#0e1216'; c.beginPath(); c.arc(x, y, r * 0.6, 0, 6.2832); c.fill(); } }
// A turtle seen from above: a domed shell of plates, lit from one side, with a head and four flat limbs that row as it goes. `len` is the shell's.
function shell(p: Plan, f: Fig) {
  const c = f.c, S = f.len * f.ppm, tone = f.tone || p.tone, row = f.gait || f.wet ? Math.sin(f.phase * 6.2832) * 0.3 : 0; c.save(); c.translate(f.sx, f.sy); c.rotate(-f.h);
  if (!f.wet) { c.fillStyle = 'rgba(18,16,30,.3)'; c.beginPath(); c.ellipse(S * 0.05, S * 0.08, S * 0.53, S * 0.45, 0, 0, 6.2832); c.fill(); }
  const skin = shade(tone, -0.3); for (const [x, y, a, l] of [[0.3, 1, 0.75, 0.24], [-0.32, 1, 2.3, 0.17], [0.3, -1, -0.75, 0.24], [-0.32, -1, -2.3, 0.17]]) { c.save(); c.translate(x * S, y * S * 0.34); c.rotate(a + row * y * (x > 0 ? 1 : -1)); c.fillStyle = skin; c.beginPath(); c.ellipse(S * l * 0.5, 0, S * l * 0.62, S * 0.062, 0, 0, 6.2832); c.fill(); c.restore(); }
  c.fillStyle = skin; c.beginPath(); c.ellipse(S * 0.56, 0, S * 0.115, S * 0.072, 0, 0, 6.2832); c.fill();
  c.fillStyle = '#16150f'; c.beginPath(); c.ellipse(0, 0, S * 0.51, S * 0.43, 0, 0, 6.2832); c.fill(); c.fillStyle = shade(tone, -0.12); c.beginPath(); c.ellipse(0, 0, S * 0.495, S * 0.415, 0, 0, 6.2832); c.fill();
  c.fillStyle = shade(tone, 0.16); c.beginPath(); c.ellipse(-0.02 * S, -0.03 * S, S * 0.38, S * 0.31, 0, 0, 6.2832); c.fill();
  if (S > 16) { c.strokeStyle = shade(tone, -0.5); c.lineWidth = Math.max(0.7, S * 0.013); c.beginPath(); const X = [-0.36, -0.2, -0.02, 0.17, 0.34], w = [0.05, 0.12, 0.14, 0.12, 0.05]; for (const s of [1, -1]) { X.forEach((x, i) => { const y = s * w[i] * S; if (i) c.lineTo(x * S, y); else c.moveTo(x * S, y); }); for (let i = 1; i < 4; i++) { const e = Math.sqrt(1 - (X[i] * 1.12 / 0.5) ** 2) * 0.41; c.moveTo(X[i] * S, s * w[i] * S); c.lineTo(X[i] * 1.12 * S, s * e * S); } } for (let i = 0; i < 4; i++) { const x = (X[i] + X[i + 1]) / 2, y = (w[i] + w[i + 1]) / 2 * 0.86; c.moveTo(x * S, -y * S); c.lineTo(x * S, y * S); } c.stroke();
    c.strokeStyle = shade(tone, 0.42); c.lineWidth = Math.max(0.8, S * 0.02); c.lineCap = 'round'; c.globalAlpha = 0.55; c.beginPath(); for (let j = 0; j < 9; j++) { const a = 3.6 + j * 0.24, r = 0.2 + 0.13 * hash(f.seed, j, 151); c.moveTo(Math.cos(a) * r * S, Math.sin(a) * r * 0.84 * S); c.lineTo(Math.cos(a) * (r + 0.07) * S, Math.sin(a) * (r + 0.07) * 0.84 * S); } c.stroke(); c.globalAlpha = 1; }
  c.restore(); }
// Something that stands or lies in one place, painted in strokes as the animals are: it leans and sways with the water, all of its kind the same way.
function rooted(p: Plan, f: Fig) { const c = f.c, S = f.len * f.ppm, tone = f.tone || p.tone, sd = f.seed * 13 + Math.round(f.sx * 0 + f.len * 1000), x = f.sx, y = f.sy, lean = 0.2 + 0.07 * Math.sin(f.t * 0.7 + f.len * 3 + f.seed), dk = mixTo(tone, '#0c1420', 0.62), lo = mixTo(tone, '#1a1830', 0.36), hi = mixTo(tone, '#fff0c8', 0.42), md = mixTo(tone, '#e9dcb4', 0.12);
  const blade = (x0: number, y0: number, a: number, l: number, w: number, col: string) => { const X = x0 + Math.cos(a) * l, Y = y0 + Math.sin(a) * l, mx = x0 + Math.cos(a) * l * 0.5, my = y0 + Math.sin(a) * l * 0.5, nx = -Math.sin(a) * w, ny = Math.cos(a) * w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx, my + ny, X, Y); c.quadraticCurveTo(mx - nx, my - ny, x0, y0); c.closePath(); c.fillStyle = col; c.fill(); };
  // (a frond: a row of side branches on each side of a midline that bends; the side that faces the light is paler)
  const frond = (x0: number, y0: number, a: number, l: number, w: number, bend: number) => { const n = Math.max(6, Math.min(16, Math.round(l / 5))), Q: number[][] = []; let X = x0, Y = y0, A = a; for (let i = 0; i <= n; i++) { Q.push([X, Y, A]); X += Math.cos(A) * l / n; Y += Math.sin(A) * l / n; A += bend / n; }
    for (const pass of [0, 1]) for (let i = 0; i <= n; i++) { const u = i / n, L = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + 0.88 * u)), 0.7), [qx, qy, qa] = Q[i]; for (const s of [1, -1]) { const b = qa + s * (1.05 - 0.5 * u), sun = Math.cos(b) * SUN[0] + Math.sin(b) * SUN[1]; if (!pass) blade(qx, qy, b, L * 1.14 + 1, l / n * 0.95 + 1, dk); else blade(qx, qy, b, L, l / n * 0.72, sun > 0.25 ? hi : sun > -0.35 ? (i % 2 ? md : tone) : lo); } }
    c.strokeStyle = dk; c.lineWidth = Math.max(0.7, l * 0.012); c.beginPath(); Q.forEach(([qx, qy], i) => i ? c.lineTo(qx, qy) : c.moveTo(qx, qy)); c.stroke(); };
  const stem = (l: number, w: number): [number, number, number] => { const X = x + l * lean, Y = y - l; c.lineCap = 'round'; for (const [col, k] of [[dk, 2], [md, 1]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(0.8, w * k); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * lean * 0.2, y - l * 0.5, X, Y); c.stroke(); } return [X, Y, -Math.PI / 2 + lean * 1.5]; };
  if (p.form === 'heap') return;
  if (p.form === 'jelly') { const q = 0.5 + 0.5 * Math.sin(f.t * 1.3 + f.seed), R = S / 2 * (0.88 + 0.12 * q); c.globalAlpha = 0.2; c.fillStyle = '#0c3040'; c.beginPath(); c.ellipse(x + S * 0.16, y + S * 0.22, R, R * 0.9, 0, 0, 6.2832); c.fill(); c.globalAlpha = 0.34; c.fillStyle = tone; c.beginPath(); for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.2832, k = R * (1 + 0.05 * Math.cos(a * 8)); c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.92); } c.fill(); c.globalAlpha = 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.8, S * 0.014); c.stroke(); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; c.moveTo(x + Math.cos(a) * R * 0.42, y + Math.sin(a) * R * 0.38); c.lineTo(x + Math.cos(a) * R * 0.86, y + Math.sin(a) * R * 0.8); } c.stroke(); c.fillStyle = mixTo(tone, '#d8a0b0', 0.6); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5; c.beginPath(); c.ellipse(x + Math.cos(a) * R * 0.2, y + Math.sin(a) * R * 0.18, R * 0.15, R * 0.1, a, 0, 6.2832); c.fill(); } c.globalAlpha = 1; return; }
  if (p.form === 'spindle') { const a = -f.h, l = S / 2; c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.92); const n = Math.max(7, Math.min(18, Math.round(S / 5))); for (const pass of [0, 1]) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, L = S * 0.2 * Math.pow(Math.max(0, 1 - u * u), 0.6) + S * 0.015; for (const s of [1, -1]) { const b = s * (Math.PI / 2 - 0.5 * u), wa = b + a, sun = Math.cos(wa) * SUN[0] + Math.sin(wa) * SUN[1]; blade(u * l * 0.94 + (s > 0 ? S / n * 0.45 : 0), 0, b, pass ? L : L * 1.12 + 1, S / n * (pass ? 0.72 : 0.95) + (pass ? 0 : 0.8), !pass ? dk : sun > 0.2 ? hi : sun > -0.4 ? (i % 2 ? md : tone) : lo); } } c.restore(); return; }
  if (p.form === 'leaf') { c.fillStyle = dk; c.beginPath(); c.ellipse(x, y, S * 0.1, S * 0.06, 0, 0, 6.2832); c.fill(); c.fillStyle = md; c.beginPath(); c.ellipse(x - 0.5, y - 0.6, S * 0.075, S * 0.04, 0, 0, 6.2832); c.fill(); const [X, Y, a] = stem(S * 0.3, S * 0.026); frond(X, Y, a, S * 0.72, S * 0.21, 0.34 + 0.12 * Math.sin(f.t * 0.7 + f.len * 3)); return; }
  if (p.form === 'bush') { for (let i = 0; i < 7; i++) { const u = (i * 3 % 7) / 6 * 2 - 1; frond(x + u * S * 0.05, y, -Math.PI / 2 + u * 1.15 + lean * 0.5, S * (0.62 + 0.14 * hash(sd, i, 501)) * (1 - 0.2 * u * u), S * 0.13, u * 0.5); } return; }
  if (p.form === 'mop') { const [X, Y, a] = stem(S * 0.5, S * 0.03); for (let i = 0; i < 9; i++) { const u = (i * 4 % 9) / 8 * 2 - 1; blade(X, Y, a + u * 1.25, S * 0.5 * (1 - 0.25 * u * u) + 1.5, S * 0.085, dk); blade(X, Y, a + u * 1.25, S * 0.48 * (1 - 0.25 * u * u), S * 0.055, u * SUN[0] > 0.2 ? hi : u * SUN[0] > -0.4 ? md : lo); } return; }
  if (p.form === 'cone') { const h = S * 0.9, w = S * 0.27, X = x + h * lean * 0.5; for (const [k, col] of [[1.5, dk], [0, tone]] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + k); c.lineTo(X - w - k, y - h); c.ellipse(X, y - h, w + k, w * 0.42 + k, 0, Math.PI, 0, true); c.closePath(); c.fill(); } for (let i = 0; i < 16; i++) { const u = (hash(sd, i, 503) * 2 - 1) * 0.88, a = 0.25 + 0.7 * hash(sd, i, 505), s = -u * (SUN[0] < 0 ? 1 : -1); c.strokeStyle = s > 0.2 ? hi : s > -0.4 ? md : lo; c.lineWidth = Math.max(1, S * 0.035); c.beginPath(); c.moveTo(x + (X - x + u * w) * a, y - h * a); c.lineTo(x + (X - x + u * w) * Math.min(1, a + 0.16), y - h * Math.min(1, a + 0.16)); c.stroke(); } c.fillStyle = hi; c.beginPath(); c.ellipse(X, y - h, w * 0.96, w * 0.38, 0, 0, 6.2832); c.fill(); c.fillStyle = lo; c.beginPath(); c.ellipse(X, y - h, w * 0.6, w * 0.22, 0, 0, 6.2832); c.fill(); return; }
  if (p.form === 'sponge') { const arm = (x0: number, y0: number, a: number, l: number, w: number, d: number) => { const X = x0 + Math.cos(a) * l, Y = y0 + Math.sin(a) * l; c.lineCap = 'round'; for (const [col, k, o] of [[dk, w + 2.4, 0], [tone, w, 0], [hi, w * 0.36, 0.22]] as [string, number, number][]) { c.strokeStyle = col; c.lineWidth = Math.max(0.8, k); c.beginPath(); c.moveTo(x0 + SUN[0] * w * o, y0 + SUN[1] * w * o); c.lineTo(X + SUN[0] * w * o, Y + SUN[1] * w * o); c.stroke(); } if (d) for (const s of [1, -1]) if (hash(sd, d * 7 + s, Math.round(l)) < 0.85) arm(X, Y, a + s * 0.42 + lean * 0.12, l * 0.74, w * 0.84, d - 1); else { c.fillStyle = dk; c.beginPath(); c.arc(X, Y, w * 0.26, 0, 6.2832); c.fill(); } };
    for (const s of [-0.5, 0.45, 0]) arm(x, y, -Math.PI / 2 + s + lean * 0.4, S * 0.3, S * 0.085, 2); return; }
  if (p.form === 'coil') { const R = S / 2; c.fillStyle = 'rgba(8,24,36,.3)'; c.beginPath(); c.ellipse(x + R * 0.2, y + R * 0.24, R, R * 0.92, 0, 0, 6.2832); c.fill(); c.fillStyle = dk; c.beginPath(); c.arc(x, y, R + 0.8, 0, 6.2832); c.fill(); c.lineCap = 'round'; for (let i = 0; i < 62; i++) { const u = i / 62, a = f.h + u * 6.2832 * 2.6, r = R * Math.pow(1 - u, 0.9) * 0.82, w = R * 0.34 * (1 - u * 0.8), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, s = Math.cos(a) * SUN[0] + Math.sin(a) * SUN[1]; c.strokeStyle = s > 0.35 ? hi : s > -0.35 ? (i % 2 ? md : tone) : lo; c.lineWidth = Math.max(0.9, R * 0.1); c.beginPath(); c.moveTo(X - Math.cos(a) * w * 0.5, Y - Math.sin(a) * w * 0.5); c.lineTo(X + Math.cos(a) * w * 0.5, Y + Math.sin(a) * w * 0.5); c.stroke(); } } }
// A giant millipede from above: plate after plate, each lit on the side towards the sun, over two rows of legs whose steps run along it in waves.
const crawl = (f: Fig) => { const S = f.len * f.ppm, n = 28, Q: number[][] = []; for (let i = 0; i <= n; i++) { const u = i / n - 0.5, w = Math.sin(u * 7 + f.phase * 2.2 + f.seed) * 0.05 * S, a = f.h; Q.push([f.sx + Math.cos(a) * u * S + Math.sin(a) * w, f.sy - Math.sin(a) * u * S + Math.cos(a) * w]); } return Q; };
function millipede(p: Plan, f: Fig) { const c = f.c, S = f.len * f.ppm, tone = f.tone || p.tone, Q = crawl(f), n = Q.length - 1, dk = mixTo(tone, '#0c1420', 0.62), lo = mixTo(tone, '#1a1830', 0.34), hi = mixTo(tone, '#ffe2a8', 0.5); c.lineCap = 'round';
  for (let i = 1; i < n; i++) { const [x, y] = Q[i], a = Math.atan2(Q[i + 1][1] - Q[i - 1][1], Q[i + 1][0] - Q[i - 1][0]); for (const s of [1, -1]) { const st = 0.45 * Math.sin(i * 0.9 - f.phase * 6.28 * (f.gait || 0) + (s > 0 ? 0 : 1)), b = a + s * (1.57 + st * 0.6), l = S * 0.185; c.strokeStyle = dk; c.lineWidth = Math.max(0.8, S * 0.013); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); } }
  for (let i = 0; i <= n; i++) { const [x, y] = Q[i], j = Math.min(n, i + 1), k = Math.max(0, i - 1), a = Math.atan2(Q[j][1] - Q[k][1], Q[j][0] - Q[k][0]), u = i / n, hw = S * 0.125 * Math.min(1, 0.55 + 3 * u, 0.5 + 4 * (1 - u)), nx = -Math.sin(a), ny = Math.cos(a), side = nx * SUN[0] + ny * SUN[1] > 0 ? 1 : -1, W = Math.max(1, S / n * 0.92);
    const bar = (v0: number, v1: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + nx * hw * v0, y + ny * hw * v0); c.quadraticCurveTo(x + Math.cos(a) * W * 0.5, y + Math.sin(a) * W * 0.5, x + nx * hw * v1, y + ny * hw * v1); c.stroke(); };
    c.lineCap = 'butt'; bar(-1.08, 1.08, W * 1.25, dk); bar(-1, 1, W * 0.86, i % 2 ? tone : mixTo(tone, '#e9dcb4', 0.1)); if (S > 34) { c.strokeStyle = lo; c.lineWidth = W * 0.8; c.beginPath(); c.moveTo(x - nx * hw * side * 0.95, y - ny * hw * side * 0.95); c.lineTo(x - nx * hw * side * 0.45, y - ny * hw * side * 0.45); c.stroke(); c.strokeStyle = hi; c.lineWidth = Math.max(0.8, W * 0.4); c.beginPath(); c.moveTo(x + nx * hw * side * 0.2, y + ny * hw * side * 0.2); c.lineTo(x + nx * hw * side * 0.72, y + ny * hw * side * 0.72); c.stroke(); } }
  const [x, y] = Q[n], a = Math.atan2(y - Q[n - 1][1], x - Q[n - 1][0]); c.lineCap = 'round'; c.strokeStyle = dk; c.lineWidth = Math.max(0.8, S * 0.012); for (const s of [1, -1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + s * 0.3) * S * 0.08, y + Math.sin(a + s * 0.3) * S * 0.08, x + Math.cos(a + s * 0.7) * S * 0.13, y + Math.sin(a + s * 0.7) * S * 0.13); c.stroke(); } }
// A person, seen from up on a rise: head, shoulders, arms and legs that walk. What these people wore or how they looked is not known, so nobody is given
// anything but a plain wrap; `load`, two long poles dragged behind; `child`, a small child on the hip.
function person(f: Fig, load: boolean, child: boolean) { const c = f.c, S = f.len * f.ppm * UP * 1.3, x = f.sx, y = f.sy, dir = Math.cos(f.h) < 0 ? -1 : 1, g = f.gait || 0, ph = f.phase * 6.2832, sw = Math.sin(ph) * g + 0.42 * (1 - g), skin = ['#7a4e34', '#6b432c', '#8a5a3c'][f.seed % 3], hair = '#1b1512', wrap = f.tone || '#8a7458', w = (k: number) => Math.max(0.9, S * k);
  const ln = (col: string, k: number, P: number[][]) => { c.strokeStyle = col; c.lineWidth = w(k); c.lineCap = c.lineJoin = 'round'; c.beginPath(); P.forEach((q, i) => i ? c.lineTo(x + q[0] * S * dir, y - q[1] * S) : c.moveTo(x + q[0] * S * dir, y - q[1] * S)); c.stroke(); }, dot = (col: string, X: number, Y: number, k: number, e = 1) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + X * S * dir, y - Y * S, w(k), w(k * e), 0, 0, 6.2832); c.fill(); };
  if (load) { for (const o of [0, 0.05]) ln('#5a452f', 0.022, [[0.06, 0.52 + o], [-1.15, o * 0.6]]); ln('#6d5638', 0.09, [[-0.5, 0.29], [-0.86, 0.15]]); ln('#a08860', 0.05, [[-0.52, 0.33], [-0.84, 0.2]]); }
  ln(mixTo(skin, '#1a1830', 0.4), 0.07, [[0, 0.46], [-0.09 * sw + 0.02, 0.24], [-0.24 * sw, 0.02]]); ln(mixTo(skin, '#1a1830', 0.4), 0.05, [[0.02, 0.77], [0.15 * sw, 0.61], [0.22 * sw + 0.05, 0.48]]);
  ln(skin, 0.075, [[0, 0.46], [0.13 * sw + 0.02, 0.25], [0.24 * sw, 0.02]]);
  ln(mixTo(wrap, '#0c1420', 0.6), 0.19, [[0.01, 0.75], [0, 0.6], [0, 0.47]]); ln(mixTo(wrap, '#0c1420', 0.6), 0.23, [[-0.02, 0.75], [0.02, 0.75]]); ln(wrap, 0.15, [[0.01, 0.75], [0, 0.6], [0, 0.47]]); ln(wrap, 0.19, [[-0.02, 0.75], [0.02, 0.75]]); ln(wrap, 0.19, [[-0.03, 0.44], [0.03, 0.44]]); ln(mixTo(wrap, '#fff0c8', 0.4), 0.05, [[(SUN[0] * dir) * 0.05, 0.76], [(SUN[0] * dir) * 0.05, 0.46]]);
  ln(skin, 0.055, load ? [[0, 0.77], [0.09, 0.62], [0.05, 0.54]] : child ? [[0, 0.77], [0.1, 0.64], [0.12, 0.62]] : [[-0.02, 0.77], [-0.15 * sw, 0.61], [-0.2 * sw + 0.06, 0.47]]);
  ln(skin, 0.06, [[0, 0.8], [0.01, 0.86]]); dot(hair, -0.012, 0.935, 0.086, 1.05); dot(skin, 0.028, 0.905, 0.058, 1.1); dot(mixTo(skin, '#fff0c8', 0.35), 0.035 + SUN[0] * dir * 0.02, 0.92, 0.022);
  if (child) { ln('#8f7a5a', 0.13, [[0.1, 0.7], [0.1, 0.58]]); dot(hair, 0.09, 0.79, 0.062); dot(skin, 0.115, 0.775, 0.042); ln(skin, 0.035, [[0.12, 0.56], [0.15, 0.48]]); } }
export function figure(p: Plan, f: Fig) {
  if (p.form && !(f.solid && f.swum)) { if (p.form === 'millipede') millipede(p, f); else rooted(p, f); return; }
  if (p.kind === 'person' && !f.solid) { person(f, !!f.load, !!f.child); return; }
  if (f.solid && f.swum === 'air') { solidBody({ ...f, sy: f.sy - (f.alt || 0) * f.ppm * UP }); return; }
  if (f.solid && f.swum === 'snake') { if (f.over) { if (f.loops) solidBody({ ...f, solid: f.loops }); return; } if (f.body) stirred(f); solidBody(f); return; }
  if (f.solid && !f.swum && f.deep) { const c = f.c; c.save(); c.globalAlpha *= Math.min(1, 1.1 * Math.exp(-1.1 * sunk(f.deep))) * Math.min(1, 8 * (1 - f.deep)); solidBody(f); c.restore(); return; }   // (held, and taken under)
  if (f.solid) { if (f.swum === 'wet') { const k = f.len * f.ppm * (0.05 + 0.07 * (1 - (f.deep || 0))) * (f.top ? 0.3 : 0.6); solidShadeOf(f.c, f.solid, f.sx + k * 0.8, f.sy + k, (f.top ? 0.3 : 0.24) * (1 - 0.75 * (f.deep || 0))); } solidBody(f); if (f.top && f.swum === 'wet') { const { pts, S } = place(p, f); wake(f, pts, S); } return; }
  if (f.cut) { cutout(p, f); return; }
  const c = f.c, { pts, S, fx, fy, lx, ly } = place(p, f), tone = shade(p.tone, (hash(f.seed, 31) - 0.5) * 0.16), small = S < 11;
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (p.kind === 'snake') { snake(p, f); return; }
  if (f.croc && S > 12) { croc(f, p.tone, f.croc); return; }
  if (p.kind === 'shell' && f.len * f.ppm > 9) { shell(p, f); return; }
  if (p.fish) { if (S > 20 && !p.fish.shrimp) swimmer(p, f, pts, S); else fishBody(p, f, pts, S); return; }
  if (p.kind === 'swim') { hull(c, pts); c.fillStyle = p.tone; c.fill(); return; }
  if (p.fly) { flier(c, p.fly, f.sx, f.sy - f.alt * f.ppm * UP, S, f.h, f.t, f.seed, f.len, f.sun); return; }
  if (p.kind === 'fly') { const k = 0.97 + 0.03 * Math.cos(f.phase * 1.9), ink = S > 14; c.strokeStyle = INK; c.lineWidth = 0.8;
    wings(c, p, f, k); c.fillStyle = shade(tone, -0.06); c.fill(); if (ink) c.stroke(); hull(c, pts); c.fillStyle = tone; c.fill(); if (ink) c.stroke();
    if (S > 10) { const m = pts.filter(q => q[3] >= p.mark[0] && q[3] <= p.mark[1]); if (m.length > 1) { hull(c, m.map(q => [q[0], q[1], Math.max(0.8, q[2] * 0.8)])); c.fillStyle = ACCENT; c.fill(); } } return; }
  // legs: a far one before the body, a near one after it; a wader's are under the water
  const legs: { near: boolean; d: () => void }[] = [];
  if (p.legs && !small && !(f.wet && p.kind === 'wade')) p.legs.forEach(([u, w], j) => { for (const side of [1, -1]) {
    const b = lerpAt(pts, u), sw = Math.sin(f.phase * 6.2832 + (side > 0 ? 0 : Math.PI) + j * Math.PI), stride = (p.legs!.length > 1 ? 0.045 : 0.075) * S, up = Math.max(0, Math.cos(f.phase * 6.2832 + (side > 0 ? 0 : Math.PI) + j * Math.PI)) * 0.012 * S;
    const hipx = b[0] + side * w * S * lx * 0.8, hipy = b[1] + side * w * S * ly * 0.8 + b[6] * 0.2, gx = f.sx + S * (u * fx + side * w * lx) + b[7] * lx + sw * stride * fx, gy = f.sy + S * (u * fy + side * w * ly) + b[7] * ly + sw * stride * fy - up;
    const kx = (hipx + gx) / 2 + fx * 0.012 * S * (j ? -1 : 1), ky = (hipy + gy) / 2 + fy * 0.012 * S * (j ? -1 : 1), near = side * ly > 0, th = Math.max(1.2, b[5] * (p.legs!.length > 1 ? 0.8 : 0.95));
    legs.push({ near, d: () => { c.strokeStyle = shade(p.tone, near ? -0.12 : -0.3); c.lineWidth = th; c.beginPath(); c.moveTo(hipx, hipy); c.lineTo(kx, ky); c.stroke(); c.lineWidth = Math.max(0.9, th * 0.62); c.beginPath(); c.moveTo(kx, ky); c.lineTo(gx, gy); c.lineTo(gx + fx * th * 0.7, gy + fy * th * 0.7); c.stroke(); } }); } });
  for (const l of legs) if (!l.near) l.d();
  // the sail stands on the back, behind the body's own outline
  if (p.sail && !small) { const base: number[][] = [], top: number[][] = []; const N = 14, u0 = p.sail[0][0], u1 = p.sail[p.sail.length - 1][0];
    for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, b = lerpAt(pts, u); let j = 0; while (j < p.sail.length - 2 && p.sail[j + 1][0] < u) j++; const a = p.sail[j], d = p.sail[j + 1], t = (u - a[0]) / ((d[0] - a[0]) || 1), hgt = (a[1] + (d[1] - a[1]) * t) * (0.9 + 0.1 * Math.sin(i * 1.7)) * S * UP;
      base.push([b[0], b[1] - b[6] * 0.6]); top.push([b[0], b[1] - b[6] * 0.6 - hgt]); }
    c.beginPath(); base.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); for (let i = N; i >= 0; i--) c.lineTo(top[i][0], top[i][1]); c.closePath(); c.fillStyle = SAIL; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.8; c.stroke();
    c.strokeStyle = 'rgba(70,30,20,.45)'; c.lineWidth = 0.7; c.beginPath(); for (let i = 2; i < N - 1; i += 2) { c.moveTo(base[i][0], base[i][1]); c.lineTo(top[i][0], top[i][1]); } c.stroke();
    c.strokeStyle = ACCENT; c.lineWidth = Math.max(1.4, S * 0.011); c.beginPath(); top.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }
  // the body: lighter along its back, darker below, a thin line round it
  hull(c, pts); let y0 = Infinity, y1 = -Infinity; for (const q of pts) { y0 = Math.min(y0, q[1] - q[2]); y1 = Math.max(y1, q[1] + q[2]); }
  if (small) c.fillStyle = tone; else { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(tone, 0.16)); g.addColorStop(0.55, tone); g.addColorStop(1, shade(tone, -0.2)); c.fillStyle = g; }
  c.fill(); if (S > 9) { c.strokeStyle = INK; c.lineWidth = S > 40 ? 1 : 0.7; c.stroke(); }
  // the bright mark
  if (p.mark[1] > p.mark[0] && S > 8) { const m = pts.filter(q => q[3] >= p.mark[0] && q[3] <= p.mark[1]);
    if (p.mark[2] === 'body' && m.length > 1) { hull(c, m.map(q => [q[0], q[1] - q[2] * 0.15, Math.max(0.8, q[2] * 0.78)])); c.fillStyle = ACCENT; c.fill(); }
    else if (p.mark[2] === 'top' && !p.sail && m.length > 1) { c.strokeStyle = ACCENT; c.lineWidth = Math.max(1.3, S * 0.012); c.beginPath(); m.forEach((q, i) => { const y = q[1] - q[2] * 0.78; if (i) c.lineTo(q[0], y); else c.moveTo(q[0], y); }); c.stroke(); } }
  for (const l of legs) if (l.near) l.d();
  void lerpAt;
}

// Where on the screen an animal is seen (its ground place is under it), and how far from there a tap still means it.
export function spot(p: Plan, len: number, ppm: number, sx: number, sy: number, alt: number, cut?: Cut | null): [number, number, number] {
  if (cut) { const k = len * ppm / (cut.x1 - cut.x0 + 1); return [sx, sy - (cut.y1 - cut.y0) * k * UP * 0.5, Math.max(len * ppm * 0.4, 16)]; }
  const B = beads(p), mid = lerpBead(B, 0.05); return [sx, sy - (mid[1] * len + alt) * ppm * UP, Math.max(len * ppm * 0.5, 16)];
}
