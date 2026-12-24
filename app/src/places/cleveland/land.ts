// The Cleveland Shale as a place to hang in: forty metres of water over flat black mud, with no shore. Heights are metres up from the top of the sea, so the floor is at -40. What is known of it, and what is guessed, is in
// content/briefs/cleveland.json. The water, the light and the floor are painted by the place itself (layers.ts): this file only says how the bottom lies, for whoever must not swim into it.
import { COUNTRIES, sun, type Country } from '../../land/world';
const S = COUNTRIES.sea;
/** the mud: flat, with a swell in it so slight that only a low light would show it */
export const FLOOR = -40, mud = (x: number, z: number) => FLOOR + 0.16 * Math.sin(x * 0.19 + 0.7 * Math.sin(z * 0.11)) + 0.10 * Math.sin(z * 0.31 + x * 0.07 + 1);
export const land: Country = { ...S, soil: ['#0e1216', '#2a333a'], rock: ['#14191d', '#343d42'], cover: 0, hill: 0, peak: 0, rough: 0, side: 0, step: 0, river: null, wood: 0, moss: 0, wind: 0.25, under: true, own: true, roof: -1.4, shape: (x, z) => mud(x, z), plants: [], open: [[0, 0, 1]],
  air: { ...S.air, sun: sun(-0.5, 0.9), thick: 0, low: 0.05, far: 0.03, wet: 0, rain: 0, dust: 0 } };
