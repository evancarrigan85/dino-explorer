// What an animal is about: what it does, what its eyes are on, and what it makes of you (docs/ENGINE.md). “Every animal has a personality, behaviors, loops, and a purpose.” (Evan, 24 Dec 2026)
// From who it is (content/characters), a seed, how high its hips are, its place in the herd and the list of what has happened, `at(t, events)` works out one moment. Nothing is kept from the frame before, so
// the same second is always the same picture, in whatever order the seconds are asked for. Three things lie over each other:
//   its loop (beat after beat, and it looks where it is going before it goes) · the idle ladder (breath, a blink or an ear, a look, a shift of weight, its tell) · what has happened (notice, consider, decide, do, afterthought).
// Every move is a step answered by a spring (spring.ts), so a pose arrives with weight and never in a straight line. Inside, every time is a child's (`t / k`): big is slow by one rule.
// The frame: x the way it faces, y up, z to its right; a move to a side is + to its right. Who it is, and all that it does here, is imagined, and the page says so.
//   const m = mind(character, seed, hip in metres, place), q = m.at(t, events);   m.far(t, events) → how many metres it has walked;   describe(q, character) → a line to read;   m.still(t) → a good moment to hold it at
//   for the body:  mover.now(t, { ...q.now, moves: q.pose, past: m.past(t, events) })
import { MOVES, type Character, type Doing, type Elements, type Event, type Gesture, type Mind, type Mood, type Move, type Pose, type Sec } from './types';
import { FEEL, settle, slow, type Part } from './spring';

const TAU = Math.PI * 2, cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a: number, b: number, u: number) => a + (b - a) * u, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** a fixed scramble of whole numbers, 0 to 1: all the variety there is, and no chance in it. (Whole-number sums: a sine is not quite the same on every phone) */
export const hash = (a: number, b = 0, c = 0) => { let h = Math.imul(a + 0x3c6e, 0x27d4eb2d) ^ Math.imul(b + 0x51ed, 0x165667b1) ^ Math.imul(c + 0x7f4a, 0x1b873593); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
/** settle(), with the start that FEEL gives each part: below 0 it first gathers itself the wrong way, at 1 it is off at once. What a Spring does about a step from 0 to 1, worked out in one go */
export const step = (t: number, part: Part, k = 1, hz = 1.6 / k) => { if (t <= 0) return 0; const [z, r] = FEEL[part], w = TAU * hz, y = settle(t, part, k, hz); if (!r) return y; if (z >= 0.999) return y + r * w * t * Math.exp(-w * t); const d = w * Math.sqrt(1 - z * z); return y + r * z * w / d * Math.exp(-z * w * t) * Math.sin(d * t); };

// ---- The moves: the spring that makes each, and how many times quicker than a body it swings (an ear and an eyelid are light). The eyes go first; a body then takes a move up part by part, from the head to the tail (creatures/body/pose.ts)
const BY: Record<Move, [Part, number]> = { turn: ['head', 1], tip: ['head', 1], nod: ['head', 1], reach: ['neck', 1], raise: ['neck', 1], crouch: ['body', 1], lean: ['body', 1], tail: ['tail', 1], flag: ['tail', 1], paw: ['body', 1.4], ear: ['loose', 2.6], gape: ['head', 1.4], lid: ['eye', 4], puff: ['loose', 1] };
const N = MOVES.length, ix = Object.fromEntries(MOVES.map((m, i) => [m, i])) as Record<Move, number>, PART = MOVES.map(m => BY[m][0]), HZ = MOVES.map(m => 1.6 * BY[m][1]), DONE = MOVES.map((_, i) => 14 / (FEEL[PART[i]][0] * TAU * HZ[i]));
/** the fastest each move goes, for a step of size 1: shares of it a second, at child size. The checks hold every moment to these */
export const FASTEST = Object.fromEntries(MOVES.map((m, i) => { let v = 0; for (let u = 0; u < 2; u += 0.001) v = Math.max(v, Math.abs(step(u + 0.001, PART[i], 1, HZ[i]) - step(u, PART[i], 1, HZ[i])) / 0.001); return [m, v]; })) as Record<Move, number>;
/** how far move `i` has got, `u` seconds after it was wanted */
const rise = (i: number, u: number) => u <= 0 ? 0 : u >= DONE[i] ? 1 : step(u, PART[i], 1, HZ[i]);
// What the whole body does: eating (below 0 at the ground, above 0 up in the leaves), drinking, head up, calling, nose down; and lying down, which takes longer. They arrive without a bump, or a mouth would go through the ground
const EAT = 0, DRINK = 1, ALERT = 2, CALL = 3, BOW = 4, LIE = 5, ACTS = 6, AHZ = [0.8, 0.8, 1.2, 1.8, 0.8, 0.3], ease = (a: number, u: number) => u <= 0 ? 0 : u >= 2.4 / AHZ[a] ? 1 : settle(u, 'camera', 1, AHZ[a]);

// ---- A stance is written on two pages of numbers, the moves (P) and the acts (A), by these few pens. EYES: the side its eyes have gone to, before its head. SHAKE: how far through a shake of its whole coat
let P = new Float64Array(N), A = new Float64Array(ACTS), EYES = 0, SHAKE = 0; const PP = P, AA = A, P0 = new Float64Array(N), A0 = new Float64Array(ACTS), P1 = new Float64Array(N), A1 = new Float64Array(ACTS);
const hold = (m: Move, much: number) => { P[ix[m]] += much; };
/** a move made at `a` and taken back at `b` */
const swell = (m: Move, u: number, a: number, b: number, much: number) => { if (u <= a) return; const i = ix[m]; P[i] += much * (rise(i, u - a) - rise(i, u - b)); if (m === 'turn' && u < b) EYES = much; };
const dip = (a: number, u: number, from: number, to: number, much: number) => { if (u > from) A[a] += much * (ease(a, u - from) - ease(a, u - to)); };
/** goes to a new side every T seconds and stays there: any side, or (`by`: its least share) one side and then the other */
const roam = (m: Move, u: number, T: number, q: number, much: number, by = 0) => { const n = Math.floor(u / T), i = ix[m], a = goal(n - 1, q, much, by), b = goal(n, q, much, by); P[i] += a + (b - a) * rise(i, u - n * T); if (m === 'turn') EYES = b; }, goal = (n: number, q: number, much: number, by: number) => much * (by ? (n & 1 ? 1 : -1) * mix(by, 1, hash(q, n, 5)) : 2 * hash(q, n, 5) - 1);
const lap = (u: number, T: number) => u - Math.floor(u / T) * T, sideOf = (q: number) => hash(q, 3) < 0.5 ? -1 : 1, on = (u: number, a: number, b: number) => sm(a, a + 0.25, u) * (1 - sm(b - 0.25, b, u));

/** What each thing it can be busy with looks like, from inside. `u`: seconds since it began; `q`: this time's own number, for no two meals are quite the same; `D`: how long it lasts */
const LIFE: Record<Doing, (u: number, q: number, D: number) => void> = {
  // head down for five seconds, then half up, to chew and see who is about; each mouthful from another side
  graze(u, q) { const v = lap(u, 8.2); A[EAT] -= 1; dip(EAT, v, 4.9, 6.7, 0.62); roam('turn', u, 8.2, q, 0.34); swell('ear', v, 5, 6.6, 0.5); },
  browse(u, q) { const v = lap(u, 7.4); A[EAT] += 1; dip(EAT, v, 4.4, 5.8, -0.35); hold('reach', 0.35); hold('raise', 0.3); roam('turn', u, 7.4, q, 0.5); swell('nod', v, 1.9, 2.3, 0.4); swell('nod', v, 3.6, 4, 0.32); },
  // long sips, and between them its head comes up, dripping
  drink(u) { const v = lap(u, 6.8); A[DRINK] += 1; dip(DRINK, v, 4, 5.2, -0.8); swell('raise', v, 4, 5.3, 0.3); swell('ear', v, 4.1, 5.6, 0.5); },
  wade(u, q) { A[ALERT] += 0.3; hold('raise', 0.2); hold('flag', 0.35); hold('nod', 0.1); roam('turn', u, 5, q, 0.25); },
  wallow(u, q) { hold('lid', 0.45); hold('puff', 0.2); roam('lean', u, 4.6, q, 0.8, 0.7); roam('turn', u, 4.6, q + 1, 0.4); swell('tail', lap(u, 4.6), 1.4, 1.9, 0.5 * sideOf(q)); },
  // its eyes grow heavy, its chin sinks; then it remembers itself
  rest(u, q) { const v = lap(u, 11), nap = sm(2.5, 6, v) * (1 - sm(8.6, 9.3, v)); hold('lid', 0.12 + 0.5 * nap); hold('nod', 0.2 * nap); roam('turn', u, 11, q, 0.2); },
  sleep(u, q) { hold('lid', 1); hold('nod', 0.4); hold('turn', hash(q, 6) - 0.5); roam('tip', u, 13, q, 0.16); },
  // one side, then the other, a nibble at a time
  preen(u, q, D) { const s = 0.88 * sideOf(q), v = lap(u, 2.8), z = u - D / 2; P[ix.turn] += s * (1 - rise(ix.turn, z + 0.35) - rise(ix.turn, z - 0.35)); EYES = z > -0.2 ? -s : s; hold('nod', 0.4 + 0.1 * on(v, 0.2, 1.9) * Math.sin(u * 15)); hold('lid', 0.35); swell('raise', v, 1.5, 1.8, 0.2); },
  scratch(u, q) { const s = sideOf(q), v = lap(u, 3); hold('lean', 0.3 * s); hold('tip', -0.45 * s); hold('crouch', 0.15); hold('paw', s * (0.8 + 0.14 * on(v, 0, 2.2) * Math.sin(u * 21))); hold('lid', 0.55); },
  shake(u, q, D) { const w = u - 0.7 * hash(q, 4), v = D > 5.5 && w > D * 0.55 ? w - D * 0.55 : w; hold('lean', 0.24 * hash(q, 5) - 0.12); swell('crouch', v, 0, 0.45, 0.35); swell('puff', v, 0.4, 1.4, 0.6); if (v > 0.45 && v < 1.95) SHAKE = (v - 0.45) / 1.5; },
  // front feet by turns; then a look at what has come up, its head on one side
  dig(u, q) { const v = lap(u, 5); A[BOW] += 0.85; dip(BOW, v, 3.1, 3.9, -0.35); hold('crouch', 0.3); hold('paw', 0.8 * on(v, 0.1, 3) * Math.sin(v * TAU * 0.9)); roam('turn', u, 5, q, 0.3); swell('ear', v, 3.1, 3.9, 0.8); swell('tip', v, 2.9, 3.6, 0.35 * sideOf(q)); },
  // side to side along the ground; and then the head comes up, to think about it
  sniff(u, q, D) { const z = D - 2.6; A[BOW] += 0.7 * (1 - ease(BOW, u - z)); hold('ear', 0.25); roam('turn', Math.min(u, z), 1.9, q, 0.55, 0.4); P[ix.turn] *= 1 - sm(z, z + 1.2, u); if (u > z) EYES = 0; swell('raise', u, z + 0.2, 1e9, 0.45); swell('lid', u, z + 0.6, z + 1.8, 0.5); },
  look(u, q) { A[ALERT] += 1; hold('raise', 0.35); hold('ear', 0.7); roam('turn', u, 2.7, q, 0.85, 0.45); },
  walk(u, q) { hold('ear', 0.15); swell('turn', lap(u, 6.3), 2.7, 4.4, 0.45 * sideOf(q + Math.floor(u / 6.3))); },
  patrol(u, q) { const v = lap(u, 5.4); A[ALERT] += 0.3; hold('raise', 0.12); hold('ear', 0.35); swell('turn', v, 1.8, 3.5, 0.65 * sideOf(q + Math.floor(u / 5.4))); swell('nod', v, 2, 3.4, -0.14); },
  // low and long, its head quite still, and only the end of its tail gives it away
  stalk(u, q) { hold('crouch', 0.5 + 0.2 * hash(q, 6)); hold('reach', 0.45); hold('nod', 0.12); hold('ear', 0.85); hold('lid', 0.12); hold('flag', -0.25); roam('turn', u, 5.3, q, 0.14); swell('tail', lap(u, 3.7), 0.9 + 1.2 * hash(q, 7), 1.5 + 1.2 * hash(q, 7), 0.5 * sideOf(q)); },
  feed(u, q) { const v = lap(u, 5.2), s = sideOf(q + Math.floor(u / 5.2)); A[EAT] -= 0.95; dip(EAT, v, 2.6, 3.4, 0.5); swell('raise', v, 2.6, 3.4, 0.35); swell('turn', v, 2.7, 3.2, 0.3 * s); swell('gape', v, 2.4, 3, 0.25); },
  bask(u, q) { const v = lap(u, 12), s = 0.32 * sideOf(q); hold('lid', 0.55 + 0.4 * sm(3, 5, v) * (1 - sm(9, 10, v))); hold('puff', 0.3); hold('raise', 0.12); hold('turn', s); EYES = s; },
  // a bow with its tail in the air; its head on one side and then the other; round after its own tail; a pounce on nothing
  play(u, q) { const n = Math.floor(u / 4.4), v = u - n * 4.4, s = sideOf(q + n * 7), w = Math.floor(hash(q, n, 9) * 4);
    if (w === 0) { swell('crouch', v, 0.1, 1.5, 0.8); swell('flag', v, 0.1, 1.3, 0.8); swell('reach', v, 0.2, 1.5, 0.4); swell('raise', v, 1.6, 2.4, 0.5); } else if (w === 1) { swell('tip', v, 0.1, 1, 0.75 * s); swell('tip', v, 1, 2.2, -0.75 * s); swell('ear', v, 0.1, 2.4, 0.9); }
    else if (w === 2) { swell('turn', v, 0.1, 2.3, 0.95 * s); swell('tail', v, 0.1, 1.4, 0.9 * s); swell('lean', v, 0.2, 2, 0.4 * s); } else { swell('crouch', v, 0, 0.9, 0.65); swell('flag', v, 0, 1, 0.4); swell('paw', v, 1, 1.8, 0.9 * s); dip(BOW, v, 1, 1.9, 0.55); } },
  // it fills its chest, calls, and then listens for an answer
  call(u, q) { const n = Math.floor(u / 5.4), v = u - n * 5.4; swell('nod', v, 0.1, 0.7, 0.3); swell('puff', v, 0.1, 0.9, 0.7); dip(CALL, v, 0.7, 2.2, 0.9); swell('raise', v, 0.7, 2.4, 0.45); swell('lid', v, 0.8, 2.1, 0.5); swell('turn', v, 2.4, 3.5, 0.55 * sideOf(q + n)); swell('ear', v, 2.4, 3.9, 0.9); },
  // it watches the small one at its side, gives it a push with its nose, looks round for both of them
  mind(u, q) { const s = sideOf(q), v = lap(u, 5.8); hold('turn', 0.5 * s); hold('nod', 0.38); hold('lean', 0.12 * s); hold('lid', 0.15); swell('reach', v, 0.8, 2.2, 0.5); swell('nod', v, 1.2, 1.7, 0.2); swell('turn', v, 2.6, 3.9, -s); swell('raise', v, 2.6, 3.8, 0.3); swell('ear', v, 2.6, 4.2, 0.6); if (v < 2.6 || v > 3.9) EYES = 0.5 * s; },
  gather(u, q) { const v = lap(u, 6.4); dip(BOW, v, 0.1, 1.8, 0.9); dip(BOW, v, 2.6, 3.4, 0.6); swell('gape', v, 1.4, 4.2, 0.25); swell('turn', v, 2.1, 4.2, 0.7 * sideOf(q)); swell('raise', v, 1.9, 2.9, 0.25); },
  swim(u, q) { roam('turn', u, 6, q, 0.3); roam('lean', u, 7, q + 1, 0.16); },
  soar(u, q) { roam('lean', u, 8, q, 0.5, 0.4); swell('nod', lap(u, 8), 3, 5.4, 0.4); roam('turn', u, 8, q, 0.3, 0.4); },
  tell() { /* (its own gesture is played over this) */ } };
/** How far off what it looks at is, and how high, in heights of its hips; how fast it goes (shares of its easy walk); how much room there is for an idle look, for a shift of weight and for keeping watch; how keen it is */
const ABOUT: Record<Doing, [far: number, up: number, go: number, look: number, shift: number, watch: number, keen: number]> = {
  graze: [1.5, 0, 0, 0.35, 0.5, 1, 0.3], browse: [1.4, 2.3, 0, 0.35, 0.6, 1, 0.35], drink: [1.5, 0, 0, 0.3, 0.4, 1, 0.35], wade: [4, 0, 0.55, 0.5, 0, 0, 0.45], wallow: [2, 0.4, 0, 0.4, 0, 0.4, 0.3], rest: [9, 0.7, 0, 0.7, 0.15, 0.4, 0.15], sleep: [1, 0, 0, 0, 0.1, 0.4, 0], preen: [0.8, 0.8, 0, 0.1, 0.3, 0, 0.2], scratch: [0.7, 0.3, 0, 0, 0, 0, 0.2],
  shake: [3, 0.6, 0, 0, 0, 0, 0.3], dig: [1.1, 0, 0, 0.1, 0.3, 1, 0.55], sniff: [1.4, 0, 0, 0.2, 0.5, 1, 0.6], look: [16, 0.8, 0, 0, 0.6, 0, 0.65], walk: [12, 0.6, 1, 0.6, 0, 0, 0.35], patrol: [16, 0.8, 0.92, 0.3, 0, 0, 0.5], stalk: [14, 0.5, 0.45, 0, 0, 0, 0.85], feed: [1.2, 0, 0, 0.3, 0.4, 1, 0.5], bask: [9, 1, 0, 0.2, 0, 0.4, 0.1],
  play: [2.6, 0.5, 0, 0.1, 0, 0, 0.6], call: [20, 1.5, 0, 0, 0.3, 0, 0.6], mind: [1.1, 0.35, 0, 0.3, 0.4, 0, 0.55], gather: [1.1, 0, 0, 0.2, 0.3, 1, 0.45], swim: [12, 0, 1.2, 0.5, 0, 0, 0.35], soar: [14, -5, 4, 0.4, 0, 0, 0.4], tell: [6, 0.8, 0, 0, 0, 0, 0.4] };
const FAR = 0, UP = 1, GO = 2, LOOKS = 3, SHIFTS = 4, GUARDS = 5, KEENLY = 6, AWAY: readonly Doing[] = ['walk', 'patrol', 'look', 'stalk'], CALM: Partial<Record<Doing, Doing>> = { stalk: 'walk', call: 'look' }, LOW: Partial<Record<Doing, number>> = { rest: 1, sleep: 1, bask: 1, wallow: 0.9 };
export const lies = (d: Doing) => d in LOW, goes = (d: Doing) => ABOUT[d][GO] > 0;

// ---- Gestures: poses at moments, turned once into steps for the springs. A step sets off a little before its moment (going takes a child 0.3 s), so that the pose is there on time
interface Steps { at: number[]; m: number[]; by: number[]; ends: number; peak: number }
const READY = new Map<Gesture, Steps>(), SIDED = MOVES.map(m => ['turn', 'tip', 'lean', 'tail', 'paw'].includes(m)), LEGS = MOVES.map(m => m === 'paw' || m === 'crouch');
const stepsOf = (g: Gesture): Steps => { let q = READY.get(g); if (q) return q; q = { at: [], m: [], by: [], ends: 0, peak: 0 }; const was = new Float64Array(N); let most = 0; for (const [s, pose] of g) { let sum = 0; for (let i = 0; i < N; i++) { const to = pose[MOVES[i]] ?? 0; sum += Math.abs(to); if (to === was[i]) continue; q.at.push(Math.max(0, s - 0.3)); q.m.push(i); q.by.push(to - was[i]); was[i] = to; } q.ends = Math.max(q.ends, s); if (sum > most) { most = sum; q.peak = s; } } READY.set(g, q); return q; };
/** a gesture `u` seconds in, laid over what is there: how much of it, and to which side its left and right are played. While it walks its legs are busy */
const play = (g: Steps, u: number, much = 1, side = 1, walking = false) => { for (let j = 0; j < g.at.length && g.at[j] < u; j++) { const i = g.m[j]; if (!(walking && LEGS[i])) P[i] += much * g.by[j] * (SIDED[i] ? side : 1) * rise(i, u - g.at[j]); } };

// ---- What it makes of what happens. All of it is kind: no pose here threatens (“they all like the kid or are playful/indifferent”: Evan)
type Temper = Character['temper'];
const HELLO: Record<Temper, Gesture> = {
  fond: [[0, {}], [0.35, { raise: 0.18, nod: -0.06 }], [1.1, { reach: 0.4, nod: 0.2, lid: 0.25, ear: 0.7 }], [2.4, { reach: 0.55, nod: 0.26, lid: 0.8, tip: 0.16, ear: 0.6 }], [3.4, { reach: 0.45, nod: 0.18, lid: 0.15, tip: 0.12, ear: 0.8 }], [5, { reach: 0.55, nod: 0.26, lid: 0.55, tip: -0.12, ear: 0.6, tail: 0.3 }], [6.4, { reach: 0.4, nod: 0.18, lid: 0.2, ear: 0.6 }]],
  playful: [[0, {}], [0.3, { raise: 0.25, lean: -0.15 }], [0.75, { crouch: 0.75, flag: 0.75, reach: 0.3, ear: 0.9 }], [1.5, { crouch: 0.75, flag: 0.8, tip: 0.4, ear: 0.9 }], [2.1, { raise: 0.45, tail: 0.6, ear: 0.7 }], [2.8, { crouch: 0.6, flag: 0.6, tip: -0.4, tail: -0.6, ear: 0.9 }], [3.6, { raise: 0.3, paw: 0.7, ear: 0.7 }], [4.4, { crouch: 0.35, tip: 0.3, tail: 0.5, ear: 0.8 }], [5.4, { raise: 0.15, ear: 0.6, tip: 0.1 }]],
  easy: [[0, {}], [0.6, { raise: 0.1, ear: 0.5 }], [1.3, { lid: 0.95, ear: 0.5, nod: 0.06 }], [1.9, { lid: 0.1, ear: 0.5 }], [2.8, { ear: 0.45 }]] };
const STROKED: Record<Temper, Gesture> = {
  fond: [[0, {}], [0.3, { lean: -0.08, ear: 0.5 }], [0.9, { lean: 0.36, lid: 0.7, tip: 0.12, ear: 0.4 }], [2.2, { lean: 0.32, lid: 0.95, nod: 0.12, tip: 0.16 }], [3.2, { lean: 0.2, lid: 0.3, tip: 0.08 }], [4, {}]],
  playful: [[0, {}], [0.3, { lean: -0.14, ear: 0.9 }], [0.7, { lean: 0.5, turn: 0.3, tail: 0.6 }], [1.1, { lean: 0.05, tail: -0.5, ear: 0.8 }], [1.5, { lean: 0.45, turn: 0.35, tip: 0.3, tail: 0.5 }], [2.2, { tip: -0.25, ear: 0.7 }], [3, {}]],
  easy: [[0, {}], [0.6, { lid: 0.9, lean: 0.12 }], [1.4, { lid: 0.35, lean: 0.1 }], [2.4, {}]] };
const TAPPED: Gesture = [[0, {}], [0.4, { ear: 0.9, raise: 0.22 }], [1.2, { ear: 0.8, raise: 0.18, tip: 0.3 }], [2.1, { ear: 0.5, tip: 0.05 }], [2.6, {}]], WATCHES: Gesture = [[0, {}], [0.5, { raise: 0.4, ear: 0.7 }], [2.7, { raise: 0.3, ear: 0.5 }], [3.5, {}]], LAST: Gesture = [[0, {}], [0.4, { raise: 0.25, ear: 0.7 }], [1.5, { raise: 0.2, tip: 0.14, ear: 0.6 }], [2.3, { ear: 0.4 }], [3.2, {}]];
// (thunder: small ones make themselves smaller, big ones lift their heads)
const HUDDLES: Gesture = [[0, {}], [0.3, { crouch: 0.55, ear: -0.8, puff: 0.6 }], [1.7, { crouch: 0.6, ear: -0.4, puff: 0.5 }], [2.8, { crouch: 0.15, raise: 0.3, ear: 0.7 }], [3.9, {}]], HEARS: Gesture = [[0, {}], [0.5, { raise: 0.55, ear: 0.9 }], [2.3, { raise: 0.5, ear: 0.7, nod: -0.08 }], [3.6, {}]], SMALL = 0.75;
/** how long it looks at a visitor before it makes up its mind (a beat too long), and how long it stays with one who does not go: then it gets on with its day. And how long it minds the other things (child seconds) */
const THINKS: Record<Temper, number> = { fond: 1.25, playful: 1, easy: 1.4 }, STAYS: Record<Temper, number> = { fond: 12, playful: 10, easy: 3.4 }, MINDS: Record<Event['what'], number> = { near: 0, touch: 3.4, tap: 2.3, gone: 1.9, thunder: 3, passer: 2.9 }, SPAN = 24;
/** one moment of a mind; and, for whoever writes the line under it, what it is about, how far up the ladder it has got, whether its nose has reached them, and whether it is the one keeping watch */
export interface Thought extends Mood { about?: Event; rung?: 'notice' | 'consider' | 'do' | 'after'; met?: boolean; watch?: boolean }
/** something it is still busy with: how long ago (child seconds), until when, where it is (x ahead, z to its right), and how much it minds */
interface Live { e: Event; u: number; till: number; X: number; Z: number; w: number }
const LIVE: Live[] = [];

/** Its place in things; one that lives alone needs none of it. `i`: which it is, counted from the front of the herd, for those in front set off first. `herd`: how many grown ones there are, and how high the hips of
 *  the biggest are: all of them keep time by those. (Give all of a herd the same `herd` and the same seed, or they drift apart.) `mum`: for a young one, which of them is its mother. `where` it stands on the land
 *  (metres) and which way it faces (from x towards z): give it if events are places on the land, leave it out if they are in its own frame. `who`: where somebody is by now, so that its eyes can follow them.
 *  `wind`: the land's own, if it is to feel it (elements.ts). `person`: one of us, who eats and works with their hands. `has`: may it do that here? (Where there is no water it does not drink the dust: it follows its
 *  nose.) `stoop`: how far down (0 to 1, as `bow`) its head must come for a child to reach its nose; stoopOf works that out from the body, and without it, it is guessed from its hips */
export interface Place { i?: number; herd?: { n: number; hip: number }; mum?: number; where?: (t: Sec) => { x: number; z: number; h: number }; who?: (by: string | undefined, t: Sec) => { x: number; z: number } | null; wind?: Elements['wind']; person?: boolean; has?: (d: Doing) => boolean; stoop?: number }
/** how far down it must bring its head to be at a child's face. `nose(bow, moves)`: how high its nose is then (metres), and which way its head points (radians, below 0 is down), from pose.ts. It never goes so far that its head points at its own feet: a
 *  long neck stops a little above, and looks down at you */
export const stoopOf = (nose: (bow: number, moves: Pose) => [high: number, points: number], face = 1.1): number => { const over = (bow: number) => { const [y, a] = nose(bow, { reach: 0.5, raise: -0.1, nod: 0.2 - CHIN * bow }); return y > face && a > -1.05; }; if (!over(0)) return 0; let a = 0, b = 1; if (over(1)) return 1; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (over(m)) a = m; else b = m; } return a; };
/** (as it comes down it lifts its chin, to look at you and not at the ground) */
const CHIN = 0.75;
/** what it does instead, where the place has none of that */
const ELSE: Partial<Record<Doing, Doing>> = { drink: 'sniff', wade: 'walk', swim: 'walk', wallow: 'rest', gather: 'dig', browse: 'graze', soar: 'walk' };
/** Seconds between two of each rung, at child size: a blink or an ear 3 to 6, a look 6 to 10, a shift of weight 12 to 20, its tell 25 to 40. None goes evenly into another, so that they seldom fall together */
export const EVERY = [4.4, 7.9, 16.1, 32.1] as const; const BLINK = 0, LOOK = 1, SHIFT = 2, TELL = 3, WATCH = 8.6;
/** a stride round the herd that visits everyone once, and never a neighbour next */
const round = (n: number) => { for (let s = Math.max(1, Math.round(n * 0.382)); ; s++) { let a = s, b = n; while (b) [a, b] = [b, a % b]; if (a === 1) return s; } };
// How far a walk has come: at one a second, but legs take a moment to get going. A walk is a setting off, less another where it stops; it stands still in the gaps, which are pairs of a beginning and an end
const RAMP = 0.9, legs = (x: number) => { if (x <= 0) return 0; if (x >= RAMP) return x - RAMP / 2; const u = x / RAMP; return RAMP * (u * u * u - u * u * u * u / 2); };
const strolled = (a: number, z: number, C: number, gaps: number[]) => { let x = a, s = 0; for (let i = 0; i < gaps.length && x < z; i += 2) { if (gaps[i + 1] <= x) continue; if (gaps[i] > x) s += legs(C - x) - legs(C - Math.min(gaps[i], z)); x = gaps[i + 1]; } return x < z ? s + legs(C - x) - legs(C - z) : s; };
const inOrder = (a: number[], b: number[]) => { const g: number[] = []; let i = 0, j = 0; while (i < a.length || j < b.length) if (j >= b.length || i < a.length && a[i] <= b[j]) { g.push(a[i], a[i + 1]); i += 2; } else { g.push(b[j], b[j + 1]); j += 2; } return g; }, NONE: number[] = [];
/** what it still has to catch up after walking on: it hurries a little, a third faster at most, and less as it gets near */
const owed = (debt: number, walked: number, L: number) => { const c = 0.33, knee = Math.max(0, debt - c * L) / c; return walked <= knee ? debt - c * walked : Math.min(debt, c * L) * Math.exp(-(walked - knee) / L); };
/** what a person's hands do meanwhile (creatures/body/stride.ts) */
const HANDS: Partial<Record<Doing, string>> = { gather: 'crouch', dig: 'work', mind: 'tend', graze: 'crouch', browse: 'point', feed: 'crouch', preen: 'tend', scratch: 'work' };

export class Thinker implements Mind {
  /** how much slower than a child it is; and its easy walk, metres a second (as in creatures/gait.ts) */
  readonly k: number; readonly pace: number;
  private K: number; private r: number; private S: number; private i: number; private hop: number; private n: number; private me: number; private late: number; private sp: number; private hips: number;
  private D: Doing[]; private L: number[]; private B: number[] = []; private T = 0; private from: number; private ground: number[]; private upTo: number[] = []; private round = 0; private zero = 0; private tell: Steps;
  private q = 0; private b = 0; private e = 0; private nth = 0; private spots = new WeakMap<Event, [number, number]>();   // (left here by `beat` and `rung`: which beat a moment falls in, when that began and ends; which of its kind an idle move is)
  constructor(readonly c: Character, seed: number, readonly hip: number, readonly place: Place = {}) { const { i = 0, herd, mum } = place; this.hips = herd?.hip ?? hip; this.k = slow(hip); this.K = slow(this.hips); this.r = this.K / this.k; this.pace = (place.person ? 0.33 : 0.21) * Math.sqrt(9.8 * this.hips); this.tell = stepsOf(c.tell.keys);
    this.S = Math.floor(seed * 1024) | 0; this.i = mum ?? i; this.n = Math.max(1, herd?.n ?? 1, this.i + 1); this.hop = round(this.n); this.me = this.S + 101 * i + (mum === undefined ? 0 : 7919) | 0; this.late = mum === undefined ? 0 : 0.8 + 0.5 * hash(this.me, 11);
    this.D = c.loop.map(([d]) => place.has?.(d) === false ? ELSE[d] ?? d : d); this.L = c.loop.map(b => b[1]); for (const l of this.L) { this.B.push(this.T); this.T += l; } this.sp = Math.min(1.1, 0.1 * this.T / this.n); this.from = this.i * this.sp - hash(this.S, 77) * this.T;
    // (each walk covers the same ground every time round, however long it takes over it: so a herd keeps together, and how far it has come can be said for any moment)
    const n = this.D.length; this.ground = this.D.map((d, j) => goes(d) ? ABOUT[d][GO] * this.pace * this.K * 0.9 * Math.max(1, this.L[j] - (lies(this.D[(j + n - 1) % n]) ? 4.6 : 2.2)) : d === 'graze' ? 0.3 * this.hips * this.mouthfuls(j, 1) : 0); for (const g of this.ground) { this.upTo.push(this.round); this.round += g; } this.zero = this.loop(this.clock(0)); }

  // ---- When things happen: by the loop's own clock, in child seconds. A young one's is its mother's, a second behind, for it copies her
  private clock(t: Sec) { return (t - this.late) / this.K; }
  private time(C: number) { return C * this.K + this.late; }
  /** when beat q begins. Never quite when it did last time round: the whole herd is early or late together, and each a little on its own, but those in front are always first */
  private edge(q: number): number { const n = this.D.length, m = Math.floor(q / n), j = q - m * n; return m * this.T + this.B[j] + this.from + 0.1 * Math.min(this.L[j], this.L[(j + n - 1) % n]) * (2 * hash(this.S, m, j) - 1) + 0.4 * this.sp * (2 * hash(this.S + 31 * this.i, m, j + 40) - 1); }
  private beat(C: number) { let q = (Math.floor((C - this.from) / this.T) + 1) * this.D.length + 1, e = this.edge(q), b = this.edge(--q); while (b > C) { e = b; b = this.edge(--q); } this.q = q; this.b = b; this.e = e; }
  /** what beat q is */
  private does(q: number): Doing { const n = this.D.length; return this.D[q - Math.floor(q / n) * n]; }
  /** is there somebody beside it, 0 to 1? Then it neither creeps up on anything, nor shouts, nor shows how wide its mouth can go; and as soon as they have gone it takes that up again */
  private beside(t: Sec, events: readonly Event[]): number { let w = 0; for (const e of events) if (e.what === 'near' && e.at < t) { let left = Infinity; for (const o of events) if (o.what === 'gone' && o.by === e.by && o.at > e.at) left = Math.min(left, o.at); w = Math.max(w, sm(0.2, 1.3, (t - e.at) / this.k) * (1 - sm(0.6, 2.4, (t - left) / this.k))); } return w; }
  /** what it is busy with, written down: beat q, `u` seconds in, of `D`; `w`: how much there is somebody beside it */
  private busy(d: Doing, q: number, u: number, D: number, w: number) { LIFE[d](u, this.own(q), D); if (d === 'tell') play(this.tell, u); if (w <= 0 || !CALM[d]) return; const p = P, a = A, eyes = EYES; P = P1; A = A1; P.fill(0); A.fill(0); LIFE[CALM[d]!](u, this.own(q), D); for (let i = 0; i < N; i++) p[i] += (P1[i] - p[i]) * w; for (let i = 0; i < ACTS; i++) a[i] += (A1[i] - a[i]) * w; P = p; A = a; if (w < 0.5) EYES = eyes; }
  /** a beat's own number: the same for a young one as for its mother */
  private own(q: number) { return Math.imul(this.S + 101 * this.i, 31) + q | 0; }
  /** when the last of an idle rung came. Everyone in a herd has a turn of their own, so no two neighbours do the same thing at the same moment */
  private rung(g: number, C: number, i: number): number { const T = EVERY[g] * (0.975 + 0.05 * hash(this.S, g, 61)), J = Math.min(0.1, 0.42 / this.n), ph = (i * this.hop % this.n + 0.5) / this.n + hash(this.S, g, 62), S = this.S + 31 * i; for (let q = Math.floor(C / T - ph) + 1; ; q--) { const a = (q + ph + J * (2 * hash(S, q, g + 63) - 1)) * T; if (a <= C) { this.nth = q; return a; } } }
  /** is it its turn to keep watch? One of the herd always has its head up, and the next is up before the last goes down */
  private watching(C: number): number { if (this.n < 2) return 0; const q = Math.floor(C / WATCH); let w = 0; for (let g = q - 1; g <= q + 1; g++) if ((g * this.hop % this.n + this.n) % this.n === this.i) w += ease(ALERT, C - g * WATCH + 1) - ease(ALERT, C - (g + 1) * WATCH - 0.5); return cl(w); }

  /** What it is doing, how it holds itself, what its eyes are on and how keen it is, at a moment */
  at(t: Sec, events: readonly Event[]): Thought { const { k, r, place } = this, mood = this.c.temper, C = this.clock(t); this.beat(C); const { q, b, e } = this, d = this.does(q), was = this.does(q - 1), next = this.does(q + 1), u = (C - b) * r, left = (e - C) * r, fresh = sm(0, 1.2, u), of = (what: number) => mix(ABOUT[was][what], ABOUT[d][what], fresh), deep = mix(was === 'sleep' ? 1 : 0, d === 'sleep' ? 1 : 0, fresh);
    // the beat it is in; and, while that is fresh, the one before it giving way part by part: head, neck, chest, hips, tail
    P = PP; A = AA; P.fill(0); A.fill(0); EYES = SHAKE = 0; const guest = events.length ? this.beside(t, events) : 0; this.busy(d, q, u, u + left, guest);
    if (u < 3.4) { const eyes = EYES, shake = SHAKE, a0 = this.edge(q - 1), l = (b - a0) * r; P = P0; A = A0; P.fill(0); A.fill(0); this.busy(was, q - 1, u + l, l, guest); P = PP; A = AA; for (let i = 0; i < N; i++) P[i] = P0[i] + (P[i] - P0[i]) * rise(i, u); for (let a = 0; a < ACTS; a++) A[a] = A0[a] + (A[a] - A0[a]) * ease(a, u - 0.1); EYES = eyes; SHAKE = shake; if (goes(d) !== goes(was) || lies(d) !== lies(was)) swell('crouch', u, 0, 0.3, 0.16); }
    { const a = LOW[this.does(q - 2)] ?? 0, m = LOW[was] ?? 0; A[LIE] = a + (m - a) * ease(LIE, (C - this.edge(q - 1)) * r) + ((LOW[d] ?? 0) - m) * ease(LIE, u); }
    let doing: Doing = guest > 0.5 ? CALM[d] ?? d : d, since = this.time(b), aim = d, wide = false, watch = false, met = false, guard = 0, keen = of(KEENLY), about: Event | undefined, rung: Thought['rung'], gaze: Mood['gaze'] = null; const shake = SHAKE;
    // before it goes it looks where it is going: the eyes, then the head
    const ahead = (to: Doing, s: number, v: number) => { const a = (AWAY.includes(to) ? 0.34 : 0.2) * s, eyes = EYES; swell('turn', v, 0, 1.3, a * 0.8); swell('ear', v, 0, 1.1, 0.3); EYES = v < 0.9 ? a : eyes; };
    if (u < 2.6) ahead(d, sideOf(this.own(q)), u + 0.9); if (left < 0.9) { ahead(next, sideOf(this.own(q + 1)), 0.9 - left); aim = next; keen = Math.max(keen, 0.45); }
    // while the others eat, one of the herd keeps its head up and looks about
    { const w = guard = this.watching(C) * of(GUARDS) * (place.mum === undefined ? 1 : 0.5); if (w > 0) { const g = Math.floor(C / 2.9), i = ix.turn, y = 1.5 * hash(this.me, g - 1, 71) - 0.75, z = 1.5 * hash(this.me, g, 71) - 0.75; A[EAT] *= 1 - w; A[DRINK] *= 1 - w; A[BOW] *= 1 - w; A[ALERT] = mix(A[ALERT], 0.8, w); P[i] = mix(P[i], y + (z - y) * rise(i, (C - g * 2.9) * r), w); P[ix.raise] += 0.3 * w * (1 - A[LIE]); P[ix.nod] *= 1 - w; P[ix.lid] *= 1 - w; if (w > 0.5) { EYES = z; wide = watch = true; keen = Math.max(keen, 0.6); doing = 'look'; } } }
    // the idle ladder: a look, a shift of weight, its tell
    { const v = (C - this.rung(LOOK, C, this.i)) * r, S = this.S + 31 * this.i, room = of(LOOKS), side = hash(S, this.nth, 82) < 0.5 ? -1 : 1, away = side * (0.35 + 0.55 * hash(S, this.nth, 83)), stay = 1.3 + 1.1 * hash(S, this.nth, 84); if (room > 0 && v < stay + 3) { const eyes = EYES, may = room > 0.15 && !watch && left > 0.9 && v < stay; swell('turn', v, 0, stay, away * room); swell('raise', v, 0, stay, 0.14 * room); swell('ear', v, 0.05, stay, 0.4 * room); if (may) wide = true; else EYES = eyes; } }
    { const sway = of(SHIFTS); if (sway > 0) { const v = this.mine(t) - this.rung(SHIFT, this.mine(t), place.i ?? 0), i = ix.lean, a = this.weight(this.nth - 1), z = this.weight(this.nth); P[i] += sway * (a + (z - a) * rise(i, v)); swell('crouch', v, 0, 0.3, 0.1 * sway); } }
    { const a = this.rung(TELL, C, this.i), v = (C - a) * r, g = this.tell, at = v < g.ends + 3 && this.during(a, q, b); if (at) { const h = ease(ALERT, v) - ease(ALERT, v - g.ends + 0.2); A[EAT] *= 1 - h; A[DRINK] *= 1 - h; A[BOW] *= 1 - h; A[CALL] *= 1 - h; A[ALERT] *= 1 - 0.6 * h; for (let i = 0; i < N; i++) P[i] *= 1 - 0.85 * h; play(g, v, 1, 1, at === 'walking'); if (guard > 0) P[ix.lid] = Math.min(P[ix.lid], mix(1, 0.3, guard));   /* (on watch it does it with its eyes open) */ if (v < g.ends) { doing = 'tell'; since = this.time(a); keen = 0.4; EYES = P[ix.turn]; aim = 'tell'; watch = wide = false; } } }

    // what has happened to it, oldest first, each laid over what was there before
    for (let g = 0, w = this.lately(t, events); g < w; g++) { const l = LIVE[g], { e: ev, u: v, till, X, Z, w: much } = l, what = ev.what, think = what === 'near' ? THINKS[mood] : 0.5, s = Z < 0 ? -1 : 1, a = Math.atan2(Z, X), yaw = cl(a / 1.3, -1, 1) * (1 - sm(2.3, 3.1, Math.abs(a))), h = (ease(ALERT, v - 0.4) - ease(ALERT, v - till - 0.7)) * much * (what === 'near' && mood === 'easy' ? 0.8 : 1);
      if (h > 0) { for (let i = 0; i < N; i++) P[i] *= 1 - h; for (let i = 0; i < LIE; i++) A[i] *= 1 - h; }
      if (mood === 'playful' && what !== 'thunder') A[LIE] *= 1 - much * (ease(LIE, v - 0.4) - ease(LIE, v - till - 0.7));   // (one that likes to play gets up for you)
      // (at once, a flick of an ear and an eyelid: these are not slowed for its size, or a tap on a giant would seem to go unanswered)
      { const x = (t - ev.at) / Math.min(1, k), m = Math.max(0.6, much); swell('ear', x, 0, 0.4, what === 'thunder' ? -0.85 : 0.85 * m); if (what !== 'gone') swell('lid', x, 0.02, 0.13, mix(0.55 * m, -0.5, deep)); }
      // its head goes round to it, after its eyes, and stays a moment longer than the rest of it; and then once more, over its shoulder
      const i = ix.turn, look = rise(i, v - 0.12) - rise(i, v - till - 1.1) + (what === 'near' || what === 'gone' ? 0.6 * (rise(i, v - till - 3) - rise(i, v - till - 4)) : 0); P[i] += yaw * look * much * (what === 'touch' ? 0.45 : 1); P[ix.raise] += 0.12 * look * much; if (what === 'near') swell('ear', v, 0.45, think, 0.6 * much);
      if (what === 'near') { const out = (1 - ease(BOW, v - till)) * much; play(stepsOf(HELLO[mood]), v - think, out, s); if (mood === 'fond') { const low = ease(BOW, v - think - 0.5) * out; A[BOW] = Math.max(A[BOW], this.stoop * low * (1 - 0.7 * A[LIE])); P[ix.raise] += (this.stoop < 0.05 ? 0.3 : -0.1) * low; P[ix.nod] -= CHIN * A[BOW] * low; } }
      else play(stepsOf(what === 'touch' ? STROKED[mood] : what === 'tap' ? TAPPED : what === 'passer' ? WATCHES : what === 'gone' ? LAST : this.hip < SMALL ? HUDDLES : HEARS), v - 0.1, much * (1 - 0.5 * deep), s);
      if (v > 0.12 && much > 0.12 && (v < till + 1.2 || v > till + 3 && v < till + 4 && look > 0.05 && doing !== 'tell')) { const p = place.who?.(ev.by, t) ?? ev; gaze = [p.x, what === 'thunder' ? 60 : what === 'passer' ? this.hip : 1.1, p.z]; about = ev; rung = v < 0.45 ? 'notice' : v < think ? 'consider' : v < till && what !== 'gone' ? 'do' : 'after'; met = v > think + 2.4; keen = Math.max(keen * (1 - much), much * (v < till ? mix(1, 0.7, sm(3, 9, v)) : 0.55)); if (h > 0.45) { doing = rung !== 'do' || what !== 'near' && what !== 'touch' || mood === 'easy' ? 'look' : mood === 'fond' ? 'sniff' : 'play'; since = ev.at + (rung === 'do' ? think * k : 0); watch = false; } } }

    // the wind in its face: a fresh gust lifts a head into it, narrows the eyes, lays back the ears, and makes a small one huddle
    const here = place.where?.(t); if (place.wind) { const x = here?.x ?? 0, z = here?.z ?? 0, now = place.wind(x, z, t), g = now.gust, new_ = cl(1.4 * (g - place.wind(x, z, t - 1.1 * Math.sqrt(k)).gust)) * (1 - 0.7 * A[LIE]) * (gaze ? 0.3 : 1) * (1 - cl(P[ix.lid])), into = Math.atan2(-now.z, -now.x) - (here?.h ?? 0), a = Math.atan2(Math.sin(into), Math.cos(into)); P[ix.ear] -= 0.3 * g; P[ix.lid] += 0.2 * g * (1 - cl(P[ix.lid])); P[ix.puff] += 0.25 * g; P[ix.raise] += 0.35 * new_; A[EAT] *= 1 - 0.5 * new_; P[ix.turn] += 0.3 * new_ * cl(a / 1.3, -1, 1) * (1 - sm(2.3, 3.1, Math.abs(a))); if (this.hip < SMALL) P[ix.crouch] += 0.3 * g; }
    // and last, for nothing hides them, a blink or an ear, and its breath, deeper when it lies down
    { const T = this.mine(t), v = T - this.rung(BLINK, T, place.i ?? 0), h = hash(this.me, this.nth, 81), i = ix.lid, lid = P[i]; if (h > 0.58) swell('ear', v, 0, 0.34, h < 0.8 ? 0.8 : -0.7); else if (deep < 1) { P[i] = 0; swell('lid', v, 0, 0.1, 1); if (h < 0.12) swell('lid', v, 0.34, 0.44, 0.9); P[i] = lid + (1 - lid) * cl(P[i]) * (1 - deep); } P[ix.puff] += 0.13 * (1 + 0.8 * A[LIE]) * Math.sin(T * TAU / 3.1 + 6 * hash(this.me, 9)); }

    for (let i = 0; i < N; i++) P[i] = cl(P[i], i === ix.lid ? 0 : -1, 1); if (guest > 0) P[ix.gape] = Math.min(P[ix.gape], mix(1, 0.4, guest)); const eat = cl(A[EAT], -1, 1);
    if (!gaze && d !== 'sleep' && P[ix.lid] < 0.9) { const about_ = ABOUT[aim], R = (wide ? 16 : about_[FAR]) * (this.hip + 0.3), a = EYES * 1.3 + (here?.h ?? 0); gaze = [(here?.x ?? 0) + Math.cos(a) * R, (wide ? 0.8 : about_[UP]) * this.hip, (here?.z ?? 0) + Math.sin(a) * R]; }
    const now: Mood['now'] = { feed: Math.abs(eat), high: eat > 0, drink: cl(A[DRINK]), alert: cl(A[ALERT]), lie: cl(A[LIE]), call: cl(A[CALL]), bow: cl(A[BOW]), shake }; if (place.person) { const a = HANDS[d], z = HANDS[was], still = 1 - cl(A[ALERT]); now.what = z && u < 0.7 && z !== a ? z : a; now.busy = still * (a === z ? a ? 1 : 0 : z && u < 0.7 ? 1 - sm(0, 0.7, u) : a ? sm(0.7, 1.8, u) : 0); now.shake = 0; }
    return { doing, since, pose: { turn: P[0], tip: P[1], nod: P[2], reach: P[3], raise: P[4], crouch: P[5], lean: P[6], tail: P[7], flag: P[8], paw: P[9], ear: P[10], gape: P[11], lid: P[12], puff: P[13] }, now, gaze, keen, about, rung, met, watch }; }

  /** how it held itself so many seconds ago, for a body that takes a gesture up part by part (pose.ts, `past`): remembered by nobody, worked out again. Read between moments a twentieth apart, each kept for as long as nothing new has happened */
  past(t: Sec, events: readonly Event[]): (ago: number) => Pose { const G = 20, M = this.was; const get = (n: number) => { let q = M.find(m => m.n === n); if (q && q.many === events.length && q.of === events) return q.p; const p = this.at(n / G, events).pose; if (q) { q.p = p; q.many = events.length; q.of = events; } else { q = { n, p, many: events.length, of: events }; if (M.length < 48) M.push(q); else M[this.next = (this.next + 1) % 48] = q; } return p; }; return ago => { const x = (t - ago) * G, n = Math.floor(x), f = x - n, a = get(n), b = get(n + 1), o: Pose = {}; for (const m of MOVES) o[m] = a[m]! + (b[m]! - a[m]!) * f; return o; }; }
  private was: { n: number; p: Pose; many: number; of: readonly Event[] }[] = []; private next = 0;
  /** the clock of its own small habits: a young one blinks and shifts in its own time, not in its mother's */
  private mine(t: Sec) { return this.place.mum === undefined ? this.clock(t) : t / this.k; }
  private weight(g: number) { return (g & 1 ? 1 : -1) * (0.2 + 0.2 * hash(this.me, g, 85)); }
  /** may it do its tell, if that comes at `a`? Not asleep, and not twice at once. On a short walk it does it on the move; on a long one it stops for it */
  private during(a: number, q: number, b: number): '' | 'walking' | 'standing' { while (a < b) b = this.edge(--q); const n = this.D.length, d = this.does(q); return d === 'sleep' || d === 'tell' ? '' : goes(d) && this.L[q - Math.floor(q / n) * n] < 18 ? 'walking' : 'standing'; }
  /** how far down it brings its head for a child to reach its nose. (0: no need) */
  private get stoop() { return this.place.stoop ?? cl(1 - 0.95 / (1.15 * this.hip + 0.12), 0, 0.85); }

  // ---- What has happened
  /** where a thing happened, from where it stood just then */
  private spot(e: Event): [number, number] { if (!this.place.where) return [e.x, e.z]; let s = this.spots.get(e); if (!s) { const p = this.place.where(e.at), c = Math.cos(p.h), n = Math.sin(p.h), x = e.x - p.x, z = e.z - p.z; s = [x * c + z * n, z * c - x * n]; this.spots.set(e, s); } return s; }
  /** how much it minds: less the further off it is, and less each time; but never nothing at all */
  private cares(e: Event, events: readonly Event[]): number { let same = 0, met = false; for (const o of events) if (o !== e && o.at <= e.at) { if (o.what === e.what && e.at - o.at < 30 * this.k) same++; if (o.what === 'near' && o.by === e.by) met = true; } const w = e.what === 'near' ? 1 : Math.max(0.45, 1 / (1 + 0.35 * same)) * (e.what !== 'gone' || met ? 1 : 0.5); if (e.what === 'thunder' || e.what === 'tap' || e.what === 'touch') return w; const [x, z] = this.spot(e), d = Math.hypot(x, z), near = 4 + 4 * this.hip; return w * mix(1, 0.3, sm(near, near * 2.2, d)) * (1 - sm(near * 3, near * 5, d)); }
  /** how long it stays with it (child seconds): with a visitor, until they go, or until it has had enough. Less than 0: that visitor was here already */
  private stays(e: Event, events: readonly Event[], t: Sec): number { if (e.what !== 'near') return MINDS[e.what]; const m = this.c.temper; let s = THINKS[m] + STAYS[m], here = -Infinity, gone = -Infinity; for (const o of events) if (o.by === e.by && o !== e && o.at <= t) { if (o.what === 'gone') { if (o.at > e.at) s = Math.min(s, (o.at - e.at) / this.k + 0.4); else gone = Math.max(gone, o.at); } else if (o.what === 'near' && o.at < e.at) here = Math.max(here, o.at); } return here > gone ? -1 : s; }
  /** the events it is still busy with, oldest first, written into LIVE */
  private lately(t: Sec, events: readonly Event[]): number { let n = 0; for (const e of events) { const u = (t - e.at) / this.k; if (u <= 0 || u > SPAN) continue; const till = this.stays(e, events, t); if (till < 0) continue; let at = n++; const l = LIVE[at] ??= { e, u, till, X: 0, Z: 0, w: 0 }; while (at > 0 && LIVE[at - 1].e.at > e.at) { LIVE[at] = LIVE[at - 1]; at--; } LIVE[at] = l; l.e = e; l.u = u; l.till = till; l.w = this.cares(e, events); const p = this.place.who?.(e.by, t); if (p) { const h = this.place.where?.(t), c = Math.cos(h?.h ?? 0), s = Math.sin(h?.h ?? 0), x = p.x - (h?.x ?? 0), z = p.z - (h?.z ?? 0); l.X = x * c + z * s; l.Z = z * c - x * s; } else [l.X, l.Z] = this.spot(e); } return n; }

  // ---- How far it has come
  /** how many times it lifts its head to chew, in beat j: after each it takes a small step */
  private mouthfuls(j: number, r: number) { return Math.max(0, Math.floor(((0.8 * this.L[j] - 0.8 * this.sp) * r - 6.8) / 8.2) + 1); }
  /** metres it covers in beat q by clock time C; `stops`: when it stood still for somebody */
  private part(q: number, C: number, stops = NONE): number { const n = this.D.length, j = q - Math.floor(q / n) * n, all = this.ground[j], d = this.D[j]; if (!all) return 0; const b = this.edge(q), e = this.edge(q + 1), r = this.r;
    if (!goes(d)) { const z = Math.max(1, r), m = this.mouthfuls(j, z); let s = 0; for (let g = 0; g < m; g++) { const a = b + (8.2 * g + 5.2) / z, o = a + 1.6 / z; if (a >= C) break; let hit = false; for (let i = 0; i < stops.length; i += 2) hit ||= stops[i] <= a && stops[i + 1] > a; if (!hit) s += sm(a, o, C); } return all * s / m; }
    // (it sets off once it is on its feet, stands still for its tell, and comes to a halt)
    const tells: number[] = []; if (this.L[j] >= 18) for (let x = this.rung(TELL, e, this.i); x > b - this.tell.ends / r; x = this.rung(TELL, x - 0.001, this.i)) tells.unshift(x, x + (this.tell.ends + 0.2) / r);
    const a = b + (lies(this.D[(j + n - 1) % n]) ? 2.6 : 0.35), z = e - RAMP; return all * strolled(a, z, C, stops.length ? inOrder(tells, stops) : tells) / strolled(a, z, z + RAMP, tells); }
  /** metres its loop alone has brought it, by clock time C */
  private loop(C: number) { this.beat(C); const n = this.D.length, m = Math.floor(this.q / n); return m * this.round + this.upTo[this.q - m * n] + this.part(this.q, C); }
  /** How many metres it has walked by `t`, since the clock began. It stands still for its visitor; and then it hurries a little, until it is where it would have been by now */
  far(t: Sec, events: readonly Event[] = []): number { const C = this.clock(t), stops: number[] = []; for (const e of events) if (e.at < t && (e.what === 'near' || e.what === 'touch' || e.what === 'tap')) { const s = this.stays(e, events, t); if (s < 0 || this.cares(e, events) < 0.4) continue; const a = this.clock(e.at + 0.35 * this.k), z = this.clock(e.at + (s + 1) * this.k), n = stops.length; if (n && a <= stops[n - 1]) stops[n - 1] = Math.max(z, stops[n - 1]); else stops.push(a, z); }
    let debt = 0, mark = 0, lost = 0, last = -Infinity; const L = Math.min(5 * this.hips, 0.3 * this.round + 0.01); for (let i = 0; i < stops.length && stops[i] < C; i += 2) { this.beat(stops[i]); for (let q = this.q, b = this.b; b < Math.min(stops[i + 1], C); b = this.edge(++q)) if (q > last) { last = q; const to = Math.min(C, this.edge(q + 1)), less = this.part(q, to) - this.part(q, to, stops); if (less <= 0) continue; const at = this.loop(to - 1e-9) - lost - less; debt = owed(debt, at - mark, L) + less; mark = at; lost += less; } }
    const all = this.loop(C); return all - this.zero - (debt ? owed(debt, all - lost - mark, L) : 0); }
  /** a good moment to hold it at, for those who ask for less motion: the middle of its next tell */
  still(from: Sec = 0): Sec { let C = this.clock(from) + EVERY[TELL]; for (let i = 0; i < 9; i++, C += EVERY[TELL]) { const a = this.rung(TELL, C, this.i); this.beat(a); if (this.during(a, this.q, this.b) === 'standing') return this.time(a) + (this.tell.peak + 0.25) * this.k; } return from; }
}
export const mind = (c: Character, seed: number, hip: number, place?: Place) => new Thinker(c, seed, hip, place);

// ---- What it is thinking, in a line for a reader of ten
const SAYS: Record<Doing, string> = { graze: 'Eating, one slow mouthful after another', browse: 'Stretching up for the best leaves', drink: 'Having a long drink', wade: 'Wading in, one careful foot at a time', wallow: 'Rolling in the mud', rest: 'Having a rest', sleep: 'Fast asleep', preen: 'Tidying itself up', scratch: 'Scratching an itch that will not go away', shake: 'Shaking itself, from nose to tail', dig: 'Digging, to see what is down there', sniff: 'Following a smell along the ground', look: 'Stopping to look about, and listen',
  walk: '', patrol: 'Going its rounds', stalk: 'Creeping along, as quiet as it can', feed: 'Eating its dinner', bask: 'Warming up in the sun', play: 'Playing', call: 'Calling out, and listening for an answer', mind: 'Keeping an eye on its little one', gather: 'Picking things up, one by one', swim: 'Swimming along', soar: 'Riding on the wind', tell: '' };
/** what it wants, as a sentence: some things are looked for (the next low fern), and some can only be wished for (to stay clean; the sun to come back; nobody to make a fuss) */
const wish = (w: string) => /^(to|not|no|nobody|you|it|its|everyone|another|T\.)\b|^the .*( to |close by)/.test(w) ? `It wants ${w}` : `Looking for ${w}`;
/** the same line about one of us: they, not it */
const they = (s: string) => s.replace(/\bIt (has|does|wants|likes|lets)\b/, (_, v: string) => 'They ' + (v === 'has' ? 'have' : v === 'does' ? 'do' : v.slice(0, -1))).replace(/\bas it can\b/, 'as they can').replace(/\bitself\b/g, 'themselves').replace(/\bits\b/g, 'their');
/** a short line in the present tense: what it is doing, and why. All of it is imagined, and the page says so. (People are told by the words their own habit is told in) */
export function describe(mood: Mood, c: Character): string { const habit = c.tell.says.replace(/\.$/, ''), us = /\b(they|we)\b/i.test(habit), s = line(mood as Thought, c, habit, us); return us && s !== habit ? they(s) : s; }
function line({ about: e, rung, met, watch, doing, pose }: Thought, c: Character, habit: string, us: boolean): string { const you = !e?.by || e.by === 'child' || e.by === 'you' ? 'you' : 'them';
  if (e && rung) { if (e.what === 'near') return rung === 'notice' ? `It has seen ${you}` : rung === 'consider' ? `Making up its mind about ${you}` : rung === 'after' ? `One more look at ${you}` : c.temper === 'fond' ? met ? us ? 'Saying hello' : `Finding out what ${you === 'you' ? 'you smell' : 'they smell'} like` : 'Coming close, to say hello' : c.temper === 'playful' ? 'It wants to play' : `It does not mind ${you} one bit`; if (e.what === 'touch') return c.temper === 'fond' ? 'It likes that' : c.temper === 'playful' ? `Leaning right back at ${you}` : 'It lets you do that'; return e.what === 'tap' ? 'What was that?' : e.what === 'gone' ? `Watching ${you} go` : e.what === 'passer' ? 'Watching somebody go by' : (pose.crouch ?? 0) > 0.2 ? 'Making itself small until the thunder has gone' : 'Listening to the thunder'; }
  if (doing === 'tell') return habit; if (watch) return 'Keeping watch while the others eat'; if (doing === 'walk') return wish(c.wants); if (doing === 'patrol' || doing === 'swim') return `${SAYS[doing]}. ${wish(c.wants)}`;
  return doing === 'look' && !c.loop.some(([d]) => d === 'walk' || d === 'patrol' || d === 'swim') ? wish(c.wants) : SAYS[doing]; }   // (one that never sets out thinks of what it wants while it looks about)
