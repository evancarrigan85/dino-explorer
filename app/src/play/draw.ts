// Draw what you see (docs/GAMES.md, docs/VISIT.md “Draw what you see”): you sit down small, one of them does something you have not drawn yet, and the big button is a pencil for as long as it does it. This says what there is to draw: read off the body as it is
// painted at that moment, so that no page ever says “drinking” under one that is not.
import type { Now } from '../creatures/body/pose';
export type Moment = 'drink' | 'eat' | 'rest' | 'look' | 'young' | 'walk';
/** the rarest first: that is what one is offered when there are two at once */
export const MOMENTS: Moment[] = ['drink', 'eat', 'rest', 'look', 'young', 'walk'];
/** how one says it: “the Triceratops, drinking” */
export const DOES: Record<Moment, string> = { drink: 'drinking', eat: 'eating', rest: 'lying down', look: 'with its head up', young: 'with a young one', walk: 'walking' };
/** content/play, `draw`: whom one can draw in a place, and doing what */
export interface Draws { band: string; name: string; does: Moment[] }
/** what its body does, plain enough to be seen: `v`, how fast it goes, metres a second; `kid`, one of its young is close by it; `was`, what it is on the button for already: that holds till it has plainly stopped */
export const shows = (n: Partial<Now>, v: number, kid: boolean, was: Moment | '' = ''): Moment[] => { const L: Moment[] = [], is = (m: Moment, x: number | undefined, from: number) => v < (was === m ? 0.3 : 0.15) && (x ?? 0) > (was === m ? 0.35 : from) && L.push(m); if (!is('drink', n.drink, 0.6)) is('eat', n.feed, 0.6); is('rest', n.lie, 0.7); if (!L.length) is('look', n.alert, 0.6); if (kid) L.push('young'); if (v > (was === 'walk' ? 0.12 : 0.4)) L.push('walk'); return L; };
/** a part of the picture, in shares of its width and height: left, top, right, bottom */
export type Box = [number, number, number, number];
/** somebody’s skin on the picture: across and down in shares of it, and which three corners make a piece of it */
export interface Skins { at: [number, number][]; tri: number[] }
/** one that could be drawn now */
export interface Sight { band: string; name: string; does: Moment; /** and the young one beside it */ ids: string[]; id: string; box: Box; key: string }
export const keyOf = (band: string, does: Moment) => band + ':' + does;
/** the piece of the picture that goes on the page: round whoever it is, with room about them, four wide for three high, and never past the edge (`aspect`: how wide the picture is for its height) */
export const crop = ([a, b, c, d]: Box, aspect: number): Box => { let w = Math.max((c - a) * 1.16 * aspect, (d - b) * 1.3 * 4 / 3, 0.2), h; w = Math.min(w, aspect, 4 / 3 * 0.9); h = w * 0.75; const x = Math.min(aspect - w, Math.max(0, (a + c) / 2 * aspect - w / 2)), y = Math.min(1 - h, Math.max(0, (b + d) / 2 - h / 2)); return [x / aspect, y, (x + w) / aspect, y + h]; };
