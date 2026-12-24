// Earth's average temperature, °C (null before 540 million years ago, where the curve stops): one value a million years (Scotese et al. 2021), which hides the Ice Age's swings, so inside the
// Ice Age the cooling is worked out from the sea level, about 6 °C colder than today when the sea was 125 m down. (Kept by itself, so the worker that makes the globe's moments needs none of the page.)
export interface Curve { temp: number[]; today: number }
export const tempOf = (C: Curve, t: number, sea: (t: number) => number) => { if (t > C.temp.length - 1) return null; if (t < 2.58) return C.today + 6.1 * sea(t) / 125;
  const i = Math.floor(t), k = t - i; return (C.temp[i] * (1 - k) + C.temp[Math.min(C.temp.length - 1, i + 1)] * k) / 10; };
