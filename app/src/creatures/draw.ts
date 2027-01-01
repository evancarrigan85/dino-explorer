// The creature library: every animal drawn by code from its own sheet (docs/briefs/creatures.md). Evan, 22 Dec 2026: “images of the little
// animals when you click on them … they have to have character, and they have to have personality. But they also have to be based in science.”
// A sheet (sheets.ts) says how the animal was built, each feature with its evidence; a plan (here) turns the sheet into joints and tubes; one
// painter draws them all: ink line, dabs of paint, a lit back, an eye that blinks. Lengths are shares of the body length, so a sheet's
// numbers can be checked against a paper. The clock moves it; nothing is chance; `still` holds it.
export type Pt = [number, number];
export type Node = [number, number, number];   // x, y (up), radius: shares of the body length
/** the moment: the clock, how much it is walking (0 stands, 1 walks), where in its stride, how far it has come, and how far off its nest lies (shares of its length) */
export interface Look { t: number; still?: boolean; go?: number; phase?: number; dist?: number; nest?: number; small?: boolean;
  feed?: number; high?: boolean; alert?: number; flick?: number; lie?: number; brace?: number; run?: number; gape?: number; dead?: number; hurt?: number; nose?: number }   // (hurt: it favours one hind leg, and shows a scratch; nose: its head held out to sniff another)
    // (what it is busy with, 0 to 1: its mouth at the ground, or at the leaves if `high`; its head up and still; how far through a swish of the tail; lying down; standing its ground; how near a run its stride is)
export interface Sheet {
  fly?: import('../diorama/flight').FlyLook;                    // what flies: its wings, beak and crest (body/fly.ts)
  id: string; plan: string; len: number;                       // metres, nose to tail
  hip: number;                                                 // hip height, share of the length
  skull: number; deep?: number;                                // skull length (share of the length); its depth (share of the skull)
  snout?: number;                                              // how deep the snout's tip is, share of the skull's depth
  neck?: number; neckUp?: number; body?: number; tail?: number; tailUp?: number; tailR?: number; lean?: number;
  arm?: number; fingers?: number; leg?: number; shin?: number; claw?: number;
  head?: string; horn?: number; crest?: string; bumps?: boolean;
  coat: 'scales' | 'fuzz' | 'shaggy' | 'feathers'; wing?: number; legwing?: number; fan?: number; streamer?: boolean; two?: boolean;
  tone: string; belly: string; mark: string; face?: string; eye?: string; pattern?: 'bands' | 'saddle' | 'spots' | 'plain' | 'mask' | 'dapple' | 'fanbands' | 'cape' | 'blotch' | 'ringtail'; gloss?: string;
  // spinosaurs: the back's sail and the tail's fin (heights), and its shape
  sail?: number; sailShape?: 'one' | 'low'; tailfin?: number; bristles?: number; fanUp?: number;   // (how far its tail fan is lifted and opened)
  // four legs (beasts.ts): shoulder height, the body's and the neck's half-depth, the legs' half-width, how far a paw reaches, the head's tilt
  shoulder?: number; girth?: number; neckR?: number; neckSag?: number; arch?: number; tuck?: number; chest?: number; rear?: boolean; bend?: number; foreleg?: number; paw?: number; pitch?: number; throat?: number; stub?: number; line?: number; scale?: number; beat?: number;
  plates?: number; plate?: string; flank?: number; flankTail?: boolean; spikes?: [number, number, number, number][]; club?: number; frond?: boolean; cheek?: number; ridge?: number; sail2?: number;
  frill?: number; frillW?: number; frillSpikes?: [number, number, number?][]; frillBend?: number; windows?: boolean; studs?: boolean; brow?: number; browA?: number; browBend?: number; hornA?: number; boss?: boolean;
  even?: boolean; fur?: number; skirt?: number; ears?: number; earAt?: [number, number]; tusk?: number; sabre?: number; eyeAt?: [number, number]; eyeR?: number;
  // swimmers and snakes
  flipper?: number; flipW?: number; hindflip?: number; fluke?: 'mosasaur' | 'crescent'; fin?: number; dorsal?: number; teeth?: boolean; coils?: number; sweep?: number; bends?: number;
  scars?: number;   // healed wounds about the jaws
  // the gesture: the back tipped over the hip (down in front, the tail up behind), the head's own tilt, bent knees, wings held out, sitting on a nest;
  // `act`: how far it dips (or lifts) as it looks about
  bow?: number; tip?: number; squat?: number; spread?: number; nest?: boolean; act?: number; wag?: number; stride?: number;
  // the scenes' other animals (cast.ts): a nose horn, horns at the sides, small tusks pointing down, wide cheekbones, a mane, a deeper low head
  goatHorn?: number; secondHorn?: number;   // (long horns that sweep up and back, an ibex's; a second, shorter horn behind the one on the nose)
  noseHorn?: number; sideHorn?: number; tuskDown?: number; cheekbone?: number; mane?: number; deepHead?: number; shell?: number; folded?: boolean; earLong?: boolean;   // (a turtle's domed shell, how high; a bird's wing folded along its side)
  // people and their upright relatives (upright.ts; `len` is the standing height): how high and long the skull, its brow, nose, chin, jaw and the bump
  // behind; hair on the head and chin; what is worn and carried; what the hand does at rest; a toe that grips; `guess`: its height is not known
  vault?: number; long?: number; nose?: number; chin?: number; jaw?: number; bun?: number; locks?: number; curl?: boolean; beard?: number; hide?: string; wrap?: 'hips' | 'coat' | 'tunic' | 'furs' | 'kid'; mask?: boolean; tool?: 'spear' | 'axe' | 'flake' | 'bone' | 'poles' | 'child'; beads?: boolean; gest?: 'eat' | 'shade' | 'look'; toe?: boolean; armR?: number; eyeW?: boolean; guess?: boolean;
  child?: { who: 'big' | 'middle' | 'little'; hair: string; as: 'girl' | 'boy'; /** built as she was before kid.ts, to compare the two (studio.mjs, `big-was`) */ was?: boolean; winter?: boolean; /** what is worn (cast.ts, DRESSES) */ dress?: import('./cast').Dress; hat?: import('./body/hair').HatName; /** what changes no shape, only the painting: freckles, and the jacket's small dinosaurs (1, 2 or 3: which colours) */ freckles?: boolean; print?: number; /** the colour of a hat, and the two the dinosaurs on a jacket are in */ hatC?: string; printA?: string; printC?: string; /** all of these in one word, for the painter to know one look from another */ key?: string };   // (one of the children who walk along: body/child.ts. Hair is how it is worn, one of STYLES in look.ts)
  /** today's dogs (kin/dogs.ts): how much a short hard coat shines; patches of its tone on its pale belly colour (middle and reach, shares of the length, its right side +); a nose that is not black */
  sheen?: number; pied?: [number, number, number, number][]; noseC?: string; crest1?: string;
  mood?: 'fierce' | 'curious' | 'calm' | 'cheeky' | 'proud'; gape?: number; step?: number; nod?: number;
  /** parts only this one has, laid on the body its plan makes (body/plans.ts): `meat` on the body, in shares of its length; `bits` on the head, in skull lengths; horns, spikes, long feathers */
  more?: Partial<Pick<import('./body/plans').Body, 'meat' | 'bits' | 'horns' | 'spikes' | 'quills' | 'beak' | 'plates' | 'club' | 'ears' | 'hair' | 'heavy'>>;
}
export const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const hx = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, k: number) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0')).join(''); };
const INK = '#1d1712', lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** a smooth line through the nodes: centre, radius and the direction along it */
export interface Tube { p: { x: number; y: number; r: number; nx: number; ny: number; a: number }[]; path: Path2D }
type To = (x: number, y: number) => Pt;
export function tube(N: Node[], S: number, to: To, steps = 9): Tube {
  const Q: Node[] = []; for (let i = 0; i < N.length - 1; i++) { const a = N[Math.max(0, i - 1)], b = N[i], c = N[i + 1], d = N[Math.min(N.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) { const u = s / steps, f = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u); Q.push([f(0), f(1), Math.max(0.0005, f(2))]); } }
  Q.push(N[N.length - 1]);
  const p = Q.map(([x, y, r]) => { const [X, Y] = to(x, y); return { x: X, y: Y, r: r * S, nx: 0, ny: 0, a: 0 }; });
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; q.a = Math.atan2(b.y - a.y, b.x - a.x); q.nx = Math.sin(q.a); q.ny = -Math.cos(q.a); });   // (n: the side of the back when it runs left to right)
  const path = new Path2D(), n = p.length, z = p[n - 1], o = p[0];
  p.forEach((q, i) => { const X = q.x + q.nx * q.r, Y = q.y + q.ny * q.r; if (i) path.lineTo(X, Y); else path.moveTo(X, Y); });
  path.arc(z.x, z.y, z.r, z.a - Math.PI / 2, z.a + Math.PI / 2);
  for (let i = n - 1; i >= 0; i--) path.lineTo(p[i].x - p[i].nx * p[i].r, p[i].y - p[i].ny * p[i].r);
  path.arc(o.x, o.y, o.r, o.a + Math.PI / 2, o.a + Math.PI * 1.5); path.closePath();
  return { p, path };
}
const poly = (P: Pt[], round = 0.5) => { const g = new Path2D(), n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = P[(i + 2) % n], m: Pt = [lerp(a[0], b[0], 1 - round / 2), lerp(a[1], b[1], 1 - round / 2)], e: Pt = [lerp(b[0], c[0], round / 2), lerp(b[1], c[1], round / 2)]; if (!i) g.moveTo(m[0], m[1]); else g.lineTo(m[0], m[1]); g.quadraticCurveTo(b[0], b[1], e[0], e[1]); } g.closePath(); return g; };

export interface Shape { path: Path2D; fill: string; tube?: Tube; far?: boolean; feather?: number; top?: boolean }
/** the clock's small movements: a breath, a look about, a blink, the tail's swing */
export const idle = (seed: number, { t, still }: Look) => { if (still) return { breath: 0, nod: 0, sway: 0, blink: 0, look: 0, gape: 0 };
  const per = 3.6 + hash(seed, 1) * 2.2, b = (t + hash(seed, 2) * per) % per, turn = (t * 0.11 + hash(seed, 3)) % 1, ease = (x: number) => x * x * (3 - 2 * x), glance = turn < 0.12 ? ease(turn / 0.12) : turn < 0.45 ? 1 : turn < 0.57 ? 1 - ease((turn - 0.45) / 0.12) : 0;
  const yawn = (t * 0.052 + hash(seed, 5)) % 1, g = yawn < 0.05 ? ease(yawn / 0.05) : yawn < 0.09 ? 1 : yawn < 0.14 ? 1 - ease((yawn - 0.09) / 0.05) : 0;
  return { breath: Math.sin(t * 1.7 + seed), nod: Math.sin(t * 0.6 + seed) * 0.35 + glance, sway: Math.sin(t * 0.8 + seed * 2), blink: b < 0.16 ? Math.sin(b / 0.16 * Math.PI) : 0, look: glance, gape: g }; };

/** dabs of paint along a tube, inside whatever is clipped: the hand of the scenes' own animals */
export function dabs(c: CanvasRenderingContext2D, T: Tube, col: (u: number, v: number, h: number) => string | null, seed: number, size: number, dense = 1) {
  const n = T.p.length; c.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) { const q = T.p[i], rows = Math.max(2, Math.round(q.r * 2 / size * 1.25 * dense));
    for (let k = 0; k < rows; k++) { const h = hash(seed + i * 7.3, k * 3.1), v = 1 - 2 * (k + 0.15 + h * 0.7) / rows, kx = col(i / (n - 1), v, h); if (!kx) continue; const L = size * (1.1 + h * 1.5), a = q.a + (h - 0.5) * 0.5;
      const x = q.x + q.nx * q.r * v, y = q.y + q.ny * q.r * v; c.strokeStyle = kx; c.lineWidth = size * (0.55 + hash(seed + k, i) * 0.5); c.beginPath(); c.moveTo(x - Math.cos(a) * L / 2, y - Math.sin(a) * L / 2); c.lineTo(x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2); c.stroke(); } }
}
/** one feather: a leaf with a quill */
export function plume(c: CanvasRenderingContext2D, x: number, y: number, a: number, l: number, w: number, fill: string, bars?: string) {
  const cx = Math.cos(a), sy = Math.sin(a), P = (u: number, v: number): Pt => [x + cx * u * l - sy * v * w, y + sy * u * l + cx * v * w], g = new Path2D(), [ax, ay] = P(0.35, 0.75), [bx, by] = P(0.98, 0.45), [tx, ty] = P(1, 0), [dx, dy] = P(0.9, -0.5), [ex, ey] = P(0.35, -0.6);
  g.moveTo(x, y); g.bezierCurveTo(ax, ay, bx, by, tx, ty); g.bezierCurveTo(dx, dy, ex, ey, x, y); c.fillStyle = fill; c.fill(g); c.strokeStyle = 'rgba(29,23,18,.55)'; c.lineWidth = Math.max(0.5, w * 0.12); c.stroke(g);
  if (bars) { c.save(); c.clip(g); c.strokeStyle = bars; c.lineWidth = l * 0.09; c.lineCap = 'butt'; for (const u of [0.42, 0.62, 0.82]) { const [p, q] = P(u, 1), [r, s] = P(u, -1); c.beginPath(); c.moveTo(p, q); c.lineTo(r, s); c.stroke(); } c.restore(); }
  c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.strokeStyle = 'rgba(29,23,18,.35)'; c.lineWidth = Math.max(0.4, w * 0.08); c.stroke();
}
/** hair or down along a tube's edge and over it */
export function tufts(c: CanvasRenderingContext2D, T: Tube, len: (u: number, v: number) => number, col: (u: number, v: number, h: number) => string, seed: number, step: number, blow = 0, ink = 0, inkCol = INK) {
  const n = T.p.length; c.lineCap = 'round';   // (`ink`: the same hairs first, darker and a little thicker, so the fluff has the animal's own line round it)
  if (ink > 0) tufts(c, T, len, () => inkCol, seed, step, blow, -ink);
  for (let i = 0; i < n; i++) { const q = T.p[i], rows = Math.max(2, Math.ceil(q.r * 2 / step)); for (let k = 0; k <= rows; k++) { const v = 1 - 2 * k / rows; if (ink < 0 && Math.abs(v) < 0.99) continue; const h = hash(seed + i * 3.7, k), L = len(i / (n - 1), v) * (0.7 + h * 0.6); if (L < 0.5) continue;
    const x = q.x + q.nx * q.r * v, y = q.y + q.ny * q.r * v, a = q.a + Math.PI + (v > 0 ? 1 : -1) * (Math.abs(v) > 0.6 ? 0.34 + 0.12 * hash(i, seed) : 0.2) + (h - 0.5) * 0.4 + blow * 0.12;
    const W = Math.max(0.7, step * 0.62) * 0.5 + (ink < 0 ? -ink : 0), M = L + (ink < 0 ? -ink * 1.6 : 0), ca = Math.cos(a), sa = Math.sin(a), bx = x - ca * L * 0.25, by = y - sa * L * 0.25;
    c.fillStyle = col(i / (n - 1), v, h); c.beginPath(); c.moveTo(bx - sa * W, by + ca * W); c.quadraticCurveTo(x + ca * M * 0.55 - sa * W * 1.1, y + sa * M * 0.55 + ca * W * 1.1, x + ca * M, y + sa * M + L * 0.1); c.quadraticCurveTo(x + ca * M * 0.55 + sa * W * 1.1, y + sa * M * 0.55 - ca * W * 1.1, bx + sa * W, by - ca * W); c.closePath(); c.fill(); } }
}
/** the eye: a little larger than life, so a small drawing can look back at you */
export function eye(c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, s: { eye?: string; mood?: string; lid: string }, I: { blink: number; look: number }) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, r * 1.22, r * 1.16, 0, 0, 7); c.fill(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
  const iris = s.eye || '#e2a63a'; c.fillStyle = iris; c.fillRect(-r, -r, r * 2, r * 2); const g = c.createRadialGradient(0, r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, mix(iris, '#fff2c0', 0.5)); g.addColorStop(1, mix(iris, '#3a1c08', 0.45)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
  const px = r * (0.12 + 0.16 * I.look); c.fillStyle = '#120c08'; c.beginPath(); c.ellipse(px, 0, r * 0.5, r * 0.6, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px - r * 0.24, -r * 0.32, r * 0.24, 0, 7); c.fill(); c.globalAlpha = 0.6; c.beginPath(); c.arc(px + r * 0.26, r * 0.28, r * 0.11, 0, 7); c.fill(); c.globalAlpha = 1;
  const lid = Math.max(I.blink, s.mood === 'calm' ? 0.3 : s.mood === 'fierce' ? 0.24 : s.mood === 'proud' ? 0.26 : 0.06), tilt = s.mood === 'fierce' ? 0.34 : s.mood === 'cheeky' ? -0.12 : s.mood === 'curious' ? -0.2 : 0.05;
  c.rotate(tilt); c.fillStyle = s.lid; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * (0.6 + 2 * lid)); c.strokeStyle = INK; c.lineWidth = r * 0.22; c.beginPath(); c.moveTo(-r * 1.6, r * (-1 + 2 * lid)); c.lineTo(r * 1.6, r * (-1 + 2 * lid)); c.stroke(); c.restore();
}

/** paint a set of shapes as one animal: the ink line round them all, then the colour, then what `over` adds inside */
export function group(c: CanvasRenderingContext2D, parts: Shape[], ink: number, inkCol = INK) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = inkCol; c.lineWidth = ink * 2; for (const p of parts) c.stroke(p.path); for (const p of parts) { c.fillStyle = p.fill; c.fill(p.path); }
}
export { poly, INK, lerp };
