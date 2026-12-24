// The Bromacker, about 294 million years ago, from one flood to the next: a red valley floor that keeps what happens to it (content/briefs/bromacker.json has the evidence; the day is imagined). The land first, with nobody in it.
import type { Place } from '../../engine/troupe';
import { sun } from '../../land/world';
import { layers, ROUND } from './layers';
const FRONT = Math.PI / 2, LEFT = Math.PI;
export const place: Place = { id: 'bromacker', land: 'p-bromacker', round: ROUND, seed: 5.3, still: 174,
  elements: { acts: [['earth', 75], ['wind', 55], ['earth', 50], ['water', 60]], blows: 2.7, force: 0.75, soil: 0.75, level: null, flow: 0.5, wide: 3, rain: 0, fire: null },
  bands: [], layers,
  // the sun comes up behind the bank, so that it stands black; goes over; and at the end shines straight into its face. Under the storm nobody sees it cross back
  sky: [
    { at: 0, air: { sun: sun(0.06, 0.21), sky: ['#8fa6b6', '#f3d3bb'], fog: '#dcb7a6', glow: '#ffd9ae', light: [1.75, 1.28, 0.92], shade: [0.42, 0.43, 0.56], thick: 0.010, low: 0.22, far: 0.0017, bloom: 0.7, sat: 1.0, deep: 1.12, rain: 0, dust: 0 } },
    { at: 26, air: { sun: sun(0.52, 0.36), sky: ['#86a5b8', '#efd9c6'], fog: '#d9bdb0', glow: '#ffe3c0', light: [1.85, 1.46, 1.10], shade: [0.42, 0.45, 0.58], thick: 0.005, low: 0.14, far: 0.0014, bloom: 0.55 } },
    { at: 62, air: { sun: sun(0.98, 0.62), sky: ['#7d9fb6', '#e6dccd'], fog: '#d0c0b8', glow: '#ffeed2', light: [1.85, 1.62, 1.30], shade: [0.42, 0.47, 0.60], thick: 0.002, far: 0.0011, bloom: 0.4 } },
    { at: 112, air: { sun: sun(0.35, 1.15), sky: ['#88a6b5', '#ece3d2'], fog: '#d9c9ba', glow: '#fff4dc', light: [1.95, 1.78, 1.48], shade: [0.46, 0.46, 0.52], thick: 0.002, far: 0.0015, bloom: 0.5, sat: 0.92, deep: 1.05, dust: 0.1 } },
    { at: 146, air: { sun: sun(-0.95, 0.66), sky: ['#b09684', '#e6bd96'], fog: '#cf9a78', glow: '#ffdca4', light: [1.7, 1.26, 0.86], shade: [0.46, 0.38, 0.38], thick: 0.013, low: 0.10, far: 0.0045, bloom: 0.6, sat: 0.92, dust: 0.9 } },
    { at: 168, air: { sun: sun(-1.30, 0.20), sky: ['#6d8299', '#f0b98c'], fog: '#c98f78', glow: '#ffc07e', light: [1.92, 1.20, 0.72], shade: [0.37, 0.39, 0.56], thick: 0.003, low: 0.12, far: 0.0017, bloom: 0.55, sat: 0.97, deep: 1.18, dust: 0.25 } },
    { at: 184, air: { sun: sun(-1.36, 0.17), sky: ['#5c6d85', '#e2a283'], fog: '#b07f76', glow: '#ffb377', light: [1.70, 1.00, 0.62], shade: [0.34, 0.36, 0.52], thick: 0.004, low: 0.12, far: 0.0022, bloom: 0.55, sat: 0.97, deep: 1.18, dust: 0.1 } },
    { at: 196, air: { sun: sun(-0.9, 0.55), sky: ['#454f5e', '#948a86'], fog: '#80726f', glow: '#cbb5a4', light: [0.72, 0.68, 0.66], shade: [0.50, 0.53, 0.60], thick: 0.006, low: 0.08, far: 0.0036, bloom: 0.25, sat: 0.88, deep: 1.14, wet: 0.8, rain: 0.75, dust: 0 } },
    { at: 208, air: { sun: sun(0.2, 0.75), sky: ['#5a6874', '#b9b0a5'], fog: '#998983', glow: '#e6d3ba', light: [0.92, 0.84, 0.74], shade: [0.50, 0.53, 0.60], thick: 0.007, low: 0.09, far: 0.0032, bloom: 0.35, sat: 0.92, rain: 0.35, dust: 0 } },
    { at: 219, air: { sun: sun(-0.30, 0.17), sky: ['#6592b2', '#f9d3b4'], fog: '#d8ada2', glow: '#ffd49c', light: [1.75, 1.18, 0.74], shade: [0.42, 0.46, 0.62], thick: 0.004, low: 0.20, far: 0.0014, bloom: 0.75, sat: 1.06, deep: 1.12, rain: 0, dust: 0 } }],
  cues: [
    { at: 0, kind: 'arrive', who: [], look: [2.5, -20, 9, 9.5, FRONT + 0.3], up: 1.2 },
    { at: 26, kind: 'wide', who: [], look: [-1, -2, 5, 0.6, FRONT] },
    { at: 56, kind: 'wide', who: [], look: [14.5, 6.8, 2.4, 1.6, 1.1] },
    { at: 86, kind: 'wide', who: [], look: [-4.6, -3.4, 7.5, 1, LEFT] },
    { at: 114, kind: 'wide', who: [], look: [2, 1, 5, 0.5, 2.2] },
    { at: 142, kind: 'wide', who: [], look: [-10.4, -3.8, 3.2, 1.9, 2.3] },
    { at: 166, kind: 'wide', who: [], look: [2.6, -13.5, 9, 9.5, 2.1] },
    { at: 188, kind: 'wide', who: [], look: [1, -14, 11, 5, FRONT], up: 1.2 },
    { at: 211, kind: 'wide', who: [], look: [1.5, -20, 15, 1, FRONT + 0.25] },
    { at: 227, kind: 'rest', who: [], look: [17.4, 0.9, 0.9, 2.3, 2.3] }] };
