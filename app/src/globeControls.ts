// How a hand moves the living globe (Evan, 16 Dec 2026: “the movement needs to be reactive and buttery smooth”).
//
// Grab the Earth: the point under the finger (or the mouse) stays under it while it drags, worked out exactly each frame, with north kept up.
// Let go while it moves and the globe glides on and slows, as a spun globe does; let go still and it stops where it is. Two fingers pinch to come
// closer or go further, and the point between them stays between them; a wheel or a trackpad does the same about the point under the pointer,
// eased over a few frames so a notched wheel does not jump. A double click comes halfway down to the point clicked.
//
// Turned like a knob (Evan, 16 Dec 2026: “One or two finger control for the knob turn style. And a reset orientation button”): two fingers that
// twist turn the globe with them, about the point between them, once they have turned it a little (so a pinch alone never tilts north); one
// finger, or the mouse, that starts on the space round the Earth turns it about its own middle, as a hand turns a dial (with a right-button drag
// or Shift held, anywhere); let go while it turns and it turns on a little and slows. Which way is north is then the reader's to choose:
// northUp() brings it back up, gently. Where north points is `roll`, the camera's turn about its line of sight (0: north up).
//
// A press on a name is a grab too (17 Dec 2026: a drag that began on a name did nothing, and the names cover a tenth of the Earth's disc in
// recorded history): the hand is listened for on the element that holds the canvas and the names. A press on a name waits; if it lets go within
// 6 px it was a tap and the name's own click opens its card; once it has moved 6 px the hand has the Earth, holding the point then under it, and
// the click that would follow is taken away. A second finger makes it a pinch at once, wherever either began.
//
// It replaces three.js's OrbitControls, whose damping made the globe trail behind the hand (it covered 7% of the way to where the hand was each
// frame, so a turn was still catching up a quarter of a second later) and whose turn was the same angle per pixel close in as far out, so near the
// ground the land ran away from the finger. The rest of the page uses it as it used that: update(dt) each frame (true if the camera moved),
// 'start', 'change' and 'end' events, autoRotate, enabled, the nearest and furthest distances.
import * as THREE from 'three';

type Kind = 'start' | 'change' | 'end';
type Pt = { x: number; y: number };
const D_EPS = 1e-6, POLE = 0.01, TAU = Math.PI * 2, TWIST = 12 * Math.PI / 180, SLOP = 6;   // (SLOP, px: a press on a name that moves this far is a grab, not a tap)
const wrap = (a: number) => a - TAU * Math.round(a / TAU);   // (an angle brought into −π…π)
const angleRound = (c: Pt, p: Pt) => Math.atan2(c.y - p.y, p.x - c.x);   // (a point's angle round another on the screen, anticlockwise as the eye sees it)

export class GlobeControls {
  enabled = true;
  autoRotate = false;
  autoRotateSpeed = 2;        // (as OrbitControls had it: a full turn in 60 s at 1)
  minDistance = 1.35;
  maxDistance = 14;
  radius = 1;                 // the sphere the hand grabs (the ground's own heights are a few hundredths above it at most)
  glide = 0.38;               // s: how quickly a flicked globe slows (its speed falls to a third in this time; a phone's list slows over about 0.5 s)
  zoomEase = 0.085;           // s: how quickly a wheel's zoom catches up
  readonly target = new THREE.Vector3();   // (always the Earth's centre)

  private on: Record<Kind, Set<() => void>> = { start: new Set(), change: new Set(), end: new Set() };
  private ptrs = new Map<number, Pt>();
  private rect: DOMRect | null = null;
  private grab: { a: THREE.Vector3 | null; at: Pt; last: Pt; dirty: boolean } | null = null;   // a: the point held (null while the hand is off the Earth)
  private pinch: { s0: number; h0: number; a: THREE.Vector3 | null; mid: Pt; last: Pt; s: number; ang0: number; ang: number; ro0: number; twist: boolean } | null = null;
  private knob: { c: Pt; last: number; sum: number; ro0: number } | null = null;   // a hand turning the globe about its middle, as a dial (sum: how far, anticlockwise)
  // a press on a name, waiting to be a tap or a grab: where it began, whether Shift was held, and what had the keyboard's focus before it
  private soft: { id: number; x: number; y: number; dial: boolean; had: Element | null } | null = null;
  private hush = 0;           // (until when a click is taken away: the one that follows a drag begun on a name; Infinity while that hand is down)
  roll = 0;                   // radians: the camera turned about its line of sight; the picture turns the other way (0: north up)
  private rollTo: number | null = null;   // (where an eased turn of north is going: northUp())
  private vro = 0;            // (a knob let go while it turned: radians a second, slowing as a glide does)
  private ro: [number, number][] = [];    // (the dial's last turns as the hand made them: time, how far it had turned)
  private zoom: { h: number; a: THREE.Vector3 | null; at: Pt } | null = null;
  private vel = { th: 0, ph: 0 };
  private samples: [number, number, number][] = [];   // (the hand's last moves: time, x, y, read as it moves, so a flick's speed does not hang on how fast frames come)
  private last = new THREE.Vector3(Infinity, 0, 0);   // (where the camera was when update() last answered)
  private lastQ = new THREE.Quaternion();
  private placed = new THREE.Vector3(Infinity, 0, 0);   // (where this last put it: if the camera is elsewhere, the page moved it, a turn to a place)
  private tmp = { o: new THREE.Vector3(), d: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), c: new THREE.Vector3() };
  private hz = new THREE.Vector3();
  private kill: () => void;
  stats = { solves: 0, worst: 0, flings: 0, let: null as null | { n: number; of: number; gap: number; grab: boolean }, soft: 0, hushed: 0 };   // (for the checks: how many grabs were solved, the largest miss in radians; grabs begun on a name, clicks taken away after one)

  /** dom: the canvas (the picture's own box, and what holds the pointer while a hand has the Earth); root: what is listened on, the canvas and
   *  whatever lies over the Earth and takes the pointer, its names (the page's cards and panels are outside it, and never turn the globe) */
  constructor(private camera: THREE.PerspectiveCamera, private dom: HTMLElement, private root: HTMLElement = dom) {
    dom.style.touchAction = 'none'; root.style.touchAction = 'none';   // (the names too: a finger that starts on one is the page's, not the browser's to scroll with)
    const opt = { passive: false } as AddEventListenerOptions;
    const down = (e: PointerEvent) => this.down(e), move = (e: PointerEvent) => this.move(e), up = (e: PointerEvent) => this.up(e);
    // (a double click or a right click on a name is the name's own, as it was)
    const wheel = (e: WheelEvent) => this.wheel(e), dbl = (e: MouseEvent) => { if (e.target === dom) this.dbl(e); }, menu = (e: Event) => { if (e.target === dom) e.preventDefault(); };
    // the click that follows a drag begun on a name never reaches the name (a tap's does; so does the keyboard's, which has no pointer: detail 0)
    const click = (e: MouseEvent) => { if (e.detail > 0 && performance.now() < this.hush) { e.stopPropagation(); e.preventDefault(); this.stats.hushed++; } };
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('wheel', wheel, opt); root.addEventListener('dblclick', dbl); root.addEventListener('contextmenu', menu); root.addEventListener('click', click, true);
    // (a mouse pressed on a name and let go outside all this, over a panel: the press is over, though nothing here saw it end)
    const away = (e: PointerEvent) => { if (this.soft && this.soft.id === e.pointerId && !(e.target instanceof Node && root.contains(e.target))) this.soft = null; };
    window.addEventListener('pointerup', away, true); window.addEventListener('pointercancel', away, true);
    this.kill = () => { window.removeEventListener('pointerup', away, true); window.removeEventListener('pointercancel', away, true); root.removeEventListener('pointerdown', down); root.removeEventListener('pointermove', move); root.removeEventListener('pointerup', up);
      root.removeEventListener('pointercancel', up); root.removeEventListener('wheel', wheel, opt); root.removeEventListener('dblclick', dbl); root.removeEventListener('contextmenu', menu); root.removeEventListener('click', click, true); };
  }
  addEventListener(k: Kind, f: () => void) { this.on[k].add(f); }
  removeEventListener(k: Kind, f: () => void) { this.on[k].delete(f); }
  private emit(k: Kind) { for (const f of this.on[k]) f(); }
  dispose() { this.kill(); this.ptrs.clear(); this.soft = null; }
  /** stop any glide or eased zoom (a glide the page starts itself takes over anyway) */
  stop() { this.vel.th = this.vel.ph = 0; this.zoom = null; this.vro = 0; this.rollTo = null; }
  get holding() { return this.ptrs.size > 0; }
  get gliding() { return !!(this.vel.th || this.vel.ph || this.zoom || this.vro || this.rollTo !== null); }
  /** north back up, eased over a fifth of a second or so the short way round (at once if `now`) */
  northUp(now = false) { this.vel.th = this.vel.ph = 0; this.vro = 0; this.roll = wrap(this.roll); if (now) { this.roll = 0; this.rollTo = null; } else this.rollTo = 0; this.emit('change'); }
  /** set which way north points (radians, as `roll`), for a shared view */
  setRoll(r: number) { this.roll = wrap(r); this.rollTo = null; this.vro = 0; this.emit('change'); }
  /** the camera's two directions across the screen at (th, ph) with the current roll: x to the right, y up */
  private basis(th: number, ph: number, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) {
    const s = Math.sin(ph); z.set(s * Math.sin(th), Math.cos(ph), s * Math.cos(th));
    x.set(z.z, 0, -z.x); if (x.lengthSq() < 1e-12) x.set(1, 0, 0); x.normalize(); y.crossVectors(z, x);   // (north up: x east, y north)
    if (this.roll) { const c = Math.cos(this.roll), sn = Math.sin(this.roll), x0 = x.clone(); x.multiplyScalar(c).addScaledVector(y, sn); y.multiplyScalar(c).addScaledVector(x0, -sn); }
  }
  /** a move across the screen as it would be with north up (for the turns that follow the hand's motion) */
  private toNorth(dx: number, dy: number): [number, number] { const c = Math.cos(this.roll), s = Math.sin(this.roll); return [dx * c + dy * s, -dx * s + dy * c]; }
  /** where the Earth's middle lies on the screen, in CSS pixels */
  centre(): Pt { const r = this.rect || (this.rect = this.dom.getBoundingClientRect()); this.camera.updateMatrixWorld(); const v = this.target.clone().project(this.camera);
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }

  // ── the camera's place as angles round the Earth (as OrbitControls: north up, θ round from +z towards +x, φ down from the north pole) ──
  private angles(p = this.camera.position) { const d = p.length() || 1; return { th: Math.atan2(p.x, p.z), ph: Math.acos(Math.max(-1, Math.min(1, p.y / d))), d }; }
  private put(th: number, ph: number, d: number) {
    ph = Math.max(POLE, Math.min(Math.PI - POLE, ph)); d = Math.max(this.minDistance, Math.min(this.maxDistance, d));
    const s = Math.sin(ph), { x, y, z } = this.tmp; this.camera.position.set(d * s * Math.sin(th), d * Math.cos(ph), d * s * Math.cos(th));
    this.basis(th, ph, x, y, z); this.camera.up.copy(y); this.camera.lookAt(this.target); this.placed.copy(this.camera.position);
  }
  /** the ray's direction through a point of the screen, in the camera's own frame (its projection, view offset included, does not change in a solve) */
  private rayCam(p: Pt, out: THREE.Vector3) {
    const r = this.rect || (this.rect = this.dom.getBoundingClientRect());
    out.set((p.x - r.left) / r.width * 2 - 1, -(p.y - r.top) / r.height * 2 + 1, 0.5).applyMatrix4(this.camera.projectionMatrixInverse);
    return out.normalize();
  }
  /** where the ray through screen point p meets the sphere, for the camera at (th, ph, d); null if it passes the Earth by */
  private hit(dc: THREE.Vector3, th: number, ph: number, d: number, out: THREE.Vector3): THREE.Vector3 | null {
    const { o, d: dir, c: x, x: y } = this.tmp, z = this.hz, R = this.radius;
    this.basis(th, ph, x, y, z); o.copy(z).multiplyScalar(d);   // (as put() places the camera)
    dir.copy(x).multiplyScalar(dc.x).addScaledVector(y, dc.y).addScaledVector(z, dc.z);
    const b = o.dot(dir), c = o.lengthSq() - R * R, disc = b * b - c;
    if (disc < 0) return null;
    return out.copy(o).addScaledVector(dir, -b - Math.sqrt(disc)).multiplyScalar(1 / R);
  }
  /** the point of the Earth under a point of the screen now (unit vector), or null */
  under(p: Pt): THREE.Vector3 | null { const A = this.angles(), dc = this.rayCam(p, new THREE.Vector3()); return this.hit(dc, A.th, A.ph, A.d, new THREE.Vector3()); }
  /** the Earth's radius on the screen, in CSS pixels, at distance d */
  pxR(d = this.camera.position.length()) { const h = (this.rect || (this.rect = this.dom.getBoundingClientRect())).height || 1, R = this.radius;
    return h / 2 / Math.tan(this.camera.fov * Math.PI / 360) * R / Math.sqrt(Math.max(1e-6, d * d - R * R)); }

  /** turn the camera (distance d kept) so that the Earth's point a lies under screen point p: Newton's method on the two angles, a few steps */
  private solve(a: THREE.Vector3, p: Pt, th: number, ph: number, d: number): [number, number] | null {
    const dc = this.rayCam(p, new THREE.Vector3()), h0 = new THREE.Vector3();
    // (the miss is measured in the plane that touches the Earth at a: two numbers, whichever way north lies there)
    const e1 = new THREE.Vector3(0, 1, 0).cross(a); if (e1.lengthSq() < 1e-8) e1.set(1, 0, 0).cross(a); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(a, e1);
    const res = (t: number, f: number): [number, number] | null => { const q = this.hit(dc, t, f, d, h0); if (!q) return null; q.sub(a); return [q.dot(e1), q.dot(e2)]; };
    let r = res(th, ph); if (!r) return null;
    // (Levenberg–Marquardt: Newton's step where it helps, a shorter, steadier one where the point is near the rim or near what north-up allows;
    // where the hand asks for a place the point cannot reach, it comes as near as it can)
    let mu = 1e-6;
    for (let it = 0; it < 12; it++) {
      const m = Math.hypot(r[0], r[1]); if (m < 1e-7) break;
      const hs = 1e-5, rt = res(th + hs, ph), rp = res(th, Math.min(Math.PI - POLE, ph + hs)); if (!rt || !rp) break;
      const j00 = (rt[0] - r[0]) / hs, j10 = (rt[1] - r[1]) / hs, j01 = (rp[0] - r[0]) / hs, j11 = (rp[1] - r[1]) / hs;
      const a00 = j00 * j00 + j10 * j10, a01 = j00 * j01 + j10 * j11, a11 = j01 * j01 + j11 * j11, g0 = j00 * r[0] + j10 * r[1], g1 = j01 * r[0] + j11 * r[1];
      let ok = false;
      for (let k = 0; k < 8; k++) {
        const b00 = a00 + mu * (a00 + 1e-9), b11 = a11 + mu * (a11 + 1e-9), det = b00 * b11 - a01 * a01; if (Math.abs(det) < 1e-18) { mu *= 10; continue; }
        let dt = -(b11 * g0 - a01 * g1) / det, dp = -(b00 * g1 - a01 * g0) / det;
        const big = Math.hypot(dt, dp); if (big > 0.6) { dt *= 0.6 / big; dp *= 0.6 / big; }
        const f = Math.max(POLE, Math.min(Math.PI - POLE, ph + dp)), rn = res(th + dt, f);
        if (rn && Math.hypot(rn[0], rn[1]) < m) { th += dt; ph = f; r = rn; ok = true; mu = Math.max(1e-9, mu / 4); break; }
        mu = mu * 8 + 1e-4;
      }
      if (!ok) break;
    }
    this.stats.solves++; this.stats.worst = Math.max(this.stats.worst, Math.hypot(r[0], r[1]));
    return [th, ph];
  }

  // ── the hand ──
  private down(e: PointerEvent) {
    if (!this.enabled || (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2)) return;
    if (!this.ptrs.size) this.hush = 0;
    // (a finger already waiting on a name, and now another: both take hold, a pinch)
    if (this.soft) { const s = this.soft; this.soft = null; if (s.id !== e.pointerId) this.adopt(s.id, { x: s.x, y: s.y }, s.dial, s.had); }
    const p = { x: e.clientX, y: e.clientY };
    if (e.target !== this.dom) {   // on a name
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // it waits: a tap is the name's own; a glide stops under it, as under any touch
      if (!this.ptrs.size) { this.soft = { id: e.pointerId, x: p.x, y: p.y, dial: e.shiftKey, had: document.activeElement }; if (this.gliding) { this.stop(); this.emit('change'); } return; }
      this.adopt(e.pointerId, p, false, document.activeElement); return;   // (a second finger, the first already holding the Earth: a pinch)
    }
    this.take(e.pointerId, p, e.button === 2 || e.shiftKey);
  }
  /** a pointer takes hold of the Earth, at p: the first grabs the point under it (or, off the Earth, turns the dial), the second makes a pinch */
  private take(id: number, p: Pt, dial: boolean) {
    try { this.dom.setPointerCapture(id); } catch { /* (a synthetic pointer) */ }
    this.ptrs.set(id, p);
    this.rect = this.dom.getBoundingClientRect(); this.stop(); this.samples = []; this.ro = [];
    if (this.ptrs.size === 1) {
      const a = this.under(p);
      // (begun on the space round the Earth, or with the right button or Shift: the globe turns about its middle with the hand, a dial)
      if (!a || dial) { const c = this.centre(); this.knob = { c, last: angleRound(c, p), sum: 0, ro0: this.roll }; this.grab = null; }
      else { this.grab = { a, at: { ...p }, last: { ...p }, dirty: false }; this.knob = null; }
      this.pinch = null; this.emit('start');
    }
    else if (this.ptrs.size === 2) this.startPinch();
  }
  /** a press that began on a name takes hold: the click that would follow it is taken away, and the name gives back the focus the press gave it */
  private adopt(id: number, p: Pt, dial: boolean, had: Element | null) {
    this.hush = Infinity; this.stats.soft++; this.dom.style.cursor = 'grabbing';   // (the canvas holds the pointer from here, so its cursor is the one shown: a closed hand, as for any grab)
    const a = document.activeElement; if (a instanceof HTMLElement && a !== had && this.root.contains(a)) a.blur();
    this.take(id, p, dial);
  }
  private startPinch() {
    const [a, b] = [...this.ptrs.values()], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, s = Math.hypot(a.x - b.x, a.y - b.y) || 1, ang = Math.atan2(a.y - b.y, b.x - a.x);
    this.pinch = { s0: s, s, h0: this.camera.position.length() - this.radius, a: this.under(mid), mid, last: { ...mid }, ang0: ang, ang, ro0: this.roll, twist: false }; this.grab = null; this.knob = null; this.samples = [];
  }
  private move(e: PointerEvent) {
    const s = this.soft;
    if (s && s.id === e.pointerId) {   // a press on a name: a grab once it has moved SLOP px, the point now under it held from here on
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < SLOP) return;
      this.soft = null; this.adopt(s.id, { x: e.clientX, y: e.clientY }, s.dial, s.had); return;
    }
    const p = this.ptrs.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (this.pinch && this.ptrs.size >= 2) { const [a, b] = [...this.ptrs.values()], P = this.pinch; P.mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; P.s = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      P.ang = P.ang0 + wrap(Math.atan2(a.y - b.y, b.x - a.x) - P.ang0);
      // (a twist turns the globe once the fingers have turned past about 12°, then from there: a pinch alone never turns north away)
      if (!P.twist && Math.abs(P.ang - P.ang0) > TWIST) { P.twist = true; P.ang0 = P.ang; P.ro0 = this.roll; } }
    else if (this.knob) {
      // (the hand's angle round the Earth's middle, added up move by move; near the middle the angle means nothing, so there it only follows)
      const K = this.knob, a = angleRound(K.c, p);
      if (Math.hypot(p.x - K.c.x, p.y - K.c.y) >= 24) { K.sum += wrap(a - K.last); this.ro.push([e.timeStamp || performance.now(), K.sum]); if (this.ro.length > 16) this.ro.shift(); }
      K.last = a;
    }
    else if (this.grab) { this.grab.at = { x: p.x, y: p.y }; this.grab.dirty = true; this.samples.push([e.timeStamp || performance.now(), p.x, p.y]); if (this.samples.length > 16) this.samples.shift(); }
    this.emit('change');
  }
  private up(e: PointerEvent) {
    if (this.soft && this.soft.id === e.pointerId) { this.soft = null; return; }   // (a tap on a name: its click follows)
    if (!this.ptrs.has(e.pointerId)) return;
    try { this.dom.releasePointerCapture(e.pointerId); } catch { /* */ }
    if ((this.grab && this.grab.dirty) || this.knob) this.step(0);   // (the last move is taken before the speed is read)
    this.ptrs.delete(e.pointerId);
    if (!this.ptrs.size && this.hush === Infinity) { this.hush = performance.now() + 400; this.dom.style.cursor = ''; }   // (the click, if one comes, comes at once)
    if (this.ptrs.size === 1) { const [p] = [...this.ptrs.values()]; this.pinch = null; this.knob = null; this.grab = { a: this.under(p), at: { ...p }, last: { ...p }, dirty: false }; this.samples = []; return; }
    if (this.ptrs.size) return;
    // a dial let go while it turned turns on a little and slows (its speed over its last tenth of a second, if it was still turning)
    if (this.knob) { const now = e.timeStamp || performance.now(), R = this.ro, n = R.length;
      if (n >= 2) { const gaps = R.slice(-4).map((s, i, a) => i ? s[0] - a[i - 1][0] : 0).slice(1).sort((x, y) => x - y), sp = gaps[gaps.length >> 1] || 16;
        const S = R.filter(s => R[n - 1][0] - s[0] <= Math.max(100, 3 * sp)), w = (S[S.length - 1][1] - S[0][1]) / Math.max(0.016, (S[S.length - 1][0] - S[0][0]) / 1000);
        if (S.length >= 2 && now - R[n - 1][0] < Math.max(60, 1.6 * sp) && Math.abs(w) > 0.6) { this.vro = -Math.max(-12, Math.min(12, w)); this.stats.flings++; } }
      this.knob = null; this.ro = []; this.rect = null; this.emit('end'); this.emit('change'); return; }
    // a flick: the hand's speed over its last tenth of a second or so, if it was still moving when it let go (not paused longer than its moves came
    // apart), carried on as the turn that keeps the middle of the disc under it. (The events' own times, when the hand made them: a page busy
    // drawing a frame hands them over late)
    const now = e.timeStamp || performance.now(), A0 = this.samples, n0 = A0.length;
    if (this.grab && n0 >= 2) {
      const gaps = A0.slice(-4).map((s, i, a) => i ? s[0] - a[i - 1][0] : 0).slice(1).sort((x, y) => x - y), sp = gaps[gaps.length >> 1] || 16;
      const s1 = A0[n0 - 1], S = A0.filter(s => s1[0] - s[0] <= Math.max(100, 3 * sp)), s0 = S[0], still = now - s1[0];
      this.stats.let = { n: S.length, of: n0, gap: Math.round(still), grab: true };
      if (S.length >= 2 && still < Math.max(60, 1.6 * sp)) {
        const dt = Math.max(0.016, (s1[0] - s0[0]) / 1000), A = this.angles(), R = this.pxR(A.d);
        let vx = (s1[1] - s0[1]) / dt, vy = (s1[2] - s0[2]) / dt; const px = Math.hypot(vx, vy);
        if (px > 4000) { vx *= 4000 / px; vy *= 4000 / px; }
        if (px > 60) { const [nx, ny] = this.toNorth(vx, vy); this.vel = { th: -nx / R / Math.max(0.2, Math.sin(A.ph)), ph: -ny / R }; this.stats.flings++; }
      }
    }
    this.grab = null; this.pinch = null; this.samples = []; this.rect = null; this.emit('end'); this.emit('change');
  }
  private wheel(e: WheelEvent) {
    if (!this.enabled) return; e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1), k = e.ctrlKey ? 0.01 : 0.0016;   // (a trackpad's pinch comes as a wheel with ctrl held, in small steps)
    const p = { x: e.clientX, y: e.clientY }; this.rect = this.dom.getBoundingClientRect(); this.vel.th = this.vel.ph = 0;
    const h = this.zoom ? this.zoom.h : this.camera.position.length() - this.radius;
    this.zoom = { h: this.clampH(h * Math.exp(Math.max(-1, Math.min(1, dy * k)))), a: this.under(p), at: p };
    this.emit('start'); this.emit('change'); this.emit('end');
  }
  private dbl(e: MouseEvent) {
    if (!this.enabled) return; const p = { x: e.clientX, y: e.clientY }; this.rect = this.dom.getBoundingClientRect();
    const a = this.under(p); if (!a) return; this.stop();
    this.zoom = { h: this.clampH((this.camera.position.length() - this.radius) * 0.5), a, at: p }; this.emit('start'); this.emit('change'); this.emit('end');
  }
  private clampH(h: number) { return Math.max(this.minDistance - this.radius, Math.min(this.maxDistance - this.radius, h)); }

  // ── each frame ──
  private step(dt: number) {
    let { th, ph, d } = this.angles(); const R = this.pxR(d);
    if (this.grab && this.grab.dirty) {
      const g = this.grab; g.dirty = false;
      const now = this.under(g.at);
      let ok = false;
      if (!now) g.a = null;   // (off the Earth: when the hand comes back on, it holds the point it comes back to)
      if (g.a && now) { const s = this.solve(g.a, g.at, th, ph, d); if (s) { th = s[0]; ph = s[1]; ok = true; } }
      if (!ok) {   // (the hand has slid off the Earth: turned by its motion, the middle of the disc keeping pace with it)
        const [nx, ny] = this.toNorth(g.at.x - g.last.x, g.at.y - g.last.y); th -= nx / R; ph -= ny / R;
        if (now && !g.a) { this.put(th, ph, d); g.a = this.under(g.at); }   // (back on the Earth: hold the point now under it)
      }
      g.last = { ...g.at };
    } else if (this.knob) {
      // (the dial: the picture turns with the hand, by the angle the hand has swept round the Earth's middle since it began)
      this.roll = wrap(this.knob.ro0 - this.knob.sum);
    } else if (this.pinch) {
      const P = this.pinch; d = this.radius + this.clampH(P.h0 * P.s0 / P.s);
      if (P.twist) this.roll = P.ro0 - (P.ang - P.ang0);
      const s = P.a && this.solve(P.a, P.mid, th, ph, d);
      if (s) { th = s[0]; ph = s[1]; } else { const Rn = this.pxR(d), [nx, ny] = this.toNorth(P.mid.x - P.last.x, P.mid.y - P.last.y); th -= nx / Rn; ph -= ny / Rn; }
      P.last = { ...P.mid };
    } else if (!this.holding) {
      if (this.zoom) {
        const Z = this.zoom, h = d - this.radius, k = 1 - Math.exp(-dt / this.zoomEase), hn = h + (Z.h - h) * k;
        const end = Math.abs(Z.h - hn) < Z.h * 2e-3; d = this.radius + (end ? Z.h : hn); if (end) { this.zoom = null; this.rect = null; }
        if (Z.a) { const s = this.solve(Z.a, Z.at, th, ph, d); if (s) { th = s[0]; ph = s[1]; } }
      }
      if (this.vro) { this.roll = wrap(this.roll + this.vro * dt); this.vro *= Math.exp(-dt / this.glide); if (Math.abs(this.vro) * R < 6) this.vro = 0; }
      if (this.rollTo !== null) { const k = 1 - Math.exp(-dt / 0.09), dr = wrap(this.rollTo - this.roll); this.roll = Math.abs(dr) < 2e-3 ? this.rollTo : this.roll + dr * k; if (this.roll === this.rollTo) this.rollTo = null; }
      if (this.vel.th || this.vel.ph) {
        th += this.vel.th * dt; ph += this.vel.ph * dt; const f = Math.exp(-dt / this.glide); this.vel.th *= f; this.vel.ph *= f;
        if (ph <= POLE || ph >= Math.PI - POLE) this.vel.ph = 0;
        if (Math.hypot(this.vel.th * Math.sin(ph), this.vel.ph) * R < 6) this.vel.th = this.vel.ph = 0;   // (slower than a few pixels a second: at rest)
      } else if (this.autoRotate && !this.zoom) th -= TAU / 60 * this.autoRotateSpeed * dt;   // (west to east, as the Earth turns)
    }
    this.put(th, ph, d);
  }
  /** each frame: the hand's latest move, a glide, an eased zoom, the slow turn; true if the camera moved */
  update(dt = 1 / 60): boolean {
    const c = this.camera;
    // (the page moved the camera itself since this last placed it, a turn to a place: any glide gives way)
    if (this.placed.x !== Infinity && c.position.distanceToSquared(this.placed) > D_EPS && !this.holding) this.stop();
    if (this.enabled) this.step(Math.min(0.1, Math.max(0, dt))); else this.put(this.angles().th, this.angles().ph, c.position.length());
    const moved = c.position.distanceToSquared(this.last) > D_EPS || 8 * (1 - this.lastQ.dot(c.quaternion)) > D_EPS;
    this.last.copy(c.position); this.lastQ.copy(c.quaternion);
    if (moved) this.emit('change');
    return moved;
  }
}
