// The visit in a real land (Evan, 24 Dec 2026: “Think Death Stranding level landscape character”; “misty dense jungle, saturated with color and moisture”; “or dry, gritty red, muted”). An animal goes its way, and whoever the
// reader chose goes along: up to three children and a dog (party.ts). What there is to paint, and from where, is outing.ts; this puts it on the page: one land, one light, one wind (engine/stage.ts). It holds still for
// people who ask for less motion.
// Its first moment is kept as a small picture (public/meet, made by app/scripts/meet.cjs from this same code), so that the animal is there almost as soon as its name; the living land takes over from it at that moment.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { Sheet } from './draw';
import { castSheet as sheetOf } from './who';
import { loadPacks, packsIn } from '../textures/packs';
import { leads, solidOf } from './crowd';
import { run, wake } from '../engine/pace';
import { afresh, eased, grain, lean, weary } from '../engine/ease';
import { ask as sculptIt, expectKin, wholly } from './body/paint';
import { onLand, onPage, renewed, stage, stages, type Scene } from '../engine/stage';
import { COUNTRIES } from '../land/world';
import { Outing } from './outing';
import { boatOf } from './boat';
import { habitOf } from './habits';
import { onWalkers, usual, walkers } from './walkers';
import { listening, type Bark } from './barks';

/** how much of the picture's lower edge stays free, pixels: every foot and every paw stands above it (outing.ts, `room`), so that no toe touches the frame. Nothing lies on it: the buttons stand under the picture (styles.css, .fam-strip) */
const EDGE = 8;
const FPS = matchMedia('(pointer: coarse)').matches ? 30 : 60;
/** `name`: what the line under the picture calls it */
export function Stroll({ id, scene, label, className, name, fail }: { id: string; scene: string; label: string; className?: string; name?: string; /** the stage cannot paint here after all */ fail: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), s = sheetOf(id)!, body = solidOf(s) as Sheet, nth = useSyncExternalStore(renewed, stages);   // (nth: the stage was taken away and there is another: begin again)
  useEffect(() => { expectKin(); /* (the painter knows the children and the dogs from its first line) */ const c = cv.current, G = stage(); if (!c) return; if (!G) { fail(); return; } if (nth) { delete c.dataset.drawn; delete c.dataset.shown; } const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, wet = !!COUNTRIES[scene].under, rest = still ? 36 : 0;
    const out = () => new Outing(s, scene, walkers(), still, wet, (x, z) => G.at(scene, x, z), boatOf); let O = out(), next: Outing | null = null, last = -1, seen = true, w = 0, h = 0, dpr = 1, t0 = NaN, now0 = 0, done = false, gap = () => 9, shown: Scene | null = null, wanted = false, said = '', sent = false, heard = 0;
    /** who is where at this moment, and from where we see them; null until they all have bodies */
    const both = (now: number): Scene | null => { if (isNaN(t0) || !shown && !sent) t0 = now / 1000; if (last < 0 || now / 1000 - now0 > 3) t0 += Math.max(0, now / 1000 - now0 - 0.03) * (now0 ? 1 : 0); now0 = now / 1000; if (!O.ready()) { sculptIt(body.id, 3); return null; } const t = still ? rest : now / 1000 - t0;
      // (somebody else was chosen: they come in when they are ready, at the very moment the others were at. Until then the picture stays as it was: one that holds still is not painted again while they get ready, which on a slow device was a second at a time, eight times over)
      if (next) next.frame = O.frame; if (next && next.ready() && next.live(t, 5)) { O = next; next = null; done = false; }
      const q = O.at(t, w / h, EDGE / h)!, P = O.P, d = c.dataset, set = (k: string, v: string) => { if (d[k] !== v) d[k] = v; }, lead = q.q.all.find(o => o.id === P.lead)!; gap = () => q.q.gap; set('meet', q.q.meet.toFixed(2)); set('way', q.q.way); set('temper', P.temper); set('habit', habitOf(id) ? 'own' : 'none'); set('touch', q.q.touch.toFixed(2)); set('lid', q.lid.toFixed(2)); set('hand', lead.x.toFixed(2) + ',' + lead.z.toFixed(2)); set('go', q.go.toFixed(2)); set('party', P.cast.map(m => m.id).join(' ')); set('scene', q.q.scene);
      const line = P.caption(t, name); if (line !== said) d.caption = said = line;
      for (const b of P.barks(heard, t, listening())) { const a = onPage(q.S.eye, w / h, [q.S.who[0].x + b.x, 0.3, 0]); c.dispatchEvent(new CustomEvent<Bark>('bark', { bubbles: true, detail: { dog: b.dog, side: a ? a[0] * 2 - 1 : 0 } })); } heard = t; return q.S; };
    /** until the land has come: its sky */
    { const A = COUNTRIES[scene].air; c.style.background = `linear-gradient(${A.sky[0]}, ${A.sky[1]} 55%, ${A.fog} 70%, ${COUNTRIES[scene].green})`; }
    const broken = () => { if (!G.broken) return false; fail(); return true; };
    // (the stage's own canvas lies over this one, so that nothing is copied from one to the other in a frame. This one keeps the names, the marks and the sky behind; the picture is copied into it only when somebody reads it: `held`)
    const ready = leads(), at = () => { const k = still ? Math.min(2, dpr) : grain(dpr); return [Math.round(w * k), Math.round(h * k)]; }, held = () => { if (!shown || !w) return; const [W, H] = at(); G.draw({ ...shown, now: still }, W, H); if (G.painted) g.drawImage(G.cv, 0, 0, W, H, 0, 0, c.width, c.height); };
    const paint = (now: number) => { if (!w || broken()) return; const S = both(now), [W, H] = at(), slow = !still && weary(); if (still && done && next) return; if (!S) { G.has(scene); G.ready(false, scene, slow); return; } let all = G.draw(S, W, H, slow, !still && lean()); if (!G.painted) return;
      if (still) { if (!all || !G.settled) return; all = G.draw({ ...S, now: true }, W, H); }   /* (one that holds still is shown when all of it is there, and painted once, exactly) */ G.seen(); if (!shown) c.dataset.still = 'false'; shown = S; if (!still) eased(now, 1000 / FPS); if (wanted || still) { wanted = false; g.drawImage(G.cv, 0, 0, W, H, 0, 0, c.width, c.height); }
      if (all) { done = true; ready(); c.dataset.solid = 'true'; c.dataset.drawn = 'true'; c.dataset.stage = 'true'; c.dataset.shown = S.t.toFixed(2); const B = S.who[1 + O.P.cast.findIndex(m => m.id === O.P.lead)], y = B.y ?? G.at(scene, B.x, B.z), a = onPage(S.eye, W / H, [B.x, y, B.z]), z = onPage(S.eye, W / H, [B.x, y + B.len, B.z]); c.dataset.kid = a && z ? [a[0], z[1], a[1]].map(v => v.toFixed(3)).join(' ') : ''; /* (where the neck, the waist, the hem and the ankles are on the page: seen from above they do not lie at the same shares of the height as on the child) */ c.dataset.worn = [0.16, 0.5, 0.68, 0.88].map(f => (onPage(S.eye, W / H, [B.x, y + B.len * (1 - f), B.z])?.[1] ?? 0).toFixed(3)).join(' '); } };
    // for the checks and for films: go to `t` seconds of the visit, living what leads up to it; how the child and the animal stand there, unpainted (how far the hand is from the skin it goes to, metres); and everybody, with what is wrong
    const go2 = (t: number) => { sent = true; if (!O.ready()) { sculptIt(body.id, 3); return false; } if (next?.ready()) { O = next; next = null; done = false; } const n = performance.now(); now0 = n / 1000; t0 = now0 - t; last = 0; both(n); last = -1; wanted = true; return true; };
    Object.assign(c, { /** its first moment as a picture to keep, `W` wide (app/scripts/meet.cjs) */ keep: (W: number) => { if (!G.settled || !shown || !wholly() || !go2(0)) return null; const S = both(performance.now()), H = Math.round(W * h / w); if (!S) return null; G.draw({ ...S, now: true }, W, H); if (!G.painted) return null; const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d')!.drawImage(G.cv, 0, 0); return k.toDataURL('image/webp', 0.74); },
      visit: (t: number) => { const ok = go2(t); wake(); return ok; }, meets: (t: number) => go2(t) ? { gap: gap(), touch: +c.dataset.touch!, way: c.dataset.way, lid: +c.dataset.lid!, land: scene, temper: O.P.temper } : null, party: (t: number) => { if (!go2(t)) return null; for (let i = 4; i > 0; i--) O.at(t - i / 60, w / h || 1)!.faults(); const q = O.at(t, w / h || 1)!, f = q.faults(); return { all: O.P.members(), scene: q.q.scene, joined: f.gap, near: f.near, little: f.little, slide: f.slide, skin: f.skin }; },
      /** where every shoe and every paw is on the page at that moment, shares of the picture from its top left */ feet: (t: number) => { if (!go2(t)) return null; const S = O.at(t, w / h)!.S, X = S.who[0].x; return O.P.soles().map(([id, L]) => [id, L.map(v => onPage(S.eye, w / h, [X + v[0], v[1] + G.at(scene, X + v[0], v[2]), v[2]]))]); },
      getContext: (k: string) => { if (k === '2d') held(); return k === '2d' ? g : null; }, toDataURL: () => { held(); return HTMLCanvasElement.prototype.toDataURL.call(c); } });
    let first: (() => void) | null = null;   // (its kept picture, painted again when the canvas is given another size, which wipes it; and only a new size does)
    const size = () => { const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; w = W; h = H; dpr = Math.min(2, devicePixelRatio || 1); const X = Math.round(w * dpr), Y = Math.round(h * dpr); if (c.width !== X || c.height !== Y) { c.width = X; c.height = Y; first?.(); } last = -1; done = false; wake(); };
    const leave = run({ part: 'main', fps: FPS, awake: () => !!w && seen && !(still && done && !next), paint: now => { last = 0; paint(now); } }), ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); ro.observe(c); io.observe(c); let off = false; const gone = onLand(() => { last = -1; done = false; wake(); }); G.has(scene); G.show(c); afresh(); G.expect([body]); G.ready(false, scene, !still && weary()); if (!still && usual(walkers())) { const I = new Image(); I.src = import.meta.env.BASE_URL + 'meet/' + id + '.webp'; I.decode().then(() => { first = () => { if (off || shown) return; const k = Math.max(c.width / I.width, c.height / I.height), W = I.width * k, H = I.height * k; g.drawImage(I, (c.width - W) / 2, (c.height - H) / 2, W, H); c.dataset.still = 'true'; }; first(); }, () => { /* its sky is there */ }); } if (!packsIn()) loadPacks().then(ok => { if (ok && !off) size(); }); size();
    // (a name is only said, never seen: while one is being typed nobody is drawn again, and the line under the picture has it at once)
    const seenAs = () => JSON.stringify(walkers(), (k, v) => k === 'name' ? undefined : v); let as1 = seenAs(); const swapped = onWalkers(() => { const n = seenAs(); if (n === as1) { for (const q of [O, next]) if (q) q.P.renamed(walkers()); if (still && O.ready() && shown) c.dataset.caption = said = O.P.caption(rest, name); return; } as1 = n; next = out(); wake(); }); return () => { off = true; swapped(); ready(); leave(); G.leave(c); gone(); ro.disconnect(); io.disconnect(); }; }, [s, body, scene, name, nth]);
  return <canvas ref={cv} className={'creature ' + (className || '')} data-id={id} role="img" aria-label={label} />;
}
