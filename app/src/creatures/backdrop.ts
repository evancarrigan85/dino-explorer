// The ground a creature stands on, on its own card: a quiet, imagined piece of country in the scenes' own dabs of paint. Low light, far trees,
// bare earth and low plants (no grass: it had hardly begun when these animals lived). Fixed marks, so the same card is always the same.
import { hash, mix } from './draw';
const LOOKS: Record<string, { sky: [string, string]; far: string; mid: string; ground: string; dark: string; leaf: string }> = {
  flood: { sky: ['#8fb0b4', '#f2dfb4'], far: '#8ea59a', mid: '#5f7a5c', ground: '#c2a670', dark: '#8a7048', leaf: '#6d8a48' },
  swamp: { sky: ['#7fa08c', '#e8dfae'], far: '#6f8f78', mid: '#3f6248', ground: '#7d7a4e', dark: '#4c5236', leaf: '#4f7d3a' },
  cold: { sky: ['#93aebc', '#efe3c8'], far: '#a9bac0', mid: '#7d8a78', ground: '#b9ac84', dark: '#85805c', leaf: '#7f8a58' },
  dry: { sky: ['#9dbccb', '#f7dcae'], far: '#c99a72', mid: '#a8734c', ground: '#dcb27c', dark: '#a97a4c', leaf: '#8f8a4c' },
};
export function backdrop(c: CanvasRenderingContext2D, look: string, w: number, h: number) {
  if (look === 'sea') return sea(c, w, h);
  const L = LOOKS[look] || LOOKS.flood, hz = h * 0.66, g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const dab = (x: number, y: number, l: number, t: number, a: number, col: string) => { c.strokeStyle = col; c.lineWidth = t; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); c.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); c.stroke(); };
  for (let i = 0; i < 90; i++) { const y = hash(i, 1) * hz * 0.9; c.globalAlpha = 0.22; dab(hash(i, 2) * w, y, 30 + hash(i, 3) * 60, 5 + hash(i, 4) * 6, 0, mix(L.sky[0], '#fff4d8', hash(i, 5) * 0.7 * y / hz + 0.15)); } c.globalAlpha = 1;
  const ridge = (base: number, amp: number, k: number, col: string) => { const top = (x: number) => base - amp * (0.5 + 0.3 * Math.sin(x / w * 5 + k) + 0.2 * Math.sin(x / w * 13 + k * 3)); c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, top(x)); c.lineTo(w, h); c.fill(); for (let i = 0; i < w / 4; i++) { const x = hash(i, k) * w, y = top(x) + hash(i, k + 1) * amp; dab(x, y, 9 + hash(i, k + 2) * 9, 3, look === 'dry' ? 0 : -0.5, mix(col, hash(i, k + 3) > 0.5 ? '#fff0c8' : '#2a3438', 0.14)); } return top; };
  ridge(hz, h * 0.16, 1, mix(L.far, L.sky[1], 0.45)); const top = ridge(hz + 2, h * 0.09, 4, mix(L.mid, L.sky[1], 0.25));
  if (look !== 'dry') for (let i = 0; i < 16; i++) { const x = hash(i, 21) * w, y = top(x) + 6, H = h * (0.1 + 0.12 * hash(i, 22)), col = mix(L.mid, L.sky[1], 0.1 + 0.2 * hash(i, 23)); dab(x, y - H / 2, H, 2, Math.PI / 2, mix(col, '#3a2c20', 0.5)); for (let k = 0; k < 7; k++) { const u = k / 7; for (const s of [-1, 1]) dab(x + s * (1 - u) * H * 0.14, y - H * (0.25 + 0.72 * u), H * 0.28 * (1 - u * 0.75), 3, s * 0.35, mix(col, k % 2 ? '#e8d890' : '#20302a', 0.16)); } }
  c.fillStyle = L.ground; c.fillRect(0, hz, w, h - hz);
  for (let i = 0; i < w * 1.3; i++) { const v = Math.pow(hash(i, 31), 0.8), y = hz + v * (h - hz), s = 0.35 + v; dab(hash(i, 32) * w, y, (12 + hash(i, 33) * 18) * s, (3 + hash(i, 34) * 3) * s, (hash(i, 35) - 0.5) * 0.12, mix(L.ground, hash(i, 36) > 0.45 ? '#fff0cc' : L.dark, 0.12 + hash(i, 37) * 0.3)); }
  for (let i = 0; i < 9; i++) { const v = i < 5 ? 0.12 + 0.2 * hash(i, 41) : 0.93, x = i < 5 ? hash(i, 42) * w : (i % 2 ? 0.02 + 0.13 * hash(i, 42) : 0.86 + 0.13 * hash(i, 42)) * w, y = hz + v * (h - hz), s = (i < 5 ? 0.35 : 1) * h * 0.09; for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * 0.24, l = s * (0.8 + 0.4 * hash(i, k)); c.strokeStyle = mix(L.leaf, k % 2 ? '#e4dc8c' : '#24341f', 0.22); c.lineWidth = Math.max(1.4, s * 0.09); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.9, x + Math.cos(a) * l * 1.25, y + Math.sin(a) * l * 0.62); c.stroke(); } }
  const s = c.createLinearGradient(0, h * 0.8, 0, h); s.addColorStop(0, 'rgba(16,14,12,0)'); s.addColorStop(1, 'rgba(16,14,12,.35)'); c.fillStyle = s; c.fillRect(0, h * 0.8, w, h * 0.2);
}
// open water, seen from the side: light from above, slanting beams, the sea floor far below
function sea(c: CanvasRenderingContext2D, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a8d6cf'); g.addColorStop(0.35, '#5fa3ab'); g.addColorStop(1, '#1f5068'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const x = w * (hash(i, 61) * 1.1 - 0.05), k = w * (0.03 + 0.05 * hash(i, 62)), b = c.createLinearGradient(0, 0, 0, h * 0.85); b.addColorStop(0, 'rgba(255,250,214,.3)'); b.addColorStop(1, 'rgba(255,250,214,0)'); c.fillStyle = b; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + k, 0); c.lineTo(x + k * 1.6 - h * 0.35, h); c.lineTo(x - h * 0.35 - k * 0.6, h); c.fill(); }
  for (let i = 0; i < w * 0.8; i++) { const v = hash(i, 71), y = v * h, s = 0.6 + 0.6 * hash(i, 73); c.globalAlpha = 0.16; c.strokeStyle = hash(i, 74) > 0.5 ? '#d8f0dc' : '#123a50'; c.lineWidth = (2 + 3 * hash(i, 75)) * s; c.beginPath(); const x = hash(i, 72) * w, l = (10 + 20 * hash(i, 76)) * s; c.moveTo(x, y); c.lineTo(x + l, y + (hash(i, 77) - 0.5) * 3); c.stroke(); } c.globalAlpha = 1;
  c.fillStyle = '#1b4254'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, h * (0.93 - 0.03 * Math.sin(x / w * 7 + 1) - 0.015 * Math.sin(x / w * 19))); c.lineTo(w, h); c.fill();
}
