// The button that lets a dog who is along be heard (docs/PARTY.md, The two dogs). It comes with the living picture (Meeting.tsx), never before it: a kept picture has nobody in it who barks, and a button there would do nothing.
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { stage } from '../engine/stage';
import { COUNTRIES } from '../land/world';
import { Barks, type Bark } from './barks';
import { onWalkers, walkers } from './walkers';

/** a dog who is along can be heard, once the reader asks for it: the picture says when (Stroll.tsx), and which of them. Nobody barks in the sea, in a picture that holds still, or where there is no land to walk on */
export function HearThem({ of, scene }: { of: RefObject<HTMLElement | null>; scene: string }) { const { dog } = useSyncExternalStore(onWalkers, walkers), [loud, setLoud] = useState(false), V = useRef<Barks | null>(null), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, C = COUNTRIES[scene];
  useEffect(() => { const e = of.current; if (!e) return; const say = (b: Event) => V.current?.say((b as CustomEvent<Bark>).detail), hide = () => V.current?.hide(document.hidden); e.addEventListener('bark', say); document.addEventListener('visibilitychange', hide); return () => { e.removeEventListener('bark', say); document.removeEventListener('visibilitychange', hide); V.current?.end(); V.current = null; }; }, [of]);
  return dog && !calm && C && !C.under && stage() ? <button type="button" className="wk-hear" aria-pressed={loud} onClick={() => { (V.current ??= new Barks()).on(!loud); setLoud(!loud); }}>{loud ? 'Sound on' : 'Sound off'}</button> : null; }
