// Laetoli as ground you could walk on: open bush country under fresh grey ash, with flat thorn trees and an old volcano far off. What is known of the place, and what is guessed, is in content/briefs/laetoli.json. North is away from us, as in the walk one follows there (app/src/walk).
import { COUNTRIES, sun, type Country } from '../../land/world';
const S = COUNTRIES.savanna;
export const land: Country = { ...S, packs: { soil: 'ash', green: 'litter' }, soil: ['#6f6d69', '#aaa69d'], rock: ['#5f5b55', '#a09a8e'], green: '#8d8a72', cover: 0.12, hill: 10, peak: 120, step: 0, rough: 0.25, side: 0, river: null, wood: 0.1, wind: 0.5, moss: 0,
  // (level as a floor where the trails lie: thin ash on a plain)
  shape: (x, z, h) => { const q = ((x % 1280) + 1920) % 1280 - 640, m = Math.exp(-((q / 46) ** 4) - ((z + 9) / 34) ** 4); return h * (1 - 0.86 * m); },
  bare: [[1.6, 8, 3.4, 0], [1.4, 2, 3.4, 0], [1.2, -4, 3.4, 0], [1, -10, 3.4, 0], [0.8, -15.5, 3.4, 0], [-9, 6, 3.4, 0], [-14, 1, 3.4, 0], [-19, -4, 3.4, 0], [20, 5, 4, 0], [18.5, -3, 4, 0], [17, -11, 4, 0]],
  open: [[0, 0, 15], [1.5, 9, 7], [1, -9, 9], [1, -18, 8], [-10, 5, 8], [-17, -3, 9], [-24, -9, 8], [20, 4, 9], [18, -6, 9], [16, -15, 8], [-9, -16, 9], [10, 7, 8], [-20, 9, 7], [28, -6, 7], [-28, 4, 7], [4, -30, 12], [0, -60, 20]],
  plants: [
    { kind: 'umbrella', per: 0, from: 0, to: 0, h: [5, 7], col: '#566a38', alt: '#7f8a48', spots: [[-12, -20, 6.2, 0.4], [-2, -27, 5.9, 2.9], [-27.5, -23, 5.6, 2.2], [8, -29.5, 5.8, 1.1], [33, -19, 6.4, 3.3], [-31, 11, 5.2, 4.4], [32, 11, 5.4, 0.9]] },
    { kind: 'umbrella', per: 0.2, from: -26, to: -230, h: [4.6, 7], col: '#566a38', alt: '#7f8a48', bunch: 0.5 },
    { kind: 'stone', per: 0.25, from: 20, to: -70, h: [0.1, 0.34], col: '#8a857b', bunch: 0.8 },
    { kind: 'bush', per: 3.4, from: 22, to: -130, h: [0.45, 1.2], col: '#55683a', alt: '#7f8648', bunch: 0.72 },
    // (not much grass: the burrows that insects left say so)
    { kind: 'grass', per: 95, from: 24, to: -44, h: [0.2, 0.55], col: '#c0a862', alt: '#8a944f', bunch: 0.9 }],
  // after rain, the sun low behind us and to the right
  air: { ...S.air, sky: ['#5d7a92', '#e6d6bb'], fog: '#b9b9b4', glow: '#ffe2b0', sun: sun(2.25, 0.42), light: [1.9, 1.66, 1.32], shade: [0.42, 0.48, 0.58], thick: 0.004, far: 0.0017, sat: 0.96, deep: 1.28, wet: 0.5, rain: 0, dust: 0.2, bloom: 0.55, oil: 0.6, heaps: 0.3 } };
