// The way in to the visit one plays oneself (play/Play.tsx), and out of it again. It is asked for once the living picture is there (FamilyView.tsx), so that where nothing can live there is no button; the visit itself is fetched when it is tapped. In that moment the
// animal's kept picture already fills the screen. One tap leaves it, and so do Escape, Start on a game pad and the phone's own way back, which goes back to the family's page and not beyond it.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usual, walkers } from '../creatures/walkers';
import { stage } from '../engine/stage';
import { COUNTRIES } from '../land/world';
import { piece, Unmoved } from '../pieces';
import type { VisitSheet } from './answers';
import { playable } from './playable';
const Play = piece(() => import('./Play').then(m => m.Play), null, <Unmoved />);
export function Door({ id, fam, land, name, folk, visit, open, on }: { id: string; /** its family, under whose name the notebook keeps what is found out */ fam: string; land: string; name: string; folk?: boolean; /** how it answers, and what there is to find out (content/visits) */ visit?: VisitSheet; open: boolean; on: (open: boolean) => void }) { const b = useRef<HTMLButtonElement>(null), was = useRef(false); useEffect(() => { if (was.current && !open) b.current?.focus({ preventScroll: true }); was.current = open; }, [open]);
  if (!playable(id, land, folk) || !stage()) return null;
  return <><button ref={b} type="button" className="fam-play" onPointerEnter={() => { void Play.want().catch(() => {}); }} onClick={() => on(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8c0 .9 1 1.4 1.7.9l11-7.4c.7-.5.7-1.4 0-1.9l-11-7.3C8 3.2 7 3.7 7 4.6z" fill="currentColor" /></svg>Play</button>{open && createPortal(<Whole id={id} fam={fam} land={land} name={name} visit={visit} shut={() => on(false)} />, document.body)}</>; }
/** the whole screen: the page behind it holds still and cannot be reached */
function Whole({ id, fam, land, name, visit, shut }: { id: string; fam: string; land: string; name: string; visit?: VisitSheet; shut: () => void }) { const [here, setHere] = useState(false), A = COUNTRIES[land].air, me = useRef<HTMLDivElement>(null), end = useRef(shut); end.current = shut; const leave = () => { if (history.state?.play) history.back(); else end.current(); };
  useEffect(() => { const page = document.getElementById('root'), title = document.title; page?.setAttribute('inert', ''); if (!history.state?.play) try { history.pushState({ play: 1 }, '', location.href); } catch { /* then the button leaves it */ } const back = () => { if (!history.state?.play) end.current(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); leave(); } }; addEventListener('popstate', back); addEventListener('keydown', key); document.title = 'You and the ' + name + ' · Before Us'; return () => { removeEventListener('popstate', back); removeEventListener('keydown', key); page?.removeAttribute('inert'); document.title = title; }; }, []);
  return <div className="vis" ref={me} role="dialog" aria-modal="true" aria-label={'Play: you and the ' + name} data-here={here} style={{ background: `linear-gradient(${A.sky[0]}, ${A.sky[1]} 45%, ${A.fog} 60%, ${COUNTRIES[land].green})` }}>
    <Play id={id} fam={fam} land={land} name={name} visit={visit} leave={leave} shown={() => setHere(true)} />{usual(walkers()) && <img className="vis-kept" src={import.meta.env.BASE_URL + 'meet/' + id + '.webp'} alt="" aria-hidden="true" />}
    <button type="button" className="vis-out" aria-label="Leave" onClick={leave}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg></button></div>; }
