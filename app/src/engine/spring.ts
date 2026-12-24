// The springs that make a thing feel as if it had weight. One rule for the whole engine, so that a jowl, a tail and the camera all belong to one world (docs/BRAND-BOOK.md, 5: Movement).
/** how much slower than a child something moves: the square root of how much higher its hips are (a leg swings as a pendulum does) */
export const slow = (hipM: number) => Math.sqrt(Math.max(0.05, hipM) / 0.65);
/** how each part follows: damping (1 arrives without a bump, less swings past), and its start: below 0 it first gathers itself the wrong way */
export const FEEL = { body: [0.7, -0.4], neck: [0.6, -0.2], head: [0.75, 0], tail: [0.45, 0], loose: [0.35, 0], eye: [1, 1], camera: [1, 0] } as const;
export type Part = keyof typeof FEEL;

/** follows a number that changes. Stepped at a fixed 1/60 of a second whatever the screen does, so the same history gives the same place */
export class Spring {
  y: number; v = 0; private px: number; private left = 0; private k1: number; private k2: number; private k3: number;
  constructor(x: number, part: Part, k = 1, hz = 1.6 / k) { const [z, r] = FEEL[part], w = 2 * Math.PI * hz; this.y = this.px = x; this.k1 = z / (Math.PI * hz); this.k2 = 1 / (w * w); this.k3 = r * z / w; }
  /** where it is after `dt` more seconds of wanting to be at x */
  to(x: number, dt: number): number { if (!(dt > 0)) return this.y; const h = 1 / 60; this.left = Math.min(0.5, this.left + dt); const n = Math.floor(this.left / h + 1e-6); this.left -= n * h; if (!n) return this.y; const xd = (x - this.px) / (n * h); for (let i = 0; i < n; i++) { this.px += xd * h; const k2 = Math.max(this.k2, h * h / 2 + h * this.k1 / 2, h * this.k1); this.y += h * this.v; this.v += h * (this.px + this.k3 * xd - this.y - this.k1 * this.v) / k2; } this.px = x; return this.y; }
  set(x: number) { this.y = this.px = x; this.v = this.left = 0; return this; }
}
/** the same, worked out at once for one step from 0 to 1 that began `t` seconds ago: for gestures, which must be the same however they are reached */
export function settle(t: number, part: Part, k = 1, hz = 1.6 / k): number { if (t <= 0) return 0; const [z] = FEEL[part], w = 2 * Math.PI * hz; if (z >= 0.999) return 1 - Math.exp(-w * t) * (1 + w * t); const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); }
/** seconds after the eye that each part of a body begins: eye, head, neck, chest, hips, tail */
export const ORDER = ['eye', 'head', 'neck', 'chest', 'hips', 'tail'] as const;
export const after = (part: typeof ORDER[number], k: number) => ORDER.indexOf(part) * 0.06 * k;
