// “Take me to…” (Evan, 15 Dec 2026: “Search and shareable links”): one box for everything the living globe holds — a moment, a period, an
// animal, a town, an eruption or an impact, a painting, an empire or a belief, and the firsts and lasts of life (when the first flowers or the
// last trilobites are found). Each answer moves the globe there and opens its card. Before anything is typed it offers the famous moments,
// which used to be a row of their own in the time panel. Matching is by the start of a word, ignoring case and accents; nothing is sent anywhere.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

export type FindKind = 'moment' | 'period' | 'animal' | 'town' | 'volcano' | 'impact' | 'painting' | 'empire' | 'belief' | 'first' | 'last' | 'inside';
// (word: what kind of thing, where the kind's own word would be wrong: a tree is no “Animal”; '' for none)
export interface FindItem { less?: number;   // (counted down: a place comes before the food web that carries its name)
  kind: FindKind; label: string; sub: string; keys?: string; go: () => void; color?: string; pic?: string; word?: string }
const KIND: Record<FindKind, [string, number]> = {   // its word in the list, and how it ranks among answers that match as well
  moment: ['Moment', 9], period: ['Period', 8], painting: ['Painting', 7], town: ['Town', 6], animal: ['Animal', 6], volcano: ['Eruption', 5],
  impact: ['Impact', 5], first: ['First', 5], last: ['Last seen', 5], empire: ['Empire', 4], belief: ['Belief', 4], inside: ['Layer', 5] };
/** lower case, no accents, words only */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** how well an answer matches what was typed (0: not at all): every word typed must begin a word of it; the more of its name, the better */
export function score(q: string, it: { label: string; keys?: string; kind: FindKind; less?: number }) {
  // (a plural typed finds the singular: “flowers” finds “Flowering plants”, “trilobites” finds “Trilobites”)
  const words = fold(q).split(' ').filter(Boolean).map(w => w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w); if (!words.length) return 0;
  const name = fold(it.label), all = ' ' + name + ' ' + fold(it.keys || '') + ' ', qq = words.join(' ');
  if (!words.every(w => all.includes(' ' + w))) return 0;
  const base = name === qq ? 100 : name.startsWith(qq) ? 85 : (' ' + name).includes(' ' + qq) ? 70 : words.every(w => (' ' + name).includes(' ' + w)) ? 55 : 35;
  return base + KIND[it.kind][1] - Math.min(8, name.length / 12) - (it.less || 0);
}

export function GlobeFind({ items, start, onClose }: { items: FindItem[]; start: FindItem[]; onClose: () => void }) {
  const [q, setQ] = useState(''), [sel, setSel] = useState(0), box = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const found = useMemo(() => { if (!fold(q)) return start;
    return items.map(it => [score(q, it), it] as const).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, it]) => it); }, [q, items, start]);
  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => { const el = list.current?.children[sel] as HTMLElement | undefined; el?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  const go = (it: FindItem) => { onClose(); it.go(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setSel(i => Math.min(found.length - 1, i + 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setSel(i => Math.max(0, i - 1)); e.preventDefault(); }
    else if (e.key === 'Enter') { if (found[sel]) go(found[sel]); e.preventDefault(); }
    else if (e.key === 'Escape') { onClose(); e.preventDefault(); }
  };
  return <div className="g3-find" role="dialog" aria-label="Take me to…">
    <div className="g3-find-box">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4.5 4.5" /></svg>
      <input ref={box} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} placeholder="An animal, a town, a time…" aria-label="Take me to"
        role="combobox" aria-expanded={found.length > 0} aria-controls="g3-find-list" aria-activedescendant={found.length ? 'g3-find-' + sel : undefined} autoComplete="off" spellCheck={false} />
      <button className="x" onClick={onClose} aria-label="Close">✕</button>
    </div>
    {!fold(q) && <p className="g3-find-hint">Try an animal (Triceratops), a town (Toronto), a time (the Permian), or “first flowers”.</p>}
    <ul ref={list} id="g3-find-list" role="listbox" aria-label="Places to go">
      {found.map((it, i) => <li key={it.kind + it.label + i} id={'g3-find-' + i} role="option" aria-selected={i === sel} className={'g3-find-it k-' + it.kind}
        onMouseEnter={() => setSel(i)} onClick={() => go(it)}>
        <i className={'g3-find-ic' + (it.pic && it.kind === 'animal' ? ' sil' : '')} style={{ ...(it.color ? { '--c': it.color } : {}), ...(it.pic ? (it.kind === 'animal' ? { '--pic': it.pic } : { backgroundImage: it.pic }) : {}) } as CSSProperties} aria-hidden="true" />
        <span><b>{it.label}</b><small>{(it.word ?? KIND[it.kind][0]) ? (it.word ?? KIND[it.kind][0]) + ' · ' : ''}{it.sub}</small></span></li>)}
      {fold(q) && !found.length && <li className="g3-find-none">Nothing on this atlas by that name. Try another word, or the name of a town nearby.</li>}
    </ul>
  </div>;
}
