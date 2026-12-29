// The drawings in your notebook, for a whole place (docs/VISIT.md, “Draw what you see”): a page for everybody one can draw there, with what one has drawn, and an empty frame that says what to wait for. Nothing is counted, and no drawing is better than another.
import { useEffect, useState } from 'react';
import { Badge } from '../Evidence';
import { drawings, onNote } from '../engine/book';
import { DOES, keyOf, type Draws } from './draw';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export function Drawings({ place, draw }: { place: string; draw: Draws[] }) { const [, again] = useState(0); useEffect(() => onNote(() => again(n => n + 1)), []); const D = drawings(place), any = draw.some(d => d.does.some(m => D[keyOf(d.band, m)]));
  return <section className="draws" aria-label="Your drawings"><h3>Your drawings</h3><p>{any ? <><Badge s="imagined" /> We made up what they do here. You drew what you saw.</> : 'Press Play and get down small. When one of them does something new, the large button turns into a pencil.'}</p>
    {[...draw].sort((a, b) => +b.does.some(m => D[keyOf(b.band, m)]) - +a.does.some(m => D[keyOf(a.band, m)])).map(d => <div key={d.band}><b>{d.name}</b><ul>{d.does.map(m => { const src = D[keyOf(d.band, m)]; return <li key={m} data-got={!!src}>{src ? <img src={src} alt={`Your drawing of the ${d.name} ${DOES[m]}`} width="264" height="198" /> : <i aria-hidden="true" />}<span>{src ? cap(DOES[m]) : <><span className="fam-hid">Not drawn yet: </span>{DOES[m]}</>}</span></li>; })}</ul></div>)}</section>; }
