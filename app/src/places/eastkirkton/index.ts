// East Kirkton, about 335 million years ago, round one day and night by the lake (content/briefs/eastkirkton.json has the evidence). Fire leads. It never leaves the far hill, and everything near us feels it.
import type { Place } from '../../engine/troupe';
import { bed, LEVEL } from './land';
import { HOURS, ROUND } from './hours';
import { layers } from './layers';
import './flora';
export const place: Place = { id: 'eastkirkton', land: 'p-eastkirkton', round: ROUND, seed: 5.3, still: 12,
  elements: { acts: [['fire', 80], ['water', 60], ['earth', 40], ['wind', 60]], blows: 0.62, force: 0.42, soil: 0.5, level: LEVEL, flow: 0.01, bed, wide: 6, rain: 0, fire: { kind: 'wildfire', x: -420, z: -360 } },
  bands: [], sky: HOURS.map(({ at, air }) => ({ at, air })), layers: (_T, E) => layers(E),
  // (the light of the fire breathes with it: whatever it falls on goes warm and dim by turns, slowly)
  breath: (t, air, E) => { const u = ((t % ROUND) + ROUND) % ROUND, on = u < 92 ? 1 : 0, h = E.fire(t)?.heat ?? 0.5; if (on && air.light) air = { ...air, light: air.light.map(c => c * (0.72 + 0.55 * h)) as [number, number, number] }; return air; },
  cues: [{ at: 0, kind: 'wide', who: [], look: [2.5, 0.1, 2.2, 0.8] }, { at: 30, kind: 'wide', who: [], look: [2.6, 1.6, 1.0, 0.2] }, { at: 58, kind: 'wide', who: [], look: [4.1, 2.8, 2.4, 1.2] }, { at: 88, kind: 'wide', who: [], look: [1.6, 0.9, 1.6, 0.4, 0.5] }, { at: 118, kind: 'wide', who: [], look: [-3, -1, 5, 1.2], up: 1.6 }, { at: 140, kind: 'wide', who: [], look: [-9.4, -0.6, 2.0, 0.4] }, { at: 164, kind: 'wide', who: [], look: [10, -0.4, 3.6, 1.25, 3.0] }, { at: 184, kind: 'wide', who: [], look: [2.5, 0.1, 2.4, 1.2] }, { at: 214, kind: 'wide', who: [], look: [3.0, 0.5, 1.0, 0.2, 0.9] }] };
