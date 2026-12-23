// What swims in the seas and rivers seen from above, one sheet each, for its body in the round (body/swim.ts, body/forms.ts). Shapes follow the fossils of the
// animal or its nearest known relative; every colour is imagined, as it is for nearly every fossil animal. Backs are kept light enough to be seen in dark water.
import type { Sheet } from './draw';
import { drawnAs } from './index';
const F = { plan: 'form', hip: 0.1, skull: 0.2, coat: 'scales' as const, mood: 'calm' as const }, L = { plan: 'swimmer', hip: 0.1, coat: 'scales' as const, head: 'mosa', mood: 'calm' as const }, T = { plan: 'seaturtle', hip: 0.1, coat: 'scales' as const, mood: 'calm' as const }, B = { plan: 'fish', hip: 0.1, skull: 0.2, coat: 'scales' as const, mood: 'calm' as const }, K = { ...B, plan: 'shark', teeth: true };
const ALL: Record<string, Omit<Sheet, 'id'>> = {
  // the Kansas sea
  Tylosaurus: { ...L, len: 12, head: 'ram', girth: 0.06, skull: 0.135, deep: 0.31, body: 0.32, tail: 0.49, neck: 0.05, fluke: 'mosasaur', fin: 0.12, flipper: 0.12, flipW: 0.046, tone: '#6d7763', belly: '#d9d6c8', mark: '#252d33', pattern: 'dapple', teeth: true, eye: '#e8d060' },
  'Newborn Clidastes': { ...L, len: 0.66, girth: 0.056, skull: 0.15, deep: 0.36, body: 0.3, tail: 0.5, neck: 0.05, fluke: 'mosasaur', fin: 0.11, flipper: 0.11, flipW: 0.044, tone: '#7f9a86', belly: '#ecebd0', mark: '#3e5a4c', pattern: 'spots', teeth: true, eye: '#f2c04a', eyeR: 0.07 },
  'Short-necked plesiosaur': { ...L, len: 2.5, head: 'gavial', girth: 0.088, skull: 0.19, deep: 0.27, body: 0.25, tail: 0.24, neck: 0.12, neckR: 0.044, flipper: 0.21, flipW: 0.052, hindflip: 1, tone: '#6d8a8e', belly: '#ece8d4', mark: '#34525a', pattern: 'saddle', teeth: true, eye: '#f0c04a' },
  Cretoxyrhina: { ...K, len: 5, girth: 0.092, tail: 0.5, fin: 0.14, dorsal: 0.11, flipper: 0.18, tone: '#76858f', belly: '#eeeee6', mark: '#3e4a54', pattern: 'plain', eye: '#1c1a18', eyeR: 0.012 },
  Xiphactinus: { ...B, len: 4.5, girth: 0.086, tail: 0.5, fin: 0.15, dorsal: 0.05, flipper: 0.13, teeth: true, gape: 0.05, tone: '#8aa6b4', belly: '#f3f2e6', mark: '#3c5c70', pattern: 'plain', eye: '#f0e0a0', eyeR: 0.018 },
  Protostega: { ...T, len: 3, skull: 0.19, body: 0.31, shell: 0.1, flipper: 0.5, tone: '#a8986a', belly: '#ece0b8', mark: '#4a3f26', eye: '#e8c468', eyeR: 0.015 },
  Hesperornis: { ...F, head: 'hesperornis', len: 1.5, tone: '#4a4f58', belly: '#f0ede2', mark: '#23262c', pattern: 'plain', teeth: true, eye: '#d8583a' },
  // the whale valley
  Basilosaurus: { ...F, head: 'basilosaur', len: 16, tone: '#4a5a6a', belly: '#dcdcd2', mark: '#b9bfb2', pattern: 'dapple', teeth: true, eye: '#c9a24a' },
  Dorudon: { ...F, head: 'dorudon', len: 5, tone: '#5c6c7a', belly: '#ebe9de', mark: '#c2c6ba', pattern: 'dapple', teeth: true, eye: '#c9a24a' },
  Eotheroides: { ...F, head: 'seacow', len: 2.3, tone: '#8a7a66', belly: '#d8ccb6', mark: '#4c4034', pattern: 'dapple', eye: '#3a2c20' },
  'Lemon shark cousin (Negaprion)': { ...K, len: 2.5, girth: 0.08, tail: 0.5, fin: 0.12, dorsal: 0.09, flipper: 0.17, tone: '#b0a16c', belly: '#f2ecd2', mark: '#7c7048', pattern: 'plain', eye: '#d8c060', eyeR: 0.012 },
  Otodus: { ...K, len: 5, girth: 0.1, tail: 0.5, fin: 0.14, dorsal: 0.12, flipper: 0.19, tone: '#7c8992', belly: '#eeeee6', mark: '#444f59', pattern: 'plain', eye: '#1c1a18', eyeR: 0.012 },
  Sawfish: { ...F, head: 'sawfish', len: 4.5, tone: '#a89a70', belly: '#efe8cf', mark: '#71663f', pattern: 'plain', eye: '#d0b45a' },
  Qarmoutus: { ...F, head: 'catfish', len: 2, tone: '#8c8a6c', belly: '#ded8ba', mark: '#525038', pattern: 'dapple', eye: '#d8c468' },
  Pycnodus: { ...F, head: 'plate', len: 0.6, tone: '#d0b45c', belly: '#f3e9c2', mark: '#6e5a30', pattern: 'bands', eye: '#f2e2a0' },
  'Sea turtle': { ...T, len: 0.9, skull: 0.18, body: 0.31, shell: 0.12, flipper: 0.44, tone: '#a8984e', belly: '#ece0b8', mark: '#5a4826', eye: '#e8c468', eyeR: 0.018 },
  // the great river of the Kem Kem
  Onchopristis: { ...F, head: 'sawfish', len: 3, tone: '#9c8c66', belly: '#ece2c4', mark: '#62563a', pattern: 'dapple', eye: '#d0b45a' },
  Axelrodichthys: { ...F, head: 'coelacanth', len: 3.5, tone: '#6f8494', belly: '#c9ccc0', mark: '#d6dcd6', pattern: 'spots', eye: '#cfe08a' },
  Neoceratodus: { ...F, head: 'lungfish', len: 1.3, tone: '#8a8258', belly: '#e0d2a4', mark: '#5a5436', pattern: 'dapple', eye: '#c8a850' },
  Obaichthys: { ...F, head: 'gar', len: 0.3, girth: 1.15, tone: '#9aa57c', belly: '#ece8c8', mark: '#5c6644', pattern: 'spots', teeth: true, eye: '#e8d888' },
  Elosuchus: { ...F, head: 'thincroc', len: 7.7, tone: '#807a56', belly: '#d8cda2', mark: '#4c4830', pattern: 'bands', teeth: true, eye: '#e0c050' },
  'side-necked turtles': { ...T, len: 0.45, skull: 0.2, body: 0.36, shell: 0.13, flipper: 0.2, tone: '#8a8456', belly: '#e0d2a0', mark: '#5a5030', eye: '#e8c468', eyeR: 0.02 },
  // the rivers of the first rainforest
  Acherontisuchus: { ...F, head: 'thincroc', len: 5.5, tone: '#7c7450', belly: '#d8cda2', mark: '#46402a', pattern: 'saddle', teeth: true, eye: '#e0c050' },
  Anthracosuchus: { ...F, head: 'croc', len: 4.9, girth: 1.1, tone: '#867a5a', belly: '#d8cda2', mark: '#4e4430', pattern: 'bands', teeth: true, eye: '#e0c050' },
  Titanoboa: { plan: 'coils', hip: 0.1, skull: 0.034, coat: 'scales', mood: 'calm', len: 12.8, girth: 0.0235, tone: '#84793a', belly: '#dcc67c', mark: '#231d10', face: '#94863f', pattern: 'blotch', eye: '#d8a63a' },
  Carbonemys: { ...T, len: 1.72, skull: 0.22, body: 0.39, shell: 0.15, flipper: 0.18, tone: '#7f7650', belly: '#ded0a0', mark: '#574c30', eye: '#e8c468', eyeR: 0.018 },
  Puentemys: { ...T, len: 1.5, skull: 0.19, body: 0.38, shell: 0.11, flipper: 0.18, tone: '#8a7a52', belly: '#ded0a0', mark: '#5c4c30', eye: '#e8c468', eyeR: 0.018 },
  lungfish: { ...F, head: 'lungfish', len: 1, tone: '#8c7f58', belly: '#e0d2a4', mark: '#5c5036', pattern: 'spots', eye: '#c8a850' },
  'a tarpon or eel relative': { ...B, len: 0.8, girth: 0.1, tail: 0.48, fin: 0.15, dorsal: 0.08, flipper: 0.11, tone: '#a4bcc0', belly: '#f7f6ea', mark: '#4c6c74', pattern: 'plain', eye: '#f0ecc8', eyeR: 0.028 },
  // the lake at Messel
  Eoconstrictor: { plan: 'coils', hip: 0.1, skull: 0.034, coat: 'scales', mood: 'calm', len: 1, girth: 0.021, tone: '#a08a52', belly: '#ece0b4', mark: '#4a3620', face: '#ab9660', pattern: 'blotch', eye: '#c8782a' },
  // small waters elsewhere
  Shamosuchus: { ...F, head: 'croc', len: 1, tone: '#96875e', belly: '#e0d4aa', mark: '#5c5034', pattern: 'bands', teeth: true, eye: '#e0c050' },
  Champsosaurus: { ...F, head: 'champsosaur', len: 2, girth: 1.08, tone: '#8c8258', belly: '#dfd3a6', mark: '#544a30', pattern: 'dapple', teeth: true, eye: '#e0c050' },
  Eutretauranosuchus: { ...F, head: 'croc', len: 1.8, tone: '#8b7f58', belly: '#dfd3a6', mark: '#524830', pattern: 'saddle', teeth: true, eye: '#e0c050' },
  'softshell turtles': { ...T, len: 0.75, skull: 0.2, body: 0.37, shell: 0.075, flipper: 0.21, tone: '#94885c', belly: '#e6dab0', mark: '#82754c', eye: '#e8c468', eyeR: 0.014 },
  Dinochelys: { ...T, len: 0.25, skull: 0.2, body: 0.37, shell: 0.13, flipper: 0.18, tone: '#857c50', belly: '#e0d2a0', mark: '#5a5030', eye: '#e8c468', eyeR: 0.02 },
  gar: { ...F, head: 'gar', len: 1.5, tone: '#93a07c', belly: '#ece8cc', mark: '#4f5a40', pattern: 'spots', teeth: true, eye: '#e8d888' },
  Allaeochelys: { ...T, len: 0.2, skull: 0.2, body: 0.36, shell: 0.09, flipper: 0.24, tone: '#8c8a5e', belly: '#e6dab0', mark: '#68643e', eye: '#e8c468', eyeR: 0.02 },
  'Atractosteus (a gar)': { ...F, head: 'gar', len: 0.25, girth: 1.12, tone: '#98a07a', belly: '#ece8cc', mark: '#56603e', pattern: 'spots', teeth: true, eye: '#e8d888' },
  'Cyclurus (a bowfin)': { ...F, head: 'bowfin', len: 0.25, tone: '#88865c', belly: '#e6deb4', mark: '#4c4c30', pattern: 'dapple', teeth: true, eye: '#d8a050' },
  // the first reefs and coal swamps
  Materpiscis: { ...F, head: 'ptyctodont', len: 0.25, girth: 1.2, deep: 1, tone: '#d8b088', belly: '#efdcc0', mark: '#7a4a2c', pattern: 'cape', eye: '#d8dc98' },
  Austroptyctodus: { ...F, head: 'ptyctodont', len: 0.25, girth: 1.2, deep: 1, tone: '#c2c890', belly: '#e8e4c8', mark: '#4e5c34', pattern: 'cape', eye: '#e2d088' },
  Compagopiscis: { ...F, head: 'armoured', len: 0.3, girth: 1.22, deep: 1, tone: '#d9a05c', belly: '#ecdcc0', mark: '#6e3a1e', pattern: 'cape', teeth: true, eye: '#d8c878' },
  Incisoscutum: { ...F, head: 'armoured', len: 0.3, girth: 1.28, deep: 1, tone: '#d3b8a4', belly: '#e6e4d6', mark: '#5c3038', pattern: 'cape', teeth: true, eye: '#d8c878' },
  Onychodus: { ...F, head: 'lobefin', len: 1.5, tone: '#8c9870', belly: '#dcd8bc', mark: '#2e3826', pattern: 'dapple', teeth: true, eye: '#d8b850' },
  Chirodipterus: { ...F, head: 'lobefin', len: 0.4, girth: 1.3, tone: '#a4926a', belly: '#e8dcbc', mark: '#62543a', pattern: 'spots', eye: '#d8c878' },
  Gogosardina: { ...B, len: 0.12, girth: 0.1, tail: 0.46, fin: 0.12, dorsal: 0.06, flipper: 0.09, tone: '#b4c2b4', belly: '#f7f5e8', mark: '#5c7468', pattern: 'plain', eye: '#efe8c0', eyeR: 0.034 },
  Strepsodus: { ...F, head: 'lobefin', len: 3, girth: 0.92, tone: '#747c5e', belly: '#d2ccaa', mark: '#3c4230', pattern: 'saddle', teeth: true, eye: '#d8b850' },
  Orthacanthus: { ...F, head: 'eelshark', len: 2, tone: '#8a7c60', belly: '#ddd0b0', mark: '#4e4430', pattern: 'bands', teeth: true, eye: '#d8c060' },
  // the lagoon of Solnhofen
  Aspidorhynchus: { ...F, head: 'gar', len: 0.6, girth: 0.9, tone: '#96b0b4', belly: '#f4f2e4', mark: '#4c6a74', pattern: 'plain', teeth: true, eye: '#f0e8b8' },
  Leptolepides: { ...B, len: 0.08, girth: 0.1, tail: 0.46, fin: 0.13, dorsal: 0.06, flipper: 0.09, tone: '#b8c8c4', belly: '#f8f7ec', mark: '#5e7c80', pattern: 'plain', eye: '#efe8c0', eyeR: 0.034 },
  Tharsis: { ...B, len: 0.25, girth: 0.125, tail: 0.46, fin: 0.15, dorsal: 0.09, flipper: 0.11, tone: '#a8bcc2', belly: '#f7f6ea', mark: '#4c6c7c', pattern: 'plain', eye: '#f0ecc8', eyeR: 0.028 },
};
const MADE = new Map<string, Sheet>(Object.entries(ALL).map(([n, s]) => [n, { ...s, id: 'w-' + n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '') } as Sheet]));
export const SWIMMERS: Sheet[] = [...MADE.values()];
/** the sheet its body is made from when it swims: its own here, or the one it is drawn from elsewhere */
export const swumAs = (name: string): Sheet | undefined => MADE.get(name) || drawnAs(name);
