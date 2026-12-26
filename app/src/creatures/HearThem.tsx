// The button that lets a dog who is along be heard (docs/PARTY.md, The two dogs). It comes with the living picture (Meeting.tsx), never before it: a kept picture has nobody in it who barks, and a button there would do nothing.
import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { stage } from '../engine/stage';
import { COUNTRIES } from '../land/world';
import { Barks, EARS, hark, onEars, type Bark } from './barks';
import { onWalkers, walkers } from './walkers';

export const Speaker = ({ loud }: { loud: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z" fill="currentColor" /><path d={loud ? 'M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8' : 'M16 9.6l4.8 4.8M20.8 9.6L16 14.4'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
/** a dog who is along can be heard, once the reader asks for it: the picture says when (Stroll.tsx), and which of them. Nobody barks in the sea, in a picture that holds still, or where there is no land to walk on */
export function HearThem({ of, scene }: { of: RefObject<HTMLElement | null>; scene: string }) { const { dog } = useSyncExternalStore(onWalkers, walkers), loud = useSyncExternalStore(onEars, () => EARS.open), V = useRef<Barks | null>(null), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, C = COUNTRIES[scene];
  useEffect(() => { const e = of.current; if (!e) return; const say = (b: Event) => V.current?.say((b as CustomEvent<Bark>).detail), hide = () => V.current?.hide(document.hidden); e.addEventListener('bark', say); document.addEventListener('visibilitychange', hide); return () => { e.removeEventListener('bark', say); document.removeEventListener('visibilitychange', hide); V.current?.end(); V.current = null; hark(false, true); }; }, [of]);
  // (it may have been chosen in the visit, which covers the page: play/Play.tsx)
  useEffect(() => { if (loud) (V.current ??= new Barks()).on(true); else V.current?.on(false); }, [loud]);
  return dog && !calm && C && !C.under && stage() ? <button type="button" className="wk-hear" aria-pressed={loud} onClick={() => { (V.current ??= new Barks()).on(!loud); hark(!loud); }}><Speaker loud={loud} />{loud ? 'Sound on' : 'Sound off'}</button> : null; }
