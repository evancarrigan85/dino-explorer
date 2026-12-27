// A fossil site seen from the sky, drawn in code, with its animals living in it (Evan, 20 Dec 2026: “for the view of the globe, where
// you're like zooming in, and then you can like look to see a bird's eye view of the ages. And you could see the animals like doing
// that. Like maybe just at different fossil sites first … so then they have an idea of the type of environment.” · “It's like a
// diorama view.” · “A path to a pixel feel but enough accuracy to make it useful for certain view options.”).
//
// What is drawn comes from the site's scene file (content/dioramas/<id>.json; the build ties every part of the ground to a decision of
// the site's reconstruction brief and every animal and size to the site's own list): diorama/scene.ts works out the ground and where
// each animal is at a clock time, diorama/draw.ts is the manner of drawing. Drawn to one scale, with an arrow for north (a scene may be turned so its river runs across the page), and the page says so. A tap
// names an animal or a part of the ground and says how sure it is: found in these rocks, worked out from clues, or imagined.
// Nothing here uses chance: the same clock gives the same picture (the checks fix the clock with __diorama.set).
import { useEffect, useRef, useState } from 'react';
import type { Scene, Cast, Status } from './diorama/scene';
import { SceneRow } from './GlobeDoor';
import { Creature } from './creatures/Lazy';
import { familyOf, familyHref } from './kin';
import { SURE } from './atlas';
import { Badge } from './Evidence';
import { sizeText, BASIS_WORDS } from './size';
import type { CastMember } from './types';
import type { Hud, PlayApi } from './diorama/Play';
import type { Picked } from './diorama/live';
import { behind, Unmoved, useBehind, whole } from './pieces';
import { Speed } from './Speed';
import { PLACES } from './places';
import { wantsCore } from './core/wants';

const LIVE = behind(() => import('./diorama/live').then(whole)); void LIVE.want().catch(() => { /* (the scene says so) */ });
const sayLen = (m: number) => m < 1 ? Math.max(1, Math.round(m * 100)) + ' cm' : m + ' m';
const BAR_M = 50;   // the scale bar, in metres

export function Diorama({ scene, onBack }: { scene: Scene; onBack: () => void }) {
  const id = scene.id, [pick, setPick] = useState<Picked>(null), [sure, setSure] = useState(false), [barPx, setBarPx] = useState(0);
  const [flat, setFlat] = useState(''), core = flat !== id && wantsCore(scene);   // (drawn the new way, docs/CORE.md, unless that could not be had here: `flat`, the scene it failed for)
  const under = useRef<HTMLDivElement>(null), light = useRef<HTMLDivElement>(null);   // (a moving picture lies in layers: the land, the clear canvas with what stands and moves, and the light of the hour)
  const cv = useRef<HTMLCanvasElement>(null), over = useRef<HTMLDivElement>(null), soonRef = useRef<HTMLImageElement>(null), sel = useRef<string | null>(null), tapRef = useRef<(x: number, y: number) => void>(() => {}), zoomRef = useRef<(k: number) => void>(() => {});
  // being one of the animals (diorama/you.ts): who, and the screen for it (diorama/Play.tsx)
  const [play, setPlay] = useState<{ name: string; api: PlayApi } | null>(null), [choose, setChoose] = useState(false), hud = useRef<Hud | null>(null), beRef = useRef<(name: string) => void>(() => {}), stopRef = useRef<() => void>(() => {}), who = useRef(-1);
  const [rate, setRate] = useState(1), rateRef = useRef<(r: number) => void>(() => {}), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;   // (how fast the clock runs, Speed.tsx)
  useEffect(() => { setRate(1); }, [id]); useEffect(() => { rateRef.current(rate); }, [rate, scene]);
  const leave = () => { stopRef.current(); setPlay(null); }, be = (name: string) => { setPick(null); setSure(false); setChoose(false); beRef.current(name); };
  // what the chosen animal is doing at this moment (behave.ts), said in words twice a second while its card is open
  const nowRef = useRef<(c: Cast) => string | null>(() => null), [now, setNow] = useState<string | null>(null);
  useEffect(() => { if (!pick || pick.kind !== 'animal') { setNow(null); return; } const f = () => setNow(nowRef.current(pick.c)); f(); const h = setInterval(f, 500); return () => clearInterval(h); }, [pick]);
  const landRef = useRef<() => string | null>(() => null), [landSay, setLandSay] = useState<string | null>(null);   // what the land is doing (weather.ts)
  useEffect(() => { const f = () => setLandSay(landRef.current()); const h = setInterval(f, 500), a = setTimeout(f, 60); return () => { clearInterval(h); clearTimeout(a); }; }, [scene]);
  useEffect(() => { sel.current = pick && pick.kind === 'animal' ? pick.c.name : null; }, [pick]);
  const page = { cv, under, light, over, soonRef, sel, tapRef, zoomRef, hud, beRef, stopRef, who, rateRef, nowRef, landRef, setPick, setSure, setPlay, setBarPx, core, setFlat };
  // (what lays the ground, sculpts the animals and paints: asked for as this file is read, and it takes over from the kept picture)
  const at = useBehind(LIVE, m => m.live(scene, page), [scene, core]), A = LIVE.here(), lost = at === 'lost';
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (play) leave(); else if (choose) setChoose(false); else if (pick) setPick(null); else if (sure) setSure(false); else onBack(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [pick, sure, onBack, play, choose, scene]);

  const dec = (id: string) => scene.decisions[id], cite = (keys: string[]) => keys.map(k => scene.refs[k]).filter(Boolean);
  const Papers = ({ keys }: { keys: string[] }) => cite(keys).length ? <p className="dio-refs">{cite(keys).map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a} {r.y}</a>)}</p> : null;
  // (the bar: 50 m while it fits, then 20, 10 or 5 m, so it is never wider than about 160 px, or 118 on a phone; its length in pixels is always its metres at the picture's scale)
  const unit = scene.unit_m || 1;
  const bar = (() => { const B = scene.side?.bank, deep = B?.cave ? 1 / (1 + B.cave.z / B.far) : 1, ppm = barPx / BAR_M * deep, m = [50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01].find(v => v / unit * ppm <= (innerWidth <= 600 ? 118 : 160)) || 0.01, said = (m < 1 ? Math.round(m * 100) + ' cm' : m + ' m') + (B?.cave ? ' at the cave' : ''); return { m, said, px: m / unit * ppm }; })();
  const byStatus = (s: Status) => scene.ground.filter(g => dec(g.from)?.status === s);
  return <main className={'dio' + (pick || sure || choose ? ' carded' : '') + (play ? ' playing' : '')}>
    <img ref={soonRef} key={'soon-' + id} className="dio-soon" src={import.meta.env.BASE_URL + 'doors/' + id + '-card.webp'} alt="" aria-hidden="true" onError={e => { e.currentTarget.style.display = 'none'; }} />
    <div ref={under} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
    <canvas ref={cv} key={core ? 'core-' + id : 'flat'} style={core ? { opacity: 0 } : undefined} className="dio-cv" role="img" aria-label={scene.name + (scene.side ? (scene.side.bank ? (scene.side.bank.dry ? ', the ground cut away and seen from the side: ' : scene.side.bank.lake ? ', the lake cut away and seen from the side: ' : ', the river cut away and seen from the side: ') : ', the sea cut away and seen from the side: ') : ', seen from above: ') + scene.caption} />
    <div ref={over} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }} />
    <div ref={light} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'none' }} />
    {lost && <Unmoved />}
    {play && A && <A.Play key={play.name} name={play.name} api={play.api} hud={hud} onLeave={leave} onChoose={() => { leave(); setChoose(true); }} />}
    {choose && A && <A.Choose scene={scene} onPick={be} onClose={() => setChoose(false)} />}
    {!play && <header className="dio-head">
      <button className="dio-back" onClick={onBack} aria-label="Back to the globe">‹<span> The globe</span></button>
      <p className="dio-eyebrow">{scene.side ? 'From the side' : 'From above'}</p>
      <h1>{scene.name}</h1>
      <p className="dio-sub">{scene.where} · {scene.when}</p>
      {scene.story && <a className="dio-story" href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Its story<span>, and all {scene.cast.length} animals</span> →</a>}
    </header>}
    {!play && <footer className="dio-foot">
      <div className="dio-scale" aria-label={!barPx ? undefined : 'Scale: this bar is ' + (bar.m < 1 ? Math.round(bar.m * 100) + ' centimetres' : bar.m + ' metres') + '. ' + (scene.side ? 'You are looking from the side.' : scene.turn_deg ? 'North is where the arrow points.' : 'North is up.')}><span className="dio-bar" style={{ width: bar.px, visibility: barPx ? undefined : 'hidden' }} /><span style={{ visibility: barPx ? undefined : 'hidden' }}>{bar.said}</span>{scene.side ? <span className="dio-n is-side">Side view</span> : <span className="dio-n">N <i style={{ display: 'inline-block', fontStyle: 'normal', transform: 'rotate(' + (scene.turn_deg || 0) + 'deg)' }}>↑</i></span>}
        {!lost && <span className="dio-zoom"><button onClick={() => zoomRef.current(1 / 1.6)} aria-label="Move further away">−</button><button onClick={() => zoomRef.current(1.6)} aria-label="Come closer">+</button>{!calm && <Speed rate={rate} onRate={setRate} />}</span>}</div>
      {landSay && <p className="dio-land" aria-live="off">{landSay}</p>}
      {PLACES[scene.id] && <a className="dio-be is-ground" href={'#/diorama/' + scene.id + '/stand'}>Stand among them</a>}
      {scene.grid && !lost && <button className="dio-be" onClick={() => { setPick(null); setSure(false); setChoose(true); }}>Be one of these animals</button>}
      <SceneRow t={scene.t} here={scene.id} />
      <p className="dio-cap">A sketch in code; the moment is imagined. <button className="link" onClick={() => { setPick(null); setSure(s => !s); }}>How sure are we?</button></p>
    </footer>}
    {pick && pick.kind === 'animal' && <aside className="dio-card" aria-live="polite">
      <button className="x" aria-label="Close" onClick={() => setPick(null)}>×</button>
      <h2>{pick.c.name}</h2>
      {familyOf(pick.c.card) && <a className="dio-fam" href={familyHref(pick.c.card!)}><Creature id={pick.c.card!} scene={familyOf(pick.c.card)!.land} label={pick.c.name + ', drawn in code'} /><b>Meet the {familyOf(pick.c.card)!.short} family <span aria-hidden="true">→</span></b></a>}
      {scene.grid?.animals[pick.c.name] && A?.drawnAs(pick.c.name) && <button className="dio-be" onClick={() => be(pick.c.name)}>Be this one</button>}
      <p>{pick.c.says}</p>
      <p className="dio-size">{sizeText({ sz: pick.c.sz || undefined } as unknown as CastMember, 'metric') || (sayLen(pick.c.real_m || pick.c.len_m))}{pick.c.basis ? <small> · {BASIS_WORDS[pick.c.basis.k] || 'An estimate'}: {pick.c.basis.text}</small> : null}</p>
      {now && <p className="dio-now" aria-live="off"><b>Right now:</b> {now} <span>It chooses for itself, step by step, from who ate whom here. The moment is imagined.</span></p>}
      {pick.c.card && <p className="dio-its"><a href={'#/globe3d/' + scene.t + '?open=life:' + pick.c.card}>Its whole card →</a></p>}
      <p className="dio-how"><Badge s="documented" /> Its fossils are found in these rocks.</p>
      {pick.c.from && dec(pick.c.from) && <p className="dio-how"><Badge s={dec(pick.c.from).status} /> {dec(pick.c.from).says} {dec(pick.c.from).why}</p>}
      <p className="dio-how"><Badge s={dec(scene.behaviour.from).status} /> What it is doing here is imagined. {dec(scene.behaviour.together).says}</p>
      {A?.isCut(pick.c) && pick.c.art ? <p className="dio-credit">{pick.c.art.level !== 'own' && <>The outline is {pick.c.art.level === 'member' ? 'one member of the group' : 'a relative’s'}, <i>{pick.c.art.of}</i>. </>}
        Outline by <a href={'https://www.phylopic.org/images/' + pick.c.art.img} target="_blank" rel="noopener">{pick.c.art.by}</a> (<a href={pick.c.art.licUrl} target="_blank" rel="noopener">{pick.c.art.lic}</a>), PhyloPic, laid to this animal’s length. Its colours are this picture’s: no fossil here keeps a colour.</p>
        : A?.drawnAs(pick.c.name) ? <p className="dio-credit">Drawn in code, joint by joint, to this animal’s length. Its build follows its kind; {scene.side && !pick.c.treads ? 'the way it swims' : 'its walk'} is worked out from living animals. Its coat and colours are this picture’s: no fossil here keeps a colour.</p>
        : <p className="dio-credit">Drawn in code as a broad shape seen from above, not a portrait. Its colours are this picture’s: no fossil here keeps a colour.</p>}
    </aside>}
    {pick && pick.kind === 'ground' && dec(pick.p.from) && <aside className="dio-card" aria-live="polite">
      <button className="x" aria-label="Close" onClick={() => setPick(null)}>×</button>
      <h2>{pick.p.says.split(/[.:]/)[0]}</h2>
      <p>{pick.p.says}</p>
      <p className="dio-how"><Badge s={dec(pick.p.from).status} /> {SURE[dec(pick.p.from).status]} {dec(pick.p.from).why}</p>
      <Papers keys={dec(pick.p.from).refs} />
    </aside>}
    {sure && <aside className="dio-card dio-sure" aria-live="polite">
      <button className="x" aria-label="Close" onClick={() => setSure(false)}>×</button>
      <h2>How sure are we?</h2>
      <p>{scene.caption}</p>
      {(['documented', 'inferred', 'imagined'] as Status[]).map(s => <section key={s}>
        <h3><Badge s={s} /> {SURE[s]}</h3>
        <ul>{byStatus(s).map(g => <li key={g.id}>{g.says}</li>)}
          {s === 'documented' && <li>Every animal here: its fossils are found in these rocks, and each is drawn at its own length.</li>}
          {s === 'inferred' && <li>{dec(scene.behaviour.together).says}</li>}
          {s === 'imagined' && <><li>{dec(scene.light.from).says}</li><li>{dec(scene.behaviour.from).says}</li><li>Where each animal walks, swims or flies, and the colours of all of it: no fossil here keeps a colour.</li>{scene.side?.bank ? <li>Every animal is drawn in code, joint by joint, from its bones or its nearest relatives’. How each one walks and swims is worked out from living animals. Their colours are imagined.</li> : scene.side ? <li>Every animal is drawn in code, from its bones or its nearest relatives’. How each one swims is worked out from living animals. Their colours are imagined, though the skin of a mosasaur from another place was dark on top.</li> : <li>The animals that walk are drawn in code, joint by joint. Their builds follow their kind. Their steps are worked out from living animals and, for T. rex, from the spring of its tail. Their coats and their ways of standing are imagined; the swimmers, the turtles and the fliers are broad shapes seen from above, not portraits.</li>}</>}</ul>
      </section>)}
      {scene.side?.bank?.dry ? <p className="dio-drawn">How it is drawn: the ground is cut away, as if by a sheet of glass, and you look in from the side. The cave and the valley go back from the glass. The scale bar is true at the mouth of the cave. What stands farther back is drawn smaller and higher up. Seasons that took months, and years between one tenant and the next, go by in minutes.</p> : scene.side?.bank ? <p className="dio-drawn">How it is drawn: the {scene.side.bank.lake ? 'lake' : 'river'} is cut away, as if by a sheet of glass, and you look in from the side. The bank and the land behind it go back from the glass. The scale bar is true for what is close to the glass. What stands farther back is drawn smaller and higher up.</p> : scene.side ? <p className="dio-drawn">How it is drawn: the sea is cut away, as if by a sheet of glass, and you look in from the side. The scale bar is true for what swims close to the glass. What is farther off is drawn smaller and bluer.</p> : <p className="dio-drawn">How it is drawn: the ground is a plan seen from straight above, at one scale; {scene.turn_deg ? 'the arrow beside the scale bar points north' : 'north is up'}. Anything tall, a tree or an animal that walks, is drawn standing up the page so you can see its side, and its shadow lies on the plan. An animal that turns to walk up or down the page is still shown from the side.</p>}
      {(() => { const by = [...new Map(scene.cast.filter(c => A?.isCut(c) && c.art).map(c => [c.art!.by, c.art!])).values()];
        return by.length ? <p className="dio-credit">Outlines: {by.map((a, i) => <span key={a.by}>{i ? ', ' : ''}{a.by} ({a.lic})</span>)}, from PhyloPic.</p> : null; })()}
      <Papers keys={Object.keys(scene.refs)} />
    </aside>}
  </main>;
}
