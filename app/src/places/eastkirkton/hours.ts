// The hours of East Kirkton: what the air, the lake and the far fire do while the round goes round once (240 seconds). One table, read by the sky (index.ts) and by the painters (layers.ts). The words in content/dioramas/eastkirkton.json say it as it happens.
import { sun, type Air } from '../../land/world';
import { HILL } from './land';
export const ROUND = 240;
/** fire: how much of the ridge burns (0 to 1); down: how far down the hill its front has come; smoke, and how flat the wind lays it; ash: flakes in the air; steam: the one hot spring; milk: the lake white with sinking stone; stars; cloud; rain */
export interface Hour { at: number; fire: number; down: number; smoke: number; flat: number; ash: number; steam: number; milk: number; stars: number; cloud: number; rain: number; air: Partial<Air> }
// (its light comes from the end of the line that is nearest to us, so that every trunk is warm on its left side and cool on its right)
const FIRE = sun(HILL - 0.68, 0.2), DUSK: Partial<Air> = { sky: ['#1a2150', '#6a5480'], fog: '#3a3458', glow: '#6e4450', sun: FIRE, light: [2.3, 1.06, 0.44], shade: [0.27, 0.27, 0.44], thick: 0.005, low: 0.16, far: 0.0009, wet: 0.35, bloom: 0.9, deep: 1.1, sat: 1.04 };
export const HOURS: Hour[] = [
  // dusk: the ridge is alight from end to end, and so is the lake
  { at: 0, fire: 1, down: 0.10, smoke: 0.8, flat: 0.25, ash: 0.15, steam: 0.6, milk: 0, stars: 0.35, cloud: 0.35, rain: 0, air: DUSK },
  { at: 26, fire: 0.9, down: 0.17, smoke: 0.9, flat: 0.35, ash: 0.4, steam: 0.6, milk: 0, stars: 0.6, cloud: 0.25, rain: 0, air: { ...DUSK, sky: ['#121840', '#4c4170'], fog: '#2b2949', shade: [0.23, 0.24, 0.41], light: [2.3, 1.00, 0.40] } },
  // night: ash like slow snow, and smoke that has taken half the stars
  { at: 56, fire: 0.95, down: 0.30, smoke: 1, flat: 0.6, ash: 1, steam: 0.7, milk: 0, stars: 1, cloud: 0.05, rain: 0, air: { ...DUSK, sky: ['#090d24', '#262446'], fog: '#1b1c36', glow: '#5a3440', shade: [0.20, 0.21, 0.37], light: [2.3, 0.98, 0.38], thick: 0.004 } },
  { at: 80, fire: 0.8, down: 0.38, smoke: 0.8, flat: 1, ash: 0.4, steam: 0.8, milk: 0, stars: 0.3, cloud: 0.8, rain: 0.1, air: { ...DUSK, sky: ['#11152a', '#2a2b45'], fog: '#25273d', glow: '#4e3742', shade: [0.22, 0.25, 0.40], light: [1.7, 0.80, 0.38], thick: 0.008 } },
  // rain: the smoke lies down along the hill and the line goes out, piece by piece
  { at: 92, fire: 0.62, down: 0.40, smoke: 0.35, flat: 1.6, ash: 0, steam: 1, milk: 0, stars: 0, cloud: 1, rain: 1, air: { ...DUSK, sky: ['#1f2638', '#59617a'], fog: '#454c62', glow: '#525566', sun: sun(-0.3, 0.7), shade: [0.38, 0.43, 0.55], light: [0.42, 0.45, 0.54], thick: 0.012, far: 0.0016, wet: 1, rain: 2.2, bloom: 0.4 } },
  { at: 108, fire: 0, down: 0.40, smoke: 0.1, flat: 1.8, ash: 0, steam: 1, milk: 0.15, stars: 0, cloud: 0.9, rain: 0.35, air: { ...DUSK, sky: ['#5a677c', '#96a0ac'], fog: '#87929f', glow: '#a9abb0', sun: sun(0.5, 0.5), shade: [0.52, 0.58, 0.69], light: [0.6, 0.62, 0.68], thick: 0.022, far: 0.002, wet: 1, rain: 0.8, bloom: 0.4 } },
  // morning: another country. Everything is pearl, and the lake has turned to milk
  { at: 122, fire: 0, down: 0.40, smoke: 0, flat: 1, ash: 0, steam: 1, milk: 1, stars: 0, cloud: 0.4, rain: 0, air: { ...DUSK, sky: ['#9db4c8', '#ece6e2'], fog: '#d3d9de', glow: '#fff1dc', sun: sun(0.75, 0.40), shade: [0.60, 0.67, 0.78], light: [1.55, 1.42, 1.22], thick: 0.026, low: 0.30, far: 0.0016, wet: 0.7, bloom: 0.7, deep: 1.0, sat: 0.95 } },
  { at: 150, fire: 0, down: 0.40, smoke: 0, flat: 0.4, ash: 0, steam: 1, milk: 0.35, stars: 0, cloud: 0.6, rain: 0, air: { ...DUSK, sky: ['#5f8db2', '#dbe5dd'], fog: '#b9c9c8', glow: '#fff0cf', sun: sun(0.85, 0.62), shade: [0.50, 0.58, 0.66], light: [1.75, 1.55, 1.18], thick: 0.007, low: 0.2, far: 0.0009, wet: 0.35, bloom: 0.5, deep: 1.08, sat: 1.02 } },
  // the long quiet day; then one grey thread behind the hill
  { at: 180, fire: 0, down: 0, smoke: 0.10, flat: 0.05, ash: 0, steam: 0.9, milk: 0, stars: 0, cloud: 0.55, rain: 0, air: { ...DUSK, sky: ['#5c86ab', '#e6ddca'], fog: '#b9c0bd', glow: '#ffe9c4', sun: sun(-1.5, 0.52), shade: [0.46, 0.53, 0.62], light: [1.75, 1.48, 1.10], thick: 0.005, low: 0.2, far: 0.0008, wet: 0.3, bloom: 0.5, deep: 1.08, sat: 1.02 } },
  { at: 212, fire: 0.12, down: 0.02, smoke: 0.5, flat: 0.35, ash: 0.35, steam: 0.7, milk: 0, stars: 0, cloud: 0.4, rain: 0, air: { ...DUSK, sky: ['#4f638c', '#c3a0a6'], fog: '#8b8098', glow: '#d3a39a', sun: sun(-1.25, 0.26), shade: [0.42, 0.43, 0.58], light: [1.45, 1.02, 0.78], thick: 0.005, far: 0.0009, bloom: 0.6 } }];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** the hour at a moment (all but its air, which show.ts works out from the same table) */
export const hourAt = (t: number): Omit<Hour, 'at' | 'air'> => { const u = ((t % ROUND) + ROUND) % ROUND; let i = HOURS.length - 1; while (i > 0 && HOURS[i].at > u) i--; const a = HOURS[i], b = HOURS[(i + 1) % HOURS.length], w = (u - a.at) / ((b.at > a.at ? b.at : b.at + ROUND) - a.at), k = w * w * (3 - 2 * w), o = {} as Record<string, number>; for (const n of ['fire', 'smoke', 'flat', 'ash', 'steam', 'milk', 'stars', 'cloud', 'rain', 'down'] as const) o[n] = mix(a[n], b[n], k); return o as unknown as Omit<Hour, 'at' | 'air'>; };
