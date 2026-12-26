// The page of the field notebook for one animal (docs/VISIT.md, “The thread”): what you found out about it by yourself, in the words of its own page and with their mark; and what there still is to find out, as a shadow, with what one would do for it. Nothing is counted.
// It opens over the visit, which waits meanwhile, and over the animal's page. The phone's own way back shuts it, and so do Escape and the cross.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Badge } from '../Evidence';
import { foundOf, onNote } from '../engine/book';
import type { Find } from './answers';
import { Part } from './Part';
/** where it was, for what is found; and for what is not, what one does there */
const AT: Record<Find['by'], [string, string]> = { side: ['At its side', 'Stand close to its side, or lay a hand on it.'], tail: ['By its tail', 'Go round to its tail, and stand close.'], nose: ['Nose to hand', 'Hold out a hand to its nose.'], 'nose again': ['Nose to hand, once more', 'Let it smell your hand a second time.'], ferns: ['While it ate', 'Give it something to eat. Then walk on, and let it follow.'], beside: ['Side by side', 'Walk along beside it.'] };
export function Leaf({ id, name, finds, shut }: { id: string; name: string; finds: Find[]; shut: () => void }) { const box = useRef<HTMLDivElement>(null), end = useRef(shut); end.current = shut; const saw = useSyncExternalStore(onNote, () => foundOf(id).join('\n')), has = (f: Find) => saw.split('\n').includes(f.says), leave = () => { if (history.state?.leaf) history.back(); else end.current(); };
  useEffect(() => { const e = box.current!, root = document.getElementById('root'), mine = !root?.hasAttribute('inert'), was = document.activeElement as HTMLElement | null; if (mine) root?.setAttribute('inert', ''); if (!history.state?.leaf) try { history.pushState({ ...history.state, leaf: 1 }, '', location.href); } catch { /* then the cross shuts it */ } const back = () => { if (!history.state?.leaf) end.current(); };
    // (its keys are its own: whoever steers the visit, or leafs through the family, does not hear them)
    const key = (q: KeyboardEvent) => { q.stopImmediatePropagation(); if (q.key === 'Escape') { q.preventDefault(); leave(); } else if (q.key === 'Tab') { q.preventDefault(); e.querySelector('button')?.focus(); } }; addEventListener('keydown', key, true); addEventListener('popstate', back); e.focus({ preventScroll: true }); return () => { removeEventListener('keydown', key, true); removeEventListener('popstate', back); if (mine) root?.removeAttribute('inert'); was?.focus?.({ preventScroll: true }); }; }, []);
  return createPortal(<div className="leaf-back" onClick={e => { if (e.target === e.currentTarget) leave(); }}><div ref={box} className="leaf" role="dialog" aria-modal="true" aria-label={'Your field notebook: ' + name} tabIndex={-1}>
    <header><p>Your field notebook</p><h2>{name}</h2><button type="button" className="vis-shut" aria-label="Close the notebook" onClick={leave} /></header>
    <ul>{[...finds].sort((a, b) => +has(b) - +has(a)).map(f => { const yes = has(f), [at, what] = AT[f.by]; return <li key={f.says} data-got={yes}><Part id={id} by={f.by} got={yes} px={76} /><div><b>{yes ? at : 'Not found out yet'}</b><p>{yes ? <><Badge s={f.status} /> {f.says}</> : what}</p></div></li>; })}</ul>
    <p className="leaf-foot">Every line stands on its own page too, with how it is known. How it takes to you is imagined. This is kept on this device only.</p></div></div>, document.body); }
