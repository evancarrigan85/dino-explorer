// Hell Creek, 66 million years ago, one morning by the river: who is here and what each is about (content/briefs/hellcreek.json has the evidence; who they are is imagined).
import type { Place } from '../../engine/troupe';
import type { Character } from '../../engine/types';
import first from '../../../../content/characters/first.json';
import { bed } from './land';
const C = first as unknown as Record<string, Character>;
const duck: Character = { pair: ['huge', 'sociable'], wants: 'to be near the others', temper: 'fond', tell: { says: 'It counts the herd, forgets, and starts again.', keys: [[0, {}], [0.5, { raise: 0.5, turn: -0.7, ear: 0.6 }], [1.3, { raise: 0.5, turn: -0.2 }], [1.9, { raise: 0.5, turn: 0.4 }], [2.6, { raise: 0.55, turn: 0.8 }], [3.3, { raise: 0.2, turn: 0.1, lid: 0.8 }], [4, {}]] }, loop: [['graze', 30], ['look', 6], ['walk', 14], ['drink', 14], ['rest', 20]] };
const quick: Character = { pair: ['quick', 'curious'], wants: 'whatever the big ones have dug up', temper: 'playful', tell: { says: 'It freezes with one foot in the air, as if that made it invisible.', keys: [[0, {}], [0.3, { raise: 0.4, paw: 0.8 }], [2.2, { raise: 0.4, paw: 0.85, turn: 0.3 }], [2.6, { paw: 0 }], [3.2, {}]] }, loop: [['sniff', 8], ['dig', 10], ['look', 4], ['walk', 8], ['play', 8], ['preen', 8]] };
export const place: Place = { id: 'hellcreek', land: 'p-hellcreek', round: 240, seed: 3.1, still: 47,
  elements: { acts: [['wind', 60], ['water', 60], ['earth', 60]], blows: 0.3, force: 0.75, soil: 0.45, level: -1.1, flow: 0.35, bed, wide: 7, rain: 0, fire: null },
  bands: [
    { id: 'duck', name: 'Edmontosaurus annectens', sheet: 'c-edmontosaurus', who: duck, len: 11, n: 4, young: 2, small: 0.38, seed: 2.3, starts: 4, row: true, room: 1.3,
      round: [{ at: [-17, -1], do: [['graze', 26], ['look', 5]], face: 0.35 }, { at: [2, -6] }, { at: [14, -12], do: [['drink', 24], ['look', 4]], face: -0.75 }, { at: [26, -3] }, { at: [28, 6], do: [['rest', 26]], face: 2.9 }, { at: [0, 9] }, { at: [-20, 8] }] },
    { id: 'trike', name: 'Triceratops', sheet: 'triceratops', who: C.triceratops, len: 8.4, n: 2, young: 1, small: 0.4, seed: 5.2, starts: 20,
      round: [{ at: [-45, -17], do: [['graze', 28], ['look', 5]], face: -0.4 }, { at: [-33, -25], do: [['drink', 14]], face: -0.9 }, { at: [-26, -17], do: [['scratch', 6], ['rest', 24]], face: 0.4 }, { at: [-38, -11] }] },
    { id: 'rex', name: 'Tyrannosaurus rex', sheet: 'tyrannosaurus-rex', who: C['tyrannosaurus-rex'], len: 12, seed: 7.7, goes: 'stalk', starts: 107,
      round: [{ at: [-13, -45], do: [['sniff', 8], ['look', 8]], face: 0.7 }, { at: [9, -41], do: [['look', 9], ['call', 6]], face: 1.0 }, { at: [14, -48], do: [['rest', 40]], face: 2.7 }, { at: [-7, -53] }] },
    { id: 'thes', name: 'Thescelosaurus', sheet: 'c-thescelosaurus', who: quick, len: 3.4, n: 4, seed: 1.9, starts: 2, times: 2, room: 1.4,
      round: [{ at: [12, 17], do: [['sniff', 7], ['dig', 9], ['look', 4]], face: 0.6 }, { at: [19, 14.5], do: [['play', 8], ['preen', 7]], face: 2.6 }, { at: [16, 19] }] },
    { id: 'ank', name: 'Ankylosaurus', sheet: 'ankylosaurus', who: C.ankylosaurus, len: 6.6, seed: 4.4, starts: 30,
      round: [{ at: [44, -6], do: [['graze', 34], ['sniff', 7]], face: 2.6 }, { at: [50, -12], do: [['wallow', 22]], face: 0.4 }, { at: [54, -4] }] }],
  eats: [['rex', 'duck'], ['rex', 'trike'], ['rex', 'thes']],   // (content/behaviours.json, `meets`, says how each is known)
  notice: [['duck', 'rex', 40], ['trike', 'rex', 40], ['thes', 'duck', 9]],
  // the morning: gold light through the mist off the river; heat, and a thunderhead that stands up beyond the trees; the storm, dark as evening, with one low light left under it; and the sun again on everything that is wet (the scene's own acts say so under the picture)
  sky: [{ at: 0, air: { sky: ['#3a5468', '#ffc477'], fog: '#c29a68', glow: '#ffbe66', light: [2.7, 1.86, 1.08], thick: 0.022, dust: 0.3, rain: 0 } }, { at: 44, air: { thick: 0.008, dust: 0.45, rain: 0 } },
    { at: 100, air: { sky: ['#182a3c', '#f2bd7c'], fog: '#83766a', light: [2.7, 1.96, 1.22], thick: 0.010, dust: 0.3, rain: 0 } },
    { at: 132, air: { sky: ['#0d1722', '#e9b06c'], fog: '#5c5650', glow: '#ffb45c', light: [2.75, 2.0, 1.28], shade: [0.26, 0.35, 0.52], thick: 0.014, wet: 1, rain: 0.8, dust: 0, bloom: 0.9 } },
    { at: 180, air: { sky: ['#131d28', '#c99a68'], fog: '#5f5c58', glow: '#ffb868', light: [2.2, 1.66, 1.14], shade: [0.28, 0.37, 0.52], thick: 0.017, wet: 1, rain: 0.6, dust: 0 } },
    { at: 204, air: { sky: ['#27445c', '#ffd08a'], fog: '#b8936a', thick: 0.018, wet: 1, rain: 0, dust: 0.4, glow: '#ffcf80', light: [3.0, 2.2, 1.36], bloom: 1 } }],
  cues: [{ at: 0, kind: 'arrive', who: ['duck'], near: 0.7, up: 1.5 }, { at: 26, kind: 'along', who: ['thes'] }, { at: 52, kind: 'along', who: ['duck'], near: 0.6 }, { at: 86, kind: 'along', who: ['trike'], near: 0.7 }, { at: 116, kind: 'along', who: ['rex'] }, { at: 124, kind: 'along', who: ['rex'], near: 0.36 } /* (the whole of it first, and then its face) */, { at: 160, kind: 'wide', who: ['duck'] }, { at: 200, kind: 'along', who: ['ank'], near: 0.6 }] };
