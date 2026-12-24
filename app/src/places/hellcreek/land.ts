// Hell Creek as ground you could walk on: an old river bend under conifers and broad-leaved trees, with a wet meadow on this side of it. What is known of the place, and what is guessed, is in content/briefs/hellcreek.json.
import { COUNTRIES, sun, type Country } from '../../land/world';
const F = COUNTRIES.flood, sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** the river's middle: it comes in from the left, swings towards us round the meadow, and goes off again behind the trees */
export const bed = (x: number) => { const q = ((x % 1280) + 1920) % 1280 - 640; return -30 + 13 * Math.exp(-(((q - 6) / 26) ** 2)) - 9 * Math.exp(-(((q + 52) / 30) ** 2)) - 6 * Math.sin(q * 0.0196); };
export const land: Country = { ...F, packs: { soil: 'litter', green: 'green' }, soil: ['#4a3f2e', '#7a6a4a'], river: -1.1, wide: 12, bed, hill: 18, peak: 70, rough: 0.45, side: 0, wood: 0.85, cover: 0.66, wind: 0.5, moss: 0.7,
  // the meadow lies a little lower in the middle and holds the rain; a low bar of sand on the inside of the bend
  shape: (x, z, h) => { const q = ((x % 1280) + 1920) % 1280 - 640, m = Math.exp(-(((q + 4) / 30) ** 2) - ((z + 1) / 13) ** 2); return h * (1 - 0.7 * m) - 0.35 * m + 0.9 * sm(16, 34, Math.abs(z + 2)) * (z > 0 ? 1 : 0); },
  open: [[0, 0, 17], [-22, -4, 14], [24, -3, 15], [6, -17, 15], [-8, 14, 17], [12, 16, 16], [34, 6, 12], [-36, 4, 12], [-12, -33, 9], [-14, -44, 10], [14, -42, 12], [34, -40, 9], [-24, -24, 9]],
  plants: [
    { kind: 'snag', per: 0, from: 0, to: 0, h: [15, 22], col: '#4a6444', alt: '#6f7a44', spots: [[-27, -39, 20, 0.6], [44, -13, 17, 2.1]] },
    { kind: 'log', per: 0, from: 0, to: 0, h: [9, 14], col: '#6a5a44', spots: [[17, -9.5, 11, 0.35], [-31, 3, 9, 2.4]] },
    { kind: 'stone', per: 0.35, from: 24, to: -60, h: [0.12, 0.6], col: '#66655a', bunch: 0.8, bank: 1 },
    { kind: 'spire', per: 1.3, from: 26, to: -210, h: [11, 27], col: '#3b5940', alt: '#56703c', bunch: 0.5 },
    { kind: 'round', per: 0.9, from: 24, to: -150, h: [7, 17], col: '#4d7a3c', alt: '#7f8f3c', bunch: 0.55 },
    { kind: 'palm', per: 0.35, from: 20, to: -70, h: [2.5, 6], col: '#6d9440', alt: '#4c7a3c', bunch: 0.5 },
    { kind: 'bush', per: 2.2, from: 22, to: -70, h: [0.5, 1.15], col: '#5d7a3a', alt: '#8a8a40', bunch: 0.75 },
    { kind: 'fern', per: 210, from: 34, to: -44, h: [0.2, 0.8], col: '#5f8a42', alt: '#8a9446', bunch: 0.62 },
    { kind: 'horsetail', per: 70, from: 10, to: -52, h: [0.5, 1.5], col: '#6c9550', bunch: 0.55, bank: 1 }],
  air: { ...F.air, sky: ['#7d9db0', '#f1dfb6'], fog: '#c6cfc0', glow: '#ffe2a6', sun: sun(0.72, 0.42), thick: 0.013, far: 0.0024, wet: 0.5, dust: 0.35, sat: 1.05 } };
