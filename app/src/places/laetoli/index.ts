// Laetoli, 3.66 million years ago, on the fresh ash: the animals whose prints are named from this same ash, and no others (content/briefs/laetoli.json; who they are is imagined). The three upright walkers are not among them: they have gone by, and what one sees of them
// here is what they left, as everybody since has. One walks with them in the scene itself (app/src/Walk.tsx).
import type { Place } from '../../engine/troupe';
import type { Character } from '../../engine/types';
import play from '../../../../content/play/laetoli.json';
import { trailPrints, type Trail } from '../../play/tracks';
import { printed } from '../../land/prints';
const who = (pair: [string, string], wants: string, temper: Character['temper'], says: string, keys: Character['tell']['keys'], loop: Character['loop']): Character => ({ pair, wants, temper, tell: { says, keys }, loop });
const horse = who(['quick', 'careful'], 'firm ground under every foot', 'easy', 'It tries the ash with one toe before it trusts it.', [[0, {}], [0.5, { paw: 0.7, nod: 0.3 }], [1.2, { paw: 0.1, nod: 0.35 }], [1.8, { raise: 0.4, ear: 0.8 }], [3, {}]], [['graze', 24], ['look', 6], ['walk', 12], ['rest', 12]]);
const fowl = who(['busy', 'nervous'], 'whatever the others have just found', 'playful', 'It runs three steps, stops, and looks as if it had never run at all.', [[0, {}], [0.3, { raise: 0.6, turn: 0.6 }], [0.9, { raise: 0.6, turn: -0.6 }], [1.6, { nod: 0.4 }], [2.4, {}]], [['sniff', 8], ['dig', 10], ['look', 4], ['walk', 8], ['preen', 8]]);
const tiny = who(['tiny', 'bold'], 'a bush to stand beside', 'easy', 'It freezes, and only its ears go round.', [[0, {}], [0.3, { raise: 0.6, ear: 1 }], [1.4, { raise: 0.6, ear: -0.6 }], [2.4, { raise: 0.5, ear: 1 }], [3.2, {}]], [['browse', 18], ['look', 6], ['walk', 9], ['rest', 12]]);
const gaz = who(['graceful', 'unsure'], 'to stay with the others', 'easy', 'It lifts its head in the middle of a mouthful, and forgets to chew.', [[0, {}], [0.4, { raise: 0.5, turn: 0.4 }], [2, { raise: 0.5, turn: 0.1 }], [3, {}]], [['graze', 26], ['look', 6], ['walk', 12], ['rest', 16]]);
const hare = who(['still', 'sudden'], 'not to be noticed', 'playful', 'It sits up tall, washes one ear, and goes flat again.', [[0, {}], [0.4, { raise: 0.8 }], [1.4, { raise: 0.8, tip: 0.5, ear: -0.5 }], [2.2, { raise: 0.4 }], [3, {}]], [['graze', 12], ['look', 7], ['walk', 6], ['preen', 8], ['rest', 14]]);
const tall = who(['lofty', 'kind'], 'the highest leaf', 'easy', 'It bends its long neck all the way down to see what you are.', [[0, {}], [0.9, { nod: 0.5, turn: 0.3 }], [2.2, { nod: 0.6, turn: 0.3, ear: 0.6 }], [3.6, {}]], [['browse', 28], ['look', 8], ['walk', 14], ['rest', 12]]);
const rhino = who(['solid', 'fussy'], 'to be left to its grass', 'fond', 'It turns one ear forwards and one back, and listens to both.', [[0, {}], [0.5, { ear: 0.9, raise: 0.2 }], [1.6, { ear: -0.9, raise: 0.2 }], [2.8, {}]], [['graze', 32], ['sniff', 7], ['walk', 12], ['rest', 20]]);
const great = who(['enormous', 'gentle'], 'the small one close beside it', 'fond', 'It looks round for the small one, though the small one is right there.', [[0, {}], [0.8, { turn: 0.6, ear: 0.6 }], [2, { turn: 0.7, nod: 0.2 }], [3.2, {}]], [['browse', 26], ['look', 7], ['walk', 16], ['rest', 18]]);
export const trails = play.tracks as unknown as Trail[];
export const place: Place = { id: 'laetoli', land: 'p-laetoli', round: 180, seed: 5.3, still: 40,
  elements: { acts: [['wind', 70], ['earth', 60]], blows: 0.3, force: 0.5, soil: 0.35, level: null, flow: 0, rain: 0, fire: null },
  bands: [
    { id: 'horse', name: 'Hipparion', called: 'Hipparion', sheet: 'l-horse', who: horse, len: 2.1, n: 2, young: 1, small: 0.64, seed: 2.1, starts: 3, room: 1.3,
      round: [{ at: [-5, -7], do: [['graze', 22], ['look', 5]], face: 0.3 }, { at: [-5, -12] }, { at: [-10, -14], do: [['rest', 14]], face: 2.9 }, { at: [-14.5, -10], do: [['graze', 18]], face: -1.9 }, { at: [-10.5, -5.5] }] },
    { id: 'fowl', name: 'Guineafowl', called: 'guineafowl', sheet: 'l-fowl', who: fowl, len: 0.5, n: 4, seed: 1.3, starts: 2, times: 2, room: 2.2,
      round: [{ at: [8, 5], do: [['sniff', 7], ['dig', 9], ['look', 4]], face: 0.6 }, { at: [12.5, 1.5], do: [['dig', 8], ['preen', 7]], face: 2.6 }, { at: [10.5, 7.5] }] },
    { id: 'dik', name: 'Tiny antelopes', called: 'tiny antelope', sheet: 'l-dikdik', who: tiny, len: 0.6, n: 4, seed: 3.7, starts: 6, room: 2.4,
      round: [{ at: [-13, 9.5], do: [['browse', 20], ['look', 6]], face: 0.3 }, { at: [-19, 6.5], do: [['rest', 12], ['look', 5]], face: 2.8 }, { at: [-17, 11] }] },
    { id: 'gaz', name: 'Gazelle-sized antelopes', called: 'antelope', sheet: 'l-antelope', who: gaz, len: 1.2, n: 3, seed: 4.4, starts: 12, room: 1.5,
      round: [{ at: [8, -11], do: [['graze', 24], ['look', 6]], face: 0.1 }, { at: [12, -14] }, { at: [11.5, -19], do: [['rest', 16]], face: 2.4 }, { at: [7, -22.5] }, { at: [3, -18], do: [['graze', 14]], face: -2 }, { at: [3.5, -12.5] }] },
    { id: 'hare', name: 'Hares', called: 'hare', sheet: 'l-hare', who: hare, len: 0.45, n: 2, seed: 6.2, starts: 1, room: 3, 
      round: [{ at: [23, 3.5], do: [['graze', 12], ['look', 7]], face: 2.8 }, { at: [26.5, 0.5], do: [['preen', 8], ['rest', 12]], face: 0.5 }, { at: [27, 4.5] }] },
    { id: 'tall', name: 'Giraffes', called: 'giraffe', sheet: 'l-giraffe', who: tall, len: 3.6, n: 2, seed: 7.9, starts: 20, room: 1.1,
      round: [{ at: [-17, -21], do: [['browse', 28], ['look', 8]], face: -0.3 }, { at: [-21, -25] }, { at: [-27, -23], do: [['browse', 20]], face: 2.9 }, { at: [-28.5, -17] }, { at: [-22, -15.5] }] },
    { id: 'rhino', name: 'Rhinoceros', called: 'rhinoceros', sheet: 'l-rhino', who: rhino, len: 3.5, seed: 5.5, starts: 30,
      round: [{ at: [25, -8], do: [['graze', 30], ['sniff', 7]], face: 1.2 }, { at: [28, -13] }, { at: [24, -18], do: [['rest', 22]], face: 3.0 }, { at: [20, -12] }] },
    { id: 'great', name: 'Elephant relatives', called: 'elephant relative', sheet: 'l-elephant', who: great, len: 5.6, n: 1, young: 1, small: 0.48, seed: 8.3, starts: 40,
      round: [{ at: [15, -26], do: [['browse', 26], ['look', 7]], face: -0.4 }, { at: [21, -30] }, { at: [28, -28], do: [['rest', 20]], face: 1.4 }, { at: [26, -23] }, { at: [18, -21.5] }] }],
  notice: [['gaz', 'great', 14], ['rhino', 'great', 16], ['gaz', 'rhino', 14], ['fowl', 'horse', 8], ['dik', 'horse', 8]],
  layers: () => [printed(() => trails.flatMap(trailPrints))],
  sky: [{ at: 0, air: { thick: 0.008, dust: 0.1 } }, { at: 90, air: { thick: 0.003, dust: 0.3 } }],
  cues: [{ at: 0, kind: 'arrive', who: ['horse'], near: 0.8, up: 1.5 }, { at: 36, kind: 'along', who: ['dik'] }, { at: 76, kind: 'along', who: ['rhino'] }, { at: 112, kind: 'along', who: ['horse'] }, { at: 146, kind: 'along', who: ['horse'], near: 0.8 }] };
