// The painted land, cut into squares (bake-land.*, index.ts). The land never turns under the eye, so its picture is kept as it is SEEN, at (X, Y − UP·Z): a point of the ground has one place in it, a bank's face is as finely painted as the flat, and
// what is hidden is not there at all. The squares lie so that a telephone's opening picture falls into three of them. No page in it: the baking and its check use it too.
/** metres to a square; pixels to a metre at its finest; how many squares wide and high the window is that the chip holds; pixels to a metre of the picture of the whole land */
export const TILE = 32, FINE = 16, WINDOW = [5, 7] as const, BASE = 2, WET = 4;
/** heights in the fourth channel of the map of the water: metres at 0, and how many there are to the whole range */
export const LOWEST = -1.7, RANGE = 2.55;
export interface Tiles { /** where square 0, 0 begins, as seen */ x: number; y: number; /** the squares there are: first and last, across and down */ i: [number, number]; j: [number, number]; /** the picture of the whole: left, top, wide, high */ base: [number, number, number, number] }
export function tilesOf(open: [number, number], reach: [number, number, number, number]): Tiles { const x = open[0] - TILE / 2, y = open[1] - TILE * 1.5, E = 0.02, M = 8, l = Math.floor((reach[0] - M) / 8) * 8, t = Math.floor((reach[1] - M) / 8) * 8; return { x, y, i: [Math.floor((reach[0] - x) / TILE + E), Math.ceil((reach[2] - x) / TILE - E) - 1], j: [Math.floor((reach[1] - y) / TILE + E), Math.ceil((reach[3] - y) / TILE - E) - 1], base: [l, t, Math.ceil((reach[2] + M) / 8) * 8 - l, Math.ceil((reach[3] + M) / 8) * 8 - t] }; }
/** The core's sun stands lower than the scene's file says for the old way of drawing (that light is imagined there too): long shadows tell the size of things. Which way they fall stays */
export const LONG = 1.6;
export const castOf = ([u, v]: [number, number]): [number, number] => [u * LONG, v * LONG];
/** how far a crown's card reaches to each side, for a crown whose half width is 1: a broad one, a conifer's */
export const CARD = [1.42, 2.15] as const;
