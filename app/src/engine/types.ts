// The light engine every living picture runs on (docs/ENGINE.md). “A light game engine over top.” “It's a comfy game.” “Every animal has a personality, behaviors, loops, and a purpose.” (Evan, 24 Dec 2026)
// This file is the agreement between its parts. Change it only with the lead's word: everyone builds against it.
import type { Now } from '../creatures/body/pose';

/** seconds since the picture began. Everything is worked out from it: the same second is the same picture */
export type Sec = number;
/** what an animal can be busy with: a closed list, so that every part of the engine knows every word */
export const DOINGS = ['graze', 'browse', 'drink', 'wade', 'wallow', 'rest', 'sleep', 'preen', 'scratch', 'shake', 'dig', 'sniff', 'look', 'walk', 'patrol', 'stalk', 'feed', 'bask', 'play', 'call', 'mind', 'gather', 'swim', 'soar', 'tell'] as const;
export type Doing = typeof DOINGS[number];
/** the small moves a gesture is made of: shares of the most that body can do, -1 to 1. (turn: the head to its side; tip: the head over on its ear; nod: the head down; reach: the neck out; crouch; lean: over to a side; tail: to a side; flag: the tail up; paw: a front foot lifted; ear; gape; lid: eyes closing) */
export const MOVES = ['turn', 'tip', 'nod', 'reach', 'raise', 'crouch', 'lean', 'tail', 'flag', 'paw', 'ear', 'gape', 'lid', 'puff'] as const;
export type Move = typeof MOVES[number];
export type Pose = Partial<Record<Move, number>>;
/** a gesture: poses at moments (seconds for something the size of a child; the engine stretches them for a bigger body), with springs between them */
export type Gesture = [at: number, pose: Pose][];

/** who an animal is (content/characters/). All of it is imagined, but its `job`, which is a fact with a paper */
export interface Character {
  /** two words that pull against each other: ['vast', 'polite'] */
  pair: [string, string];
  /** what it is busy with, in a reader's words */
  wants: string;
  /** its one habit, that nobody else has */
  tell: { says: string; keys: Gesture };
  /** its day in small, over and over: what it does and for how many seconds (at child size). Four to eight beats, 60 to 150 seconds in all */
  loop: [Doing, number][];
  temper: 'fond' | 'playful' | 'easy';
  /** what makes its ears go up, and what it keeps away from */
  likes?: string; wary?: string;
  /** what it did for the world it lived in: its purpose there */
  job?: { says: string; status: 'documented' | 'inferred' | 'imagined'; refs: { a: string; y: number; t: string; d: string }[] };
}

/** something that happened to an animal: the child came near, a hand, a tap on the glass, a crack of thunder. Kept in a list, so any moment can be worked out again */
export interface Event { at: Sec; what: 'near' | 'touch' | 'tap' | 'gone' | 'thunder' | 'passer'; x: number; z: number; by?: string }
/** what the mind hands to the body at a moment */
export interface Mood { doing: Doing; since: Sec; pose: Pose; now: Partial<Now>; gaze: [x: number, y: number, z: number] | null; keen: number }

/** a mind: worked out from its character, its place in the group and what has happened; nothing remembered between frames */
export interface Mind { at(t: Sec, events: readonly Event[]): Mood }
/** the eye that looks: where it stands, what it looks at, how wide */
export interface Eye { at: [number, number, number]; to: [number, number, number]; fov: number }
/** what the camera is asked for */
export interface Shot { who: { x: number; z: number; len: number; tall: number; h: number }[]; kind: 'arrive' | 'along' | 'meet' | 'wide' | 'rest'; since: Sec; /** seen from a rise, so many metres above a child’s eye: the land lies open below. (One that arrives comes down from it) */ up?: number; /** where a swimmer hangs and what it looks at, set by hand (x, y, z, then x, y, z), where it has drifted to `over` seconds later: for under water, where nobody stands on the ground */ eye?: Pose6; goes?: Pose6; over?: Sec; /** how much wider than usual it sees there (1: as always) */ wide?: number }
export type Pose6 = [number, number, number, number, number, number];

/** earth, wind, water and fire, each with a presence of its own (Evan, 24 Dec 2026: “earth wind water and fire have character and presence”). One of each to a land, felt by everything in it: the same gust
 *  bends the grass, lifts the fur, carries the dust, tears the mist and brings a scent to a nose */
export interface Elements {
  /** which way it blows and how hard (0 to 1.5) at a place and a moment. Gusts travel: they cross the land and arrive */
  wind(x: number, z: number, t: Sec): { x: number; z: number; gust: number };
  /** the water's face: how high it stands and which way it slides, and the rings that feet, drops and fingers leave on it */
  water(x: number, z: number, t: Sec): { y: number; dx: number; dz: number };
  /** how much the ground gives under a foot (0 rock to 1 deep mud), and how it shakes when something heavy steps near */
  earth(x: number, z: number, t: Sec): { soft: number; shake: number };
  /** the fire of a place, if it has one: lightning, a far line of burning, embers, a hearth, a mountain's glow. `heat` lights things and lifts the air */
  fire(t: Sec): { x: number; z: number; heat: number; kind: 'lightning' | 'wildfire' | 'embers' | 'hearth' | 'mountain' } | null;
}
