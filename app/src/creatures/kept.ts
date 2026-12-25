// The pictures kept of the small ones on the family pages (app/scripts/meet.cjs, public/meet; `small.json` says at what scale each was painted), and how one is laid where the living one would be painted.
import SMALL_ from '../small.json';
export const SMALL = SMALL_ as Record<string, number>;
export const keptOf = (name: string) => import.meta.env.BASE_URL + 'meet/' + name + '-small.webp';
export const layKept = (g: CanvasRenderingContext2D, I: HTMLImageElement, w: number, h: number, bust: boolean, ppm: number | undefined, P: number) => { const k = bust ? 1 : (ppm || P) / P, W = I.naturalWidth / 2 * k, H = I.naturalHeight / 2 * k; g.drawImage(I, (w - W) / 2, bust ? 0 : h * 0.95 - H * 0.95, W, H); };
