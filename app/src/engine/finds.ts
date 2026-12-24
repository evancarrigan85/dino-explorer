// Small real things that lie about in a place (docs/ENGINE.md, "Something to do"). “Some more tangible game elements too.” (Evan, 24 Dec 2026) Somebody left this here today; somebody found it 66 million years later.
// Each is at its true size, on the ground, where the camera's walk comes close to it, and nothing points at it. Tap it and you crouch down to it. What it is to the animals this morning is imagined; what the real one told us
// is a decision in the place's brief, with its paper (content/briefs, `discovery`), and `from` names it.
//   To add one to a place, in its `finds`:
//     { id: 'tooth', kind: 'tooth', from: 'tail-2013', at: [3, 24.3], turn: 0.6, size: 0.09,
//       what: 'A tooth that fell out', today: 'Somebody lost this while eating …', clue: 'Something pale, where the small ones dig.' }
//   and a bare spot of ground for it (land.ts, `bare`). `node app/scripts/place.mjs <id>` says whether anybody walking by would ever see it.
import type { Eye, Sec } from './types';
import type { Layer } from './stage';
import type { Thing } from './touch';
import { glide } from './fern';
import { onPage } from './stage';
import { findPainter, glintPainter, KINDS, type FindKind } from './findpaint';

export interface Find { id: string; kind: FindKind; /** which decision of the brief tells what the real one was */ from: string; at: [x: number, z: number]; /** which way it lies (radians), and how long it is (metres) */ turn: number; size: number;
  /** what it is, in a line; what it is doing here this morning; and, for whoever has not found it yet, where to look */
  what: string; today: string; clue: string;
  /** seconds of the round between which it lies there (over the end of the round, if the second is less). Always, if not given */ when?: [from: Sec, to: Sec] }
const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, soft = (u: number) => { const x = cl(u); return x * x * x * (x * (x * 6 - 15) + 10); };
export const lies = (f: Find, t: Sec, round: Sec) => { if (!f.when) return true; const u = ((t % round) + round) % round, [a, b] = f.when; return a < b ? u >= a && u < b : u >= a || u < b; };
interface Seen { f: Find; at: Sec; until: Sec; from: Eye; way: number; near: boolean }

/** the finds of a place: which lie there, where they are on the land, and the eye when it goes down to one */
export class Finds { private looks: Seen[] = []; readonly layers: Layer[];
  constructor(readonly all: readonly Find[], readonly round: Sec, private readonly ground: (x: number, z: number) => number, wet: (t: Sec) => { rain: number; full: number }) { const here = (t: Sec) => this.all.filter(f => lies(f, t, this.round)); this.layers = all.length ? [findPainter(here, wet), glintPainter(here)] : []; }
  private last(t: Sec) { let q: Seen | null = null; for (const s of this.looks) if (s.at <= t) q = s; return q; }
  /** the one that is being looked at just now */
  now(t: Sec): Find | null { const q = this.last(t); return q && q.near && t < q.until ? q.f : null; }
  /** go down to one (`near`), or only to where it lies about, and leave the finding to them */
  look(id: string, t: Sec, eye: Eye, near = true, still = false) { const f = this.all.find(q => q.id === id); if (!f) return; this.looks = this.looks.filter(q => q.at < t).slice(-3).map(q => q.until > t ? { ...q, until: t } : q); const way = Math.atan2(eye.at[2] - f.at[1], eye.at[0] - f.at[0]); this.looks.push({ f, at: t, until: near || still ? Infinity : t + 14, from: eye, way: near ? way : Math.PI / 2 + 0.35 * Math.sin(f.at[0]), near }); }
  /** is the camera down with one, or on its way to where one lies? */
  on(t: Sec) { const q = this.last(t); return !!q && t < q.until; }
  /** those that can be seen in the picture, with nobody standing in front: where on it, and how wide and how high each looks (shares of its height) */
  seen(e: Eye, aspect: number, t: Sec, who: readonly Thing[] = []): { f: Find; at: [number, number, number]; wide: number; high: number }[] { const out: ReturnType<Finds['seen']> = []; for (const f of this.all) { if (!lies(f, t, this.round)) continue; const at = onPage(e, aspect, [f.at[0], this.ground(f.at[0], f.at[1]) + 0.03, f.at[1]]); if (!at || at[0] < 0 || at[0] > 1 || at[1] < 0 || at[1] > 1) continue; const dx = f.at[0] - e.at[0], dz = f.at[1] - e.at[2], D = dx * dx + dz * dz, wide = f.size / (2 * Math.tan(e.fov / 2) * at[2]), high = wide * KINDS[f.kind].wide * Math.sin(Math.atan2(e.at[1] - this.ground(f.at[0], f.at[1]), Math.sqrt(D))); if (wide < 0.008 || high < 0.002) continue; if (who.some(o => { const h = o.h ?? 0; return [-0.3, 0, 0.3].some(k => { const x = o.x + Math.cos(h) * o.len * k - e.at[0], z = o.z + Math.sin(h) * o.len * k - e.at[2], u = (x * dx + z * dz) / D; return u > 0.05 && u < 1.1 && Math.hypot(x - dx * u, z - dz * u) < 0.13 * o.len; }); })) continue; out.push({ f, at, wide, high }); } return out; }
  leave(t: Sec) { const q = this.last(t); if (q && q.until > t) q.until = t; }
  /** how much of the camera it has, 0 to 1 */
  mine(t: Sec, still = false) { const q = this.last(t); if (!q) return 0; if (still) return t < q.until ? 1 : 0; const far = Math.hypot(q.from.at[0] - q.f.at[0], q.from.at[2] - q.f.at[1]), a = soft((t - q.at) / (1.5 + 0.1 * far)), b = q.until < Infinity ? 1 - soft((t - q.until) / (3 + 0.05 * far)) : 1; return Math.min(a, 1) * b; }
  /** the eye: down by it, or standing a few steps off. `foot`: how much of the picture a card covers */
  eye(t: Sec, e: Eye, aspect: number, foot: number, still = false, turn: { yaw: number; pitch: number; near: number } | null = null): Eye { const q = this.last(t); if (!q) return e; const w = this.mine(t, still); if (w <= 0) return e; const { f } = q, k = KINDS[f.kind], fov = 1.0, tx = Math.tan(fov / 2) * Math.min(1, aspect), far = (q.near ? Math.max(0.52, f.size * k.room / tx) : 4.4) * (turn?.near ?? 1), a = q.way + 0.03 * Math.sin(t * 0.31) + (turn?.yaw ?? 0), down = cl((q.near ? k.down : 0.24) + (turn?.pitch ?? 0), 0.16, 1.25), y = this.ground(f.at[0], f.at[1]) + 0.02, ox = q.near ? 0 : 0.7, at: Eye['at'] = [f.at[0] + Math.cos(a) * far * Math.cos(down), y + far * Math.sin(down) * (1 + 0.012 * Math.sin(t * 0.52)), f.at[1] + Math.sin(a) * far * Math.cos(down)]; at[1] = Math.max(at[1], this.ground(at[0], at[2]) + 0.3);
    // (it stands above the card, and a little off the middle when it is still to be found)
    const drop = far * Math.tan(fov / 2) * foot, to: Eye['to'] = [f.at[0] - Math.sin(a) * ox + Math.cos(a) * drop * Math.sin(down), y - drop * Math.cos(down), f.at[1] + Math.cos(a) * ox + Math.sin(a) * drop * Math.sin(down)], own: Eye = { at, to, fov }; const s = still ? 1 : soft((t - q.until) / 1.6); return glide(s <= 0 ? q.from : s >= 1 ? e : glide(q.from, e, s, this.ground, 0.28), own, w, this.ground, 0.28); }
}
