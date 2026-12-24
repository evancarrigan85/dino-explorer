// The live scenes, one tap away (Evan, 21 Dec 2026: “We need easy one tap access to all the nearby live scenes, right now too convoluted” ·
// “don't need the place card, just zoom to the scene”). One row, oldest first like the timeline, each a small still piece of its own scene (kept as a file by scripts/doors.cjs, so it is there at once). It
// stands over the timeline on the globe and at the foot of every scene, and slides so the scene nearest the moment shown is in the middle.
// A tap goes into the scene itself; the place's story is one tap from there.
// The row is a band of time (Evan, 22 Dec 2026: “make a few scenes per time, so the moving band may have vertically stacked scenes or animals in that band”):
// each period is a block under its own name, its scenes stacked two high, and after them the animals of that time that are drawn in code.
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Creature } from './creatures/Creature';
import { FAMILIES } from './FamilyView';
import { drawnAs } from './creatures';
import { sheetOf } from './creatures/Creature';
import { later as whenIdle } from './engine/pace';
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
// THE ANIMALS OF THE ROW SIT FOR A PORTRAIT (24 Dec 2026: “Needs to run smoothly in browser”). There are fifty of them, each a solid body, and painting them as the page came took seconds on a phone. Now each is painted only
// once it is in sight and the page has a moment to spare, one after another (`wait`: not before the globe is there), and stays as it was painted; it comes alive while a pointer or the keyboard is on it.
let line: Promise<unknown> = Promise.resolve(); const KEPT = new Map<string, HTMLCanvasElement>(), SIT = 500;
const Portrait = memo(function Portrait({ id, wait }: { id: string; wait: boolean }) { const cv = useRef<HTMLCanvasElement>(null), [sits, setSits] = useState(false), [live, setLive] = useState(false), got = useRef<(() => void) | null>(null);
  const keep = (from: HTMLCanvasElement) => { const c = cv.current; if (!c || !from.width) return; c.width = from.width; c.height = from.height; c.getContext('2d')!.drawImage(from, 0, 0); c.dataset.drawn = 'true'; };
  useEffect(() => { const c = cv.current, link = c?.closest('a'); if (!c || !link || wait) return; let gone = false, near = false, asked = false; const old = KEPT.get(id); if (old) keep(old);
    const io = new IntersectionObserver(e => { near = e[e.length - 1].isIntersecting; if (!near || asked || c.dataset.drawn) return; asked = true;
      line = line.then(() => whenIdle(() => {})).then(() => { asked = false; if (gone || !near) return; return new Promise<void>(ok => { const t = setTimeout(() => done(), 9000), done = () => { clearTimeout(t); got.current = null; setSits(false); ok(); }; got.current = done; setSits(true); }); }); }); io.observe(link);
    const on = () => setLive(true), off = () => setLive(false); link.addEventListener('pointerenter', on); link.addEventListener('focus', on); link.addEventListener('pointerleave', off); link.addEventListener('blur', off);
    return () => { gone = true; got.current?.(); io.disconnect(); link.removeEventListener('pointerenter', on); link.removeEventListener('focus', on); link.removeEventListener('pointerleave', off); link.removeEventListener('blur', off); }; }, [id, wait]);
  // (once it has been painted, and has had half a second to be painted well, its picture is kept)
  useEffect(() => { const c = cv.current, q = c?.nextElementSibling as HTMLCanvasElement | null; if (!sits || !q) return; let t = 0; const seen = () => { if (t || !q.dataset.drawn) return; t = window.setTimeout(() => { const k = document.createElement('canvas'); k.width = q.width; k.height = q.height; if (k.width) { k.getContext('2d')!.drawImage(q, 0, 0); KEPT.set(id, k); keep(k); } got.current?.(); }, SIT); };
    const mo = new MutationObserver(seen); mo.observe(q, { attributes: true, attributeFilter: ['data-drawn'] }); seen(); return () => { mo.disconnect(); clearTimeout(t); }; }, [sits, id]);
  const now = sits || live; return <><canvas ref={cv} className="creature" data-id={id} aria-hidden style={{ objectFit: 'contain', display: now ? 'none' : undefined }} />{now && <Creature id={id} fps={live ? 12 : 4} bust />}</>; });
export const SceneRow = memo(function SceneRow({ t, here, onGo, wait = false }: { t: number; here?: string; onGo?: (id: string) => boolean; wait?: boolean }) { const go = useRef(onGo); go.current = onGo;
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
  const rows = useMemo(() => BANDS.map(b => <li key={b.id} data-band={b.id} className={b === band ? 'now' : ''}>
    <b className="band" style={{ borderColor: b.color }}><span>{b.name}</span></b><div>
    {b.doors.map(s => <a key={s.id} data-place={s.id} href={sceneHref(s)} className={'door' + (s.id === next ? ' near' : '')} aria-current={s.id === here ? 'page' : undefined} aria-label={'Go into the scene: ' + s.name + ', ' + age(s.t) + (s.t >= 1 ? ' years ago' : ' ago')}
      onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (go.current && go.current(s.id)) e.preventDefault(); }}>
      <img src={import.meta.env.BASE_URL + 'doors/' + s.id + '.webp'} alt="" width={176} height={84} decoding="async" /><i><b>{(s.story!.short || s.name).replace(/^The /, '')}</b><span>{age(s.t)}</span></i></a>)}
    {b.beasts.map(q => <a key={q.id} data-beast={q.id} href={q.href} className="beast" aria-label={'Meet ' + q.name}><Portrait id={q.id} wait={wait} /><i><b>{q.name}</b></i></a>)}</div></li>), [band, next, here, wait]);
  if (beasts && !here) return <nav key="animals" className="scenes" aria-label="Families of animals">{tabs}<ul>{FAMILIES.map(f => <li key={f.id}><a data-family={f.id} href={'#/family/' + f.id + '/' + f.members[0].id} aria-label={f.name}><Creature id={f.members[0].id} scene={f.land} fps={15} bust /><b>{f.members[0].name.replace('Tyrannosaurus', 'T.')}</b><span>{f.members.length} to meet</span></a></li>)}</ul></nav>;
  return <nav key="scenes" className="scenes stacked" aria-label="Live scenes and animals, oldest first, by period">{tabs}<ul ref={ul}>{rows}</ul></nav>;
});
