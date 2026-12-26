// What the hands see of the controls (docs/VISIT.md): the ring where the thumb landed, one large button for the right thumb and a smaller one over it. It knows no game: it is told what stands on the buttons, and hands every press to engine/hands.ts. Both
// lie clear of the phone's own edges, 16 px apart, and answer as the finger comes down.
import { useRef, type ReactNode, type RefObject } from 'react';
import type { Hands, Ring } from './hands';

/** draws the ring at once, with no page work between the finger and it */
export function ringOn(e: HTMLElement | null, r: Ring) { if (!e) return; if (!r) { e.dataset.on = 'false'; return; } const s = e.style, k = e.firstElementChild as HTMLElement | null; e.dataset.on = 'true'; e.dataset.run = String(r.run); s.transform = `translate(${r.x}px,${r.y}px)`; if (k) k.style.transform = `translate(${r.dx}px,${r.dy}px)`; }
/** one button: pressed as the finger comes down; by a key or a screen reader, when it is clicked. While it is down, `hold` says so */
export function Press({ on, hold, name, keys, className, children }: { on: () => void; hold?: (down: boolean) => void; name: string; keys: string; className: string; children: ReactNode }) { const at = useRef(-1e9), up = () => hold?.(false);
  return <button type="button" className={className} aria-label={name} aria-keyshortcuts={keys} onContextMenu={e => e.preventDefault()} onPointerDown={e => { if (e.button) return; at.current = e.timeStamp; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone again */ } on(); hold?.(true); }} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onClick={e => { if (e.timeStamp - at.current > 1200 || e.detail === 0) on(); }}>{children}<kbd aria-hidden="true">{keys}</kbd></button>; }
export function Pad({ ring, hands, act, call, hold }: { ring: RefObject<HTMLDivElement | null>; hands: () => Hands | null; act: { name: string; face: ReactNode }; call: { name: string; face: ReactNode }; hold: (down: boolean) => void }) {
  return <><div className="pad-ring" ref={ring} aria-hidden="true"><i /></div><div className="pad-hands"><Press className="pad-call" name={call.name} keys="E" on={() => hands()?.press('call')}>{call.face}</Press><Press className="pad-act" name={act.name} keys="Space" on={() => hands()?.press('act')} hold={hold}>{act.face}</Press></div></>; }
