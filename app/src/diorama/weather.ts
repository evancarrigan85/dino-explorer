// The land as a character (Evan, 21 Dec 2026: “the land itself is too sterile it needs to be its own character … a real character”). A scene has
// `acts`: a slow play the land goes through and begins again, each act a set of measures (how low and warm the light, how much wind, cloud, rain, mist
// and blown sand) with a line that says what the land is doing and the decision of the brief it rests on. Between two acts the measures slide.
// Everything is worked out from the clock (no chance), and a reader who asks for less motion sees the first act, still. No flashes, ever.
import { hash, type Lay } from './scene';
import type { View } from './draw';

export interface Act { at: number; say: string; from: string; sun?: number; wind?: number; cloud?: number; rain?: number; mist?: number; dust?: number; flood?: number }
export interface Mood { sun: number; wind: number; cloud: number; rain: number; mist: number; dust: number; flood: number; act: Act }
const KEYS = ['sun', 'wind', 'cloud', 'rain', 'mist', 'dust', 'flood'] as const, TAU = Math.PI * 2, ease = (u: number) => u * u * (3 - 2 * u);

/** the land's mood at a clock time: `sun` 0 (low, gold) to 1 (high, white), the rest 0 to 1 */
export function mood(L: Lay, t: number): Mood | null { const A = L.scene.acts; if (!A || !A.length) return null; const all = L.scene.acts_s || 150, u = ((t % all) + all) % all; let i = A.length - 1; while (i > 0 && A[i].at > u) i--;
  const a = A[i], b = A[(i + 1) % A.length], end = i + 1 < A.length ? b.at : all, f = ease(Math.max(0, Math.min(1, ((u - a.at) / (end - a.at) - 0.45) / 0.55))), m = { act: f > 0.6 ? b : a } as Mood;   // (an act holds, then turns into the next)
  for (const k of KEYS) { const d = k === 'sun' ? 0.7 : 0; m[k] = (a[k] ?? d) * (1 - f) + (b[k] ?? d) * f; } return m; }

/** how far a standing tree leans at (x, y): gusts cross the ground as long waves, down the wind */
export const gust = (m: Mood | null, x: number, y: number, t: number) => m ? m.wind * (0.35 + 0.65 * Math.sin(x * 0.045 - y * 0.02 - t * 1.5) ** 2) * (0.8 + 0.2 * Math.sin(t * 2.3 + x)) : 0;

let puff: HTMLCanvasElement | null = null;
const cloudOf = () => { if (puff) return puff; puff = document.createElement('canvas'); puff.width = puff.height = 256; const c = puff.getContext('2d')!; for (let i = 0; i < 26; i++) { const a = hash(i, 1, 201) * TAU, d = 74 * Math.sqrt(hash(i, 2, 201)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.7, r = 26 + 26 * hash(i, 3, 201), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } return puff; };
let dark: HTMLCanvasElement | null = null;
const shade = () => { if (dark) return dark; const s = cloudOf(); dark = document.createElement('canvas'); dark.width = dark.height = 256; const c = dark.getContext('2d')!; c.drawImage(s, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0e1730'; c.fillRect(0, 0, 256, 256); return dark; };

type Put = (x: number, y: number) => [number, number];
// things tied to the ground on a drifting square lattice `G` metres wide: each keeps its place in the pattern as the pattern moves down the wind
function drift(v: View, P: Put, G: number, dx: number, dy: number, sd: number, each: (sx: number, sy: number, h: (k: number) => number) => void) {
  const R = Math.hypot(v.w, v.h) / 2 / v.ppm + G, i0 = Math.floor((v.cx - dx - R) / G), i1 = Math.ceil((v.cx - dx + R) / G), j0 = Math.floor((v.cy - dy - R) / G), j1 = Math.ceil((v.cy - dy + R) / G);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = (k: number) => hash(i, j, sd + k), [sx, sy] = P((i + h(0)) * G + dx, (j + h(1)) * G + dy); each(sx, sy, h); } }

/** what lies on the ground, before anything that stands: the shadows of clouds, the wind's marks */
export function onGround(c: CanvasRenderingContext2D, L: Lay, v: View, P: Put, m: Mood | null, t: number) { if (!m) return; const wx = Math.cos(v.rot), wy = Math.sin(v.rot);   // (the wind blows from left to right across the page, for the trees, the sand and the clouds alike)
  if (m.flood > 0.02) for (const s of L.swales) { // the flood: brown water comes down the dry channels, from the head of each, then sinks away
      const n = Math.max(2, Math.round(s.length * Math.min(1, m.flood * 1.6))), l: [number, number][] = [], r: [number, number][] = [], at = (i: number) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
      for (let i = 0; i < n; i++) { const [fx, fy] = at(i), w = s[i][2] * 0.92 * Math.min(1, 0.35 + m.flood) * Math.min(1, (n - i) / 5) * (0.86 + 0.2 * hash(i, 3, 301)); l.push(P(s[i][0] - fy * w, s[i][1] + fx * w)); r.push(P(s[i][0] + fy * w, s[i][1] - fx * w)); }
      const all = [...l, ...r.reverse()]; c.beginPath(); all.forEach((p, i) => { const q = all[(i + 1) % all.length], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (i) c.quadraticCurveTo(p[0], p[1], x, y); else c.moveTo(x, y); }); c.closePath(); c.globalAlpha = Math.min(0.92, m.flood * 2); c.fillStyle = '#5d6a62'; c.fill(); c.save(); c.clip(); c.lineCap = 'round';
      for (const [k, col] of [[0, '#4a5a58'], [1, '#87907c'], [2, '#e6e2cc']] as [number, string][]) { c.strokeStyle = col; c.lineWidth = k === 2 ? 1.3 : 1.7; c.beginPath(); for (let j = 0; j < (k === 2 ? 90 : 420); j++) { const u = (hash(j, k, 303) * s.length + t * (3.4 + 1.6 * hash(j, k, 305)) * 1.2) % s.length, i = Math.floor(u); if (i >= n) continue; const [fx, fy] = at(i), o = (hash(j, k, 307) * 2 - 1) * s[i][2], e = 0.5 + 0.7 * hash(j, k, 309), nx = s[Math.min(s.length - 1, i + 1)], x = s[i][0] + (nx[0] - s[i][0]) * (u - i) - fy * o, y = s[i][1] + (nx[1] - s[i][1]) * (u - i) + fx * o; c.moveTo(...P(x - fx * e, y - fy * e)); c.lineTo(...P(x + fx * e, y + fy * e)); } c.stroke(); }
      c.restore(); c.globalAlpha = 1; }
  if (m.wind > 0.05) { // gusts: pale strokes that run over land and ruffle water, close together where a gust is passing
    c.lineCap = 'round'; for (const [k, col] of [[0, '#fff3d6'], [1, 'rgba(30,34,44,1)']] as [number, string][]) { c.strokeStyle = col; c.lineWidth = 1.2; c.globalAlpha = (k ? 0.16 : 0.34) * Math.min(1, m.wind * 1.4); c.beginPath(); const G = 15 / v.ppm;
      drift(v, P, G, (t * 5.5 + k * 3) * wx, (t * 5.5 + k * 3) * wy, 210 + k * 9, (sx, sy, h) => { const front = Math.sin((sx * 0.9 + sy * 0.35) / 90 - t * 0.9 + 2.2 * h(4)); if (h(2) > 0.5 * m.wind || front < 0.45) return; const a = (h(3) - 0.5) * 0.3, l = 4 + 9 * h(5); c.moveTo(sx - Math.cos(a) * l, sy - Math.sin(a) * l); c.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); }); c.stroke(); } c.globalAlpha = 1; }
  if (m.rain > 0.05) { c.strokeStyle = 'rgba(226,238,240,.6)'; c.lineWidth = 1; c.beginPath(); const G = 24 / v.ppm;   // rain on the ground and the water: rings that open and go
    drift(v, P, G, 0, 0, 240, (sx, sy, h) => { const n = t * (0.9 + 0.5 * h(4)) + h(3), f = n - Math.floor(n); if (hash(Math.floor(n), Math.floor(h(5) * 1e6), 7) > 0.8 * m.rain) return; const g = 2 + 7 * f, x = sx + 16 * (hash(Math.floor(n), Math.floor(h(5) * 1e6), 8) - 0.5); if (f > 0.75) return; c.moveTo(x + g, sy); c.ellipse(x, sy, g, g * 0.5, 0, 0, TAU); }); c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1; }
}
/** what hangs over everything: cloud shadow, mist, blown sand, rain, and the light itself */
export function overAll(c: CanvasRenderingContext2D, L: Lay, v: View, P: Put, m: Mood | null, t: number) { if (!m) return; const land = L.scene.land || 'sand';
  if (m.cloud > 0.02) { const G = 74; c.globalAlpha = Math.min(1, 0.25 + 0.75 * m.cloud) * Math.min(1, m.cloud * 3) * 0.5; drift(v, P, G, t * 3 * Math.cos(v.rot), t * 3 * Math.sin(v.rot), 250, (sx, sy, h) => { if (h(2) > 0.22 + 0.7 * m.cloud) return; const s = G * (1.1 + 0.9 * h(3)) * v.ppm; if (sx < -s || sx > v.w + s || sy < -s || sy > v.h + s) return; c.drawImage(shade(), sx - s / 2, sy - s * 0.4, s, s * 0.8); }); c.globalAlpha = 1; }
  if (m.mist > 0.02) { const G = 11; drift(v, P, G, t * 0.5 * Math.cos(v.rot), t * 0.5 * Math.sin(v.rot), 270, (sx, sy, h) => { const [x, y] = [v.cx + ((sx - v.w / 2) * Math.cos(v.rot) + (sy - v.h / 2) * Math.sin(v.rot)) / v.ppm, v.cy + ((sx - v.w / 2) * Math.sin(v.rot) - (sy - v.h / 2) * Math.cos(v.rot)) / v.ppm], wet = L.wet(x, y); const k = wet > 0 ? 1 : 0.3; if (h(2) > 0.7) return; const s = G * (2 + 2.4 * h(3)) * v.ppm; c.globalAlpha = m.mist * k * (0.24 + 0.12 * Math.sin(t * 0.25 + 6 * h(4))); c.drawImage(cloudOf(), sx - s / 2, sy - s * 0.14, s, s * 0.28); }); c.globalAlpha = 1; }
  if (m.dust > 0.02) { c.fillStyle = land === 'dunes' ? '#c9743f' : '#d9bb82'; c.globalAlpha = 0.3 * m.dust; c.fillRect(0, 0, v.w, v.h); c.lineCap = 'round'; c.strokeStyle = land === 'dunes' ? '#f3c79a' : '#f6e6bd'; for (const w of [0, 1]) { c.lineWidth = 1 + w; c.globalAlpha = (0.55 - 0.2 * w) * m.dust; c.beginPath(); const n = Math.round(v.w * v.h / 1500);
      for (let i = 0; i < n; i++) { const sp = 150 + 170 * hash(i, w, 281), x = (hash(i, w, 283) * (v.w + 200) + t * sp) % (v.w + 200) - 100, y = hash(i, w, 285) * v.h + 9 * Math.sin(x / 60 + i), l = 12 + 34 * hash(i, w, 287); if (Math.sin(y / 46 + t * 0.7 + 1.3 * w) < 0.15) continue; c.moveTo(x, y); c.lineTo(x - l, y + 2.5); } c.stroke(); } c.globalAlpha = 1; }
  if (m.rain > 0.02) { c.strokeStyle = '#dbe6ea'; c.lineWidth = 1.1; c.globalAlpha = 0.42 * Math.min(1, m.rain * 1.3); c.beginPath(); const n = Math.round(v.w * v.h / 900 * m.rain); for (let i = 0; i < n; i++) { const sp = 620 + 240 * hash(i, 1, 291), y = (hash(i, 2, 291) * (v.h + 80) + t * sp) % (v.h + 80) - 40, x = ((hash(i, 3, 291) * (v.w + 200) + y * 0.24) % (v.w + 200)) - 60, l = 9 + 9 * hash(i, 4, 291); c.moveTo(x, y); c.lineTo(x - l * 0.24, y - l); } c.stroke(); c.globalAlpha = 1; }
  // the light: gold and long when the sun is low, grey-blue under a storm; the edges of the picture fall away a little
  const gold = (1 - m.sun) * (1 - m.cloud * 0.8), grey = Math.min(0.72, m.cloud * 0.55 + m.rain * 0.25);
  if (gold > 0.02) { const g = c.createLinearGradient(0, v.h, v.w, 0); g.addColorStop(0, 'rgba(255,176,84,' + (0.42 * gold).toFixed(3) + ')'); g.addColorStop(0.55, 'rgba(255,140,90,' + (0.16 * gold).toFixed(3) + ')'); g.addColorStop(1, 'rgba(58,46,120,' + (0.4 * gold).toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); }
  if (grey > 0.02) { c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(92,112,146,' + (0.62 * grey).toFixed(3) + ')'; c.fillRect(0, 0, v.w, v.h); c.globalCompositeOperation = 'source-over'; }
}
