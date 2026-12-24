// The visit in a real land (Evan, 24 Dec 2026: “Think Death Stranding level landscape character”; “misty dense jungle, saturated with color and moisture”; “or dry, gritty red, muted”). An animal goes its way, and whoever the
// reader chose goes along: up to three children and a dog (party.ts). What there is to paint, and from where, is outing.ts; this puts it on the page: one land, one light, one wind (engine/stage.ts). It holds still for
// people who ask for less motion.
import { useEffect, useRef } from 'react';
import type { Sheet } from './draw';
import { sheetOf } from './Creature';
import { loadPacks, packsIn } from '../textures/packs';
import { solidOf, unseen } from './crowd';
import { run, sharp, wake } from '../engine/pace';
import { ask as sculptIt } from './body/paint';
import { onLand, onPage, stage, type Scene } from '../engine/stage';
import { COUNTRIES } from '../land/world';
import { Outing } from './outing';
import { boatOf } from './boat';
import { onWalkers, walkers } from './walkers';

const touches = matchMedia('(pointer: coarse)').matches;
/** `name`: what the line under the picture calls it */
export function Stroll({ id, scene, label, className, name, fail }: { id: string; scene: string; label: string; className?: string; name?: string; /** the stage cannot paint here after all */ fail: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), s = sheetOf(id)!, body = solidOf(s) as Sheet;
  useEffect(() => { const c = cv.current, G = stage(); if (!c || !G) return; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, wet = !!COUNTRIES[scene].under, rest = still ? 36 : 0;
    const out = () => new Outing(s, scene, walkers(), still, wet, (x, z) => G.at(scene, x, z), boatOf); let O = out(), next: Outing | null = null, last = -1, seen = true, w = 0, h = 0, dpr = 1, t0 = NaN, now0 = 0, done = false, gap = () => 9, shown: Scene | null = null, wanted = false, said = '';
    /** who is where at this moment, and from where we see them; null until they all have bodies */
    const both = (now: number): Scene | null => { if (isNaN(t0)) t0 = now / 1000; if (last < 0 || now / 1000 - now0 > 3) t0 += Math.max(0, now / 1000 - now0 - 0.03) * (now0 ? 1 : 0); now0 = now / 1000; if (!O.ready()) { sculptIt(body.id, 3); return null; } const t = still ? rest : now / 1000 - t0;
      // (somebody else was chosen: they come in when they are ready, at the very moment the others were at. Until then the picture stays as it was)
      if (next && next.ready() && next.live(t, 5)) { O = next; next = null; }
      const q = O.at(t, w / h)!, P = O.P, d = c.dataset, set = (k: string, v: string) => { if (d[k] !== v) d[k] = v; }, lead = q.q.all.find(o => o.id === P.lead)!; gap = () => q.q.gap; set('meet', q.q.meet.toFixed(2)); set('way', q.q.way); set('temper', P.temper); set('touch', q.q.touch.toFixed(2)); set('lid', q.lid.toFixed(2)); set('hand', lead.x.toFixed(2) + ',' + lead.z.toFixed(2)); set('go', q.go.toFixed(2)); set('party', P.cast.map(m => m.id).join(' ')); set('scene', q.q.scene);
      const line = P.caption(t, name); if (line !== said) d.caption = said = line; return q.S; };
    /** until the land has come: its sky */
    { const A = COUNTRIES[scene].air; c.style.background = `linear-gradient(${A.sky[0]}, ${A.sky[1]} 55%, ${A.fog} 70%, ${COUNTRIES[scene].green})`; }
    const broken = () => { if (!G.broken) return false; fail(); return true; };
    // (the stage's own canvas lies over this one, so that nothing is copied from one to the other in a frame. This one keeps the names, the marks and the sky behind; the picture is copied into it only when somebody reads it: `held`)
    const at = () => { const k = still ? Math.min(2, dpr) : Math.min(1.5, dpr) * sharp(); return [Math.round(w * k), Math.round(h * k)]; }, held = () => { if (!shown || !w) return; const [W, H] = at(); G.draw({ ...shown, now: still }, W, H); if (G.painted) g.drawImage(G.cv, 0, 0, W, H, 0, 0, c.width, c.height); };
    const paint = (now: number) => { if (!w || broken()) return; const S = both(now), [W, H] = at(), slow = !still && sharp() < 0.7; if (!S) { G.has(scene); G.ready(); return; } let all = G.draw(S, W, H, slow); if (!G.painted) return;
      if (still) { if (!all || !G.settled) return; all = G.draw({ ...S, now: true }, W, H); }   /* (one that holds still is shown when all of it is there, and painted once, exactly) */ G.seen(); shown = S; if (wanted || still) { wanted = false; g.drawImage(G.cv, 0, 0, W, H, 0, 0, c.width, c.height); }
      if (all) { done = true; c.dataset.solid = 'true'; c.dataset.drawn = 'true'; c.dataset.stage = 'true'; c.dataset.shown = S.t.toFixed(2); const B = S.who[1 + O.P.cast.findIndex(m => m.id === O.P.lead)], y = B.y ?? G.at(scene, B.x, B.z), a = onPage(S.eye, W / H, [B.x, y, B.z]), z = onPage(S.eye, W / H, [B.x, y + B.len, B.z]); c.dataset.kid = a && z ? [a[0], z[1], a[1]].map(v => v.toFixed(3)).join(' ') : ''; } };
    // for the checks and for films: go to `t` seconds of the visit, living what leads up to it; how the child and the animal stand there, unpainted (how far the hand is from the skin it goes to, metres); and everybody, with what is wrong
    const go2 = (t: number) => { if (!O.ready()) { sculptIt(body.id, 3); return false; } if (next?.ready()) { O = next; next = null; } const n = performance.now(); now0 = n / 1000; t0 = now0 - t; last = 0; both(n); last = -1; wanted = true; return true; };
    Object.assign(c, { visit: (t: number) => { const ok = go2(t); wake(); return ok; }, meets: (t: number) => go2(t) ? { gap: gap(), touch: +c.dataset.touch!, way: c.dataset.way, lid: +c.dataset.lid!, land: scene, temper: O.P.temper } : null, party: (t: number) => { if (!go2(t)) return null; for (let i = 4; i > 0; i--) O.at(t - i / 60, 1)!.faults(); const q = O.at(t, w / h || 1)!, f = q.faults(); return { all: O.P.members(), scene: q.q.scene, joined: f.gap, near: f.near, little: f.little, slide: f.slide, skin: f.skin }; },
      getContext: (k: string) => { if (k === '2d') held(); return k === '2d' ? g : null; }, toDataURL: () => { held(); return HTMLCanvasElement.prototype.toDataURL.call(c); } });
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); last = -1; done = false; wake(); };
    const leave = run({ part: 'main', fps: touches ? 30 : 60, awake: () => !!w && seen && !(still && done && !next), get alone() { return sharp() < 0.7 && !unseen(); }, paint: now => { last = 0; paint(now); } }), ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); ro.observe(c); io.observe(c); let off = false; const gone = onLand(() => { last = -1; done = false; wake(); }); G.has(scene); G.show(c); if (!packsIn()) loadPacks().then(ok => { if (ok && !off) size(); }); size();
    const swapped = onWalkers(() => { next = out(); done = false; wake(); }); return () => { off = true; swapped(); leave(); G.leave(c); gone(); ro.disconnect(); io.disconnect(); }; }, [s, body, scene, name]);
  return <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} role="img" aria-label={label} />;
}
