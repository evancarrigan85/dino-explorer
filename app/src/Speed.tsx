// How fast the clock runs (Evan, 23 Dec 2026: “And a speed slider / toggle to speed up time”): a small button that says the speed; a tap opens a slider with a few
// marked stops, and the button beside it goes back to real speed. The scenes and the moving plates both use it. Only the clock changes: what happens stays the same.
import { useEffect, useRef, useState } from 'react';
export const RATES = [0, 1, 2, 4, 8];
const said = (r: number) => r === 0 ? 'Stopped' : r === 1 ? 'Real speed' : r + ' times as fast';
export function Speed({ rate, onRate, rates = RATES, word = 'Speed of time', real }: { rate: number; onRate: (r: number) => void; rates?: number[]; word?: string; real?: string }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLSpanElement>(null), say = (r: number) => r === 1 && real ? real : said(r), i = Math.max(0, rates.indexOf(rate));
  useEffect(() => { if (!open) return; const off = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; addEventListener('pointerdown', off); return () => removeEventListener('pointerdown', off); }, [open]);
  return <span className={'speed' + (open ? ' open' : '')} ref={box}>
    {open && <span className="speed-pop" role="group" aria-label={word}><b>{say(rate)}</b>
      <input type="range" min={0} max={rates.length - 1} step={1} value={i} onChange={e => onRate(rates[+e.target.value])} aria-label={word} aria-valuetext={say(rate)} />
      <span className="speed-at">{rates.map(r => <button key={r} onClick={() => onRate(r)} aria-pressed={r === rate} aria-label={say(r)}>{r === 0 ? '❚❚' : r + '×'}</button>)}</span></span>}
    <button className="speed-go" aria-expanded={open} aria-label={word + ': ' + say(rate).toLowerCase()} onClick={() => setOpen(o => !o)}>{rate === 0 ? '❚❚' : rate + '×'}</button></span>;
}
