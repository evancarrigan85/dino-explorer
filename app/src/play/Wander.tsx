// Walking about in a whole place (docs/VISIT.md, “A whole place”): the same page, the same buttons and the same thumb as the visit to one animal (Play.tsx), with everybody who lives there (roam.ts). A piece of its own, fetched when a scene's Play is tapped.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sheetFor, Show } from '../engine/show';
import { COUNTRIES } from '../land/world';
import { PLACES } from '../places';
import type { Place } from '../engine/troupe';
import { Play, type Walk } from './Play';
import { findsOf, playOf } from './plays';
import { Roam } from './roam';
import { Whole } from './Whole';
export function Wander({ id, name, clock, shut }: { id: string; name: string; /** the scene's own time: one walks in at it, and it goes on from where one leaves */ clock: { now: number }; shut: () => void }) { const [W, set] = useState<{ place: Place; walk: Walk } | null>(null), [lost, setLost] = useState(false);
  useEffect(() => { let on = true; Promise.all([PLACES[id](), playOf(id)]).then(([place, play]) => { if (!on) return; if (!play) { setLost(true); return; } const from = clock.now; setAt({ place, walk: { place: id, finds: findsOf(play, place.bands), draw: play.draw, bodies: place.bands.map(b => sheetFor(b.sheet)), begin: (who, ground) => { const S = new Show(place); S.ground = ground; return new Roam(S, play, who, ground, from); }, left: t => { clock.now = from + t; } } }); }, () => { if (on) setLost(true); }); const setAt = (q: { place: Place; walk: Walk }) => set(q); return () => { on = false; }; }, [id]);
  const A = W && COUNTRIES[W.place.land].air;
  return createPortal(<Whole name={'You in ' + name} says={'Play: you in ' + name} ground={A ? `linear-gradient(${A.sky[0]}, ${A.sky[1]} 45%, ${A.fog} 60%, ${COUNTRIES[W!.place.land].green})` : '#1c1712'} kept={`meet/stand-${id}.webp`} shut={shut}>{(leave, shown) => lost ? <p className="unmoved" role="status">This place could not come alive. <button type="button" className="link" onClick={() => location.reload()}>Try again</button></p> : W && <Play id={id} fam={id} land={W.place.land} name={name} leave={leave} shown={shown} kin={[]} to={() => {}} walk={W.walk} />}</Whole>, document.body); }
