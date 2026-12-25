// What makes a scene from above or from the side live (Diorama.tsx is its page: its name, its words, its picture as a kept file, its cards). The ground is laid, the animals set in it, and then the clock runs: the hand, the
// camera and the picture are all here. The page asks for this in the same moment as it shows itself (docs/SMOOTH.md, rule 6).
import type { Dispatch, MutableRefObject, RefObject, SetStateAction } from 'react';
import { burning, inMouth } from './cave';
import { TOLD } from './bodies';
import { TOLD as SWUM, fitSide, partAt } from './side';
import { groundAt, TOLD as TROD } from './bank';
import { lay, fit, pose, reachOf, type Lay, type Scene, type Cast, type Part, type Walk } from './scene';
import { mood } from './weather';
import { duneAt, depth } from './lands';
import { PATCH, paint, picsGone, groundRan, seen, toScreen, toScene, FPS, type View } from './draw';
import { landGone, landSoon } from './terrain';
import { fineness } from './room';
import { traysGone } from '../creatures/body/paint';
import { breathe, run, wake as go2 } from '../engine/pace';
import { drawnAs, strideM } from '../creatures';
import { loadCuts, isCut, seenThrough, planOf } from './figures';
import type { Hud, PlayApi } from './Play';
import type { You } from './you';
import { loadPacks } from '../textures/packs';
export { Play, Choose } from './Play';
export { drawnAs, isCut };

export type Picked = { kind: 'animal'; c: Cast } | { kind: 'ground'; p: Part } | null;
export const BAR_M = 50;   // the scale bar, in metres
const ZOOM_MAX = 24;   // the closest view, in pixels a metre: a 45 cm turtle is 11 px long
const SLOP = 6;   // a press that moves less than this many pixels is a tap

/** the page's own parts that the living scene reads and moves */
export interface Page { cv: RefObject<HTMLCanvasElement | null>; under: RefObject<HTMLDivElement | null>; light: RefObject<HTMLDivElement | null>; over: RefObject<HTMLDivElement | null>; soonRef: RefObject<HTMLImageElement | null>; sel: MutableRefObject<string | null>; tapRef: MutableRefObject<(x: number, y: number) => void>; zoomRef: MutableRefObject<(k: number) => void>; hud: MutableRefObject<Hud | null>; beRef: MutableRefObject<(name: string) => void>; stopRef: MutableRefObject<() => void>; who: MutableRefObject<number>; rateRef: MutableRefObject<(r: number) => void>; nowRef: MutableRefObject<(c: Cast) => string | null>; landRef: MutableRefObject<() => string | null>; setPick: Dispatch<SetStateAction<Picked>>; setSure: Dispatch<SetStateAction<boolean>>; setPlay: Dispatch<SetStateAction<{ name: string; api: PlayApi } | null>>; setBarPx: Dispatch<SetStateAction<number>> }
/** lay the ground and set the animals in it, a step at a time so that the page is never held; then let it live. What comes back ends it */
export function live(scene: Scene, page: Page) { let on = true, stop = () => {}; if (!scene.side && !matchMedia('(prefers-reduced-motion: reduce)').matches) landSoon();
    void (async () => { await breathe(); if (!on) return; const L = lay(scene); await breathe(); if (!on) return; const W = /[?&]land=only/.test(location.hash) ? [] : scene.side ? fitSide(L) : fit(L); for (const w of W) while (w.sea?.ready && !w.sea.ready(7)) { await breathe(); if (!on) return; } if (on) stop = alive(scene, { L, W }, page); })(); return () => { on = false; stop(); }; }
function alive(scene: Scene, { L, W }: { L: Lay; W: Walk[] }, { cv, under, light, over, soonRef, sel, tapRef, zoomRef, hud, beRef, stopRef, who, rateRef, nowRef, landRef, setPick, setSure, setPlay, setBarPx }: Page) {
    const c = cv.current!;
    const host = under.current!, layers = { land: host, light: light.current!, over: over.current! }, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let t0 = performance.now(), base = 0, rate = 1;   // (the clock said `base` at `t0`, and runs at `rate` from there)
    const rot = (scene.turn_deg || 0) * Math.PI / 180, ac = Math.abs(Math.cos(rot)), as = Math.abs(Math.sin(rot)), R = reachOf(scene);
    let view: View = { w: 1, h: 1, dpr: 1, ppm: 1, cx: 0, cy: 0, rot }, fixed: number | null = null, drawn = 0, whole = false, opened = false, sought = false, names = /[?&]names=1/.test(location.hash);
    // The reader as one of the animals: the clock then runs by the moments drawn (a page left alone waits), and the picture keeps its animal in the middle until a
    // hand moves it away; the next step brings it back. (It moves for someone who asked for less motion too: they pressed “Be this one”, and it goes only while they play.)
    let gone = false, you: You | null = null, me: Walk | null = null, playT = 0, from = 0, prev = 0, follow = true, dirs = new Set<string>(), pushed = 0, shift = false;
    const SEEN = (w: Walk, p: ReturnType<typeof pose>) => seen(view, w, p, !!scene.side);
    const clock = () => fixed != null ? fixed : you ? playT : still ? base : base + (performance.now() - t0) / 1000 * rate;
    rateRef.current = r => { base = clock(); t0 = performance.now(); rate = r; };
    // (a still picture is drawn whole at once; a moving one makes the ground it lacks a few tiles a frame, and `whole` says when none is missing)
    // (a moving scene from above lies in layers, so that the land, which hardly changes, is not painted again with every step; asked for at an exact moment, it is one whole picture on the one canvas)
    let shown = false, slid = 0, due = false, saidBar = 0, atOnce: boolean | null = null;
    const frame = () => { const all = still && !you || fixed != null, exact = all; due = false; if (slid) { slid = 0; c.style.transform = host.style.transform = over.current!.style.transform = ''; } if (exact !== atOnce) { atOnce = exact; host.style.display = over.current!.style.display = exact ? 'none' : ''; if (exact) { light.current!.style.display = 'none'; delete light.current!.dataset.on; } } if (view.dpr !== softly()) fill();
      if (you && me) { const p = pose(me, clock()); if (follow) { mx += (p.x - mx) * 0.16; my += (p.y - my) * 0.16; if (Math.hypot(p.x - mx, p.y - my) > 60) { mx = p.x; my = p.y; } place(); } }
      whole = paint(c, L, W, view, clock(), { picked: sel.current, names, all, under: layers }); drawn++; if (!shown && (exact || whole || host.firstElementChild)) { shown = true; if (soonRef.current) soonRef.current.style.display = 'none'; } if (you && me) hud.current?.((x, y) => toScreen(view, x, y), view.w, view.h, SEEN(me, pose(me, clock()))[2] * 1.1); };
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
    const fine = () => Math.min(2, devicePixelRatio || 1), softly = () => still && !you || fixed != null ? fine() : Math.max(1, fine() * fineness()), fill = () => { const dpr = softly(); c.width = Math.round(view.w * dpr); c.height = Math.round(view.h * dpr); view = { ...view, dpr, fine: fine() }; };
    const size = () => { const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; view = { ...view, w, h }; fill();
      // (it opens close on the scene's own first view, `open`: the animals are the size of his reference's, and the rest is a drag or a pinch away)
      if (!opened && scene.open) { opened = true; mx = scene.open.x; my = scene.open.y; zoom = Math.min(Math.sqrt(w * h) / scene.open.across_m, w / (scene.open.wide_m || 1)) / cov(w, h); }
      place();
      // (…?who=<name>, from the place's card: it opens on that animal, named. On a phone the card takes the lower half, so the animal is set in the upper one.)
      if (!sought) { sought = true; const who = new URLSearchParams(location.hash.split('?')[1] || '').get('who'); let w = who ? W.find(q => q.c.name === who) : undefined;
        // (one that flies, or walks into a scene seen from the side, comes and goes: the scene starts at the first moment one of its kind is well in sight)
        if (w && (w.c.zone === 'air' || scene.side) && fixed == null) { const c = Math.cos(rot), s = Math.sin(rot), kin = W.filter(q => q.c.name === who); find: for (let q = 0; q < 300; q += 3) for (const k of kin) { const p = pose(k, q), dx = p.x - R.x, dy = p.y - R.y; if (Math.abs(dx * c + dy * s) < R.hw * 0.8 && Math.abs(dx * s - dy * c) < R.hh * 0.8) { w = k; t0 = performance.now(); base = q; break find; } } }
        if (w) { const p = pose(w, clock()); mx = p.x; my = p.y; place(); const [sx, sy] = SEEN(w, p), [gx, gy] = toScene(view, sx, sy + (view.w <= 760 ? view.h * 0.17 : 0)); mx = gx; my = gy; place(); setPick({ kind: 'animal', c: w.c }); } }
      frame(); };
    // (zoom about a point of the screen: the ground under it stays under it)
    const zoomAt = (k: number, sx: number, sy: number) => { const [x, y] = toScene(view, sx, sy); zoom *= k; place(); const [x2, y2] = toScene(view, sx, sy); mx += x - x2; my += y - y2; place(); soon(); };
    // (a hand moves more often than the picture is painted: the first touch paints, the rest are gathered into the next painting, and until it comes the picture there is slides under the finger)
    const flowing = () => (!still || !!you) && fixed == null && !document.hidden, soon = () => { if (due && flowing()) return; frame(); due = true; };
    const panBy = (dx: number, dy: number) => { const was = view; [mx, my] = toScene(view, view.w / 2 - dx, view.h / 2 - dy); place(); if (!due || !flowing() || scene.side || scene.land === 'floor') { soon(); return; } const [x, y] = toScreen(view, was.cx, was.cy); off[0] = slid ? off[0] + x - view.w / 2 : x - view.w / 2; off[1] = slid ? off[1] + y - view.h / 2 : y - view.h / 2; slid = 1; c.style.transform = host.style.transform = over.current!.style.transform = `translate(${off[0].toFixed(1)}px,${off[1].toFixed(1)}px)`; };
    const off = [0, 0];
    const stopRun = run({ part: 'main', alone: true, fps: FPS, awake: () => flowing() && !gone, paint: now => { const dt = Math.min(0.2, Math.max(0, now - prev) / 1000); prev = now; if (you) { playT += dt; if (dirs.size && playT - pushed > 0.15) { pushed = playT; steer(); } } frame(); if (BAR_M * view.ppm !== saidPpm && now - saidBar > 140) { saidPpm = BAR_M * view.ppm; sayBar(); } } }); let saidPpm = 0;
    const wake = go2;
    const ro = new ResizeObserver(size); ro.observe(c); size(); wake();
    // (the outlines of the animals that stand arrive a moment after the ground; until then those animals are drawn in code)
    let cuts = -1, dressed = false; loadCuts(scene.cast).then(n => { if (gone) return; cuts = n; soon(); });
    // (the texture packs come a moment later too: a scene that keeps still is painted once more when they do; if they never come it stays plain)
    loadPacks().then(() => { if (gone) return; dressed = true; soon(); });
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
    stopRef.current = () => { if (!you || !me) return; me.minds!.leave(); const ppm = view.ppm; you = null; me = null; zoom = ppm / cov(view.w, view.h); place(); dirs.clear(); t0 = performance.now(); base = from; frame(); wake(); };
    const go = (sx: number, sy: number, run: boolean) => { const y = you; if (!y) return; let q = -1, bd = Infinity; walkers.forEach(w => { if (w === me) return; const [ax, ay, r] = SEEN(w, pose(w, clock())), d = Math.hypot(ax - sx, ay - sy); if (d < Math.max(r, 20) && d < bd) { bd = d; q = me!.minds!.walkers.indexOf(w.at!); } }); const [x, z] = toScene(view, sx, sy); follow = true; y.tap(x, z, run, q); };
    // a tap: the nearest animal within reach, else a tree or a log, else the ground under it
    const ground = (id: string) => scene.ground.find(g => g.id === id) || null;
    tapRef.current = (sx, sy) => { const [x, y] = toScene(view, sx, sy), t = clock(); let best: Cast | null = null, bd = Infinity; who.current = -1;
      for (const w of W) { const [ax, ay, r] = SEEN(w, pose(w, t)), d = Math.hypot(ax - sx, ay - sy); if (d < r && d < bd) { bd = d; best = w.c; who.current = w.at ?? -1; } }   // (an animal is tapped where it is seen: it stands up the page from its place on the ground)
      if (best) { setPick({ kind: 'animal', c: best }); return; }
      if (scene.side) { const g = ground(partAt(scene.side, x, y)); setPick(g ? { kind: 'ground', p: g } : null); if (still || fixed != null) frame(); return; }
      const near = (pts: number[][], r: number) => pts.some(p => Math.hypot(p[0] - x, p[1] - y) < r), k = L.kind(x, y);
      const tree = L.trees.find(q => Math.hypot(q.x - x, q.y - y) < Math.min(9, q.crown)), steep = L.dune && duneAt(L, x, y).f > L.dune.steep ? ground('steep-sides') : null;
      const patch = L.surface(x, y), lying = scene.ground.find(q => [...(q.nests || []), ...(q.burrows || []), ...(q.carcasses || []).map(b => [...b.at, b.len_m * 0.4])].some(p => Math.hypot(p[0] - x, p[1] - y) < p[2])) || (patch ? scene.ground.find(q => q.surface === patch) : null);
      const g = tree ? ground(tree.part) : lying ? lying : near(L.logs, 9) ? ground('logs') : k !== 'water' && L.at(x, y).shore < 5 && ground('edge-plants') ? ground('edge-plants') : steep ? steep : k !== 'water' && !L.surface(x, y) && L.country(x, y).some(q => q[1] > 0.5) ? ground(L.country(x, y).filter(q => q[1] > 0.5).pop()![0].id) : ground(k === 'water' ? L.poolAt(x, y) || 'river' : k === 'bar' ? 'pointbar' : k === 'sandbank' ? 'sandbank' : k + '-bank') || (L.dune && L.dune.flat && duneAt(L, x, y).f < L.dune.flat && k !== 'water' ? ground('flat') : null) || ground('dunes') || ground('floor');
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
      ready: () => drawn > 0 && whole && cuts >= 0 && dressed, whole: () => whole, cuts: () => cuts, id: scene.id, frames: () => drawn, view: () => ({ ...view }), still,
      set: (t: number | null) => { fixed = t; frame(); wake(); }, names: (on: boolean) => { names = on; frame(); },
      clock: () => clock(), lit: () => groundRan.lit, round: () => ({ ...TOLD, sea: [...SWUM.sea], bank: [...TROD.land], sunk: { ...TOLD.sunk }, coil: { ...TOLD.coil } }), you: () => you ? you.told() : null, near: (w: 'food' | 'water') => you ? you.nearest(w) : null, tap: (x: number, y: number, run = false, q = -1) => you?.tap(x, y, run, q),
      cast: (t = clock()) => W.map(w => { const p = pose(w, t), [sx, sy] = SEEN(w, p), [gx, gy] = toScreen(view, p.x, p.y); return { gx, gy, phase: p.phase, stride: strideM(w.c), drawn: !!drawnAs(w.c.name), wings: planOf(w.c).fly ? 'painted' : null, cut: isCut(w.c), name: w.c.name, zone: w.c.zone, len: w.c.len_m, z: p.z || 0, waded: w.c.treads && scene.side?.bank ? Math.max(0, -groundAt(scene.side, p.x, p.z || 0)) : 0, trod: !!w.c.treads, x: p.x, y: p.y, h: p.h, alt: p.alt, still: w.still, ok: w.ok(p.x, p.y), ground: L.kind(p.x, p.y), over: L.surface(p.x, p.y), wet: L.wet(p.x, p.y), deep: depth(L, p.x, p.y), home: Math.hypot(p.x - w.c.home[0], p.y - w.c.home[1]), sx, sy, rest: p.rest, hx: w.c.home[0], hy: w.c.home[1], cx: w.cx, cy: w.cy, doing: p.doing || null, whom: p.whom || null, act: p.act || null, what: p.busy ? p.what || null : null, feed: p.feed || 0, alert: p.alert || 0, flick: p.flick || 0, gait: p.gait || 0, lie: p.lie || 0, brace: p.brace || 0, run: p.run || 0, hurt: p.hurt || 0, hit: p.hit || 0, jolt: p.jolt || 0, nose: p.nose || 0, call: p.call || 0, shake: p.shake || 0, turned: p.turned || 0, grazes: !!w.c.grazes, want: p.want || null, body: p.body || null, under: p.deep || 0, day: !!w.day, dead: p.dead || null, meal: p.meal || null, k: w.k, i: w.i, young: w.c.lives === 'herd' && w.k >= (w.c.n || 1) - (w.c.young || 0), a: w.a, b: w.b, t0: w.t0, period: w.period }; }),
      seenThrough: (a?: number) => { const g = seenThrough(a); frame(); return g; }, country: (x: number, y: number) => L.kind(x, y) === 'water' || L.surface(x, y) ? '' : L.country(x, y).filter(q => q[1] > 0.95).pop()?.[0].id || '', trees: () => L.trees.map(tr => [tr.x, tr.y, tr.tall, tr.crown]), pixels: (x: number, y: number, w: number, h: number) => { whole2(); const k = c.width / view.w; return { k, w: Math.max(1, Math.round(w * k)), d: Array.from(c.getContext('2d')!.getImageData(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))).data) }; },
      fire: (t: number) => { const B = scene.side && scene.side.bank; return B && B.cave ? burning(B.cave, t, scene.side!.cycle).k : 0; }, inCave: (x: number, y: number) => !!scene.side?.bank?.cave && inMouth(scene.side, x, y),
      part: (x: number, y: number) => scene.side ? partAt(scene.side, x, y) : '',
      kind: (x: number, y: number) => L.kind(x, y), at: (x: number, y: number) => toScreen(view, x, y), ground: (sx: number, sy: number) => toScene(view, sx, sy),
      // (the picture at the head of its place's card, and who of the big ones is in it: app/scripts/doors.cjs keeps them as files)
      card: (w: number, h: number, dpr: number) => { const K = scene.card; if (!K) return null; const m = document.createElement('canvas'), v = { w, h, dpr, ppm: w / K.wide_m, cx: K.x, cy: K.y, rot }; m.width = Math.round(w * dpr); m.height = Math.round(h * dpr); paint(m, L, W, v, 0, { picked: null, names: false, all: true }); frame(); return { url: m.toDataURL('image/webp', 0.86), lead: W.filter(q => { const p = pose(q, 0); return q.c.len_m >= 5 && Math.abs(p.x - K.x) < K.wide_m / 2 && Math.abs(p.y - K.y) < K.wide_m * h / w / 2; }).map(q => q.c.name).join(', ') }; },
      // (a moving picture is painted only where something changed: how much of the screen that was, and how much of it would look otherwise had all of it been painted afresh)
      patched: () => { frame(); const share = PATCH.share, g = c.getContext('2d')!, a = g.getImageData(0, 0, c.width, c.height).data; PATCH.again(); const b = g.getImageData(0, 0, c.width, c.height).data; let off = 0; for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 128) off++; return { share, off: off / (a.length / 4) }; },
      hash: () => { whole2(); const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4) { h = Math.imul(h ^ d[i], 16777619); h = Math.imul(h ^ d[i + 1], 16777619); h = Math.imul(h ^ d[i + 2], 16777619); } return (h >>> 0).toString(16); },
    };
    return () => { gone = true; ro.disconnect(); stopRun(); picsGone(); landGone(); host.querySelectorAll('[data-side]').forEach(q => q.remove()); traysGone(); c.width = c.height = 1; delete (window as unknown as { __diorama?: unknown }).__diorama;
      c.removeEventListener('touchend', quiet); c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
      c.removeEventListener('wheel', wheel); removeEventListener('keydown', key); removeEventListener('keyup', keyUp); if (you && me) me.minds!.leave(); };
}
