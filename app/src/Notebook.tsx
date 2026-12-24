// The page of the field notebook for one place (engine/notes.ts): everybody who lives here, a shadow until you have seen them do something, and what you saw. A line that is still empty says what to look out for.
import { useEffect, useState } from 'react';
import { Creature } from './creatures/Creature';
import { count, forget, onNote, page } from './engine/notes';
import { FEELS, type Regard } from './engine/regard';
import type { Find } from './engine/finds';
import { FoundPage } from './Found';
export interface Lives { name: string; sheet: string; can: Regard[] }
export function Notebook({ place, title, who, finds, onShut, onFind, onThing }: { place: string; title: string; who: Lives[]; finds: readonly Find[]; onShut: () => void; onFind: (name: string) => void; onThing: (id: string) => void }) {
  const [, again] = useState(0), [sure, setSure] = useState(false); useEffect(() => onNote(() => again(n => n + 1)), []);
  const P = page(place), all = who.reduce((n, w) => n + new Set([...w.can, ...Object.keys(P.saw[w.name] || {})]).size, 0), got = count(place);
  return <aside className="dio-card note" aria-label="Your field notebook"><button className="x" aria-label="Close" onClick={onShut}>×</button>
    <h2>Your field notebook</h2><p className="note-sum">{title}. {got ? `You have seen ${got} of ${all} moods.` : 'Empty so far. Watch what they do when they meet.'}{Object.keys(P.came).length ? '' : ' Nobody has come to your hand yet. Hold out a fern, and keep still.'}</p>
    <ul className="note-all">{who.map(w => { const saw = P.saw[w.name] || {}, feels = [...new Set([...w.can, ...Object.keys(saw)])] as Regard[], known = P.met.includes(w.name) || Object.keys(saw).length > 0, came = P.came[w.name]; return <li key={w.name} className={known ? 'known' : ''}>
      <button className="note-who" onClick={() => onFind(w.name)} aria-label={`Go to the ${w.name}`}><span className="note-pic"><Creature id={w.sheet} /></span><b>{known ? w.name : 'Who is this?'}</b></button>
      <div>{came && <p className="note-came"><b>To your hand</b> {came}</p>}<ul className="note-feels">{feels.map(f => saw[f] ? <li key={f} className="got"><b>{FEELS[f]}</b> {saw[f]}</li> : <li key={f}><b>{FEELS[f]}</b> not seen yet</li>)}</ul></div></li>; })}</ul>
    <FoundPage finds={finds} got={P.found} onGo={onThing} />
    <p className="note-how">What each animal had to fend with, and who ate whom, come from fossils. What it does here is imagined, and so is its coming to you. This page is kept on this device only. {(got > 0 || P.met.length > 0 || P.found.length > 0) && (sure ? <><button className="link" onClick={() => { forget(place); setSure(false); }}>Yes, rub it out</button> <button className="link" onClick={() => setSure(false)}>Keep it</button></> : <button className="link" onClick={() => setSure(true)}>Start this page again</button>)}</p></aside>; }
