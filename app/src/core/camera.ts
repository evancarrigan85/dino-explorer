// From the scene's plan to the board, and from the board to the page (types.ts). Nothing here draws. Kept apart from the page so that a check can hold it to what a tap reckons (diorama/draw.ts toScreen).
import type { View } from '../diorama/draw';
import type { Eye, P3 } from './types';

/** how far up the page a metre of height is seen, against a metre along the ground (diorama/figures.ts UP) */
export const UP = 0.8;
/** How a body is set on the board. It is made with its own length, height and width; on the page a walker is seen with a little less of its depth than the ground has, and one that swims or flies from nearly overhead. So it is squeezed
 *  a little as it is put down: `flat` its depth, `up` its height. After that it is a solid thing like any other, and what is in front of what comes right by itself */
export const WALKS = { flat: 0.75, up: 1 }, SWIMS = { flat: 1, up: 0.375 };
/** which way a body must be turned before it is squeezed, for it to face `h` along the board after */
export const turned = (h: number, flat: number) => Math.atan2(Math.sin(h) / flat, Math.cos(h));

export const onBoard = (rot: number) => { const c = Math.cos(rot), s = Math.sin(rot); return (x: number, y: number): [number, number] => [x * c + y * s, x * s - y * c]; };
export const offBoard = onBoard;   // (it is its own way back: a turn and a mirror)

const TALL = 34, LOW = 4;   // (how far above and below the water anything can be: which rows can still reach into the page)
/** `W`, `H`: the canvas in pixels */
export function eyeOf(v: View, W: number, H: number, was?: Eye): Eye { const [x, y] = onBoard(v.rot)(v.cx, v.cy), wide = v.w / v.ppm, high = v.h / v.ppm, box: Eye['box'] = [x - wide / 2, y - high / 2, x + wide / 2, y + high / 2], far = box[1] - UP * LOW;
  return { w: v.w, h: v.h, W, H, ppm: v.ppm, px: v.ppm * W / v.w, x, y, box, deep: [far, box[3] + UP * TALL - far], moved: !was || was.x !== x || was.y !== y || was.ppm !== v.ppm || was.W !== W || was.H !== H }; }
/** where a point of the board is seen, in points of the page */
export const seenAt = (e: Eye, [X, Y, Z]: P3): [number, number] => [(X - e.box[0]) * e.ppm, (Y - UP * Z - e.box[1]) * e.ppm];
/** is anything within `r` metres of this point in the picture? */
export const within = (e: Eye, X: number, Y: number, Z: number, r: number) => { const y = Y - UP * Z; return X > e.box[0] - r && X < e.box[2] + r && y > e.box[1] - r && y < e.box[3] + r; };
