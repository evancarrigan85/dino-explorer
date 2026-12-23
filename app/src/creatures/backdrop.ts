// The ground a creature stands on, on its own card: a quiet, imagined piece of country in the scenes' own dabs of paint. Low light, far trees,
// bare earth and low plants (no grass: it had hardly begun when these animals lived). Fixed marks, so the same card is always the same.
import { hash, mix } from './draw';
const LOOKS: Record<string, { sky: [string, string]; far: string; mid: string; ground: string; dark: string; leaf: string }> = {
  flood: { sky: ['#8fb0b4', '#f2dfb4'], far: '#8ea59a', mid: '#5f7a5c', ground: '#c2a670', dark: '#8a7048', leaf: '#6d8a48' },
  swamp: { sky: ['#7fa08c', '#e8dfae'], far: '#6f8f78', mid: '#3f6248', ground: '#7d7a4e', dark: '#4c5236', leaf: '#4f7d3a' },
  river: { sky: ['#93b8c0', '#f6dfae'], far: '#9fae90', mid: '#6b8a5c', ground: '#c8a874', dark: '#94744a', leaf: '#6d8f48' },
  cold: { sky: ['#93aebc', '#efe3c8'], far: '#a9bac0', mid: '#7d8a78', ground: '#b9ac84', dark: '#85805c', leaf: '#7f8a58' },
  savanna: { sky: ['#8fb4cb', '#f7deae'], far: '#a7a18a', mid: '#8f8a58', ground: '#d0b06c', dark: '#9a7a44', leaf: '#a39a4e' },   // (open grass with scattered trees)
  dry: { sky: ['#9dbccb', '#f7dcae'], far: '#c99a72', mid: '#a8734c', ground: '#dcb27c', dark: '#a97a4c', leaf: '#8f8a4c' },
};
type Part = 'sky' | 'hills' | 'ground' | 'plants';
/** the country in layers, each a picture that joins on to itself, so it can pass by as the animal walks: far things slowly, the ground at its feet as fast as its step */
export function country(look: string, w: number, h: number, dpr: number) {
  const W = Math.round(w * 1.6), pic = (part: Part, wide: number) => { const cv = document.createElement('canvas'); cv.width = Math.round(wide * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext('2d')!; for (const k of part === 'sky' ? [0] : [-1, 0, 1]) { c.setTransform(dpr, 0, 0, dpr, k * wide * dpr, 0); if (look === 'sea') sea(c, wide, h, part); else backdrop(c, look, wide, h, part); } return cv; };
  const sky = pic('sky', w), hills = pic('hills', W), ground = pic('ground', W), plants = look === 'sea' ? null : pic('plants', W), hz = h * 0.66, feet = h * 0.9;
  return (c: CanvasRenderingContext2D, x: number) => {   // x: how far the ground at its feet has passed, px
    const at = (im: HTMLCanvasElement, k: number, y0: number, y1: number) => { const o = ((x * k) % W + W) % W, sy = Math.round(y0 * dpr), sh = Math.round(y1 * dpr) - sy; if (sh <= 0) return; for (const dx of [-o, W - o]) if (dx < w) c.drawImage(im, 0, sy, im.width, sh, dx, sy / dpr, W, sh / dpr); };
    c.drawImage(sky, 0, 0, w, h); at(hills, look === 'sea' ? 1 : 0.08, 0, h); if (look === 'sea') { at(ground, 0.3, 0, h); return; }
    for (let y = Math.floor(hz); y < h; y += 3) at(ground, Math.max(0.1, 0.1 + 0.9 * (y + 1.5 - hz) / (feet - hz)), y, Math.min(h, y + 3));
    at(plants!, 0.3, 0, hz + (h - hz) * 0.4); const s = c.createLinearGradient(0, h * 0.8, 0, h); s.addColorStop(0, 'rgba(16,14,12,0)'); s.addColorStop(1, 'rgba(16,14,12,.35)'); c.fillStyle = s; c.fillRect(0, h * 0.8, w, h * 0.2); };
}
function backdrop(c: CanvasRenderingContext2D, look: string, w: number, h: number, part: Part) {
  const L = LOOKS[look] || LOOKS.flood, hz = h * 0.66, TAU = Math.PI * 2;
  if (part === 'sky') { const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  const dab = (x: number, y: number, l: number, t: number, a: number, col: string) => { c.strokeStyle = col; c.lineWidth = t; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); c.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); c.stroke(); };
  if (part === 'sky') for (let i = 0; i < 90; i++) { const y = hash(i, 1) * hz * 0.9; c.globalAlpha = 0.22; dab(hash(i, 2) * w, y, 30 + hash(i, 3) * 60, 5 + hash(i, 4) * 6, 0, mix(L.sky[0], '#fff4d8', hash(i, 5) * 0.7 * y / hz + 0.15)); } c.globalAlpha = 1;
  const ridge = (base: number, amp: number, k: number, col: string) => { const top = (x: number) => base - amp * (0.5 + 0.3 * Math.sin(x / w * TAU + k) + 0.2 * Math.sin(x / w * TAU * 3 + k * 3)); c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, top(x)); c.lineTo(w, h); c.fill(); for (let i = 0; i < w / 4; i++) { const x = hash(i, k) * w, y = top(x) + hash(i, k + 1) * amp; dab(x, y, 9 + hash(i, k + 2) * 9, 3, look === 'dry' ? 0 : -0.5, mix(col, hash(i, k + 3) > 0.5 ? '#fff0c8' : '#2a3438', 0.14)); } return top; };
  if (part === 'sky') { ridge(hz, h * 0.16, 1, mix(L.far, L.sky[1], 0.45)); return; }
  if (part === 'hills') { const top = ridge(hz + 2, h * 0.09, 4, mix(L.mid, L.sky[1], 0.25));
  // (Titanoboa's home was a hot, wet forest of palms and broad leaves (content/sites, Cerrejón): no conifers behind it)
  if (look === 'swamp' || look === 'river') { for (let i = 0; i < 26; i++) { const x = (i + hash(i, 21)) / 26 * w, y = top(x) + 8, H = h * (0.16 + 0.2 * hash(i, 22)), col = mix(L.mid, L.sky[1], 0.05 + 0.35 * hash(i, 23)); dab(x, y - H / 2, H, 3, Math.PI / 2 + (hash(i, 24) - 0.5) * 0.2, mix(col, '#3a2c20', 0.5));
      if (i % 3 === 0) for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.02 + 0.96 * k / 8), l = H * 0.42; c.strokeStyle = mix(col, k % 2 ? '#e8d890' : '#20302a', 0.16); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - H); c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y - H + Math.sin(a) * l * 0.8, x + Math.cos(a) * l, y - H + Math.sin(a) * l * 0.35 + l * 0.15); c.stroke(); }
      else for (let k = 0; k < 24; k++) { const a = hash(i, k + 30) * 6.3, d = Math.sqrt(hash(i, k + 60)) * H * 0.3; dab(x + Math.cos(a) * d * 1.25, y - H * 0.95 + Math.sin(a) * d * 0.75, H * 0.16, H * 0.09, (hash(i, k) - 0.5), mix(col, Math.sin(a) < 0 ? '#e8d890' : '#1c2c24', 0.12 + 0.12 * hash(k, i))); } } }
  else if (look === 'savanna') for (let i = 0; i < 9; i++) { const x = (i + 0.15 + 0.7 * hash(i, 21)) / 9 * w, y = top(x) + 6 + 5 * hash(i, 25), H = h * (0.09 + 0.1 * hash(i, 22)), col = mix(L.mid, L.sky[1], 0.05 + 0.2 * hash(i, 23)), bark = mix(col, '#3a2c20', 0.55);   // (each a bent trunk that forks, under a wide flat crown)
      dab(x, y - H * 0.35, H * 0.7, 2.6, Math.PI / 2 - 0.1, bark); for (const s of [-1, 1]) dab(x + s * H * 0.2, y - H * 0.78, H * 0.5, 1.8, Math.PI / 2 + s * 0.85, bark);
      for (let k = 0; k < 26; k++) { const u = hash(i, k + 30) * 2 - 1, v = hash(i, k + 60); dab(x + u * H * 0.72, y - H * (0.92 + 0.16 * v * (1 - u * u)), H * 0.24, 3.4, u * 0.12, mix(mix(col, '#5d6b34', 0.45), v > 0.5 ? '#f0dc90' : '#26321f', 0.2)); } }
  else if (look === 'flood') for (let i = 0; i < 16; i++) { const x = hash(i, 21) * w, y = top(x) + 6, H = h * (0.1 + 0.12 * hash(i, 22)), col = mix(L.mid, L.sky[1], 0.1 + 0.2 * hash(i, 23)); dab(x, y - H / 2, H, 2, Math.PI / 2, mix(col, '#3a2c20', 0.5)); for (let k = 0; k < 7; k++) { const u = k / 7; for (const s of [-1, 1]) dab(x + s * (1 - u) * H * 0.14, y - H * (0.25 + 0.72 * u), H * 0.28 * (1 - u * 0.75), 3, s * 0.35, mix(col, k % 2 ? '#e8d890' : '#20302a', 0.16)); } }
  return; }
  if (part === 'ground') { c.fillStyle = L.ground; c.fillRect(0, hz, w, h - hz);
  for (let i = 0; i < w * 1.3; i++) { const v = Math.pow(hash(i, 31), 0.8), y = hz + v * (h - hz), s = 0.35 + v; dab(hash(i, 32) * w, y, (12 + hash(i, 33) * 18) * s, (3 + hash(i, 34) * 3) * s, (hash(i, 35) - 0.5) * 0.12, mix(L.ground, hash(i, 36) > 0.45 ? '#fff0cc' : L.dark, 0.12 + hash(i, 37) * 0.3)); }
  }
  if (part === 'plants') for (let i = 0; i < 8; i++) { const v = 0.1 + 0.12 * hash(i, 41), x = hash(i, 42) * w, y = hz + v * (h - hz), s = 0.35 * h * 0.09; for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * 0.24, l = s * (0.8 + 0.4 * hash(i, k)); c.strokeStyle = mix(L.leaf, k % 2 ? '#e4dc8c' : '#24341f', 0.22); c.lineWidth = Math.max(1.4, s * 0.09); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.9, x + Math.cos(a) * l * 1.25, y + Math.sin(a) * l * 0.62); c.stroke(); } }
  if (part === 'ground' && (look === 'swamp' || look === 'river')) for (let i = 0; i < 7; i++) { const x = w * (0.1 + 0.8 * hash(i, 81)), y = hz + (h - hz) * (0.08 + 0.2 * i / 5), l = w * (0.12 + 0.16 * hash(i, 82)); for (let k = 0; k < 8; k++) dab(x + (hash(i, k + 83) - 0.5) * l, y + (hash(i, k + 91) - 0.5) * 5, l * 0.5, 4, 0, mix('#8fae9a', k % 2 ? '#e8dfae' : '#3c5a50', 0.3)); }
}
// open water, seen from the side: light from above, slanting beams, the sea floor far below
function sea(c: CanvasRenderingContext2D, w: number, h: number, part: Part) {
  c.lineCap = 'round';
  if (part === 'sky') { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a8d6cf'); g.addColorStop(0.35, '#5fa3ab'); g.addColorStop(1, '#1f5068'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const x = w * (hash(i, 61) * 1.1 - 0.05), k = w * (0.03 + 0.05 * hash(i, 62)), b = c.createLinearGradient(0, 0, 0, h * 0.85); b.addColorStop(0, 'rgba(255,250,214,.3)'); b.addColorStop(1, 'rgba(255,250,214,0)'); c.fillStyle = b; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + k, 0); c.lineTo(x + k * 1.6 - h * 0.35, h); c.lineTo(x - h * 0.35 - k * 0.6, h); c.fill(); }
  }
  if (part === 'hills') for (let i = 0; i < w * 0.8; i++) { const v = hash(i, 71), y = v * h, s = 0.6 + 0.6 * hash(i, 73); c.globalAlpha = 0.16; c.strokeStyle = hash(i, 74) > 0.5 ? '#d8f0dc' : '#123a50'; c.lineWidth = (2 + 3 * hash(i, 75)) * s; c.beginPath(); const x = hash(i, 72) * w, l = (10 + 20 * hash(i, 76)) * s; c.moveTo(x, y); c.lineTo(x + l, y + (hash(i, 77) - 0.5) * 3); c.stroke(); } c.globalAlpha = 1;
  if (part === 'ground') { c.fillStyle = '#1b4254'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, h * (0.93 - 0.03 * Math.sin(x / w * Math.PI * 2 + 1) - 0.015 * Math.sin(x / w * Math.PI * 6))); c.lineTo(w, h); c.fill(); }
}
