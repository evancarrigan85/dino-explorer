// The shore of Lake Otero as ground you could walk on: a wide, pale, damp flat that the lake has drawn back from, with shallow water beyond it, sagebrush on the drier ground and blue hills far off. What is known of the place, and what is guessed, is in
// content/briefs/whitesands.json. No dunes: the white dunes one visits today came later. Nothing says how wide the water was, so it runs out of the picture.
import { COUNTRIES, sun, type Country } from '../../land/world';
const S = COUNTRIES.savanna, sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** where the water begins: a loose, uneven edge, and no cliff */
export const edge = (x: number) => -27.5 + 2.2 * Math.sin(x * 0.11 + 0.6) + 1.1 * Math.sin(x * 0.27 + 2);
export const land: Country = { ...S, packs: { soil: 'ash', green: 'litter' }, soil: ['#8f8a7e', '#d3ccba'], rock: ['#465464', '#75838e'], green: '#7d8470', cover: 0.16, hill: 12, peak: 105, step: 0, rough: 0.2, side: 0, river: -0.5, lake: true, water: '#7d968f', wood: 1, wind: 0.5, moss: 0,
  shape: (x, z, h) => { const q = ((x % 1280) + 1920) % 1280 - 640, flat = h * 0.1, e = edge(q), far = sm(-190, -270, z + 24 * Math.sin(q * 0.02)), shore = z > 15 ? h * 0.5 : flat, y = shore * (1 - sm(e + 9, e - 1, z)) + (-0.5 - 0.055 * Math.max(0, e - z)) * sm(e + 9, e - 1, z); return z < e - 1 ? Math.max(-1.5, y) * (1 - far) + (h + 1) * far : y; },
  bare: [[-2, 8, 3.6, 1], [0.5, 2, 3.6, 1], [3, -4, 3.6, 1], [5.5, -10, 3.6, 1], [-8.5, 7, 3.4, 1], [-10, 1, 3.4, 1], [-12, -4.5, 3.4, 1], [-13.8, -10, 3.4, 1], [-19, 3.5, 3.4, 1], [-9, -4, 3.4, 1], [14, -14, 4, 0], [-4, -19, 5, 0]],
  open: [[0, 0, 16], [-2, 9, 8], [4, -6, 10], [7, -16, 10], [-10, 6, 9], [-13, -3, 10], [-22, -11, 9], [-20, 5, 8], [-4, -9, 9], [14, -16, 12], [-10, -18, 12], [20, -6, 9], [26, -14, 8], [0, -40, 22], [30, -44, 24], [-34, -44, 24], [0, -80, 40]],
  plants: [
    // (sagebrush and other low plants, on the drier ground)
    { kind: 'bush', per: 7, from: 40, to: -20, h: [0.35, 0.95], col: '#7f8a72', alt: '#a3a382', bunch: 0.7, spots: [[13.5, 7.5, 0.8, 0.2], [15, 9.4, 0.7, 1.4], [25, 1.2, 0.8, 2.2], [29, 6.5, 0.9, 3.1], [22, 11, 0.7, 4], [13, 3.4, 0.6, 5], [-27, 10, 0.8, 0.9], [-22, 12, 0.7, 2.7], [29, -4, 0.8, 1.1], [-29, -1, 0.7, 0.4]] },
    { kind: 'grass', per: 26, from: 34, to: -22, h: [0.2, 0.5], col: '#a8a07a', alt: '#8f9468', bunch: 0.92 },
    { kind: 'stone', per: 0.12, from: 24, to: -22, h: [0.08, 0.2], col: '#c9c4b6', bunch: 0.8 },
    // (two or three small patches of reeds by the water)
    { kind: 'horsetail', per: 0, from: 0, to: 0, h: [0.8, 1.5], col: '#7c8c54', alt: '#a39a62', spots: Array.from({ length: 46 }, (_, i): [number, number, number, number] => { const a = i * 2.39996, r = 0.42 * Math.sqrt(i % 23), at = i < 23 ? [23.5, -22.6] : [-19, -23.4]; return [at[0] + Math.cos(a) * r * 1.5, at[1] + Math.sin(a) * r * 0.8, 1 + 0.5 * ((i * 7) % 10) / 10, a]; }) }],
  // a cool, clear morning, the sun low on the left
  air: { ...S.air, sky: ['#5f88a8', '#e9e4d6'], fog: '#c3cdd0', glow: '#ffe9c4', sun: sun(-2.1, 0.38), light: [1.85, 1.70, 1.44], shade: [0.42, 0.52, 0.66], thick: 0.003, far: 0.0016, sat: 0.96, deep: 1.25, wet: 0.45, rain: 0, dust: 0.05, bloom: 0.5, oil: 0.6, heaps: 0.35 } };
