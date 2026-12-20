// “How sure are we?” on the living globe (the evidence lens; docs/PLAN.md, 14 Dec 2026, idea 1). The atlas's paintings can be questioned
// (Sure.tsx): a slider turns what the artist imagined, then what scientists reason from clues, back into pencil, leaving what the rocks record.
// The globe had nothing like it, though most of a beautiful globe is worked out, not found. Here the same slider, with the same three stops:
// first what is painted fades (everything finer than the maps' one degree, and the Ice Age ice sheets' height), then what is worked out from
// clues goes to pencil (where the land lay, how high, its coasts, colours, seas and ice), and what was found stays in colour — the fossil finds
// and the climate rocks of the time, and the animals' sites — with today's land as satellites measured it. The words are made from the moment.
import type { ReactNode } from 'react';

export const SURE_STOPS = ['The whole globe', 'Without what is painted', 'Only what was found'];
const SURE_SHORT = ['As drawn', 'No paint', 'Only finds'];   // (a phone's narrow bar)

export interface SureCtx { t: number; deep: boolean; finds: number | null; rocks: number | null; today: boolean; iceAge: boolean; life: number | null; inside?: boolean }

/** the words for the lens at value v (0 the whole globe, 1 without what is painted, 2 only what was found), long and short (a phone has a line) */
export function sureWords(v: number, c: SureCtx): { long: string; short: string } {
  const w = sureWords0(v, c); if (!c.inside || v < 1.5) return w;
  // (beneath the ground: the Earth's insides are all worked out, from earthquake waves, so the cut goes to pencil at every moment, today too)
  return { long: w.long + ' Beneath the ground is all pencil: it is worked out from earthquake waves, and nobody has seen it.', short: w.short + ' The Earth’s inside: all worked out, never seen.' };
}
function sureWords0(v: number, c: SureCtx): { long: string; short: string } {
  const stop = v < 0.5 ? 0 : v < 1.5 ? 1 : 2;
  if (stop === 0) return { long: 'Everything as this globe draws it. Slide to see how much of it was found, how much was worked out from clues, and how much is painted.',
    short: 'Everything as drawn. Slide to see how much was found.' };
  if (stop === 1) return { long: 'Gone: what is painted — everything smaller than the maps’ one degree (about 110 km): the bumps of the hills, the small bays and headlands, '
      + 'the patches where one kind of land meets another' + (c.iceAge ? ', and the height of the ice sheets' : '') + '. What is left is the plate model and the maps of the time, as they are.',
    short: 'Gone: the painted detail below the maps’ 110 km' + (c.iceAge ? ', and the ice sheets’ height' : '') + '.' };
  if (c.today) return { long: 'Today almost all of it is measured — the land as satellites saw it, the heights and the sea floor from surveys and soundings — so it stays in colour. '
      + 'Go back in time and see how much turns to pencil.', short: 'Today almost all of it is measured, so it stays in colour.' };
  if (c.deep) return { long: 'In pencil: all of the land. Before 540 million years ago this globe has only the plate model’s land, worked out from the magnetism of old '
      + 'rocks and how they match across the oceans. No fossil finds or climate rocks are placed on it yet' + (c.life ? '; only the sites of the living things on this atlas’s cards.' : '.'),
    short: 'In pencil: all of the land. No finds are placed here yet' + (c.life ? ', only the cards’ sites.' : '.') };
  const n = (x: number | null, one: string, many: string) => x == null ? 'the ' + many : `${x.toLocaleString('en')} ${x === 1 ? one : many}`;
  const found = [c.finds !== 0 ? n(c.finds, 'fossil find', 'fossil finds') : '', c.rocks !== 0 ? n(c.rocks, 'climate rock', 'climate rocks') : ''].filter(Boolean);
  return { long: 'In pencil: what scientists worked out from clues — where the land lay (the plate model), how high it stood and where the seas were (the maps of the time), '
      + 'its colours (a sketch from the climate and its rocks)' + (c.iceAge ? ', and the ice sheets, drawn between what the ice left behind' : ', and the ice') + '. '
      + (found.length ? 'In colour: what was found — ' + found.join(' and ') + ' of this time' + (c.life ? ', and the animals’ sites' : '') + ', each where the plate model puts its rock.'
        : 'Nothing found of this time is in this atlas’s records.'),
    short: found.length ? 'In colour: only what was found — ' + found.join(', ') + '.' : 'In pencil: what was worked out. Nothing found here yet.' };
}

/** the lens's bar: a slider with its three stops, the words for where it stands, a “?” and a way to close it (which puts the whole globe back) */
export function SurePanel({ v, onChange, onClose, words, help, phone, marks }: { v: number; onChange: (v: number) => void; onClose: () => void; words: { long: string; short: string };
    help: ReactNode; phone: boolean; marks?: ReactNode }) {
  return <div className="g3-sure" role="group" aria-label="How sure are we?">
    <div className="g3-sure-head"><b>How sure are we?</b>{help}<button className="x" onClick={onClose} aria-label="Close, and show the whole globe">✕</button></div>
    <input type="range" min={0} max={2} step={0.01} value={v} onChange={e => onChange(+e.target.value)} aria-label="From the whole globe to only what was found"
      aria-valuetext={SURE_STOPS[v < 0.5 ? 0 : v < 1.5 ? 1 : 2]} />
    <div className="g3-sure-stops">{SURE_STOPS.map((w, i) => <button key={i} aria-pressed={Math.abs(v - i) < 0.5} aria-label={w} onClick={() => onChange(i)}>{phone ? SURE_SHORT[i] : w}</button>)}</div>
    <p aria-live="polite">{phone ? words.short : words.long}</p>
    {/* (a phone leaves out the legend the lens brings, so its marks are named here, in one line; the blind judges, 17 Dec 2026: “the marks have no key”) */}
    {phone && marks && <p className="g3-sure-key" aria-label="The marks on the globe">{marks}</p>}
  </div>;
}
