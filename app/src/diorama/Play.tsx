// The screen while the reader is one of the animals (diorama/you.ts has the rules; Evan, 22 Dec 2026: “Can the user control one? Like a mini don't starve?”).
// Four needs in words and bars, the day going by, one line that says what is happening, and named marks on the picture: you, where you are going, the nearest
// food and water, and whoever is coming for you. What is the evidence's and what is only the game's is said at the end of every day.
import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import type { Scene } from './scene';
import type { Told } from './you';
import { drawnAs } from '../creatures';
import { Creature } from '../creatures/Creature';
import { Badge } from '../Evidence';

export interface PlayApi { told(): Told | null; near(what: 'food' | 'water'): [number, number] | null; sprint(on: boolean): void; rest(): void; stand(): void; pounce(): void; another(): void; leave(): void }
/** where a place of the ground is on the screen; set by the picture each time it is drawn */
export type Hud = (at: (x: number, y: number) => [number, number], w: number, h: number, tall: number) => void;

const plural = (n: number, one: string, many: string) => n === 1 ? one : n + ' ' + many;
const LOW = 0.2, short = (n: string) => /^(an?|the) |^Tiny|^Giant/.test(n) ? n.replace(/^(an?|the) /, '') : / [a-z]+$/.test(n) && n.split(' ').length === 2 && /^[A-Z][a-z]+(us|is|on|ax|as|es|er|a|ops|or|ia) /.test(n) ? n.split(' ')[0] : n;   // (Edmontosaurus annectens: the first name is enough on a mark)
function Need({ name, v }: { name: string; v: number }) {
  return <div className={'pl-need' + (v < LOW ? ' low' : '')} role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}><span>{name}</span><i><b style={{ width: Math.round(v * 100) + '%' }} /></i></div>;
}
export function Play({ name, api, hud, onLeave, onChoose }: { name: string; api: PlayApi; hud: MutableRefObject<Hud | null>; onLeave: () => void; onChoose: () => void }) {
  const [s, set] = useState<Told | null>(() => api.told()), top = useRef<HTMLDivElement>(null), foot = useRef<HTMLDivElement>(null), night = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLSpanElement>(null), goal = useRef<HTMLSpanElement>(null), food = useRef<HTMLSpanElement>(null), water = useRef<HTMLSpanElement>(null), foe = useRef<HTMLSpanElement>(null), prey = useRef<HTMLSpanElement>(null), spots = useRef<{ food: [number, number] | null; water: [number, number] | null }>({ food: null, water: null });
  useEffect(() => { const f = () => set(api.told()); f(); const h = setInterval(f, 150); return () => clearInterval(h); }, [api]);
  // the nearest food and water, looked for again as it moves and as plants are eaten bare: one of them each second
  useEffect(() => { let n = 0, was = ''; const f = () => { const t = api.told(); if (!t || t.over) return; const w = n++ % 2 ? 'water' : 'food', key = t.at.map(v => Math.round(v / 1.5)).join(); if (w === 'water' && (t.need.water == null || was === key && spots.current.water)) return; if (w === 'water') was = key; spots.current[w] = api.near(w); }; f(); f(); const h = setInterval(f, 1000); return () => clearInterval(h); }, [api]);
  useEffect(() => { hud.current = (at, w, h, tall) => { const t = api.told(); if (!t) return; const T = (top.current?.offsetHeight || 90) + 22, B = h - (foot.current?.offsetHeight || 120) - 18, [mx, my] = at(t.at[0], t.at[1]);
      const put = (e: HTMLSpanElement | null, p: [number, number] | null, lift = 0) => { if (!e) return; if (!p) { e.style.visibility = 'hidden'; return; } const [x, y] = at(p[0], p[1]), hw = e.offsetWidth / 2 + 8, dx = x - mx, dy = y - lift - my; let k = 1, lie = 0; if (dx > 0) k = Math.min(k, (w - hw - mx) / dx); if (dx < 0) k = Math.min(k, (hw - mx) / dx); if (dy > 0) k = Math.min(k, (B - my) / dy); if (dy < 0) k = Math.min(k, (T - my) / dy); const off = k < 1; k = Math.max(0, k); if (off && Math.abs(dx * k) < hw + 34 && Math.abs(dy * k + 8) < tall / 2 + 26) lie = tall / 2 + 30;
        e.style.visibility = 'visible'; e.classList.toggle('off', off); e.style.transform = `translate(${(mx + dx * k).toFixed(1)}px, ${(my + dy * k + lie).toFixed(1)}px) translate(-50%, -50%)`; const i = e.querySelector('i'); if (i) i.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(2)}rad)`; const d = e.querySelector('small'); if (d) d.textContent = off ? Math.round(Math.hypot(p[0] - t.at[0], p[1] - t.at[1])) + ' m' : ''; };
      const live = !t.over, far = (p: [number, number] | null, q: [number, number] | null, m: number) => !!p && (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > m), N = spots.current, F = far(N.food, t.at, 3) && far(N.food, t.goal, 1.5) ? N.food : null, U = far(N.water, t.at, 3) && far(N.water, t.goal, 1.5) ? N.water : null; put(you.current, live ? t.at : null, tall + 16); put(goal.current, live && !t.after ? t.goal : null); put(food.current, live && !t.can.eat ? F : null, 14); put(water.current, live && !t.can.drink ? U : null, -14); put(prey.current, live && !t.hunter ? t.after ? [t.after.x, t.after.y] : t.quarry && !t.doing ? [t.quarry.x, t.quarry.y] : null : null, tall * 0.55 + 16); put(foe.current, live && t.hunter ? [t.hunter.x, t.hunter.y] : null, tall * 0.8 + 16);
      if (night.current) { const f = t.f; night.current.style.opacity = String(t.over === 'dark' ? 1 : Math.max(0, (f - 0.72) / 0.28) ** 1.4); night.current.classList.toggle('late', f > 0.5); } }; return () => { hud.current = null; }; }, [api, hud]);
  if (!s) return null; const a = /^(an? )/.test(name) ? '' : /^[AEIOU]/.test(name) ? 'an ' : 'a ', kind = a + name;
  const did = [s.did.ate ? 'ate ' + plural(s.did.ate, 'once', 'times') : 'never ate', s.need.water == null ? '' : s.did.drank ? 'drank ' + plural(s.did.drank, 'once', 'times') : 'never drank', s.did.caught ? 'caught ' + plural(s.did.caught, 'one animal', 'animals') : '', 'walked ' + Math.round(s.did.m) + ' metres'].filter(Boolean), told = did.slice(0, -1).join(', ') + ' and ' + did[did.length - 1];
  return <div className="play" data-over={s.over || ''}>
    <div className="pl-night" ref={night} aria-hidden="true" />
    <div className="pl-marks" aria-hidden="true">
      <span ref={food} className="pl-mark food">{s.meat && !s.plants ? 'A body to eat' : s.meat ? 'Food' : 'Fresh plants'}<small /><i>→</i></span>
      {s.need.water != null && <span ref={water} className="pl-mark water">Water<small /><i>→</i></span>}
      <span ref={prey} className={'pl-mark prey' + (s.after ? ' on' : '')}>{s.after ? { creep: 'Creeping up on ', chase: 'Chasing ', charge: 'Charging at ' }[s.after.how] + short(s.after.name) : s.quarry ? 'Hunt ' + short(s.quarry.name) : ''}<small /><i>→</i></span>
      <span ref={foe} className="pl-mark foe">{s.hunter?.name || ''}<small /><i>→</i></span>
      <span ref={goal} className="pl-goal"><b /><em>{s.run ? 'run here' : 'go here'}</em></span>
      <span ref={you} className="pl-you">You</span>
    </div>
    <div className="pl-top" ref={top}>
      <div className="pl-line"><button className="dio-back" onClick={onLeave} aria-label="Stop playing and go back to watching">‹</button><h1>{name.replace(/^an? (.)/, (_, l) => l.toUpperCase())}</h1>
        <div className="pl-day" role="meter" aria-label={'Day ' + s.day} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.f * 100)}><span>Day {s.day}</span><i><b style={{ left: Math.round(s.f * 100) + '%' }} /></i><span>Dark</span></div></div>
      <div className="pl-needs"><Need name="Food" v={s.need.food} />{s.need.water != null && <Need name="Water" v={s.need.water} />}<Need name="Strength" v={s.need.strength} /><Need name="Health" v={s.need.health} /></div>
    </div>
    <div className="pl-foot" ref={foot}>
      <p className={'pl-say' + (s.urgent ? ' urgent' : '')} role="status">{s.say || (s.goal ? (s.run ? 'Running.' : 'Walking.') : s.meat ? 'Tap an animal to hunt it, or tap where you want to go.' : 'Tap where you want to go. Tap twice to run.')}</p>
      <div className="pl-do">
        {s.can.face && <button className="face" onClick={() => api.stand()}>Turn and face it</button>}
        {s.meat && !s.can.face && (s.chasing || s.quarry) && <button className="hunt" onClick={() => api.pounce()} aria-label={s.chasing ? 'Give up chasing ' + s.chasing : 'Hunt the nearest: ' + s.quarry!.name}>{s.chasing ? 'Give up' : 'Hunt'}</button>}
        <button aria-pressed={s.run} onClick={() => api.sprint(!s.run)}>{s.run ? 'Walk' : 'Run'}</button>
        {!s.can.face && <button aria-pressed={s.doing === 'rest'} disabled={!s.can.rest && s.doing !== 'rest'} onClick={() => api.rest()}>{s.doing === 'rest' ? 'Get up' : 'Lie down'}</button>}
      </div>
    </div>
    {s.over && <div className="pl-end" role="dialog" aria-label="The day is over">
      <h2>{s.over === 'dark' ? (s.day > 1 ? 'You lasted ' + s.day + ' days.' : 'You lasted the day.') : s.over === 'caught' ? s.by + ' caught you.' : s.over === 'thirsty' ? 'You ran out of water.' : 'You ran out of food.'}</h2>
      <p>As {kind} you {told}.{s.over === 'caught' ? ' Your body will feed others.' : ''}</p>
      <div className="pl-do">{s.over === 'dark' && <button className="face" onClick={() => { api.another(); set(api.told()); }}>Another day</button>}<button className={s.over === 'dark' ? '' : 'face'} onClick={onChoose}>{s.over === 'dark' ? 'Be another animal' : 'Try again'}</button><button onClick={onLeave}>Back to watching</button></div>
      <p className="pl-true"><Badge s="inferred" /> What each animal ate, and who hunted whom, is worked out from fossils.</p>
      <p className="pl-true"><Badge s="imagined" /> How fast you get hungry, a day of three and a half minutes, and how a bite is taken are only this game’s.</p>
    </div>}
  </div>;
}
/** which animal to be: those of the scene that find their own way about it */
export function Choose({ scene, onPick, onClose }: { scene: Scene; onPick: (name: string) => void; onClose: () => void }) {
  const g = scene.grid!.animals, list = scene.cast.filter(c => g[c.name] && drawnAs(c.name)), eats = (n: string) => { const a = g[n]; return a.feed ? (a.graze || a.browse ? 'Eats plants and meat' : 'Hunts, and eats bodies') : 'Eats plants'; };
  return <aside className="dio-card pl-pick" aria-label="Which animal will you be?">
    <button className="x" aria-label="Close" onClick={onClose}>×</button><h2>Which one will you be?</h2>
    <p>Find food and water, rest, keep clear of hunters, and last until dark.</p>
    <ul>{list.map(c => <li key={c.name}><button onClick={() => onPick(c.name)}><Creature id={drawnAs(c.name)!.id} fps={12} /><b>{c.name.replace(/^an? (.)/, (_, l) => l.toUpperCase())}</b><span>{eats(c.name)}</span></button></li>)}</ul>
  </aside>;
}
