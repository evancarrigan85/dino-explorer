// What flies, seen from above and a little to the south, as everything in a scene is: painted feather by feather (birds) or as skin stretched from a long finger to
// the ankle (pterosaurs, bats), with a body, a neck, a head and a beak of its kind. A wing beats from the shoulder and its hand follows a moment later, so the wing
// rises, folds and spreads; between beats it glides. (Evan, 22 Dec 2026: “It can't be like a cardboard cutout floating around.”) All of it goes by the clock.
// Colours are imagined, as every animal's here are, unless its brief says otherwise.
export interface FlyLook {
  wing: 'feather' | 'skin' | 'bat' | 'insect';
  tone: string; tip?: string; belly?: string; face?: string; nape?: string; beakC?: string; crestC?: string;
  broad?: number;      // how deep the wing is from front to back (1: a gull's)
  slots?: number;      // how many of its last feathers stand apart at the tip, as a soaring eagle's do
  tail?: number; tailW?: number; vane?: boolean;   // how long and wide its tail is; a long thin one with a paddle at its end
  neck?: number; head?: number; beak?: number; hook?: boolean; pouch?: boolean; crest?: number;   // shares of its wingspan
  body?: number; legs?: number; glide?: number;   // how stout it is; how far its feet trail; how much of the time it only glides
}
type C = CanvasRenderingContext2D; type P2 = [number, number];
const TAU = Math.PI * 2, hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a: string, b: string, u: number) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = (s: number) => Math.round((p >> s & 255) + ((q >> s & 255) - (p >> s & 255)) * u); return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; };
const INK = '#1b1712';

export function flier(c: C, L: FlyLook, x: number, y: number, S: number, h: number, t: number, seed: number, span: number, sun: number[], dark?: string) {
  const fx = Math.cos(h), fy = -Math.sin(h), lx = -Math.sin(h), ly = -Math.cos(h), small = S < 26;
  // the beat: small wings beat fast, great ones slowly; it beats for a while, then glides
  const rate = L.wing === 'insect' ? 9 : Math.min(7, 2.3 / Math.sqrt(Math.max(0.05, span))), on = Math.max(0, Math.min(1, (Math.sin(t * 0.37 + seed * 1.7) - (2 * (L.glide ?? 0.5) - 1)) * 2.4)), ph = t * rate * TAU * 0.5 + seed;
  const arm = 0.13 * (1 - on) + on * (0.12 + 0.62 * Math.sin(ph)), hand = 0.2 * (1 - on) + on * (0.1 + 0.8 * Math.sin(ph - 0.85)), fold = on * 0.16 * Math.max(0, Math.cos(ph));
  const at = (u: number, v: number, s: number): P2 => { const a = Math.min(v, 0.19), b = Math.max(0, v - 0.19), V = a * Math.cos(arm) + b * Math.cos(hand) * (1 - fold), up = a * Math.sin(arm) + b * Math.sin(hand), U = u - b * fold * 0.9; return [x + S * (U * fx + V * s * lx), y + S * (U * fy + V * s * ly - up * 0.6)]; };
  const mid = (u: number, v = 0): P2 => [x + S * (u * fx + v * lx), y + S * (u * fy + v * ly)];
  const trace = (P: P2[], close = true) => { c.beginPath(); P.forEach((p, i) => { if (!i) c.moveTo(p[0], p[1]); else { const q = P[(i + 1) % P.length]; if (i === P.length - 1) c.lineTo(p[0], p[1]); else c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } }); if (close) c.closePath(); };
  const line = (a: P2, b: P2, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  const lit = (s: number) => { const d = -(sun[0] * lx * s + sun[1] * ly * s) / (Math.hypot(sun[0], sun[1]) || 1); return Math.max(-1, Math.min(1, d + (Math.sin(arm) > 0 ? -0.25 : 0.25))); };   // (the wing on the sun's side is the paler)
  const out = Math.max(0.7, Math.min(1.7, S * 0.007)), b = L.broad ?? 1; c.lineCap = 'round'; c.lineJoin = 'round';
  const far = ly > 0 ? 1 : -1;   // (the wing nearer the reader is drawn last)
  for (const s of [-far, far]) { const k = lit(s), tone = dark || mix(L.tone, k > 0 ? '#ffe9bd' : '#17141f', Math.abs(k) * (k > 0 ? 0.24 : 0.3)), deep = dark || mix(L.tone, '#17141f', 0.42), tipC = dark || L.tip || deep;
    if (L.wing === 'insect') { for (const [u, sw] of [[0.05, 0.16], [-0.09, -0.12]]) { const a = at(u, 0.02, s), e = at(u + sw * 0.5, 0.5, s), g = at(u - 0.12, 0.42, s), d = at(u - 0.05, 0.02, s); trace([a, e, g, d]); c.globalAlpha = dark ? 1 : 0.72; c.fillStyle = tone; c.fill(); c.globalAlpha = 1; if (!dark && !small) for (let i = 0; i < 6; i++) line(at(u - 0.01 * i, 0.03, s), at(u + sw * 0.4 - 0.03 * i, 0.44, s), 0.7, deep); if (!dark) for (const v of [0.18, 0.33]) line(at(u + sw * v, v, s), at(u + sw * v - 0.1, v + 0.01, s), Math.max(1, S * 0.02), tipC); } continue; }
    if (L.wing !== 'feather') { const bat = L.wing === 'bat', hip: P2 = [-0.13 * b, 0.03], tip = at(-0.05, 0.5, s), wrist = at(0.13, 0.13, s), knuck = at(0.115, 0.2, s), sh = at(0.07, 0.02, s), ank = at(hip[0], hip[1], s);
      const back = bat ? [at(-0.12, 0.38, s), at(-0.055, 0.31, s), at(-0.16, 0.22, s), at(-0.075, 0.15, s), at(-0.17, 0.08, s)] : [at(-0.045, 0.36, s), at(-0.05 * b, 0.22, s), at(-0.1 * b, 0.1, s)];
      const sheet = () => { c.beginPath(); c.moveTo(...sh); c.lineTo(...wrist); c.lineTo(...knuck); c.quadraticCurveTo(...at(0.085, 0.36, s), ...tip); if (bat) { let q = 0; for (; q < back.length - 1; q += 2) c.quadraticCurveTo(...back[q + 1], ...back[q]); c.lineTo(...ank); } else { c.bezierCurveTo(...back[0], ...back[1], ...back[2]); c.lineTo(...ank); } c.lineTo(...mid(-0.02)); c.closePath(); };
      if (!dark) { sheet(); c.strokeStyle = INK; c.lineWidth = out * 2; c.stroke(); } sheet(); c.fillStyle = tone; c.fill();
      if (!dark && !small) { c.save(); sheet(); c.clip(); const n = Math.min(60, Math.round(S * 0.32)); for (let i = 0; i < n; i++) { const v = 0.03 + 0.46 * hash(i, seed + 3), u = 0.12 - 0.26 * hash(i, seed + 5), l = 0.05 + 0.05 * hash(i, seed + 7), q = hash(i, seed + 9); c.globalAlpha = 0.55; line(at(u, v, s), at(u - l, v + 0.05 * (v - 0.15), s), Math.max(1, S * 0.009), q < 0.45 ? deep : q < 0.7 ? mix(L.tone, '#ffe2ae', 0.35) : tipC); }
        c.globalAlpha = 0.34; line(at(-0.03, 0.03, s), at(-0.03, 0.42, s), S * 0.05, deep); c.globalAlpha = 1; c.restore(); }
      // the arm, the wrist and the long finger that holds the skin
      const bone = (P: P2[], w: number) => { if (!dark) for (let i = 1; i < P.length; i++) line(P[i - 1], P[i], w + out * 1.6, INK); for (let i = 1; i < P.length; i++) line(P[i - 1], P[i], w, dark || mix(L.tone, '#2a2018', 0.12)); if (!dark && !small) for (let i = 1; i < P.length; i++) line(P[i - 1], P[i], w * 0.35, mix(L.tone, '#ffe9bd', 0.4)); };
      const th = Math.max(1.1, S * 0.016); bone([at(-0.05, 0.02, s), ank], th * 0.8); if (bat && !small) for (const q of [0, 2, 4]) line(knuck, back[q], th * 0.4, deep); bone([knuck, at(0.075, 0.33, s), tip], th * 0.62); bone([sh, wrist, knuck], th);
      if (!dark && !small) for (const d of [0.05, 0.025, 0]) line(knuck, at(0.14 - d * 0.3, 0.205 + d * 0.3, s), Math.max(0.8, S * 0.006), INK);   // its three small claws
      continue; }
    // feathers: the long ones of the hand, spread like fingers, then those of the arm, then rows of small ones over their roots
    const n1 = small ? 5 : 9, n2 = small ? 4 : 10, slots = L.slots ?? 0, F: [P2, P2, number, number][] = [];
    for (let i = n2 - 1; i >= 0; i--) { const v = 0.035 + 0.19 * i / (n2 - 1), u0 = 0.045 + 0.055 * v / 0.19; F.push([at(u0 - 0.02, v, s), at(-0.06 - 0.028 * b + 0.02 * v / 0.2, v + 0.012, s), 0.034 * 10 / n2, 0]); }
    for (let i = 0; i < n1; i++) { const q = i / (n1 - 1), apart = slots && i >= n1 - slots ? (i - (n1 - slots)) / slots : 0, ang = -1.45 + 1.5 * q + apart * 0.1, l = (0.11 + 0.15 * Math.sin(Math.min(1, q * 1.05) * Math.PI * 0.62)) * (slots ? 0.98 : 1), v0 = 0.21 + 0.06 * q, u0 = 0.075 - 0.012 * q; F.push([at(u0, v0, s), at(u0 + Math.sin(ang) * l * (0.55 + 0.3 * b), v0 + Math.cos(ang) * l + 0.012 * q, s), (slots && q > 0.45 ? 0.02 : 0.03) * 9 / n1, 1 + i]); }
    const pts = F.map(f => f), draw = (w: number, col: (i: number) => string) => pts.forEach((f, i) => line(f[0], f[1], Math.max(1, f[2] * S * b ** 0.3) + w, col(i)));
    if (!dark) draw(out * 1.8, () => INK); draw(0, i => dark || (F[i][3] ? mix(L.tone, '#17141f', 0.2 + 0.12 * (i % 2)) : i % 2 ? tone : mix(L.tone, '#17141f', 0.16)));
    const cov: P2[] = [at(0.03, 0.02, s), at(0.075, 0.03, s), at(0.125, 0.15, s), at(0.12, 0.21, s), at(0.085, 0.3, s), at(0.05, 0.24, s), at(0.03, 0.15, s), at(-0.01, 0.03, s)]; if (!dark) { trace(cov); c.strokeStyle = INK; c.lineWidth = out; c.stroke(); } trace(cov); c.fillStyle = tone; c.fill();
    if (!dark) { for (const f of F) if (f[3]) { const a = f[0], e = f[1]; line([a[0] + (e[0] - a[0]) * 0.62, a[1] + (e[1] - a[1]) * 0.62], e, Math.max(1, f[2] * S * 0.86), tipC); }
      if (!small) { const n = Math.min(70, Math.round(S * 0.4)); for (let i = 0; i < n; i++) { const v = 0.03 + 0.24 * hash(i, seed + 13), u = 0.105 - 0.09 * hash(i, seed + 15) - Math.max(0, 0.12 - v) * 0.25, q = hash(i, seed + 17); line(at(u, v, s), at(u - 0.024, v + 0.004, s), Math.max(1, S * 0.011), q < 0.4 ? mix(L.tone, '#17141f', 0.3) : q < 0.75 ? tone : mix(L.tone, '#ffe9bd', 0.42)); }
        for (const f of F) { c.globalAlpha = 0.35; line(f[0], f[1], Math.max(0.6, S * 0.003), mix(L.tone, '#ffe9bd', 0.5)); c.globalAlpha = 1; } } } }
  // the tail, the feet, the body, the neck, the head
  const sway = 0.012 * Math.sin(t * 0.8 + seed), tl = L.tail ?? 0.14, col = dark || L.tone, bw = 0.036 * (L.body ?? 1), nk = L.neck ?? 0.05, hr = L.head ?? 0.028, bk = L.beak ?? 0.05, F0 = 0.12, turn = 0.05 * Math.sin(t * 0.31 + seed * 2) * nk * 6;
  if (L.legs) for (const s of [-1, 1]) { line(mid(-0.1, s * 0.012), mid(-0.12 - L.legs, s * 0.014 + sway), Math.max(1, S * 0.009), dark || '#4a3524'); }
  if (L.vane) { line(mid(-0.1), mid(-0.1 - tl, sway * 3), Math.max(1.2, S * 0.014) + (dark ? 0 : out), dark || INK); if (!dark) line(mid(-0.1), mid(-0.1 - tl, sway * 3), Math.max(0.8, S * 0.012), L.tone); const e = -0.1 - tl; trace([mid(e + 0.03, sway * 3), mid(e - 0.02, sway * 3 + 0.03), mid(e - 0.06, sway * 3), mid(e - 0.02, sway * 3 - 0.03)]); c.fillStyle = dark || L.crestC || L.tone; c.fill(); if (!dark) { c.strokeStyle = INK; c.lineWidth = out; c.stroke(); } }
  else if (L.wing === 'feather') { const n = small ? 3 : 7, w = L.tailW ?? 0.3; for (const pass of dark ? [1] : [0, 1]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2 * w; line(mid(-0.09), mid(-0.09 - tl * Math.cos(a), tl * Math.sin(a) + sway), Math.max(1.2, S * 0.024) + (pass ? 0 : out * 1.8), pass ? dark || mix(L.tone, i % 2 ? '#17141f' : '#ffe9bd', i % 2 ? 0.3 : 0.1) : INK); if (pass && !dark && L.tip) line(mid(-0.09 - tl * 0.75 * Math.cos(a), tl * 0.75 * Math.sin(a) + sway), mid(-0.09 - tl * Math.cos(a), tl * Math.sin(a) + sway), Math.max(1, S * 0.02), L.tip); } }
  const B: number[][] = [[-0.13, 0.008], [-0.09, bw * 0.62], [-0.03, bw * 0.95], [0.03, bw], [0.08, bw * 0.8], [F0, bw * 0.52]], beads = (w: number, k: string) => { c.fillStyle = k; c.beginPath(); const l: P2[] = [], r: P2[] = []; for (const [u, q] of B) { l.push(mid(u, q + w)); r.push(mid(u, -q - w)); } trace([...l, ...r.reverse()]); c.fill(); };
  if (!dark) beads(out / S, INK); beads(0, col);
  if (!dark && !small) { const n = Math.min(60, Math.round(S * 0.35)); for (let i = 0; i < n; i++) { const u = -0.11 + 0.22 * hash(i, seed + 21), w = (hash(i, seed + 23) * 2 - 1) * bw * 0.85 * (1 - Math.abs(u) * 3), k = lit(w > 0 ? 1 : -1) * Math.abs(w) / bw; line(mid(u, w), mid(u - 0.03, w * 0.96), Math.max(1, S * 0.011), mix(L.tone, k > 0 ? '#ffe9bd' : '#17141f', 0.1 + 0.5 * Math.abs(k) + 0.12 * hash(i, 5))); } }
  const N = (q: number): P2 => mid(F0 - 0.02 + nk * q, turn * q * q), H = N(1), J = (u: number, v = 0): P2 => { const a = Math.atan2(N(1)[1] - N(0.8)[1], N(1)[0] - N(0.8)[0]); return [H[0] + S * (u * Math.cos(a) - v * Math.sin(a)), H[1] + S * (u * Math.sin(a) + v * Math.cos(a))]; };
  const nw = hr * (L.wing === 'feather' ? 1.25 : 1.1), napeC = dark || L.nape || L.tone, face = dark || L.face || L.tone; for (const pass of dark ? [1] : [0, 1]) { c.strokeStyle = pass ? napeC : INK; c.lineWidth = Math.max(1.2, nw * S) + (pass ? 0 : out * 1.8); c.beginPath(); c.moveTo(...N(0)); c.lineTo(...N(0.5)); c.lineTo(...N(1)); c.stroke(); }
  if (L.wing === 'insect') { c.fillStyle = dark || INK; c.beginPath(); c.arc(H[0], H[1], Math.max(1, S * 0.022), 0, TAU); c.fill(); for (const s of [-1, 1]) line(mid(-0.12), mid(-0.42, s * 0.05), 0.8, dark || INK); return; }
  const beak = () => trace(L.pouch ? [J(hr * 0.5, hr * 0.7), J(hr + bk * 0.5, hr * 0.62), J(hr + bk, 0.002), J(hr + bk * 0.5, -hr * 0.62), J(hr * 0.5, -hr * 0.7)] : [J(hr * 0.4, hr * 0.62), J(hr + bk * 0.4, hr * 0.34), J(hr + bk, 0), J(hr + bk * 0.4, -hr * 0.34), J(hr * 0.4, -hr * 0.62)]);
  if (!dark) { beak(); c.strokeStyle = INK; c.lineWidth = out * 1.6; c.stroke(); } beak(); c.fillStyle = dark || L.beakC || '#d9a441'; c.fill(); if (!dark && !small) line(J(hr * 0.6), J(hr + bk * 0.92), Math.max(0.6, S * 0.004), mix('#6a4a20', '#17141f', 0.3)); if (L.hook && !dark) line(J(hr + bk * 0.75), J(hr + bk), Math.max(1, S * 0.008), INK);
  if (L.crest) { const cr = () => trace([J(hr * 0.9, hr * 0.12), J(-L.crest! * 0.4, hr * 0.34), J(-L.crest!, hr * 0.1), J(-L.crest! * 0.4, -hr * 0.34), J(hr * 0.9, -hr * 0.12)]); if (!dark) { cr(); c.strokeStyle = INK; c.lineWidth = out * 1.5; c.stroke(); } cr(); c.fillStyle = dark || L.crestC || '#c8642e'; c.fill(); }
  const skull = (k: number, q: string) => { c.fillStyle = q; c.beginPath(); c.ellipse(H[0], H[1], hr * S * 1.05 + k, hr * S * 0.8 + k, Math.atan2(fy, fx), 0, TAU); c.fill(); }; if (!L.crest || L.wing === 'feather') { if (!dark) skull(out * 0.9, INK); skull(0, face); }
  if (!dark && !small) for (const s of [-1, 1]) { const e = J(hr * 0.35, s * hr * 0.58); c.fillStyle = INK; c.beginPath(); c.arc(e[0], e[1], Math.max(0.8, hr * S * 0.2), 0, TAU); c.fill(); }
}
