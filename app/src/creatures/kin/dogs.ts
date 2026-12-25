// The two dogs who may walk along with the children (docs/PARTY.md): today's dogs, as the children are today's. Breed proportions from general knowledge, true sizes; nothing here is a claim about the past.
//   Stuart, a red miniature pinscher.  wants: to be asked who he is · pair: small, enormous (in his own opinion) · tell: lifts his front feet like a small horse, and never strolls
//   Declan, a Brittany.                wants: to know what is behind the next bush · pair: eager, careful · tell: freezes with one front foot up and his nose out, just before anybody else has seen it
// Both are measured here in centimetres, x forward from the hip joint, y up, and turned into shares of their length below. Only types come in from the body's files, so that anybody may read this one.
import type { Sheet } from '../draw';
import type { Body, Leg3 } from '../body/plans';
type P5 = [x: number, y: number, up: number, down: number, wide: number]; type XY = [number, number];
const leg = (k: number, at: XY, mid: XY, low: XY, ball: XY, z: [number, number], r: Leg3['r'], toe: number): Leg3 => ({ at: [at[0] / k, at[1] / k, z[0] / k], mid: [mid[0] / k, mid[1] / k, (z[0] * 0.55 + z[1] * 0.45) / k], low: [low[0] / k, low[1] / k, z[1] / k], ball: [ball[0] / k, ball[1] / k, z[1] / k], r: r.map(v => v / k) as Leg3['r'], foot: 'paw', toe: toe / k });
const cm = (k: number, P: P5[]): Body['spine'] => P.map(p => p.map(v => v / k) as P5);
const ST = 44, DE = 80;
export const DOG_BODIES: Record<string, Body> = {
  // 12 inches at the shoulder and 12 inches long (30.5 cm each: scripts/dogs.mjs measures him): a square, close-knit athlete, a big guard dog made small. A flat skull and a muzzle as long and as level, blunt at its end, with strong
  // cheeks and a jaw; a strong arched neck that runs clean into the shoulders; a chest as deep as the elbow, a firm short back, a tucked waist, great thighs, straight sturdy front legs, and a stub of a tail that he carries up
  stuart: { id: 'stuart', make: 'dog', face: 'dog', high: true, trot: [0.03, 0.2], prance: 1, step: 7.0 / ST,
    spine: cm(ST, [[-5.4, 31.9, 0.72, 0.72, 0.7], [-4.2, 29.3, 1.12, 1.12, 1.0], [0.2, 24.6, 4.5, 4.6, 3.6], [5.0, 25.0, 4.2, 5.7, 3.1], [9.6, 24.6, 4.9, 7.9, 3.5], [14.2, 24.0, 5.7, 8.6, 4.0], [18.2, 24.0, 5.4, 6.6, 3.7], [21.2, 28.4, 3.9, 4.7, 3.3], [22.9, 32.1, 3.4, 3.1, 2.55], [24.3, 35.6, 3.0, 2.6, 2.4]]), hip: 2, neck: 6,
    K: 12.4 / ST, pitch: 0.12, box: 2.5, hinge: [0.15, -0.1], lip: 0.5, dog: { cheek: 0.95, brow: 0.02 },
    skull: [[-0.08, 0.02, -0.13, 0.12], [0.0, 0.15, -0.16, 0.2], [0.1, 0.2, -0.17, 0.246], [0.22, 0.216, -0.165, 0.262], [0.34, 0.218, -0.155, 0.252], [0.44, 0.206, -0.146, 0.222], [0.52, 0.172, -0.142, 0.182], [0.59, 0.132, -0.138, 0.15], [0.7, 0.118, -0.138, 0.13], [0.82, 0.11, -0.138, 0.122], [0.91, 0.1, -0.134, 0.112], [0.95, 0.07, -0.112, 0.09]],
    jaw: [[0.02, -0.09, -0.19, 0.12], [0.12, -0.1, -0.24, 0.145], [0.24, -0.105, -0.256, 0.155], [0.38, -0.105, -0.236, 0.144], [0.52, -0.1, -0.214, 0.126], [0.68, -0.1, -0.2, 0.108], [0.82, -0.095, -0.202, 0.102], [0.915, -0.085, -0.182, 0.084]],
    eye: [0.49, 0.09, 0.156, 0.06], nose: [0.985, 0.052, 0.063], ears: { at: [0.17, 0.2], l: 0.57, w: 0.18, a: 1.56, z: 0.145, out: 0.1, prick: true }, look: { brow: 0, stern: 0, cheek: 0.7, jowl: 0.6, lip: 0.018, low: 0.86, open: [0.5, 0.5], seam: 0.5, box: 2.9 }, hair: { l: 0 },
    meat: [{ kind: 'lump', c: [21.9 / ST, 22.8 / ST, 0], r: [1.8 / ST, 4.4 / ST, 2.4 / ST], bone: 's6', to: 's7', share: 0.45, k: 0.05 }, { kind: 'rod', a: [22.7 / ST, 23.6 / ST, 0], b: [24.0 / ST, 31.4 / ST, 0], ra: 1.8 / ST, rb: 1.5 / ST, bone: 's6', to: 's8', k: 0.05 }, { kind: 'rod', a: [19.4 / ST, 28.4 / ST, 0], b: [23.4 / ST, 35.5 / ST, 0], ra: 2.3 / ST, rb: 1.9 / ST, bone: 's8', to: 's9', k: 0.04 }, { kind: 'lump', c: [-3.3 / ST, 26.7 / ST, 0], r: [1.7 / ST, 2.2 / ST, 1.8 / ST], bone: 's2', k: 0.04 }],
    hind: leg(ST, [-0.3, 23.4], [3.1, 15.5], [-3.0, 7.9], [-2.7, 1.3], [2.4, 2.6], [5.0, 2.2, 2.0, 0.92, 1.08], 1.5), fore: leg(ST, [21.5, 21.2], [17.2, 15.9], [17.9, 6.0], [18.5, 1.3], [2.4, 2.4], [2.4, 1.65, 1.35, 0.98, 1.12], 1.5) },
  // 49 cm at the shoulder and as long: leggy and slim, deep in the chest. A gently rounded skull, a clear step at the brow, a square soft muzzle with neat hanging lips; ears set high that hang below the jaw; and a long tail with a full plume, carried up in a curve
  declan: { id: 'declan', make: 'dog', face: 'dog', trot: [0.1, 0.32], step: 14.6 / DE,
    spine: cm(DE, [[-36.0, 57.4, 0.35, 0.35, 0.35], [-30.8, 53.0, 0.8, 0.8, 0.8], [-25.0, 49.8, 1.2, 1.2, 1.2], [-19.0, 47.2, 1.5, 1.5, 1.4], [-12.8, 45.4, 1.8, 1.8, 1.7], [-6.6, 43.6, 2.3, 2.4, 2.1], [0, 39.8, 6.8, 7.0, 5.7], [8.4, 41.0, 6.1, 7.0, 5.1], [17, 39.8, 7.7, 10.6, 6.1], [24.4, 38.6, 9.4, 12.6, 6.6], [30.0, 38.6, 10.1, 11.8, 5.9], [34.4, 46.0, 6.7, 6.8, 4.7], [37.0, 52.2, 5.2, 5.2, 4.1], [38.6, 57.4, 4.8, 4.8, 4.1]]), hip: 6, neck: 10,
    K: 21.4 / DE, pitch: 0.14, box: 2.05, hinge: [0.11, -0.13], lip: 0.55, dog: { cheek: 0.8, lips: 0.032, ball: 0.145 },
    skull: [[-0.1, 0.1, -0.18, 0.14], [0.0, 0.225, -0.195, 0.222], [0.12, 0.29, -0.185, 0.25], [0.25, 0.312, -0.165, 0.256], [0.36, 0.3, -0.15, 0.236], [0.45, 0.262, -0.142, 0.206], [0.525, 0.196, -0.142, 0.166], [0.6, 0.148, -0.144, 0.142], [0.72, 0.13, -0.144, 0.128], [0.84, 0.116, -0.138, 0.116], [0.91, 0.062, -0.11, 0.084]],
    jaw: [[0.0, -0.11, -0.235, 0.14], [0.14, -0.12, -0.252, 0.165], [0.34, -0.12, -0.24, 0.152], [0.52, -0.11, -0.214, 0.118], [0.72, -0.11, -0.196, 0.1], [0.84, -0.1, -0.174, 0.076]],
    eye: [0.46, 0.106, 0.158, 0.06], nose: [0.91, 0.056, 0.068], ears: { at: [0.12, 0.2], l: 0.74, w: 0.215, a: -1.45, z: 0.215, out: 0.14, drop: true }, look: { brow: 0, stern: 0, cheek: 0.55, jowl: 0.5, lip: 0.024, low: 0.6, open: [0.5, 0.5], seam: 0.6 }, hair: { l: 0, feather: 6.4 / DE, plume: 10 / DE },
    hind: leg(DE, [0, 38.0], [5.4, 26.2], [-6.6, 14.4], [-5.0, 2.3], [3.6, 4.1], [7.3, 3.5, 2.5, 1.4, 1.75], 3.3), fore: leg(DE, [32.6, 33.4], [27.0, 25.4], [28.2, 10.8], [29.4, 2.2], [4.2, 3.9], [4.4, 2.4, 1.8, 1.4, 1.75], 3.1) },
};
const DOG: Partial<Sheet> = { plan: 'quad', head: 'dog', skull: 0.27, body: 0.45, girth: 0.12, neck: 0.24, neckR: 0.07, neckUp: 1.1, tail: 0.12, leg: 0.026, paw: 0.045, bow: 0, mood: 'cheeky' };
export const DOGS: Sheet[] = [
  // tone: his red; face: the lighter hair under it; belly: the pale hair of his feet and his breast; mark: the soot on his back and his ears; crest1: the bare skin in his ears
  { ...DOG, id: 'stuart', len: ST / 100, hip: 0.52, shoulder: 0.52, ears: 0.3, coat: 'fuzz', fur: 0, tone: '#823d26', face: '#a97451', belly: '#d9b48a', mark: '#4a2e24', eye: '#4a2817', crest1: '#96604a', noseC: '#1d1716', pattern: 'plain' } as Sheet,
  { ...DOG, id: 'declan', len: DE / 100, hip: 0.475, shoulder: 0.475, ears: 0.2, coat: 'fuzz', fur: 0, tone: '#c8692a', belly: '#ebe2d3', mark: '#96451b', face: '#c8692a', eye: '#7e4c22', pattern: 'plain', noseC: '#9a6352',
    // the few marks on the white, centimetres: where, how big, and on which side (+ his right). The first is the long narrow one that slants down his flank just before the thigh (it is on both sides, shorter on his left)
    pied: ([[7.6, 35.0, 5.2, 0], [3.2, 45.2, 1.05, 1], [12.8, 45.4, 0.8, 1], [19.6, 43.6, 1.2, 1], [24.6, 34.4, 0.7, 1], [9.4, 45.6, 1.3, -1], [17.2, 42.0, 0.8, -1], [25.0, 45.4, 1.1, -1]] as number[][]).map(p => [p[0] / DE, p[1] / DE, p[2] / DE, p[3]]) as [number, number, number, number][] } as Sheet,
];
