// A creature on a page that can do without the animals until one is wanted: its place is kept, empty and of the same size, while the piece that sculpts and draws them comes; then it is the same Creature as anywhere.
// `quiet`: one nobody asked for (the small ones in the row of scenes) waits until the page has settled, so that it never holds up what the reader is looking at.
import { useEffect, useState, type ComponentProps } from 'react';
import { bring } from '../pieces';
import { settled } from '../ahead';
type Real = typeof import('./Creature').Creature;
let real: Real | null = null; const come = (quiet?: boolean) => { const f = () => import('./Creature'); return (quiet ? f() : bring(f)).then(m => { real = m.Creature; }); };   // (nobody is taken from their page for one they did not ask for)
export function Creature({ quiet, ...P }: ComponentProps<Real> & { quiet?: boolean }) { const [here, set] = useState(!!real), R = real;
  useEffect(() => { if (here) return; let on = true; (quiet ? settled() : Promise.resolve()).then(() => come(quiet)).then(() => { if (on) set(true); }, () => { /* (its name is still there) */ }); return () => { on = false; }; }, [here, quiet]);
  return here && R ? <R {...P} /> : <canvas className={'creature ' + (P.className || '')} data-id={P.id} {...(P.label ? { role: 'img', 'aria-label': P.label } : { 'aria-hidden': true })} />; }
