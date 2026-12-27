// What makes the walk live (Walk.tsx is its page: its name, its words, its cards): the stage, the walkers, the eye that goes along with them and the hand. The page asks for this in the same moment as it shows itself
// (docs/SMOOTH.md, rule 6).
import type { Dispatch, MutableRefObject, RefObject, SetStateAction } from 'react';
import type { Cast, Scene } from '../diorama/scene';
import { loadPacks } from '../textures/packs';
import { wholly } from '../creatures/body/paint';
export { sculptor } from '../creatures/body/paint';
import { DIG, digSite, leader, led, plants, SUN, WALK, Walk as Day } from './laetoli';
import { Stage, type Being, type Eye, type Print } from './stage';
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export type View = 'follow' | 'eyes';
const COVER = 109, OPEN = 121, ME = 0;   // the seconds when more ash falls, and when the prints are found again; whose eyes (the small one's)
type Set<T> = Dispatch<SetStateAction<T>>;
/** the page's own parts that the walk reads and moves */
export interface Page { calm: boolean; cv: RefObject<HTMLCanvasElement | null>; veil: RefObject<HTMLDivElement | null>; tag: RefObject<HTMLSpanElement | null>; viewRef: MutableRefObject<View>; rateRef: MutableRefObject<number>; pickRef: MutableRefObject<Cast | string | null>; jump: MutableRefObject<(t: number) => void>; setPick: Set<Cast | string | null>; setSure: Set<boolean>; setSay: Set<string>; setFlat: Set<boolean> }
/** begin; what comes back ends it */
export function live(scene: Scene, { calm, cv, veil, tag, viewRef, rateRef, pickRef, jump, setPick, setSure, setSay, setFlat }: Page): () => void {
  const c = cv.current!, TURN = scene.stand!.cycle, acts = scene.acts || []; let S: Stage; try { S = new Stage(c); } catch { setFlat(true); return () => {}; }
    const day = new Day(); S.plant(plants()); S.plant(digSite(), true); let raf = 0, last = 0, t = calm ? 15 : 0, yaw = 0, pitch = 0, held = false, B: Being[] = [], P: Print[] = [], E: Eye = { at: [0, 1.5, 0], yaw: 0, pitch: 0, fov: 1 }, dirty = true, was: View = viewRef.current;
    const fit = () => { const d = Math.min(1.75, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };
    const eye = (u: number): Eye => { const wide = c.width > c.height; if (viewRef.current === 'eyes' && u < OPEN) { const b = B[ME], step = (b.N.phase || 0) * Math.PI * 4; return { at: [b.x + 0.012 * Math.sin(step / 2), 1.04 + 0.016 * Math.sin(step), b.z - 0.1], yaw: yaw + 0.16 + led(Math.max(14, u))[1] * 2.6, pitch: pitch - 0.1, fov: wide ? 0.95 : 1.15 }; }
      const L = leader(u), e = sm(WALK - 2, WALK + 9, u), r = (wide ? 5.4 : 6.7) - 1.6 * e, [round, aside] = led(u), a = yaw + round; return { at: [L[0] - 0.5 - Math.sin(a) * r, 1.52 - 0.22 * e, L[2] + 0.9 + Math.cos(a) * r], yaw: a + aside * (wide ? 0.4 : 1) + (wide ? 0.06 : 0.03), pitch: pitch - (wide ? 0.09 : 0.15) - 0.16 * e, fov: wide ? 0.82 : 1.0 }; };
    const draw = (now = false) => { fit(); const u = t % TURN, late = u >= OPEN; day.to(u); B = day.beings(); E = eye(u); const shut = sm(COVER, COVER + 10, u), L = leader(u);
      // (more ash covers the prints; long after, they are brushed clean again, the nearest first)
      P = u < COVER ? day.prints : day.prints.map(p => ({ ...p, deep: p.deep * (late ? p.kind === 0 ? sm(0, 1, (u - OPEN - 0.6) * 1.5 - Math.abs(L[2] - p.z) * 0.35 + 0.4) : 0 : 1 - shut) }));
      const eyes = viewRef.current === 'eyes' && !late; S.draw(E, { ...(late ? { dig: DIG } : {}), sun: SUN, ash: late ? 0.04 : 0.06 + 0.94 * shut, wet: late ? 0 : 1 - 0.8 * shut, age: late ? 1 : 0, t: u }, late ? [] : eyes ? B.map((b, i) => i === ME ? { ...b, hid: true } : b) : B, P, now);
      if (veil.current) veil.current.style.opacity = String(Math.max(sm(OPEN - 3.5, OPEN - 0.4, u) * (1 - sm(OPEN + 0.2, OPEN + 1.8, u)), sm(TURN - 1.6, TURN - 0.1, u), 1 - sm(0, 1.3, u)) * (calm ? 0 : 1)); c.dataset.t = u.toFixed(2);
      const k = pickRef.current, g = tag.current; if (g) { const at = k && typeof k !== 'string' && !late ? near(k.name) : null; g.style.visibility = at ? 'visible' : 'hidden'; if (at) g.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) translate(-50%, -100%)`; }
      const a = acts.filter(q => q.at <= u).pop(); if (a) setSay(a.say); dirty = false; };
    const spot = (b: Being, up: number): [number, number, number] | null => { const q = Stage.at(E, c.width / c.height, [b.x, up, b.z]); return q && [q[0] * c.clientWidth, q[1] * c.clientHeight, q[2]]; }, high = (b: Being) => b.sheet.plan === 'upright' ? b.sheet.len : b.sheet.id === 'l-giraffe' ? b.sheet.len * 1.25 : b.sheet.len * 0.62;
    const mine = (i: number) => viewRef.current === 'eyes' && i === ME;
    const near = (name: string): [number, number] | null => { let best: [number, number] | null = null, d = 1e9; B.forEach((b, i) => { if (b.name !== name || mine(i)) return; const q = spot(b, high(b) + 0.12); if (q && q[0] > 0 && q[0] < c.clientWidth && q[2] < d) { d = q[2]; best = [q[0], Math.max(96, q[1])]; } }); return best; };
    const loop = (n: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (n - last) / 1000); last = n; if (held || document.hidden) return; if (was !== viewRef.current) { was = viewRef.current; yaw = pitch = 0; dirty = true; } if (!calm) t += dt * rateRef.current; if (!calm || dirty) draw(); }; raf = requestAnimationFrame(loop); let dressed = false; loadPacks().then(() => { dressed = dirty = true; });   // (a still picture is drawn once more when the texture packs have come)
    let px = 0, py = 0, sx = 0, sy = 0, on = -1; const dn = (e: PointerEvent) => { if (on >= 0) return; on = e.pointerId; px = sx = e.clientX; py = sy = e.clientY; c.setPointerCapture(on); c.classList.add('held'); };
    const mv = (e: PointerEvent) => { if (e.pointerId !== on) return; yaw -= (e.clientX - px) * 0.0044; pitch = cl(pitch + (e.clientY - py) * 0.003, -0.45, 0.55); px = e.clientX; py = e.clientY; dirty = true; };
    const up = (e: PointerEvent) => { if (e.pointerId !== on) return; on = -1; c.classList.remove('held'); if (e.type !== 'pointerup' || Math.hypot(e.clientX - sx, e.clientY - sy) > 7) return; tap(e.clientX - c.getBoundingClientRect().left, e.clientY - c.getBoundingClientRect().top); };
    // a tap finds the animal under the finger, or the nearest within a finger's width; else the ground, the trees or the sky
    const tap = (x: number, y: number) => { let who: string | null = null, d = 26; if (t % TURN < OPEN) B.forEach((b, i) => { if (mine(i)) return; const a = spot(b, 0), q = spot(b, high(b)); if (!a || !q) return; const h = a[1] - q[1], w = Math.max(9, b.sheet.plan === 'upright' ? h * 0.24 : h * 0.6), m = Math.hypot(Math.max(0, Math.abs(x - a[0]) - w), Math.max(0, q[1] - y, y - a[1])); if (m < d) { d = m; who = b.name; } }); setSure(false);
      if (who) { setPick(scene.cast.find(k => k.name === who) || null); return; } const h = Stage.at(E, c.width / c.height, [E.at[0] + Math.sin(E.yaw) * 500, 0, E.at[2] - Math.cos(E.yaw) * 500]), line = (h ? h[1] : 0.4) * c.clientHeight, trail = day.prints.some(p => { if (p.kind !== 0) return false; const q = Stage.at(E, c.width / c.height, [p.x, 0, p.z]); return !!q && Math.hypot(q[0] * c.clientWidth - x, q[1] * c.clientHeight - y) < 24; });
      setPick(y > line ? trail ? 'trail' : y > line + 70 ? 'ash' : 'bush' : y > line - 26 ? 'hills' : y > line - 90 ? 'trees' : 'sky'); };
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); const re = () => { dirty = true; }; addEventListener('resize', re); jump.current = q => { t = q; dirty = true; };
    // (someone sent here from an animal's card finds it picked out)
    const who = new URLSearchParams(location.hash.split('?')[1] || '').get('who'); if (who) { const k = scene.cast.find(q => q.name === who); if (k) setPick(k); }
    const hash = () => { draw(true); const m = document.createElement('canvas'); m.width = 130; m.height = 260; const g = m.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, 130, 260); const d = g.getImageData(0, 0, 130, 260).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) h = Math.imul(h ^ d[i + k], 16777619); return (h >>> 0).toString(16); };
    (window as unknown as { __diorama?: unknown }).__diorama = { id: scene.id, stand: true, there: () => !!B.length && dressed, ready: () => !!B.length && dressed && wholly(), set: (q: number, v?: View, y = 0, p = 0) => { held = true; t = q; yaw = y; pitch = p; if (v) viewRef.current = was = v; draw(true); }, go: () => { held = false; }, time: () => t % TURN, look: () => ({ yaw, pitch, eye: E }), hash, view: () => ({ w: c.clientWidth, h: c.clientHeight, ppm: 1 }), prints: () => P, tap,
      cast: (q?: number) => { if (q != null) { t = q; draw(true); } return B.map((b, i) => { const a = spot(b, 0), h = spot(b, high(b)); return { i, name: b.name, x: b.x, y: -b.z, len: b.sheet.len, h: b.h, go: b.N.go, drawn: true, feet: b.N.feet, gx: a ? a[0] : -999, gy: a ? a[1] : -999, sy: h ? h[1] : -999, far: a ? a[2] : 999 }; }); } };
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', re); delete (window as unknown as { __diorama?: unknown }).__diorama; S.end(); };
}
