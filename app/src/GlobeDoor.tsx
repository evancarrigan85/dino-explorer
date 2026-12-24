// The live scenes, one tap away (Evan, 21 Dec 2026: “We need easy one tap access to all the nearby live scenes, right now too convoluted” ·
// “don't need the place card, just zoom to the scene”). One row, oldest first like the timeline, each a small still piece of its own scene (kept as a file by scripts/doors.cjs, so it is there at once). It
// stands over the timeline on the globe and at the foot of every scene, and slides so the scene nearest the moment shown is in the middle.
// A tap goes into the scene itself; the place's story is one tap from there.
// The row is a band of time (Evan, 22 Dec 2026: “make a few scenes per time, so the moving band may have vertically stacked scenes or animals in that band”):
// each period is a block under its own name, its scenes stacked two high, and after them the animals of that time that are drawn in code.
import { useEffect, useRef, useState } from 'react';
import { Creature } from './creatures/Creature';
import { FAMILIES } from './FamilyView';
import { drawnAs } from './creatures';
import { sheetOf } from './creatures/Creature';
import periodsJson from './content/periods.json';
import sitesJson from './content/sites.json';
import type { Site } from './types';

export const DOORS = (sitesJson as unknown as Site[]).filter(s => s.story && s.dio).sort((a, b) => b.t - a.t);
export const sceneHref = (s: { id: string; t: number }) => '#/diorama/' + s.id + '/at/' + s.t;
const far = (a: number, b: number) => Math.abs(Math.log(Math.max(a, 0.01) / Math.max(b, 0.01)));
const PERIODS = periodsJson as { id: string; name: string; start: number; end: number; color: string }[];
/** a scene's age in words short enough for its card: “66.5 million”, “36,000 years” */
const age = (t: number) => t >= 1 ? t.toLocaleString('en') + ' million' : Math.round(t * 1e6).toLocaleString('en') + ' years';
interface Beast { id: string; name: string; href: string; land: string; key: string }
interface Band { id: string; name: string; color: string; start: number; end: number; doors: Site[]; beasts: Beast[] }
/** the periods that have something to show, oldest first: their scenes, and animals of that time drawn in code (one of each family first; those of its own scenes where no family has them) */
export const BANDS: Band[] = PERIODS.filter(p => p.id !== 'holocene').sort((a, b) => b.start - a.start).map(p => {
  const end = p.id === 'quaternary' ? 0 : p.end, doors = DOORS.filter(s => s.t <= p.start && s.t > end), inside = ([a, b]: [number, number]) => (a + b) / 2 <= p.start && (a + b) / 2 > end;
  const kin = FAMILIES.map(f => f.members.filter(m => inside(m.t)).map(m => ({ id: m.id, name: m.name.replace('Tyrannosaurus rex', 'T. rex').replace('Tyrannosaurus', 'T.'), href: '#/family/' + f.id + '/' + m.id, land: m.land || f.land, key: 'data-family' })));
  const beasts: Beast[] = []; for (let k = 0; k < 9; k++) for (const f of kin) if (f[k] && beasts.length < 6) beasts.push(f[k]);
  for (const s of doors) for (const c of (s.cast || []) as { name: string }[]) { const d = drawnAs(c.name); if (d && sheetOf(d.id) && beasts.length < 4 && !beasts.some(b => b.id === d.id)) beasts.push({ id: d.id, name: c.name.replace(/^an? /, ''), href: sceneHref(s) + '?who=' + encodeURIComponent(c.name), land: '', key: 'data-who' }); }
  if ((doors.length + beasts.length) % 2 && beasts.length > 1) beasts.pop();   // (two high: an even number leaves no hole)
  return { id: p.id, name: p.name, color: p.color, start: p.start, end, doors, beasts }; }).filter(b => b.doors.length || b.beasts.length);
export function SceneRow({ t, here, onGo }: { t: number; here?: string; onGo?: (id: string) => boolean }) {
  const first = useRef(true), ul = useRef<HTMLUListElement>(null), [beasts, setBeasts] = useState(false);
  // the band the moment is in (or the nearest), and in it the nearest scene
  const band = BANDS.find(b => t < b.start && t >= b.end) || BANDS.reduce((a, b) => Math.min(far(b.start, t), far(b.end, t)) < Math.min(far(a.start, t), far(a.end, t)) ? b : a, BANDS[0]);
  const near = band.doors.length ? band.doors : DOORS, next = here && near.some(s => s.id === here) ? here : near.reduce((a, s) => far(s.t, t) < far(a.t, t) ? s : a, near[0]).id;
  useEffect(() => { const u = ul.current; if (!u) return; const B = u.querySelector<HTMLElement>('[data-band="' + band.id + '"]'), a = B?.querySelector<HTMLElement>('[data-place="' + next + '"]'); if (!B) return;
    // (a band wider than the row is slid so its nearest scene is in the middle; a narrower one stands in the middle whole)
    const w = B.offsetWidth, x = a && w > u.clientWidth ? Math.max(B.offsetLeft, Math.min(B.offsetLeft + w - u.clientWidth, a.offsetLeft - (u.clientWidth - a.offsetWidth) / 2)) : B.offsetLeft - (u.clientWidth - w) / 2;
    u.scrollTo({ left: x, behavior: first.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); first.current = false; }, [next, band, beasts]);
  // (on the globe the row has two sides: the scenes, and the families of animals; Evan, 22 Dec 2026: “2 clicks away from the start, to get to the whole family”)
  const tabs = here ? <b className="scenes-t">Live scenes</b> : <div className="scenes-t two"><button aria-pressed={!beasts} onClick={() => { first.current = true; setBeasts(false); }}>Scenes</button><button aria-pressed={beasts} onClick={() => setBeasts(true)}>Animals</button></div>;
  if (beasts && !here) return <nav key="animals" className="scenes" aria-label="Families of animals">{tabs}<ul>{FAMILIES.map(f => <li key={f.id}><a data-family={f.id} href={'#/family/' + f.id + '/' + f.members[0].id} aria-label={f.name}><Creature id={f.members[0].id} scene={f.land} fps={15} bust /><b>{f.members[0].name.replace('Tyrannosaurus', 'T.')}</b><span>{f.members.length} to meet</span></a></li>)}</ul></nav>;
  return <nav key="scenes" className="scenes stacked" aria-label="Live scenes and animals, oldest first, by period">{tabs}<ul ref={ul}>{BANDS.map(b => <li key={b.id} data-band={b.id} className={b === band ? 'now' : ''}>
    <b className="band" style={{ borderColor: b.color }}><span>{b.name}</span></b><div>
    {b.doors.map(s => <a key={s.id} data-place={s.id} href={sceneHref(s)} className={'door' + (s.id === next ? ' near' : '')} aria-current={s.id === here ? 'page' : undefined} aria-label={'Go into the scene: ' + s.name + ', ' + age(s.t) + (s.t >= 1 ? ' years ago' : ' ago')}
      onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (onGo && onGo(s.id)) e.preventDefault(); }}>
      <img src={import.meta.env.BASE_URL + 'doors/' + s.id + '.webp'} alt="" width={176} height={84} decoding="async" /><i><b>{(s.story!.short || s.name).replace(/^The /, '')}</b><span>{age(s.t)}</span></i></a>)}
    {b.beasts.map(q => <a key={q.id} data-beast={q.id} href={q.href} className="beast" aria-label={'Meet ' + q.name}><Creature id={q.id} fps={here ? 3 : 12} bust /><i><b>{q.name}</b></i></a>)}</div></li>)}</ul></nav>;
}
