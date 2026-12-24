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
      round: [{ at: [-14, -1], do: [['graze', 26], ['look', 5]], face: 0.35 }, { at: [2, -6] }, { at: [14, -12], do: [['drink', 24], ['look', 4]], face: -0.75 }, { at: [26, -3] }, { at: [18, 7], do: [['rest', 26]], face: 2.9 }, { at: [0, 9] }, { at: [-20, 8] }] },
    { id: 'trike', name: 'Triceratops', sheet: 'triceratops', who: C.triceratops, len: 8.4, n: 2, young: 1, small: 0.4, seed: 5.2, starts: 20,
      round: [{ at: [-45, -17], do: [['graze', 28], ['look', 5]], face: -0.4 }, { at: [-33, -24], do: [['drink', 14]], face: -0.9 }, { at: [-26, -17], do: [['scratch', 6], ['rest', 24]], face: 0.4 }, { at: [-38, -11] }] },
    { id: 'rex', name: 'Tyrannosaurus rex', sheet: 'tyrannosaurus-rex', who: C['tyrannosaurus-rex'], len: 12, seed: 7.7, goes: 'patrol', starts: 96,
      round: [{ at: [10, -46], do: [['sniff', 8], ['look', 8]], face: 2.4 }, { at: [-14, -42], do: [['look', 9], ['call', 6]], face: 1.2 }, { at: [-22, -50], do: [['rest', 40]], face: 0.4 }, { at: [-4, -58] }, { at: [12, -56] }] },
    { id: 'thes', name: 'Thescelosaurus', sheet: 'c-thescelosaurus', who: quick, len: 3.4, n: 4, seed: 1.9, starts: 2, times: 2, room: 1.4,
      round: [{ at: [-2, 17], do: [['sniff', 7], ['dig', 9], ['look', 4]], face: 0.6 }, { at: [5, 14.5], do: [['play', 8], ['preen', 7]], face: 2.6 }, { at: [2, 19] }] },
    { id: 'ank', name: 'Ankylosaurus', sheet: 'ankylosaurus', who: C.ankylosaurus, len: 6.6, seed: 4.4, starts: 30,
      round: [{ at: [44, -6], do: [['graze', 34], ['sniff', 7]], face: 2.6 }, { at: [50, -12], do: [['wallow', 22]], face: 0.4 }, { at: [54, -4] }] }],
  eats: [['rex', 'duck'], ['rex', 'trike'], ['rex', 'thes']],   // (content/behaviours.json, `meets`, says how each is known)
  notice: [['duck', 'rex', 40], ['trike', 'rex', 40], ['thes', 'duck', 9]],
  // the morning: mist off the river, sun, a wind, rain, and clear again (the scene's own acts say so under the picture)
  sky: [{ at: 0, air: { thick: 0.019, dust: 0.1, rain: 0, glow: '#ffdca0' } }, { at: 44, air: { thick: 0.010, dust: 0.45, rain: 0 } }, { at: 100, air: { thick: 0.012, dust: 0.3, rain: 0, sky: ['#7d9db0', '#e6d9ba'] } }, { at: 140, air: { sky: ['#4d606d', '#c6c9b8'], fog: '#a3b0a8', glow: '#ece3bd', light: [1.05, 1.02, 0.92], shade: [0.46, 0.52, 0.55], thick: 0.013, wet: 0.7, rain: 0.9, dust: 0, bloom: 0.3 } }, { at: 180, air: { sky: ['#5c6f7c', '#b9bdae'], fog: '#9caaa4', glow: '#dcd6b4', light: [0.95, 0.94, 0.86], shade: [0.48, 0.54, 0.58], thick: 0.019, wet: 0.8, rain: 0.6, dust: 0 } }, { at: 200, air: { thick: 0.024, wet: 1, rain: 0, dust: 0.3, glow: '#ffe2a0', light: [2.0, 1.72, 1.2], bloom: 0.8 } }],
  // small things that somebody left here this morning (engine/finds.ts). What the real ones told us is in the brief, by the name after `from`; each lies where the camera's walk comes near it, in a part of the round of its own
  finds: [
    { id: 'tooth', kind: 'tooth', from: 'tail-2013', at: [3, 24.5], turn: 0.5, size: 0.11, what: 'A tooth, as long as your hand', today: 'Somebody with a very big mouth had breakfast here, and this came out. Nobody has come back for it.', clue: 'Something pale lies on the bare ground where the little ones dig.' },
    { id: 'scales', kind: 'scales', from: 'gar-2022', at: [-32.5, 0.3], turn: -0.5, size: 0.32, what: 'A scrap of fish skin, hard as a tile', today: 'Somebody pulled a gar out of the river, carried it up here, and ate everything but the armour.', clue: 'Something catches the light on the grass near the Triceratops.' },
    { id: 'print', kind: 'print', from: 'print-2008', at: [-4.5, 37.5], turn: -1.35, size: 0.72, what: 'A footprint with three toes', today: 'Somebody heavy went by before you were up. The rain has started to fill it.', clue: 'Look down at the mud by your own feet when it rains.' },
    { id: 'leaf', kind: 'leaf', from: 'leaf-2002', at: [56.5, -6.5], turn: 2.2, size: 0.3, what: 'A leaf full of holes', today: 'Somebody very small has been eating here all week. The pale line is a tunnel, made from the inside.', clue: 'The Ankylosaurus walks past it. It is yellow, and somebody has been at it.' }],
  cues: [{ at: 0, kind: 'arrive', who: ['duck'], up: 9 }, { at: 26, kind: 'along', who: ['thes'] }, { at: 52, kind: 'wide', who: ['duck'], up: 4 }, { at: 84, kind: 'along', who: ['trike'] }, { at: 124, kind: 'along', who: ['rex'] }, { at: 160, kind: 'wide', who: ['duck'] }, { at: 200, kind: 'along', who: ['ank'] }] };
