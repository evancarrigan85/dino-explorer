// The animals of a scene in the round (creatures/body). behave.ts decides what each does and where it goes; here each is given its own mover, which turns that path
// into steps, and all are painted together before the picture is put together.
import { drawnAs } from '../creatures';
import type { Sheet } from '../creatures/draw';
import { beat } from './flight';
import { swumAs } from '../creatures/swimmers';
import { swimOf } from '../creatures/body/swim';
import { Mover } from '../creatures/body/mover';
import { paled } from '../creatures/carcass';
import { BODIES } from '../creatures/body/plans';
import type { Now } from '../creatures/body/pose';
import { canPaint, paintAll, type Ask, type Spot } from '../creatures/body/paint';
import type { Fig, Plan } from './figures';
import { hash, pose, type Pose, type Walk } from './scene';
export const OVER = { flat: 1, up: 0.3 };   // (what swims or flies is seen from nearly overhead, so both its sides show)
export const FLAT = 0.75, RISE = 0.8;   // how much of the ground's depth and of a height the eye sees
interface Kept { m: Mover; t: number; h: number; rot: number; doing: string; since: number; bite: number; toss: number }
const KEPT = new WeakMap<Walk, Kept>(), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const inTheRound = (name: string) => { const s = drawnAs(name); return !!s && s.id in BODIES; };
/** one that swims, or that lies out of the water on its belly, and has a body for it */
export const swimsHere = (w: Walk) => { if (w.c.zone === 'air' || inTheRound(w.c.name)) return false; const s = swumAs(w.c.name); return !!s && !!swimOf(s); };
const WINGED = new Map<string, Sheet | null>();
/** the sheet one that flies is made from: the look of its kind (figures.ts), in its own colour if the scene gives one. An insect has no bones, and stays drawn */
export function flown(w: Walk, plan?: Plan): Sheet | null { if (w.c.zone !== 'air' || !plan?.fly) return null; let q = WINGED.get(w.c.name); if (q === undefined) { const L = plan.fly, tone = w.c.tone || L.tone; WINGED.set(w.c.name, q = L.wing === 'insect' ? null : { id: 'f-' + w.c.name.toLowerCase().replace(/[^a-z]+/g, '-'), plan: 'fly', len: w.c.len_m, hip: 0, skull: 0.2, coat: L.wing === 'feather' ? 'feathers' : 'fuzz', tone, belly: L.belly || '#e6dcc6', mark: L.wing === 'feather' ? tone : L.tip || tone, face: L.face || tone, plate: L.beakC || '#d9a441', eye: '#d9a441', pattern: 'dapple', fly: L } as Sheet); } return q; }
const BITE = 1.5, TOSS = 1.3;
function step(w: Walk, p: Pose, t: number, rot: number, b: (typeof BODIES)[string], fresh: boolean): Kept { let k = KEPT.get(w); const c = Math.cos(rot), s = Math.sin(rot), x = p.x * c + p.y * s, z = (p.x * s - p.y * c) / FLAT, a = p.h - rot, to = Math.atan2(-Math.sin(a) / FLAT, Math.cos(a));
  if (!k || fresh) { k = { m: new Mover(b, w.c.len_m, w.i * 7 + w.k), t, h: to, rot, doing: '', since: t, bite: -9, toss: -9 }; k.m.phase = p.phase; KEPT.set(w, k); k.m.to(x, z, to, 0, to); return k; }
  const dt = t - k.t; if (dt <= 0) return k; const turn = wrap(to - k.h), quick = (1.1 + 2.2 * (p.run || 0)) * cl(5 / (w.c.len_m + 2), 0.55, 2); k.h += Math.sign(turn) * Math.min(Math.abs(turn) * (1 - Math.exp(-dt / 0.22)), quick * dt); k.m.to(x, z, k.h, dt, k.h + turn); k.t = t; k.rot = rot;
  if ((p.doing || '') !== k.doing) { k.doing = p.doing || ''; k.since = t; if (k.doing === 'strike') k.bite = t; if (k.doing === 'butt') k.toss = t; } else if (k.doing === 'butt' && t - k.toss > TOSS * 1.15) k.toss = t; return k; }
/** what the scene says an animal is about, as its body needs to know it */
function moment(p: Pose, k: Kept, t: number, seed: number, still: boolean): Now { const bite = (t - k.bite) / BITE, toss = (t - k.toss) / TOSS, feed = p.feed || 0, sip = p.act === 'drink', jolt = Math.sin(Math.PI * (p.jolt || 0)); return k.m.now(t, { seed, still, feed: sip ? 0 : feed, high: p.act === 'browse', drink: sip ? feed : 0, alert: Math.max(p.alert || 0, jolt), lie: p.lie, brace: Math.max(p.brace || 0, jolt * 0.7), gape: p.gape, hurt: p.hurt, nose: p.nose, hit: p.hit, flick: p.flick, strike: bite >= 0 && bite < 1 ? bite : 0, toss: toss >= 0 && toss < 1 ? toss : 0, call: p.call, shake: p.shake, look: p.turned != null ? p.turned : p.doing === 'watch' ? 0 : (p.alert || 0) * 0.8 * Math.sin(t * 0.5 + seed) }); }
/** a body on the ground: whose, how long on the screen, where, which way its head lies, how old, how far through its fall; `spot` is where its picture is, once painted */
export interface Lying { name: string; S: number; x: number; y: number; dir: 1 | -1; old: number; fall: number; h?: number; sun: [number, number]; spot?: Spot | null }
export interface Solid { p: Spot; tint?: string }
/** paint every animal that has a body, and tell its figure where the picture is. `now`: wait for any not sculpted yet (a still picture must be whole) */
export function solids(figs: { w: Walk; p: Pose; f: Fig; plan?: Plan }[], t: number, rot: number, v: { w: number; h: number; dpr: number }, now: boolean, still = false, lying: Lying[] = []): boolean { const L = figs.filter(a => a.w.c.zone !== 'air' && !a.p.dead && inTheRound(a.w.c.name)); const D = lying.filter(d => inTheRound(d.name)), X = figs.filter(a => a.f.len * a.f.ppm >= 12 && swimsHere(a.w)), A = figs.filter(a => a.f.len * a.f.ppm >= 14 && flown(a.w, a.plan)); TOLD.asked = L.length + D.length + X.length + A.length; TOLD.fly = A.length; TOLD.round = 0; TOLD.swim = X.length; TOLD.sunk = {}; if (!L.length && !D.length && !X.length && !A.length || !canPaint()) return true;
  // (one that has just come into the picture, or a clock that has jumped: its last two seconds are walked again, so the picture is the same however it was reached)
  const old = L.filter(a => { const k = KEPT.get(a.w); return !k || t < k.t || t - k.t > 0.6 || k.rot !== rot; }); if (old.length) { const G = old.map(a => BODIES[drawnAs(a.w.c.name)!.id]); for (let i = 0; i <= 24; i++) { const u = Math.max(0, t - 2.4 + i * 0.1); old.forEach((a, j) => step(a.w, pose(a.w, u), u, rot, G[j], i === 0)); } }
  const asks: Ask[] = L.map(a => { const s = drawnAs(a.w.c.name)!, k = step(a.w, a.p, t, rot, BODIES[s.id], false), S = a.f.len * a.f.ppm, hip = BODIES[s.id].hind.at[1]; const under = Math.min((a.f.wade || 0) / a.f.len, hip); if (under > 0) TOLD.sunk[a.w.c.name + a.w.k] = under * a.f.len; return { s, N: moment(a.p, k, t, hash(a.w.i, a.w.k, 5) * 40, still), V: { h: k.h, up: RISE, flat: FLAT, sun: [a.f.sun[0], a.f.sun[1] / FLAT] }, S, sink: under, clear: a.f.len, hurt: a.p.hurt, view: [-a.f.sx, -a.f.sy, v.w - a.f.sx, v.h - a.f.sy] }; });
  for (const d of D) { const e = Math.max(0, Math.min(1, d.fall)), f = e * e * (3 - 2 * e), to = d.dir > 0 ? 0 : Math.PI; asks.push({ s: paled(drawnAs(d.name)!, f, d.old), N: { t: 1.3, still: true, go: 0, fallen: f, side: -d.dir as 1 | -1, lie: 0.3 * f, gape: 0.35 * f }, V: { h: d.h == null ? to : d.h + wrap(to - d.h) * f, up: RISE, flat: FLAT, sun: [d.sun[0], d.sun[1] / FLAT] }, S: d.S, hurt: 0, view: [-d.x - d.S * 0.6, -d.y - d.S * 0.6, v.w - d.x + d.S * 0.6, v.h - d.y + d.S * 0.6] }); }
  // (what swims, in the water or lying out on the sand: seen from above like the rest, the water's colour over it by how far down it is, bent into its turns)
  for (const a of X) { const s = swumAs(a.w.c.name)!, w = a.w, f = a.f, S = f.len * f.ppm, h = wrap(a.p.h - rot), dry = !f.wet && w.c.zone !== 'water', turn = still || dry ? 0 : wrap(pose(w, t + 0.4).h - pose(w, t - 0.4).h) / 0.8, deep = f.deep || 0; f.swum = dry ? 'dry' : 'wet';
    asks.push({ s, N: { t, still, seed: hash(w.i, w.k, 5) * 40, go: dry ? 0 : Math.max(0.35, Math.min(1, a.p.gait || 0.6)), phase: dry ? 0.1 + 0.1 * Math.sin(w.k * 3) : a.p.phase * 0.8 + w.k * 0.37, gape: (a.p.gape || 0) * 0.6, lag: cl(-turn * 0.6, -0.8, 0.8), lean: cl(-turn * 0.3, -0.35, 0.35) }, V: { h: Math.atan2(-Math.sin(h) / OVER.flat, Math.cos(h)), ...OVER, sun: [f.sun[0], f.sun[1] / OVER.flat] }, brush: 0.85, S, mist: dry ? undefined : ['#1d5a78', f.top ? 0.04 : 0.08 + 0.55 * deep], lit: 0.9, ink: S < 24 ? 0.35 : 0.55, view: [-f.sx, -f.sy, v.w - f.sx, v.h - f.sy] }); }
  // (what flies: its wings go by the same beat as before (flight.ts), and it leans into its turns)
  for (const a of A) { const w = a.w, f = a.f, S = f.len * f.ppm, L2 = a.plan!.fly!, h = wrap(a.p.h - rot), turn = wrap(pose(w, t + 0.4).h - pose(w, t - 0.4).h) / 0.8; f.swum = 'air';
    asks.push({ s: flown(w, a.plan)!, N: { t: still ? 0 : t, still, go: 0.5, phase: t * 0.2 + w.k, seed: f.seed, wing: beat(L2, t, f.seed, f.len), lean: cl(-turn * 1.3, -0.6, 0.6) }, V: { h: Math.atan2(-Math.sin(h) / OVER.flat, Math.cos(h)), ...OVER, sun: [f.sun[0], f.sun[1] / OVER.flat] }, brush: 0.85, S, lit: 0.9, ink: S < 24 ? 0.35 : 0.6 }); }
  let whole = true; paintAll(asks, now, Math.min(2, v.dpr || 1)).forEach((q, i) => { if (q) { if (i < L.length) L[i].f.solid = q; else if (i < L.length + D.length) D[i - L.length].spot = q; else if (i < L.length + D.length + X.length) X[i - L.length - D.length].f.solid = q; else A[i - L.length - D.length - X.length].f.solid = q; TOLD.round++; } else whole = false; }); return whole; }
/** for app/scripts/check.cjs: of the animals in the last picture that have a body, how many were painted in the round */
export const TOLD = { asked: 0, round: 0, swim: 0, fly: 0, sunk: {} as Record<string, number> };   // (sunk: how many metres of each wader are under the water)
export function solidShade(f: Fig) { solidShadeOf(f.c, f.solid!, f.sx, f.sy, f.ford ? 0.2 : 0.42); }
export function solidShadeOf(c: CanvasRenderingContext2D, q: Spot, sx: number, sy: number, dark = 0.42) { const [x, y, w, h, X, Y, W, H] = q.shade; if (!w) return; c.save(); c.globalAlpha = dark; c.drawImage(q.cv, x, y, w, h, sx + X, sy + Y, W, H); c.restore(); }
export function solidBody(f: Fig) { const q = f.solid!, [x, y, w, h, X, Y, W, H] = q.body; if (!w) return; if (f.ford && f.ford > 0.05) rings(f); f.c.drawImage(q.cv, x, y, w, h, f.sx + X, f.sy + Y, W, H); }
// an animal standing in water: rings spread from its legs. As it walks each ring stays where it was made, so they string out behind it into a wake
function rings(f: Fig) { const c = f.c, S = f.len * f.ppm, SPAN = 3.4, N = 6, pace = (f.gait || 0) * 0.75 * Math.pow(f.len, 0.22) * f.ppm, dx = Math.cos(f.h), dy = Math.sin(f.h) * FLAT, k = Math.min(1, f.ford! * 1.6); if (S < 26) return; c.save(); c.lineCap = 'round';
  for (let i = 0; i < N; i++) { const n = Math.floor(f.t / SPAN + i / N), a = (f.t / SPAN + i / N - n) * SPAN, u = a / SPAN, r = S * (0.055 + 0.13 * u), cx = f.sx - dx * pace * a, cy = f.sy - dy * pace * a, fade = Math.min(1, u * 5) * (1 - u) * k;
    for (let j = 0; j < 5; j++) { const s0 = hash(n * 7 + i, j, 911), a0 = (j + 0.6 * s0) / 5 * 6.283, l = 0.45 + 0.5 * hash(n * 7 + i, j, 913); for (const [col, o] of [['rgba(18,40,52,', 1.6], ['rgba(226,236,232,', 0]] as const) { c.strokeStyle = col + ((o ? 0.3 : 0.6) * fade).toFixed(3) + ')'; c.lineWidth = Math.max(1, S * 0.008) * (1.2 - 0.5 * u); c.beginPath(); c.ellipse(cx, cy + o, r, r * FLAT, 0, a0, a0 + l); c.stroke(); } } } c.restore(); }
