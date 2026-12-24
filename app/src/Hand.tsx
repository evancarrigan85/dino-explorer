// While a fern is held out (engine/fern.ts): the page steps back, and there is only what is happening, in words, and the one thing you can do about it. Nothing counts down and nothing is won: you hold still, and see who comes.
export interface Holding { /** in your hand still? */ out: boolean; /** what is going on */ says: string }
export function Hand({ now, calm, onDown, onNext }: { now: Holding; calm: boolean; onDown: () => void; onNext: () => void }) {
  return <div className="hand" role="group" aria-label="You are holding out a fern">
    <p className="dio-land hand-say" role="status">{now.says || ' '}</p>
    <div className="hand-do">{calm && <button className="walk-next" onClick={onNext}>Next moment</button>}{now.out && <button className="walk-next hand-down" onClick={onDown}>Put it down</button>}</div></div>; }
