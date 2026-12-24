// The springs that make a thing feel as if it had weight. One rule for the whole engine, so that a jowl, a tail and the camera all belong to one world (docs/BRAND-BOOK.md, 5: Movement).
/** how much slower than a child something moves: the square root of how much higher its hips are (a leg swings as a pendulum does) */
export const slow = (hipM: number) => Math.sqrt(Math.max(0.05, hipM) / 0.65);
/** how each part follows: damping (1 arrives without a bump, less swings past), and its start: below 0 it first gathers itself the wrong way */
export const FEEL = { body: [0.7, -0.4], neck: [0.6, -0.2], head: [0.75, 0], tail: [0.45, 0], loose: [0.35, 0], eye: [1, 1], camera: [1, 0] } as const;
export type Part = keyof typeof FEEL;

/** follows a number that changes. Worked out exactly for a number that moves evenly from one call to the next, not in little pushes: so many short steps and a few long ones come to the same
 *  place, whatever the screen does, and the same history always gives the same place */
export class Spring {
  y: number; v = 0; private px: number; private w: number; private z: number; private lead: number; private d = -1; private c = 0; private s = 0; private f = 0;
  constructor(x: number, part: Part, k = 1, hz = 1.6 / k) { const [z, r] = FEEL[part]; this.y = this.px = x; this.z = z; this.w = 2 * Math.PI * hz; this.lead = (r * z - 2 * z) / this.w; }
  /** where it is after `dt` more seconds of wanting to be at x */
  to(x: number, dt: number): number { if (!(dt > 0)) return this.y; const { w, z } = this, q = z * w, o = w * Math.sqrt(Math.max(0, 1 - z * z)), m = (x - this.px) / dt; if (dt !== this.d) { this.d = dt; this.f = Math.exp(-q * dt); this.c = z < 0.999 ? Math.cos(o * dt) : 1; this.s = z < 0.999 ? Math.sin(o * dt) / o : dt; }
    // (far enough on it runs beside what it follows, `lead` seconds behind it: what is left over from that rings and dies away)
    const e = this.y - this.px - this.lead * m, u = this.v - m; this.y = x + this.lead * m + this.f * (e * this.c + (u + q * e) * this.s); this.v = m + this.f * (u * this.c - (q * u + w * w * e) * this.s); this.px = x; return this.y; }
  /** put it down at x, still; or already moving evenly, `m` a second, as if it had followed that for ever */
  set(x: number, m = 0) { this.px = x; this.y = x + this.lead * m; this.v = m; return this; }
}
/** the same, worked out at once for one step from 0 to 1 that began `t` seconds ago: for gestures, which must be the same however they are reached */
export function settle(t: number, part: Part, k = 1, hz = 1.6 / k): number { if (t <= 0) return 0; const [z] = FEEL[part], w = 2 * Math.PI * hz; if (z >= 0.999) return 1 - Math.exp(-w * t) * (1 + w * t); const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); }
/** seconds after the eye that each part of a body begins: eye, head, neck, chest, hips, tail */
export const ORDER = ['eye', 'head', 'neck', 'chest', 'hips', 'tail'] as const;
export const after = (part: typeof ORDER[number], k: number) => ORDER.indexOf(part) * 0.06 * k;
