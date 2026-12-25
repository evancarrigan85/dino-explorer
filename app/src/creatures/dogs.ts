// What the two dogs do (docs/PARTY.md). Each doing is a plain function of the clock: the same moment always gives the same dog, and nothing here is left to chance. The bodies are in kin/dogs.ts; how a dog
// sits, bows and wags is in body/pose.ts; its feet are planted by its Mover (body/mover.ts), like every walker's. So a dog is drawn from
// Begin a new doing's clock (u from 0) when he has come to a stand, mover.go under 0.1, unless it is one he can do as he goes (trot, stand, back, tilt, bark, wag): a dog stops, and then it sits.
//     const n = mover.now(t, doDog('declan', 'point', u, t, { go: mover.go }, { side: 1 }))        u: 0 to 1, how far through it he is; t: the clock, in seconds
// Stuart does everything at once and all the way. Declan thinks first, and then does it for a long time.
import type { DogId } from './walkers';
import type { Now } from './body/pose';
import type { Pose } from '../engine/types';
export type DogDoing = 'stand' | 'trot' | 'sit' | 'sniff' | 'back' | 'plant' | 'point' | 'bow' | 'lean' | 'shake' | 'sneeze' | 'wag' | 'lie' | 'tilt' | 'bark' | 'wait' | 'carry' | 'give';
/** how long each takes, in seconds, its easing in and out counted: the length of `u`, unless the caller says otherwise (`long`). Those it can hold may be as long as you like */
export const DOG_LONG: Record<DogDoing, number> = { stand: 6, trot: 4, sit: 5, sniff: 3.6, back: 2.2, plant: 5, point: 4.5, bow: 2.6, lean: 5, shake: 1.5, sneeze: 1.5, wag: 3, lie: 7, tilt: 2.8, bark: 0.9, wait: 5, carry: 5, give: 4.6 };
/** where Declan's ball lies when he has put it down (`give`): this far before his hips and to his right, in shares of his length; and how far through that doing (u) he lets go of it */
export const BALL_AT: [x: number, z: number] = [0.682, 0.022], LETS_GO = 0.36;
/** metres a second: a stroll beside a child, the trot each was made for, and flat out. (Stuart breaks into his trot at once: he has no stroll) */
export const DOG_PACE: Record<DogId, { easy: number; trot: number; run: number }> = { stuart: { easy: 0.75, trot: 1.05, run: 2.3 }, declan: { easy: 0.8, trot: 1.55, run: 3.4 } };
/** metres: how long it is from its hips to its nose, how wide, and how high its shoulder is */
export const DOG_SIZE: Record<DogId, { front: number; back: number; wide: number; shoulder: number }> = { stuart: { front: 0.38, back: 0.06, wide: 0.1, shoulder: 0.305 }, declan: { front: 0.62, back: 0.13, wide: 0.16, shoulder: 0.49 } };
/** side: which way it looks back, leans, or tips its head first (+ its own right); long: how many seconds the whole doing takes; up: how far up what it looks at is (radians above level), for plant, sit, stand and tilt */
export interface DogHow { side?: 1 | -1; long?: number; up?: number }
/** a place on the ground in metres, and which way it faces there (as a Mover counts it: it grows as it turns to its right) */
export interface DogSpot { x: number; z: number; h: number }
/** how far open a mouth is that has a ball in it */
const BITE = 0.42;
const TAU = Math.PI * 2, cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); }, chop = (i: number) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
/** up quickly, and down slowly: a thing done once, `s` seconds after it began */
const pulse = (s: number, rise: number, fall: number) => s <= 0 ? 0 : s < rise ? sm(s / rise) : 1 - sm((s - rise) / fall);
/** held, once it has eased in, until it eases out */
const hold = (s: number, long: number, into: number, out: number) => sm(s / into) * sm((long - s) / out);
/** something to look at now and then: a new one every `beat` seconds, a quick turn of the head to it, and then the head is still. -1 to 1 */
const glances = (t: number, beat: number, seed: number) => { const i = Math.floor(t / beat), f = t - i * beat, at = (n: number) => { const v = chop(n * 3.7 + seed); return v < 0.3 ? 0 : (v - 0.65) * 2.6; }; return at(i - 1) + (at(i) - at(i - 1)) * sm(f / 0.32); };
/** two moves at once */
const with1 = (a: Pose | undefined, b: Pose): Pose => { const o: Pose = { ...a }; for (const k of Object.keys(b) as (keyof Pose)[]) o[k] = cl((o[k] ?? 0) + (b[k] ?? 0), -1, 1); return o; };

/** what the dog's body is doing, `u` of the way through `what`. `base` is what it was doing already (sat down, say, and then its head tips) and, in `go`, how much it is walking: nothing that needs all four feet on the ground begins before it has stopped */
export function doDog(who: DogId, what: DogDoing, u: number, t: number, base: Partial<Now> = {}, how: DogHow = {}): Partial<Now> {
  const st = who === 'stuart', long = how.long ?? DOG_LONG[what], quiet = !!base.still, once = what === 'shake' || what === 'sneeze' || what === 'bark', s = quiet ? once ? 0 : long / 2 : cl(u) * long, T = quiet ? 0 : t, side = how.side ?? 1, up = how.up ?? 0, stood = 1 - sm((base.go ?? 0) * 2.5), lying = Math.max(base.sit ?? 0, base.lie ?? 0, base.dip ?? 0);
  const o: Partial<Now> = { ...base }, add = (p: Pose) => { o.moves = with1(o.moves, p); }, look = (v: number) => { o.look = cl((o.look ?? 0) + v, -1.3, 1.3); }, nod = (v: number) => { o.nod = (o.nod ?? 0) + v; }, gape = (v: number) => { o.gape = Math.max(o.gape ?? 0, v); }, wag = (k: number, hz: number) => { if (!quiet && k > (o.wag?.k ?? 0)) o.wag = { k, p: (T * hz) % 1 + 1 }; }, foot = (i: number, y: number) => { const f = [0, 1, 2, 3].map(j => o.lift?.[j] ?? 0); f[i] += y * stood * (1 - lying); o.lift = f; };
  /** its eyes go up what it looks at, and its neck, and last its chin */
  const lookUp = (k: number) => { nod(0.55 * up * k); add({ raise: 0.75 * cl(up) * k }); }, pant = (k: number) => gape(quiet ? 0.2 * k : k * (0.3 + 0.07 * Math.sin(T * TAU * 3.1)));
  const had = base.ball === true;   // (he had it in his mouth already: his jaw stays where it is. Else he opens it first, and then he has it)
  if (what === 'stand') { const k = hold(s, long, 0.4, 0.4); look(k * 0.55 * glances(T, st ? 1.7 : 2.9, st ? 1 : 2)); lookUp(k); add({ ear: k * (0.2 + 0.3 * glances(T, 2.3, 5)), raise: st ? 0.25 * k : 0 }); if (!st) pant(k * 0.7); }
  else if (what === 'trot') { const k = hold(s, long, 0.3, 0.3); if (st) { add({ raise: 0.35 * k, flag: 0.15 * k, ear: 0.3 * k }); look(k * 0.3 * glances(T, 1.9, 3)); } else { pant(k * 0.9); add({ nod: 0.12 * k, ear: -0.15 * k }); look(k * 0.35 * glances(T, 2.7, 4)); } }
  else if (what === 'sit') { const into = st ? 0.75 : 1.05, k = Math.min(cl(s / into), cl((long - s) / into)) * stood, on = sm((s - into) / 0.4) * k; o.sit = Math.max(base.sit ?? 0, k); add({ raise: 0.2 * on, nod: -0.25 * Math.sin(Math.PI * cl(s / into)) }); look(on * 0.5 * glances(T, 2.4, st ? 6 : 7)); lookUp(on); if (st) add({ ear: 0.35 * on }); else pant(on); }
  else if (what === 'sniff') { const k = hold(s, long, 0.55, 0.45), on = sm((s - 0.4) / 0.4) * k, sn = on * (0.5 + 0.5 * Math.sin(T * TAU * (st ? 4.6 : 3.8))) * (0.25 + 0.75 * sm(Math.sin(T * 2.1) * 2 + 1)); o.bow = Math.max(base.bow ?? 0, k * (1 - 0.018 * sn)); look(0); add({ turn: on * 0.42 * Math.sin(T * (st ? 2.3 : 1.7) + 1) * side, nod: 0.12 * sn, ear: 0.35 * on, flag: (st ? 0.1 : 0.25) * on }); if (!st) wag(0.28 * on, 2.6); }   // (short breaths, and the nose goes from side to side along the scent)
  else if (what === 'back') { const k = hold(s, long, 0.28, 0.4); add({ turn: 0.9 * side * k, raise: 0.25 * k, ear: -0.35 * k, tail: 0.25 * side * k }); look(-0.62 * side * k); if (!st) { pant(k); wag(0.3 * k, 2.2); } }   // (are you coming?)
  else if (what === 'plant') { // he comes to a stop as if he had been there first: one front foot down, then the other, chest out; stares it in the face; and once, quickly, makes sure that somebody saw
    const k = hold(s, long, 0.3, 0.5), stamp = (a: number) => Math.sin(Math.PI * cl((s - a) / 0.22)) * stood, seen = pulse(s - long * 0.62, 0.2, 0.55) * k; foot(2, 0.075 * stamp(0.15)); foot(3, 0.075 * stamp(0.42)); add({ raise: 0.8 * k, puff: 0.6 * k, crouch: -0.6 * k, reach: 0.25 * k, flag: 0.45 * k, ear: 0.6 * k - 0.7 * seen, turn: 0.75 * side * seen }); look(-0.5 * side * seen); nod((0.12 + 0.6 * up) * k * (1 - seen)); o.alert = Math.max(base.alert ?? 0, 0.8 * k); }
  else if (what === 'point') { // he stops in the middle of a thought. One front foot comes up, everything else goes out along one line from nose to tail; and he is so sure of it that he trembles
    const k = hold(s, long, 0.32, 0.5) * stood, on = sm((s - 0.5) / 0.5) * k, tr = quiet ? 0 : on * Math.sin(T * TAU * 7.3), tr2 = quiet ? 0 : on * Math.sin(T * TAU * 5.9 + 1); add({ paw: side * k * (0.92 + 0.02 * tr), reach: 0.8 * k, nod: 0.2 * k, ear: 0.7 * k, flag: (st ? -0.5 : -0.28) * k + 0.05 * tr2, tail: 0.02 * tr, crouch: 0.12 * k }); o.nod = (o.nod ?? 0) + (0.3 * up + 0.008 * tr) * k; o.gape = 0; }
  else if (what === 'bow') { // (play with me.) Down on his elbows in one drop, a bounce, rump up and wagging; and up again in a spring
    const down = st ? 0.3 : 0.42, k = Math.min(cl(s / down), cl((long - s) / 0.34)) * stood, on = sm((s - down) / 0.2) * k, b = on * Math.abs(Math.sin(cl((s - down) / 1.1) * TAU)) * (1 - cl((s - down) / 1.1)); o.dip = Math.max(base.dip ?? 0, cl(k - 0.09 * b)); wag((st ? 0.6 : 0.9) * on, st ? 3.3 : 2.5); add({ raise: 0.5 * on, ear: 0.3 * on - 0.4 * b, turn: 0.35 * on * glances(T, 0.8, 9), flag: 0.35 * on }); gape(0.42 * on); }
  else if (what === 'lean') { // his whole side goes against a leg, slowly, and then his weight with it; his eyes half close
    const k = hold(s, long, 0.9, 0.6), on = sm((s - 0.8) / 0.8) * k; add({ lean: 0.95 * side * k, tip: 0.3 * side * on, turn: 0.22 * side * on, ear: -0.55 * k, raise: 0.18 * on }); nod(0.28 * on); o.lid = Math.max(base.lid ?? 0, on * (0.42 + 0.14 * Math.sin(T * 1.1))); if (!st) wag(0.22 * on, 1.7); }
  else if (what === 'shake') { const k = cl(s / long); o.shake = quiet ? 0 : k * stood; o.lid = Math.max(base.lid ?? 0, sm(s / 0.12) * sm((long - s) / 0.2)); add({ nod: 0.35 * Math.sin(Math.PI * k), ear: -0.2 * Math.sin(Math.PI * k), crouch: 0.2 * Math.sin(Math.PI * k) }); }
  else if (what === 'sneeze') { // a breath in, and in; and out, from the feet up. Stuart's lifts him off the ground; then he looks as if it had been somebody else
    const big = pulse(s - (st ? 0.42 : 0.5), 0.07, 0.4), draw = sm(s / 0.4) * (1 - sm((s - (st ? 0.42 : 0.5)) / 0.06)) * (0.7 + 0.3 * Math.sin(s * 22)), after = st ? pulse(s - 0.95, 0.12, 0.35) : 0; nod(0.42 * draw - 0.75 * big); add({ raise: 0.5 * draw, nod: 0.85 * big, crouch: 0.45 * big, ear: -0.8 * big, tip: 0.3 * after * side, flag: 0.3 * big }); gape(0.18 * draw + 0.7 * pulse(s - (st ? 0.44 : 0.52), 0.05, 0.14)); o.lid = Math.max(base.lid ?? 0, sm(draw * 1.3), big); if (st) { foot(2, 0.05 * Math.sin(Math.PI * cl((s - 0.42) / 0.16))); foot(3, 0.05 * Math.sin(Math.PI * cl((s - 0.42) / 0.16))); } }
  else if (what === 'wag') { const k = hold(s, long, 0.35, 0.4); wag((st ? 0.7 : 1) * k, st ? 3.4 : 2.3); add({ ear: -0.4 * k, nod: st ? 0 : 0.12 * k, raise: st ? 0.2 * k : 0 }); look(0.12 * k * (quiet ? 0 : Math.sin(T * TAU * (st ? 3.4 : 2.3) + 2))); if (!st) pant(k); }
  else if (what === 'lie') { const into = st ? 0.95 : 1.25, k = Math.min(cl(s / into), cl((long - s) / into)) * stood, on = sm((s - into) / 0.6) * sm((long - into - s) / 0.4); o.lie = Math.max(base.lie ?? 0, sm(k)); look(on * 0.5 * glances(T, 3.1, 8)); lookUp(on); if (!st) pant(on); else { add({ ear: 0.2 * on }); const doze = sm((s - into - 0.9) / 1.4) * sm((long - into - s) / 0.5); o.lid = Math.max(base.lid ?? 0, doze * (quiet ? 0.5 : 0.5 + 0.1 * Math.sin(T * 0.9))); nod(0.1 * doze); } }   // (an old gentleman in the sun: his eyes go half shut)
  else if (what === 'tilt') { // the head goes over to one side, and then, if that did not help, to the other
    const k = hold(s, long, 0.22, 0.3), over = 1 - 2 * sm((s - long * 0.52) / 0.24); add({ tip: 0.95 * side * over * k, turn: 0.1 * side * over * k, ear: 0.6 * k, raise: 0.2 * k }); lookUp(k); o.gape = (o.gape ?? 0) * (1 - k); }
  else if (what === 'bark') { const b = pulse(s - 0.24, 0.06, 0.3), draw = sm(s / 0.22) * (1 - sm((s - 0.24) / 0.05)); gape(0.85 * pulse(s - 0.22, 0.06, 0.16)); nod(0.3 * b - 0.12 * draw); add({ raise: 0.75 * b, reach: 0.4 * b - 0.25 * draw, crouch: 0.3 * draw - 0.35 * b, puff: 0.6 * draw, ear: 0.4 * draw - 0.5 * b, flag: 0.3 * b }); if (st) for (const i of [2, 3]) foot(i, 0.035 * Math.sin(Math.PI * cl((s - 0.25) / 0.17))); }
  else if (what === 'wait') { // somebody small holds something out. He knows, and keeps still: ears back, mouth shut, his eyes on the face and not on the hand
    const k = hold(s, long, 0.5, 0.5); o.gape = (o.gape ?? 0) * (1 - k); add({ ear: -0.6 * k, raise: 0.1 * k, nod: 0.1 * k, crouch: 0.08 * k, flag: (st ? -0.1 : -0.3) * k }); lookUp(k); nod(0.12 * k); wag((st ? 0.3 : 0.2) * k, st ? 3 : 1.6); }
  else if (what === 'carry') { // his ball, and his head high, so that everybody sees that he has it. (He may do it as he goes)
    const k = hold(s, long, 0.3, 0.3), g = had ? 1 : hold(s, long, 0.2, 0.2); o.gape = BITE * g; o.ball = g > 0.8 ? true : undefined; add({ raise: 0.4 * k, ear: 0.15 * k, flag: 0.2 * k }); look(k * 0.35 * glances(T, 2.6, 4)); wag(0.5 * k * stood, 2.3); }
  else if (what === 'give') { // down goes his nose, he opens his mouth, and the ball lies at your feet. Up again, one look at it, one look at you: well?
    const go = long * LETS_GO, at = quiet ? long * 0.7 : s, down = sm((at - 0.1) / (go - 0.25)) * (1 - sm((at - go - 0.12) / 0.7)), has = at < go, after = sm((at - go - 0.5) / 0.5) * sm((long - at) / 0.4); o.bow = Math.max(base.bow ?? 0, 0.93 * down * stood); const g = had ? 1 : sm(at / 0.2); o.ball = has ? g > 0.8 ? true : undefined : BALL_AT; o.gape = has ? BITE * g : Math.max(BITE * (1 - sm((at - go) / 0.5)), 0.3 * after); add({ ear: 0.35 * after, crouch: 0.25 * down, raise: 0.3 * after }); lookUp(after); nod(-0.5 * pulse(at - go - 0.9, 0.2, 0.35)); wag(0.95 * after, 2.6); }
  return o; }

/** where it wants to stand for it. `at` is what it is about: a leg to lean on, a nose to look up at, a smell on the ground, the friend it asks to play; `h` which way that faces, `r` how thick or how wide it is, all in metres. `side`: which side of that it comes to (+ its right) */
export function dogSpot(who: DogId, what: DogDoing, at: DogSpot & { r?: number }, side: 1 | -1 = 1): DogSpot { const D = DOG_SIZE[who], r = at.r ?? 0, c = Math.cos(at.h), s = Math.sin(at.h), put = (ahead: number, out: number, h: number): DogSpot => ({ x: at.x + c * ahead - s * out, z: at.z + s * ahead + c * out, h });
  if (what === 'lean') return put(-D.front * 0.42, side * (r + D.wide * 0.62), at.h);   // (alongside, its shoulder against the leg: lean with `side: -side`)
  if (what === 'plant') return put(r + D.front + 0.3, side * 0.06, at.h + Math.PI);
  if (what === 'point') return put(r + D.front + 1.5, side * 0.7, at.h + Math.PI + side * Math.atan2(0.7, r + D.front + 1.5));
  if (what === 'bow' || what === 'bark' || what === 'tilt' || what === 'wait' || what === 'give') return put(r + D.front + 0.45, side * 0.15, at.h + Math.PI);
  if (what === 'sniff') return { x: at.x - Math.cos(at.h) * (r + D.front * 0.94), z: at.z - Math.sin(at.h) * (r + D.front * 0.94), h: at.h };   // (its nose is on the place itself, coming the way `h` points)
  return { x: at.x, z: at.z, h: at.h }; }
