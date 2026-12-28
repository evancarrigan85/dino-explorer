// A family of animals side by side at their true sizes (Evan, 22 Dec 2026: “like 8 different types of T. rexes … side by side hanging out. So if a
// kid clicks into one, you can see them all just like there”). #/family/<family>/<animal>: the one picked stands large on its own ground, with one
// true thing about it and how that is known; the whole family stands under it at one scale, with the reader beside them. From any scene it is two
// taps: the animal, then “Meet the family”. They did not all live together, and the page says so.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KIN, membersOf } from './atlas';
import { behind, bring, Coming, Lost, piece, Unmoved, useBehind } from './pieces';
import { Badge } from './Evidence';
import type { Status } from './types';
import type { Character } from './engine/types';
import type { Home } from './GlobeLife';
import { alive, Creature, sheetOf, room } from './creatures/Creature';
import type { Meeting as Met } from './creatures/Meeting';
import { familyOf, GoHome } from './kin';
import { readerCm } from './reader';
import { learn, type Habit } from './creatures/habits';
import { FIRST_WALKERS, usual, type Walkers as Party } from './creatures/walkers';
import type { VisitSheet } from './play/answers';
import { Happening, LineUp, WhosComing, companyOf, pretend, useWalkers } from './Walkers';

interface How { says: string; status: Status; refs: { a: string; y: number; t: string; d: string }[] }
interface Member { id: string; name: string; say: string; how: How[]; habit?: Habit; t: [number, number]; sz: string; at: string; scenes: Home[]; land?: string; own?: unknown; visit?: VisitSheet; nature?: Pick<Character, 'pair' | 'wants' | 'job'> & { says: string } }
export interface Family { id: string; name: string; short: string; line: string; land: string; kin?: string; tall?: boolean; members: Member[] }
const years = (x: number) => (Math.round(x * 1000) * 1000).toLocaleString('en'), ago = ([a, b]: [number, number]) => a === 0 ? 'Alive today' : a < 1 ? years(a) + (b === 0 ? ' years ago to today' : ' to ' + years(b) + ' years ago') : b < 0.2 ? a + ' million to ' + years(b) + ' years ago' : a === b ? 'About ' + a + ' million years ago' : a + ' to ' + b + ' million years ago';

/** the way in to the visit one plays oneself: asked for when the picture is alive, so that neither the page nor its picture waits for it (docs/VISIT.md) */
const Door = piece(() => PAINTERS.want().then(m => m.door()), null, null);

/** beside a line that you found out by yourself, in there */
const Found = piece(() => PAINTERS.want().then(m => m.found()), null, null);

/** Who it is, under its name (Evan, 24 Dec 2026: “every animal has a personality, behaviors, loops, and a purpose”; “they have to have character … but they also have to be based in science”).
 *  In two voices. First the storyteller's, all of it imagined and marked so: two words that pull against each other, what it wants, and the one habit nobody else has. Then the plain voice of a
 *  fact: what it did for the world it lived in, how sure that is and the paper that says so. One with no paper for that keeps quiet about it. (People are they, and we are we) */
function Nature({ m, folk, found }: { m: Member; folk?: boolean; found?: ReactNode }) { const c = m.nature, we = m.id === 'sapiens', it = we ? 'We' : folk ? 'They' : 'It'; if (!c) return null;
  return <section className="fam-nature" aria-labelledby="fam-nature" aria-live="polite"><h2 id="fam-nature" className="fam-hid">{we ? 'What we are like' : folk ? 'What they were like' : 'What it is like'}</h2>
    <div className="fam-story"><p className="fam-like"><span className="fam-hid">{m.name}. </span><span>{c.pair[0][0].toUpperCase() + c.pair[0].slice(1)} and {c.pair[1]}.</span> <span>{it} want{it === 'It' && 's'} {c.wants}.</span></p><p className="fam-tell">{c.says} <Badge s="imagined" /></p></div>
    {c.job && <p className="fam-job"><b>{we ? 'What we do' : folk ? 'What they did' : 'Its job'}</b> {c.job.says} <span className="fam-said"><Badge s={c.job.status} /> {c.job.refs.map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a.replace("'", '’')} {r.y}</a>)}{found}</span></p>}
  </section>; }

type Visit = typeof Met;
/** the painters: asked for in the same moment as this page, they take over from the kept pictures when they are here */
const PAINTERS = behind(() => Promise.all([import('./creatures/Meeting'), alive()]).then(([m]) => m)); void PAINTERS.want().catch(() => { /* (the large picture says so) */ });
/** the large picture: its first moment, kept as a file (public/meet), until the living one stands over it. The file shows those who come at first: where the reader chose others it is not shown, unless nothing else will come */
function Hero({ at, w, ...P }: Omit<Parameters<Visit>[0], 'label'> & { at: '' | 'here' | 'lost'; w: Party; called: string }) { const { called, ...M } = P, V = PAINTERS.here()?.Meeting, here = at === 'here', lost = at === 'lost', calm = matchMedia('(prefers-reduced-motion: reduce)').matches && !lost, same = usual(w), label = (q: Party) => called + ', drawn in code from the evidence. Going along beside it: ' + companyOf(q);
  return <>{!calm && (same || lost) && <img className="fam-kept" src={import.meta.env.BASE_URL + 'meet/' + P.id + '.webp'} alt={here ? '' : label(same ? w : FIRST_WALKERS)} aria-hidden={here || undefined} />}{here && V ? <V {...M} label={label(w)} /> : null}{lost && <Unmoved />}</>; }

export function FamilyView({ fam, who }: { fam: string; who?: string }) { const [F, set] = useState<Family | null>(null), [lost, setLost] = useState(false), id = KIN.some(f => f.id === fam) ? fam : (KIN.find(f => f.id === (familyOf(fam) ?? familyOf(who))?.id) ?? KIN[0]).id /* (an address with no family, or a wrong one, finds the animal it names all the same) */;
  useEffect(() => { let on = true; bring(() => membersOf(id)).then(f => { if (f) learn(f.members); if (on) set(f); }, () => { if (on) setLost(true); }); return () => { on = false; }; }, [id]); return F ? <Members key={F.id} F={F} who={who ?? fam} /> : lost ? <Lost /> : <Coming like="fam" />; }
function Members({ F, who }: { F: Family; who?: string }) {
  const [id, setId] = useState(who && F.members.some(m => m.id === who) ? who : F.members[0].id), m = F.members.find(q => q.id === id)!, row = useRef<HTMLUListElement>(null), first = useRef(true), [play, setPlay] = useState(false);
  useEffect(() => { if (who && F.members.some(q => q.id === who)) setId(who); }, [who, F]);
  useEffect(() => { const u = row.current, li = u?.querySelector<HTMLElement>('[data-id="' + id + '"]')?.closest('li'); if (u && li) u.scrollTo({ left: li.offsetLeft - (u.clientWidth - li.offsetWidth) / 2, behavior: first.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); first.current = false; }, [id]);
  const pick = (q: string) => { setId(q); try { history.replaceState(null, '', '#/family/' + F.id + '/' + q); } catch { /* the address is a convenience */ } };
  const back = () => { if (history.length > 1) history.back(); else location.hash = ''; };
  const step = (d: number) => { const i = F.members.findIndex(q => q.id === id); pick(F.members[(i + d + F.members.length) % F.members.length].id); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (play) return; if (e.key === 'Escape') back(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  // (its own scene; for one that has none yet, the relative nearest in time that has)
  const mid = (q: Member) => (q.t[0] + q.t[1]) / 2, kin = m.scenes.length ? null : F.members.filter(q => q.scenes.length).sort((a, b) => Math.abs(mid(a) - mid(m)) - Math.abs(mid(b) - mid(m)))[0];
  const long = Math.max(...F.members.map(q => sheetOf(q.id)!.len)), ppm = Math.min(172 / long, 92 / Math.max(...F.members.map(q => room(sheetOf(q.id)!, 1).h))), me = readerCm(), w = useWalkers(), hero = useRef<HTMLElement>(null), at = useBehind(PAINTERS, () => () => {}, []), Hear = PAINTERS.here()?.HearThem /* (a dog's voice comes with the picture he barks in) */, others = KIN.filter(f => f.id !== F.id);
  return <main className="fam">
    <header className="fam-head"><button className="fam-back" onClick={back} aria-label="Back">‹</button><div><h1>{F.name}</h1><p>{F.line.replace(/\b([A-Z]\.) (?=[a-z])/g, '$1\u00a0') /* (T. rex is one name, and stays on one line) */}</p></div></header>
    <div className="fam-over">{at === 'here' && <Door id={id} fam={'family/' + F.id} land={m.land || F.land} name={m.name} folk={F.tall} visit={m.visit} open={play} on={setPlay} kin={F.members.filter(q => q.id !== id && q.visit?.finds.length)} to={pick} />}</div>
    <section className="fam-hero" ref={hero}><Hero key={id} id={id} cm={me.cm} scene={m.land || F.land} at={play ? '' : at} w={w} called={m.name} className="fam-big" />
      <button className="fam-step prev" onClick={() => step(-1)} aria-label="The one before">‹</button><button className="fam-step next" onClick={() => step(1)} aria-label="The next one">›</button></section>
    <div className="fam-strip"><Happening of={hero} />{at !== 'lost' && <WhosComing />}{at === 'here' && Hear && <Hear of={hero} scene={m.land || F.land} />}</div>
    <div className="fam-go"><p><b>{m.name}</b>{m.at}</p>{m.scenes.length ? <GoHome h={m.scenes[0]} folk={F.tall} /> : kin && <GoHome h={kin.scenes[0]} kin={kin.name} folk={F.tall} />}</div>
    <Nature m={m} folk={F.tall} found={at === 'here' && m.visit && m.nature?.job && <Found fam={'family/' + F.id} name={m.id} line={m.nature.job.says} />} />
    <section className="fam-row" aria-label={F.name + ', side by side at their true sizes'}>
      <ul ref={row}><li className={'fam-floor ' + (F.land === 'sea' ? 'sea' : '')} aria-hidden="true"><i /></li>
        <LineUp ppm={ppm} wet={F.land === 'sea'} own={me.set ? me.cm / 100 : null} />
        {F.members.map(q => { const s = sheetOf(q.id)!, r = room(s, ppm); return <li key={q.id} style={{ width: Math.max(52, q.name.length * 7.6 + 18, r.w * 1.04 + 6) }}>
          <button data-id={q.id} aria-pressed={q.id === id} aria-label={q.name + ', about ' + s.len + ' metres ' + (F.tall ? 'tall' : 'long')} onClick={() => pick(q.id)}><span className="fam-stand" style={{ width: r.w * 1.2 + 8 }}><Creature id={q.id} ppm={ppm} fps={15} rest /></span><b>{q.name}</b><small>{F.tall && s.guess ? 'about ' : ''}{s.len} m</small></button></li>; })}</ul>
      <p className="fam-true">True sizes, side by side. {F.kin ? F.kin + ' ' : ''}They lived at different times and places, so most never met.</p></section>
    <section className="fam-say" aria-live="polite">
      <h2>{m.name}</h2><p className="fam-when">{ago(m.t)}</p><p className="fam-one">{m.say}</p>
      <h3>How we know</h3><ul className="fam-how">{m.how.map((h, i) => <li key={i}><Badge s={h.status} /> {h.says} {h.refs.map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a} {r.y}</a>)}{at === 'here' && m.visit && <Found fam={'family/' + F.id} name={m.id} line={h.says} />}</li>)}</ul>
      {!m.own && <a className="fam-card" href={'#/globe3d/' + m.t[1] + '?open=life:' + m.id}>Everything here about {m.name} <span aria-hidden="true">→</span></a>}
      <p className="fam-credit">Drawn in code. Its pose, its walk, its colours and its markings are imagined, except where a line above says how we know. Its eye is a little larger than life. {pretend(w)} to show how big it was. What each one is like, what it wants, its habit and how it takes to whoever walks along are made up, to fit its body and its food.</p>
      <nav className="fam-more" aria-label="More families"><h3>More families</h3>{others.map(f => <a key={f.id} href={'#/family/' + f.id + '/' + f.members[0].id}><Creature id={f.members[0].id} fps={12} bust rest />{f.name}</a>)}</nav>
    </section></main>;
}
