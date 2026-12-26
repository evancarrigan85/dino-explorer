// The visit over the whole screen (docs/VISIT.md): it puts what play/visit.ts lives through on the stage, hands it the thumb (engine/hands.ts), and shows what stands on the buttons (engine/Pad.tsx). It is a piece of its own, fetched when Play is
// tapped (Door.tsx): the family's page is not a byte heavier for it.
// For people who ask for less motion the same visit is played, and nothing moves: what one did is lived through unseen, and the picture fades to what came of it.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Sheet } from '../creatures/draw';
import { castSheet } from '../creatures/who';
import { solidOf, leads } from '../creatures/crowd';
import { ask as sculptIt, expectKin } from '../creatures/body/paint';
import { headOf } from '../creatures/heads';
import { FIRST_WALKERS, usual, walkers, type Walkers } from '../creatures/walkers';
import { afresh, eased, grain, lean, weary } from '../engine/ease';
import { Hands, NOTHING, type Note } from '../engine/hands';
import { Pad, ringOn } from '../engine/Pad';
import { run, wake } from '../engine/pace';
import { onLand, onPage, renewed, stage, stages } from '../engine/stage';
import { loadPacks, packsIn } from '../textures/packs';
import { Badge } from '../Evidence';
import { foundNote } from '../engine/book';
import type { Find, VisitSheet } from './answers';
import { CALL, FACES } from './icons';
import { STEP, Visit } from './visit';

/** whoever the reader chose; and where nobody chose, all three of them and the little dog: you are the middle one */
const coming = (): Walkers => { const w = walkers(); return usual(w) ? { ...FIRST_WALKERS, kids: ['big', 'middle', 'little'], dog: 'stuart' } : w; };
const FPS = 60, MOST = 6;   // (it asks for sixty pictures a second wherever the screen has them, for the hand feels each; engine/ease.ts and engine/pace.ts take what the device has. MOST: steps in one picture, a tenth of a second)
interface Look { act: string; face: keyof typeof FACES; said: string; near: string[]; you: string; begun: boolean; find: Find | null }
export function Play({ id, fam, land, name, visit, leave, shown }: { id: string; fam: string; land: string; name: string; visit?: VisitSheet; leave: () => void; /** the living picture is there: the kept one may go */ shown: () => void }) {
  const host = useRef<HTMLDivElement>(null), veil = useRef<HTMLCanvasElement>(null), ring = useRef<HTMLDivElement>(null), hint = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null), face = useRef<HTMLCanvasElement>(null), knocks = useRef<HTMLDivElement>(null), tapped = useRef<HTMLDivElement>(null), H = useRef<Hands | null>(null), V = useRef<Visit | null>(null), nth = useSyncExternalStore(renewed, stages), [who] = useState(coming), [L, set] = useState<Look>({ act: 'Get down small', face: 'low', said: '', near: [], you: '', begun: false, find: null }), out = useRef(leave); out.current = leave;
  useEffect(() => { expectKin(); const c = host.current!, G = stage(), body = solidOf(castSheet(id)!) as Sheet; if (!G) { out.current(); return; } const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let v = V.current, w = 0, h = 0, dpr = 1, over = 0, there = false, dirty = true, due: Note | null = null, held = 0, off = false, was = '', tabs = 0, touched = false, quiet = 0;
    const K = H.current = new Hands(c, { stirred: () => { touched = true; hint.current!.dataset.on = 'false'; dirty = true; wake(); }, onRing: r => ringOn(ring.current, r), tab: () => ++tabs < who.kids.length });
    const slow = () => !still && weary(), size = () => { const W = c.clientWidth, Y = c.clientHeight; if (!W || !Y) return; w = W; h = Y; dpr = Math.min(2, devicePixelRatio || 1); dirty = true; if (v) { v.frame = { aspect: w / h, H: h }; v.lens.cut(); } wake(); }, at = () => { const k = still ? Math.min(2, dpr) : grain(dpr); return [Math.round(w * k), Math.round(h * k)]; };
    /** what the page itself shows beside the picture: said only when it has changed */
    const tell = () => { const a = v!.act, near = v!.nearby(), q: Look = { act: a.name(v!), face: a.id, said: v!.said, near: near.map(n => n.name), you: v!.you.id, begun: true, find: v!.find }, k = JSON.stringify(q); if (k !== was) { if (q.find) foundNote(fam, id, q.find.says); was = k; set(q); } };
    const badge = () => { const e = dot.current!, on = !still && v!.hidden > 0.5; if (on !== (e.dataset.on === 'true')) e.dataset.on = String(on); if (on) { const p = v!.onPicture(v!.you); if (p) e.style.transform = `translate(${(p.top[0] * w).toFixed(1)}px,${(p.top[1] * h).toFixed(1)}px)`; } const r = v!.ring, t = tapped.current!, yes = !!r && v!.t - r.t < 0.7; if (yes) { const p = v!.place(r!.at); if (p) t.style.transform = `translate(${(p[0] * w).toFixed(1)}px,${(p[1] * h).toFixed(1)}px)`; } if (yes !== (t.dataset.on === 'true')) t.dataset.on = String(yes);
      // (a knock is seen: three short strokes where the knuckles, or the nose, came down. So one can count along)
      const N = knocks.current!, K = [...v!.raps, ...v!.beast.raps].filter(q => v!.t >= q.t && v!.t - q.t < 0.42); for (let i = 0; i < 2; i++) { const e = N.children[i] as HTMLElement, q = K[i], p = q && onPage(v!.scene().eye, w / h, [v!.X0 + q.at[0], q.at[1] + v!.glade.high(q.at[0], q.at[2]), q.at[2]]); if (p) { e.style.transform = `translate(${(p[0] * w).toFixed(1)}px,${(p[1] * h).toFixed(1)}px)`; const n = String(q.t); if (e.dataset.n !== n) { e.dataset.n = n; e.dataset.on = 'false'; void e.offsetWidth; } } if (!!p !== (e.dataset.on === 'true')) e.dataset.on = String(!!p); } };
    const lay = (now: number, whole = false) => { const S = v!.scene(), [W, Y] = at(), all = G.draw(whole ? { ...S, now: true } : S, W, Y, slow(), !still && lean()); if (!G.painted) return false; if (whole && !(all && G.settled)) return false; if (!there) { there = true; G.seen(); c.dataset.drawn = 'true'; shown(); lead(); } if (!still) eased(now, 1000 / FPS); return true; };
    const lead = leads();
    /** less motion: what was done is lived through in one go, until all is quiet again, and the picture fades to it */
    const leap = (n: Note, secs: number) => { const f = veil.current!, [W, Y] = at(); if (there) { lay(0, true); f.width = W; f.height = Y; f.getContext('2d')!.drawImage(G.cv, 0, 0, W, Y, 0, 0, W, Y); f.style.transition = 'none'; f.style.opacity = '1'; void f.offsetWidth; } for (let i = 0; i < secs * 60; i++) { v!.step(i ? secs > 1 ? NOTHING : { ...NOTHING, move: n.move } : n); if (secs > 1 && i > 40 && v!.quiet()) break; } v!.lens.cut(); v!.step(NOTHING); lay(0, true); f.style.transition = ''; f.style.opacity = '0'; tell(); };
    const paint = (now: number, dt: number) => { if (!w) return; if (G.broken) { out.current(); return; } if (!v) { v = V.current = new Visit(castSheet(id)!, land, who, (x, z) => G.at(land, x, z), name, visit); v.frame = { aspect: w / h, H: h }; }
      if (!v.ready()) { sculptIt(body.id, 3); G.has(land); G.ready(false, land, slow()); return; } if (still) { if (!there) { for (let i = 0; i < 60; i++) v.step(NOTHING); v.lens.cut(); v.step(NOTHING); if (lay(now, true)) { dirty = false; tell(); } return; } const n = due || K.read(now); due = null; if (n.leave) { out.current(); return; } if (n.move) { if (now - held > 900) { held = now; leap(n, 0.8); } } else if (n.to || n.act || n.call || n.next) leap(n, 8); else if (dirty) lay(now, true); dirty = false; return; }
      if (!there) { if (lay(now)) tell(); over = 0; return; }   /* (nobody goes anywhere before they can be seen) */
      const n = K.read(now); if (n.leave) { out.current(); return; } over += Math.min(dt || 1 / 60, MOST * STEP); let k = Math.round(over / STEP); if (Math.abs(over - k * STEP) > 0.003) k = Math.floor(over / STEP); over -= k * STEP; if (Math.abs(over) < 0.0031) over = 0; if (!k && (n.act || n.call || n.next || n.to)) k = 1;
      for (let i = 0; i < k; i++) v.step(i ? n.move ? { ...NOTHING, move: n.move } : NOTHING : n); lay(now); badge(); tell(); if (!touched) { quiet += dt; if (quiet > 3 && hint.current!.dataset.on !== 'true' && quiet < 9) hint.current!.dataset.on = 'true'; else if (quiet > 9) hint.current!.dataset.on = 'false'; } };
    G.has(land); G.show(c); afresh(); G.expect([body]); G.ready(false, land, slow()); if (!packsIn()) loadPacks().then(ok => { if (ok && !off) { dirty = true; wake(); } });
    const stop = run({ part: 'main', fps: FPS, awake: () => !!w && (!still || !there || dirty || !!due || K.held), paint }), ro = new ResizeObserver(size), gone = onLand(() => { dirty = true; wake(); }), poll = still ? window.setInterval(() => { if (K.hasPad) { const n = K.read(); if (n.move || n.act || n.call || n.next || n.leave) { due = n; dirty = true; wake(); } } }, 120) : 0; ro.observe(c); size(); c.focus({ preventScroll: true }); c.addEventListener('focus', () => { tabs = 0; });
    // (for the checks and for films: the visit itself, its note, and where somebody is on the picture)
    Object.assign(c, { play: { get V() { return v; }, K, there: () => there, onPage: (p: [number, number, number]) => onPage(v!.scene().eye, w / h, p), settled: () => G.settled } });
    return () => { off = true; clearInterval(poll); stop(); ro.disconnect(); gone(); lead(); K.end(); H.current = null; G.leave(c); }; }, [id, fam, land, name, visit, who, nth]);
  // (a round picture of you, over the place where you are, when something very big stands between)
  useEffect(() => { const k = who.kids.find(q => q === L.you), v = V.current; if (!k || !v || !face.current) return; return headOf(face.current, v.you.s, k, 44); }, [L.you, who]);
  const knock = <div className="vis-knock"><svg viewBox="-20 -20 40 40"><path d="M-8 -7L-15 -13M0 -10V-18M8 -7L15 -13" /></svg></div>, rest = who.kids.length > 1, called = rest ? 'Call the others' + (who.dog ? ' and ' + (who.dog === 'stuart' ? 'Stuart' : 'Declan') : '') : who.dog ? 'Call ' + (who.dog === 'stuart' ? 'Stuart' : 'Declan') : 'Call out';
  return <><canvas className="vis-veil" ref={veil} aria-hidden="true" /><div className="vis-cv" ref={host} tabIndex={0} role="application" aria-label={`You are here with the ${name}. Arrow keys: walk, and with Shift, run. Space: the large button. E: call the others. Tab: be another child. Escape: leave.`} />
    <div className="vis-hint" ref={hint} aria-hidden="true" /><div className="vis-tap" ref={tapped} aria-hidden="true"><i /></div><div className="vis-dot" ref={dot} aria-hidden="true"><canvas ref={face} style={{ width: 44, height: 44 }} /></div>
    <div ref={knocks} aria-hidden="true">{knock}{knock}</div>
    <div className="vis-find" aria-live="polite">{L.find && <p key={L.find.says}><Badge s={L.find.status} /> {L.find.says}</p>}</div>
    <Pad ring={ring} hands={() => H.current} hold={d => V.current?.hold(d)} act={{ name: L.act, face: FACES[L.face] }} call={{ name: called, face: CALL }} />
    <p className="fam-hid" role="status">{L.said}</p>
    <nav className="vis-near" aria-label="What is near"><ul>{L.near.map((n, i) => <li key={n}><button type="button" onClick={() => { V.current?.nearby()[i]?.go(); H.current?.stir(); }}>{n}</button></li>)}</ul></nav></>; }
