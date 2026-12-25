// What the globe's page itself needs of how a moment is made (build.ts), kept apart so that the page does not bring all of the making: that is the worker's work (make.ts).
export const GW = 720, GH = 360;
// the waterlines' farthest reach from the coast, in km (build.ts, waterDistJob, says how the distances are kept)
export const WL_MAX = 480;
// how much of the coast canvas's alpha the land the sea covered at times takes away (the alpha left, 1 − REACH_A, is high enough that the
// canvas's red, green and blue come back from the texture to within a step of what they were)
export const REACH_A = 0.25;
// trees stop with height (painted, said so): where the growing season averages about 6–7 °C (Körner & Paulsen 2004), today about
// 4,000 m from the equator to 25°, falling to the sea at about 70°. On a warmer Earth the line is higher, on a colder one lower: about 160 m
// for each degree of the world's average near the equator, and more towards the poles, which warm and cool more than the average (polar
// amplification, Holland & Bitz 2003; taken here as 2.5 times at the poles). So in the warm ages the forests reach the poles at sea level,
// as fossil forests found there show (Spicer & Chapman 1990; the Late Jurassic, Rees et al. 2004), and only high ground near them is bare;
// in the cold ages the line comes down to the sea far from the poles. Above it the sketch's forest or grass gives way to alpine meadow
// over 300 m, and to bare rock from 900 m higher
const POLAR = 2.5;
export const treeline = (lat: number, dT: number) => { const a = Math.abs(lat), s = Math.min(1, Math.max(0, (a - 25) / 65));
  return Math.max(0, 4000 * Math.min(1, (70 - a) / 45) + 160 * dT * (1 + (POLAR - 1) * s)); };
export const HIGH: Record<string, number> = { rainforest: 1, swamp: 1, forest: 1, boreal: 1, grassland: 1, scrub: 1, moss: 1, tundra: 0.6, desert: 0.35, bare: 0.5 };
// (the same in words, for the place card: the class a cell is mostly drawn as once its height is counted)
export const drawnClass = (cls: string, e: number, tl: number) => { const k = HIGH[cls] || 0; return k >= 0.5 && e > tl + 1300 ? 'rock' : k >= 0.5 && e > tl + 75 ? 'alpine' : cls; };
