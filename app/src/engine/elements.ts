// Earth, wind, water and fire (docs/ENGINE.md; docs/BRAND-BOOK.md, 6). “Earth wind water and fire have character and presence.” (Evan, 24 Dec 2026) One of each to a land, and everything in it feels the same ones:
// the gust that bends the grass is the gust that lifts the fur, roughens the water, fans the embers and brings a scent to a nose.
//   Wind is restless: a gust is a front that crosses the land, ragged, with a flutter in it and a lull behind. Water is patient: it slides along its bed and round its stones, and keeps a ring for each foot, drop and finger, until it
//   dies away. Earth is old: it gives by what it is made of, more where it is wet, and shivers under a giant’s step. Fire is rare, and named: lightning a long way off, seen first and heard after; a line of burning; embers; a hearth; a mountain.
// A land has a loop, as an animal has: its elements take turns to lead, a minute or so each, and the rest are quiet. All of it is worked out from the clock and from a list of what has touched it: the same moment is always the same.
//   const E = elements('flood', seed);   E.wind(x, z, t)   E.put('step', x, z, at, hip)   E.heard(from, to) → thunder, as events for the minds;   for the graphics card: ELEMENTS_GLSL, with E.gusts(t, x, z) and E.rings(t)
import type { Elements, Event, Sec } from './types';
import { hash } from './mind';

const TAU = Math.PI * 2, cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export type Element = 'wind' | 'water' | 'earth' | 'fire'; export type Fire = NonNullable<ReturnType<Elements['fire']>>;
export interface Land {
  /** its loop: who leads, and for how many seconds */
  acts: [Element, Sec][];
  /** which way its wind blows (radians, from x towards z), and how strong a wind it is */
  blows: number; force: number;
  /** a wind that turns round in the course of the day, if it does: from each moment of a round on it blows that way, and grows or falls to the next one's strength. (It turns in a lull: give the key before the turn, and the turn, a force of 0) */
  turns?: { round: Sec; at: [at: Sec, blows: number, force: number][] };
  /** how much its ground gives, dry: 0 rock to 1 deep mud */
  soil: number;
  /** its water: how high it stands (metres; null: it has none), how fast it goes, the line its middle follows (z for an x), how wide it is; and stones that stand in it */
  level: number | null; flow: number; bed: (x: number) => number; wide: number; stones?: { x: number; z: number; r: number }[];
  /** rain, 0 to 1 */
  rain: number;
  /** its fire, if it has one. (Lightning comes with the weather. The others only where charcoal, ash or a hearth says there was some: the scene that asks for one knows its paper) */
  fire: { kind: Fire['kind']; x: number; z: number } | null }
const LAND: Land = { acts: [['wind', 80], ['water', 70], ['earth', 60]], blows: 0.35, force: 0.8, soil: 0.35, level: null, flow: 0.5, bed: () => -27, wide: 12, rain: 0, fire: null }, STORM: Land['fire'] = { kind: 'lightning', x: 700, z: -2100 };
/** the temper of each country (land/world.ts) */
export const LANDS: Record<string, Partial<Land>> = {
  cold: { acts: [['wind', 95], ['water', 60], ['earth', 55], ['wind', 70], ['water', 75]], blows: 0.2, force: 1, soil: 0.3, level: -1.3, flow: 0.9, rain: 0.25 },
  swamp: { acts: [['water', 95], ['earth', 65], ['wind', 45], ['water', 80], ['fire', 35]], blows: 0.7, force: 0.5, soil: 0.6, level: -0.9, flow: 0.12, fire: STORM },
  dry: { acts: [['wind', 85], ['earth', 80], ['wind', 60], ['earth', 50]], blows: 0.05, force: 0.95, soil: 0.35 },
  flood: { acts: [['wind', 75], ['water', 85], ['earth', 60], ['wind', 60], ['fire', 40], ['water', 65]], blows: 0.35, force: 0.8, soil: 0.4, level: -1.2, flow: 0.55, fire: STORM },
  river: { acts: [['water', 90], ['wind', 65], ['earth', 55], ['water', 70], ['fire', 40]], blows: -0.4, force: 0.7, soil: 0.4, level: -0.8, flow: 0.7, fire: STORM },
  lake: { acts: [['water', 100], ['wind', 60], ['earth', 60], ['wind', 45]], blows: 0.5, force: 0.6, soil: 0.35, level: -0.9, flow: 0.1 },
  savanna: { acts: [['wind', 95], ['earth', 60], ['wind', 75], ['water', 45]], blows: 0.15, force: 0.95, soil: 0.25, level: -0.7, flow: 0.25 } };

/** something that touched the land: a foot come down, a drop, a finger. `big`: how wide it is (metres); `heavy`: 0, or up to 1 for a giant; `wet`: it fell on water. (And a finger on the sky, touch.ts, is answered by a breath of wind) */
export interface Mark { what: 'step' | 'drop' | 'finger' | 'breath'; x: number; z: number; at: Sec; big: number; heavy: number; wet: boolean }
// (metres a second a gust crosses the land; seconds from one to the next, more or less; how far behind its front it dies down, metres. How long a ring lives, how fast it spreads, how high it stands; how long a breath of wind lasts)
export const SPEED = 7; const GAP = 11, TRAIL = 28, RING = 7, SPREAD = 0.55, HIGH = 0.03, KEEP = 240, SIGH = 10;
/** The shape of a gust, as something lying on the land: `b` metres behind its front, `s` metres across the wind, `p` its own number. It comes on sharply, dies down and leaves a lull; its front is ragged, and it is stronger in some places than in others */
const shape = (b: number, s: number, p: number) => { const q = b + 3 * Math.sin(s / 7 + p * 1.7) + 5 * Math.sin(s / 19 + p); return q < -1 || q > 120 ? 0 : sm(-1, 5, q) * Math.exp(-Math.max(0, q - 5) / TRAIL) * (1 - sm(80, 120, q)) * (0.62 + 0.38 * Math.sin(s / 31 + p * 2.3)) * (1 + 0.14 * Math.sin(q * 0.75 + s / 5) + 0.1 * Math.sin(q * 1.9 + p)); };
const lull = (b: number) => sm(22, 46, b) * (1 - sm(64, 96, b));
/** the same for the graphics card: `windAt(place)` gives which way it blows and how hard, `ringsAt(place)` how high the rings stand there. Set gW and gG from E.gusts, gR from E.rings */
export const ELEMENTS_GLSL = `uniform vec4 gW, gG[4], gR[6];
float gShape(float b,float s,float p){ float q=b+3.*sin(s/7.+p*1.7)+5.*sin(s/19.+p); if(q<-1.||q>120.) return 0.; return smoothstep(-1.,5.,q)*exp(-max(0.,q-5.)/${TRAIL}.)*(1.-smoothstep(80.,120.,q))*(.62+.38*sin(s/31.+p*2.3))*(1.+.14*sin(q*.75+s/5.)+.1*sin(q*1.9+p)); }
vec3 windAt(vec2 p){ float a=dot(p,gW.xy),s=dot(p,vec2(-gW.y,gW.x)),l=0.,u=gW.w-a/${SPEED}.; vec2 v=vec2(0.); for(int i=0;i<4;i++){ vec4 g=gG[i]; float b=g.x-a,k=cos(g.w),n=sin(g.w); v+=g.y*gShape(b,s,g.z)*vec2(gW.x*k-gW.y*n,gW.y*k+gW.x*n); l=max(l,min(1.,4.*g.y)*smoothstep(22.,46.,b)*(1.-smoothstep(64.,96.,b))); }
  v+=gW.xy*gW.z*(1.+.4*sin(u*.37+1.3)+.25*sin(u*.83))*(1.-.6*l); float g=length(v); return vec3(v/max(g,1e-4),min(g,1.5)); }
float ringsAt(vec2 p){ float y=0.; for(int i=0;i<6;i++){ vec4 r=gR[i]; if(r.w<=0.) continue; float q=distance(p,r.xy)-r.z, w=.12+.14*r.z; y+=${HIGH}*r.w*exp(-q*q/(w*w))*cos(6.2832*q/(.2+.12*r.z)); } return y; }`;
/** a ring: a small packet of waves that spreads and dies away. `d`: metres from its middle; `R`: how wide it has grown; `w`: how strong it still is */
const ring = (d: number, R: number, w: number) => { const q = d - R, wide = 0.12 + 0.14 * R; return Math.abs(q) > 3 * wide ? 0 : HIGH * w * Math.exp(-q * q / (wide * wide)) * Math.cos(TAU * q / (0.2 + 0.12 * R)); };
/** how strong it is `a` seconds after something `big` metres wide touched the water: 1 for the foot of a child */
const strong = (a: number, big: number) => a <= 0 || a >= RING ? 0 : Math.pow(big / 0.108, 0.8) * sm(0, 0.08, a) * Math.exp(-a / 1.9) * (1 - sm(RING - 2, RING, a)) * Math.sqrt(0.2 / (0.2 + SPREAD * a));

export class LandElements implements Elements {
  readonly land: Land; readonly marks: Mark[] = []; private S: number; private c: number; private s: number; private force: number; private T = 0; private from: number;
  constructor(land: string | Partial<Land>, seed: number, own: Partial<Land> = {}) { const L = this.land = { ...LAND, ...(typeof land === 'string' ? LANDS[land] : land), ...own }; if (!L.fire) L.acts = L.acts.filter(a => a[0] !== 'fire'); this.S = Math.floor(seed * 1024) | 0; this.force = L.force; this.c = Math.cos(L.blows); this.s = Math.sin(L.blows); for (const a of L.acts) this.T += a[1]; this.from = -hash(this.S, 5) * this.T; }

  // ---- Who leads. An act rises, holds and dies away again, so that between two of them the whole land is quiet for a breath
  private edge(q: number) { const A = this.land.acts, n = A.length, m = Math.floor(q / n), j = q - m * n; let a = 0; for (let i = 0; i < j; i++) a += A[i][1]; return m * this.T + a + this.from + 0.12 * Math.min(A[j][1], A[(j + n - 1) % n][1]) * (2 * hash(this.S, q, 7) - 1); }
  private act(t: Sec) { let q = Math.floor((t - this.from) / this.T) * this.land.acts.length - 1; while (this.edge(q + 1) <= t) q++; return q; }
  private who(q: number): Element { const n = this.land.acts.length; return this.land.acts[q - Math.floor(q / n) * n][0]; }
  leads(t: Sec): Element { return this.who(this.act(t)); }
  /** how much each has to say, 0 to 1 */
  mood(what: Element, t: Sec): number { const q = this.act(t); if (this.who(q) !== what) return 0.2; const a = this.edge(q), u = (t - a) / (this.edge(q + 1) - a); return 0.2 + 0.8 * sm(0, 0.3, u) * (1 - sm(0.72, 1, u)); }

  // ---- Wind
  /** (a wind that turns: which way it blows at a moment, and how strong a wind it is by then) */
  private face(t: Sec) { const W = this.land.turns; if (!W) return; const K = W.at, u = ((t % W.round) + W.round) % W.round; let i = K.length - 1; while (i > 0 && K[i][0] > u) i--; const a = K[i], b = K[(i + 1) % K.length], k = sm(0, 1, (u - a[0]) / Math.max(1, (b[0] > a[0] ? b[0] : b[0] + W.round) - a[0])); this.c = Math.cos(a[1]); this.s = Math.sin(a[1]); this.force = a[2] + (b[2] - a[2]) * k; }
  /** gust n: when its front passes the middle of the land, how strong it is, its own number, and how far off the wind's usual way it blows */
  private at(n: number) { return (n + 0.6 * hash(this.S, n, 21) - 0.3) * GAP; }
  private power(n: number) { return this.force * (0.4 + 0.95 * this.mood('wind', this.at(n))) * (0.7 + 0.3 * hash(this.S, n, 22)); }
  private own(n: number) { return TAU * hash(this.S, n, 23); }
  private veer(n: number) { return 0.7 * (hash(this.S, n, 24) - 0.5); }
  private calm(t: Sec) { return this.force * (0.15 + 0.07 * this.mood('wind', t)); }
  /** the breath of wind that answers a finger on the sky: how far its front has come, how strong it is, and its own number, which makes it strongest where it was asked for. One at a time: the wind has only so much breath */
  private sigh(t: Sec): [number, number, number] | null { const M = this.sighs; let i = M.length - 1; while (i >= 0 && M[i].at >= t) i--; const m = M[i], u = m ? t - m.at : SIGH; return u >= SIGH ? null : [m.x * this.c + m.z * this.s + 6 + SPEED * u, this.land.force * 0.7 * sm(0, 0.5, u) * (1 - sm(SIGH - 4, SIGH, u)), (TAU / 4 - (m.z * this.c - m.x * this.s) / 31) / 2.3]; }
  private sighs: Mark[] = [];
  wind(x: number, z: number, t: Sec) { this.face(t); const { c, s } = this, a = x * c + z * s, o = z * c - x * s, u = t - a / SPEED, n = Math.floor(u / GAP), y = this.sighs.length ? this.sigh(t) : null; let X = 0, Z = 0, l = 0; for (let i = y ? 0 : 1; i < 4; i++) { const g = n - 2 + i, b = (i ? SPEED * (t - this.at(g)) : y![0]) - a, much = i ? this.power(g) : y![1], h = shape(b, o, i ? this.own(g) : y![2]); l = Math.max(l, lull(b) * Math.min(1, 4 * much)); if (h <= 0) continue; const p = h * much, v = i ? this.veer(g) : 0, k = Math.cos(v), m = Math.sin(v); X += p * (c * k - s * m); Z += p * (s * k + c * m); }
    const b = this.calm(t) * (1 + 0.4 * Math.sin(u * 0.37 + 1.3) + 0.25 * Math.sin(u * 0.83)) * (1 - 0.6 * l); X += b * c; Z += b * s; const g = Math.hypot(X, Z); return { x: X / g, z: Z / g, gust: Math.min(1.5, g) }; }
  /** for the graphics card: gW (the wind's way, how hard it blows between gusts, the clock), and gG: the gusts about a place, or three of them and a breath (how far its front has come, how strong, its own number, its veer) */
  gusts(t: Sec, x = 0, z = 0): { gW: Float32Array; gG: Float32Array } { this.face(t); const G = new Float32Array(16), a = x * this.c + z * this.s, n = Math.floor((t - a / SPEED) / GAP), y = this.sigh(t); for (let i = 0; i < 4; i++) { const g = n - 1 + i; G.set(i === 3 && y ? [...y, 0] : [SPEED * (t - this.at(g)), this.power(g), this.own(g), this.veer(g)], i * 4); } return { gW: Float32Array.of(this.c, this.s, this.calm(t), t), gG: G }; }

  // ---- What touches the land
  /** a foot has come down (`hip`: how high the hips above it are), a drop has fallen, or a finger has touched. Kept in order; the oldest are let go. `wet`: whether that was in the water, for whoever knows the ground */
  put(what: Mark['what'], x: number, z: number, at: Sec, hip = 0.65, wet = this.land.level !== null && Math.abs(z - this.land.bed(x)) < this.land.wide) { const m: Mark = { what, x, z, at, wet, big: what === 'step' ? 0.05 + 0.09 * hip : what === 'drop' ? 0.03 : 0.08, heavy: what === 'step' ? sm(1, 3.6, hip) : 0 }; if (what === 'breath') { if (!this.sighs.some(o => Math.abs(o.at - at) < SIGH)) { this.sighs.push(m); this.sighs.sort((a, b) => a.at - b.at); } return; } let i = this.marks.length; this.marks.push(m); while (i > 0 && this.marks[i - 1].at > at) { this.marks[i] = this.marks[i - 1]; i--; } this.marks[i] = m; if (this.marks.length > KEEP) this.marks.shift(); }

  // ---- Water
  /** which way it slides, metres a second: along its bed, slower towards its banks, and round the stones that stand in it */
  private slide(x: number, z: number): [number, number] { const L = this.land; if (L.level === null) return [0, 0]; const k = (L.bed(x + 0.5) - L.bed(x - 0.5)), l = Math.hypot(1, k), off = (z - L.bed(x)) / L.wide, v = L.flow * (1 - 0.8 * sm(0.2, 1, Math.abs(off))); let dx = v / l, dz = v * k / l; const U = dx, W = dz; for (const p of L.stones ?? []) { const X = x - p.x, Z = z - p.z, d = X * X + Z * Z; if (d > 36 * p.r * p.r) continue; if (d < p.r * p.r) return [0, 0]; const e = p.r * p.r / (d * d); dx -= e * (U * (X * X - Z * Z) + 2 * W * X * Z); dz -= e * (2 * U * X * Z - W * (X * X - Z * Z)); } return [dx, dz]; }
  water(x: number, z: number, t: Sec) { const L = this.land; if (L.level === null) return { y: -99, dx: 0, dz: 0 }; const [dx, dz] = this.slide(x, z), g = this.wind(x, z, t).gust, { c, s } = this, a = x * c + z * s, o = z * c - x * s;
    // (small waves run before the wind, and a gust roughens the water as it crosses it)
    let y = L.level + (0.003 + 0.02 * g * g) * (Math.sin(1.9 * a + 0.4 * o - 4.3 * t) + 0.6 * Math.sin(3.1 * a - 1.1 * o - 5.6 * t + 1) + 0.4 * Math.sin(5.3 * a + 2.3 * o - 7.5 * t + 2)) + this.rain(x, z, t);
    for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i], u = t - m.at; if (u >= RING) break; if (u <= 0 || !m.wet) continue; const [fx, fz] = this.slide(m.x, m.z); y += ring(Math.hypot(x - m.x - fx * u, z - m.z - fz * u), SPREAD * u, strong(u, m.big)); } return { y, dx, dz }; }
  /** rain: in each metre of water a drop now and then, each with its ring */
  private rain(x: number, z: number, t: Sec) { const r = this.land.rain * (0.4 + 0.6 * this.mood('water', t)); if (r <= 0) return 0; let y = 0; const i0 = Math.floor(x), j0 = Math.floor(z), n0 = Math.floor(t / 1.6); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (let n = n0 - 1; n <= n0; n++) { const q = Math.imul(i, 7919) + j | 0; if (hash(q, n, 31) > r) continue; const u = t - (n + 0.5 * hash(q, n, 32)) * 1.6, d = Math.hypot(x - i - hash(q, n, 33), z - j - hash(q, n, 34)); y += ring(d, SPREAD * u, strong(u, 0.03) * (1 - sm(0.8, 1.6, u))); } return y; }
  /** the strongest rings on the water now, for whoever paints it (and for gR): where each is, how wide it has grown, how strong it is. One that has to make room for a stronger one fades out; it does not vanish */
  rings(t: Sec, most = 6): [x: number, z: number, wide: number, strong: number][] { const R: [number, number, number, number][] = []; for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i], u = t - m.at; if (u >= RING) break; if (u <= 0 || !m.wet) continue; const [fx, fz] = this.slide(m.x, m.z); R.push([m.x + fx * u, m.z + fz * u, SPREAD * u, strong(u, m.big)]); } R.sort((a, b) => b[3] - a[3]); const left = R[most]?.[3] ?? 0; R.length = Math.min(R.length, most); for (const r of R) r[3] -= left; return R; }

  // ---- Earth
  /** how much the ground gives: by what it is, and more where it is wet: at the water's edge, and in the rain */
  soft(x: number, z: number) { const L = this.land, w = L.level === null ? 0 : 1 - sm(L.wide * 0.9, L.wide * 1.7, Math.abs(z - L.bed(x))); return cl(L.soil + (1 - L.soil) * Math.max(0.85 * w, 0.3 * L.rain)); }
  earth(x: number, z: number, t: Sec) { let shake = 0; for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i], a = t - m.at - Math.hypot(x - m.x, z - m.z) / 160; if (t - m.at > 2.5) break; if (!m.heavy || a <= 0) continue; shake += m.heavy * Math.exp(-Math.hypot(x - m.x, z - m.z) / (4 + 10 * m.heavy)) * (1 - Math.exp(-a / 0.03)) * Math.exp(-a / 0.28); } return { soft: this.soft(x, z), shake: Math.min(1, shake) }; }

  // ---- Fire
  /** the strike of lightning in the nth stretch of time, if there is one: when, where and how bright. Never near, and a slow bloom behind the hills, not a flicker: nobody is to be frightened or made ill by it */
  private strike(n: number): { at: Sec; x: number; z: number; far: number; much: number } | null { const F = this.land.fire; if (F?.kind !== 'lightning') return null; const at = (n + 0.2 + 0.5 * hash(this.S, n, 41)) * 19; if (hash(this.S, n, 42) > 0.05 + 0.9 * (this.mood('fire', at) - 0.2) / 0.8) return null; const a = Math.atan2(F.z, F.x) + 0.7 * (hash(this.S, n, 43) - 0.5), far = Math.hypot(F.x, F.z) * (0.75 + 0.7 * hash(this.S, n, 44)); return { at, x: Math.cos(a) * far, z: Math.sin(a) * far, far, much: Math.min(1, Math.sqrt(1500 / far)) }; }
  fire(t: Sec): Fire | null { const F = this.land.fire; if (!F) return null; const m = this.mood('fire', t); if (F.kind === 'lightning') { const n = Math.floor(t / 19); for (let g = n; g >= n - 1; g--) { const s = this.strike(g), u = s ? t - s.at : -1; if (s && u > 0 && u < 4) return { kind: 'lightning', x: s.x, z: s.z, heat: s.much * (sm(0, 0.18, u) * Math.exp(-Math.max(0, u - 0.18) / 0.5) + 0.3 * sm(0.9, 1.15, u) * Math.exp(-Math.max(0, u - 1.15) / 0.5)) * (1 - sm(3, 4, u)) }; } return null; }
    // (the others breathe: coals glow when a gust crosses them, a line of burning leans and creeps the way the wind goes, a mountain takes half a minute over each breath)
    const g = this.wind(F.x, F.z, t).gust, soft = 0.5 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 0.71 + 1) + 0.25 * Math.sin(t * 1.27 + 2); if (F.kind === 'mountain') return { ...F, heat: 0.25 + 0.35 * m + 0.2 * Math.sin(t * TAU / 27) * Math.sin(t * TAU / 71 + 1) }; if (F.kind === 'wildfire') { const d = 40 * Math.sin(t / 97) + 25 * Math.sin(t / 41); return { kind: F.kind, x: F.x + d * this.c, z: F.z + d * this.s, heat: cl(0.3 + 0.35 * m + 0.25 * g + 0.08 * (soft - 0.5)) }; } return { ...F, heat: cl(F.kind === 'embers' ? 0.25 + 0.2 * m + 0.5 * g : 0.5 + 0.15 * m + 0.2 * g + 0.2 * (soft - 0.5)) }; }
  /** the thunder that reaches a place between two moments: it comes after its light, a second for every 343 metres. As events, for the minds of all who hear it */
  heard(from: Sec, to: Sec, x = 0, z = 0): Event[] { const E: Event[] = []; if (this.land.fire?.kind === 'lightning') for (let n = Math.floor(from / 19) - 1; n * 19 < to; n++) { const s = this.strike(n); if (!s) continue; const at = s.at + Math.hypot(s.x - x, s.z - z) / 343; if (at >= from && at < to) E.push({ at, what: 'thunder', x: s.x, z: s.z }); } return E; }
}
export const elements = (land: string | Partial<Land>, seed: number, own?: Partial<Land>) => new LandElements(land, seed, own);
