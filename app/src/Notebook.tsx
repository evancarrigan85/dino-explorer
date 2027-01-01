// The page of the field notebook for one place (engine/notes.ts): everybody who lives here, a shadow until you have seen them do something, and what you saw. A line that is still empty says what to look out for.
import { useEffect, useState } from 'react';
import { Creature } from './creatures/Lazy';
import { Badge } from './Evidence';
import { drawings, foundOf } from './engine/book';
import { count, forget, onNote, page } from './engine/notes';
import { canWalk, playOf } from './play/plays';
import { Drawings } from './play/Drawings';
import type { PlaySheet } from './play/roam';
import { piece } from './pieces';
import type { Status } from './types';
import { FEELS, type Regard } from './engine/regard';
const Part = piece(() => import('./play/Part').then(m => m.Part), null, null);
export interface Lives { name: string; sheet: string; can: Regard[] }
export function Notebook({ place, title, who, onShut, onFind }: { place: string; title: string; who: Lives[]; onShut: () => void; onFind: (name: string) => void }) {
  const [, again] = useState(0), [sure, setSure] = useState(false); useEffect(() => onNote(() => again(n => n + 1)), []);
  // (what you found out by yourself about one of them, on its family's page: with the mark that the line has there)
  const [marks, setMarks] = useState<Record<string, Status>>({}); useEffect(() => { let on = true; if (who.some(w => foundOf(w.sheet).length)) void import('./content/visits.json').then(m => { if (on) setMarks(k => ({ ...k, ...Object.fromEntries(Object.values(m.default as unknown as Record<string, { finds: { says: string; status: Status }[] }>).flatMap(v => v.finds.map(f => [f.says, f.status]))) })); }); return () => { on = false; }; }, [who]);
  // (and in this place, walking about in it: what each animal there had to tell, and what you picked up)
  const [play, setPlay] = useState<PlaySheet | null>(null); useEffect(() => { let on = true; if (canWalk(place)) void playOf(place).then(p => { if (!on || !p) return; setPlay(p); setMarks(m => ({ ...m, ...Object.fromEntries(Object.values(p.who).flatMap(w => w.sheet.finds.map(f => [f.says, f.status]))) })); }, () => {}); return () => { on = false; }; }, [place]);
  const P = page(place), lies = [...play?.things ?? [], ...(play?.tracks ?? []).map(q => ({ ...q, id: 'print-' + q.foot, name: 'the footprints of ' + q.name }))], have = lies.filter(q => P.found.things?.includes(q.says)), all = who.reduce((n, w) => n + new Set([...w.can, ...Object.keys(P.saw[w.name] || {})]).size, 0), got = count(place);
  return <aside className="dio-card notebk" aria-label="Your field notebook"><button className="x" aria-label="Close" onClick={onShut}>×</button>
    <h2>Your field notebook</h2><p className="note-sum">{title}. {!all ? 'What you find out as you play is kept here.' : got ? `You have seen ${got} of ${all} moods.` : have.length ? 'What you found lies further down. Now watch what they do when they meet.' : 'Empty so far. Watch what they do when they meet.'}</p>
    <ul className="note-all">{who.map(w => { const saw = P.saw[w.name] || {}, feels = ([...new Set([...w.can, ...Object.keys(saw)])] as Regard[]).sort((a, b) => +!saw[a] - +!saw[b]), found = foundOf(w.sheet).filter(f => marks[f]), known = P.met.includes(w.name) || Object.keys(saw).length > 0 || foundOf(w.sheet).length > 0; return <li key={w.name} className={known ? 'known' : ''}>
      <button className="note-who" onClick={() => onFind(w.name)} aria-label={`Go to the ${w.name}`}><span className="note-pic"><Creature id={w.sheet} /></span><b>{known ? w.name : 'Who is this?'}</b></button>
      <ul className="note-feels">{found.map(f => <li key={f} className="got"><b>You found out:</b> <Badge s={marks[f]} /> {f}</li>)}{feels.map(f => saw[f] ? <li key={f} className="got"><b>{FEELS[f]}.</b> {saw[f]}</li> : <li key={f}><b>{FEELS[f]}:</b> not seen yet</li>)}</ul></li>; })}</ul>
    {play && !!play.draw.length && <Drawings place={place} draw={play.draw} />}
    {play && <section className="note-things"><h3>{play.tracks ? 'What you found on the ground' : 'What you picked up'}</h3>{have.length ? <ul>{have.map(q => <li key={q.id}><Part id="things" by="side" thing={q.id} got px={56} /><p><b>{q.name[0].toUpperCase() + q.name.slice(1)}.</b> <Badge s={q.status} /> {q.says}</p></li>)}</ul> : <p>Nothing yet. Press Play, and see what lies about.</p>}</section>}
    <p className="note-how">{all > 0 && 'What each animal had to fend with, and who ate whom, come from fossils. '}What it does here is imagined. This page is kept on this device only. {(got > 0 || Object.keys(P.found).length > 0 || Object.keys(drawings(place)).length > 0) && (sure ? <><button className="link" onClick={() => { forget(place); setSure(false); }}>Yes, rub it out</button> <button className="link" onClick={() => setSure(false)}>Keep it</button></> : <button className="link" onClick={() => setSure(true)}>Start this page again</button>)}</p></aside>; }
