// Standing in the scene (walk/stage.ts draws it, walk/laetoli.ts is what happens): follow the walkers, or look out through the eyes of one of them. Drag to look round.
import { useEffect, useRef, useState } from 'react';
import { Stage, type Eye } from './walk/stage';
import { leader, plants, SUN, TURN, WALK, Walk as Day } from './walk/laetoli';
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
declare global { interface Window { __walk?: { set(t: number, how?: { view?: 'follow' | 'eyes'; yaw?: number; pitch?: number; now?: boolean }): void; day: Day } } }
export function WalkView({ onBack }: { onBack: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), [view, setView] = useState<'follow' | 'eyes'>('follow'), viewRef = useRef(view); viewRef.current = view;
  useEffect(() => { const c = cv.current!; const S = new Stage(c), day = new Day(); S.plant(plants()); const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let raf = 0, last = 0, t = still ? 40 : 0, yaw = 0, pitch = 0, held = false;
    const fit = () => { const d = Math.min(1.75, devicePixelRatio || 1); c.width = Math.round(c.clientWidth * d); c.height = Math.round(c.clientHeight * d); };
    const eye = (): Eye => { const u = t % TURN, L = leader(u), k = viewRef.current; if (k === 'eyes') { const b = day.beings()[2]; return { at: [b.x, 1.2 + 0.018 * Math.sin(b.N.phase! * Math.PI * 4), b.z], yaw, pitch: pitch - 0.10, fov: 1.15 }; }
      const e = sm(WALK - 6, WALK + 8, u), r = 5.6, a = yaw - 0.36; return { at: [L[0] - 0.55 - Math.sin(a) * r, 1.5 - 0.3 * e, L[2] + 0.5 + Math.cos(a) * r], yaw: a + 0.03, pitch: pitch - 0.10 - 0.16 * e, fov: 1.0 }; };
    const draw = (now = false) => { fit(); const u = t % TURN; day.to(u); const B = day.beings(), E = eye(); const end = sm(WALK + 4, WALK + 14, u); S.draw(E, { sun: SUN, ash: 0.10 + 0.9 * sm(WALK + 12, TURN - 6, u), wet: 1 - end, age: 0, t, gone: end }, viewRef.current === 'eyes' ? B.filter((_, i) => i !== 2) : B, day.prints, now); };
    const loop = (n: number) => { raf = requestAnimationFrame(loop); if (held) return; const dt = Math.min(0.1, (n - last) / 1000); last = n; if (!still) t += dt; draw(); }; raf = requestAnimationFrame(loop);
    let px = 0, py = 0, on = -1; const dn = (e: PointerEvent) => { on = e.pointerId; px = e.clientX; py = e.clientY; c.setPointerCapture(on); }, mv = (e: PointerEvent) => { if (e.pointerId !== on) return; yaw -= (e.clientX - px) * 0.0042; pitch = cl(pitch + (e.clientY - py) * 0.003, -0.5, 0.6); px = e.clientX; py = e.clientY; }, up = () => { on = -1; }; c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    window.__walk = { day, set(q, how = {}) { held = true; t = q; yaw = how.yaw ?? 0; pitch = how.pitch ?? 0; if (how.view) viewRef.current = how.view; draw(how.now ?? true); } };
    return () => { cancelAnimationFrame(raf); delete window.__walk; S.end(); }; }, []);
  return <div style={{ position: 'fixed', inset: 0, background: '#cbc5b7' }}><canvas ref={cv} style={{ width: '100%', height: '100%', touchAction: 'none', display: 'block' }} /><button className="dio-back" onClick={onBack} style={{ position: 'absolute', left: 12, top: 12 }}>‹</button><button style={{ position: 'absolute', right: 12, bottom: 20 }} onClick={() => setView(view === 'eyes' ? 'follow' : 'eyes')}>{view === 'eyes' ? 'Walk behind them' : 'Through their eyes'}</button></div>;
}
