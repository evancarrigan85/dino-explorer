// A place, put on (docs/ENGINE.md): its land, its elements, everybody in it with a body that walks, and the camera, all of them asked for one moment and handed to the stage. The page (Living.tsx) and the tool that takes
// pictures of a place (scripts/place.mjs) both use this, so what is looked at is what is shown.
import { stage, type Being, type Layer, type Scene } from './stage';
import { direct } from './director';
import { elements, type LandElements } from './elements';
import { Troupe, type One, type Place } from './troupe';
import { slow } from './spring';
import { waysOf } from './regard';
import type { Event, Eye, Mood, Sec } from './types';
import type { Thing } from './touch';
import type { Heard } from './voice';
import { ALL, reach, type Sheet } from '../creatures';
import { SWIMMERS } from '../creatures/swimmers';
import { BODIES } from '../creatures/body/plans';
import { Mover } from '../creatures/body/mover';
import type { Now } from '../creatures/body/pose';
import type { Ask } from '../creatures/body/paint';
import { COUNTRIES, type Air } from '../land/world';

const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, OTHERS = new Map(((SWIMMERS || []) as Sheet[]).map(s => [s.id, s]));
export const sheetFor = (id: string): Sheet => { const s = ALL.get(id) || OTHERS.get(id); if (!s) throw Error('no body called ' + id); return s; };
/** how high its hips are and how tall it stands, metres, for a body so long */
export const hipOf = (id: string, len: number) => BODIES[id] ? BODIES[id].hind.at[1] * len : 0.16 * len;
const tallOf = (o: One) => reach(sheetFor(o.band.sheet)).up * o.len;
/** a reader's own look round: how far they have dragged the picture round it (radians) and up, and how much nearer they have come (1: as the camera has it) */
export interface Look { yaw: number; pitch: number; near: number; /** how much of the picture’s foot is covered (a card): whoever is looked at stands above it */ foot?: number }
export interface Pick { id: string; since: Sec; until: Sec }
/** one of them whom something other than its round moves for a while (play/roam.ts: it is with a child who walks about there). Whoever does that moves its feet too. `slot`: where its round would have it, and it goes back there; `much`: 0 to 1, how far `now`, what its body does with the child, counts over what is on its own mind; `goes`: 0 to 1, it is on its way, and does not eat or lie down meanwhile */
export interface Guest { x: number; z: number; h: number; slot: { x: number; z: number; h: number }; much: number; goes: number; now: () => Now }
/** what a body does, on its way from one mind to another */
const MOVER = new Set(['t', 'go', 'phase', 'run', 'reach', 'facing', 'feet', 'lift', 'heft', 'seed', 'still']), num = (v: unknown) => typeof v === 'number' ? v : 0, between = (a: Record<string, unknown>, b: Record<string, unknown>, u: number): Record<string, unknown> => { const o: Record<string, unknown> = { ...a }; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (MOVER.has(k)) continue; const p = a[k], q = b[k]; if (typeof p === 'number' || typeof q === 'number') o[k] = num(p) + (num(q) - num(p)) * u; else if (k === 'moves') o[k] = between((p ?? {}) as Record<string, unknown>, (q ?? {}) as Record<string, unknown>, u); else if (k === 'past') { const f = p as ((ago: number) => Record<string, unknown>) | undefined, g = q as typeof f; o[k] = (ago: number) => between(f?.(ago) ?? {}, g?.(ago) ?? {}, u); } else o[k] = u > 0.5 ? q : p; } return o; };

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a: unknown, b: unknown, u: number): unknown => typeof a === 'number' ? a + ((b as number) - a) * u : typeof a === 'string' ? '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b as string)[i] - v) * u).toString(16).padStart(2, '0')).join('') : (a as unknown[]).map((v, i) => blend(v, (b as unknown[])[i], u));

/** what is on its mind, with a meeting over it */
const met = (m: Mood, W: NonNullable<One['sway']>): Mood => { const pose: Record<string, number> = {}; for (const k of new Set([...Object.keys(m.pose), ...Object.keys(W.pose)]) as Set<keyof Mood['pose']>) pose[k] = (m.pose[k] ?? 0) * (1 - W.much) + (W.pose[k] ?? 0) * W.much; return { ...m, pose, now: { ...m.now, call: Math.max((m.now.call || 0) * (1 - W.much), W.call) } }; };

export class Show { readonly troupe: Troupe; readonly E: LandElements; readonly layers: Layer[]; all: One[] = []; private calls = new Set<string>(); private movers = new Map<string, Mover>(); readonly guests = new Map<string, Guest>(); /** the second at which the clock of whoever steps the guests stood at nought */ zero: Sec = 0; private last = NaN; private fed = -1;
  /** what fingers have done, by the animal it was done to; and whom the reader has picked to follow */
  readonly touched = new Map<string, Event[]>(); picks: Pick[] = [];
  constructor(readonly place: Place) { this.E = elements(place.elements, place.seed); this.troupe = new Troupe(place, hipOf, this.E, id => waysOf(sheetFor(id) as unknown as Parameters<typeof waysOf>[0])); this.layers = place.layers?.(this.troupe, this.E) ?? []; }
  get country() { return COUNTRIES[this.place.land]; }
  /** the air at a moment, on its way from one of the place's skies to the next */
  air(t: Sec): Partial<Air> | undefined { const K = this.place.sky; if (!K?.length) return undefined; const R = this.place.round, u = ((t % R) + R) % R; let i = K.length - 1; while (i > 0 && K[i].at > u) i--; if (K[0].at > u) i = K.length - 1; const a = K[i], b = K[(i + 1) % K.length], from = a.at > u ? a.at - R : a.at, to = b.at <= from || i === K.length - 1 && a.at <= u ? b.at + R : b.at, w = cl((u - from) / Math.max(1, to - from)), k = w * w * (3 - 2 * w), base = this.country.air, o: Record<string, unknown> = {}; for (const n of new Set([...Object.keys(a.air), ...Object.keys(b.air)]) as Set<keyof Air>) o[n] = blend(a.air[n] ?? base[n], b.air[n] ?? base[n], k); return o as Partial<Air>; }
  ground = (x: number, z: number) => stage()!.at(this.place.land, x, z);
  /** how high a swimmer or a flier is: so far above the ground under it, and a swimmer never out of the water */
  private y(o: One) { if (o.up === undefined) return undefined; const g = this.ground(o.x, o.z), y = g + o.up, C = this.country; return C.river != null && o.band.goes !== 'soar' ? Math.max(g + o.len * 0.06, Math.min(y, C.river - o.len * 0.05)) : y; }
  /** live up to `t`: from a frame ago, or, after a jump, the last three seconds over again, so that every foot is where it would have been, and every ring its step makes on the water. The same moment asked for twice moves nobody */
  mover(id: string) { return this.movers.get(id); }
  live(t: Sec) { let from = this.last; if (!(t >= from) || t - from > 0.6) { from = t - 3; this.movers.clear(); if (t < this.last) { this.E.marks.length = 0; this.fed = from; } } const n = Math.max(1, Math.ceil((t - from) / 0.05 - 1e-6)); for (let i = Number.isNaN(this.last) || !this.movers.size ? 0 : 1; i <= n; i++) { const q = from + (t - from) * i / n; this.all = this.troupe.at(q, this.touched); for (const o of this.all) if (o.up === undefined && BODIES[o.band.sheet]) { const guest = this.guests.get(o.id); if (guest) { Object.assign(guest.slot, { x: o.x, z: o.z, h: o.h }); o.x = guest.x; o.z = guest.z; o.h = guest.h; continue; } let m = this.movers.get(o.id); const come = !m; if (!m) this.movers.set(o.id, m = new Mover(BODIES[o.band.sheet], o.len, o.band.seed + o.i * 0.37)); const down = m.feet.map(f => f.down); if (come || q > from) m.to(o.x, o.z, o.h, (t - from) / n || 0.05); if (q > this.fed) m.feet.forEach((f, j) => { if (f.down && !down[j] && i) this.E.put('step', f.x, f.z, q, o.hip, this.wet(f.x, f.z)); }); } this.fed = Math.max(this.fed, q); } this.last = t; }
  private wet(x: number, z: number) { const C = this.country; return C.river != null && this.ground(x, z) < C.river; }
  things(): Thing[] { return this.all.map(o => ({ id: o.id, what: 'animal', x: o.x, z: o.z, y: this.y(o) ?? this.ground(o.x, o.z), len: o.len, tall: tallOf(o), h: o.h })); }
  tall = tallOf;
  /** the camera at a moment, before the reader has turned it */
  eye(t: Sec, aspect: number, still: boolean): Eye { return direct(q => this.troupe.shots(q, tallOf, aspect, this.picks, this.touched), t, { aspect, ground: this.ground, still, others: this.all.map(o => ({ x: o.x, z: o.z, len: o.len, tall: tallOf(o), h: o.h })) }); }
  turned(e: Eye, L: Look): Eye { const [x, y, z] = [e.at[0] - e.to[0], e.at[1] - e.to[1], e.at[2] - e.to[2]], c = Math.cos(L.yaw), s = Math.sin(L.yaw), k = L.near, X = (x * c + z * s) * k, Z = (z * c - x * s) * k, d = Math.hypot(X, Z), Y = y * k + d * Math.tan(L.pitch), at: Eye['at'] = [e.to[0] + X, e.to[1] + Y, e.to[2] + Z]; const g = this.ground(at[0], at[2]) + 0.35, C = this.country; at[1] = Math.max(at[1], g, C.river != null && !C.under ? C.river + 0.3 : -1e9); const far = Math.hypot(at[0] - e.to[0], at[2] - e.to[2]); return { at, to: L.foot ? [e.to[0], e.to[1] - far * Math.tan(e.fov / 2) * L.foot, e.to[2]] : e.to, fov: e.fov }; }
  /** everything the stage needs for one moment; null until the land is here. `eye`: from there, and not from where the place's own camera stands */
  scene(t: Sec, aspect: number, o: { still?: boolean; now?: boolean; look?: Look; eye?: Eye } = {}): Scene | null { const G = stage(); if (!G || !G.has(this.place.land)) return null; const air = this.air(t); if (air?.rain !== undefined) this.E.land.rain = cl(air.rain); this.live(t); let eye = o.eye ?? this.eye(t, aspect, !!o.still); if (o.look) eye = this.turned(eye, o.look); const dx = eye.at[0] - eye.to[0], dz = eye.at[2] - eye.to[2], far = Math.hypot(dx, dz);
    const who: Being[] = this.all.map(q => this.being(q, t)); return { land: this.place.land, eye, t, who, now: o.now, mid: [eye.to[0], this.ground(eye.to[0], eye.to[2]) + 0.8, eye.to[2]], reach: Math.max(8, Math.min(34, far * 0.95 + 4)), rings: this.E.rings(t), elements: this.E, air, layers: this.layers }; }
  /** what there is to hear at the moment that was drawn last, from its eye (engine/voice.ts) */
  heard(t: Sec, e: Eye): Heard { const C = this.country, L = this.E.land, [x, , z] = e.at, near = L.level === null || !C.bed && C.river == null ? 0 : cl(1 - (Math.abs(z - L.bed(x)) - L.wide) / 34) * cl(0.35 + L.flow); return { t, x, z, look: Math.atan2(e.to[2] - z, e.to[0] - x), gust: this.E.wind(x, z, t).gust, leaves: C.wood, water: near, rain: L.rain, under: C.under && e.at[1] < (C.river ?? 1e9), steps: this.E.marks.filter(m => m.what === 'step').slice(-40), thunder: this.E.heard(t - 1, t, x, z), calls: this.all.map(o => ({ id: o.id, x: o.x, z: o.z, len: o.len, on: this.calls.has(o.id) })) }; }
  /** and one that is somebody's guest, between the two minds it has */
  private stands(id: string, N: Ask['N']): Ask['N'] { const q = this.guests.get(id); if (!q) return N; const g = 1 - q.goes, own = N as unknown as Record<string, unknown>; if (q.goes > 0) for (const k of ['feed', 'drink', 'lie', 'bow', 'nod', 'stoop']) if (typeof own[k] === 'number') own[k] = (own[k] as number) * g; return (q.much > 0 ? between(own, q.now() as unknown as Record<string, unknown>, q.much) : own) as unknown as Ask['N']; }
  private being(o: One, t: Sec): Being { const s = sheetFor(o.band.sheet), body = BODIES[s.id], thought = this.troupe.mind(o, t, this.touched), { past } = thought, W = o.sway, mood = W ? met(thought.mood, W) : thought.mood, seed = o.band.seed + o.i * 1.7, wind = this.E.wind(o.x, o.z, t), y = this.y(o), V: Ask['V'] = { h: 0, up: 1, flat: 0.3, sun: [0, 0] }; let N: Ask['N']; if ((mood.now.call || 0) > 0.2) this.calls.add(o.id); else this.calls.delete(o.id);
    if (body && y === undefined) N = this.stands(o.id, this.movers.get(o.id)!.now(t - this.zero, { ...mood.now, moves: mood.pose, past, wind, seed }) as Ask['N']); else { const k = Math.max(0.6, slow(o.hip)); N = { ...mood.now, t, seed, go: 0.35 + 0.65 * o.go, phase: o.far / (0.6 * o.len) + t * 0.16 / k, climb: cl(o.climb * 0.8, -0.5, 0.5), lag: 0.12 * Math.sin(t * 0.37 / k + seed), lean: 0.08 * Math.sin(t * 0.43 / k + seed), gape: mood.now.call || 0, moves: mood.pose, past } as Ask['N']; }
    return { a: { s, N, V, S: 100 }, x: o.x, z: o.z, h: o.h, y, len: o.len }; }
}
