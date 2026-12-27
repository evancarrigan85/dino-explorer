// Each body in the round: where its joints are, how deep and wide it is, which muscles lie where. Shares of the length from nose to tail; x forward from the hips,
// y up, z to its right. Joints and proportions follow the bones (rigs.ts says from whom); how much flesh lay on them, colour and skin folds are inferred or imagined.
import type { Pt, Sheet } from '../draw';
import { RIGS } from '../rigs';
import { fromRig, type Extra } from './convert';
import { CAT_FACE, canStand, feathers, fromSheet } from './generate';
import { CAST, CHILDREN } from '../cast';
import { SHEETS } from '../sheets';
import type { Face, Look } from './faces';
import type { Make } from './flesh';
import { DOG_BODIES } from '../kin/dogs';
import { boneNames, isPerson, personOf, type Person } from './people';
import type { Lump, Rod, V3 } from './sculpt';

export interface Leg3 { at: V3; mid: V3; low: V3; ball: V3; r: [number, number, number, number, number]; foot: 'bird' | 'pad' | 'paw' | 'hoof' | 'claws' | 'sole'; toe: number; big?: V3; calf?: number; out?: number; inward?: number }   // hip or shoulder, knee or elbow, ankle or wrist, ball of the foot; half-widths there; the toes' reach; `inward`: how far the foot is turned in, to walk on its outer edge
/** a horn, tusk or spike: where on the head (forward, up, out), which way (up from forward, and out to the side), how long, how thick, how it curves. `path`: for one that turns more than once (an elephant's tusk: down, out, up and in
 *  again), the two places that pull its line and the one it ends at, on the head; `l` is then how far off its tip can be */
export interface Horn { at: V3; a: number; out?: number; l: number; w: number; bend?: number; side?: number; one?: boolean; stuff?: number; curl?: V3; path?: [V3, V3, V3] }
/** a spike or claw on the body itself: where, which way, how long and thick, how it curls */
export interface Spike { at: V3; d: V3; l: number; w: number; curl?: V3; bone: string; both?: boolean }
/** a long feather: its root, which way it points, which way its flat side faces, how long and wide */
export interface Quill { a: V3; d: V3; n: V3; l: number; w: number; bone: string; droop?: number }
export interface Body {
  id: string; spine: [number, number, number, number, number][]; hip: number; neck: number;   // tail tip to the back of the skull: x, y, how far up, down and out to the side; which node is the hips, where the neck begins
  K: number; pitch: number; skull: [number, number, number, number][]; jaw: [number, number, number, number][]; hinge: Pt; lip?: number; box?: number;   // the head, in skull lengths from the back of the skull: forward, top, bottom, half-width; and the lower jaw
  eye: [number, number, number, number]; nose: V3; bits?: (Lump | Rod)[]; teeth?: { n: number; l: number; r: number; from: number; to: number };   // the eye: forward, up, out, how big; `bits`: brow, cheek, hollows, in the skull's own lengths
  hind: Leg3; fore?: Leg3; arm?: { at: V3; elbow: V3; wrist: V3; r: number; /** how thick its shoulder and upper arm are for that (1 unless said) */ lean?: number; fingers: number; l: number };
  meat?: (Lump | Rod)[]; step?: number; heavy?: number; make?: Make; face?: Face; cloven?: boolean;   // (meat: soft parts of its own, over the flesh its build gives it, flesh.ts; heavy: too big to leave the ground: the most of a run it has; make, face: the way it is built and the kind of head it has; cloven: two hooves to a foot)
  spikes?: Spike[]; wave?: number; quills?: Quill[]; person?: Person; child?: Body;
  horns?: Horn[]; beak?: number; plates?: number; club?: number; ears?: { at: Pt; l: number; w: number; a: number; z: number; round?: number; out?: number; fan?: boolean; drop?: boolean; prick?: boolean }; hair?: { l: number; mane?: number; ruff?: number; tail?: number; feather?: number; plume?: number; tuft?: number };
  high?: boolean; trot?: [from: number, full: number]; prance?: number; look?: Partial<Look>; dog?: { cheek: number; brow?: number; lips?: number; ball?: number };   // (today's dogs, kin/dogs.ts. high: it stands so tall for its length that its own shadows are reckoned from higher up; trot: how soon it breaks into one (mover.ts); prance: how high it picks up its front feet, bent at the wrist; look: what is its own about the face; dog: a head of its own making (dogcoat.ts): how round its cheeks are, how heavy the brow is over its eyes, how far its lips hang, how big a ball it can carry; ears.drop: they hang; ears.prick: they stand straight up; hair.feather: long hair behind the legs, under the belly and on the ears; hair.plume: how long it is on the tail; hair.tuft: here and there on the rest)
}
/** the names of a body's bones, in order */
export const bonesOf = (b: Body): string[] => b.person ? boneNames(b.spine.length) : [...b.spine.map((_, i) => 's' + i), 'head', 'jaw', ...['R', 'L'].flatMap(s => ['thigh', 'shin', 'meta', 'toe'].map(q => q + s)), ...(b.fore ? ['R', 'L'].flatMap(s => ['fthigh', 'fshin', 'fmeta', 'ftoe'].map(q => q + s)) : []), ...(b.arm ? ['R', 'L'].flatMap(s => ['arm', 'hand'].map(q => q + s)) : [])];
export const skullAt = (b: Body) => { const e = b.spine[b.spine.length - 1], c = Math.cos(b.pitch), s = Math.sin(b.pitch); return (u: number, v: number, w = 0): V3 => [e[0] + (u * c + v * s) * b.K, e[1] + (-u * s + v * c) * b.K, w * b.K]; };

const BY_HAND: Record<string, Body> = {
  // Tyrannosaurus: a barrel of a chest held level over the hips, a neck like a bent arm, a skull wide behind and narrow in front so both eyes look ahead, and
  // the great muscle from tail to thigh that drove each step.
  'tyrannosaurus-rex': { id: 'tyrannosaurus-rex',
    spine: [[-0.57, 0.294, 0.002, 0.002, 0.002], [-0.47, 0.284, 0.009, 0.01, 0.008], [-0.36, 0.276, 0.018, 0.022, 0.015], [-0.25, 0.272, 0.03, 0.038, 0.024], [-0.15, 0.268, 0.043, 0.054, 0.034], [-0.06, 0.267, 0.05, 0.062, 0.042], [0.02, 0.267, 0.057, 0.065, 0.045], [0.09, 0.269, 0.066, 0.083, 0.054], [0.15, 0.273, 0.064, 0.09, 0.057], [0.2, 0.284, 0.052, 0.07, 0.05], [0.234, 0.308, 0.042, 0.05, 0.039], [0.258, 0.337, 0.036, 0.042, 0.033], [0.282, 0.36, 0.032, 0.036, 0.03]], hip: 6, neck: 9,
    K: 0.128, pitch: 0.12, box: 2.5, skull: [[-0.1, 0.19, -0.22, 0.22], [0.04, 0.24, -0.235, 0.3], [0.18, 0.245, -0.262, 0.3], [0.3, 0.232, -0.238, 0.235], [0.42, 0.205, -0.206, 0.158], [0.58, 0.182, -0.18, 0.132], [0.76, 0.158, -0.176, 0.12], [0.9, 0.108, -0.16, 0.098], [0.985, 0.02, -0.125, 0.055]],
    jaw: [[-0.02, -0.12, -0.38, 0.23], [0.14, -0.13, -0.45, 0.255], [0.34, -0.135, -0.42, 0.195], [0.55, -0.13, -0.35, 0.148], [0.76, -0.125, -0.29, 0.124], [0.9, -0.12, -0.262, 0.1], [0.965, -0.125, -0.215, 0.055]], hinge: [0.04, -0.16],
    eye: [0.272, 0.108, 0.215, 0.034], nose: [0.93, 0.05, 0.085], teeth: { n: 13, l: 0.12, r: 0.021, from: 0.4, to: 0.92 },
    look: { brow: 2.3, stern: 1.5, open: [0.08, 0.3], temple: 0, hollow: 0.8, cheek: 1.25, jowl: 1.2 },
    // what its skull shows through the skin: the small horn before the eye, the thick boss behind it that makes the brow, the rough bones along the top of the snout, the hollow in the cheek of the snout, the corner of the cheek bone, and the great muscle at the back of the jaw
    bits: [{ kind: 'lump', c: [0.36, 0.2, 0.15], r: [0.1, 0.036, 0.05], rot: -0.2, bone: 'head', k: 0.06, both: true }, { kind: 'lump', c: [0.2, 0.182, 0.22], r: [0.14, 0.045, 0.06], rot: 0.1, bone: 'head', k: 0.07, both: true },
      { kind: 'lump', c: [0.52, 0.186, 0], r: [0.045, 0.014, 0.05], bone: 'head', k: 0.03 }, { kind: 'lump', c: [0.605, 0.177, 0], r: [0.034, 0.014, 0.045], bone: 'head', k: 0.03 }, { kind: 'lump', c: [0.685, 0.167, 0], r: [0.036, 0.013, 0.043], bone: 'head', k: 0.03 }, { kind: 'lump', c: [0.765, 0.152, 0], r: [0.03, 0.012, 0.036], bone: 'head', k: 0.03 },
      { kind: 'lump', c: [0.53, 0.045, 0.2], r: [0.13, 0.07, 0.045], rot: 0.12, bone: 'head', k: 0.06, cut: true, both: true }, { kind: 'lump', c: [0.2, -0.1, 0.27], r: [0.1, 0.04, 0.045], rot: 0.35, bone: 'head', k: 0.04, both: true }, { kind: 'lump', c: [-0.02, -0.24, 0.2], r: [0.15, 0.15, 0.1], rot: 0.5, bone: 'head', k: 0.06, both: true }],
    // the neck that throws that head: two great cords down each side of it and one along the top, and the shoulder's plate
    meat: [{ kind: 'rod', a: [0.272, 0.372, 0.02], b: [0.165, 0.322, 0.034], ra: 0.016, rb: 0.026, bone: 's11', to: 's9', k: 0.012, mid: 0.006, both: true }, { kind: 'rod', a: [0.27, 0.338, 0.028], b: [0.19, 0.262, 0.04], ra: 0.013, rb: 0.022, bone: 's11', to: 's9', k: 0.01, mid: 0.006, both: true }, { kind: 'rod', a: [0.12, 0.318, 0.036], b: [0.2, 0.236, 0.04], ra: 0.015, rb: 0.007, bone: 's8', to: 's9', k: 0.012, both: true }],
    hind: { at: [0.012, 0.258, 0.03], mid: [0.054, 0.161, 0.045], low: [-0.014, 0.088, 0.037], ball: [0.014, 0.019, 0.036], r: [0.05, 0.034, 0.028, 0.0165, 0.015], foot: 'bird', toe: 0.058 },
    arm: { at: [0.205, 0.224, 0.04], elbow: [0.18, 0.2, 0.05], wrist: [0.209, 0.196, 0.044], r: 0.0064, lean: 0.72, fingers: 2, l: 0.021 },
    make: 'hunter', face: 'hunter', step: 0.095, heavy: 0.62 },
  ...DOG_BODIES,
};

// What the side view does not show: how wide each was, how wide its head at each point along it, and what stood out from it.
const HEAD = { cerat: [[-0.1, 0.24], [0.15, 0.3], [0.3, 0.3], [0.5, 0.19], [0.75, 0.13], [0.95, 0.08], [1.05, 0.04]], duck: [[-0.1, 0.17], [0.1, 0.24], [0.3, 0.23], [0.5, 0.15], [0.7, 0.16], [0.9, 0.24], [1.05, 0.2]], ankylo: [[-0.1, 0.36], [0.1, 0.46], [0.4, 0.42], [0.7, 0.33], [0.9, 0.29], [1.0, 0.23], [1.05, 0.14]], small: [[-0.1, 0.16], [0.1, 0.24], [0.32, 0.24], [0.6, 0.15], [0.85, 0.1], [1.02, 0.05]], cat: [[-0.14, 0.26], [0.1, 0.34], [0.3, 0.34], [0.48, 0.28], [0.62, 0.215], [0.75, 0.205], [0.82, 0.17], [0.94, 0.12]], dog: [[-0.14, 0.2], [0.1, 0.29], [0.3, 0.27], [0.45, 0.19], [0.7, 0.14], [0.9, 0.125], [1.03, 0.09]], sloth: [[-0.12, 0.22], [0.1, 0.26], [0.35, 0.25], [0.6, 0.205], [0.8, 0.215], [0.93, 0.22], [1.0, 0.18]], bison: [[-0.18, 0.28], [0.1, 0.36], [0.3, 0.32], [0.5, 0.22], [0.75, 0.18], [0.95, 0.19], [1.03, 0.13]], horse: [[-0.12, 0.13], [0.1, 0.17], [0.3, 0.18], [0.5, 0.135], [0.75, 0.11], [0.93, 0.125], [1.0, 0.08]], bear: [[-0.14, 0.26], [0.1, 0.36], [0.3, 0.34], [0.45, 0.27], [0.65, 0.2], [0.85, 0.17], [0.94, 0.12]] } as Record<string, [number, number][]>;
const EXTRA: Record<string, Extra> = {
  triceratops: { make: 'horned', face: 'horned', wide: 0.86, hips: 0.92, tail: 0.75, neck: 0.95, gap: 0.6, head: HEAD.cerat, box: 2.2, heavy: 0.75, look: { brow: 1.7, stern: 0.9, open: [0.14, 0.34], temple: 0.3, hollow: 0.7, cheek: 1.5, jowl: 1.3 },
    bits: [{ kind: 'lump', c: [-0.3, 0.27, 0], r: [0.5, 0.055, 0.5], rot: -0.62, bone: 'head', k: 0.09 }, { kind: 'lump', c: [-0.16, 0.2, 0.1], r: [0.34, 0.08, 0.09], rot: -0.55, bone: 'head', k: 0.08, both: true }, { kind: 'lump', c: [0.1, -0.16, 0.26], r: [0.12, 0.1, 0.1], bone: 'head', k: 0.08, both: true }, { kind: 'lump', c: [0.24, 0.24, 0.17], r: [0.1, 0.09, 0.08], bone: 'head', k: 0.07, both: true }, { kind: 'lump', c: [0.76, 0.14, 0], r: [0.12, 0.09, 0.07], bone: 'head', k: 0.08 }],
    horns: [{ at: [0.24, 0.24, 0.17], a: 0.86, out: 0.2, l: 0.78, w: 0.085, bend: 0.5 }, { at: [0.78, 0.16, 0], a: 1.15, l: 0.23, w: 0.075, bend: 0.1, one: true }, { at: [0.08, -0.22, 0.32], a: -1.9, out: 0.75, l: 0.16, w: 0.07 }, ...[[0.12, 1.35], [0.36, 1.1], [0.62, 0.9], [0.9, 0.62], [1.2, 0.35], [1.47, 0.1]].map(([t]): Horn => ({ at: [-0.3 - Math.sin(t) * 0.0 - Math.cos(1.57 - t) * 0.405, 0.27 + Math.sin(t) * 0.288, Math.cos(t) * 0.49], a: 2.52, out: Math.cos(t) * 1.1, l: 0.085, w: 0.055 }))] },
  'c-edmontosaurus': { make: 'duck', face: 'duck', wide: 0.72, hips: 0.72, tail: 0.6, neck: 0.72, gap: 0.62, head: HEAD.duck, heavy: 0.8, look: { brow: 1.1, stern: 0.4, open: [0.3, 0.46], cheek: 1.3, jowl: 1.2 } },
  ankylosaurus: { make: 'armoured', face: 'armoured', wide: 1.32, hips: 1.35, tail: 1.05, neck: 1.0, gap: 0.66, head: HEAD.ankylo, box: 2.8, heavy: 0.4, look: { brow: 1.7, stern: 1, open: [0.14, 0.32], cheek: 1.4 }, horns: [{ at: [0.0, 0.24, 0.36], a: 2.5, out: 0.5, l: 0.3, w: 0.13 }, { at: [0.04, -0.2, 0.36], a: 3.8, out: 0.7, l: 0.28, w: 0.12 }] },
  'c-thescelosaurus': { make: 'hunter', face: 'bill', look: { brow: 1, stern: 0.4, open: [0.4, 0.5] }, wide: 0.78, tail: 0.75, head: HEAD.small },
  'c-ornithomimid': { make: 'runner', face: 'bill', wide: 0.7, tail: 0.75, head: HEAD.small },
  'saber-toothed-cat-smilodon': { make: 'cat', face: 'cat', bits: CAT_FACE, wide: 0.66, neck: 0.78, gap: 0.55, head: HEAD.cat, chin: [[-0.14, 0.26], [0.1, 0.34], [0.3, 0.32], [0.48, 0.22], [0.6, 0.135], [0.7, 0.11], [0.8, 0.09]], horns: [{ at: [0.715, 0.0, 0.142], a: -1.52, l: 0.6, w: 0.05, bend: -0.16, stuff: 4 }] },
  'c-dire-wolf': { make: 'dog', face: 'dog', wide: 0.6, neck: 0.72, gap: 0.5, head: HEAD.dog },
  'c-paramylodon': { make: 'sloth', face: 'sloth', wide: 0.8, hips: 1.12, neck: 0.85, gap: 0.6, head: HEAD.sloth, heavy: 0.3 },
  'c-bison': { make: 'hoof', face: 'bison', cloven: true, wide: 0.6, neck: 0.66, gap: 0.52, head: HEAD.bison, horns: [{ at: [0.1, 0.17, 0.24], a: 1.5, out: 1.25, l: 0.46, w: 0.14, curl: [-0.34, 0.5, -0.46] }] },
  'c-western-horse': { make: 'hoof', face: 'horse', wide: 0.62, neck: 0.5, gap: 0.5, head: HEAD.horse },
  'arctodus-short-faced-bear': { make: 'bear', face: 'bear', wide: 0.68, neck: 0.8, gap: 0.56, head: HEAD.bear } };
/** a sheet's own extra parts, added to what its plan made: lists grow, single things are replaced */
const withMore = (b: Body, m: Sheet['more']): Body => { if (!m) return b; const o = { ...b } as Record<string, unknown>; for (const [k, v] of Object.entries(m)) o[k] = Array.isArray(v) && Array.isArray(o[k]) ? [...o[k] as unknown[], ...v] : v; return o as unknown as Body; };
const MADE: Record<string, () => Body> = { ...Object.fromEntries([...SHEETS, ...CAST].filter(canStand).map(s => [s.id, () => withMore(fromSheet(s), s.more)])), ...Object.fromEntries([...SHEETS, ...CAST, ...CHILDREN].filter(isPerson).map(s => [s.id, () => personOf(s)])), ...Object.fromEntries(Object.entries(EXTRA).map(([id, e]) => [id, () => { const s = [...SHEETS, ...CAST].find(q => q.id === id), r = RIGS[id], quills: Quill[] = []; if (s?.wing && r.arm) feathers(s, r.arm, r.spine[r.neck][2], quills); return fromRig(id, r, quills.length ? { ...e, quills } : e); }])), ...Object.fromEntries(Object.entries(BY_HAND).map(([id, b]) => [id, () => b])) }, DONE = new Map<string, Body>();
/** every animal that has a body in the round; each is worked out the first time it is wanted */
export const BODIES: Record<string, Body> = new Proxy({} as Record<string, Body>, { get: (_, id) => { const k = String(id); let b = DONE.get(k); if (!b && Object.hasOwn(MADE, k)) DONE.set(k, b = MADE[k]()); return b as Body; }, has: (_, id) => Object.hasOwn(MADE, String(id)), ownKeys: () => Object.keys(MADE), getOwnPropertyDescriptor: (_, id) => Object.hasOwn(MADE, String(id)) ? { enumerable: true, configurable: true } : undefined });
