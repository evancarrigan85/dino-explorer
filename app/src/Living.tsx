// Standing in a place, on the ground, among everybody who lives there (docs/ENGINE.md). “It's a comfy game.” “Every animal has a personality, behaviors, loops, and a purpose.” (Evan, 24 Dec 2026) Nothing is asked of the reader:
// each animal has its own day and goes about it, the camera strolls from one to the next as the words under it do, and whoever is touched answers. Drag to look round, pinch to come nearer, tap somebody to go along with them.
// Everything seen is worked out from the clock (engine/show.ts); the checks set it with __diorama.set.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Cast, Scene, Status } from './diorama/scene';
import type { Can, Offer } from './engine/live';
import { count, onNote } from './engine/notes';
import type { Voice } from './engine/voice';
import { Notebook, type Lives } from './Notebook';
import { SURE } from './atlas';
import { SceneRow } from './GlobeDoor';
import { Speed } from './Speed';
import { Badge } from './Evidence';
import { Creature } from './creatures/Lazy';
import { familyHref, familyOf } from './kin';
import { behind, piece, Unmoved, useBehind, whole } from './pieces';
import { canWalk } from './play/plays';
import { BASIS_WORDS, sizeText } from './size';
import type { CastMember } from './types';

const LIVE = behind(() => import('./engine/live').then(whole)); void LIVE.want().catch(() => { /* (the place says so) */ });
const Wander = piece(() => import('./play/Wander').then(m => m.Wander), null, <Unmoved />);
export function Living({ scene, onBack }: { scene: Scene; onBack: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), tag = useRef<HTMLSpanElement>(null), [pick, setPick] = useState<Cast | string | null>(null), pickRef = useRef(pick), [sure, setSure] = useState(false), [words, setSay] = useState(scene.acts?.[0]?.say || ''), [rate, setRate] = useState(1), rateRef = useRef(1), [flat, setFlat] = useState(false), [now, setNow] = useState(''), [loud, setLoud] = useState(false), voice = useRef<Voice | null>(null), [can, setCan] = useState<Can>({ voice: '', offers: [] }), act = useRef<(k: Offer | null) => void>(() => {}), goTo = useRef<(name: string) => void>(() => {}), [book, setBook] = useState(false), [more, setMore] = useState(false), [lives, setLives] = useState<Lives[]>([]), [notes, setNotes] = useState(() => count(scene.id)), [fresh, setFresh] = useState('');
  const above = !('land' in scene && (scene as { land?: unknown }).land === 'country');
  // (walking about in it oneself, docs/VISIT.md, “A whole place”: the scene waits meanwhile, and goes on from where one leaves it)
  const [play, setPlay] = useState(false), clock = useMemo(() => ({ now: 0 }), [scene.id]), door = useRef<HTMLButtonElement>(null), was = useRef(false); useEffect(() => { if (was.current && !play) door.current?.focus({ preventScroll: true }); was.current = play; }, [play]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, next = useRef<() => void>(() => {}), letGo = useRef<() => void>(() => {}), redraw = useRef<() => void>(() => {}); rateRef.current = rate; pickRef.current = pick;
  // (the stage and everybody on it: asked for as this file is read; until they are here, its first moment as a kept picture)
  const page = { clock, calm, cv, tag, rateRef, pickRef, voice, act, goTo, next, letGo, redraw, setPick, setSure, setSay, setFlat, setNow, setCan, setBook, setMore, setLives, setFresh }, at = useBehind(LIVE, m => play ? () => {} : m.live(scene, page), [scene, calm, play]), A = LIVE.here(), lost = at === 'lost';
  useEffect(() => { redraw.current(); }, [pick]);
  // (a device that cannot draw it is shown the view from above, unless it was the ground that was asked for)
  useEffect(() => { if (flat && above && !/\/stand\b/.test(location.hash)) location.replace('#/diorama/' + scene.id + '/above' + (location.hash.match(/\?.*/) || [''])[0]); }, [flat]);
  // sound: off until it is asked for, and quiet again when the page is left or out of sight
  const sound = () => { if (!A) return; const yes = !loud; setLoud(yes); if (yes && !voice.current) voice.current = new A.Voice(new AudioContext()); const V = voice.current; if (!V) return; if (yes) void (V.ctx as AudioContext).resume(); V.on(yes); };
  useEffect(() => { const hide = () => { const c = voice.current?.ctx as AudioContext | undefined; if (c) void (document.hidden ? c.suspend() : c.resume()); }; document.addEventListener('visibilitychange', hide); return () => { document.removeEventListener('visibilitychange', hide); void (voice.current?.ctx as AudioContext | undefined)?.close(); voice.current = null; }; }, []);
  useEffect(() => onNote(() => setNotes(count(scene.id))), [scene.id]); useEffect(() => { if (!fresh) return; const id = setTimeout(() => setFresh(''), 4200); return () => clearTimeout(id); }, [fresh]);
  const shut = () => { setBook(false);  setPick(null); letGo.current(); };
  useEffect(() => { if (play) return; const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (pick || book) shut(); else if (sure) setSure(false); else onBack(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [pick, sure, book, onBack, play]);
  const dec = (id: string) => scene.decisions[id], cite = (keys: string[]) => keys.map(k => scene.refs[k]).filter(Boolean), beast = pick && typeof pick !== 'string' ? pick : null, part = typeof pick === 'string' ? scene.ground.find(g => g.id === pick) : null, fam = beast ? familyOf(beast.card) : null;
  const Papers = ({ keys }: { keys: string[] }) => cite(keys).length ? <p className="dio-refs">{cite(keys).map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a} {r.y}</a>)}</p> : null;
  // (left alone a while, the buttons and the row of scenes step back and leave the picture; any touch or key brings them again)
  const [quiet, setQuiet] = useState(false), busy = calm || !!pick || sure || book;
  useEffect(() => { if (busy) { setQuiet(false); return; } let id = 0; const wake = () => { setQuiet(false); clearTimeout(id); id = window.setTimeout(() => setQuiet(true), 6000); }; wake(); for (const k of ['pointerdown', 'pointermove', 'keydown', 'focusin']) addEventListener(k, wake); return () => { clearTimeout(id); for (const k of ['pointerdown', 'pointermove', 'keydown', 'focusin']) removeEventListener(k, wake); }; }, [busy]);
  const foot = useRef<HTMLElement>(null); useEffect(() => { const f = foot.current, l = f?.querySelector('.dio-land') as HTMLElement | null; if (f && l && quiet && innerWidth <= 760) f.style.setProperty('--drop', Math.max(0, f.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom - 26) + 'px'); }, [quiet]);
  return <main className={'dio walk living' + (pick || sure || book ? ' carded' : '') + (quiet ? ' quiet' : '')}>
    {flat ? <p className="dio-wait">This device cannot draw a place you stand in. {above && <><a href={'#/diorama/' + scene.id + '/above'}>See it from above</a>, or </>}<a href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>{above ? 'read' : 'Read'} its story</a>{above ? '.' : ' instead.'}</p> : <canvas ref={cv} className="dio-cv" style={calm ? undefined : { background: `url(${import.meta.env.BASE_URL}meet/stand-${scene.id}.webp) center / cover no-repeat` }} role="img" aria-label={scene.name + ', seen from the ground, standing among the animals: ' + scene.caption} />}
    {lost && <Unmoved />}
    <span className="walk-tag" ref={tag} aria-hidden="true">{beast?.name}</span>
    <header className="dio-head">
      <button className="dio-back" onClick={onBack} aria-label="Back to the globe">‹<span> The globe</span></button>
      <p className="dio-eyebrow">You are there</p><h1>{scene.name}</h1><p className="dio-sub">{scene.where} · {scene.when}</p>
      {scene.story && <a className="dio-story" href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Its story<span>, and all {scene.cast.length} animals</span> →</a>}
    </header>
    <footer className="dio-foot" ref={foot}>
      <p className="dio-land" aria-live="off">{words}</p>
      {A && !lost && !flat && canWalk(scene.id) && <button ref={door} type="button" className="fam-play walk-play" onPointerEnter={() => { void Wander.want().catch(() => {}); }} onClick={() => { shut(); setSure(false); if (loud) sound(); setPlay(true); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8c0 .9 1 1.4 1.7.9l11-7.4c.7-.5.7-1.4 0-1.9l-11-7.3C8 3.2 7 3.7 7 4.6z" fill="currentColor" /></svg>Play</button>}
      <div className="walk-do">{above && <a className={canWalk(scene.id) ? 'dio-be second' : 'dio-be'} href={'#/diorama/' + scene.id + '/above'}>From above</a>}
        {lost ? null : calm ? <button className="walk-next" onClick={() => next.current()}>Next moment</button> : <span className="dio-zoom"><Speed rate={rate} onRate={setRate} /></span>}
        {!lost && <button className="walk-next walk-sound" disabled={!A} aria-pressed={loud} onClick={sound}>{loud ? 'Sound on' : 'Sound off'}</button>}
        {!lost && <button className={'walk-next walk-note' + (fresh ? ' fresh' : '')} aria-expanded={book} onClick={() => { const b = !book; shut(); setSure(false); setBook(b); }}>{fresh ? <span role="status" aria-label={'In your notebook. ' + fresh}>{fresh}</span> : <>Notebook{notes ? <b> {notes}</b> : null}</>}</button>}</div>
      <SceneRow t={scene.t} here={scene.id} />
      <p className="dio-cap">A sketch in code; the moment is imagined. <button className="link" onClick={() => { shut(); setSure(s => !s); }}>How sure are we?</button></p>
    </footer>
    {beast && <aside className={'dio-card meet' + (more ? ' whole' : '')} aria-live="polite"><button className="x" aria-label="Close" onClick={shut}>×</button>
      <h2>{beast.name}</h2>
      {now && <p className="dio-now" aria-live="off">{now} <span>Who it is, and what it is up to, are imagined.</span></p>}
      <div className="acts" role="group" aria-label={'What ' + beast.name + ' could do'}>
        <button className="act voice" onClick={() => { if (!loud) sound(); act.current(null); }}><b>{can.voice || 'Call'}</b><span>to everybody</span></button>
        {can.offers.map(o => <button key={o.act + o.to} className="act" onClick={() => act.current(o)}><b>{o.verb}</b><span>{o.toName}</span></button>)}</div>
      <div className="meet-on"><button className="link" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Less' : 'More about it'}</button>{fam && !more && <a href={familyHref(beast.card!)}>Meet the {fam.short} family <span aria-hidden="true">→</span></a>}</div>
      {more && <>
      {fam && <a className="dio-fam" href={familyHref(beast.card!)}><Creature id={beast.card!} scene={fam.land} label={beast.name + ', drawn in code'} /><b>Meet the {fam.short} family <span aria-hidden="true">→</span></b></a>}
      <p>{beast.says}</p>
      <p className="dio-size">{sizeText({ sz: beast.sz || undefined } as unknown as CastMember, 'metric')}{beast.basis ? <small> · {BASIS_WORDS[beast.basis.k] || 'An estimate'}: {beast.basis.text}</small> : null}</p>
      {beast.card && <p className="dio-its"><a href={'#/globe3d/' + scene.t + '?open=life:' + beast.card}>Its whole card →</a></p>}
      <p className="dio-how"><Badge s="documented" /> Its fossils are found in these rocks.</p>
      {beast.from && dec(beast.from) && <><p className="dio-how"><Badge s={dec(beast.from).status} /> {dec(beast.from).says} {dec(beast.from).why}</p><Papers keys={dec(beast.from).refs} /></>}
      <p className="dio-credit">Drawn in code, joint by joint, to this animal’s length. Its build follows its bones and its living relatives. Its colours are a guess: no fossil here keeps a colour.</p></>}</aside>}
    {part && dec(part.from) && <aside className="dio-card" aria-live="polite"><button className="x" aria-label="Close" onClick={shut}>×</button>
      <h2>{part.says.split(/[.:]/)[0]}</h2><p>{part.says}</p><p className="dio-how"><Badge s={dec(part.from).status} /> {SURE[dec(part.from).status]} {dec(part.from).why}</p><Papers keys={dec(part.from).refs} /></aside>}
    {book && <Notebook place={scene.id} title={scene.name} who={lives} onShut={() => setBook(false)} onFind={n => goTo.current(n)} />}
    {play && <Wander id={scene.id} name={scene.name} clock={clock} shut={() => setPlay(false)} />}
    {sure && <aside className="dio-card dio-sure" aria-live="polite"><button className="x" aria-label="Close" onClick={() => setSure(false)}>×</button>
      <h2>How sure are we?</h2><p>{scene.caption}</p>
      {(['documented', 'inferred', 'imagined'] as Status[]).map(s => <section key={s}><h3><Badge s={s} /> {SURE[s]}</h3><ul>{Object.entries(scene.decisions).filter(([, d]) => d.status === s).map(([id, d]) => <li key={id}>{d.says} {d.why}</li>)}
        {s === 'imagined' && <li>What each animal is like, where it walks and when, and every colour.</li>}</ul></section>)}
      <p className="dio-drawn">How it is drawn: you stand on the ground, and everything is at its true size and distance. Each animal is a solid body in code, with joints, and each foot stays where it is put down. The clock here runs fast: a round of a few minutes stands for a day. The sounds are made in code too: wind, water, rain and feet, each when it is seen. Nobody knows how these animals called, so their voices are imagined. So is what they make of each other: only who ate whom, and what each had to fend with, come from the fossils.</p>
      <Papers keys={Object.keys(scene.refs)} /></aside>}
  </main>;
}
