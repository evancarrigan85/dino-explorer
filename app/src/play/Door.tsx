// The way in to the visit one plays oneself (play/Play.tsx), and out of it again. It is asked for once the living picture is there (FamilyView.tsx), so that where nothing can live there is no button; the visit itself is fetched when it is tapped. In that moment the
// animal's kept picture already fills the screen. One tap leaves it, and so do Escape, Start on a game pad and the phone's own way back, which goes back to the family's page and not beyond it.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { usual, walkers } from '../creatures/walkers';
import { stage } from '../engine/stage';
import { COUNTRIES } from '../land/world';
import { piece, Unmoved } from '../pieces';
import type { VisitSheet } from './answers';
import { castSheet } from '../creatures/who';
import { foundOf, onNote } from '../engine/book';
import { Book } from './Book';
import type { Kin } from './Leaf';
import { Whole as Screen } from './Whole';
import { playable } from './playable';
const Leaf = piece(() => import('./Leaf').then(m => m.Leaf), null, null);
const Play = piece(() => import('./Play').then(m => m.Play), null, <Unmoved />);
export function Door({ id, fam, land, name, folk, visit, open, on, kin, to }: { id: string; /** its family, under whose name the notebook keeps what is found out */ fam: string; land: string; name: string; folk?: boolean; /** how it answers, and what there is to find out (content/visits) */ visit?: VisitSheet; open: boolean; on: (open: boolean) => void; /** the others of its family with whom there is something to find out, and the way to them */ kin: Kin[]; to: (id: string) => void }) { const b = useRef<HTMLButtonElement>(null), was = useRef(false), [leaf, setLeaf] = useState(false), some = useSyncExternalStore(onNote, () => foundOf(id).length > 0); useEffect(() => { if (was.current && !open) b.current?.focus({ preventScroll: true }); was.current = open; }, [open]);
  if (!stage()) return null; const nest = !!castSheet(id)?.nest;
  // (whoever has seen the button with one animal looks for it with the next: where there is none yet, that is said, in its place)
  if (!playable(id, land, folk)) return <p className="fam-noplay">{nest ? 'It has a nest to look after, so no playing.' : `You can ${COUNTRIES[land]?.under ? 'swim' : 'walk'} with ${folk ? 'them' : 'it'} here, but not play yet.`}</p>;
  return <><button ref={b} type="button" className="fam-play" onPointerEnter={() => { void Play.want().catch(() => {}); }} onClick={() => on(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8c0 .9 1 1.4 1.7.9l11-7.4c.7-.5.7-1.4 0-1.9l-11-7.3C8 3.2 7 3.7 7 4.6z" fill="currentColor" /></svg>Play</button>{some && !!visit?.finds.length && <button type="button" className="fam-leaf" aria-label={'Your field notebook: ' + name} onPointerEnter={() => { void Leaf.want().catch(() => {}); }} onClick={() => setLeaf(true)}><Book some /></button>}{leaf && !open && visit && <Leaf id={id} name={name} finds={visit.finds} shut={() => setLeaf(false)} kin={kin} to={to} />}{open && createPortal(<Whole id={id} fam={fam} land={land} name={name} visit={visit} shut={() => on(false)} kin={kin} to={to} />, document.body)}</>; }
function Whole({ id, fam, land, name, visit, shut, kin, to }: { id: string; fam: string; land: string; name: string; visit?: VisitSheet; shut: () => void; kin: Kin[]; to: (id: string) => void }) { const A = COUNTRIES[land].air; return <Screen name={'You and the ' + name} says={'Play: you and the ' + name} ground={`linear-gradient(${A.sky[0]}, ${A.sky[1]} 45%, ${A.fog} 60%, ${COUNTRIES[land].green})`} kept={usual(walkers()) ? 'meet/' + id + '.webp' : undefined} shut={shut}>{(leave, shown) => <Play id={id} fam={fam} land={land} name={name} visit={visit} leave={leave} kin={kin} to={to} shown={shown} />}</Screen>; }
