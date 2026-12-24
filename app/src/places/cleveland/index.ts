// The Cleveland Shale, 360 million years ago, one day in a sea with a bright roof and a dark floor. The land first, with nobody in it: the water has the lead (docs/research/elements/cleveland.md has the evidence and the story).
import type { Place } from '../../engine/troupe';
import { sun } from '../../land/world';
import { layers, ROUND } from './layers';
export const place: Place = { id: 'cleveland', land: 'p-cleveland', round: ROUND, seed: 4.7, still: 14,
  elements: { acts: [['water', 90], ['wind', 40], ['water', 70], ['earth', 40]], blows: 0.3, force: 0.35, soil: 1, level: null, flow: 0.1, rain: 0, fire: null },
  bands: [], layers,
  sky: [{ at: 0, air: { sun: sun(-0.7, 1), sat: 1.06, deep: 1.26, bloom: 0.45 } }],
  // the eye is a swimmer’s, so every cue is set by hand: where it hangs, what it looks at, and where it has drifted to. Once round is one breath: up to the roots, round them, down to the line, up into the storm, and at night all the way down
  cues: [
    { at: 0, kind: 'arrive', who: [], look: [-2, -1, 9, 3], eye: [0.4, -12.5, 7.5, -1.0, -0.5, -0.8], goes: [-1.3, -6.0, 3.2, -2.3, -0.8, -1.4], over: 25, wide: 1.45 },
    { at: 26, kind: 'wide', who: [], look: [-2, -2, 6, 3], eye: [-3.0, -3.3, 3.6, -1.7, -1.4, -2.4], goes: [0.9, -4.6, 2.4, -1.0, -1.5, -2.8], over: 27, wide: 1.25 },
    { at: 54, kind: 'wide', who: [], look: [0, -4, 10, 5], eye: [0.9, -5.0, 1.4, -0.5, -2.7, -3.2], goes: [2.6, -8.6, 4.6, 0.1, -3.9, -3.0], over: 29, wide: 1.4 },
    { at: 84, kind: 'wide', who: [], look: [0, -8, 20, 5], eye: [2.0, -13.5, 7, 0, -21.5, -3.0], goes: [1.0, -15.6, 5, -1.0, -18.6, -7], over: 24, wide: 1.3 },
    { at: 112, kind: 'wide', who: [], look: [1, -2, 10, 4], eye: [0.4, -8.0, 6.5, 1.4, -1.0, -1.4], goes: [-0.8, -6.4, 5.2, 1.4, -1.0, -1.4], over: 14, wide: 1.45 },
    { at: 126, kind: 'wide', who: [], look: [2, -8, 16, 4], eye: [-1.0, -11.5, 7.0, 1.4, -17.5, -5.0], goes: [-2.0, -12.0, 7.5, 1.4, -15.5, -6.0], over: 13, wide: 1.45 },
    { at: 140, kind: 'wide', who: [], look: [1, -3, 14, 5], eye: [-3.0, -9.5, 9.0, 1.2, -4.2, -1.0], goes: [-1.0, -8.0, 7.0, 1.6, -3.4, -1.0], over: 28, wide: 1.4 },
    { at: 170, kind: 'wide', who: [], look: [2, -5, 14, 5], eye: [0.2, -14.5, 7.8, 3.0, -6.5, -1.0], goes: [1.2, -10.8, 6.4, 3.2, -4.0, -0.8], over: 28, wide: 1.4 },
    { at: 200, kind: 'wide', who: [], look: [2, 0, 8, 4], eye: [3.6, -6.0, 5.6, 2.0, -0.8, 0.4], wide: 1.3 },
    { at: 208, kind: 'wide', who: [], look: [6, -2, 12, 4], eye: [7.0, -20.0, 5.0, 6.8, -30.0, -1.0], goes: [9.4, -37.4, 5.6, 6.4, -38.9, -3.4], over: 13, wide: 1.3 },
    { at: 222, kind: 'wide', who: [], look: [6, -3, 8, 3], eye: [9.8, -38.0, 5.0, 5.8, -38.5, -5.0], goes: [8.6, -38.5, 3.3, 5.4, -38.3, -5.0], over: 14, wide: 1.25 },
    { at: 235, kind: 'wide', who: [], look: [0, 0, 9, 3], eye: [4.0, -21.0, 7.0, 0, -8.0, -1.0], wide: 1.4 }] };
