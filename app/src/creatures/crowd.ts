// Every animal pictured outside the scenes (Evan, 23 Dec 2026: “I would think that the family view would include the updated models, not the old cutout drawings”): on a
// family's page, on a card, on the front door. They are the same solid bodies that live in the scenes. All that are due in a frame are painted together, in one go.
import type { Sheet } from './draw';
import { hash as chance, mix } from './draw';
import { BODIES } from './body/plans';
import { Mover } from './body/mover';
import { swimOf } from './body/swim';
import { COILS, halfWide } from './body/snake';
import { canPaint, paintAll, type Ask, type Spot } from './body/paint';
import type { Now } from './body/pose';
import type { V3 } from './body/sculpt';
import { filled } from '../diorama/leaves';
import { packsIn } from '../textures/packs';
export interface One { due(now: number): boolean; awake(): boolean; still: boolean; ask(now: number): Ask; show(q: Spot | null, now: number): void }
const ALL = new Set<One>(); let raf = 0, busy = 0, rest = 0;
const turn = (now: number) => { raf = 0; if (now < rest) { wake(); return; } const began = performance.now(), L = [...ALL].filter(o => o.due(now)), dpr = Math.min(2, devicePixelRatio || 1); for (const still of [false, true]) { const Q = L.filter(o => o.still === still); if (Q.length) paintAll(Q.map(o => o.ask(now)), still, dpr).forEach((q, i) => Q[i].show(q, now)); }
  // (a device that takes long over each picture is left as long again to answer the finger on it)
  if (L.length) { busy += (performance.now() - began - busy) * 0.3; rest = busy > 24 ? performance.now() + busy : 0; } wake(); };
/** set the crowd going again, if any of it can be seen */
export const wake = () => { if (!raf && !document.hidden && [...ALL].some(o => o.awake())) raf = requestAnimationFrame(turn); };
document.addEventListener('visibilitychange', wake);
export const join = (o: One) => { ALL.add(o); wake(); return () => { ALL.delete(o); }; };

export const hash = (a: number, b: number, c = 0) => chance(a + c * 137.31, b + c * 11.7);
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const SNAKES = new Map<string, Sheet>();
/** the sheet its solid body is made from: its own, but a snake's is laid out along a line (body/snake.ts), and is as thick for its length as the scenes' */
export function solidOf(s: Sheet): Sheet | null { if (!canPaint()) return null; if (s.plan === 'serpent') { let q = SNAKES.get(s.id); if (!q) SNAKES.set(s.id, q = { ...s, id: 'k-' + s.id, plan: 'coils', girth: (s.girth ?? 0.032) * 0.66, pattern: s.pattern === 'spots' ? 'blotch' : s.pattern }); return q; } return s.id in BODIES || swimOf(s) ? s : null; }
const EATS_PLANTS = ['sauro', 'arched', 'square', 'cerat', 'ankylo', 'beaked', 'duck', 'sloth', 'mammoth', 'horse', 'pony', 'goat', 'rhino', 'bison', 'low'];
/** what each of the human family does with its hands when it stops: holds up its stone to look at it, shades its eyes, points something out, eats. On their feet, all of them: side by side at true sizes, someone down on their heels looks small */
const habit = (s: Sheet) => s.tool === 'flake' || s.tool === 'axe' ? 'show' : s.gest === 'shade' || s.tool === 'spear' ? 'shade' : s.gest === 'look' ? 'point' : s.gest === 'eat' ? 'carry' : s.id.length % 2 ? 'shade' : 'show';
/** what it does when it stops: one thing of its own each time, by the clock. `u` seconds since it stopped, `n` which stop */
export function pauses(s: Sheet, u: number, n: number, seed: number): Partial<Now> { const e = sm(0.5, 1.5, u) * (1 - sm(4.6, 5.7, u)), k = hash(seed, n, 71), plants = s.plan === 'quad' && EATS_PLANTS.includes(s.head || ''), look = e * 0.75 * Math.sin((u - 0.5) * 1.5) * (hash(seed, n, 72) > 0.5 ? 1 : -1); if (!e) return {};
  if (s.plan === 'upright' && n % 2) { return { busy: e, what: habit(s) }; }
  if (plants && k < 0.5) return { feed: e }; if (k < (plants ? 0.65 : 0.4)) return { call: sm(1.2, 1.9, u) * (1 - sm(3, 3.8, u)), alert: e * 0.5 }; if (k > 0.88 && u > 1.5 && u < 3) return { shake: (u - 1.5) / 1.5 }; return { alert: e * 0.8, look }; }
/** where a snake lies as it goes: a winding track that stays where it is on the ground, and the snake flowing along it, its head held a little up */
const TRACK = (() => { const N = 1200, A = 0.07, k = 2 * Math.PI * 2.4 / 0.62, X: number[] = [0], x1 = 0.62 / 2.4; let s = 0; for (let i = 1; i <= N; i++) { const x = x1 * (i - 0.5) / N; s += Math.hypot(1, A * k * Math.cos(k * x)) * x1 / N; X.push(s); } const at = (d: number): [number, number] => { const n = Math.floor(d / s), q = d - n * s; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (X[m] <= q) a = m; else b = m; } const x = (a + (q - X[a]) / (X[b] - X[a] || 1)) / N * x1; return [n * x1 + x, A * Math.sin(k * x)]; }; return { at, run: x1 / s }; })();
export const crawl = (g: number, dist: number, up: number, side: number): V3[] => { const D = dist / TRACK.run + 20, [hx] = TRACK.at(D); return Array.from({ length: COILS }, (_, i): V3 => { const u = i / (COILS - 1), back = 1 - u, [x, z] = TRACK.at(D - back * 0.97), h = sm(0.88, 1, u), end = 1 - 0.55 * sm(0.86, 1, u); return [x - hx + 0.28, halfWide(back, g) * 0.82 + h * (0.012 + 0.05 * up), z * end + h * side * 0.05]; }); };
/** the moment of one animal: `dist` how far it has walked (in its own lengths), `go` how much it is walking, `u` seconds since it stopped */
export function askFor(s: Sheet, body: Sheet, o: { t: number; S: number; still: boolean; go: number; dist: number; u: number; n: number; seed: number; m: { mover: Mover; t: number; d: number } | null; sits: number; scene: boolean }): Ask { const { t, S, still, go, dist, seed } = o, p = still || o.u < 0 ? {} : pauses(s, o.u, o.n, seed), ink = S < 40 ? 1.1 : S < 160 ? 0.6 : 0.8 /* (the smallest, at their true size beside a giant, are a few pixels: the edge keeps them to be seen) */;
  if (body.plan === 'coils') { const up = still ? 0.5 : (1 - go) * (0.6 + 0.4 * Math.sin(t * 0.7 + seed)); return { s: body, N: { t, still, gape: (p.call || 0) * 0.5, line: crawl(body.girth!, dist, up, still ? 0 : (p.look || 0)) }, V: { h: 0, up: 0.9, flat: 0.44, sun: [-0.4, 0.5] }, S, brush: 0.6, lit: 1.05, ink: S < 60 ? 0.9 : ink * 0.7 }; }
  const b = BODIES[body.id]; if (!b) return { s: body, bare: true, N: { t, seed, still, go: still ? 0.4 : 0.45 + 0.4 * go, phase: still ? 0.15 : dist / 0.6 + t * 0.12, gape: (p.call || 0) * 0.35, climb: still ? 0 : 0.05 * Math.sin(t * 0.5 + seed), lag: still ? 0 : 0.16 * Math.sin(t * 0.37 + seed), lean: still ? 0 : 0.08 * Math.sin(t * 0.43 + seed) }, V: { h: 0.24 + (still ? 0 : 0.1 * Math.sin(t * 0.29 + seed)), up: 0.98, flat: 0.2, sun: [-0.35, 0.3] }, S, lit: 1.05, ink };
  const m = o.m!; if (!still) { const dt = t - m.t, k = dt > 0 && dt < 1 ? Math.max(1, Math.ceil(dt / 0.05)) : 1; for (let i = 1; i <= k; i++) m.mover.to((m.d + (dist - m.d) * i / k) * s.len, 0, 0, dt / k); m.t = t; m.d = dist; }
  const rest: Partial<Now> = { seed, still, lie: o.sits, ...p }; return { s: body, N: still ? { t: 2, feet: stood(body), ...rest } : m.mover.now(t, rest), V: { h: s.plan === 'upright' ? 0.55 : 0.3, up: 0.98, flat: 0.3, sun: [-0.45, 0.5] }, S, brush: 0.4, lit: 1.04, ink }; }
/** standing still, one foot of each pair is a little ahead of the other, so that both can be seen */
const stood = (s: Sheet) => { const b = BODIES[s.id], h = b.hind.at[1]; return [-0.2, 0, 0.24, 0, -0.14, 0, 0.24, 0].map(v => v * h).slice(0, b.fore ? 8 : 4); };
/** how far it really reaches in its picture (shares of its length, from the ground under its hips), so that a card can show all of it, tusks and tail, and no smaller than it need be */
export function extent(q: Spot, S: number) { const [a, b, w, h, X, Y, W, H] = q.body, m = 160 / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * m)); cv.height = Math.max(1, Math.ceil(h * m)); const c = cv.getContext('2d', { willReadFrequently: true })!; c.drawImage(q.cv, a, b, w, h, 0, 0, cv.width, cv.height); const D = c.getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let i = 3; i < D.length; i += 4) if (D[i] > 50) { const x = (i >> 2) % cv.width, y = Math.floor((i >> 2) / cv.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } if (x1 <= x0) return { l: X / S, r: (X + W) / S, up: -Y / S, low: 0 };
  return { l: (X + x0 / cv.width * W) / S, r: (X + x1 / cv.width * W) / S, up: -(Y + y0 / cv.height * H) / S, low: -(Y + y1 / cv.height * H) / S }; }
export const moverFor = (s: Sheet, seed: number) => s.id in BODIES ? { mover: new Mover(BODIES[s.id], s.len, seed), t: -9, d: 0 } : null;
/** a brooding Citipati's nest: a ring of earth with long eggs laid round it in pairs. The far side goes behind the animal and the near side in front, so that it sits inside (it was found so) */
export function nest(c: CanvasRenderingContext2D, x: number, y: number, S: number, near: boolean) { const w = 0.255 * S, d = 0.08 * S, cy = y - 0.02 * S, N = 22, egg = (a: number, r: number, i: number) => { const X = x + Math.cos(a) * w * r, Y = cy + Math.sin(a) * d * r - 0.03 * S; c.save(); c.translate(X, Y); c.rotate(Math.atan2(Math.sin(a) * d, Math.cos(a) * w)); const l = S * 0.036 * (0.6 + 0.4 * Math.abs(Math.cos(a))); c.fillStyle = mix('#c9d3c0', '#7f958c', hash(i, 4, 9) * 0.7); c.strokeStyle = 'rgba(38,30,24,.75)'; c.lineWidth = Math.max(0.7, S * 0.003); c.beginPath(); c.ellipse(0, 0, l, S * 0.0165, 0, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 0.4; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(-l * 0.5, -S * 0.007); c.lineTo(l * 0.4, -S * 0.007); c.stroke(); c.restore(); };
  const bank = (r: number, back = false) => { for (let j = 0; j <= 40; j++) { const i = back ? 40 - j : j, a = (near ? 0 : Math.PI) + i / 40 * Math.PI, k = r * (1 + 0.035 * Math.sin(a * 7) + 0.02 * Math.sin(a * 17 + 1)); c.lineTo(x + Math.cos(a) * w * k, cy + Math.sin(a) * d * k); } };
  if (packsIn() && S > 70) { const g = c.createLinearGradient(0, cy - d * 1.3, 0, cy + d * 1.4); g.addColorStop(0, 'rgba(255,236,196,.16)'); g.addColorStop(0.55, 'rgba(60,34,18,.05)'); g.addColorStop(1, 'rgba(40,22,12,.42)');   // (a low bank of scraped-up earth)
    for (const [r, col, dy] of [[1.27, '#8a6140', S * 0.012], [1.2, '#a87c52', 0]] as const) { c.save(); c.translate(0, dy); c.beginPath(); bank(r); if (near) bank(0.8, true); c.closePath(); filled(c, 'earth', col, S * 0.22, x, cy, 0.5); if (!dy) { c.fillStyle = g; c.fill(); } c.restore(); }
    if (!near) { c.beginPath(); c.ellipse(x, cy, w * 0.98, d * 0.96, 0, 0, 7); c.fillStyle = 'rgba(62,38,22,.55)'; c.fill(); } }
  else { c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const a = (i + hash(i, 1, 9)) / 90 * Math.PI * 2; if (Math.sin(a) > 0 !== near) continue; const r = 1.02 + 0.2 * hash(i, 2, 9), X = x + Math.cos(a) * w * r, Y = cy + Math.sin(a) * d * r, l = S * (0.03 + 0.03 * hash(i, 3, 9)); c.strokeStyle = mix('#a5794f', hash(i, 5, 9) > 0.5 ? '#d3a873' : '#6d4a30', 0.6 * hash(i, 6, 9)); c.lineWidth = Math.max(1.5, S * 0.018); c.beginPath(); c.moveTo(X - l, Y + 1); c.lineTo(X + l, Y - S * 0.006 * hash(i, 7, 9)); c.stroke(); } }
  for (let i = 0; i < N; i++) { const a = (Math.floor(i / 2) + 0.28 * (i % 2)) / (N / 2) * Math.PI * 2 + 0.2; if (Math.sin(a) > 0 === near) egg(a, 0.9, i); } }
