// Who's coming? (docs/PARTY.md; Evan, 24 Dec 2026: “The kid should be able to be a boy or a girl too”; a dog can come along, and a little one, “so all three can walk and interact”.) One quiet button on the
// large picture of a family's page, with the heads of everybody who walks along; a small sheet to bring them or leave them at home, and to say how each child looks and what each is called.
// What is chosen is kept on this device only (creatures/walkers.ts). The heads are the walkers' own bodies, drawn in code, and nothing here is anybody real.
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { Sheet } from './creatures/draw';
import { castSheet, draw } from './creatures/index';
import { Creature, room } from './creatures/Creature';
import { askFor, hash, join, moverFor, solidOf, type One } from './creatures/crowd';
import { wake } from './engine/pace';
import { BODIES, bonesOf, skullAt } from './creatures/body/plans';
import { pose3 } from './creatures/body/pose';
import { HAIRS, SHIRTS, SKINS, STYLES, kidSheet } from './creatures/look';
import { DOGS, DOG_TALL, KIDS, NAME_MOST, TALL, cleanName, onWalkers, setWalkers, usualLook, walkers, type DogId, type KidId, type Look, type Walkers as Party } from './creatures/walkers';

type Who = KidId | DogId;
export const useWalkers = () => useSyncExternalStore(onWalkers, walkers);
const isDog = (w: Who): w is DogId => w === 'stuart' || w === 'declan';
/** each of them in a few words: on the sheet, and in the middle of a sentence */
const SHORT: Record<Who, string> = { big: 'Big one', middle: 'Middle one', little: 'Little one', stuart: 'Stuart', declan: 'Declan' }, PLAIN: Record<Who, string> = { big: 'the big one', middle: 'the middle one', little: 'the little one', stuart: 'Stuart', declan: 'Declan' };
const KIND: Record<DogId, string> = { stuart: 'a red miniature pinscher', declan: 'a Brittany' }, cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const called = (w: Party, k: Who) => (!isDog(k) && w.looks[k].name) || PLAIN[k];
const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const coming = (w: Party): Who[] => [...w.kids, ...(w.dog ? [w.dog] : [])];
/** for a screen reader: who walks beside the animal */
export const companyOf = (w: Party) => list(coming(w).map(k => isDog(k) ? k === 'stuart' ? 'Stuart, ' + KIND.stuart : 'Declan, ' + KIND.declan : called(w, k)));
/** the page's own word that nobody here is real, whoever comes */
export const pretend = (w: Party) => w.dog ? (w.kids.length > 1 ? 'The children' : 'The child') + ' and the dog who walk along are make-believe, and are here' : w.kids.length > 1 ? 'The children who walk along are make-believe, and are here' : 'The child who walks along is make-believe, and is here';

// ── how they are drawn ──
// (a dog's own sheet, or until there is one a wolf stands in, at the dog's height)
const dogSheet = (d: DogId): Sheet => castSheet(d) || castSheet('c-steppe-wolf')!;
const sheetFor = (w: Party, k: Who, wet = false): Sheet => isDog(k) ? dogSheet(k) : kidSheet(k, w.looks[k], wet);
/** the same walker in the same colours: a sheet's id says only what shape it is (look.ts), so a shirt changed must not bring back the head in the old one */
const same = (who: Who, s: Sheet) => [who, s.id, s.tone, s.mark, s.hide].join();
/** which way each of them looks in its little picture, so that five in a row are five people and not a pattern */
const FACING: Record<Who, number> = { big: 1.0, middle: 2.1, little: 1.45, stuart: 0.75, declan: 2.45 };
/** a head in a round window: the walker's own body, near. It breathes, blinks and glances about; it holds still for people who ask for less motion. The last picture stays till the next is ready */
const LAST = new Map<string, HTMLCanvasElement>();   // (the last head drawn of each look, so that the sheet opens with the faces already in it)
function Head({ s, who, px }: { s: Sheet; who: Who; px: number }) { const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = cv.current; if (!c) return; const still = matchMedia('(prefers-reduced-motion: reduce)').matches, g = c.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), N = Math.round(px * dpr), body = solidOf(s), b = body && BODIES[body.id], seed = hash(who.length, who.charCodeAt(0), who.charCodeAt(1)) * 40, dog = isDog(who); if (c.width !== N) { c.width = N; c.height = N; const k = LAST.get(same(who, s)); if (k) g.drawImage(k, 0, 0, N, N); }
    if (!body || !b) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, px, px); const k = dog ? 1 : 4.4; g.translate(px / 2, 0); g.scale(k, k); draw(g, s, { x: -px / 2, y: dog ? 0 : px * 0.02, w: px, h: px, t: 2, still: true, bare: true }); c.dataset.drawn = 'true'; return; }
    const m = moverFor(body, seed), S = px * (dog ? 0.54 : 0.58) / b.K, at = skullAt(b)(dog ? 0.3 : -0.04, dog ? 0.22 : 0.3), i = bonesOf(b).indexOf('head') * 12; let last = -1, seen = true, done = false, X = 0, Y = 0;
    const me: One = { still, awake: () => seen && !(still && done), due: now => { const f = Math.floor(now * 10 / 1000); if (!me.awake() || f === last) return false; last = f; return true; },
      ask: now => { const t = still ? 2 : now / 1000, a = askFor(s, body, { t, S, still, go: 0, dist: 0, u: -1, n: 0, seed, m, sits: 0, scene: false }), Q = { ...a.N, ...(still ? {} : { look: 0.5 * Math.sin(t * 0.41 + seed) * Math.max(0, Math.sin(t * 0.13 + seed * 2)) }) }, V = { ...a.V, h: FACING[who], up: 0.985, flat: 0.17, sun: [-0.45, 0.5] as [number, number] }, M = pose3(b, { ...Q, look: 0 }), [x, y, z] = [0, 1, 2].map(r => (M[i + r * 4] * at[0] + M[i + r * 4 + 1] * at[1] + M[i + r * 4 + 2] * at[2] + M[i + r * 4 + 3]) * S), ch = Math.cos(V.h), sh = Math.sin(V.h); X = px / 2 - (x * ch - z * sh); Y = px * (dog ? 0.42 : 0.44) - ((x * sh + z * ch) * V.flat - y * V.up); return { ...a, N: Q, V, lit: dog ? 1.25 : 1.5, ink: 0.7, view: [-X - 2, -Y - 2, px - X + 2, px - Y + 2] }; },
      show: q => { if (!q || !q.body[2]) return; const [a, d, w, h, x, y, W, H] = q.body; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, px, px); g.drawImage(q.cv, a, d, w, h, X + x, Y + y, W, H); done = true; c.dataset.drawn = 'true'; const k = LAST.get(same(who, s)); if (!k || k === c || k.width <= N || !k.isConnected) LAST.set(same(who, s), c); } };
    const leave = join(me), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }); io.observe(c); wake(); return () => { leave(); io.disconnect(); }; }, [s, who, px]);
  return <canvas ref={cv} className="wk-head" style={{ width: px, height: px }} data-who={who} aria-hidden="true" />; }

/** the walkers at the head of the family's line, each at its own true height (in the looks they begin with, each has a small picture kept as a file, like the animals beside them: app/scripts/meet.cjs). `own`: the reader's own height, where they gave one: then they stand there too */
export function LineUp({ ppm, wet, own }: { ppm: number; wet: boolean; own: number | null }) { const w = useWalkers();
  const one = (key: string, s: Sheet, len: number, b: string, small: string, kept?: string) => { const k = len / s.len, r = room(s, ppm * k); return <li key={key} data-walker={key} className="fam-me" style={{ width: Math.max(48, b.length * 7.3 + 12, small.length * 6.2 + 10, r.w + 8) }}><span className="fam-stand" style={{ width: r.w * 1.3 + 12 }}><Creature id={kept || s.id} sheet={s} ppm={ppm * k} fps={15} rest /></span><b>{b}</b><small>{small}</small></li>; };
  return <>{own && one('you', castSheet(wet ? 'kid-swims' : 'kid')!, own, 'You', own.toFixed(1) + ' m')}
    {w.kids.map(k => { const tall = TALL[k]; return one(k, sheetFor(w, k, wet && k !== 'little') /* (the little one does not swim: docs/PARTY.md) */, tall, w.looks[k].name || SHORT[k], tall.toFixed(1) + ' m', usualLook(w, k) ? 'walker-' + k + (wet && k !== 'little' ? '-wet' : '') : 'own-' + k); })}
    {w.dog && (() => { const s = sheetFor(w, w.dog), b = BODIES[s.id], up = DOG_TALL[w.dog]; return one(w.dog, s, castSheet(w.dog) ? s.len : up / (b?.hind.at[1] ?? 0.5), SHORT[w.dog], up.toFixed(2) + ' m high'); })()}</>; }

// ── the words for what can be chosen (look.ts has the colours, in this order) ──
const SKIN_WORDS = ['Very light', 'Light', 'Light brown', 'Brown', 'Dark brown', 'Very dark brown'], HAIR_WORDS = ['Black', 'Dark brown', 'Brown', 'Light brown', 'Blond', 'Red'], SHIRT_WORDS = ['Red', 'Teal', 'Yellow', 'Blue', 'Purple', 'Green'], STYLE_WORDS: Record<string, string> = { short: 'Short', curls: 'Curls', bob: 'Bob', ponytail: 'Ponytail', braids: 'Braids', long: 'Long' };
/** how hair is worn, as a small drawing in the colours already chosen: what falls behind the face, then the face, then what lies over the brow */
function HairDrawn({ style, hair, skin }: { style: string; hair: string; skin: string }) { const dots = (a: [number, number, number][]) => a.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />), over = <path d="M9.6 20.5C8 6.5 32 6.5 30.4 20.5C28.5 16.5 26 14.2 22.5 13.6C19 15.8 13 16.2 9.6 20.5Z" />;
  return <svg viewBox="0 0 40 40" aria-hidden="true"><g fill={hair}>{style === 'bob' && <path d="M8 29.5C5 5 35 5 32 29.5C30 31.5 27 31 25 30L15 30C13 31 10 31.5 8 29.5Z" />}{style === 'long' && <path d="M8.5 37.5C4.5 5 35.5 5 31.5 37.5C28 39 25 38 24 36L16 36C15 38 12 39 8.5 37.5Z" />}{style === 'ponytail' && <path d="M27 9.5C37 7.5 40 19 35.5 31C33.5 28 34 20 28.5 15Z" />}{style === 'curls' && dots([[9.5, 20, 4.6], [10.5, 13.5, 5], [15.5, 9, 5.2], [22, 8, 5.2], [28, 11, 5], [30.5, 17, 4.8], [30.5, 22.5, 3.8], [9.5, 25, 3.5]])}{style === 'braids' && dots([[8.5, 24, 3], [7.5, 28.5, 2.9], [7, 33, 2.6], [31.5, 24, 3], [32.5, 28.5, 2.9], [33, 33, 2.6]])}</g>
    <ellipse cx="20" cy="22" rx="9.8" ry="11" fill={skin} /><g fill="#2a1d16"><circle cx="16.3" cy="22.5" r="1.15" /><circle cx="23.7" cy="22.5" r="1.15" /></g><path d="M16.8 27.2Q20 29.8 23.2 27.2" fill="none" stroke="#2a1d16" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
    <g fill={hair}>{style === 'curls' ? dots([[13, 14, 3.6], [18, 12.8, 3.6], [23, 12.8, 3.6], [27.3, 14.8, 3.2]]) : over}</g></svg>; }

function Choice({ label, say, words, at, pick, children }: { label: string; say?: string; words: string[]; at: number; pick: (i: number) => void; children: (i: number) => React.ReactNode }) { const n = useId();
  return <div className="wk-row" role="radiogroup" aria-label={say || label}><span className="wk-what" aria-hidden="true"><b>{label}</b>{words[at]}</span><span className="wk-of">{words.map((w, i) => <label key={w} title={w}><input type="radio" name={n} checked={i === at} onChange={() => pick(i)} aria-label={w} /><i>{children(i)}</i></label>)}</span></div>; }
const Dot = ({ c }: { c: string }) => <span className="wk-dot" style={{ background: c } as CSSProperties} />;

function Looks({ w, k }: { w: Party; k: KidId }) { const l = w.looks[k], note = useId(), [typed, setTyped] = useState(l.name || ''); const change = (q: Partial<Look>) => { const now = walkers(); setWalkers({ ...now, looks: { ...now.looks, [k]: { ...now.looks[k], ...q } } }); };
  return <section className="wk-looks" aria-label={'How ' + called(w, k) + ' looks'}>
    <div className="wk-row wk-who"><span className="wk-as" role="radiogroup" aria-label="A girl or a boy">{(['girl', 'boy'] as const).map(as => <label key={as}><input type="radio" name={note + 'as'} checked={l.as === as} onChange={() => change({ as })} /><i>{cap(as)}</i></label>)}</span>
      <input className="wk-name" type="text" value={typed} placeholder="A name, if you like" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" aria-describedby={note} aria-label={'A name for ' + PLAIN[k] + ', if you like'} onChange={e => { const v = [...e.target.value.trimStart()].slice(0, NAME_MOST).join(''); setTyped(v); change({ name: cleanName(v) }); }} onBlur={() => setTyped(cleanName(typed))} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} /><small id={note}>Names stay on this device.</small></div>
    <Choice label="Skin" words={SKIN_WORDS.slice(0, SKINS.length)} at={l.skin} pick={skin => change({ skin })}>{i => <Dot c={SKINS[i]} />}</Choice>
    <Choice label="Hair" say="Hair colour" words={HAIR_WORDS.slice(0, HAIRS.length)} at={l.hair} pick={hair => change({ hair })}>{i => <Dot c={HAIRS[i]} />}</Choice>
    <Choice label="Style" say="How the hair is worn" words={STYLES.map(s => STYLE_WORDS[s] || s)} at={l.style} pick={style => change({ style })}>{i => <HairDrawn style={STYLES[i]} hair={HAIRS[l.hair]} skin={SKINS[l.skin]} />}</Choice>
    <Choice label="Shirt" words={SHIRT_WORDS.slice(0, SHIRTS.length)} at={l.shirt} pick={shirt => change({ shirt })}>{i => <Dot c={SHIRTS[i]} />}</Choice></section>; }

/** the button on the picture, and the sheet it opens */
export function WhosComing() { const w = useWalkers(), [open, setOpen] = useState(false), [on, setOn] = useState<KidId>('big'), [says, setSays] = useState(''), btn = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), here = coming(w), shown = w.kids.includes(on) ? on : w.kids[0], id = useId();
  const shut = (back = true) => { setOpen(false); setSays(''); if (back) btn.current?.focus({ preventScroll: true }); };
  // (the page draws up until the whole picture stands clear above the sheet, so that a change is seen as it is made; and goes back to where it was after)
  useEffect(() => { const b = box.current, page = btn.current?.closest<HTMLElement>('.fam'), pic = btn.current?.closest('.fam-hero'); if (!open || !b || !page || !pic || b.offsetWidth < page.clientWidth) return; const was = page.scrollTop, to = Math.round(was + pic.getBoundingClientRect().bottom - b.offsetTop), behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' as const : 'smooth' as const; if (to <= was) return; page.scrollTo({ top: to, behavior }); return () => { if (Math.abs(page.scrollTop - to) < 60) page.scrollTo({ top: was, behavior }); }; }, [open]);
  useEffect(() => { if (!open) return; box.current?.focus({ preventScroll: true });
    // (Escape puts the sheet away before it leaves the page; the arrows belong to the colours while a finger or the keyboard is in the sheet, and to the animals outside it; a tap anywhere else puts it away)
    const key = (e: KeyboardEvent) => { const inside = !!box.current?.contains(e.target as Node); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } else if (inside && e.key.startsWith('Arrow')) e.stopPropagation(); }, tap = (e: PointerEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !btn.current?.contains(t)) shut(false); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', tap); return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', tap); }; }, [open]);
  const bring = (k: Who) => { const now = walkers(); if (isDog(k)) { const was = now.dog; setWalkers({ ...now, dog: k }); setSays((was && was !== k ? 'One dog at a time. ' + SHORT[was] + ' stays home. ' : '') + 'Here comes ' + SHORT[k] + ', ' + KIND[k] + '.'); return; } setWalkers({ ...now, kids: [...now.kids, k] }); setOn(k); setSays(cap(called(now, k)) + ' is coming too.'); };
  const leave = (k: Who) => { const now = walkers(); if (isDog(k)) { setWalkers({ ...now, dog: null }); setSays(SHORT[k] + ' stays home today.'); return; } const kids = now.kids.filter(q => q !== k); if (!kids.includes('big') && !kids.includes('middle')) { setSays(kids.length ? 'The little one needs somebody bigger to hold on to.' : 'Somebody has to go, to show us how big it is.'); return; } setWalkers({ ...now, kids }); setSays(cap(called(now, k)) + ' stays home today.'); };
  return <><button ref={btn} type="button" className="wk-ask" tabIndex={open ? -1 : undefined} aria-haspopup="dialog" aria-expanded={open} aria-label={'Who’s coming? ' + cap(list(here.map(k => called(w, k)))) + '. Change'} onClick={() => open ? shut() : setOpen(true)}><span className="wk-few">{here.map(k => <Head key={k} s={sheetFor(w, k)} who={k} px={32} />)}</span>Who’s coming?</button>
    {open && <div ref={box} className="wk-sheet" role="dialog" aria-labelledby={id} tabIndex={-1}><header><h2 id={id}>Who’s coming?</h2><button type="button" className="wk-x" onClick={() => shut()}>Done</button></header>
      <ul className="wk-five">{[...KIDS, ...DOGS].map(k => { const yes = here.includes(k), name = isDog(k) ? SHORT[k] : w.looks[k].name || SHORT[k], how = !isDog(k) && yes; return <li key={k} className={(yes ? 'yes' : '') + (how && shown === k ? ' on' : '')}>
        <button type="button" className="wk-face" data-who={k} aria-pressed={how ? shown === k : undefined} aria-label={how ? 'How ' + called(w, k) + ' looks' : yes ? cap(called(w, k)) + ' is coming. Leave at home' : 'Bring ' + called(w, k)} onClick={() => how ? (setOn(k as KidId), setSays('')) : yes ? leave(k) : bring(k)}><Head s={sheetFor(w, k)} who={k} px={60} /><b>{name}</b></button>
        <label className="wk-yes"><input type="checkbox" checked={yes} data-who={k} aria-label={cap(called(w, k)) + ' is coming'} onChange={() => yes ? leave(k) : bring(k)} /><span aria-hidden="true">{yes ? 'Coming' : 'Bring'}</span></label></li>; })}</ul>
      <p className="wk-says" role="status">{says || 'Tap a child to choose how they look.'}</p>
      <Looks key={shown} w={w} k={shown} /></div>}</>; }

/** what is happening in the picture just now, in a line under it: the picture says it (its data-caption), and says nothing where it has nothing to say. The room for it is always kept, so that the page never jumps */
export function Happening({ of }: { of: React.RefObject<HTMLElement | null> }) { const [says, setSays] = useState('');
  useEffect(() => { const e = of.current; if (!e) return; const read = () => setSays(e.querySelector<HTMLElement>('.fam-big')?.dataset.caption || ''), mo = new MutationObserver(read); mo.observe(e, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-caption'] }); read(); return () => mo.disconnect(); }, [of]);
  return <p className="fam-now" aria-live="polite">{says}</p>; }
