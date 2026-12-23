// What swims in the seas and rivers seen from above, one sheet each, for its body in the round (body/swim.ts, body/forms.ts). Shapes follow the fossils of the
// animal or its nearest known relative; every colour is imagined, as it is for nearly every fossil animal. Backs are kept light enough to be seen in dark water.
import type { Sheet } from './draw';
import { drawnAs } from './index';
const F = { plan: 'form', hip: 0.1, skull: 0.2, coat: 'scales' as const, mood: 'calm' as const }, L = { plan: 'swimmer', hip: 0.1, coat: 'scales' as const, head: 'mosa', mood: 'calm' as const }, T = { plan: 'seaturtle', hip: 0.1, coat: 'scales' as const, mood: 'calm' as const }, B = { plan: 'fish', hip: 0.1, skull: 0.2, coat: 'scales' as const, mood: 'calm' as const }, K = { ...B, plan: 'shark', teeth: true }, I = { plan: 'spineless', hip: 0.1, skull: 0.2, coat: 'scales' as const, mood: 'calm' as const };
const ALL: Record<string, Omit<Sheet, 'id'>> = {
  // the animals without backbones (body/spineless.ts): the Burgess sea first
  Anomalocaris: { ...I, head: 'anomalocaris', len: 0.4, tone: '#b8603a', belly: '#efcfa6', mark: '#5a2418', face: '#e2945a', pattern: 'cape', eye: '#3a3f52' },
  Opabinia: { ...I, head: 'opabinia', len: 0.06, tone: '#a68e55', belly: '#ebdfb8', mark: '#4c5a3a', face: '#c9b777', pattern: 'bands', eye: '#33405c' },
  Marrella: { ...I, head: 'marrella', len: 0.02, tone: '#8f78b4', belly: '#dcd0ea', mark: '#3f3466', face: '#b99fd0', pattern: 'cape', eye: '#2b2440' },
  Hallucigenia: { ...I, head: 'hallucigenia', len: 0.025, tone: '#c0a87c', belly: '#efe3c2', mark: '#6c5240', face: '#d8c298', plate: '#5e564c', pattern: 'bands', eye: '#17151a' },
  Wiwaxia: { ...I, head: 'wiwaxia', len: 0.04, tone: '#7f9f9c', belly: '#d2dccf', mark: '#2f4a55', face: '#b3bf9c', pattern: 'spots', eye: '#17151a' },
  Pikaia: { ...I, head: 'pikaia', len: 0.04, tone: '#cdb7a4', belly: '#f2e6d6', mark: '#8a6a62', face: '#dcc4b4', pattern: 'plain', eye: '#17151a' },
  Ottoia: { ...I, head: 'ottoia', len: 0.08, tone: '#bd7560', belly: '#e9bea4', mark: '#71382e', face: '#d08f78', pattern: 'plain', eye: '#17151a' },
  Olenoides: { ...I, head: 'olenoides', len: 0.07, tone: '#84735c', belly: '#cbb896', mark: '#35332f', face: '#a78f6a', pattern: 'spots', eye: '#252a33' },
  Waptia: { ...I, head: 'shrimp', crest: 'fork', len: 0.07, tone: '#cf9266', belly: '#f3dcc0', mark: '#7a4030', face: '#e2b48c', pattern: 'spots', eye: '#22283a' },
  Vauxia: { ...I, head: 'vauxia', len: 0.08, tone: '#cba463', belly: '#e8d3a0', mark: '#6b4a26', face: '#dcbd80', pattern: 'plain', eye: '#17151a' },
  // the fronds of Mistaken Point
  Fractofusus: { ...I, head: 'spindle', len: 0.09, tone: '#ad8c64', belly: '#cdb488', mark: '#4e3a2e', face: '#c4a274', pattern: 'plain', eye: '#17151a' },
  'Charniodiscus procerus': { ...I, head: 'leaf', len: 0.08, tone: '#a47f84', belly: '#dcc4ba', mark: '#54404a', face: '#caaca2', pattern: 'plain', eye: '#17151a' },
  'Charniodiscus spinosus': { ...I, head: 'leaf', len: 0.04, tone: '#97a68c', belly: '#ccd6bc', mark: '#3e4c44', face: '#b0bc9e', pattern: 'plain', eye: '#17151a' },
  Beothukis: { ...I, head: 'leaf', crest: 'paddle', len: 0.08, tone: '#ab936a', belly: '#dccaa0', mark: '#4e4030', face: '#c4ac80', pattern: 'plain', eye: '#17151a' },
  Bradgatia: { ...I, head: 'bush', len: 0.065, tone: '#ac7260', belly: '#e0bca6', mark: '#5c3836', face: '#cc9f88', pattern: 'plain', eye: '#17151a' },
  Primocandelabrum: { ...I, head: 'mop', len: 0.03, tone: '#a4ae94', belly: '#d4dac0', mark: '#46524a', face: '#bcc4a8', pattern: 'plain', eye: '#17151a' },
  Plumeropriscum: { ...I, head: 'mop', len: 0.035, tone: '#bc9f98', belly: '#e4cdc4', mark: '#5a4448', face: '#d0b4aa', pattern: 'plain', eye: '#17151a' },
  Thectardis: { ...I, head: 'cone', len: 0.08, tone: '#a79f8e', belly: '#d4ccb8', mark: '#48423e', face: '#bcb4a0', pattern: 'plain', eye: '#17151a' },
  // the shrimp-shaped ones of the Gogo reef
  Montecaris: { ...I, head: 'shrimp', len: 0.24, tone: '#c07c5e', belly: '#f0d6c0', mark: '#6a3228', face: '#dca07c', pattern: 'bands', eye: '#1c2230' },
  Schugurocaris: { ...I, head: 'shrimp', len: 0.2, tone: '#ab966f', belly: '#ece0c0', mark: '#4f4a34', face: '#c8b68c', pattern: 'spots', eye: '#1c2230' },
  // the coal swamp of Joggins
  Arthropleura: { ...I, head: 'arthropleura', len: 1.5, tone: '#7d5236', belly: '#c09a68', mark: '#2c1c18', face: '#c98a4a', pattern: 'cape', eye: '#17151a' },
  Xyloiulus: { ...I, head: 'millipede', len: 0.05, tone: '#874832', belly: '#bf8b64', mark: '#33201c', face: '#a8663e', pattern: 'plain', eye: '#17151a' },
  'a horseshoe crab': { ...I, head: 'horseshoe', len: 0.03, tone: '#8a7850', belly: '#c9b88c', mark: '#403a2a', face: '#a89568', pattern: 'spots', eye: '#17151a' },
  Dendropupa: { ...I, head: 'snail', len: 0.008, tone: '#c9b288', belly: '#e9dcb8', mark: '#7a6240', face: '#d8c49c', pattern: 'plain', eye: '#17151a' },
  // the lagoon of Solnhofen
  Mesolimulus: { ...I, head: 'horseshoe', len: 0.13, tone: '#94804f', belly: '#d0be8c', mark: '#4c432c', face: '#b09c66', pattern: 'spots', eye: '#17151a' },
  Subplanites: { ...I, head: 'ammonite', len: 0.12, tone: '#d3b588', belly: '#efdfbe', mark: '#7d5636', face: '#e6d0a6', pattern: 'plain', eye: '#17151a' },
  Rhizostomites: { ...I, head: 'jelly', len: 0.3, tone: '#dfeaf2', belly: '#f4f8fa', mark: '#9a8fc4', face: '#d8c4e4', pattern: 'plain', eye: '#17151a' },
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
  // the cold lake of Liaoning
  Hyphalosaurus: { ...L, head: 'gavial', len: 0.9, girth: 0.042, skull: 0.055, deep: 0.4, body: 0.2, tail: 0.46, neck: 0.28, neckR: 0.018, flipper: 0.075, flipW: 0.022, hindflip: 1, fluke: 'mosasaur', fin: 0.03, tone: '#6f7a5a', belly: '#dcd6ac', mark: '#3a4434', pattern: 'bands', eye: '#e8c050' },
  Manchurochelys: { ...T, len: 0.3, skull: 0.2, body: 0.38, shell: 0.1, flipper: 0.19, tone: '#7d7a56', belly: '#ddd2a6', mark: '#474630', eye: '#e8c468', eyeR: 0.02 },
  Lycoptera: { ...B, len: 0.1, skull: 0.24, girth: 0.11, tail: 0.44, fin: 0.12, dorsal: 0.07, flipper: 0.1, tone: '#9fb0a8', belly: '#f4f6ee', mark: '#4e6668', pattern: 'plain', eye: '#f0f2e6', eyeR: 0.034 },
  // the river of Gadoufaoua
  Sarcosuchus: { ...F, head: 'croc', len: 9.3, tone: '#6f7046', belly: '#d9cc98', mark: '#33371f', face: '#8a8450', pattern: 'bands', teeth: true, eye: '#e8b83c' },
  'A river turtle': { ...T, len: 0.5, skull: 0.2, body: 0.36, shell: 0.12, flipper: 0.21, tone: '#8f8450', belly: '#e6d8a4', mark: '#4c4426', eye: '#e8c468', eyeR: 0.018 },
  'A river shark': { plan: 'shark', hip: 0.1, coat: 'scales', mood: 'calm', len: 1, skull: 0.2, girth: 0.09, tail: 0.44, fin: 0.13, dorsal: 0.1, flipper: 0.16, tone: '#a08a5e', belly: '#ece0bc', mark: '#54452c', pattern: 'spots', eye: '#1c1a18', eyeR: 0.014 },
  'A big river fish': { ...F, head: 'gar', len: 1.4, tone: '#9a8d58', belly: '#eee0b4', mark: '#4a4a2c', pattern: 'spots', teeth: true, eye: '#e6c860' },
  'River fish': { ...B, len: 0.35, skull: 0.22, girth: 0.11, tail: 0.44, fin: 0.13, dorsal: 0.09, flipper: 0.11, tone: '#a9a878', belly: '#f6efcf', mark: '#5a6440', pattern: 'plain', eye: '#e8ecdc', eyeR: 0.028 },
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
