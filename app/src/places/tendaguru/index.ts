// Tendaguru, about 150 million years ago, one day on the shore where the wind turns round (content/briefs/tendaguru.json has the evidence; the day is imagined). The land, with nobody in it yet: wind leads.
import type { Place } from '../../engine/troupe';
import { sun } from '../../land/world';
import { bed, TREE } from './land';
import { layers, ROUND, SEA } from './layers';
const LAND = SEA - Math.PI, W = Math.PI;
export const place: Place = { id: 'tendaguru', land: 'p-tendaguru', round: ROUND, seed: 3.3, still: 214,
  // the wind: from the land at first light, dying; nothing at all; then round it comes, from the sea, and grows until the tide is full; and drops with the sun
  elements: { acts: [['wind', 1e5]], blows: SEA, force: 1.2, turns: { round: ROUND, at: [[0, LAND, 0.42], [28, LAND, 0.22], [56, LAND, 0], [76, SEA, 0], [83, SEA, 1.15], [118, SEA, 1.1], [146, SEA, 1.5], [181, SEA, 0.9], [212, SEA, 0.08], [230, SEA, 0], [238, LAND, 0]] }, soil: 0.6, level: -1.08, flow: 0.3, bed, wide: 7, rain: 0, fire: null },
  bands: [], layers: () => layers(),
  // the light goes over the north, as it does in the south of the world: up out of the sea, high behind the flats at noon, and down behind the forest
  sky: [
    { at: 0, air: { sky: ['#4b5f7d', '#f2c39a'], fog: '#c3b3a8', glow: '#ffc98a', sun: sun(0.98, 0.10), light: [1.55, 1.16, 0.80], shade: [0.34, 0.40, 0.52], thick: 0.006, low: 0.5, far: 0.0010, bloom: 0.8 } },
    { at: 28, air: { sky: ['#5f8fae', '#e3ebe2'], fog: '#cfdcda', glow: '#fff0cf', sun: sun(0.72, 0.42), light: [1.70, 1.52, 1.22], shade: [0.42, 0.50, 0.60], thick: 0.002, far: 0.0010, bloom: 0.5 } },
    { at: 62, air: { sky: ['#6fa3b8', '#f3f1e4'], fog: '#e9e7d8', glow: '#fffbe8', sun: sun(0.05, 0.86), light: [1.70, 1.62, 1.42], shade: [0.46, 0.52, 0.58], thick: 0.001, far: 0.0016, bloom: 0.7 } },
    { at: 92, air: { sky: ['#4a86a4', '#dbe9e6'], fog: '#c6dad8', glow: '#fff6dc', sun: sun(-0.25, 0.80), light: [1.75, 1.64, 1.40], shade: [0.42, 0.52, 0.62], far: 0.0010, bloom: 0.45 } },
    { at: 118, air: { sky: ['#3f7894', '#cfdfdd'], fog: '#b9ced0', glow: '#fff1d0', sun: sun(-0.55, 0.66), light: [1.72, 1.56, 1.28], shade: [0.38, 0.48, 0.58], far: 0.0010, bloom: 0.45 } },
    { at: 146, air: { sky: ['#5b7680', '#d9cfb4'], fog: '#cbbf9f', glow: '#ffe6ac', sun: sun(-0.82, 0.48), light: [1.50, 1.30, 0.98], shade: [0.40, 0.45, 0.50], far: 0.0022, bloom: 0.55 } },
    { at: 181, air: { sky: ['#39485f', '#8f9aa6'], fog: '#8d98a3', glow: '#ffd68c', sun: sun(-1.05, 0.26), light: [1.90, 1.38, 0.78], shade: [0.30, 0.36, 0.48], far: 0.0011, bloom: 0.55 } },
    { at: 212, air: { sky: ['#41587a', '#f0a877'], fog: '#b99a90', glow: '#ff9d5a', sun: sun(-0.98, 0.075), light: [1.62, 0.92, 0.50], shade: [0.30, 0.34, 0.47], thick: 0.001, far: 0.0010, bloom: 0.9 } }],
  cues: [
    { at: 0, kind: 'arrive', who: [], look: [TREE[0] - 4, TREE[1], 17, 13, W], up: 7 },
    { at: 30, kind: 'wide', who: [], look: [-20, -10, 22, 6, 0.4], up: 3 },
    { at: 58, kind: 'wide', who: [], look: [-5, 10, 5, 0.3, 1.2], up: 0.6 },
    { at: 82, kind: 'wide', who: [], look: [34, -22, 24, 5, W], up: 3 },
    { at: 114, kind: 'wide', who: [], look: [-44, -40, 24, 10, 0] },
    { at: 144, kind: 'along', who: [], look: [TREE[0] - 3, TREE[1], 13, 13, 0.9] },
    { at: 178, kind: 'wide', who: [], look: [26, -30, 30, 8, W], up: 2 },
    { at: 208, kind: 'wide', who: [], look: [TREE[0] - 4, TREE[1], 16, 13, 0.1] }] };
