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
    spine: cm(ST, [[-3.7, 30.9, 0.84, 0.84, 0.8], [-2.9, 29.0, 1.08, 1.08, 1.0], [0.6, 24.1, 4.5, 4.2, 3.8], [4.9, 24.9, 4.3, 4.3, 3.4], [9.0, 24.4, 5.2, 6.3, 3.9], [13.4, 23.4, 6.6, 8.4, 4.4], [17.6, 22.8, 6.4, 7.1, 3.8], [20.4, 28.1, 4.0, 4.3, 3.2], [21.9, 32.6, 4.2, 3.3, 2.75], [23.1, 36.2, 4.0, 3.0, 2.65]]), hip: 2, neck: 6,
    K: 13.4 / ST, pitch: 0.1, box: 2.6, hinge: [0.13, -0.1], lip: 0.56, dog: { cheek: 0.95, brow: 0.3 },
    skull: [[-0.1, 0.12, -0.13, 0.13], [0.0, 0.188, -0.16, 0.185], [0.1, 0.212, -0.17, 0.218], [0.22, 0.216, -0.165, 0.226], [0.34, 0.214, -0.155, 0.214], [0.43, 0.198, -0.146, 0.192], [0.5, 0.163, -0.142, 0.168], [0.57, 0.136, -0.14, 0.152], [0.7, 0.124, -0.138, 0.14], [0.84, 0.118, -0.136, 0.13], [0.94, 0.108, -0.13, 0.118], [0.985, 0.075, -0.1, 0.09]],
    jaw: [[0.02, -0.09, -0.2, 0.12], [0.12, -0.1, -0.255, 0.145], [0.24, -0.105, -0.268, 0.155], [0.38, -0.105, -0.246, 0.146], [0.52, -0.1, -0.222, 0.132], [0.7, -0.1, -0.21, 0.116], [0.86, -0.095, -0.205, 0.106], [0.945, -0.085, -0.18, 0.084]],
    eye: [0.475, 0.096, 0.14, 0.052], nose: [1.02, 0.058, 0.058], ears: { at: [0.13, 0.2], l: 0.55, w: 0.15, a: 1.62, z: 0.128, out: 0.05, prick: true }, look: { brow: 0, stern: 0, cheek: 0.7, jowl: 0.6, lip: 0.018, low: 0.86, open: [0.5, 0.5], seam: 0.5, box: 2.9 }, hair: { l: 0 },
    meat: [{ kind: 'lump', c: [22.7 / ST, 21.4 / ST, 0], r: [1.9 / ST, 3.4 / ST, 2.0 / ST], bone: 's6', to: 's7', share: 0.45, k: 0.09 }],
    hind: leg(ST, [0.35, 23.0], [3.5, 15.3], [-2.5, 7.8], [-2.2, 1.35], [2.5, 2.7], [5.2, 2.55, 2.1, 0.97, 1.12], 1.65), fore: leg(ST, [20.6, 20.0], [16.4, 15.6], [17.0, 6.0], [17.5, 1.35], [2.75, 2.6], [2.9, 1.7, 1.35, 0.95, 1.15], 1.6) },
  // 49 cm at the shoulder and as long: leggy and slim, deep in the chest. A gently rounded skull, a clear step at the brow, a square soft muzzle with neat hanging lips; ears set high that hang below the jaw; and a long tail with a full plume, carried up in a curve
  declan: { id: 'declan', make: 'dog', face: 'dog', trot: [0.1, 0.32], step: 14.6 / DE,
    spine: cm(DE, [[-37.6, 61.6, 0.35, 0.35, 0.35], [-33.6, 55.6, 0.9, 0.9, 0.9], [-27.8, 50.8, 1.6, 1.6, 1.5], [-20.9, 47.6, 1.9, 1.9, 1.8], [-13.8, 45.6, 2.2, 2.2, 2.0], [-7.0, 43.6, 2.6, 2.8, 2.4], [0, 39.8, 6.8, 7.0, 5.7], [8.4, 41.0, 6.1, 7.0, 5.1], [17, 39.8, 7.7, 10.6, 6.1], [24.4, 38.6, 9.4, 12.6, 6.6], [30.0, 38.6, 10.1, 11.8, 5.9], [34.4, 46.0, 6.7, 6.8, 4.7], [37.0, 52.2, 5.2, 5.2, 4.1], [38.6, 57.4, 4.8, 4.8, 4.1]]), hip: 6, neck: 10,
    K: 22 / DE, pitch: 0.16, box: 2.05, hinge: [0.11, -0.13], lip: 0.55, dog: { cheek: 0.8, lips: 0.045, ball: 0.145 },
    skull: [[-0.1, 0.1, -0.18, 0.14], [0.0, 0.225, -0.195, 0.222], [0.12, 0.29, -0.185, 0.25], [0.25, 0.312, -0.165, 0.256], [0.36, 0.3, -0.15, 0.236], [0.45, 0.25, -0.142, 0.2], [0.53, 0.186, -0.142, 0.164], [0.63, 0.152, -0.146, 0.142], [0.78, 0.136, -0.148, 0.132], [0.9, 0.122, -0.142, 0.12], [0.98, 0.065, -0.112, 0.085]],
    jaw: [[0.0, -0.11, -0.235, 0.14], [0.14, -0.12, -0.252, 0.165], [0.34, -0.12, -0.24, 0.152], [0.55, -0.11, -0.216, 0.118], [0.78, -0.11, -0.2, 0.1], [0.9, -0.1, -0.176, 0.076]],
    eye: [0.46, 0.106, 0.158, 0.06], nose: [0.975, 0.058, 0.07], ears: { at: [0.12, 0.2], l: 0.74, w: 0.215, a: -1.45, z: 0.215, out: 0.14, drop: true }, look: { brow: 0, stern: 0, cheek: 0.55, jowl: 0.5, lip: 0.024, low: 0.6, open: [0.5, 0.5], seam: 0.6 }, hair: { l: 0, feather: 6.4 / DE, plume: 14 / DE },
    hind: leg(DE, [0, 38.0], [5.4, 26.2], [-6.6, 14.4], [-5.0, 2.3], [3.6, 4.1], [7.3, 3.5, 2.5, 1.4, 1.75], 3.3), fore: leg(DE, [32.6, 33.4], [27.0, 25.4], [28.2, 10.8], [29.4, 2.2], [4.2, 3.9], [4.4, 2.4, 1.8, 1.4, 1.75], 3.1) },
};
const DOG: Partial<Sheet> = { plan: 'quad', head: 'dog', skull: 0.27, body: 0.45, girth: 0.12, neck: 0.24, neckR: 0.07, neckUp: 1.1, tail: 0.12, leg: 0.026, paw: 0.045, bow: 0, mood: 'cheeky' };
export const DOGS: Sheet[] = [
  // tone: his red; face: the lighter hair under it; belly: the pale hair of his feet and his breast; mark: the soot on his back and his ears; crest1: the bare skin in his ears
  { ...DOG, id: 'stuart', len: ST / 100, hip: 0.52, shoulder: 0.52, ears: 0.3, coat: 'fuzz', fur: 0, tone: '#823d26', face: '#a97451', belly: '#d9b48a', mark: '#4a2e24', eye: '#4a2817', crest1: '#96604a', noseC: '#1d1716', pattern: 'plain' } as Sheet,
  { ...DOG, id: 'declan', len: DE / 100, hip: 0.475, shoulder: 0.475, ears: 0.2, coat: 'fuzz', fur: 0, tone: '#c8692a', belly: '#ebe2d3', mark: '#96451b', face: '#c8692a', eye: '#935c2a', pattern: 'plain', noseC: '#9a6352',
    // the few marks on the white, centimetres: where, how big, and on which side (+ his right). The first is the long narrow one that slants down his flank just before the thigh (it is on both sides, shorter on his left)
    pied: ([[7.6, 35.0, 5.2, 0], [3.2, 45.2, 1.05, 1], [12.8, 45.4, 0.8, 1], [19.6, 43.6, 1.2, 1], [24.6, 34.4, 0.7, 1], [9.4, 45.6, 1.3, -1], [17.2, 42.0, 0.8, -1], [25.0, 45.4, 1.1, -1]] as number[][]).map(p => [p[0] / DE, p[1] / DE, p[2] / DE, p[3]]) as [number, number, number, number][] } as Sheet,
];
