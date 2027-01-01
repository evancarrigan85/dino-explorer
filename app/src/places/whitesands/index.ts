// The shore of Lake Otero, about 22,000 years ago: the animals whose tracks lie in the same old mud as people's (content/briefs/whitesands.json; who they are is imagined). The people are not met here: nobody knows how they looked or what they wore, and what is left of them is where they
// walked. So one sees what is really there, their footprints, and goes along beside them.
import type { Place } from '../../engine/troupe';
import type { Character } from '../../engine/types';
import play from '../../../../content/play/whitesands.json';
import { trailPrints, type Trail } from '../../play/tracks';
import { printed } from '../../land/prints';
const who = (pair: [string, string], wants: string, temper: Character['temper'], says: string, keys: Character['tell']['keys'], loop: Character['loop']): Character => ({ pair, wants, temper, tell: { says, keys }, loop });
const mam = who(['huge', 'patient'], 'the best of the sagebrush', 'fond', 'It feels along the ground with its trunk before it puts a foot there.', [[0, {}], [0.8, { nod: 0.5 }], [1.8, { nod: 0.6, turn: 0.4 }], [2.8, { nod: 0.2, ear: 0.6 }], [3.8, {}]], [['browse', 26], ['look', 7], ['walk', 16], ['rest', 16]]);
const sloth = who(['slow', 'stubborn'], 'to be left in peace', 'easy', 'It stops chewing, and looks at you as if you had said something.', [[0, {}], [0.9, { raise: 0.3, turn: 0.4 }], [2.4, { raise: 0.3, turn: 0.5 }], [3.8, {}]], [['browse', 30], ['dig', 10], ['walk', 12], ['rest', 20]]);
const wolf = who(['watchful', 'quick'], 'to know what everybody is up to', 'easy', 'It lifts its nose and reads the wind.', [[0, {}], [0.4, { raise: 0.7 }], [1.6, { raise: 0.8, turn: 0.4, ear: 0.6 }], [2.8, {}]], [['sniff', 12], ['look', 9], ['walk', 12], ['rest', 20]]);
const bird = who(['quick', 'fussy'], 'the very edge of the water', 'playful', 'It runs, stops as if it had forgotten something, and runs back.', [[0, {}], [0.3, { raise: 0.5 }], [0.8, { nod: 0.7 }], [1.3, { raise: 0.5, turn: 0.5 }], [2.2, {}]], [['sniff', 9], ['dig', 9], ['look', 4], ['walk', 8], ['preen', 8]]);
export const trails = play.tracks as unknown as Trail[];
export const place: Place = { id: 'whitesands', land: 'p-whitesands', round: 180, seed: 9.1, still: 44,
  elements: { acts: [['wind', 70], ['earth', 60]], blows: 0.4, force: 0.5, soil: 0.2, level: null, flow: 0, rain: 0, fire: null },
  bands: [
    { id: 'mam', name: 'Columbian mammoth', called: 'mammoth', sheet: 'columbian-mammoth', who: mam, len: 5, n: 2, young: 1, small: 0.5, seed: 8.1, starts: 12, room: 1.5,
      round: [{ at: [15, -4], do: [['browse', 26], ['look', 7]], face: 0.1 }, { at: [20.5, -4.5] }, { at: [24, -8.5], do: [['rest', 20]], face: 2.6 }, { at: [19, -12], do: [['browse', 14]], face: 3.1 }, { at: [12, -6] }] },
    { id: 'sloth', name: 'Giant ground sloth', called: 'ground sloth', sheet: 'c-paramylodon', who: sloth, len: 3, n: 2, seed: 4.1, starts: 3, room: 1.3,
      round: [{ at: [24.5, 5.5], do: [['browse', 30], ['dig', 8]], face: 0.3 }, { at: [28, 7] }, { at: [28.5, 2.5], do: [['rest', 24]], face: 2.9 }, { at: [24.5, 1.5] }] },
    { id: 'wolf', name: 'Dire wolf', called: 'dire wolf', sheet: 'c-dire-wolf', who: wolf, len: 1.5, n: 3, seed: 9.4, starts: 14, room: 1.6,
      round: [{ at: [-21, -18], do: [['rest', 20], ['look', 9]], face: 0.5 }, { at: [-13, -20.5], do: [['sniff', 10]], face: 0.1 }, { at: [-6, -19.5], do: [['look', 8]], face: 0.2 }, { at: [-9, -15.5] }, { at: [-16, -14.5], do: [['sniff', 8]], face: 2.9 }] },
    { id: 'bird', name: 'Shore bird', called: 'shore bird', sheet: 'c-shorebird', who: bird, len: 0.4, n: 4, seed: 1.3, starts: 2, times: 2, room: 2.8,
      round: [{ at: [2, -20.5], do: [['sniff', 8], ['dig', 9], ['look', 4]], face: 0.3 }, { at: [8, -21], do: [['dig', 9], ['preen', 7]], face: 0.2 }, { at: [10, -18.5] }, { at: [4, -17.5] }] }],
  notice: [['sloth', 'mam', 16], ['mam', 'sloth', 14], ['bird', 'mam', 12], ['bird', 'wolf', 12], ['wolf', 'bird', 12]],
  layers: () => [printed(() => trails.flatMap(trailPrints))],
  // (content/briefs/whitesands.json, `light`, `event-storm`: a storm on this shore is inferred; that it comes just now is imagined)
  says: [{ at: 0, say: 'A cool, clear morning. The mud is soft.' }, { at: 42, say: 'The wind gets up, and clouds come over the lake.' }, { at: 74, say: 'Rain. It wets the mud, and every foot sinks in a little.' }, { at: 112, say: 'It clears. Fresh mud covered footprints here, and kept them.' }],
  sky: [{ at: 0, air: { thick: 0.006, rain: 0 } }, { at: 44, air: { thick: 0.002, rain: 0 } }, { at: 70, air: { sky: ['#3d5263', '#a9b3b6'], fog: '#8f9a9e', light: [1.05, 1.03, 1.0], shade: [0.44, 0.52, 0.62], thick: 0.006, wet: 0.7, rain: 0.3 } },
    { at: 82, air: { sky: ['#37495a', '#99a5aa'], fog: '#84909a', light: [0.98, 0.98, 0.97], shade: [0.44, 0.52, 0.62], thick: 0.008, wet: 0.95, rain: 0.8 } }, { at: 104, air: { sky: ['#456074', '#c4c8c2'], fog: '#9aa6a8', light: [1.2, 1.14, 1.02], thick: 0.007, wet: 0.95, rain: 0.25 } }, { at: 116, air: { rain: 0, wet: 0.9, thick: 0.004 } }, { at: 172, air: { thick: 0.005, rain: 0 } }],
  cues: [{ at: 0, kind: 'arrive', who: ['mam'], near: 0.8, up: 1.5 }, { at: 40, kind: 'along', who: ['sloth'] }, { at: 84, kind: 'along', who: ['wolf'] }, { at: 122, kind: 'along', who: ['bird'] }, { at: 150, kind: 'along', who: ['mam'] }] };
