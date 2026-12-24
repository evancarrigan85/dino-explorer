// The great events, painted (Evan, 25 Nov: "paintings for all the extinction events and other events like when things
// drifted, when things collided ... they all need to be painting"). Each painting is by AI in Knight's manner from the
// event's own words in this atlas; each says where it differs from the evidence, and lists the event's verified papers.
import { useEffect, useState } from 'react';
import { Plate } from './Plate';
import { cardOf } from './pictures';
import events from './content/events.json';
import type { Check } from './Checked';

export interface PaintedEvent { id: string; kind: 'period' | 'extinction' | 'crisis' | 'drift' | 'story'; place?: string; period?: string; essence?: string; pano?: { core: [number, number] }; key?: { name: string; x: number; y: number; text: string }[]; title: string; t: number; text: string; f: string; w: number; h: number;
  model: string; prompt: string; differs: string; check: Check; at?: [number, number]; sentence?: string; beats?: { x: number; y: number; z: number; label: string; text: string }[]; papers: { key: string; doi: string; title: string; journal: string; year: number; authors: string[] }[] }
const ALL = events as PaintedEvent[];
const GROUPS: [PaintedEvent['kind'], string, string][] = [
  ['period', 'The periods', 'One real place at one moment in each period, from the Cambrian to the Ice Age'],
  ['extinction', 'The great extinctions', 'When most of life died out'],
  ['crisis', 'Smaller crises', 'Shorter, sharper losses'],
  ['drift', 'Drifting and colliding', 'Continents splitting, closing and crashing together'],
  ['story', 'How the Earth was made', 'The Moon, the ice, the mountains, the seas'],
];
export const when = (t: number) => t === 0 ? 'today' : t < 0.1 ? `about ${Math.round(t * 1e6).toLocaleString('en')} years ago` : `about ${+t.toFixed(1)} million years ago`;

export function EventsView({ onBack }: { onBack: () => void }) {
  const [open, setOpen] = useState<PaintedEvent | null>(() => ALL.find(e => location.hash === '#/events/' + e.id) || null);   // #/events/<id> opens one
  useEffect(() => { document.title = 'Great events · Before Us'; }, []);
  return <main className="home events">
    <button className="link" onClick={onBack}>← Before Us</button>
    <h1>The periods and the great events</h1>
    <p className="sub">A real place in each period, extinctions, drifting continents and the making of the Earth — each painted in the manner of Charles R. Knight from what the evidence says happened, with the papers beneath.</p>
    {GROUPS.map(([k, title, sub]) => { const list = ALL.filter(e => e.kind === k); if (k === 'period') list.sort((a, b) => b.t - a.t); return list.length ? <section key={k}>
      <h2>{title}</h2><p className="sub">{sub}</p>
      <div className="grid">{list.map(e => <button key={e.id} className="ev" onClick={() => setOpen(e)}>
        <img src={cardOf(e.f)} alt="" loading="lazy" decoding="async" width={880} height={495} /><b>{e.title}</b><span>{when(e.t)}</span></button>)}</div>
    </section> : null; })}
    {open && <Plate e={open} onClose={() => setOpen(null)} />}
  </main>;
}
