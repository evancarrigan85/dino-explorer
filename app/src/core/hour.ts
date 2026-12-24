// The light and the weather of a moment, from the scene's own acts (diorama/weather.ts) and the clock. No chance in it, and nothing drawn.
import { mood } from '../diorama/weather';
import type { Facts, Hour, P3 } from './types';

const mix = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], by = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k], soft = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const FLOOD = 0.36;   // (how many metres a whole flood raises the water: diorama/solid.ts)
export function hourOf(a: Facts, t: number): Hour { const M = mood(a.L, t), high = M?.sun ?? 0.7, cloud = M?.cloud ?? 0, grey = Math.min(1, cloud * 0.9 + (M?.rain ?? 0) * 0.35), [u, v] = a.cast, l = Math.hypot(u, v, 1), mist = M?.mist ?? 0, dust = M?.dust ?? 0, rain = M?.rain ?? 0;
  // (the sun stays where it is all day long: what stands still has its shade baked. What the hour changes is its colour and its strength)
  return { sun: [-u / l, -v / l, 1 / l], cast: [u, v], skyC: by(mix([0.60, 0.655, 0.75], [0.62, 0.67, 0.72], grey), (1 - 0.1 * grey) * (0.93 + 0.07 * high)), sunC: by(mix([0.70, 0.42, 0.13], [0.60, 0.51, 0.33], soft(0.2, 0.9, high)), 1 - 0.86 * soft(0, 0.8, grey)),
    airC: mix(mix([0.95, 0.80, 0.60], [0.93, 0.90, 0.80], soft(0.2, 0.9, high)), [0.70, 0.75, 0.78], grey), air: Math.min(0.85, 0.34 + 0.35 * mist + 0.45 * dust + 0.25 * rain), wind: M?.wind ?? 0.2, cloud, rain, mist, dust, snow: M?.snow ?? 0, level: (M?.flood ?? 0) * FLOOD }; }
