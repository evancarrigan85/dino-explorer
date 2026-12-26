// A thumb, a mouse, the keys or a game pad, made into one plain note (docs/VISIT.md, “The controls”). It knows no game: only which way, how fast, where on the picture was tapped, and which button was pressed. Whoever is steered reads one note a
// step (`read`) and does what it likes with it. Up is away from us and right is right, always; nothing needs two things at once.
//   const H = new Hands(picture, { onRing }); … each step: const n = H.read(now); … H.end();
// To steer an animal in the scenes from above with it (diorama/live.ts, “Be one of these animals”), an adapter of a few lines is enough: docs/VISIT.md says which.

/** which way (x: right, y: away from us, together 1 long), how much of a walk it is (0.35 to 1), and whether it is a run */
export interface Push { x: number; y: number; much: number; run: boolean }
/** what there is to do at this step. `to`: a place on the picture that was tapped, shares of it from its top left corner. The others are true once for each press */
export interface Note { move: Push | null; to: [number, number] | null; act: boolean; call: boolean; next: boolean; leave: boolean }
export const NOTHING: Note = { move: null, to: null, act: false, call: false, next: false, leave: false };
/** where the ring stands and where the thumb is on it, pixels from the picture's top left corner; null: no thumb */
export type Ring = { x: number; y: number; dx: number; dy: number; run: boolean } | null;
/** pixels: nothing under STILL; a run from RUN on, and a walk again under WALK; the ring goes after a thumb that is further off than FAR; so near the glass's edge a touch is the phone's own; a tap is shorter than TAP and moves less than SLIP */
export const FEEL = { STILL: 12, WALK: 48, RUN: 56, FAR: 62, EDGE: 20, TAP: 0.5, SLIP: 10, /* seconds an arrow is held before it is a run */ GROW: 1.2 };
const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };

export class Hands {
  private thumb: { id: number; x: number; y: number; x0: number; y0: number; t: number; far: number; px: number; py: number; run: boolean } | null = null; private others = new Map<number, { x: number; y: number; t: number; far: number }>();
  private keys = new Map<string, number>(); private shift = false; private once: Partial<Record<'act' | 'call' | 'next' | 'leave', boolean>> = {}; private tap: [number, number] | null = null; private pad: boolean[] = []; private padRun = false; private off: (() => void)[] = []; private rect: DOMRect | null = null;
  /** `stirred`: something came in (wake the picture); `onRing`: draw the thumb, at once; `tab`: may Tab go to the next one here, or on to the buttons; `awake`: may it listen at all */
  constructor(private el: HTMLElement, private o: { onRing?: (r: Ring) => void; stirred?: () => void; tab?: () => boolean } = {}) {
    const on = <K extends keyof WindowEventMap>(at: Window | HTMLElement | Document, k: K, f: (e: WindowEventMap[K]) => void, p: AddEventListenerOptions = {}) => { at.addEventListener(k, f as EventListener, p); this.off.push(() => at.removeEventListener(k, f as EventListener, p)); };
    on(el, 'pointerdown', e => this.down(e)); on(el, 'pointermove', e => this.moved(e)); on(el, 'pointerup', e => this.up(e, true)); on(el, 'pointercancel', e => this.up(e, false)); on(el, 'contextmenu' as 'pointerdown', e => e.preventDefault());
    on(window, 'keydown', e => this.key(e)); on(window, 'keyup', e => { this.keys.delete(e.code); if (e.key === 'Shift') this.shift = false; this.o.stirred?.(); }); on(window, 'blur', () => this.letGo()); on(window, 'resize', () => { this.rect = null; }); on(document, 'visibilitychange' as 'blur', () => { if (document.hidden) this.letGo(); }); on(window, 'gamepadconnected' as 'blur', () => this.o.stirred?.()); }
  end() { this.letGo(); for (const f of this.off) f(); this.off = []; }
  /** everything is let go: the page was left, or the picture changed under the hand */
  letGo() { this.thumb = null; this.others.clear(); this.keys.clear(); this.shift = false; this.o.onRing?.(null); }
  /** a button of the picture's own was pressed */
  press(what: 'act' | 'call' | 'next' | 'leave') { this.once[what] = true; this.o.stirred?.(); }
  /** something was done that did not come through here */
  stir() { this.o.stirred?.(); }
  /** is anything held? */
  get held() { return !!this.thumb?.far || this.keys.size > 0 || this.padded; }
  private padded = false;
  private box() { return this.rect ??= this.el.getBoundingClientRect(); }
  private down(e: PointerEvent) { if (e.pointerType === 'mouse' && e.button !== 0) return; const R = this.rect = this.el.getBoundingClientRect(), x = e.clientX - R.left, y = e.clientY - R.top, t = e.timeStamp / 1000; if (e.pointerType === 'touch' && (x < FEEL.EDGE || x > R.width - FEEL.EDGE || y > R.height - FEEL.EDGE || y < 4)) return; e.preventDefault(); this.el.focus({ preventScroll: true }); try { this.el.setPointerCapture(e.pointerId); } catch { /* it has gone again */ }
    if (this.thumb) { this.others.set(e.pointerId, { x, y, t, far: 0 }); return; } this.thumb = { id: e.pointerId, x, y, x0: x, y0: y, t, far: 0, px: x, py: y, run: false }; this.o.onRing?.({ x, y, dx: 0, dy: 0, run: false }); this.o.stirred?.(); }
  private moved(e: PointerEvent) { const o = this.others.get(e.pointerId), R = this.box(), x = e.clientX - R.left, y = e.clientY - R.top; if (o) { o.far = Math.max(o.far, Math.hypot(x - o.x, y - o.y)); return; } const T = this.thumb; if (!T || T.id !== e.pointerId) return; T.px = x; T.py = y; let dx = x - T.x, dy = y - T.y, l = Math.hypot(dx, dy); T.far = Math.max(T.far, Math.hypot(x - T.x0, y - T.y0));
    if (l > FEEL.FAR) { const k = (l - FEEL.FAR) / l; T.x += dx * k; T.y += dy * k; dx -= dx * k; dy -= dy * k; l = FEEL.FAR; } T.run = l > FEEL.RUN || T.run && l >= FEEL.WALK; this.o.onRing?.({ x: T.x, y: T.y, dx, dy, run: T.run }); this.o.stirred?.(); }
  private up(e: PointerEvent, good: boolean) { const R = this.box(), at = (x: number, y: number): [number, number] => [x / R.width, y / R.height], o = this.others.get(e.pointerId), t = e.timeStamp / 1000; if (o) { this.others.delete(e.pointerId); if (good && o.far < FEEL.SLIP && t - o.t < FEEL.TAP) this.tap = at(o.x, o.y); this.o.stirred?.(); return; }
    const T = this.thumb; if (!T || T.id !== e.pointerId) return; if (good && T.far < FEEL.SLIP && t - T.t < FEEL.TAP) this.tap = at(T.x0, T.y0); this.thumb = null; this.o.onRing?.(null); this.o.stirred?.(); }
  private key(e: KeyboardEvent) { if (e.ctrlKey || e.metaKey || e.altKey) return; const T = e.target as HTMLElement | null, button = !!T?.closest?.('button,a,input'); if (e.key === 'Shift') this.shift = true;
    if (e.code in ARROWS) { e.preventDefault(); if (!e.repeat) this.keys.set(e.code, performance.now() / 1000); } else if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) this.once.leave = true; } else if (e.code === 'Space' && !button) { e.preventDefault(); if (!e.repeat) this.once.act = true; } else if (e.code === 'KeyE') { if (!e.repeat) this.once.call = true; } else if (e.key === 'Tab' && !e.shiftKey && T === this.el && this.o.tab?.()) { e.preventDefault(); this.once.next = true; } else return; this.o.stirred?.(); }
  /** a game pad has no events of its own: it is asked. Is one there at all? */
  get hasPad() { return !!this.padNow(); }
  private padNow(): Gamepad | null { try { for (const p of navigator.getGamepads?.() || []) if (p?.connected) return p; } catch { /* this page may not */ } return null; }
  private padMove(): Push | null { const p = this.padNow(); if (!p) { this.padded = false; return null; } const b = (i: number) => !!p.buttons[i]?.pressed, was = this.pad, now = [0, 2, 3, 9].map(b); if (now[0] && !was[0]) this.once.act = true; if (now[1] && !was[1]) this.once.call = true; if (now[2] && !was[2]) this.once.next = true; if (now[3] && !was[3]) this.once.leave = true; this.pad = now;
    let x = p.axes[0] || 0, y = -(p.axes[1] || 0); const cx = +b(15) - +b(14), cy = +b(12) - +b(13); if (cx || cy) { x = cx; y = cy; } const l = Math.hypot(x, y); if (!(this.padded = l > 0.22)) { this.padRun = false; return null; } this.padRun = !(cx || cy) && (l > 0.9 || this.padRun && l > 0.78) || b(1) || b(7); return { x: x / l, y: y / l, much: Math.min(1, 0.35 + 0.65 * (l - 0.22) / 0.55), run: this.padRun }; }
  /** the note for this step; each press is in one note only */
  read(now = performance.now()): Note { const P = this.padMove(), T = this.thumb, o = this.once; this.once = {}; const to = this.tap; this.tap = null; let move: Push | null = null;
    if (T) { const dx = T.px - T.x, dy = T.y - T.py, l = Math.hypot(dx, dy); if (l >= FEEL.STILL) move = { x: dx / l, y: dy / l, much: Math.min(1, 0.35 + 0.65 * (l - FEEL.STILL) / (FEEL.WALK - FEEL.STILL - 6)), run: T.run }; }
    if (!move && this.keys.size) { let x = 0, y = 0, first = 1e9; for (const [k, t] of this.keys) { x += ARROWS[k][0]; y += ARROWS[k][1]; first = Math.min(first, t); } x = Math.sign(x); y = Math.sign(y); const l = Math.hypot(x, y); if (l) move = { x: x / l, y: y / l, much: 1, run: this.shift || now / 1000 - first > FEEL.GROW }; }
    move ??= P; return { move, to, act: !!o.act, call: !!o.call, next: !!o.next, leave: !!o.leave }; }
}
