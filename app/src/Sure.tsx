// "How sure are we?" — a painting you can question (Evan, 1 Dec 2026). In the Evidence view the reader slides from the whole
// painting to only what was found at the site: each part of the picture that rests on a guess goes back to pencil — first
// what the artist imagined (the light, the moment, how the animals look), then what scientists reason from clues (the trees,
// the plants). Where each part is: the region map (tools/build_regions.py, from the 3D scene the painting was made from and
// the animals traced on it). How sure each part is: the site's reconstruction brief, through the spots and decisions the part
// names — never this file, and never the picture. The pencil drawing is worked out from the painting itself, so its lines
// are where the paint is.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Decision, Region, Regions, Site, Status } from './types';
import { decisionsFor } from './Evidence';

/** every decision behind what is painted in a part: those it names, and those behind its spots (and their animals) */
export function regionDecisions(site: Site, r: Region): Decision[] {
  const B = site.brief; if (!B) return [];
  const all = Object.values(B.layers).flat(), out = new Map<string, Decision>();
  for (const id of r.decisions || []) { const d = all.find(x => x.id === id); if (d) out.set(d.id, d); }
  for (const k of r.spots || []) { const s = (site.spots || []).find(x => x.id === k); for (const d of decisionsFor(B, k, s?.cast)) out.set(d.id, d); }
  return [...out.values()];
}
/** how sure what is painted there is: as sure as its least sure decision (an animal found here, painted in a moment the
 *  artist imagined, is imagined as painted) */
export const weakest = (ds: Decision[]): Status => ds.some(d => d.status === 'imagined') ? 'imagined' : ds.some(d => d.status === 'inferred') ? 'inferred' : 'documented';
/** how much of a part is pencil at slider value v: 0 the painting, 1 without what was imagined, 2 only what was found */
export const pencilOf = (s: Status, v: number) => Math.min(1, Math.max(0, s === 'imagined' ? v : s === 'inferred' ? v - 1 : 0));
export const STOPS = ['The whole painting', 'Without the artist’s guesses', 'Only what was found here'];
const ORDER: Status[] = ['documented', 'inferred', 'imagined'];

export function regionTitle(site: Site, r: Region) {
  if (r.title) return r.title;
  const s = (site.spots || []).find(x => x.id === (r.spots || [])[0]);
  return s ? s.title || (s.cast && s.cast.length === 1 ? s.cast[0] : s.id) : r.id;
}
const words = (xs: string[]) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];

/** the parts of the painting, each with its decisions and how sure it is, and the words for each stop of the slider —
 *  made from the brief, so what the slider says is what it does */
export function useSure(site: Site) {
  return useMemo(() => {
    const R = site.regions; if (!R || !site.brief) return null;
    const parts = R.list.map(r => { const ds = regionDecisions(site, r); return { r, ds, status: weakest(ds), title: regionTitle(site, r) }; });
    const names = new Set(site.cast.map(c => c.name)), lc = (t: string) => names.has(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
    const of = (s: Status, mixed?: boolean) => [...new Set(parts.filter(p => p.status === s && (mixed === undefined || mixed === p.ds.some(d => d.status === 'documented'))).map(p => lc(p.title)))];
    const pure = of('imagined', false), mixed = of('imagined', true);
    const caption = [
      'Everything as the artist painted it. Slide to turn the guesses back into pencil.',
      'In pencil: what the artist imagined' + (pure.length ? ' — ' + words(pure) : '') + (mixed.length ? (pure.length ? '; and ' : ' — ') + words(mixed) +
        ' as painted here (each is found in these rocks, but not its colours, or this moment together: tap one to see why)' : '') + '.',
      'Also in pencil: what scientists reason from clues — ' + words(of('inferred')) + '. Left in colour: what the rocks here record — ' + words(of('documented')) +
        '. Even those are drawn where the artist chose: the rocks give the kinds of land and water, not where each bank lay.',
    ];
    // a phone has room for a line: the words for each stop, short (the parts' own cards say the rest)
    const short = ['Everything as the artist painted it.', 'In pencil: what the artist imagined. Tap a part to see why.', 'In colour: only what the rocks here record.'];
    return { R, parts, caption, short };
  }, [site]);
}

/** the region map, loaded once: which part each pixel of the painting belongs to (0 = none) */
export function useRegionMap(R: Regions | null) {
  const [map, setMap] = useState<{ w: number; h: number; px: Uint8Array } | null>(null);
  useEffect(() => {
    if (!R) return; let live = true; const img = new Image();
    img.onload = () => {
      if (!live) return;
      const c = document.createElement('canvas'); c.width = R.w; c.height = R.h; const x = c.getContext('2d', { willReadFrequently: true })!;
      x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, R.w, R.h).data, px = new Uint8Array(R.w * R.h);
      for (let i = 0; i < px.length; i++) px[i] = d[i * 4];
      setMap({ w: R.w, h: R.h, px });
    };
    img.src = R.f; return () => { live = false; };
  }, [R]);
  return map;
}
export function partAt(map: { w: number; h: number; px: Uint8Array } | null, fx: number, fy: number) {
  if (!map || fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return -1;
  return map.px[Math.floor(fy * map.h) * map.w + Math.floor(fx * map.w)] - 1;
}

/** soft masks of the parts at each level of sureness (the edges feathered a few pixels, so pencil and paint meet gently) */
function masks(map: { w: number; h: number; px: Uint8Array }, status: Status[]) {
  const { w, h, px } = map;
  return ORDER.map(s => {
    let a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = px[i] && status[px[i] - 1] === s ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {                       // two box blurs of radius 1, across then down (thin logs keep their own state)
      const b = new Float32Array(a.length), r = 1, n = 2 * r + 1;
      for (let y = 0; y < h; y++) { let sum = 0; for (let x = -r; x <= r; x++) sum += a[y * w + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) { b[y * w + x] = sum / n; sum += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
      const c = new Float32Array(a.length);
      for (let x = 0; x < w; x++) { let sum = 0; for (let y = -r; y <= r; y++) sum += b[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) { c[y * w + x] = sum / n; sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
      a = c;
    }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d')!, id = x.createImageData(w, h);
    for (let i = 0; i < a.length; i++) id.data[i * 4 + 3] = Math.round(a[i] * 255);
    x.putImageData(id, 0, 0); return cv;
  });
}

/** the painting with its guesses in pencil, as far as the slider says: drawn over the painting, the same size */
export function SureCanvas({ painting, pencil, size, map, status, v }: { painting: string; pencil: string; size: { w: number; h: number };
  map: { w: number; h: number; px: Uint8Array }; status: Status[]; v: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [imgs, setImgs] = useState<[HTMLImageElement, HTMLImageElement] | null>(null);
  const scale = typeof window !== 'undefined' && window.innerWidth < 768 ? 0.6 : 1, W = Math.round(size.w * scale), H = Math.round(size.h * scale);
  useEffect(() => {
    let live = true, n = 0; const P = new Image(), Q = new Image(), done = () => { if (live && ++n === 2) setImgs([P, Q]); };
    P.onload = done; Q.onload = done; P.src = painting; Q.src = pencil; return () => { live = false; };
  }, [painting, pencil]);
  const ms = useMemo(() => masks(map, status), [map, status]);
  const mix = useMemo(() => { const c = document.createElement('canvas'); c.width = map.w; c.height = map.h; return c; }, [map]);
  useEffect(() => {
    const cv = ref.current; if (!cv || !imgs) return;
    const m = mix.getContext('2d')!; m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, map.w, map.h);
    m.globalCompositeOperation = 'lighter';                         // the painted share of each pixel: its masks, each as far as the slider keeps it
    ORDER.forEach((s, i) => { m.globalAlpha = 1 - pencilOf(s, v); if (m.globalAlpha > 0) m.drawImage(ms[i], 0, 0); });
    const x = cv.getContext('2d')!; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, W, H);
    x.drawImage(imgs[0], 0, 0, W, H);
    x.globalCompositeOperation = 'destination-in'; x.imageSmoothingEnabled = true; x.drawImage(mix, 0, 0, W, H);
    x.globalCompositeOperation = 'destination-over'; x.drawImage(imgs[1], 0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    cv.dataset.v = v.toFixed(2);
  }, [v, imgs, ms, mix, map, W, H]);
  return <canvas ref={ref} className="sure-canvas" width={W} height={H} aria-hidden="true" data-ready={imgs ? '1' : '0'} />;
}
