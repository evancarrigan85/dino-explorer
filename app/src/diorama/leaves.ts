// The texture packs for what the angled scenes paint standing up the page: sprays of real leaves for a crown, bark for a trunk, stone for a boulder. A pack holds slope, tone
// and shape (textures/packs.ts); here it is tinted with the scene's own colour, once for each colour, and laid down as many small pictures.
import { pictureOf, type Pack } from '../textures/packs';
export type Leaf = 'broad' | 'needle' | 'acacia' | 'frond';
const KEPT = new Map<string, HTMLCanvasElement>(), RAW = new Map<string, ImageData>();
const raw = (p: Pack, n: number) => { const k = p + n; let d = RAW.get(k); if (!d) { const b = pictureOf(p); if (!b) return null; const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, n, n); RAW.set(k, d = g.getImageData(0, 0, n, n)); } return d; };
const rgb = (h: string) => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : (h.match(/\d+/g) || ['90', '90', '60']).slice(0, 3).map(Number);
/** a pack in one colour: `n` pixels across (four sprays to a sheet of leaves), its relief lit from the upper left. Null until the packs have come */
export function tinted(p: Pack, colour: string, n = 256, strong = 1): HTMLCanvasElement | null { const k = p + colour + n + strong; let c = KEPT.get(k); if (c) return c; const d = raw(p, n); if (!d) return null; const [r, g, b] = rgb(colour), o = new ImageData(n, n), D = d.data, O = o.data;
  for (let i = 0; i < D.length; i += 4) { const nx = D[i] / 127.5 - 1, ny = D[i + 1] / 127.5 - 1, m = Math.max(0.12, 1 + strong * ((D[i + 2] / 255 - 0.5) * 1.35 - (nx * 0.62 + ny * 0.62))); O[i] = r * m; O[i + 1] = g * m; O[i + 2] = b * m; O[i + 3] = D[i + 3]; }
  c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d')!.putImageData(o, 0, 0); KEPT.set(k, c); if (KEPT.size > 160) KEPT.delete(KEPT.keys().next().value!); return c; }
/** how fine a sheet to cut sprays `l` pixels long from: small ones come from a smaller sheet, or they glitter */
export const fine = (l: number) => l > 30 ? 256 : l > 13 ? 128 : 64;
/** fill the path that is set with a pack, one tile `size` pixels wide, from (x, y) */
export function filled(c: CanvasRenderingContext2D, p: Pack, colour: string, size: number, x: number, y: number, strong = 1): boolean { const t = tinted(p, colour, 256, strong); if (!t) return false; const q = c.createPattern(t, 'repeat')!; q.setTransform(new DOMMatrix([size / 256, 0, 0, size / 256, x, y])); c.fillStyle = q; c.fill(); return true; }
/** one spray, its stalk's end at (x, y), pointing along `a` (0 is right, a quarter turn is down the page), `l` pixels long */
export function spray(c: CanvasRenderingContext2D, sheet: HTMLCanvasElement, which: number, x: number, y: number, a: number, l: number, flip = false) { const h = sheet.width / 2, co = Math.cos(a + Math.PI / 2), si = Math.sin(a + Math.PI / 2), k = l / h, m = c.getTransform(); c.transform(co * k * (flip ? -1 : 1), si * k * (flip ? -1 : 1), -si * k, co * k, x, y); c.drawImage(sheet, (which & 1) * h, (which >> 1 & 1) * h, h, h, -h / 2, -h, h, h); c.setTransform(m); }
