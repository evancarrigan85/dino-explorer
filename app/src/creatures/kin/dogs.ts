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
  // 29 cm at the shoulder and 29 from chest to rump: a square. The ribs go down to the elbow, the waist is tucked, the neck is long and arched and held high, the head a narrow wedge
  stuart: { id: 'stuart', make: 'dog', face: 'dog', high: true, trot: [0.03, 0.2], prance: 1, step: 7.0 / ST,
    spine: cm(ST, [[-12.6, 37.0, 0.22, 0.22, 0.2], [-11.4, 33.4, 0.42, 0.42, 0.4], [-8.7, 30.2, 0.66, 0.66, 0.6], [-4.9, 27.4, 1.15, 1.15, 1.05], [0, 23.6, 4.2, 4.2, 3.4], [5, 24.5, 3.7, 4.3, 2.95], [10, 24.1, 4.4, 6.6, 3.7], [14.4, 23.2, 5.6, 8.2, 4.0], [17.6, 23.2, 5.8, 7.6, 3.6], [20.3, 28.8, 3.9, 4.0, 2.7], [21.7, 33.4, 2.95, 2.95, 2.25], [22.5, 37.4, 2.55, 2.55, 2.1]]), hip: 4, neck: 8,
    K: 11.8 / ST, pitch: 0.2, box: 2.4, hinge: [0.09, -0.13], lip: 0.47,
    skull: [[-0.09, 0.1, -0.2, 0.15], [0.03, 0.2, -0.2, 0.21], [0.17, 0.236, -0.17, 0.23], [0.31, 0.226, -0.14, 0.212], [0.43, 0.186, -0.115, 0.172], [0.53, 0.138, -0.11, 0.138], [0.7, 0.118, -0.108, 0.116], [0.86, 0.106, -0.106, 0.104], [0.96, 0.084, -0.1, 0.092], [1.0, 0.02, -0.08, 0.062]],
    jaw: [[-0.02, -0.12, -0.28, 0.14], [0.14, -0.13, -0.31, 0.16], [0.32, -0.12, -0.27, 0.136], [0.55, -0.1, -0.228, 0.106], [0.78, -0.09, -0.206, 0.088], [0.91, -0.085, -0.182, 0.07]],
    eye: [0.4, 0.1, 0.158, 0.06], nose: [0.985, 0.062, 0.05], ears: { at: [0.1, 0.21], l: 0.54, w: 0.145, a: 1.62, z: 0.135, out: 0.2, prick: true },
    look: { brow: 0.3, stern: 0.12, chin: 0.35, jowl: 0.7, cheek: 0.6, lip: 0.018, open: [0.52, 0.56], pad: 0.4, seam: 0.5 },
    hind: leg(ST, [0, 22.6], [3.2, 15.6], [-4.0, 8.4], [-3.0, 1.35], [2.1, 2.4], [4.5, 2.05, 1.4, 0.7, 0.92], 1.9), fore: leg(ST, [19.4, 19.8], [16.0, 15.0], [17.0, 6.2], [17.6, 1.3], [2.5, 2.2], [2.6, 1.32, 0.94, 0.68, 0.9], 1.8) },
  // 49 cm at the shoulder and as long: leggy, deep in the chest, no fat on him; a rounded skull, ears that hang, a tail he was born with hardly any of
  declan: { id: 'declan', make: 'dog', face: 'dog', trot: [0.1, 0.32], step: 15.5 / DE,
    spine: cm(DE, [[-12.4, 46.4, 1.0, 1.0, 1.0], [-7.4, 44.4, 1.9, 1.9, 1.75], [0, 39.6, 7.0, 7.4, 6.0], [8.4, 40.6, 6.7, 8.0, 5.5], [17, 39.4, 8.2, 11.6, 6.6], [24.4, 38.4, 9.8, 13.2, 7.0], [30.2, 38.4, 10.4, 12.4, 6.2], [35.6, 46.0, 6.8, 7.0, 4.8], [39.0, 52.4, 5.4, 5.4, 4.2], [41.2, 58.2, 4.8, 4.8, 4.1]]), hip: 2, neck: 6,
    K: 21 / DE, pitch: 0.2, box: 2.3, hinge: [0.09, -0.14], lip: 0.48,
    skull: [[-0.1, 0.12, -0.2, 0.17], [0.02, 0.235, -0.2, 0.23], [0.16, 0.285, -0.17, 0.25], [0.3, 0.278, -0.14, 0.235], [0.42, 0.22, -0.125, 0.192], [0.5, 0.174, -0.125, 0.162], [0.58, 0.152, -0.126, 0.147], [0.68, 0.14, -0.13, 0.136], [0.84, 0.13, -0.135, 0.126], [0.95, 0.108, -0.125, 0.112], [1.0, 0.03, -0.1, 0.075]],
    jaw: [[-0.02, -0.12, -0.31, 0.155], [0.14, -0.13, -0.335, 0.175], [0.32, -0.12, -0.3, 0.152], [0.55, -0.11, -0.26, 0.124], [0.78, -0.11, -0.238, 0.106], [0.91, -0.1, -0.21, 0.084]],
    eye: [0.4, 0.11, 0.17, 0.056], nose: [0.985, 0.075, 0.055], ears: { at: [0.1, 0.17], l: 0.48, w: 0.2, a: -1.45, z: 0.21, out: 0.14, drop: true },
    look: { brow: 0.24, stern: -0.12, jowl: 0.6, cheek: 0.55, lip: 0.028, open: [0.54, 0.56], pad: 0.6, temple: 0.2, seam: 0.6 }, hair: { l: 0.013, feather: 5.2 / DE },
    hind: leg(DE, [0, 38.0], [5.6, 26.2], [-6.8, 14.4], [-5.0, 2.3], [3.7, 4.2], [7.8, 3.9, 2.9, 1.5, 1.8], 3.9), fore: leg(DE, [33.4, 33.4], [27.4, 25.4], [28.8, 10.8], [30.0, 2.2], [4.4, 3.9], [4.7, 2.6, 2.0, 1.5, 1.8], 3.7) },
};
const DOG: Partial<Sheet> = { plan: 'quad', head: 'dog', skull: 0.27, body: 0.45, girth: 0.12, neck: 0.24, neckR: 0.07, neckUp: 1.1, tail: 0.12, leg: 0.026, paw: 0.045, bow: 0, mood: 'cheeky' };
export const DOGS: Sheet[] = [
  { ...DOG, id: 'stuart', len: ST / 100, hip: 0.52, shoulder: 0.52, ears: 0.3, coat: 'fuzz', fur: 0.0032, sheen: 0.32, tone: '#9a4720', belly: '#b9692f', mark: '#3a1810', face: '#a2502a', eye: '#3a2012', pattern: 'saddle' } as Sheet,
  { ...DOG, id: 'declan', len: DE / 100, hip: 0.475, shoulder: 0.475, ears: 0.2, coat: 'fuzz', fur: 0.0125, tone: '#c4672a', belly: '#fbf4e8', mark: '#a9521f', face: '#c4672a', eye: '#6e4522', pattern: 'plain', noseC: '#8a5247',
    // where the orange lies on the white: middle and reach, centimetres, his right side + ; the head's own (over the ears and the eyes, a blaze between) is worked out from the skull
    pied: ([[3, 46, 3.2, 10.5], [-1, 41, -5, 8.5], [18, 43, -7.5, 9], [26, 47, 5.5, 6.5], [-9.5, 46.5, 0, 6.2]] as number[][]).map(p => p.map(v => v / DE)) as [number, number, number, number][] } as Sheet,
];
