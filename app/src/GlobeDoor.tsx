// The front door (Evan's brief, 21 Dec 2026: “On opening, a few famous sites one tap away, before layers or timeline controls, with the globe
// turning to each”). A row of the famous places that have a story, oldest first, each a small still piece of its own view from above, drawn in
// code. A tap turns the globe to the place's moment and opens its card. It stands in the first visit's panel and goes with it; the same places
// are in “Take me to…”.
import sitesJson from './content/sites.json';
import type { Site } from './types';
import { DioramaStrip } from './DioramaStrip';

export const DOORS = (sitesJson as unknown as Site[]).filter(s => s.story && s.dio).sort((a, b) => b.t - a.t);
export function GlobeDoor({ onGo }: { onGo: (id: string) => void }) {
  return <ul className="g3-door" aria-label="Famous places, oldest first">{DOORS.map(s => <li key={s.id}>
    <button data-place={s.id} aria-label={s.name + ', ' + s.t + ' million years ago'} onClick={() => onGo(s.id)}><DioramaStrip id={s.id} label="" still /><b>{s.story!.short || s.name.replace(/^The /, '')}</b><span>{s.t} million</span></button></li>)}</ul>;
}
