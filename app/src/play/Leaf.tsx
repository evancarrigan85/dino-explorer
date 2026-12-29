// The page of the field notebook for one animal (docs/VISIT.md, “The thread”): what you found out about it by yourself, in the words of its own page and with their mark; and what there still is to find out, as a shadow, with what one would do for it. Nothing is counted.
// It opens over the visit, which waits meanwhile, and over the animal's page. The phone's own way back shuts it, and so do Escape and the cross.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Badge, STATUS_WORDS } from '../Evidence';
import { foundOf, onNote } from '../engine/book';
import type { Find } from './answers';
import type { Draws } from './draw';
import { Drawings } from './Drawings';
import { hush, read, useAloud } from './aloud';
import { Book } from './Book';
import { Part } from './Part';
import { Reads } from './Reads';
/** where it was, for what is found; and for what is not, what one does there */
export interface Kin { id: string; name: string }
/** the mark, as it is read out */ export const markOf = (s: Find['status']) => STATUS_WORDS[s][0] + '.';
const AT: Record<Find['by'], [string, string]> = { side: ['At its side', 'Stand close to its side, or lay a hand on it.'], tail: ['By its tail', 'Go round to its tail, and stand close.'], nose: ['Nose to hand', 'Hold out a hand to its nose.'], 'nose again': ['Nose to hand, once more', 'Let it smell your hand a second time.'], ferns: ['Out of your hand', 'Pull up something green, and hold it out to it.'], beside: ['Side by side', 'Walk on with it next to you.'] };
export function Leaf({ id, name, finds, shut, kin, to, place }: { id: string; /** the page of a whole place, with what lies there and everybody in it */ place?: { id: string; draw: Draws[] }; name: string; finds: Find[]; shut: () => void; /** others of its family one can find something out about, and the way to them */ kin: Kin[]; to: (id: string) => void }) { const box = useRef<HTMLDivElement>(null), end = useRef(shut); end.current = shut; const saw = useSyncExternalStore(onNote, () => [...new Set(finds.map(f => f.of ?? id))].flatMap(foundOf).join('\n')), has = (f: Find) => saw.split('\n').includes(f.says), leave = () => { if (history.state?.leaf) history.back(); else end.current(); }, A = useAloud(); useEffect(() => () => hush(), []);
  // (to another of its family: this page is shut first, and the visit with it, and they take their steps back in the browser with them)
  const go = (q: string) => { const n = +!!history.state?.leaf + +!!history.state?.play; end.current(); if (!n) { to(q); return; } addEventListener('popstate', () => setTimeout(() => to(q), 0), { once: true }); history.go(-n); };
  useEffect(() => { const e = box.current!, root = document.getElementById('root'), mine = !root?.hasAttribute('inert'), was = document.activeElement as HTMLElement | null; if (mine) root?.setAttribute('inert', ''); if (!history.state?.leaf) try { history.pushState({ ...history.state, leaf: 1 }, '', location.href); } catch { /* then the cross shuts it */ } const back = () => { if (!history.state?.leaf) end.current(); };
    // (its keys are its own: whoever steers the visit, or leafs through the family, does not hear them)
    const key = (q: KeyboardEvent) => { q.stopImmediatePropagation(); if (q.key === 'Escape') { q.preventDefault(); leave(); } else if (q.key === 'Tab') { q.preventDefault(); e.querySelector('button')?.focus(); } }; addEventListener('keydown', key, true); addEventListener('popstate', back); e.focus({ preventScroll: true }); return () => { removeEventListener('keydown', key, true); removeEventListener('popstate', back); if (mine) root?.removeAttribute('inert'); was?.focus?.({ preventScroll: true }); }; }, []);
  return createPortal(<div className="leaf-back" onClick={e => { if (e.target === e.currentTarget) leave(); }}><div ref={box} className="leaf" role="dialog" aria-modal="true" aria-label={'Your field notebook: ' + name} tabIndex={-1}>
    <header><p>Your field notebook</p><h2>{name}</h2><button type="button" className="vis-shut" aria-label="Close the notebook" onClick={leave} /></header>
    <ul>{[...finds].sort((a, b) => +has(b) - +has(a)).map(f => { const yes = has(f), Name = f.name ? f.name[0].toUpperCase() + f.name.slice(1) : '', [at, what] = f.thing ? [Name, f.hint!] : f.name ? [Name, 'Go to ' + f.name + '. ' + AT[f.by][1]] : AT[f.by]; return <li key={f.says} data-got={yes}><Part id={f.of ?? id} by={f.by} got={yes} px={76} thing={f.thing} /><div><b>{yes ? at : 'Not found out yet'}</b><p>{yes ? <><Badge s={f.status} /> {f.says}</> : what}</p></div>{A.can && <Reads now={A.now} words={yes ? `${at}. ${markOf(f.status)} ${f.says}` : `Not found out yet. ${what}`} on={w => w === A.now ? hush(true) : read(w, true)} />}</li>; })}</ul>
    {place && !!place.draw.length && <Drawings place={place.id} draw={place.draw} />}
    {!!kin.length && <div className="leaf-kin"><b>{finds.every(has) ? 'That is everything here. There is more to find out about its family:' : 'Others in its family:'}</b><p>{kin.map(k => <button type="button" key={k.id} onClick={() => go(k.id)}>{k.name}{foundOf(k.id).length > 0 && <Book some />}</button>)}</p></div>}
    <p className="leaf-foot">{place ? 'What you find out comes from fossils and from the rocks they lay in. You being here is imagined, and so is where each thing lies.' : 'Every line stands on its own page too, with how it is known. How it takes to you is imagined.'} This is kept on this device only.</p></div></div>, document.body); }
