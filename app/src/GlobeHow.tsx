// “How this globe is made”, broken out (Evan, 15 Dec 2026: “break out the how this globe is made. A question mark beside each thing it
// explains”): the whole account, as one card, is still here (the “How this globe is made” button), and each part of it opens on its own from
// a “?” beside the thing it explains — the timeline bar, the line under the period and its card, each layer, each line of a place's card, the town, life. The words
// are the same in both: a part is the paragraphs of the whole that explain it.
import type { ReactNode } from 'react';
import type { Paper } from './GlobeLife';

export type HowId = 'land' | 'coasts' | 'reach' | 'ice' | 'colours' | 'today' | 'painted' | 'waters' | 'empires' | 'beliefs' | 'climate' | 'plates' | 'rocks' | 'names' | 'life' | 'beside' | 'together' | 'place' | 'town' | 'light' | 'bar' | 'sure' | 'inside' | 'then' | 'you';
export const HOW_TITLE: Record<HowId, string> = {land: 'Where the land was, and how high', coasts: 'The coasts and the waterlines', reach: 'The sea at times', ice: 'The ice', colours: 'The colours of the land', today: 'Today, as satellites see it', painted: 'What is painted', waters: 'Rivers and lakes', empires: 'Empires and great cities', beliefs: 'Beliefs, trade routes and great works', climate: 'Warmth, sea level and the seas', plates: 'The plates, their motion and the fossil finds', rocks: 'Climate rocks', names: 'Names and places', life: 'Life', beside: 'You beside them', together: 'Animals together', place: 'Who lived here', town: 'Where was my town?', light: 'The light', bar: 'The timeline bar', sure: 'How sure are we?', inside: 'Beneath the ground', then: 'The Earth, then', you: 'Your ancestor, then'};
export interface HowCtx { exag: number; rangeKm: number; cite: (ps: Paper[]) => ReactNode; pangaea: Paper[]; land: Paper[]; lpia: Paper[]; devIce: Paper[]; seeds: Paper[]; sil: Paper[]; firstPlants: Paper[]; hirn: Paper[]; found: Paper[]; reach: Paper[]; pbdb: Paper[]; time: Paper[]; prem: Paper[]; crust: Paper[]; roots: Paper[]; drill: Paper[]; innerAge: Paper[];
  tomo: Paper[]; litho: Paper[]; llsvp: Paper[]; colour: Paper[]; slabs: Paper[]; temp: Paper[]; sea: Paper[]; seas: Paper[]; you: Paper[] }

/** the words a “?” sits beside, so the part it opens can say what it explains (a part hides the card its “?” was on; a blind judge on a phone,
 *  17 Dec 2026, could no longer see the line he had asked about): the line the “?” is on — a card's row with its label, a heading, a legend's
 *  line, a figure, a layer's switch — read without its “?”s and its other buttons, at most about 140 letters */
export function saidBy(b: Element): string {
  const host = b.closest('dt, dd, li, p, h2, h3, .th-fig, .g3-layer, .bs-you, .g3-sure-head');
  if (!host || /^H\d$/.test(host.tagName)) return '';   // (a heading names its whole card, and the part's own title already says that)
  // (read in the page's order, without the “?”s, the other buttons and the small print of a source; with `to`, only the words between the “?”
  //  before it and this one: a line that holds several, “its colours … · the coast · anything under about 110 km is painted”, gives each its own)
  const read = (root: Element, to?: Element): string => { let s = '', done = false;
    const walk = (e: Node, top: boolean) => { if (done) return; if (e === to) { done = true; return; }
      if (e.nodeType === 3) { s += e.textContent || ''; return; } if (e.nodeType !== 1) return; const el = e as Element;
      if (el.matches('.g3-q')) { if (to) s = ''; return; }
      if (!top && el.matches('.x, svg, small, [aria-hidden=true], button:not(.th-v), input')) return;
      s += ' '; for (const c of el.childNodes) walk(c, false); s += ' '; };
    walk(root, true); return s; };
  const q = (sel: string) => { const e = host.querySelector(sel); return e ? read(e) : ''; };
  let s = host.matches('.g3-layer') ? q('b') + ': ' + q('small')
    : host.matches('.th-fig') ? q('.th-lab') + ': ' + q('b').trim() + (/^[a-z]/.test(q('.th-line').trim()) ? ' ' : '. ') + q('.th-line')   // (“21% of the continents…” is one sentence)
    : host.tagName === 'DT' && host.nextElementSibling?.tagName === 'DD' ? read(host) + ': ' + read(host.nextElementSibling)
    : host.tagName === 'DD' && host.previousElementSibling?.tagName === 'DT' ? read(host.previousElementSibling) + ': ' + read(host, host.querySelectorAll('.g3-q').length > 1 ? b : undefined)
    : read(host, host.querySelectorAll('.g3-q').length > 1 ? b : undefined);
  s = s.replace(/\s+/g, ' ').replace(/ ([,.;:!?)’”])/g, '$1').replace(/([(“‘]) /g, '$1').replace(/: [\s·,;—–-]+/, ': ').replace(/\.\.$/, '.').trim();
  if (s.length > 140) s = s.slice(0, 140).replace(/\s+\S*$/, '') + '…';
  s = s.replace(/^[\s·,;:—–-]+/, '').replace(/[\s,;:·—–-]+(…?)$/, '$1');
  return s.length >= 3 ? s : '';
}

/** a small “?” beside a thing, opening the part of the account that explains it (and handing over the line it sits on, saidBy) */
export function Q({ id, onOpen, label }: { id: HowId; onOpen: (id: HowId, said?: string) => void; label?: string }) {
  return <button type="button" className="g3-q" onClick={e => { e.stopPropagation(); onOpen(id, saidBy(e.currentTarget)); }} aria-label={'How is this made? ' + (label || HOW_TITLE[id])} title={'How is this made? ' + (label || HOW_TITLE[id])}>?</button>;
}
