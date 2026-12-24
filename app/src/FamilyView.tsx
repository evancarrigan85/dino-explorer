// A family of animals side by side at their true sizes (Evan, 22 Dec 2026: “like 8 different types of T. rexes … side by side hanging out. So if a
// kid clicks into one, you can see them all just like there”). #/family/<family>/<animal>: the one picked stands large on its own ground, with one
// true thing about it and how that is known; the whole family stands under it at one scale, with the reader beside them. From any scene it is two
// taps: the animal, then “Meet the family”. They did not all live together, and the page says so.
import { useEffect, useRef, useState } from 'react';
import familiesJson from './content/families.json';
import charactersJson from './content/characters.json';
import { Badge } from './Evidence';
import type { Status } from './types';
import type { Character } from './engine/types';
import type { Home } from './GlobeLife';
import { Creature, sheetOf, room, usePassing } from './creatures/Creature';
import { Meeting } from './creatures/Meeting';
import { pace } from './creatures';
import { readerCm } from './GlobeBeside';

interface How { says: string; status: Status; refs: { a: string; y: number; t: string; d: string }[] }
interface Member { id: string; name: string; say: string; how: How[]; t: [number, number]; sz: string; at: string; scenes: Home[]; land?: string; own?: unknown }
export interface Family { id: string; name: string; short: string; line: string; land: string; kin?: string; tall?: boolean; members: Member[] }
export const FAMILIES = familiesJson as unknown as Family[];
/** the family an animal is drawn in, if it is */
export const familyOf = (id: string | null | undefined) => id ? FAMILIES.find(f => f.members.some(m => m.id === id)) : undefined;
export const familyHref = (id: string) => { const f = familyOf(id); return f ? '#/family/' + f.id + '/' + id : ''; };
const years = (x: number) => (Math.round(x * 1000) * 1000).toLocaleString('en'), ago = ([a, b]: [number, number]) => a === 0 ? 'Alive today' : a < 1 ? years(a) + (b === 0 ? ' years ago to today' : ' to ' + years(b) + ' years ago') : b < 0.2 ? a + ' million to ' + years(b) + ' years ago' : a === b ? 'About ' + a + ' million years ago' : a + ' to ' + b + ' million years ago';

/** one tap from an animal's card to the scene it lives in (Evan, 23 Dec 2026: “with one more button press from that card view of the animal, go to the scene that it lives in”) */
export const homeHref = (h: Home) => '#/diorama/' + h.id + '/at/' + h.t + '?who=' + encodeURIComponent(h.who);
export const GoHome = ({ h, kin, folk }: { h: Home; kin?: string; folk?: boolean }) => <a className={'fam-home' + (kin ? ' kin' : '')} data-home={h.id} href={homeHref(h)}>{kin ? <span><small>No scene of {folk ? 'their' : 'its'} own yet.</small>Visit {folk ? 'their relatives, ' + (/’s /.test(kin) ? '' : 'the ') : 'its relative '}{kin} <i aria-hidden="true">→</i></span> : <span><small>{h.name}</small>Go to {folk ? 'their' : 'its'} scene <i aria-hidden="true">→</i></span>}</a>;

/** Who it is, under its name (Evan, 24 Dec 2026: “every animal has a personality, behaviors, loops, and a purpose”; “they have to have character … but they also have to be based in science”).
 *  In two voices. First the storyteller's, all of it imagined and marked so: two words that pull against each other, what it wants, and the one habit nobody else has. Then the plain voice of a
 *  fact: what it did for the world it lived in, how sure that is and the paper that says so. One with no paper for that keeps quiet about it. (People are they, and we are we) */
const CHARACTERS = charactersJson as unknown as Record<string, Character>;
function Nature({ m, folk }: { m: Member; folk?: boolean }) { const c = CHARACTERS[m.id], we = m.id === 'sapiens', it = we ? 'We' : folk ? 'They' : 'It'; if (!c) return null;
  return <section className="fam-nature" aria-labelledby="fam-nature" aria-live="polite"><h2 id="fam-nature" className="fam-hid">{we ? 'What we are like' : folk ? 'What they were like' : 'What it is like'}</h2>
    <div className="fam-story"><p className="fam-like"><span className="fam-hid">{m.name}. </span><span>{c.pair[0][0].toUpperCase() + c.pair[0].slice(1)} and {c.pair[1]}.</span> <span>{it} want{it === 'It' && 's'} {c.wants}.</span></p><p className="fam-tell">{c.tell.says} <Badge s="imagined" /></p></div>
    {c.job && <p className="fam-job"><b>{we ? 'What we do' : folk ? 'What they did' : 'Its job'}</b> {c.job.says} <span className="fam-said"><Badge s={c.job.status} /> {c.job.refs.map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a.replace("'", '’')} {r.y}</a>)}</span></p>}
  </section>; }

export function FamilyView({ fam, who }: { fam: string; who?: string }) {
  const F = FAMILIES.find(f => f.id === fam) || FAMILIES[0], [id, setId] = useState(who && F.members.some(m => m.id === who) ? who : F.members[0].id), m = F.members.find(q => q.id === id)!, row = useRef<HTMLUListElement>(null), first = useRef(true);
  useEffect(() => { if (who && F.members.some(q => q.id === who)) setId(who); }, [who, F]);
  useEffect(() => { const u = row.current, li = u?.querySelector<HTMLElement>('[data-id="' + id + '"]')?.closest('li'); if (u && li) u.scrollTo({ left: li.offsetLeft - (u.clientWidth - li.offsetWidth) / 2, behavior: first.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); first.current = false; }, [id]);
  const pick = (q: string) => { setId(q); try { history.replaceState(null, '', '#/family/' + F.id + '/' + q); } catch { /* the address is a convenience */ } };
  const back = () => { if (history.length > 1) history.back(); else location.hash = ''; };
  const step = (d: number) => { const i = F.members.findIndex(q => q.id === id); pick(F.members[(i + d + F.members.length) % F.members.length].id); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') back(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  // (its own scene; for one that has none yet, the relative nearest in time that has)
  const mid = (q: Member) => (q.t[0] + q.t[1]) / 2, kin = m.scenes.length ? null : F.members.filter(q => q.scenes.length).sort((a, b) => Math.abs(mid(a) - mid(m)) - Math.abs(mid(b) - mid(m)))[0];
  const long = Math.max(...F.members.map(q => sheetOf(q.id)!.len)), ppm = Math.min(172 / long, 92 / Math.max(...F.members.map(q => room(sheetOf(q.id)!, 1).h))), me = readerCm(), tall = me.cm / 100, others = FAMILIES.filter(f => f !== F);
  // the family goes along together at one speed, midway between the slowest one's easy walk and the quickest's: the small ones take quick steps, the giants slow ones
  const speed = Math.exp(F.members.reduce((a, q) => a + Math.log(pace(sheetOf(q.id)!)), 0) / F.members.length), floor = useRef<HTMLElement>(null); usePassing(floor, speed * ppm);
  return <main className="fam">
    <header className="fam-head"><button className="fam-back" onClick={back} aria-label="Back">‹</button><div><h1>{F.name}</h1><p>{F.line}</p></div></header>
    <section className="fam-hero"><Meeting key={id} id={id} cm={me.cm} scene={m.land || F.land} label={m.name + ', drawn in code from the evidence, and a child of today who walks beside it and makes friends with it'} className="fam-big" />
      <button className="fam-step prev" onClick={() => step(-1)} aria-label="The one before">‹</button><button className="fam-step next" onClick={() => step(1)} aria-label="The next one">›</button></section>
    <div className="fam-go"><p><b>{m.name}</b>{m.at}</p>{m.scenes.length ? <GoHome h={m.scenes[0]} folk={F.tall} /> : kin && <GoHome h={kin.scenes[0]} kin={kin.name} folk={F.tall} />}</div>
    <Nature m={m} folk={F.tall} />
    <section className="fam-row" aria-label={F.name + ', side by side at their true sizes'}>
      <ul ref={row}><li className={'fam-floor ' + (F.land === 'sea' ? 'sea' : '')} aria-hidden="true"><i ref={floor} /></li>
        <li className="fam-me" style={{ width: Math.max(46, tall * ppm * 0.6) }}><span className="fam-stand" style={{ width: tall * ppm * (F.land === 'sea' ? 1.3 : 0.8) + 12 }}><Creature id={F.land === 'sea' ? 'kid-swims' : 'kid'} ppm={ppm * tall / 1.4} speed={speed * 1.4 / tall} fps={15} /></span><b>{me.set ? 'You' : 'A child'}</b><small>{tall.toFixed(1)} m</small></li>
        {F.members.map(q => { const s = sheetOf(q.id)!, r = room(s, ppm); return <li key={q.id} style={{ width: Math.max(52, q.name.length * 7.6 + 18, r.w * 1.04 + 6) }}>
          <button data-id={q.id} aria-pressed={q.id === id} aria-label={q.name + ', about ' + s.len + ' metres ' + (F.tall ? 'tall' : 'long')} onClick={() => pick(q.id)}><span className="fam-stand" style={{ width: r.w * 1.2 + 8 }}><Creature id={q.id} ppm={ppm} speed={speed} fps={15} /></span><b>{q.name}</b><small>{F.tall && s.guess ? 'about ' : ''}{s.len} m</small></button></li>; })}</ul>
      <p className="fam-true">True sizes, side by side. {F.kin ? F.kin + ' ' : ''}They lived at different times and places, so most never met.</p></section>
    <section className="fam-say" aria-live="polite">
      <h2>{m.name}</h2><p className="fam-when">{ago(m.t)}</p><p className="fam-one">{m.say}</p>
      <h3>How we know</h3><ul className="fam-how">{m.how.map((h, i) => <li key={i}><Badge s={h.status} /> {h.says} {h.refs.map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a} {r.y}</a>)}</li>)}</ul>
      {!m.own && <a className="fam-card" href={'#/globe3d/' + m.t[1] + '?open=life:' + m.id}>Everything here about {m.name} <span aria-hidden="true">→</span></a>}
      <p className="fam-credit">Drawn in code. Its pose, its walk, its colours and its markings are imagined, except where a line above says how we know. Its eye is a little larger than life. The child who walks along is make-believe, and is here to show how big it was. What each one is like, what it wants, its habit and how it takes to the child are made up, to fit its body and its food.</p>
      <nav className="fam-more" aria-label="More families"><h3>More families</h3>{others.map(f => <a key={f.id} href={'#/family/' + f.id + '/' + f.members[0].id}><Creature id={f.members[0].id} fps={6} bust />{f.name}</a>)}</nav>
    </section></main>;
}
