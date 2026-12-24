// The light and the weather of a moment, from the scene's own acts (diorama/weather.ts) and the clock. No chance in it, and nothing drawn.
import { mood } from '../diorama/weather';
import type { Facts, Hour, P3 } from './types';

const mix = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], by = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k], soft = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const FLOOD = 0.36;   // (how many metres a whole flood raises the water: diorama/solid.ts)
export function hourOf(a: Facts, t: number): Hour { const M = mood(a.L, t), high = M?.sun ?? 0.7, cloud = M?.cloud ?? 0, grey = Math.min(1, cloud * 0.9 + (M?.rain ?? 0) * 0.35), [u, v] = a.cast, l = Math.hypot(u, v, 1), mist = M?.mist ?? 0, dust = M?.dust ?? 0, rain = M?.rain ?? 0;
  // (the sun stays where it is all day long: what stands still has its shade baked. What the hour changes is its colour and its strength)
  return { sun: [-u / l, -v / l, 1 / l], cast: [u, v], skyC: by(mix([0.44, 0.52, 0.66], [0.74, 0.78, 0.82], grey), (1 - 0.14 * rain) * (0.92 + 0.08 * high)), sunC: by(mix([0.98, 0.66, 0.30], [0.98, 0.86, 0.62], soft(0.2, 0.9, high)), 1 - 0.68 * soft(0.2, 1, grey)),
    airC: mix(mix([0.98, 0.86, 0.68], [0.96, 0.93, 0.85], soft(0.2, 0.9, high)), [0.80, 0.83, 0.84], grey), air: Math.min(0.85, 0.34 + 0.30 * mist + 0.45 * dust + 0.25 * rain), wind: M?.wind ?? 0.2, cloud, rain, mist, dust, snow: M?.snow ?? 0, level: (M?.flood ?? 0) * FLOOD }; }
