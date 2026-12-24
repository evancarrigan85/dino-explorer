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
import { burning, inMouth } from './diorama/cave';
import { TOLD } from './diorama/bodies';
import { TOLD as SWUM } from './diorama/side';
import { groundAt, TOLD as TROD } from './diorama/bank';
import { useEffect, useRef, useState } from 'react';
import { lay, fit, pose, reachOf, type Lay, type Scene, type Cast, type Part, type Status, type Walk } from './diorama/scene';
import { mood } from './diorama/weather';
import { fitSide, partAt } from './diorama/side';
import { duneAt, depth } from './diorama/lands';
import { SceneRow } from './GlobeDoor';
import { Creature } from './creatures/Creature';
import { familyOf, familyHref } from './kin';
import { SURE } from './atlas';
import { PATCH, paint, picsGone, groundRan, seen, toScreen, toScene, FPS, type View } from './diorama/draw';
import { landGone, landSoon } from './diorama/terrain';
import { solidRan, solidSoon } from './diorama/solid';
import { onLand } from './diorama/solidland';
import { fineness } from './diorama/room';
import { traysGone } from './creatures/body/paint';
import { breathe, run, wake as go2 } from './engine/pace';
import { drawnAs, strideM } from './creatures';
import { loadCuts, isCut, seenThrough, planOf } from './diorama/figures';
import { Badge } from './Evidence';
import { sizeText, BASIS_WORDS } from './size';
import type { CastMember } from './types';
import { Play, Choose, type Hud, type PlayApi } from './diorama/Play';
import type { You } from './diorama/you';
import { Speed } from './Speed';
import { PLACES } from './places';
import { wantsCore } from './core/wants';
import type { Core, Hand, Mark } from './core';
import { loadPacks } from './textures/packs';

const sayLen = (m: number) => m < 1 ? Math.max(1, Math.round(m * 100)) + ' cm' : m + ' m';
type Picked = { kind: 'animal'; c: Cast } | { kind: 'ground'; p: Part } | null;
const BAR_M = 50;   // the scale bar, in metres
const ZOOM_MAX = 24;   // the closest view, in pixels a metre: a 45 cm turtle is 11 px long
const SLOP = 6;   // a press that moves less than this many pixels is a tap

export function Diorama({ scene, onBack }: { scene: Scene; onBack: () => void }) {
  const id = scene.id, [pick, setPick] = useState<Picked>(null), [sure, setSure] = useState(false), [barPx, setBarPx] = useState(0);
  const [made, setMade] = useState<{ L: Lay; W: Walk[]; core?: Core; marks?: { set(L: Mark[]): void; close(): void } } | null>(null), [flat, setFlat] = useState(''), core = flat !== id && wantsCore(scene);   // (the ground laid and the animals set in it, a step at a time so that the page is never held)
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
  useEffect(() => {
    // (the new way, docs/CORE.md: one canvas on the graphics chip, and the animals worked out beside the page. If it cannot be had here, the scene is drawn as it was before)
    if (core) { let on = true, mine: Core | null = null; void (async () => { try { const m = await import('./core'); if (!on || !cv.current) return; mine = await m.openCore(cv.current, scene, () => on); if (!on) { mine?.close(); return; } if (mine) { setMade({ L: mine.L, W: mine.W, core: mine, marks: new m.Marks(over.current!) }); return; } } catch (e) { console.warn('the scene is drawn the old way', e); } if (on) setFlat(id); })(); return () => { on = false; mine?.close(); }; }
    let on = true; if (!scene.side && !matchMedia('(prefers-reduced-motion: reduce)').matches) (scene.solid ? solidSoon : landSoon)();
    void (async () => { await breathe(); if (!on) return; const L = lay(scene); await breathe(); if (!on) return; const W = /[?&]land=only/.test(location.hash) ? [] : scene.side ? fitSide(L) : fit(L); for (const w of W) while (w.sea?.ready && !w.sea.ready(7)) { await breathe(); if (!on) return; } setMade({ L, W }); })(); return () => { on = false; }; }, [scene, core, id]);
  useEffect(() => {
    const c = cv.current; if (!c || !made || made.L.scene !== scene || !!made.core !== core) return;
    const { L, W, core: K, marks } = made, host = under.current!, layers = { land: host, light: light.current!, over: over.current! }, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let t0 = performance.now(), base = 0, rate = 1;   // (the clock said `base` at `t0`, and runs at `rate` from there)
    const rot = (scene.turn_deg || 0) * Math.PI / 180, ac = Math.abs(Math.cos(rot)), as = Math.abs(Math.sin(rot)), R = reachOf(scene);
    let view: View = { w: 1, h: 1, dpr: 1, ppm: 1, cx: 0, cy: 0, rot }, fixed: number | null = null, drawn = 0, whole = false, opened = false, sought = false, names = /[?&]names=1/.test(location.hash);
    // The reader as one of the animals: the clock then runs by the moments drawn (a page left alone waits), and the picture keeps its animal in the middle until a
    // hand moves it away; the next step brings it back. (It moves for someone who asked for less motion too: they pressed “Be this one”, and it goes only while they play.)
    let coreT = 0, tick = 0, waiting = false;   // (drawn the new way, the clock goes on by the frames shown, and waits when the animals’ next steps have not come)
    let gone = false, you: You | Hand | null = null, me: Walk | null = null, playT = 0, from = 0, prev = 0, follow = true, dirs = new Set<string>(), pushed = 0, shift = false;
    const SEEN = (w: Walk, p: ReturnType<typeof pose>) => seen(view, w, p, !!scene.side);
    const clock = () => fixed != null ? fixed : you ? playT : still ? base : K ? coreT : base + (performance.now() - t0) / 1000 * rate;
    rateRef.current = r => { base = clock(); t0 = performance.now(); rate = r; };
    // (a still picture is drawn whole at once; a moving one makes the ground it lacks a few tiles a frame, and `whole` says when none is missing)
    // (a moving scene from above lies in layers, so that the land, which hardly changes, is not painted again with every step; asked for at an exact moment, it is one whole picture on the one canvas)
    let shown = false, slid = 0, due = false, saidBar = 0, atOnce: boolean | null = null;
    const followMe = () => { if (!you || !me) return; const p = pose(me, clock()); if (follow) { mx += (p.x - mx) * 0.16; my += (p.y - my) * 0.16; if (Math.hypot(p.x - mx, p.y - my) > 60) { mx = p.x; my = p.y; } place(); } }, hudNow = () => { if (you && me) hud.current?.((x, y) => toScreen(view, x, y), view.w, view.h, SEEN(me, pose(me, clock()))[2] * 1.1); };
    const coreFrame = (k: Core) => { due = false; followMe(); const t = clock(); waiting = !k.show.frame(view, t, tick, still && !you || fixed != null); if (waiting) return; drawn++; whole = true; hudNow();
      const M: Mark[] = []; if (sel.current || names) for (const w of W) { const ring = sel.current === w.c.name, name = names && w.k === 0 ? w.c.name : null; if (!ring && !name) continue; const [x, y, r] = SEEN(w, pose(w, t)); if (x > -r - 200 && x < view.w + r && y > -r && y < view.h + r) M.push({ x, y, r, ring, name }); } marks!.set(M); };
    const frame = () => { if (K) { coreFrame(K); return; } const all = still && !you || fixed != null, exact = all; due = false; if (slid) { slid = 0; c.style.transform = host.style.transform = over.current!.style.transform = ''; } if (exact !== atOnce) { atOnce = exact; host.style.display = over.current!.style.display = exact ? 'none' : ''; if (exact) { light.current!.style.display = 'none'; delete light.current!.dataset.on; } } if (view.dpr !== softly()) fill(); followMe();
      whole = paint(c, L, W, view, clock(), { picked: sel.current, names, all, under: layers }); drawn++; if (!shown && (exact || whole || host.firstElementChild)) { shown = true; if (soonRef.current) soonRef.current.style.display = 'none'; } hudNow(); };
    // The view: the scene covers the screen at zoom 1 (nothing past its edge is ever shown), a hand drags it and pinches it closer, to ZOOM_MAX
    // pixels a metre, where the small animals can be seen. One scale both ways at every zoom; the bar under the picture follows.
    let zoom = 1, mx = 0, my = 0;
    const WW = scene.world_m.w, WH = scene.world_m.h;
    const zoomMost = Math.max(ZOOM_MAX, 34 / Math.min(...scene.cast.filter(q => q.zone !== 'air' && !(q.len_m < 0.1)).map(q => q.len_m)) * 0.5, scene.open?.wide_m ? 2.2 * 390 / scene.open.wide_m : 0);   // (closer still where the animals are small: a fish as long as a hand can be looked at)
    // (on a turned plan the screen is a slanted box on the ground: `bw`, `bh` are the screen's reach east–west and north–south, in pixels)
    const cov = (w: number, h: number) => you ? Math.max((w * ac + h * as) / WW, (w * as + h * ac) / WH) : Math.max(w / R.hw / 2, h / R.hh / 2);   // (a reader who is one of the animals may go anywhere on the plan; one who watches, over the lived-in part of it)
    const place = () => { const w = view.w, h = view.h, bw = w * ac + h * as, bh = w * as + h * ac, cover = cov(w, h); zoom = Math.max(1, Math.min(Math.max(1, zoomMost / cover), zoom));
      const ppm = cover * zoom, hx = bw / (2 * ppm), hy = bh / (2 * ppm), cl = (v: number, half: number, world: number) => half >= world / 2 ? 0 : Math.max(-world / 2 + half, Math.min(world / 2 - half, v));
      if (you) { mx = cl(mx, hx, WW); my = cl(my, hy, WH); } else { const c = Math.cos(rot), s = Math.sin(rot), X = cl((mx - R.x) * c + (my - R.y) * s, w / 2 / ppm, R.hw * 2), Y = cl((mx - R.x) * s - (my - R.y) * c, h / 2 / ppm, R.hh * 2); mx = R.x + X * c + Y * s; my = R.y + X * s - Y * c; }
      view = { ...view, ppm, cx: mx, cy: my }; if (still || performance.now() - saidBar > 140) sayBar(); };
    const sayBar = () => { saidBar = performance.now(); setBarPx(BAR_M * view.ppm); };
    // (a picture asked for at an exact moment is as fine as the screen; a moving one as fine as this device can carry, room.ts)
    const fine = () => Math.min(2, devicePixelRatio || 1), softly = () => still && !you || fixed != null ? fine() : Math.max(1, fine() * fineness()), fill = () => { if (K) { view = { ...view, dpr: fine(), fine: fine() }; return; } const dpr = softly(); c.width = Math.round(view.w * dpr); c.height = Math.round(view.h * dpr); view = { ...view, dpr, fine: fine() }; };
    const size = () => { const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; view = { ...view, w, h }; fill();
      // (it opens close on the scene's own first view, `open`: the animals are the size of his reference's, and the rest is a drag or a pinch away)
      if (!opened && scene.open) { opened = true; mx = scene.open.x; my = scene.open.y; zoom = Math.min(Math.sqrt(w * h) / scene.open.across_m, w / (scene.open.wide_m || 1)) / cov(w, h); }
      place();
      // (…?who=<name>, from the place's card: it opens on that animal, named. On a phone the card takes the lower half, so the animal is set in the upper one.)
      if (!sought) { sought = true; const who = new URLSearchParams(location.hash.split('?')[1] || '').get('who'); let w = who ? W.find(q => q.c.name === who) : undefined;
        // (one that flies, or walks into a scene seen from the side, comes and goes: the scene starts at the first moment one of its kind is well in sight)
        if (w && (w.c.zone === 'air' || scene.side) && fixed == null) { const c = Math.cos(rot), s = Math.sin(rot), kin = W.filter(q => q.c.name === who); find: for (let q = 0; q < 300; q += 3) for (const k of kin) { const p = pose(k, q), dx = p.x - R.x, dy = p.y - R.y; if (Math.abs(dx * c + dy * s) < R.hw * 0.8 && Math.abs(dx * s - dy * c) < R.hh * 0.8) { w = k; t0 = performance.now(); base = coreT = q; break find; } } }
        if (w) { const p = pose(w, clock()); mx = p.x; my = p.y; place(); const [sx, sy] = SEEN(w, p), [gx, gy] = toScene(view, sx, sy + (view.w <= 760 ? view.h * 0.17 : 0)); mx = gx; my = gy; place(); setPick({ kind: 'animal', c: w.c }); } }
      frame(); };
    // (zoom about a point of the screen: the ground under it stays under it)
    const zoomAt = (k: number, sx: number, sy: number) => { const [x, y] = toScene(view, sx, sy); zoom *= k; place(); const [x2, y2] = toScene(view, sx, sy); mx += x - x2; my += y - y2; place(); soon(); };
    // (a hand moves more often than the picture is painted: the first touch paints, the rest are gathered into the next painting, and until it comes the picture there is slides under the finger)
    const flowing = () => (!still || !!you) && fixed == null && !document.hidden, soon = () => { if (flowing() && (due || K)) return; frame(); due = true; };
    const panBy = (dx: number, dy: number) => { const was = view; [mx, my] = toScene(view, view.w / 2 - dx, view.h / 2 - dy); place(); if (K || !due || !flowing() || scene.side || scene.land === 'floor') { soon(); return; } const [x, y] = toScreen(view, was.cx, was.cy); off[0] = slid ? off[0] + x - view.w / 2 : x - view.w / 2; off[1] = slid ? off[1] + y - view.h / 2 : y - view.h / 2; slid = 1; c.style.transform = host.style.transform = over.current!.style.transform = `translate(${off[0].toFixed(1)}px,${off[1].toFixed(1)}px)`; };
    const off = [0, 0];
    if (K) { K.show.seen = yes => { c.style.opacity = yes ? '' : '0'; if (soonRef.current) soonRef.current.style.display = yes ? 'none' : ''; }; K.show.again = () => { if (waiting && !gone) frame(); }; K.show.fail = () => { if (!gone) setFlat(id); }; if (K.show.told().failed) setFlat(id); }
    const stopRun = run({ part: 'main', alone: true, own: !!K, get fps() { return K ? K.show.gov.fps : FPS; }, awake: () => flowing() && !gone, paint: now => { const dt = Math.min(0.2, Math.max(0, now - prev) / 1000); prev = tick = now; const may = (t: number) => !K || K.show.has(t, rate); if (!you && K && may(coreT + dt * rate)) coreT += dt * rate; if (you && may(playT + dt)) { playT += dt; if (dirs.size && playT - pushed > 0.15) { pushed = playT; steer(); } } frame(); if (BAR_M * view.ppm !== saidPpm && now - saidBar > 140) { saidPpm = BAR_M * view.ppm; sayBar(); } } }); let saidPpm = 0;
    const wake = go2;
    const ro = new ResizeObserver(size); ro.observe(c); size(); wake();
    // (the outlines of the animals that stand arrive a moment after the ground; until then those animals are drawn in code)
    let cuts = -1, dressed = false; loadCuts(scene.cast).then(n => { if (gone) return; cuts = n; if (!K) soon(); });
    // (the texture packs come a moment later too: a scene that keeps still is painted once more when they do; if they never come it stays plain)
    if (!K) loadPacks().then(() => { if (gone) return; dressed = true; soon(); });
    landRef.current = () => mood(L, clock())?.act.say || null;
    nowRef.current = c => { const name = c.name, w = W.find(q => q.c === c) || W.find(q => q.c.name === name), p = w && (w.minds || w.sea || w.day) ? pose(w, clock()) : null; if (!p) return null; if (w!.day) return ({ off: (p.whom || !p.body ? 'out of sight.' : 'gone under, out of sight.'), wait: 'lying as still as a log, waiting for ' + p.whom + ' to come closer.', strike: 'striking!', hold: 'holding on to ' + p.whom + ' and winding round it.', held: 'caught by ' + p.whom + '. Its life is over.', flee: 'running from ' + p.whom + '. It got away!', walk: p.body ? 'lying in the shallows with its head up.' : 'walking down to the water.', stand: 'resting at the water’s edge.' } as Record<string, string>)[p.doing || ''] || null; if (c.treads) return p.want === 'start' ? 'startled!' : p.want === 'fish' ? 'striking at a fish!' : (p.run || 0) > 2.2 ? 'running.' : p.act === 'drink' ? 'having a drink.' : p.act === 'graze' ? 'eating low plants.' : p.act === 'feed' ? 'looking for food in the shallows.' : p.act === 'rest' ? 'lying down for a rest.' : p.doing === 'watch' ? 'standing still, watching.' : p.doing === 'walk' ? 'walking.' : 'standing.'; if (w!.sea) return p.want === 'mud' ? 'lying in soft mud, which is closing over it.' : p.want === 'sinking' ? 'still, and sinking. Nobody knows why it died.' : p.want === 'dive' ? 'folded up and dropping like a dart!' : p.want === 'under' ? 'under the water, after a fish.' : p.want === 'float' ? 'sitting on the water, getting its breath back.' : p.doing === 'off' ? 'caught by ' + p.whom + '. Its life is over.' : p.doing === 'strike' ? 'snapping its jaws shut!' : p.want === 'water' ? 'at the top of the ' + (scene.side?.bank ? 'river' : 'sea') + ', taking a breath.' : c.zone === 'air' ? 'gliding over the ' + (scene.side?.bank ? 'river.' : 'sea.') : c.swims?.school ? 'keeping with its shoal.' : c.swims?.breath ? 'swimming. It must go up to breathe before long.' : 'swimming.'; if (p.dead) return p.dead.fall < 1 ? 'brought down. Its life is over.' : 'lying dead where it fell. Its body will feed others.'; if (p.meal && (p.doing === 'stand' || p.want === 'meat')) return p.want === 'meat' ? 'going to the body of a ' + p.meal + ' to eat.' : 'eating from the body of a ' + p.meal + '.'; const whom = p.whom && scene.cast.find(q => q.name === p.whom), tie = whom && (scene.ties || []).find(q => (q[0] === name && q[1] === whom.name) || (q[1] === name && q[0] === whom.name));
      const rel = !tie ? '' : tie[0] === name ? (tie[2] ? ', which it ate' : ', which it probably ate') : (tie[2] ? ', which ate its kind' : ', which probably ate its kind');
      const meet = whom && ({ stalk: 'walking up to ' + whom.name + rel + '.', face: tie?.[1] === name || (!tie && whom.len_m > c.len_m) ? (p.brace || 0) > 0.4 ? 'standing its ground against ' + whom.name + rel + '.' : 'on its guard. It has seen ' + whom.name + rel + '.' : 'staring at ' + whom.name + rel + '.', rush: 'rushing at ' + whom.name + '! It will stop short.', chase: 'chasing ' + whom.name + '. It will give up soon.', flee: 'running from ' + whom.name + rel + '.', strike: 'catching up with ' + whom.name + '. This hunt will not fail.', butt: 'charging at ' + whom.name + ', and it means it!', off: (p.hurt || 0) > 0.4 ? 'hurt. Limping away from ' + whom.name + '.' : 'giving up on ' + whom.name + ' and walking away.' } as Record<string, string>)[p.doing || '']; if (meet) return meet;
      if (p.doing === 'greet') return 'nose to nose with another of its kind, sniffing.'; if (p.doing === 'spar') return 'pushing head to head with another of its kind. One will give way.'; if ((p.hurt || 0) > 0.35) return 'limping. It was hurt, and is keeping weight off one leg.';
      if (p.want === 'young' && (p.doing === 'walk' || p.doing === 'room')) return 'keeping close to a grown one.'; if (p.doing === 'walk' && p.want) return p.want === 'water' ? 'going down to the water to drink.' : 'moving on to fresh plants.';
      return whom && p.doing === 'watch' ? 'watching ' + whom.name + rel + '.' : whom && p.doing === 'room' ? 'giving ' + whom.name + rel + (rel ? ',' : '') + ' some room.' : p.doing === 'walk' ? 'walking to a new spot.' : p.act ? (scene.grid?.acts[p.act].words || (p.act === 'rest' ? 'lying down, resting' : 'eating plants')) + '.' : p.flick ? (scene.grid?.acts.flick.words || 'swishing its tail') + '.' : p.shake ? 'shaking itself.' : (p.call || 0) > 0.2 ? 'calling. What it sounded like is not known.' : (p.nose || 0) > 0.3 ? 'sniffing the ground.' : 'standing, looking about.'; };
    const walkers = W.filter(w => w.minds), steer = () => { const X = (dirs.has('r') ? 1 : 0) - (dirs.has('l') ? 1 : 0), Y = (dirs.has('d') ? 1 : 0) - (dirs.has('u') ? 1 : 0); if (!you || !X && !Y) return; const [x, y] = toScene(view, view.w / 2 + X * 100, view.h / 2 + Y * 100), [a, b] = toScene(view, view.w / 2, view.h / 2); follow = true; you.push(x - a, y - b, shift || you.run); };
    beRef.current = name => { const t = clock(), was = who.current; let list = walkers.filter(w => w.c.name === name && scene.grid?.animals[name] && w.k < (w.c.n || 1) - (w.c.young || 0)); list = [...list.filter(w => w.at === was), ...list.filter(w => w.at !== was)]; who.current = -1;
      for (const w of list) { const y = w.minds!.be(w.at!, t); if (!y) continue; you = y; me = w; from = playT = t; prev = performance.now(); follow = true; const p = pose(w, t); mx = p.x; my = p.y; const across = Math.max(11, Math.min(42, w.c.len_m * 3.9)); zoom = Math.min(view.w, view.h) / across / cov(view.w, view.h); place();
        const M = w.minds!; setPlay({ name, api: { told: () => you ? you.told() : null, near: q => you ? you.nearest(q) : null, sprint: on => you?.sprint(on), rest: () => you?.rest(), stand: () => you?.stand(), pounce: () => you?.pounce(), another: () => you?.another(), leave: () => { M.leave(); } } }); frame(); wake(); return; } };
    stopRef.current = () => { if (!you || !me) return; me.minds!.leave(); const ppm = view.ppm; you = null; me = null; zoom = ppm / cov(view.w, view.h); place(); dirs.clear(); t0 = performance.now(); base = coreT = from; frame(); wake(); };
    const go = (sx: number, sy: number, run: boolean) => { const y = you; if (!y) return; let q = -1, bd = Infinity; walkers.forEach(w => { if (w === me) return; const [ax, ay, r] = SEEN(w, pose(w, clock())), d = Math.hypot(ax - sx, ay - sy); if (d < Math.max(r, 20) && d < bd) { bd = d; q = me!.minds!.walkers.indexOf(w.at!); } }); const [x, z] = onLand(L, view, ...toScene(view, sx, sy)); follow = true; y.tap(x, z, run, q); };
    // a tap: the nearest animal within reach, else a tree or a log, else the ground under it
    const ground = (id: string) => scene.ground.find(g => g.id === id) || null;
    tapRef.current = (sx, sy) => { const [x, y] = onLand(L, view, ...toScene(view, sx, sy)), t = clock(); let best: Cast | null = null, bd = Infinity; who.current = -1;
      for (const w of W) { const [ax, ay, r] = SEEN(w, pose(w, t)), d = Math.hypot(ax - sx, ay - sy); if (d < r && d < bd) { bd = d; best = w.c; who.current = w.at ?? -1; } }   // (an animal is tapped where it is seen: it stands up the page from its place on the ground)
      if (best) { setPick({ kind: 'animal', c: best }); return; }
      if (scene.side) { const g = ground(partAt(scene.side, x, y)); setPick(g ? { kind: 'ground', p: g } : null); if (still || fixed != null) frame(); return; }
      const near = (pts: number[][], r: number) => pts.some(p => Math.hypot(p[0] - x, p[1] - y) < r), k = L.kind(x, y);
      const tree = L.trees.find(q => Math.hypot(q.x - x, q.y - y) < Math.min(9, q.crown)), steep = L.dune && duneAt(L, x, y).f > L.dune.steep ? ground('steep-sides') : null;
      const patch = L.surface(x, y), lying = scene.ground.find(q => [...(q.nests || []), ...(q.burrows || []), ...(q.carcasses || []).map(b => [...b.at, b.len_m * 0.4])].some(p => Math.hypot(p[0] - x, p[1] - y) < p[2])) || (patch ? scene.ground.find(q => q.surface === patch) : null);
      const own = L.solid?.partAt(x, y), g = own && ground(own) ? ground(own) : tree ? ground(tree.part) : lying ? lying : near(L.logs, 9) ? ground('logs') : k !== 'water' && L.at(x, y).shore < 5 && ground('edge-plants') ? ground('edge-plants') : steep ? steep : k !== 'water' && !L.surface(x, y) && L.country(x, y).some(q => q[1] > 0.5) ? ground(L.country(x, y).filter(q => q[1] > 0.5).pop()![0].id) : ground(k === 'water' ? L.poolAt(x, y) || 'river' : k === 'bar' ? 'pointbar' : k === 'sandbank' ? 'sandbank' : k + '-bank') || (L.dune && L.dune.flat && duneAt(L, x, y).f < L.dune.flat && k !== 'water' ? ground('flat') : null) || ground('dunes') || ground('floor');
      setPick(g ? { kind: 'ground', p: g } : null); if (still || fixed != null) frame(); };
    // The hand. A press let go within SLOP px of where it began is a tap (it names what is under it); moved further it drags the picture;
    // two fingers pinch about the point between them; the wheel zooms about the pointer; a double tap comes closer. Keys: arrows, + and −.
    const pts = new Map<number, [number, number]>(); let moved = 0, pinch = 0, lastTap = 0, held: [number, number] = [0, 0];   // (held: where the picture was last moved to, so the first pixels of a drag are not lost)
    const local = (e: PointerEvent | WheelEvent): [number, number] => { const r = c.parentElement!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button !== 0) return; try { c.setPointerCapture(e.pointerId); } catch { /* a pointer that is no longer down */ }
      pts.set(e.pointerId, local(e)); if (pts.size === 1) { moved = 0; held = local(e); }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; } };
    const move = (e: PointerEvent) => { const was = pts.get(e.pointerId); if (!was) return; const now = local(e); pts.set(e.pointerId, now);
      if (pts.size === 1) { moved += Math.hypot(now[0] - was[0], now[1] - was[1]); if (moved > SLOP) { follow = false; panBy(now[0] - held[0], now[1] - held[1]); held = now; c.classList.add('held'); } }
      else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 0 && d > 0) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; } };
    const up = (e: PointerEvent) => { const had = pts.delete(e.pointerId); c.classList.remove('held'); if (pts.size === 1) held = [...pts.values()][0]; if (!had || pts.size) return;
      if (moved <= SLOP && e.type === 'pointerup') { const [sx, sy] = local(e), now = performance.now(); if (you) { const twice = now - lastTap < 340; lastTap = now; go(sx, sy, twice); } else if (now - lastTap < 320) { lastTap = 0; zoomAt(2, sx, sy); } else { lastTap = now; setSure(false); tapRef.current(sx, sy); } } };
    const wheel = (e: WheelEvent) => { e.preventDefault(); const [sx, sy] = local(e); zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004), sx, sy); };
    const DIR: Record<string, string> = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' };
    const keyUp = (e: KeyboardEvent) => { if (DIR[e.key]) dirs.delete(DIR[e.key]); shift = e.shiftKey; };
    const key = (e: KeyboardEvent) => { if (you && DIR[e.key]) { dirs.add(DIR[e.key]); shift = e.shiftKey; e.preventDefault(); return; } const step = 48, k = e.key; if (k === '+' || k === '=') zoomAt(1.4, view.w / 2, view.h / 2); else if (k === '-' || k === '_') zoomAt(1 / 1.4, view.w / 2, view.h / 2);
      else if (k === 'ArrowLeft') panBy(step, 0); else if (k === 'ArrowRight') panBy(-step, 0); else if (k === 'ArrowUp') panBy(0, step); else if (k === 'ArrowDown') panBy(0, -step); else return; e.preventDefault(); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    // (after a tap a phone sends a click as well, to whatever is under the finger by then: a card that had just opened there was closed by its own ×)
    const quiet = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); }; c.addEventListener('touchend', quiet, { passive: false });
    c.addEventListener('wheel', wheel, { passive: false }); addEventListener('keydown', key); addEventListener('keyup', keyUp);
    zoomRef.current = k => zoomAt(k, view.w / 2, view.h / 2);
    const whole2 = () => { if (fixed == null && !still) { fixed = clock(); frame(); fixed = null; wake(); } };   // (a check that reads the canvas of a moving scene reads the whole picture, not one layer of it)
    (window as unknown as { __diorama?: unknown }).__diorama = {   // for app/scripts/check.cjs
      zoom: (k?: number, sx?: number, sy?: number) => { if (k) zoomAt(k, sx ?? view.w / 2, sy ?? view.h / 2); return zoom; }, pan: (dx: number, dy: number) => panBy(dx, dy), world: [WW, WH], reach: R, side: !!scene.side,
      look: (x: number, y: number, z?: number) => { mx = x; my = y; if (z) zoom = z; place(); frame(); },
      ready: () => K ? drawn > 0 && !waiting : drawn > 0 && whole && cuts >= 0 && dressed, whole: () => whole, cuts: () => cuts, id: scene.id, frames: () => drawn, view: () => ({ ...view }), still,
      set: (t: number | null) => { fixed = t; frame(); wake(); }, names: (on: boolean) => { names = on; frame(); },
      clock: () => clock(), lit: () => groundRan.lit, round: () => ({ ...TOLD, sea: [...SWUM.sea], bank: [...TROD.land], sunk: { ...TOLD.sunk }, coil: { ...TOLD.coil } }), you: () => you ? you.told() : null, near: (w: 'food' | 'water') => you ? you.nearest(w) : null, tap: (x: number, y: number, run = false, q = -1) => you?.tap(x, y, run, q),
      cast: (t = clock()) => W.map(w => { const p = pose(w, t), [sx, sy] = SEEN(w, p), [gx, gy] = toScreen(view, p.x, p.y); return { gx, gy, phase: p.phase, stride: strideM(w.c), drawn: !!drawnAs(w.c.name), wings: planOf(w.c).fly ? 'painted' : null, cut: isCut(w.c), name: w.c.name, zone: w.c.zone, len: w.c.len_m, z: p.z || 0, waded: w.c.treads && scene.side?.bank ? Math.max(0, -groundAt(scene.side, p.x, p.z || 0)) : 0, trod: !!w.c.treads, x: p.x, y: p.y, h: p.h, alt: p.alt, still: w.still, ok: w.ok(p.x, p.y), ground: L.kind(p.x, p.y), over: L.surface(p.x, p.y), wet: L.wet(p.x, p.y), deep: depth(L, p.x, p.y), home: Math.hypot(p.x - w.c.home[0], p.y - w.c.home[1]), sx, sy, rest: p.rest, hx: w.c.home[0], hy: w.c.home[1], cx: w.cx, cy: w.cy, doing: p.doing || null, whom: p.whom || null, act: p.act || null, what: p.busy ? p.what || null : null, feed: p.feed || 0, alert: p.alert || 0, flick: p.flick || 0, gait: p.gait || 0, lie: p.lie || 0, brace: p.brace || 0, run: p.run || 0, hurt: p.hurt || 0, hit: p.hit || 0, jolt: p.jolt || 0, nose: p.nose || 0, call: p.call || 0, shake: p.shake || 0, turned: p.turned || 0, grazes: !!w.c.grazes, want: p.want || null, body: p.body || null, under: p.deep || 0, day: !!w.day, dead: p.dead || null, meal: p.meal || null, k: w.k, i: w.i, young: w.c.lives === 'herd' && w.k >= (w.c.n || 1) - (w.c.young || 0), a: w.a, b: w.b, t0: w.t0, period: w.period }; }),
      seenThrough: (a?: number) => { const g = seenThrough(a); frame(); return g; }, country: (x: number, y: number) => L.kind(x, y) === 'water' || L.surface(x, y) ? '' : L.country(x, y).filter(q => q[1] > 0.95).pop()?.[0].id || '', trees: () => L.trees.map(tr => [tr.x, tr.y, tr.tall, tr.crown]), pixels: (x: number, y: number, w: number, h: number) => { if (K) return K.show.pixels(view, clock(), x, y, w, h); whole2(); const k = c.width / view.w; return { k, w: Math.max(1, Math.round(w * k)), d: Array.from(c.getContext('2d')!.getImageData(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))).data) }; },
      fire: (t: number) => { const B = scene.side && scene.side.bank; return B && B.cave ? burning(B.cave, t, scene.side!.cycle).k : 0; }, inCave: (x: number, y: number) => !!scene.side?.bank?.cave && inMouth(scene.side, x, y),
      part: (x: number, y: number) => scene.side ? partAt(scene.side, x, y) : '',
      solid: () => ({ ...solidRan, land: L.solid || null }),
      kind: (x: number, y: number) => L.kind(x, y), at: (x: number, y: number) => toScreen(view, x, y), ground: (sx: number, sy: number) => toScene(view, sx, sy),
      // (the picture at the head of its place's card, and who of the big ones is in it: app/scripts/doors.cjs keeps them as files)
      card: (w: number, h: number, dpr: number) => { const K = scene.card; if (!K) return null; const m = document.createElement('canvas'), v = { w, h, dpr, ppm: w / K.wide_m, cx: K.x, cy: K.y, rot }; if (made.core) { const url = made.core.show.picture(v, 0, Math.round(w * dpr), Math.round(h * dpr)); frame(); return url && { url, lead: '' }; } m.width = Math.round(w * dpr); m.height = Math.round(h * dpr); paint(m, L, W, v, 0, { picked: null, names: false, all: true }); frame(); return { url: m.toDataURL('image/webp', 0.86), lead: W.filter(q => { const p = pose(q, 0); return q.c.len_m >= 5 && Math.abs(p.x - K.x) < K.wide_m / 2 && Math.abs(p.y - K.y) < K.wide_m * h / w / 2; }).map(q => q.c.name).join(', ') }; },
      // (a moving picture is painted only where something changed: how much of the screen that was, and how much of it would look otherwise had all of it been painted afresh)
      patched: () => { frame(); const share = PATCH.share, g = c.getContext('2d')!, a = g.getImageData(0, 0, c.width, c.height).data; PATCH.whole(); frame(); const b = g.getImageData(0, 0, c.width, c.height).data; let off = 0; for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 128) off++; return { share, off: off / (a.length / 4) }; },
      hash: () => { whole2(); const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4) { h = Math.imul(h ^ d[i], 16777619); h = Math.imul(h ^ d[i + 1], 16777619); h = Math.imul(h ^ d[i + 2], 16777619); } return (h >>> 0).toString(16); },
    };
    if (K) (window as unknown as { __core?: unknown }).__core = { told: () => K.show.told(), drop: (back?: number) => K.show.drop(back), clock: () => clock() };   // for the checks: what a picture costs, and what happens when the chip is taken away
    return () => { gone = true; ro.disconnect(); stopRun(); marks?.close(); delete (window as unknown as { __core?: unknown }).__core; picsGone(); landGone(); host.querySelectorAll('[data-side]').forEach(q => q.remove()); traysGone(); c.width = c.height = 1; delete (window as unknown as { __diorama?: unknown }).__diorama;
      c.removeEventListener('touchend', quiet); c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
      c.removeEventListener('wheel', wheel); removeEventListener('keydown', key); removeEventListener('keyup', keyUp); if (you && me) me.minds!.leave(); };
  }, [scene, made]);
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
    {play && <Play key={play.name} name={play.name} api={play.api} hud={hud} onLeave={leave} onChoose={() => { leave(); setChoose(true); }} />}
    {choose && <Choose scene={scene} onPick={be} onClose={() => setChoose(false)} />}
    {!play && <header className="dio-head">
      <button className="dio-back" onClick={onBack} aria-label="Back to the globe">‹<span> The globe</span></button>
      <p className="dio-eyebrow">{scene.side ? 'From the side' : 'From above'}</p>
      <h1>{scene.name}</h1>
      <p className="dio-sub">{scene.where} · {scene.when}</p>
      {scene.story && <a className="dio-story" href={'#/globe3d/' + scene.t + '?open=place:' + scene.site}>Its story<span>, and all {scene.cast.length} animals</span> →</a>}
    </header>}
    {!play && <footer className="dio-foot">
      <div className="dio-scale" aria-label={'Scale: this bar is ' + (bar.m < 1 ? Math.round(bar.m * 100) + ' centimetres' : bar.m + ' metres') + '. ' + (scene.side ? 'You are looking from the side.' : scene.turn_deg ? 'North is where the arrow points.' : 'North is up.')}><span className="dio-bar" style={{ width: bar.px }} /><span>{bar.said}</span>{scene.side ? <span className="dio-n is-side">Side view</span> : <span className="dio-n">N <i style={{ display: 'inline-block', fontStyle: 'normal', transform: 'rotate(' + (scene.turn_deg || 0) + 'deg)' }}>↑</i></span>}
        <span className="dio-zoom"><button onClick={() => zoomRef.current(1 / 1.6)} aria-label="Move further away">−</button><button onClick={() => zoomRef.current(1.6)} aria-label="Come closer">+</button>{!calm && <Speed rate={rate} onRate={setRate} />}</span></div>
      {landSay && <p className="dio-land" aria-live="off">{landSay}</p>}
      {PLACES[scene.id] && <a className="dio-be is-ground" href={'#/diorama/' + scene.id + '/stand'}>Stand among them</a>}
      {scene.grid && <button className="dio-be" onClick={() => { setPick(null); setSure(false); setChoose(true); }}>Be one of these animals</button>}
      <SceneRow t={scene.t} here={scene.id} />
      <p className="dio-cap">A sketch in code; the moment is imagined. <button className="link" onClick={() => { setPick(null); setSure(s => !s); }}>How sure are we?</button></p>
    </footer>}
    {pick && pick.kind === 'animal' && <aside className="dio-card" aria-live="polite">
      <button className="x" aria-label="Close" onClick={() => setPick(null)}>×</button>
      <h2>{pick.c.name}</h2>
      {familyOf(pick.c.card) && <a className="dio-fam" href={familyHref(pick.c.card!)}><Creature id={pick.c.card!} scene={familyOf(pick.c.card)!.land} label={pick.c.name + ', drawn in code'} /><b>Meet the {familyOf(pick.c.card)!.short} family <span aria-hidden="true">→</span></b></a>}
      {scene.grid?.animals[pick.c.name] && drawnAs(pick.c.name) && <button className="dio-be" onClick={() => be(pick.c.name)}>Be this one</button>}
      <p>{pick.c.says}</p>
      <p className="dio-size">{sizeText({ sz: pick.c.sz || undefined } as unknown as CastMember, 'metric') || (sayLen(pick.c.real_m || pick.c.len_m))}{pick.c.basis ? <small> · {BASIS_WORDS[pick.c.basis.k] || 'An estimate'}: {pick.c.basis.text}</small> : null}</p>
      {now && <p className="dio-now" aria-live="off"><b>Right now:</b> {now} <span>It chooses for itself, step by step, from who ate whom here. The moment is imagined.</span></p>}
      {pick.c.card && <p className="dio-its"><a href={'#/globe3d/' + scene.t + '?open=life:' + pick.c.card}>Its whole card →</a></p>}
      <p className="dio-how"><Badge s="documented" /> Its fossils are found in these rocks.</p>
      {pick.c.from && dec(pick.c.from) && <p className="dio-how"><Badge s={dec(pick.c.from).status} /> {dec(pick.c.from).says} {dec(pick.c.from).why}</p>}
      <p className="dio-how"><Badge s={dec(scene.behaviour.from).status} /> What it is doing here is imagined. {dec(scene.behaviour.together).says}</p>
      {isCut(pick.c) && pick.c.art ? <p className="dio-credit">{pick.c.art.level !== 'own' && <>The outline is {pick.c.art.level === 'member' ? 'one member of the group' : 'a relative’s'}, <i>{pick.c.art.of}</i>. </>}
        Outline by <a href={'https://www.phylopic.org/images/' + pick.c.art.img} target="_blank" rel="noopener">{pick.c.art.by}</a> (<a href={pick.c.art.licUrl} target="_blank" rel="noopener">{pick.c.art.lic}</a>), PhyloPic, laid to this animal’s length. Its colours are this picture’s: no fossil here keeps a colour.</p>
        : drawnAs(pick.c.name) ? <p className="dio-credit">Drawn in code, joint by joint, to this animal’s length. Its build follows its kind; {scene.side && !pick.c.treads ? 'the way it swims' : 'its walk'} is worked out from living animals. Its coat and colours are this picture’s: no fossil here keeps a colour.</p>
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
      {(() => { const by = [...new Map(scene.cast.filter(c => isCut(c) && c.art).map(c => [c.art!.by, c.art!])).values()];
        return by.length ? <p className="dio-credit">Outlines: {by.map((a, i) => <span key={a.by}>{i ? ', ' : ''}{a.by} ({a.lic})</span>)}, from PhyloPic.</p> : null; })()}
      <Papers keys={Object.keys(scene.refs)} />
    </aside>}
  </main>;
}
