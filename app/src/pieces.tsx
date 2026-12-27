// The app comes in pieces, a screen at a time (docs/SMOOTH.md, rule 6). A piece that will not come is nearly always an old page still open after a new release: the page is then loaded again, once; if that did not help, or
// there is no connection, it says so and leaves the choice to the reader. Never a white page, never round and round.
import { useEffect, useState, type ComponentType, type DependencyList, type ReactNode } from 'react';
const KEY = 'before-us-again';
/** fetch a piece; when it cannot be had, load the page again, unless that was done in the last ten minutes */
export const bring = <T,>(f: () => Promise<T>): Promise<T> => f().catch(e => { const now = Date.now(); let was = now; try { was = +(sessionStorage.getItem(KEY) || 0); if (now - was > 6e5) sessionStorage.setItem(KEY, String(now)); } catch { was = now; /* (nowhere to remember it: then never by itself) */ }
  if (now - was <= 6e5 || navigator.onLine === false) throw e; location.reload(); return new Promise<T>(() => {}); });

export type Like = 'dio' | 'fam' | 'g3' | 'plain';
const WAIT: Record<Like, [string, string, string]> = { g3: ['g3', 'g3-status', 'Gathering the maps…'], dio: ['dio', 'dio-wait', 'Drawing the place…'], fam: ['fam', 'dio-wait', 'Calling the family…'], plain: ['', 'dio-wait', 'One moment…'] };
// (since when the reader has been waiting: one wait may pass from the page itself to one piece and on to the next, and its words must not start again)
let since = 0, over = 0;
/** while a screen is on its way: its own dark, and the few quiet words it always had, which only show, softly, when it takes longer than a quarter of a second (styles.css, .coming). index.html begins with the same */
export const Coming = ({ like }: { like: Like }) => { const [late] = useState(() => { const now = performance.now(); if (over && now - over > 150) since = now; over = 0; return Math.round(250 - (now - since)); }); useEffect(() => () => { over = performance.now(); }, []);
  const [a, b, say] = WAIT[like]; return <main className={a + ' coming'} aria-busy="true"><p className={b} style={{ animationDelay: late + 'ms' }}>{say}</p></main>; };
export const Lost = () => <main className="dio"><p className="dio-wait">This page did not come through. <button className="link" onClick={() => location.reload()}>Try again</button></p></main>;

/** What makes a screen live comes behind its words and its kept picture (docs/SMOOTH.md, rule 6): a second piece, asked for in the same moment. It is begun when it is here, and what it gives back ends it.
 *  '' while it is on its way; 'here'; or 'lost': it could not be had, and then the page keeps its words and its picture, says so (`Unmoved`), and leaves out the buttons that would do nothing */
export function behind<T>(f: () => Promise<T>) { let got: T | null = null, asked: Promise<T> | null = null; const want = () => asked ||= bring(f).then(m => got = m, e => { asked = null; throw e; }); return { want, here: () => got }; }
export function useBehind<T>(b: { want(): Promise<T>; here(): T | null }, begin: (m: T) => () => void, on: DependencyList) { const [at, set] = useState<'' | 'here' | 'lost'>(() => b.here() ? 'here' : '');
  useEffect(() => { const m = b.here(); if (m) { set('here'); return begin(m); } let live = true, stop = () => {}; b.want().then(m => { if (!live) return; set('here'); stop = begin(m); }, () => { if (live) set('lost'); }); return () => { live = false; stop(); }; }, on); return at; }
/** a picture that stands still is painted whole at once, so for people who ask for less motion what sculpts the bodies (creatures/body/sculptor.ts) comes with it; for everybody else a worker has it, beside the page */
export const whole = async <T extends { sculptor(): Promise<unknown> }>(m: T): Promise<T> => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) await m.sculptor(); return m; };
/** one quiet line over the kept picture, when what would have made it live did not come */
export const Unmoved = () => <p className="unmoved" role="status">This picture could not come alive. <button className="link" onClick={() => location.reload()}>Try again</button></p>;

/** a part of the app as a piece of its own: `want()` fetches it, `here()` says whether it has come, and drawn before it has, it shows `wait` */
export function piece<P extends object>(f: () => Promise<ComponentType<P>>, wait: ReactNode, lost: ReactNode = <Lost />) { let got: ComponentType<P> | null = null, asked: Promise<void> | null = null;
  const want = () => asked ||= bring(f).then(c => { got = c; }, e => { asked = null; throw e; });
  // (`C`, what this drawing of it had: the piece may come between the drawing and the effect after it, and then it must be drawn again)
  const Piece = (p: P) => { const [, again] = useState(0), [bad, setBad] = useState(false), C = got; useEffect(() => { if (C) return; let on = true; want().then(() => { if (on) again(n => n + 1); }, () => { if (on) setBad(true); }); return () => { on = false; }; }, []); return C ? <C {...p} /> : bad ? lost : wait; };
  return Object.assign(Piece, { want, here: () => !!got }); }
