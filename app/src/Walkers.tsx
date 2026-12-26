// Who's coming? (docs/PARTY.md; Evan, 24 Dec 2026: “The kid should be able to be a boy or a girl too”; a dog can come along, and a little one, “so all three can walk and interact”.) One quiet button on the
// large picture of a family's page, with the heads of everybody who walks along; a small sheet to bring them or leave them at home, and to say how each child looks and what each is called.
// What is chosen is kept on this device only (creatures/walkers.ts). The heads are the walkers' own bodies, drawn in code, and nothing here is anybody real.
// It belongs to the page's first piece, so nothing here may bring what sculpts or paints (docs/SMOOTH.md).
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { piece } from './pieces';
import type { Sheet } from './creatures/draw';
import { castSheet } from './creatures/who';
import { alive, Creature, lively, room } from './creatures/Creature';
import { kidSheet, seaside } from './creatures/look';
import { DOGS, DOG_TALL, KIDS, TALL, linked, linkOf, onWalkers, setWalkers, unlinked, usualLook, walkers, type DogId, type KidId, type Walkers as Party } from './creatures/walkers';

type Who = KidId | DogId;
export const useWalkers = () => useSyncExternalStore(onWalkers, walkers);
const isDog = (w: Who): w is DogId => w === 'stuart' || w === 'declan';
/** each of them in a few words: on the sheet, and in the middle of a sentence */
const SHORT: Record<Who, string> = { big: 'Big one', middle: 'Middle one', little: 'Little one', stuart: 'Stuart', declan: 'Declan' };
export const PLAIN: Record<Who, string> = { big: 'the big one', middle: 'the middle one', little: 'the little one', stuart: 'Stuart', declan: 'Declan' };
const KIND: Record<DogId, string> = { stuart: 'a red miniature pinscher', declan: 'a Brittany' };
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export type Part = 'Face' | 'Hair' | 'Outside' | 'Hat';
export const called = (w: Party, k: Who) => (!isDog(k) && w.looks[k].name) || PLAIN[k];
const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const coming = (w: Party): Who[] => [...w.kids, ...(w.dog ? [w.dog] : [])];
/** for a screen reader: who walks beside the animal */
export const companyOf = (w: Party) => list(coming(w).map(k => isDog(k) ? k === 'stuart' ? 'Stuart, ' + KIND.stuart : 'Declan, ' + KIND.declan : called(w, k)));
/** the page's own word that nobody here is real, whoever comes */
export const pretend = (w: Party) => w.dog ? (w.kids.length > 1 ? 'The children' : 'The child') + ' and the dog who walk along are make-believe, and are here' : w.kids.length > 1 ? 'The children who walk along are make-believe, and are here' : 'The child who walks along is make-believe, and is here';

// ── how they are drawn ──
const dogSheet = (d: DogId): Sheet => castSheet(d)!;
const sheetFor = (w: Party, k: Who, wet = false): Sheet => isDog(k) ? dogSheet(k) : kidSheet(k, w.looks[k], wet);
/** in the sea they wear what they wear there, and the little one, who does not swim, has left the hat and the jacket on the shore as well (docs/PARTY.md) */
const atSea = (w: Party, k: KidId): Sheet => kidSheet(k, seaside(w.looks[k]), k !== 'little');
/** a head in a round window: the walker's own body, near (creatures/heads.ts). Its place is here from the first; the head comes with what makes the page live */
function Head({ s, who, px }: { s: Sheet; who: Who; px: number }) { const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = cv.current, A = lively(); if (!c) return; if (A) return A.headOf(c, s, who, px); let on = true, stop = () => {}; alive().then(m => { if (on) stop = m.headOf(c, s, who, px); }, () => { /* (the page says so) */ }); return () => { on = false; stop(); }; }, [s, who, px]);
  return <canvas ref={cv} className="wk-head" style={{ width: px, height: px }} data-who={who} aria-hidden="true" />; }

/** the walkers at the head of the family's line, each at its own true height (in the looks they begin with, each has a small picture kept as a file, like the animals beside them: app/scripts/meet.cjs). `own`: the reader's own height, where they gave one: then they stand there too */
export function LineUp({ ppm, wet, own }: { ppm: number; wet: boolean; own: number | null }) { const w = useWalkers();
  const one = (key: string, s: Sheet, len: number, b: string, small: string, kept?: string) => { const k = len / s.len, r = room(s, ppm * k); return <li key={key} data-walker={key} className="fam-me" style={{ width: Math.max(48, b.length * 7.3 + 12, small.length * 6.2 + 10, r.w + 8) }}><span className="fam-stand" style={{ width: r.w * 1.3 + 12 }}><Creature id={kept || s.id} sheet={s} ppm={ppm * k} fps={15} rest /></span><b>{b}</b><small>{small}</small></li>; };
  return <>{own && one('you', castSheet(wet ? 'kid-swims' : 'kid')!, own, 'You', own.toFixed(1) + ' m')}
    {w.kids.map(k => { const tall = TALL[k]; return one(k, wet ? atSea(w, k) : sheetFor(w, k), tall, w.looks[k].name || SHORT[k], tall.toFixed(1) + ' m', usualLook(w, k) ? 'walker-' + k + (wet && k !== 'little' ? '-wet' : '') : 'own-' + k); })}
    {w.dog && (() => { const s = sheetFor(w, w.dog), up = DOG_TALL[w.dog]; return one(w.dog, s, s.len, SHORT[w.dog], up.toFixed(2) + ' m high'); })()}</>; }

// (what is chosen for one child, its pictures and its words: a piece of its own, fetched when a finger or the keyboard comes to the button, for most who read a family's page never open the sheet)
const Looks = piece(() => import('./WalkerLooks').then(m => m.Looks), <section className="wk-looks wait" aria-busy="true" />, <section className="wk-looks wait"><p>This part did not come through. <button type="button" className="link" onClick={() => location.reload()}>Try again</button></p></section>);

/** the button on the picture, and the sheet it opens */
export function WhosComing() { const w = useWalkers(), [open, setOpen] = useState(false), [on, setOn] = useState<KidId>('big'), [says, setSays] = useState(''), [part, setPart] = useState<Part>('Face'), [hand, setHand] = useState(''), btn = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), here = coming(w), shown = w.kids.includes(on) ? on : w.kids[0], id = useId();
  const shut = (back = true) => { setOpen(false); setSays(''); setHand(''); if (back) btn.current?.focus({ preventScroll: true }); };
  // (the page draws up until the whole picture stands clear above the sheet, so that a change is seen as it is made; and goes back to where it was after)
  useEffect(() => { const b = box.current, page = btn.current?.closest<HTMLElement>('.fam'), pic = btn.current?.closest('.fam-hero'); if (!open || !b || !page || !pic || b.offsetWidth < page.clientWidth) return; const was = page.scrollTop, to = Math.round(was + pic.getBoundingClientRect().bottom - b.offsetTop), behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' as const : 'smooth' as const; if (to <= was) return; page.scrollTo({ top: to, behavior }); return () => { if (Math.abs(page.scrollTop - to) < 60) page.scrollTo({ top: was, behavior }); }; }, [open]);
  useEffect(() => { if (!open) return; box.current?.focus({ preventScroll: true });
    // (Escape puts the sheet away before it leaves the page; the arrows belong to the colours while a finger or the keyboard is in the sheet, and to the animals outside it; a tap anywhere else puts it away)
    const key = (e: KeyboardEvent) => { const inside = !!box.current?.contains(e.target as Node); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } else if (inside && e.key.startsWith('Arrow')) e.stopPropagation(); }, tap = (e: PointerEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !btn.current?.contains(t)) shut(false); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', tap); return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', tap); }; }, [open]);
  const bring = (k: Who) => { const now = walkers(); if (isDog(k)) { const was = now.dog; setWalkers({ ...now, dog: k }); setSays((was && was !== k ? 'One dog at a time. ' + SHORT[was] + ' stays home. ' : '') + 'Here comes ' + SHORT[k] + ', ' + KIND[k] + '.'); return; } setWalkers({ ...now, kids: [...now.kids, k] }); setOn(k); setSays(cap(called(now, k)) + ' is coming too.'); };
  const leave = (k: Who) => { const now = walkers(); if (isDog(k)) { setWalkers({ ...now, dog: null }); setSays(SHORT[k] + ' stays home today.'); return; } const kids = now.kids.filter(q => q !== k); if (!kids.includes('big') && !kids.includes('middle')) { setSays(kids.length ? 'The little one needs somebody bigger to hold on to.' : 'Somebody has to go, to show us how big it is.'); return; } setWalkers({ ...now, kids }); setSays(cap(called(now, k)) + ' stays home today.'); };
  const ahead = () => { Looks.want().catch(() => { /* (the sheet says so) */ }); };
  // the address that holds them: copied, or, where a page may not do that, shown to be copied by hand
  const keep = async () => { const to = location.href.split('#')[0] + unlinked(location.hash) + '?walkers=' + linkOf(walkers()); try { await navigator.clipboard.writeText(to); setHand(''); setSays('Copied. The link holds who comes and how they look, but no names.'); } catch { setHand(to); setSays('Copy this link. It holds no names.'); } };
  return <><button ref={btn} type="button" className="wk-ask" tabIndex={open ? -1 : undefined} aria-haspopup="dialog" aria-expanded={open} aria-label={'Who’s coming? ' + cap(list(here.map(k => called(w, k)))) + '. Change'} onPointerEnter={ahead} onPointerDown={ahead} onFocus={ahead} onClick={() => open ? shut() : setOpen(true)}><span className="wk-few">{here.map(k => <Head key={k} s={sheetFor(w, k)} who={k} px={32} />)}</span>Who’s coming?</button>
    {open && <div ref={box} className="wk-sheet" role="dialog" aria-labelledby={id} tabIndex={-1}><header><h2 id={id}>Who’s coming?</h2><button type="button" className="wk-x wk-keep" onClick={() => void keep()}>Keep in a link</button><button type="button" className="wk-x" onClick={() => shut()}>Done</button></header>
      <ul className="wk-five">{[...KIDS, ...DOGS].map(k => { const yes = here.includes(k), name = isDog(k) ? SHORT[k] : w.looks[k].name || SHORT[k], how = !isDog(k) && yes; return <li key={k} className={(yes ? 'yes' : '') + (how && shown === k ? ' on' : '')}>
        <button type="button" className="wk-face" data-who={k} aria-pressed={how ? shown === k : undefined} aria-label={how ? 'How ' + called(w, k) + ' looks' : yes ? cap(called(w, k)) + ' is coming. Leave at home' : 'Bring ' + called(w, k)} onClick={() => how ? (setOn(k as KidId), setSays('')) : yes ? leave(k) : bring(k)}><Head s={sheetFor(w, k)} who={k} px={60} /><b>{name}</b></button>
        <label className="wk-yes"><input type="checkbox" checked={yes} data-who={k} aria-label={cap(called(w, k)) + ' is coming'} onChange={() => yes ? leave(k) : bring(k)} /><span aria-hidden="true">{yes ? 'Coming' : 'Bring'}</span></label></li>; })}</ul>
      <p className="wk-says" role="status">{says || 'Tap a child to choose how they look.'}</p>{hand && <input className="wk-name wk-hand" readOnly value={hand} aria-label="The link" onFocus={e => e.currentTarget.select()} />}
      <Looks key={shown} w={w} k={shown} part={part} setPart={p => { setPart(p); setSays(''); }} tell={setSays} /></div>}<Arriving /></>; }

/** somebody opened an address that holds walkers: they are shown, and nothing kept here changes until the reader says yes */
function Arriving() { const w = useWalkers(), [q, setQ] = useState<Party | null>(() => linked(location.hash)), id = useId(), box = useRef<HTMLDivElement>(null), same = !!q && linkOf(q) === linkOf(w);
  const done = (yes: boolean) => { if (q && yes) setWalkers(q); try { history.replaceState(null, '', unlinked(location.hash)); } catch { /* the address is a convenience */ } setQ(null); };
  useEffect(() => { const f = () => setQ(linked(location.hash)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (!q && /[?&]walkers=/.test(location.hash) || same) done(false); else if (q) box.current?.focus({ preventScroll: true }); }, [q, same]);   // (one that cannot be read, or that holds just those who are here, asks nothing)
  if (!q || same) return null; const all = coming(q);
  return <div ref={box} className="wk-sheet wk-in" role="dialog" aria-labelledby={id} tabIndex={-1} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } }}><h2 id={id}>Bring these walkers along?</h2><span className="wk-few">{all.map(k => <Head key={k} s={sheetFor(q, k)} who={k} px={64} />)}</span><p>{cap(list(all.map(k => PLAIN[k])))} came with this link. They would take the places of those who walk with you now.</p><div><button type="button" className="wk-no" onClick={() => done(false)}>Keep mine</button><button type="button" className="wk-ok" onClick={() => done(true)}>Bring them</button></div></div>; }

/** what is happening in the picture just now, in a line under it: the picture says it (its data-caption), and says nothing where it has nothing to say. The room for it is always kept, so that the page never jumps */
export function Happening({ of }: { of: React.RefObject<HTMLElement | null> }) { const [says, setSays] = useState('');
  useEffect(() => { const e = of.current; if (!e) return; const read = () => setSays(e.querySelector<HTMLElement>('.fam-big')?.dataset.caption || ''), mo = new MutationObserver(read); mo.observe(e, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-caption'] }); read(); return () => mo.disconnect(); }, [of]);
  return <p className="fam-now" aria-live="polite">{says}</p>; }
