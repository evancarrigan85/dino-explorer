// What the next tap would need, fetched before it (docs/SMOOTH.md). Only once the first screen has settled, one piece at a time, behind everything else, and not for people who ask to save data or are on a slow line.
import { later } from './engine/pace';
let done: Promise<void> | null = null;
/** the page has settled: it has been open two seconds, nothing has come over the network for a second and the clock ticks on time (or it has been twelve seconds) */
export const settled = (): Promise<void> => done ||= new Promise(ok => { const t0 = performance.now(); let last = t0, calm = t0, n = 0; const look = () => { const now = performance.now(), all = performance.getEntriesByType('resource').length; if (now - last > 160 || all !== n) calm = now; n = all; last = now; if ((now - t0 > 2000 && now - calm > 1000) || now - t0 > 12000) ok(); else setTimeout(look, 90); }; look(); });
/** does this connection ask for no more than is needed? */
export const sparing = () => { const c = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c && (!!c.saveData || /2g/.test(c.effectiveType || '')); };
/** which pieces belong to which screen: written into the page by the build (vite.config.ts) */
const files = (): Record<string, string[]> => (window as unknown as { __pieces?: Record<string, string[]> }).__pieces || {};
/** and which come behind them (vite.config.ts, BEHIND) */
const behind = (): Record<string, string[]> => (window as unknown as { __behind?: Record<string, string[]> }).__behind || {};
const asked = new Set<string>();
/** fetch the pieces of these screens, in this order. They are fetched and not run: running them is for when they are opened */
export async function ahead(...screens: string[]) { await settled(); if (sparing()) return; for (const s of screens) for (const f of [...files()[s] || [], ...behind()[s] || []]) { if (asked.has(f)) continue; asked.add(f);
  await later(() => new Promise<void>(ok => { const l = document.createElement('link'); l.rel = 'modulepreload'; l.setAttribute('fetchpriority', 'low'); l.href = f; l.onload = l.onerror = () => ok(); setTimeout(ok, 4000); document.head.appendChild(l); })); } }
