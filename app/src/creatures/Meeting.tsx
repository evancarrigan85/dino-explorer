// The large picture at the head of a family's page: one animal on its own ground, going along with a child beside it (friend.ts). When they stop to meet, the picture closes in on the two of them, and
// draws back as they walk on, so that how big the animal is and what the child does can both be seen. It holds still for people who ask for less motion: the child with a hand on its side.
import { useEffect, useRef, useState } from 'react';
import { castSheet } from './index';
import { Creature } from './Creature';
import { castSheet as sheetOf } from './who';
import { country } from './backdrop';
import { loadPacks, packsIn } from '../textures/packs';
import { askFor, extent, hash, join, moverFor, nest, solidOf, type One } from './crowd';
import { wake } from '../engine/pace';
import { Friend } from './friend';
import { BODIES } from './body/plans';
import { swimOf } from './body/swim';
import { COUNTRIES } from '../land/world';
import { stage } from '../engine/stage';
import { Stroll } from './Stroll';
import { ask as sculptIt, expectKin, lidOf, type Ask, type Spot } from './body/paint';
export { HearThem } from './HearThem';
/** the way in to the visit one plays oneself: a small piece that comes after this one */
export const door = () => import('../play/Door').then(m => m.Door), found = () => import('../play/Found').then(m => m.Found);

const mixed = (a: number, b: number, u: number) => a + (b - a) * u;
/** in a real land where there is one and the device can paint it (Stroll.tsx); on the plain painted country otherwise, and in the sea */
export function Meeting(o: { id: string; scene: string; label: string; className?: string; cm: number; /** what the line under the picture calls it */ name?: string }) { const s = sheetOf(o.id), [flat, setFlat] = useState(false); return s && !flat && COUNTRIES[o.scene] && stage() && solidOf(s) ? <Stroll {...o} fail={() => setFlat(true)} /> : <Before {...o} />; }
function Before({ id, scene, label, className, cm }: { id: string; scene: string; label: string; className?: string; cm: number }) {
  const cv = useRef<HTMLCanvasElement>(null), s = sheetOf(id), body = s && solidOf(s);
  useEffect(() => { const c = cv.current; if (!c || !s || !body) return; expectKin(); const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, seed = hash(s.id.length, s.id.charCodeAt(0), s.id.charCodeAt(s.id.length - 1)) * 40, m = moverFor(body, seed), wet = scene === 'sea', kid = castSheet(wet ? 'kid-swims' : 'kid')!, L = Math.max(1, Math.min(1.5, cm / 100)), len = s.len, rest = still ? 36 : 0;
    const base = (e: Partial<Ask['N']>, dist: number, go: number, t: number, held: boolean, S = 100): Ask => { const a = askFor(s, body, { t, S, still: held, go, dist, u: -1, n: 0, seed, m: held ? null : m, sits: s.nest ? 1 - Math.min(1, go * 2.5) : 0, scene: true }); return { ...a, N: { ...a.N, ...e } }; };
    // (a very dark coat gets a little more light, or its eye and feathers are lost at a phone's size)
    const dark = Math.max(...[1, 3, 5].map(i => parseInt(s.tone.slice(i, i + 2), 16))), dim = dark < 80 ? 1.75 : 0;
    const F = new Friend(s, body, L, kid, (e, d, go, t) => base(e, d, go, t, true).N, still);
    let gap = () => 9, last = -1, seen = true, w = 0, h = 0, dpr = 1, back: ReturnType<typeof country> | null = null, t0 = NaN, done = false, fit: { l: number; r: number; up: number; low: number } | null = null, now0 = 0, frame: { X: number; Y: number; K: number; z: number; dist: number; kid: { X: number; Y: number }; behind: boolean; ox: number } | null = null;
    // the whole of the two of them, side by side: px a metre, and where the ground under its hips is
    const wide = () => { const P = F.plan!, f = fit!, [a, b, up] = P.seen, l = Math.min(f.l * len, a), r = Math.max(f.r * len, b), low = body.plan === 'coils' ? f.low * len : 0, tall = wet ? 0 : Math.max(f.up * len, up), K = wet ? Math.min(w * 0.9 / (r - l), h * 0.62 / Math.max((f.up - f.low) * len, L)) : Math.min(w * 0.9 / (r - l), h * 0.74 / (tall - Math.min(0, low))); return { K, X: (w - (r + l) * K) / 2, Y: wet ? h * 0.5 + (f.up + f.low) * len * K / 2 : h * 0.9 + (body.plan === 'coils' ? Math.min(0, low) * K * 0.5 : 0) }; };
    const both = (now: number): Ask[] => { if (isNaN(t0)) t0 = now / 1000; if (last < 0 || now / 1000 - now0 > 3) t0 += Math.max(0, now / 1000 - now0 - 0.03) * (now0 ? 1 : 0); now0 = now / 1000; const t = still ? rest : now / 1000 - t0, T = F.time(t), dist = T.walked * F.speed / len, ready = F.ready(); if (ready && !fit) fit = extent(base({}, dist, still ? 0 : T.go, t, still, 160)); if (!ready || !fit) return [base({}, dist, still ? 0 : T.go, t, still, 160)];
      F.to(t); const W = wide(), side = F.way(T.n), a = base(F.extra(T.u, T.n, t, dist, still ? 0 : T.go), dist, still ? 0 : T.go, t, still, W.K * len);
      const q = F.now(t, a.N); gap = () => F.gap(q, a.N); const V = a.V, ch = Math.cos(V.h), sh = Math.sin(V.h), place = (x: number, y: number, z: number, K: number): [number, number] => [(x * ch - z * sh) * K, ((x * sh + z * ch) * V.flat - y * V.up) * K];
      // how near we are looking from: near enough that the child fills a good half of the picture's height
      const C = F.focus(side), most = Math.max(1, Math.min(h * (wet ? 0.6 : 0.62) / (L * W.K), w * 0.94 / ((C.to - C.from) * W.K))), e = still ? 0 : q.meet, z = Math.pow(most, e), K = W.K * z, [fx, fy] = place((C.from + C.to) / 2, wet ? C.y : 0, C.z, W.K), bx = W.X + fx, by = W.Y + fy, X = mixed(bx, w / 2, e) - (bx - W.X) * z, Y = mixed(by, wet ? h * 0.5 : h * 0.94, e) - (by - W.Y) * z, [kx, ky] = place(q.at.x, q.at.y, q.at.z, K);
      const view = (x: number, y: number): [number, number, number, number] => [-x - 24, -y - 24, w - x + 24, h - y + 24], P = F.plan!;
      frame = { X, Y, K, z, dist, kid: { X: X + kx, Y: Y + ky }, behind: q.at.x * sh + q.at.z * ch < (P.zs < 0 ? 0.05 : -0.12) + (side === 'face' && T.u > 0 ? q.at.x * sh - 0.2 : 0), ox: bx }; c.dataset.meet = q.meet.toFixed(2); c.dataset.way = side; c.dataset.temper = F.temper; c.dataset.touch = q.touch.toFixed(2); c.dataset.lid = lidOf(body, BODIES[body.id] || swimOf(body)!, a.N).toFixed(2); c.dataset.hand = String(q.at.x.toFixed(2)) + ',' + q.at.z.toFixed(2);
      return [{ ...a, ...(dim ? { lit: dim } : {}), S: K * len, view: view(X, Y), ink: K * len < 160 ? 0.6 : 0.8 }, { s: { ...kid, len: L }, N: q.N, V: { ...V, h: V.h + q.at.h }, S: K * L, brush: 0.18, lit: 1.12, ink: K * L < 60 ? 0.6 : 0.8, view: view(X + kx, Y + ky) }]; };
    const bg = (gone: number) => { const px = gone + seed * 31;   /* (each has its own stretch of the country) */ g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!back) return; const f = frame; if (!f || f.z < 1.002) { back(g, px); return; } const W = wide(), zb = Math.min(2.3, Math.pow(f.z, 0.55)), y0 = W.Y, y1 = wet ? h * 0.5 : Math.max(f.Y, h * (1 - 0.1 * zb)), x1 = f.X + (f.ox - W.X) * f.z; back(g, px, { z: zb, ox: x1 - f.ox * zb, oy: y1 - y0 * zb }); };
    let go = 0; const me: One & { asks: (now: number) => Ask[]; shows: (q: (Spot | null)[], now: number) => void } = { still, awake: () => !!w && seen && !(still && done), due: now => { if (!me.awake()) return false; const f = Math.floor(now * 30 / 1000); if (f === last) return false; last = f; return true; }, ask: () => { throw Error('asks for two'); }, show: () => {},
      asks: now => { const A = both(now); go = still ? 0 : F.time(Math.max(0, now / 1000 - t0)).go; return A; },
      shows: ([q, k]) => { if (!q) { if (!fit) bg(0); return; } if (!F.plan) { sculptIt(body.id, 3); return; } if (!k || !frame) return; done = true; const f = frame; bg(f.dist * len * wide().K); const put = ([a, b, e, i, X, Y, G, H]: number[], x: number, y: number, from: HTMLCanvasElement) => { if (e) g.drawImage(from, a, b, e, i, x + X, y + Y, G, H); }, S = f.K * len, ne = s.nest ? nestAt(f.dist) : 9, eggs = Math.abs(ne) < 4;
        if (!wet) { g.globalAlpha = 0.34; put(q.shade, f.X, f.Y, q.cv); put(k.shade, f.kid.X, f.kid.Y, k.cv); g.globalAlpha = 1; } if (f.behind) put(k.body, f.kid.X, f.kid.Y, k.cv); if (eggs) nest(g, f.X + ne * S, f.Y, S, false); put(q.body, f.X, f.Y, q.cv); if (eggs) nest(g, f.X + ne * S, f.Y, S, true); if (!f.behind) put(k.body, f.kid.X, f.kid.Y, k.cv);
        c.dataset.go = go.toFixed(2); c.dataset.solid = 'true'; c.dataset.drawn = 'true'; } };
    // (she sits at each stop: how far off the nearest nest is, in her own lengths)
    const nestAt = (dist: number) => { const one = F.each * F.speed / len, n = Math.round(dist / one); return n * one - dist; };
    // for the checks and for films: go to `t` seconds of the visit, living the four before it; and how the two of them stand there, unpainted (how far the hand is from the skin it goes to, metres; how far out it is held)
    const go2 = (t: number) => { if (!F.plan || !fit) return false; const n = performance.now(); for (let i = 40; i >= 0; i--) { const q = Math.max(0, t - i * 0.1); now0 = n / 1000; t0 = now0 - q; if (i === 40) F.to(q, true); last = 0; both(n); } last = -1; return true; };
    Object.assign(c, { visit: (t: number) => { const ok = go2(t); wake(); return ok; }, meets: (t: number) => go2(t) ? { gap: gap(), touch: +c.dataset.touch!, way: c.dataset.way, lid: +c.dataset.lid!, land: scene, temper: F.temper } : null });
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); back = country(scene, w, h, dpr); last = -1; done = false; frame = null; bg(0); wake(); };
    const leave = join(me), ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); ro.observe(c); io.observe(c); let off = false; if (!packsIn()) loadPacks().then(ok => { if (ok && !off) size(); }); size();
    return () => { off = true; leave(); ro.disconnect(); io.disconnect(); }; }, [s, body, scene, cm]);
  if (!s || !body) return <Creature id={id} scene={scene} label={label} className={className} />;
  return <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} role="img" aria-label={label} />;
}
