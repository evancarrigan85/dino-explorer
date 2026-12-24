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
  // 29 cm at the shoulder and hardly longer: slight and fine. A round, apple-like skull with a clear step down to a short, tapering muzzle; ears as tall as the head is long; ribs deep and narrow, the waist tucked, long thin straight front legs, and a stub of a tail that he carries up
  stuart: { id: 'stuart', make: 'dog', face: 'dog', high: true, trot: [0.03, 0.2], prance: 1, step: 7.0 / ST,
    spine: cm(ST, [[-5.6, 28.5, 0.56, 0.56, 0.56], [-4.3, 26.5, 0.95, 0.95, 0.9], [0, 23.7, 4.0, 4.1, 3.3], [4.8, 24.8, 3.5, 3.7, 2.8], [9.6, 24.4, 4.2, 6.2, 3.45], [13.6, 23.5, 5.3, 7.7, 3.75], [16.4, 23.6, 5.4, 6.9, 3.35], [18.6, 28.2, 3.7, 3.7, 2.6], [19.6, 31.6, 2.9, 2.9, 2.3], [20.1, 34.6, 2.7, 2.7, 2.25]]), hip: 2, neck: 6,
    K: 12.6 / ST, pitch: 0.16, box: 2.0, hinge: [0.13, -0.12], lip: 0.58, dog: { cheek: 0.4 },
    skull: [[-0.1, 0.12, -0.17, 0.13], [0.0, 0.28, -0.19, 0.245], [0.12, 0.375, -0.185, 0.31], [0.25, 0.42, -0.17, 0.33], [0.37, 0.41, -0.155, 0.312], [0.465, 0.345, -0.145, 0.262], [0.55, 0.235, -0.14, 0.196], [0.63, 0.145, -0.138, 0.145], [0.76, 0.092, -0.132, 0.108], [0.92, 0.058, -0.12, 0.082], [1.0, 0.012, -0.09, 0.054]],
    jaw: [[0.04, -0.1, -0.21, 0.12], [0.18, -0.11, -0.235, 0.155], [0.36, -0.115, -0.232, 0.148], [0.56, -0.1, -0.208, 0.104], [0.78, -0.095, -0.186, 0.078], [0.89, -0.085, -0.162, 0.055]],
    eye: [0.47, 0.095, 0.2, 0.1], nose: [0.985, -0.004, 0.06], ears: { at: [0.13, 0.27], l: 0.98, w: 0.29, a: 1.72, z: 0.235, out: 0.42, prick: true }, look: { brow: 0, stern: 0, cheek: 0.7, jowl: 0.3, lip: 0.018, low: 0.66, open: [0.5, 0.5], seam: 0.5 }, hair: { l: 0 },
    hind: leg(ST, [0, 22.6], [3.0, 15.4], [-3.9, 8.3], [-3.0, 1.3], [2.0, 2.3], [4.1, 1.8, 1.2, 0.66, 0.9], 1.8), fore: leg(ST, [18.2, 19.8], [15.4, 15.0], [16.2, 6.1], [16.8, 1.25], [2.4, 2.2], [2.4, 1.2, 0.84, 0.64, 0.88], 1.7) },
  // 49 cm at the shoulder and as long: leggy and slim, deep in the chest. A gently rounded skull, a clear step at the brow, a square soft muzzle with neat hanging lips; ears set high that hang below the jaw; and a long tail with a full plume, carried up in a curve
  declan: { id: 'declan', make: 'dog', face: 'dog', trot: [0.1, 0.32], step: 14.6 / DE,
    spine: cm(DE, [[-27.4, 76.5, 0.55, 0.55, 0.55], [-27.2, 69.5, 0.8, 0.8, 0.8], [-24.6, 62.2, 1.05, 1.05, 1.0], [-19.8, 55.4, 1.35, 1.35, 1.3], [-13.4, 49.4, 1.75, 1.75, 1.6], [-7.2, 45.0, 2.3, 2.3, 2.1], [0, 39.8, 6.8, 7.0, 5.7], [8.4, 41.0, 6.1, 7.0, 5.1], [17, 39.8, 7.7, 10.6, 6.1], [24.4, 38.6, 9.4, 12.6, 6.6], [30.0, 38.6, 10.1, 11.8, 5.9], [34.4, 46.0, 6.7, 6.8, 4.7], [37.0, 52.2, 5.2, 5.2, 4.1], [38.6, 57.4, 4.8, 4.8, 4.1]]), hip: 6, neck: 10,
    K: 22 / DE, pitch: 0.16, box: 2.05, hinge: [0.11, -0.13], lip: 0.55, dog: { cheek: 0.8, lips: 0.075, ball: 0.145 },
    skull: [[-0.1, 0.1, -0.18, 0.14], [0.0, 0.225, -0.195, 0.222], [0.12, 0.315, -0.185, 0.258], [0.25, 0.345, -0.165, 0.264], [0.36, 0.33, -0.15, 0.242], [0.46, 0.255, -0.142, 0.2], [0.54, 0.178, -0.142, 0.162], [0.65, 0.125, -0.148, 0.138], [0.8, 0.1, -0.152, 0.13], [0.92, 0.084, -0.146, 0.118], [1.0, 0.035, -0.115, 0.08]],
    jaw: [[0.0, -0.11, -0.245, 0.14], [0.14, -0.12, -0.268, 0.165], [0.34, -0.12, -0.255, 0.152], [0.55, -0.11, -0.23, 0.116], [0.78, -0.11, -0.214, 0.096], [0.91, -0.1, -0.185, 0.073]],
    eye: [0.44, 0.105, 0.18, 0.074], nose: [0.985, 0.03, 0.074], ears: { at: [0.12, 0.2], l: 0.6, w: 0.185, a: -1.45, z: 0.225, out: 0.14, drop: true }, look: { brow: 0, stern: 0, cheek: 0.55, jowl: 0.5, lip: 0.024, low: 0.6, open: [0.5, 0.5], seam: 0.6 }, hair: { l: 0, feather: 6.4 / DE, plume: 13.5 / DE, tuft: 4.2 / DE },
    hind: leg(DE, [0, 38.0], [5.4, 26.2], [-6.6, 14.4], [-5.0, 2.3], [3.6, 4.1], [7.3, 3.5, 2.5, 1.4, 1.75], 3.3), fore: leg(DE, [32.6, 33.4], [27.0, 25.4], [28.2, 10.8], [29.4, 2.2], [4.2, 3.9], [4.4, 2.4, 1.8, 1.4, 1.75], 3.1) },
};
const DOG: Partial<Sheet> = { plan: 'quad', head: 'dog', skull: 0.27, body: 0.45, girth: 0.12, neck: 0.24, neckR: 0.07, neckUp: 1.1, tail: 0.12, leg: 0.026, paw: 0.045, bow: 0, mood: 'cheeky' };
export const DOGS: Sheet[] = [
  // tone: his red; face: the lighter hair under it; belly: the pale hair of his feet and his breast; mark: the soot on his back and his ears; crest1: the bare skin in his ears
  { ...DOG, id: 'stuart', len: ST / 100, hip: 0.52, shoulder: 0.52, ears: 0.3, coat: 'fuzz', fur: 0, tone: '#ac6437', face: '#c18452', belly: '#dfbf9a', mark: '#4b2c20', eye: '#2c170f', crest1: '#c08d7c', noseC: '#1d1716', pattern: 'plain' } as Sheet,
  { ...DOG, id: 'declan', len: DE / 100, hip: 0.475, shoulder: 0.475, ears: 0.2, coat: 'fuzz', fur: 0, tone: '#c8692a', belly: '#ebe2d3', mark: '#96451b', face: '#c8692a', eye: '#935c2a', pattern: 'plain', noseC: '#9a6352',
    // the few marks on the white, centimetres: where, how big, and on which side (+ his right). The first is the long narrow one that slants down his flank just before the thigh (it is on both sides, shorter on his left)
    pied: ([[7.6, 35.0, 5.2, 0], [3.2, 45.2, 1.05, 1], [12.8, 45.4, 0.8, 1], [19.6, 43.6, 1.2, 1], [24.6, 34.4, 0.7, 1], [9.4, 45.6, 1.3, -1], [17.2, 42.0, 0.8, -1], [25.0, 45.4, 1.1, -1]] as number[][]).map(p => [p[0] / DE, p[1] / DE, p[2] / DE, p[3]]) as [number, number, number, number][] } as Sheet,
];
