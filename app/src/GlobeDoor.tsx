// The live scenes, one tap away (Evan, 21 Dec 2026: “We need easy one tap access to all the nearby live scenes, right now too convoluted” ·
// “don't need the place card, just zoom to the scene”). One row, oldest first like the timeline, each a small still piece of its own scene (kept as a file by scripts/doors.cjs, so it is there at once). It
// stands over the timeline on the globe and at the foot of every scene, and slides so the scene nearest the moment shown is in the middle.
// A tap goes into the scene itself; the place's story is one tap from there.
import { useEffect, useRef, useState } from 'react';
import { Creature } from './creatures/Creature';
import { FAMILIES } from './FamilyView';
import sitesJson from './content/sites.json';
import type { Site } from './types';

export const DOORS = (sitesJson as unknown as Site[]).filter(s => s.story && s.dio).sort((a, b) => b.t - a.t);
export const sceneHref = (s: { id: string; t: number }) => '#/diorama/' + s.id + '/at/' + s.t;
const far = (a: number, b: number) => Math.abs(Math.log(Math.max(a, 0.01) / Math.max(b, 0.01)));
export function SceneRow({ t, here, onGo }: { t: number; here?: string; onGo?: (id: string) => boolean }) {
  const first = useRef(true), ul = useRef<HTMLUListElement>(null), next = DOORS.reduce((a, s) => far(s.t, t) < far(a.t, t) ? s : a, DOORS[0]).id, [beasts, setBeasts] = useState(false);
  useEffect(() => { const u = ul.current, li = u?.querySelector<HTMLElement>('[data-place="' + next + '"]')?.parentElement; if (!u || !li) return;
    u.scrollTo({ left: li.offsetLeft - (u.clientWidth - li.offsetWidth) / 2, behavior: first.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); first.current = false; }, [next, beasts]);
  // (on the globe the row has two sides: the scenes, and the families of animals; Evan, 22 Dec 2026: “2 clicks away from the start, to get to the whole family”)
  const tabs = here ? <b className="scenes-t">Live scenes</b> : <div className="scenes-t two"><button aria-pressed={!beasts} onClick={() => { first.current = true; setBeasts(false); }}>Scenes</button><button aria-pressed={beasts} onClick={() => setBeasts(true)}>Animals</button></div>;
  if (beasts && !here) return <nav key="animals" className="scenes" aria-label="Families of animals">{tabs}<ul>{FAMILIES.map(f => <li key={f.id}><a data-family={f.id} href={'#/family/' + f.id + '/' + f.members[0].id} aria-label={f.name}><Creature id={f.members[0].id} scene={f.land} fps={15} /><b>{f.members[0].name.replace('Tyrannosaurus', 'T.')}</b><span>{f.members.length} to meet</span></a></li>)}</ul></nav>;
  return <nav key="scenes" className="scenes" aria-label="Live scenes, oldest first">{tabs}<ul ref={ul}>{DOORS.map(s => <li key={s.id}>
    <a data-place={s.id} href={sceneHref(s)} className={s.id === next ? 'near' : ''} aria-current={s.id === here ? 'page' : undefined} aria-label={'Go into the scene: ' + s.name + ', ' + s.t + ' million years ago'}
      onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (onGo && onGo(s.id)) e.preventDefault(); }}>
      <img src={import.meta.env.BASE_URL + 'doors/' + s.id + '.webp'} alt="" width={176} height={84} decoding="async" /><b>{(s.story!.short || s.name).replace(/^The /, '')}</b><span>{s.t} million</span></a></li>)}</ul></nav>;
}
