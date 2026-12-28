// What the visit leaves on its ground (docs/VISIT.md): where something very heavy has trodden, what grew there lies flat, the way it went; and where somebody has eaten, it is short. It is one small map, a quarter of a metre to a place, which the
// stage lays over the land (engine/stage.ts: Worn; land/paint.ts bends the ferns by it and wears the green away). Nothing is ever put back: the way through the ferns that you made together stays till you leave.
import type { Worn } from '../engine/stage';
import type { At } from './glade';
import { cl } from './walk';
export class Floor implements Worn { readonly x: number; readonly z: number; readonly step = 0.25; readonly n: number; readonly m: number; readonly px: Uint8Array; k = 0;
  constructor(readonly X0: number, private wide: At, private deep: At) { this.x = X0 + wide[0]; this.z = deep[0]; this.n = Math.ceil((wide[1] - wide[0]) / this.step) + 1; this.m = Math.ceil((deep[1] - deep[0]) / this.step) + 1; this.px = new Uint8Array(this.n * this.m * 4); for (let i = 0; i < this.px.length; i += 4) this.px[i + 2] = this.px[i + 3] = 128; }
  private each(x: number, z: number, r: number, f: (i: number, near: number) => void) { const s = this.step, a = (x - this.wide[0]) / s, b = (z - this.deep[0]) / s, R = r / s + 0.5; for (let j = Math.max(0, Math.ceil(b - R)); j <= Math.min(this.m - 1, b + R); j++) for (let i = Math.max(0, Math.ceil(a - R)); i <= Math.min(this.n - 1, a + R); i++) { const l = Math.hypot(i - a, j - b) / R; if (l < 1) f((j * this.n + i) * 4, cl((1 - l) * 2)); } }
  /** a foot `r` wide comes down at (x, z), on its way towards h */
  tread(x: number, z: number, h: number, r: number, much = 1) { const P = this.px, c = Math.round(128 + 120 * Math.cos(h)), s = Math.round(128 + 120 * Math.sin(h)); let any = false; this.each(x, z, r, (i, near) => { const v = Math.min(255, P[i] + Math.round(255 * much * near)); if (v === P[i]) return; P[i] = v; P[i + 2] = c; P[i + 3] = s; any = true; }); if (any) this.k++; }
  /** something here is eaten, or pulled up */
  eat(x: number, z: number, r: number, much: number) { const P = this.px; let any = false; this.each(x, z, r, (i, near) => { const v = Math.max(P[i + 1], Math.min(Math.round(250 * near), P[i + 1] + Math.ceil(255 * much))); if (v !== P[i + 1]) { P[i + 1] = v; any = true; } }); if (any) this.k++; }
  private at(x: number, z: number, c: number) { const i = Math.round((x - this.wide[0]) / this.step), j = Math.round((z - this.deep[0]) / this.step); return i < 0 || j < 0 || i >= this.n || j >= this.m ? 0 : this.px[(j * this.n + i) * 4 + c] / 255; }
  /** 0 to 1: how much of what grew here is gone; how trodden it is */
  eaten(x: number, z: number) { return this.at(x, z, 1); } trodden(x: number, z: number) { return this.at(x, z, 0); }
}
