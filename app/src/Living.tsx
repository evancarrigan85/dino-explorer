// Standing in a place, on the ground, among everybody who lives there (docs/ENGINE.md). “It's a comfy game.” “Every animal has a personality, behaviors, loops, and a purpose.” (Evan, 24 Dec 2026) Nothing is asked of the reader:
// each animal has its own day and goes about it, the camera strolls from one to the next as the words under it do, and whoever is touched answers. Drag to look round, pinch to come nearer, tap somebody to go along with them.
// Everything seen is worked out from the clock (engine/show.ts); the checks set it with __diorama.set.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Cast, Scene, Status } from './diorama/scene';
import { loadPacks } from './textures/packs';
import { onLand, onPage, renewed, stage, stages } from './engine/stage';
import { run, wake } from './engine/pace';
import { afresh, eased, grain, lean, weary } from './engine/ease';
import { COUNTRIES } from './land/world';
import { sheetFor, Show, type Look } from './engine/show';
import { touched, under, type Under } from './engine/touch';
import type { Eye } from './engine/types';
import type { One } from './engine/troupe';
import { Voice } from './engine/voice';
import { count, meetNote, onNote, sawNote } from './engine/notes';
import { FEELS, say } from './engine/regard';
import { Notebook, type Lives } from './Notebook';
import { PLACES } from './places';
import { SURE } from './atlas';
import { SceneRow } from './GlobeDoor';
import { Speed } from './Speed';
import { Badge } from './Evidence';
import { Creature } from './creatures/Creature';
import { familyHref, familyOf } from './kin';
import { BASIS_WORDS, sizeText } from './size';
import type { CastMember } from './types';

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** what a finger finds, by the names the scene file has for its parts */
const PARTS: Record<string, string[]> = { water: ['water', 'river', 'lake', 'lagoon', 'sea', 'stream', 'pond'], ground: ['ground', 'mud', 'soil', 'shore', 'bank', 'tracks', 'sand', 'floor'], sky: ['sky', 'weather', 'air'], plant: ['trees', 'plants', 'forest'] };
/** so many pixels to a point of the page when it holds still (while it moves: engine/ease.ts); thirty pictures a second on a phone (docs/ENGINE.md, 5) */
const HELD = 2, FPS = matchMedia('(pointer: coarse)').matches ? 30 : 60;

type Offer = ReturnType<Show['troupe']['offers']>[number]; interface Can { voice: string; offers: Offer[] }
export function Living({ scene, onBack }: { scene: Scene; onBack: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), tag = useRef<HTMLSpanElement>(null), [pick, setPick] = useState<Cast | string | null>(null), pickRef = useRef(pick), [sure, setSure] = useState(false), [words, setSay] = useState(scene.acts?.[0]?.say || ''), [rate, setRate] = useState(1), rateRef = useRef(1), [flat, setFlat] = useState(false), [now, setNow] = useState(''), [loud, setLoud] = useState(false), voice = useRef<Voice | null>(null), [can, setCan] = useState<Can>({ voice: '', offers: [] }), act = useRef<(k: Offer | null) => void>(() => {}), goTo = useRef<(name: string) => void>(() => {}), [book, setBook] = useState(false), [more, setMore] = useState(false), [lives, setLives] = useState<Lives[]>([]), [notes, setNotes] = useState(() => count(scene.id)), [fresh, setFresh] = useState('');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, next = useRef<() => void>(() => {}), letGo = useRef<() => void>(() => {}), redraw = useRef<() => void>(() => {}), nth = useSyncExternalStore(renewed, stages); rateRef.current = rate; pickRef.current = pick;
  useEffect(() => { const c = cv.current!, G = stage(); let gone = false, end = () => {}; if (!c || !G || !PLACES[scene.id]) { setFlat(true); return; } if (nth) setPick(null);
    const come = PLACES[scene.id]().then(place => { if (gone) return place; const A = { ...COUNTRIES[place.land].air, ...place.sky?.[0]?.air }; c.style.background = `${calm ? '' : `url(${import.meta.env.BASE_URL}meet/stand-${scene.id}.webp) center / cover no-repeat, `}linear-gradient(${A.sky[0]}, ${A.sky[1]} 46%, ${A.fog} 56%, ${COUNTRIES[place.land].green})`; G.has(place.land); G.expect(place.bands.map(b => sheetFor(b.sheet)), !!place.sky?.some(s => (s.air?.dust ?? 0) > 0.4)); G.ready(false, place.land, !calm && weary()); return place; });   // (its sky at once, with its first moment as a picture kept of it, app/scripts/meet.cjs; and everything else is sent for)
    Promise.all([come, loadPacks()]).then(([place]) => { if (gone) return; const S = new Show(place), acts = scene.acts || [], look: Look = { yaw: 0, pitch: 0, near: 1 }; let t = calm ? place.still : 0, held = false, dirty = true, E: Eye | null = null, mine: string | null = null, idle = 0, said = 0, W = 0, H = 0;
      const fit = () => { const d = calm || held ? Math.min(HELD, devicePixelRatio || 1) : grain(devicePixelRatio || 1); W = Math.round(c.clientWidth * d); H = Math.round(c.clientHeight * d); };
      const draw = (whole = false) => { if (G.broken) { setFlat(true); return false; } fit(); { const card = c.clientWidth <= 760 && c.parentElement!.querySelector<HTMLElement>('.dio-card'), to = card ? Math.min(0.42, 0.73 * (1 - card.offsetTop / c.clientHeight)) : 0, gap = to - (look.foot || 0); look.foot = calm || whole || Math.abs(gap) < 0.004 ? to : (look.foot || 0) + gap * 0.16; } const Q = S.scene(t, W / H, { still: calm, now: whole, look }); if (!Q || !W || !H) return false; const all = G.draw(Q, W, H, !whole && !calm && weary(), !whole && !calm && lean()); if (!G.painted) { waits = true; return false; } if (!calm && !held) eased(performance.now(), 1000 / FPS); E = Q.eye; waits = !all; G.seen(); if (voice.current && !held) voice.current.hear(S.heard(t, E)); c.dataset.t = (t % place.round).toFixed(2); dirty = false; const u = t % place.round * (scene.acts_s || place.round) / place.round, a = acts.filter(q => q.at <= u).pop(); if (a) setSay(a.say); label(); note(); return true; };
      const spot = (o: One, up: number): [number, number, number] | null => { if (!E) return null; const y = S.things().find(q => q.id === o.id)!.y!, q = onPage(E, W / H, [o.x, y + up, o.z]); return q && [q[0] * c.clientWidth, q[1] * c.clientHeight, q[2]]; };
      const label = () => { const el = tag.current, o = mine ? S.all.find(q => q.id === mine) : null, at = o && spot(o, S.tall(o) * 1.04 + 0.1), on = at && at[0] > 0 && at[0] < c.clientWidth; if (el) { el.style.visibility = on ? 'visible' : 'hidden'; if (on) el.style.transform = `translate(${at[0].toFixed(1)}px, ${Math.max(96, at[1]).toFixed(1)}px) translate(-50%, -100%)`; } if (o && Math.abs(t - said) > 0.5) { said = t; setNow(S.troupe.says(o, t, S.touched)); const L = S.troupe.offers(o.id, t), v = S.troupe.voice(o.id, t), key = v + L.map(q => q.act + q.to).join(); if (key !== offered) { offered = key; setCan({ voice: v, offers: L }); } } };
      // what the reader can see somebody do goes into the notebook: in the picture, big enough to make out, and for more than a moment
      let offered = '', noted = 0; const seen = new Map<string, number>(); const note = () => { if (Math.abs(t - noted) < 0.4) return; const dt = Math.min(1, Math.abs(t - noted)); noted = t; for (const o of S.all) { const q = S.troupe.acting(o.id, t); if (!q) continue; const a = spot(o, 0), b = spot(o, S.tall(o)); if (!a || !b || a[2] <= 0 || a[1] - b[1] < 26 || a[0] < 12 || a[0] > c.clientWidth - 12 || a[1] < 70 || b[1] > c.clientHeight - 90) continue; const k = o.id + q.m.at + q.beat.act.id, n = (seen.get(k) || 0) + dt; seen.set(k, n); if (n > 1.5 && n - dt <= 1.5 && sawNote(scene.id, o.band.name, q.beat.how, say(q.beat, q.you))) setFresh(`Noted: ${FEELS[q.beat.how].toLowerCase()}`); } if (seen.size > 200) seen.clear(); };
      { const M = S.troupe.moods(); setLives(place.bands.map(b => ({ name: b.name, sheet: b.sheet, can: [...M.get(b.id) || []] }))); }
      act.current = k => { if (!mine) return; if (k) S.troupe.ask(mine, k.act, k.to, t); else S.troupe.call(mine, t); said = -9; dirty = true; if (calm) t += 3.2; };
      let waits = true; const loop = (n: number, dt: number) => { dt = Math.min(0.1, dt); if (!calm) t += dt * rateRef.current; if (!on.size && n - idle > 7000 && !mine && (look.yaw || look.pitch || look.near !== 1)) { const k = Math.exp(-dt * 0.9); look.yaw *= k; look.pitch *= k; look.near = 1 + (look.near - 1) * k; if (Math.abs(look.yaw) + Math.abs(look.pitch) + Math.abs(look.near - 1) < 0.002) { look.yaw = look.pitch = 0; look.near = 1; } dirty = true; }   // (left alone, the look comes back to where the camera has it)
        if (!calm || dirty || waits) draw(); };
      const off = onLand(() => { dirty = true; }), re = () => { dirty = true; }; G.show(c); afresh(); addEventListener('resize', re);
      // hands: one drags the look round, two bring it nearer, a tap touches
      const on = new Map<number, [number, number]>(); let moved = 0, gap = 0; const dn = (e: PointerEvent) => { on.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); if (on.size === 1) moved = 0; else { moved = 99; gap = apart(); } c.classList.add('held'); }, apart = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
      const mv = (e: PointerEvent) => { const p = on.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.hypot(dx, dy); on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size > 1) { const q = apart(); look.near = cl(look.near * gap / q, 0.45, 1.8); gap = q; } else if (moved > 7) { look.yaw = look.yaw + dx * 0.0052; look.pitch = cl(look.pitch + dy * 0.003, -0.2, 0.7); } idle = performance.now(); dirty = true; };
      const up = (e: PointerEvent) => { if (!on.delete(e.pointerId)) return; if (!on.size) c.classList.remove('held'); idle = performance.now(); if (e.type === 'pointerup' && moved <= 7 && !on.size) { const r = c.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } };
      const wheel = (e: WheelEvent) => { e.preventDefault(); look.near = cl(look.near * Math.exp(e.deltaY * 0.0012), 0.45, 1.8); idle = performance.now(); dirty = true; };
      c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', wheel, { passive: false });
      const drop = () => { const p = S.picks[S.picks.length - 1]; if (p && p.until > t) p.until = t; mine = null; dirty = true; }; letGo.current = drop;
      const follow = (o: One) => { if (mine === o.id) return; drop(); mine = o.id; said = -1; S.picks.push({ id: o.id, since: t, until: Infinity }); look.yaw = look.pitch = 0; look.near = 1; };
      const tap = (x: number, y: number): Under | null => { if (!E) return null; const things = S.things(), hit = under(E, W / H, x / c.clientWidth, y / c.clientHeight, { things, ground: S.ground, level: S.country.river }, 22 / c.clientHeight), { event, to } = touched(hit, t, E, things, S.E); if (event) for (const id of to) S.touched.set(id, [...S.touched.get(id) || [], event]); dirty = true; setSure(false);
        if (hit.what === 'animal') { const o = S.all.find(q => q.id === hit.id)!; follow(o); setBook(false); setMore(false); meetNote(scene.id, o.band.name); setPick(scene.cast.find(k => k.name === o.band.name) || null); } else { drop(); const names = PARTS[hit.what] || [], part = pickRef.current ? null : scene.ground.find(q => names.includes(q.id)); setPick(part ? part.id : null); } return hit; };
      goTo.current = name => { const o = S.all.find(q => q.band.name === name && !q.young); if (o) { follow(o); meetNote(scene.id, name); setBook(false); setPick(scene.cast.find(k => k.name === name) || null); } };
      redraw.current = () => { dirty = true; }; next.current = () => { const L = place.cues, u = t % place.round, q = L.find(k => k.at > u + 0.5); t = (q ? q.at : place.round) + t - u + 14; dirty = true; };
      const who = new URLSearchParams(location.hash.split('?')[1] || '').get('who'); if (who) { const k = scene.cast.find(q => q.name === who), b = S.troupe.bands.find(q => q.band.name === who); if (k) setPick(k); if (b) { mine = b.band.id + '0'; S.picks.push({ id: mine, since: t, until: Infinity }); } }   // (someone sent here from an animal's card is taken to it)
      const rest = run({ part: 'main', alone: !calm, fps: FPS, awake: () => !held && c.isConnected, paint: loop });   // (one clock for the whole app: engine/pace.ts)
      const hash = () => { draw(true); const m = document.createElement('canvas'); m.width = 130; m.height = 260; const q = m.getContext('2d', { willReadFrequently: true })!; q.drawImage(G.cv, 0, 0, 130, 260); const d = q.getImageData(0, 0, 130, 260).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) h = Math.imul(h ^ d[i + k], 16777619); return (h >>> 0).toString(16); };
      const api = { id: scene.id, living: true, act: (k: string | null, to?: string) => { if (mine) { if (k && to) S.troupe.ask(mine, k, to, t); else S.troupe.call(mine, t); } }, acting: (id: string) => { const q = S.troupe.acting(id, t); return q && { act: q.beat.act.id, how: q.beat.how, says: say(q.beat, q.you) }; }, meetings: () => S.troupe.meetings(t).map(m => ({ at: m.at, a: m.a.id, b: m.b.id, secs: m.secs, beats: m.beats.map(b => [b.who, b.at, b.act.id]) })), ready: () => G.has(place.land) && !!E, set: (q: number, y = 0, p = 0) => { held = true; t = q; look.yaw = y; look.pitch = p; return draw(true); }, go: () => { held = false; wake(); }, time: () => t, look: () => ({ ...look, eye: E }), hash, view: () => ({ w: c.clientWidth, h: c.clientHeight, ppm: 1 }), tap, picked: () => mine, does: (id: string) => { const o = S.all.find(q => q.id === id); return o ? S.troupe.mind(o, t, S.touched).mood.doing : null; },
        // (for the checks, which have no ears: so many seconds of its sound from a moment on, and how loud they are)
        listen: async (from: number, secs: number) => { const hz = 22050, C = new OfflineAudioContext(2, Math.round(secs * hz), hz), V = new Voice(C); V.on(true); held = true; const say = (u: number) => { t = from + u; const Q = S.scene(t, W / H, { look }); if (Q) V.hear(S.heard(t, Q.eye)); }; say(0); for (let u = 0.1; u < secs - 0.05; u += 0.1) void C.suspend(u).then(() => { say(u); void C.resume(); }); const B = await C.startRendering(), d = B.getChannelData(0); let top = 0, sum = 0, n = 0; for (let i = hz * 2; i < d.length; i++) { top = Math.max(top, Math.abs(d[i])); sum += d[i] * d[i]; n++; } return { top, loud: Math.sqrt(sum / n), pcm: d }; },
        cast: (q?: number) => { if (q != null) { t = q; draw(true); } return S.all.map((o, i) => { const a = spot(o, 0), h = spot(o, S.tall(o)), m = spot(o, S.tall(o) * 0.5); return { i, id: o.id, name: o.band.name, x: o.x, y: -o.z, len: o.len, h: o.h, go: o.go, drawn: true, gx: a ? a[0] : -999, gy: a ? a[1] : -999, mx: m ? m[0] : -999, my: m ? m[1] : -999, sy: h ? h[1] : -999, far: a ? a[2] : 999 }; }); } };
      (window as unknown as { __diorama?: unknown }).__diorama = api; end = () => { rest(); G.leave(c); off(); removeEventListener('resize', re); if ((window as unknown as { __diorama?: unknown }).__diorama === api) delete (window as unknown as { __diorama?: unknown }).__diorama; c.removeEventListener('pointerdown', dn); c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); c.removeEventListener('wheel', wheel); }; });
    return () => { gone = true; end(); }; }, [scene, calm, nth]);   // (nth: the stage was taken away and there is another: begin again)
  useEffect(() => { redraw.current(); }, [pick]);
  // sound: off until it is asked for, and quiet again when the page is left or out of sight
  const sound = () => { const yes = !loud; setLoud(yes); if (yes && !voice.current) voice.current = new Voice(new AudioContext()); const V = voice.current; if (!V) return; if (yes) void (V.ctx as AudioContext).resume(); V.on(yes); };
  useEffect(() => { const hide = () => { const c = voice.current?.ctx as AudioContext | undefined; if (c) void (document.hidden ? c.suspend() : c.resume()); }; document.addEventListener('visibilitychange', hide); return () => { document.removeEventListener('visibilitychange', hide); void (voice.current?.ctx as AudioContext | undefined)?.close(); voice.current = null; }; }, []);
  useEffect(() => onNote(() => setNotes(count(scene.id))), [scene.id]); useEffect(() => { if (!fresh) return; const id = setTimeout(() => setFresh(''), 4200); return () => clearTimeout(id); }, [fresh]);
  const shut = () => { setBook(false);  setPick(null); letGo.current(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (pick || book) shut(); else if (sure) setSure(false); else onBack(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [pick, sure, book, onBack]);
  const dec = (id: string) => scene.decisions[id], cite = (keys: string[]) => keys.map(k => scene.refs[k]).filter(Boolean), beast = pick && typeof pick !== 'string' ? pick : null, part = typeof pick === 'string' ? scene.ground.find(g => g.id === pick) : null, fam = beast ? familyOf(beast.card) : null, above = !('land' in scene && (scene as { land?: unknown }).land === 'country');
  const Papers = ({ keys }: { keys: string[] }) => cite(keys).length ? <p className="dio-refs">{cite(keys).map(r => <a key={r.d} href={'https://doi.org/' + r.d} target="_blank" rel="noreferrer" title={r.t}>{r.a} {r.y}</a>)}</p> : null;
  // (left alone a while, the buttons and the row of scenes step back and leave the picture; any touch or key brings them again)
  const [quiet, setQuiet] = useState(false), busy = calm || !!pick || sure || book;
  useEffect(() => { if (busy) { setQuiet(false); return; } let id = 0; const wake = () => { setQuiet(false); clearTimeout(id); id = window.setTimeout(() => setQuiet(true), 6000); }; wake(); for (const k of ['pointerdown', 'pointermove', 'keydown', 'focusin']) addEventListener(k, wake); return () => { clearTimeout(id); for (const k of ['pointerdown', 'pointermove', 'keydown', 'focusin']) removeEventListener(k, wake); }; }, [busy]);
  const foot = useRef<HTMLElement>(null); useEffect(() => { const f = foot.current, l = f?.querySelector('.dio-land') as HTMLElement | null; if (f && l && quiet && innerWidth <= 760) f.style.setProperty('--drop', Math.max(0, f.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom - 26) + 'px'); }, [quiet]);
  return <main className={'dio walk living' + (pick || sure || book ? ' carded' : '') + (quiet ? ' quiet' : '')}>
    {flat ? <p className="dio-wait">This device cannot draw a place you stand in. <a href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Read its story</a> instead.</p> : <canvas ref={cv} className="dio-cv" role="img" aria-label={scene.name + ', seen from the ground, standing among the animals: ' + scene.caption} />}
    <span className="walk-tag" ref={tag} aria-hidden="true">{beast?.name}</span>
    <header className="dio-head">
      <button className="dio-back" onClick={onBack} aria-label="Back to the globe">‹<span> The globe</span></button>
      <p className="dio-eyebrow">You are there</p><h1>{scene.name}</h1><p className="dio-sub">{scene.where} · {scene.when}</p>
      {scene.story && <a className="dio-story" href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Its story<span>, and all {scene.cast.length} animals</span> →</a>}
    </header>
    <footer className="dio-foot" ref={foot}>
      <p className="dio-land" aria-live="off">{words}</p>
      <div className="walk-do">{above && <a className="dio-be" href={'#/diorama/' + scene.id}>See it from above</a>}
        {calm ? <button className="walk-next" onClick={() => next.current()}>Next moment</button> : <span className="dio-zoom"><Speed rate={rate} onRate={setRate} /></span>}
        <button className="walk-next walk-sound" aria-pressed={loud} onClick={sound}>{loud ? 'Sound on' : 'Sound off'}</button>
        <button className={'walk-next walk-note' + (fresh ? ' fresh' : '')} aria-expanded={book} onClick={() => { const b = !book; shut(); setSure(false); setBook(b); }}>{fresh ? <span role="status" aria-label={'In your notebook. ' + fresh}>{fresh}</span> : <>Notebook{notes ? <b> {notes}</b> : null}</>}</button></div>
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
    {sure && <aside className="dio-card dio-sure" aria-live="polite"><button className="x" aria-label="Close" onClick={() => setSure(false)}>×</button>
      <h2>How sure are we?</h2><p>{scene.caption}</p>
      {(['documented', 'inferred', 'imagined'] as Status[]).map(s => <section key={s}><h3><Badge s={s} /> {SURE[s]}</h3><ul>{Object.entries(scene.decisions).filter(([, d]) => d.status === s).map(([id, d]) => <li key={id}>{d.says} {d.why}</li>)}
        {s === 'imagined' && <li>What each animal is like, where it walks and when, and every colour.</li>}</ul></section>)}
      <p className="dio-drawn">How it is drawn: you stand on the ground, and everything is at its true size and distance. Each animal is a solid body in code, with joints, and each foot stays where it is put down. The clock here runs fast: a round of a few minutes stands for a day. The sounds are made in code too: wind, water, rain and feet, each when it is seen. Nobody knows how these animals called, so their voices are imagined. So is what they make of each other: only who ate whom, and what each had to fend with, come from the fossils.</p>
      <Papers keys={Object.keys(scene.refs)} /></aside>}
  </main>;
}
