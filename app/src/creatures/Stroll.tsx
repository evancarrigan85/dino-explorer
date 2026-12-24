// The visit in a real land (Evan, 24 Dec 2026: “Think Death Stranding level landscape character”; “misty dense jungle, saturated with color and moisture”; “or dry, gritty red, muted”). The same walk and
// the same meeting as before (friend.ts), seen now through a camera that goes along with them, low, as a third friend would: from a little ahead, all of the animal and its country first; then it comes
// close as the two of them meet; then it draws back. One land, one light, one wind (engine/stage.ts). It holds still for people who ask for less motion.
import { useEffect, useRef } from 'react';
import { castSheet } from './index';
import type { Sheet } from './draw';
import { sheetOf } from './Creature';
import { loadPacks, packsIn } from '../textures/packs';
import { askFor, hash, join, moverFor, solidOf, wake, type One } from './crowd';
import { Friend } from './friend';
import { BODIES } from './body/plans';
import { swimOf } from './body/swim';
import { ask as sculptIt, lidOf, roughOf, type Ask } from './body/paint';
import { onLand, stage, type Scene } from '../engine/stage';
import { COUNTRIES } from '../land/world';

const mix = (a: number, b: number, u: number) => a + (b - a) * u, FOV = 0.66, TY = Math.tan(FOV / 2);
/** the picture is made a little coarser where a device cannot keep up, and finer again never: it must not flicker between the two */
let fine = 1, pace = 0; const keepUp = (ms: number) => { if (ms > 400) return; pace += (ms - pace) * 0.08; if (pace > 46 && fine > 0.5) { fine = Math.max(0.5, fine * 0.8); pace = 34; } };
export function Stroll({ id, scene, label, className, cm }: { id: string; scene: string; label: string; className?: string; cm: number }) {
  const cv = useRef<HTMLCanvasElement>(null), s = sheetOf(id)!, body = solidOf(s) as Sheet;
  useEffect(() => { const c = cv.current, G = stage(); if (!c || !G) return; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, seed = hash(s.id.length, s.id.charCodeAt(0), s.id.charCodeAt(s.id.length - 1)) * 40, m = moverFor(body, seed), kid = castSheet('kid')!, L = Math.max(1, Math.min(1.5, cm / 100)), len = s.len, rest = still ? 36 : 0, X0 = seed * 31;   /* (each has its own stretch of the country) */
    const base = (e: Partial<Ask['N']>, dist: number, go: number, t: number, held: boolean): Ask => { const a = askFor(s, body, { t, S: 100, still: held, go, dist, u: -1, n: 0, seed, m: held ? null : m, sits: s.nest ? 1 - Math.min(1, go * 2.5) : 0, scene: true }); return { ...a, N: { ...a.N, ...e } }; };
    const F = new Friend(s, body, L, kid, (e, d, go, t) => base(e, d, go, t, true).N, still); let last = -1, seen = true, w = 0, h = 0, dpr = 1, t0 = NaN, now0 = 0, done = false, gap = () => 9, was = 0, span: [number, number, number] | null = null;
    /** where the camera is. `e`: 0 all of them and the land, 1 close on the two of them */
    const shot = (t: number, e: number, side: 'face' | 'side', ax: number, kx: number): Scene['eye'] & { D: number } => { const P = F.plan!, [l, r0, up] = span!, r = Math.max(r0, kx + L * 0.4), tx = TY * w / h, a = (F.plan!.snake ? 0.95 : 0.40) + 0.20 * Math.sin(t * 0.052 + seed), D1 = Math.max((r - l) * (0.54 * Math.cos(a) / tx + 0.5 * Math.sin(a)), up * 0.66 / TY, 3.2), y1 = Math.min(Math.max(0.75, up * 0.30), 2.6), C = F.focus(side), D2 = Math.max((C.to - C.from) * 0.52 / tx, L / (2 * TY * 0.60)), a2 = P.person ? 0.05 : side === 'face' ? 0.16 : 0.10, k = Math.min(1, D2 / D1 + 0.02) < 1 ? e : e * 0.4;
      const D = Math.exp(mix(Math.log(D1), Math.log(Math.min(D1, D2)), k)), th = mix(a, a2, k), n = D1 - D2 > 0.3 ? 1 - (D - D2) / (D1 - D2) : k, ex = mix((l + r) / 2, (C.from + C.to) / 2, n), ez = mix(0, C.z, n), at: [number, number, number] = [X0 + ax + ex + Math.sin(th) * D, 0, ez + Math.cos(th) * D], foot = mix(0.60, 0.80, k); at[1] = Math.max(mix(y1, L * 0.86, k), G.at(scene, at[0], at[2]) + 0.5); const phi = Math.atan(-at[1] / D) + Math.atan(foot * TY); return { at, to: [X0 + ax + ex, at[1] + D * Math.tan(phi), ez], fov: FOV, D }; };
    const both = (now: number): Scene | null => { if (isNaN(t0)) t0 = now / 1000; if (last < 0 || now / 1000 - now0 > 3) t0 += Math.max(0, now / 1000 - now0 - 0.03) * (now0 ? 1 : 0); now0 = now / 1000; if (!F.ready()) { sculptIt(body.id, 3); return null; } const P = F.plan!;
      if (!span) { const k = roughOf(body.id)!, n = k.pos.length / 3; let l = 0, r = 0, up = 0; for (let i = 0; i < n; i++) { l = Math.min(l, k.pos[i * 3]); r = Math.max(r, k.pos[i * 3]); up = Math.max(up, k.pos[i * 3 + 1]); } span = P.snake ? [P.noseAt[0] - len * 0.6, P.noseAt[0], L] : [l * len, r * len, up * len]; span = [Math.min(span[0], P.seen[0]), Math.max(span[1], P.seen[1]), Math.max(span[2], P.seen[2])]; }
      const t = still ? rest : now / 1000 - t0, T = F.time(t), go = still ? 0 : T.go, dist = T.walked * F.speed / len, side = F.way(T.n); F.to(t); const a = base(F.extra(T.u, T.n, t, dist, go), dist, go, t, still), q = F.now(t, a.N), ax = dist * len, e = still ? 0 : q.meet, eye = shot(t, e, side, ax, q.at.x); gap = () => F.gap(q, a.N);
      c.dataset.meet = q.meet.toFixed(2); c.dataset.way = side; c.dataset.temper = F.temper; c.dataset.touch = q.touch.toFixed(2); c.dataset.lid = lidOf(body, BODIES[body.id] || swimOf(body)!, a.N).toFixed(2); c.dataset.hand = q.at.x.toFixed(2) + ',' + q.at.z.toFixed(2); c.dataset.go = go.toFixed(2);
      const X = X0 + ax; return { land: scene, eye, t, now: still, mid: [X + (span[0] + span[1]) / 2 * (1 - e) + q.at.x * e, 0.8, 0], reach: mix(Math.max(7, (span[1] - span[0]) * 0.75 + 2), Math.max(6, Math.min(14, len)), e), who: [{ a, x: X, z: 0, h: 0, len }, { a: { s: { ...kid, len: L }, N: q.N, V: a.V, S: 100 }, x: X + q.at.x, z: q.at.z, y: q.at.y || undefined, h: q.at.h, len: L }] }; };
    /** until the land has come: its sky */
    const sky = () => { const A = COUNTRIES[scene].air, q = g.createLinearGradient(0, 0, 0, c.height); q.addColorStop(0, A.sky[0]); q.addColorStop(0.55, A.sky[1]); q.addColorStop(0.7, A.fog); q.addColorStop(1, COUNTRIES[scene].green); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); };
    const paint = (now: number) => { if (!w) return; const S = both(now); if (!S || !G.has(scene)) { if (!done) sky(); return; } if (!still && was && now - was < 400) keepUp(now - was); was = now; const k = still ? 1 : fine, W = Math.round(w * dpr * k), H = Math.round(h * dpr * k), all = G.draw(S, W, H, k < 0.8); g.drawImage(G.cv, 0, 0, W, H, 0, 0, c.width, c.height); if (all) { done = true; c.dataset.solid = 'true'; c.dataset.drawn = 'true'; c.dataset.stage = 'true'; } };
    const me: One = { still, awake: () => !!w && seen && !(still && done), due: now => { if (!me.awake()) return false; const f = Math.floor(now * 30 / 1000); if (f === last) return false; last = f; return true; }, ask: () => { throw Error('paints its own'); }, show: () => {}, asks: () => [], shows: (_, now) => paint(now) };
    // for the checks and for films: go to `t` seconds of the visit, living the four before it; and how the two of them stand there, unpainted (how far the hand is from the skin it goes to, metres)
    const go2 = (t: number) => { if (!F.ready()) { sculptIt(body.id, 3); return false; } const n = performance.now(); for (let i = 40; i >= 0; i--) { const q = Math.max(0, t - i * 0.1); now0 = n / 1000; t0 = now0 - q; if (i === 40) F.to(q, true); last = 0; both(n); } last = -1; return true; };
    Object.assign(c, { visit: (t: number) => { const ok = go2(t); wake(); return ok; }, meets: (t: number) => go2(t) ? { gap: gap(), touch: +c.dataset.touch!, way: c.dataset.way, lid: +c.dataset.lid!, land: scene, temper: F.temper } : null });
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); last = -1; done = false; sky(); wake(); };
    const leave = join(me), ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); ro.observe(c); io.observe(c); let off = false; const gone = onLand(() => { last = -1; done = false; wake(); }); G.has(scene); if (!packsIn()) loadPacks().then(ok => { if (ok && !off) size(); }); size();
    return () => { off = true; leave(); gone(); ro.disconnect(); io.disconnect(); }; }, [s, body, scene, cm]);
  return <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} role="img" aria-label={label} />;
}
