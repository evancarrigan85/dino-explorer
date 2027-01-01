// Standing in the scene, on the ground, among the animals (Evan, 23 Dec 2026, sharing a surfing game made in code, first person or third: the idea of being in it, not
// above it). walk/stage.ts draws it through a real camera; walk/laetoli.ts is who walks where. The reader follows a few steps behind the walkers or looks out through the
// eyes of the last of them, drags to look round, taps an animal to meet it. The clock alone decides what is seen (the checks set it with __diorama.set).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Cast, Scene, Status } from './diorama/scene';
import type { View } from './walk/live';
import { SURE } from './atlas';
import { SceneRow } from './GlobeDoor';
import { Speed } from './Speed';
import { Badge } from './Evidence';
import { Creature } from './creatures/Lazy';
import { familyHref, familyOf } from './kin';
import { behind, piece, Unmoved, useBehind, whole } from './pieces';
import { Notebook, type Lives } from './Notebook';
import { canWalk } from './play/plays';
import { BASIS_WORDS, sizeText } from './size';
import type { CastMember } from './types';
const LIVE = behind(() => import('./walk/live').then(whole)); void LIVE.want().catch(() => { /* (the walk says so) */ });
/** walking about there as one of the children (play/Wander.tsx): a piece of its own, fetched when Play is tapped */
const Wander = piece(() => import('./play/Wander').then(m => m.Wander), null, <Unmoved />);
export function WalkView({ scene, onBack }: { scene: Scene; onBack: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLDivElement>(null), tag = useRef<HTMLSpanElement>(null), [view, setView] = useState<View>('follow'), viewRef = useRef<View>(view), [pick, setPick] = useState<Cast | string | null>(null), pickRef = useRef<Cast | string | null>(null), [sure, setSure] = useState(false), [say, setSay] = useState(scene.acts?.[0]?.say || ''), [rate, setRate] = useState(1), rateRef = useRef(1), [flat, setFlat] = useState(false);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, jump = useRef<(t: number) => void>(() => {}); viewRef.current = view; rateRef.current = rate; pickRef.current = pick;
  const [play, setPlay] = useState(false), clock = useMemo(() => ({ now: 0 }), [scene.id]), there = useMemo(() => ({ now: 0 }), [scene.id]), door = useRef<HTMLButtonElement>(null), was = useRef(false); useEffect(() => { if (was.current && !play) door.current?.focus({ preventScroll: true }); was.current = play; }, [play]);
  // (the stage and the walkers: asked for as this file is read; until they are here, the place's own card, soft)
  const page = { clock, calm, cv, veil, tag, viewRef, rateRef, pickRef, jump, setPick, setSure, setSay, setFlat }, lost = useBehind(LIVE, m => play ? () => {} : m.live(scene, page), [scene, calm, play]) === 'lost';
  // (the notebook of the place: who can be met there and what was found in the play, once somebody asks for it)
  const [book, setBook] = useState(false), [lives, setLives] = useState<Lives[]>([]);
  useEffect(() => { if (!book || lives.length) return; let on = true; void import('./places').then(m => m.PLACES[scene.id]()).then(p => { if (on) setLives(p.bands.map(b => ({ name: b.name, sheet: b.sheet, can: [] }))); }, () => {}); return () => { on = false; }; }, [book, lives, scene.id]);
  useEffect(() => { if (play) return; const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (pick) setPick(null); else if (book) setBook(false); else if (sure) setSure(false); else onBack(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [pick, sure, book, onBack, play]);
  const dec = (id: string) => scene.decisions[id], cite = (keys: string[]) => keys.map(k => scene.refs[k]).filter(Boolean), beast = pick && typeof pick !== 'string' ? pick : null, part = typeof pick === 'string' ? scene.ground.find(g => g.id === pick) : null, fam = beast ? familyOf(beast.card) : null;
  const Papers = ({ keys }: { keys: string[] }) => cite(keys).length ? <p className="dio-refs">{cite(keys).map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a} {r.y}</a>)}</p> : null;
  // (left alone a while, the buttons and the row of scenes step back and leave the picture; any touch or key brings them again)
  const [quiet, setQuiet] = useState(false), still = calm || !!pick || sure || book;
  useEffect(() => { if (still) { setQuiet(false); return; } let id = 0; const wake = () => { setQuiet(false); clearTimeout(id); id = window.setTimeout(() => setQuiet(true), 6000); }; wake(); for (const k of ['pointerdown', 'pointermove', 'keydown', 'focusin']) addEventListener(k, wake); return () => { clearTimeout(id); for (const k of ['pointerdown', 'pointermove', 'keydown', 'focusin']) removeEventListener(k, wake); }; }, [still]);
  const foot = useRef<HTMLElement>(null); useEffect(() => { const f = foot.current, l = f?.querySelector('.dio-land') as HTMLElement | null; if (f && l && quiet && innerWidth <= 760) f.style.setProperty('--drop', Math.max(0, f.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom - 26) + 'px'); }, [quiet]);
  return <main className={'dio walk' + (pick || sure || book ? ' carded' : '') + (quiet ? ' quiet' : '')}>
    {!flat && <img className="dio-soon" src={import.meta.env.BASE_URL + 'doors/' + scene.id + '-card.webp'} alt="" aria-hidden="true" />}
    {flat ? <p className="dio-wait">This device cannot draw a scene you stand in. <a href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Read its story</a> instead.</p> : <canvas key={play ? 'away' : 'here'} /* (the walk gives its chip back while one plays, and a canvas that has done so cannot be painted again: a new one for the way back) */ ref={cv} className="dio-cv" role="img" aria-label={scene.name + ', seen from the ground, walking with them: ' + scene.caption} />}
    {lost && <Unmoved />}
    <div className="walk-veil" ref={veil} aria-hidden="true" /><span className="walk-tag" ref={tag} aria-hidden="true">{beast?.name}</span>
    <header className="dio-head">
      <button className="dio-back" onClick={onBack} aria-label="Back to the globe">‹<span> The globe</span></button>
      <p className="dio-eyebrow">You are there</p><h1>{scene.name}</h1><p className="dio-sub">{scene.where} · {(scene.acts || []).find(a => a.say === say)?.when || scene.when}</p>
      {scene.story && <a className="dio-story" href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Its story<span>, and all {scene.cast.length} animals</span> →</a>}
    </header>
    <footer className="dio-foot" ref={foot}>
      <p className="dio-land" aria-live="off">{say}</p>
      {!lost && !flat && canWalk(scene.id) && <button ref={door} type="button" className="fam-play walk-play" onPointerEnter={() => { void Wander.want().catch(() => {}); }} onClick={() => { setPick(null); setSure(false); setBook(false); setPlay(true); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8c0 .9 1 1.4 1.7.9l11-7.4c.7-.5.7-1.4 0-1.9l-11-7.3C8 3.2 7 3.7 7 4.6z" fill="currentColor" /></svg>Play</button>}
      {!lost && <div className="walk-do"><button className={canWalk(scene.id) ? 'dio-be second' : 'dio-be'} onClick={() => { setPick(null); setView(view === 'eyes' ? 'follow' : 'eyes'); }}>{view === 'eyes' ? 'Walk behind them' : 'The small one’s eyes'}</button>
        {calm ? <button className="walk-next" onClick={() => { const A = scene.acts || [], t = +(cv.current?.dataset.t || 0); jump.current(((A.find(a => a.at > t) || A[0]).at + 3)); }}>Next moment</button> : <span className="dio-zoom"><Speed rate={rate} onRate={setRate} /></span>}
        {canWalk(scene.id) && <button className="walk-next walk-note" aria-expanded={book} onClick={() => { setPick(null); setSure(false); setBook(!book); }}>Notebook</button>}</div>}
      <SceneRow t={scene.t} here={scene.id} />
      <p className="dio-cap">A sketch in code; the moment is imagined. <button className="link" onClick={() => { setPick(null); setBook(false); setSure(s => !s); }}>How sure are we?</button></p>
    </footer>
    {beast && <aside className="dio-card" aria-live="polite"><button className="x" aria-label="Close" onClick={() => setPick(null)}>×</button>
      <h2>{beast.name}</h2>
      {fam && <a className="dio-fam" href={familyHref(beast.card!)}><Creature id={beast.card!} scene={fam.land} label={beast.name + ', drawn in code'} /><b>Meet the {fam.short} family <span aria-hidden="true">→</span></b></a>}
      <p>{beast.says}</p>
      <p className="dio-size">{sizeText({ sz: beast.sz || undefined } as unknown as CastMember, 'metric')}{beast.basis ? <small> · {BASIS_WORDS[beast.basis.k] || 'An estimate'}: {beast.basis.text}</small> : null}</p>
      {beast.card && <p className="dio-its"><a href={'#/globe3d/' + scene.t + '?open=life:' + beast.card}>Its whole card →</a></p>}
      <p className="dio-how"><Badge s="documented" /> Footprints like its own are pressed into this same ash.</p>
      {beast.from && dec(beast.from) && <><p className="dio-how"><Badge s={dec(beast.from).status} /> {dec(beast.from).says} {dec(beast.from).why}</p><Papers keys={dec(beast.from).refs} /></>}
      <p className="dio-credit">Drawn in code, joint by joint. Its build follows its living relatives and its kind’s bones. Its coat and colours are a guess: no fossil here keeps them.</p></aside>}
    {part && dec(part.from) && <aside className="dio-card" aria-live="polite"><button className="x" aria-label="Close" onClick={() => setPick(null)}>×</button>
      <h2>{part.says.split(/[.:]/)[0]}</h2><p>{part.says}</p><p className="dio-how"><Badge s={dec(part.from).status} /> {SURE[dec(part.from).status]} {dec(part.from).why}</p><Papers keys={dec(part.from).refs} /></aside>}
    {sure && <aside className="dio-card dio-sure" aria-live="polite"><button className="x" aria-label="Close" onClick={() => setSure(false)}>×</button>
      <h2>How sure are we?</h2><p>{scene.caption}</p>
      {(['documented', 'inferred', 'imagined'] as Status[]).map(s => <section key={s}><h3><Badge s={s} /> {SURE[s]}</h3><ul>{Object.entries(scene.decisions).filter(([, d]) => d.status === s).map(([id, d]) => <li key={id}>{d.says} {d.why}</li>)}
        {s === 'imagined' && <li>Everybody’s hair, skin, coats and colours, which way each animal walks, and how the trench of the dig was laid out.</li>}</ul></section>)}
      <p className="dio-drawn">How it is drawn: you stand on the ground, and everything is at its true size and distance. Each footprint is made where a foot of the drawn walker comes down. A walk of a minute and a half stands for days or weeks of coming and going.</p>
      <Papers keys={Object.keys(scene.refs)} /></aside>}
    {book && <Notebook place={scene.id} title={scene.name} who={lives} onShut={() => setBook(false)} onFind={n => { const b = lives.find(l => l.name === n), k = scene.cast.find(c => c.card === b?.sheet || c.name === n); setBook(false); if (k) setPick(k); else setPlay(true); }} />}
    {play && <Wander id={scene.id} name={scene.name} clock={there} shut={() => setPlay(false)} />}
  </main>;
}
