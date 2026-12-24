// What you found on the ground (engine/finds.ts): a card with its two halves, this morning and 66 million years later, and its place in the notebook, drawn. Until you have found it there is only its shadow there, and a clue.
import type { ReactNode } from 'react';
import type { Find } from './engine/finds';
import type { FindKind } from './engine/findpaint';
import type { Decision } from './diorama/scene';
import { Badge } from './Evidence';

const DRAWN: Record<FindKind, ReactNode> = {
  tooth: <><path d="M12 39C30 22 58 14 88 17c4 6 4 17-1 24C62 36 36 37 12 39Z" fill="#e9dcb8" /><path d="M78 16.5c5-1 9-.5 10 .5 4 6 4 17-1 24l-10-2c4-8 4-15 1-22.5Z" fill="#a8793f" /><path d="M16 38.6C38 36 62 35.6 86 40" fill="none" strokeDasharray="1.5 1.7" strokeWidth="2.6" /><path d="M30 31c14-7 28-10 44-10" fill="none" stroke="#fff8e2" strokeWidth="2" opacity=".8" /></>,
  scales: <>{[0, 1, 2, 3, 4, 5, 6].flatMap(i => [0, 1, 2].map(j => { const x = 18 + i * 11 + (j % 2) * 5.5, y = 20 + j * 10 + (i % 3 - 1) * 0.8; return (i === 0 && j === 0) || (i === 6 && j > 0) ? null : <path key={i + '-' + j} d={`M${x - 6.4} ${y}L${x} ${y - 6.8}L${x + 6.4} ${y}L${x} ${y + 6.8}Z`} fill={['#d9d3bb', '#b9b59d', '#8f978c'][(i * 2 + j) % 3]} />; }))}<path d="M88 47l5-4 4 5-5 4Z" fill="#b9b59d" /></>,
  print: <><path d="M20 33c-2-9 8-14 18-12l26-14c5-1 6 4 2 7L52 25l34 3c6 1 6 7 0 8l-34 3 13 10c4 3 2 8-3 6L37 45c-9 1-16-4-17-12Z" fill="#4a3a28" /><path d="M27 34c0-5 6-8 13-7l36 4c3 .5 3 2.5 0 3l-36 5c-7 .5-13-1-13-5Z" fill="#7f97a0" opacity=".75" stroke="none" /><path d="M31 32c10-2 24-1 34 .5" fill="none" stroke="#dce8e8" strokeWidth="1.2" /></>,
  leaf: <><path d="M10 33c8 0 14-1 20-2C24 20 30 12 42 14c2-6 12-9 20-6-1 6-3 9-6 12 12-4 26 0 38 12-12 10-26 14-38 9 3 4 5 8 5 13-10 2-18-1-20-7-11 2-16-6-11-14Z" fill="#c98d2e" /><path d="M30 32C50 31 70 31 90 32M33 31C40 25 50 17 58 11M33 33c8 6 16 13 24 18M52 32c6-4 10-6 15-7M54 32c5 4 9 6 14 7" fill="none" strokeWidth="1.1" /><g fill="#241d15" stroke="#6b3f17" strokeWidth="1.4"><circle cx="47" cy="25" r="3" /><circle cx="63" cy="35.5" r="3.8" /><circle cx="73" cy="28" r="2.3" /><circle cx="44" cy="40" r="2.2" /></g><path d="M54 43c4-3 5 1 9 0s4-4 8-3" fill="none" stroke="#f2e4b0" strokeWidth="2.2" /></> };
/** the thing, drawn as somebody draws it who has it in their other hand */
export const FindPic = ({ kind }: { kind: FindKind }) => <svg className="find-pic" viewBox="0 0 104 62" aria-hidden="true" fill="none" stroke="#3a2c1b" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">{DRAWN[kind]}</svg>;

/** `d`: the decision of the brief it rests on; `later`: how many million years; `papers`: the links to them */
export function FoundCard({ f, d, later, papers, onShut }: { f: Find; d?: Decision; later: number; papers: ReactNode; onShut: () => void }) {
  return <aside className="dio-card found" aria-live="polite"><button className="x" aria-label="Put it back" onClick={onShut}>×</button>
    <h2>{f.what}</h2>
    <section><h3>Today <Badge s="imagined" /></h3><p>{f.today}</p></section>
    {d && <section><h3>{later} million years later <Badge s={d.status} /></h3><p>{d.says}</p>{d.why && <p className="found-why">{d.why}</p>}{papers}</section>}</aside>; }

/** its page in the notebook */
export function FoundPage({ finds, got, onGo }: { finds: readonly Find[]; got: readonly string[]; onGo: (id: string) => void }) { if (!finds.length) return null; const n = finds.filter(f => got.includes(f.id)).length;
  return <section className="note-found"><h3>Found on the ground</h3>
    <ul className="note-all">{finds.map(f => { const has = got.includes(f.id); return <li key={f.id} className={has ? 'known' : ''}><button className="note-who" onClick={() => onGo(f.id)} aria-label={has ? 'Look again: ' + f.what : 'Go and stand near it'}><span className="note-pic"><FindPic kind={f.kind} /></span></button>
      <div>{has ? <><p className="note-thing"><b>{f.what}</b></p><p>{f.today}</p></> : <><p className="note-thing"><b>Not found yet</b></p><p>{f.clue}</p></>}<button className="link" onClick={() => onGo(f.id)}>{has ? 'Look again' : 'Take me near it'}</button></div></li>; })}</ul>
    {n < finds.length && <p className="note-how">Nothing points at these. A wink of light on the ground is only the sun on something hard, but it is worth a look. Tap what you see.</p>}</section>; }
