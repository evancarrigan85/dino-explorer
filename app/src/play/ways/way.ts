// How somebody who is not you decides what to do (docs/VISIT.md, “Everybody has a thumb”). Each has a few rules, looked at ten times a second in no order but how much each is wanted now; the one wanted most is kept for most of a second at
// least. A rule never moves a body: it hands over what a thumb would, a place to go to and a pace, and perhaps a trick. So whoever you change into goes on by the very same steps.
import type { One, Trick } from '../../creatures/troop';
import type { Doing as DogDoes } from '../../creatures/party';
import type { V3 } from '../../creatures/body/sculpt';
import { hash } from '../../engine/hash';
import type { Beast } from '../beast';
import type { At, Glade } from '../glade';
import type { Stir } from '../stir';
import { cl } from '../walk';
/** what one of them can see and know */
export interface Sees { t: number; me: One; you: One; kids: One[]; dog: One | null; all: One[]; beast: Beast; glade: Glade; /** where you were, so many seconds ago */ path(ago: number): At; /** how long ago you called; how long you have stood still */ called: number; still: number; stirs: readonly Stir[]; /** to whom you hold out your hand */ hand: '' | 'animal' | 'dog'; /** what this one keeps in mind, by itself; and for how long it has followed the rule it follows */ mem: Record<string, number>; since: number }
export interface Deed { to?: At; /** near enough, metres */ near?: number; /** metres a second; if not said, by how far it is */ v?: number; face?: At | null; low?: boolean; trick?: Trick; at?: V3; copy?: boolean; gaze?: V3 | null; doing?: DogDoes; side?: 1 | -1; /** which fern it pulls up */ fern?: [number, number, number]; /** it lets go of what it holds */ drop?: boolean }
export interface Rule { name: string; /** 0: not at all; 1: nothing else matters */ when(v: Sees): number; do(v: Sees): Deed; because: string; /** whose doing that was: yours, if it does not say; the animal's; or its own nature's */ of?: 'animal' | 'self' }
export const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), eyes = (o: One): V3 => [o.x, o.y + o.L * (o.dog ? 0.8 : 0.9) * (o.low ? 0.65 : 1), o.z], face = (b: Beast): V3 => b.head, from = (v: Sees, o: { x: number; z: number }) => v.glade.by(o.x, o.z);
/** a place `r` from somebody, the way (x, z) lies from them */
export const beside = (o: { x: number; z: number }, x: number, z: number, r: number): At => { const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz) || 1; return [o.x + dx / l * r, o.z + dz / l * r]; };
export const own = (v: Sees, k: number) => hash(Math.round(v.me.seed * 10), k, 17);
/** everybody makes way for whoever you are, and for the animal; and everybody comes when they are called */
export const ALL: Rule[] = [
  { name: 'makes way', because: 'you are coming through', when: v => { const { me, you } = v, dx = me.x - you.x, dz = me.z - you.z, d = Math.hypot(dx, dz), on = dx * Math.cos(you.h) + dz * Math.sin(you.h); return you.v > 0.3 && d < (me.dog ? 0.5 : 0.95) && on > 0.35 * d ? 0.96 : 0; }, do: v => { const { me, you } = v, c = Math.cos(you.h), s = Math.sin(you.h), side = -(me.x - you.x) * s + (me.z - you.z) * c >= 0 ? 1 : -1; return { to: [me.x - s * side * 0.8 + c * 0.2, me.z + c * side * 0.8 + s * 0.2], gaze: eyes(you), face: [you.x, you.z] }; } },
  { name: 'steps back', because: 'the animal wants to pass', of: 'animal', when: v => { const { me, beast: B } = v, hers = B.blocked === me.id || B.tight === me.id || from(v, me) < 0.35 && B.v > 0.05; if (hers) v.mem.room = v.t + 2.6; else if (v.mem.room && !B.bound) v.mem.room = 0; return hers || v.mem.room > v.t ? 0.94 : 0; }, do: v => { const { me, beast: B } = v, g = B.bound ?? [B.x + Math.cos(B.h) * 6, B.z + Math.sin(B.h) * 6], h = Math.atan2(g[1] - B.z, g[0] - B.x), c = Math.cos(h), s = Math.sin(h), dx = me.x - B.x, dz = me.z - B.z, on = dx * c + dz * s, off = -dx * s + dz * c, w = B.wide1 + 1.15 + (me.dog ? 0 : 0.2);
    /* (out of its way, to the side that it does not sweep over as it turns, and not on before it) */ if (!v.mem.room || !v.mem.aside || v.mem.room - v.t > 2.55 && v.t - (v.mem.chose ?? -9) > 1.5) { v.mem.chose = v.t; let best = -1e9; for (const q of [-1, 1]) { const p = v.glade.out(B.x + c * on - s * q * w, B.z + s * on + c * q * w, 0.5), clear = Math.abs(-(p[0] - B.x) * s + (p[1] - B.z) * c), k = Math.min(clear, w) * 2 - Math.hypot(p[0] - me.x, p[1] - me.z) * 0.6 - (q * Math.sin(h - B.h) < 0 ? 0.8 : 0); if (k > best) { best = k; v.mem.aside = q; } } } const q = v.mem.aside;
    return { to: off * q > w && B.blocked !== me.id && B.tight !== me.id ? [me.x, me.z] : v.glade.out(B.x + c * on - s * q * Math.max(w, off * q + 0.6), B.z + s * on + c * q * Math.max(w, off * q + 0.6), 0.5), v: me.dog ? 2.2 : 1.6, gaze: face(B), face: [B.x, B.z] }; } }];
/** did somebody do this, a moment ago? (whose doings: the animal's, or anybody's but one's own) */
export const lately = (v: Sees, what: string | RegExp, secs: number, who?: string) => { for (let i = v.stirs.length - 1; i >= 0; i--) { const s = v.stirs[i]; if (v.t - s.t > secs) return null; if (s.who !== v.me.id && (!who || s.who === who) && (typeof what === 'string' ? s.what === what : what.test(s.what))) return s; } return null; };
/** a place round you for each, so that they do not all want the same one */
export const round = (v: Sees, r: number): At => { const i = v.all.filter(o => o !== v.you).indexOf(v.me), a = v.you.h + [2.3, -2.3, 0.9, -0.9][cl(i, 0, 3)]; return [v.you.x + Math.cos(a) * r, v.you.z + Math.sin(a) * r]; };
