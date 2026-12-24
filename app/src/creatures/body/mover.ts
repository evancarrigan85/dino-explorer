// What turns a path into a walk. It is told where the animal is and which way it faces, moment by moment, and works out the rest: how fast it is going, where it is in
// its stride, how hard it is running, how the neck leads into a turn and the tail follows after, and where each foot is. A foot that comes down stays on that spot
// of ground until it lifts, whatever the body does, and then swings to where the next step should land.
import type { Body } from './plans';
import { duty, footAt, stepOf3, type Now } from './pose';
const G = 9.8, wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; }, cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (now: number, to: number, dt: number, s: number) => now + (to - now) * (1 - Math.exp(-dt / s));
interface Foot { x: number; z: number; ox: number; oz: number; down: boolean }
export class Mover {
  phase = 0; go = 0; run = 0; bend = 0; lag = 0; reach = 0.9; v = 0; feet: Foot[] = []; private slow = 0; private x = 0; private z = 0; private h = 0; private on = false;
  constructor(public b: Body, public len: number, seed = 0) { this.phase = (seed * 0.618) % 1; for (let i = 0; i < (b.fore ? 4 : 2); i++) this.feet.push({ x: 0, z: 0, ox: 0, oz: 0, down: false }); }
  private legs(i: number) { const f = i > 1; return { g: f ? this.b.fore! : this.b.hind, side: i % 2 ? -1 : 1, off: (i % 2 ? 0.5 : 0) + (f ? 0.75 - 0.25 * this.run : 0) }; }
  /** x, z on the ground in metres, h which way it faces, `want` which way it means to go, dt seconds */
  to(x: number, z: number, h: number, dt: number, want = h): void {
    const L = this.len, dx = x - this.x, dz = z - this.z, jump = !this.on || dt <= 0 || dt > 0.5 || Math.hypot(dx, dz) > L * 0.6, turn = this.on ? wrap(h - this.h) : 0;
    if (jump) { this.slow = h; this.v = 0; this.go = 0; for (const f of this.feet) { f.down = false; f.ox = f.oz = 0; } }
    else { const v = Math.hypot(dx, dz) / dt, spin = Math.abs(turn) / dt; this.v = ease(this.v, v, dt, 0.15); const hip = this.b.hind.at[1] * L, fr = this.v * this.v / (G * hip), pace = this.v / Math.sqrt(G * hip) + spin * 0.12;
      this.go = ease(this.go, cl(pace * 14), dt, 0.18); this.run = ease(this.run, cl((fr - 0.22) / 0.6, 0, this.b.heavy ?? 1), dt, 0.3); this.reach = ease(this.reach, cl(0.5 + 1.5 * Math.sqrt(fr), 0.5, 1.12), dt, 0.3);
      this.phase += (Math.hypot(dx, dz) / L + Math.abs(turn) * 0.16) / (2 * stepOf3(this.b, this.run) * this.reach / duty(this.run));
      this.slow += wrap(h - this.slow) * (1 - Math.exp(-dt / 0.9)); this.lag = ease(this.lag, cl(wrap(h - this.slow), -1.1, 1.1), dt, 0.12); this.bend = ease(this.bend, cl(wrap(want - h), -1, 1), dt, 0.35); }
    this.x = x; this.z = z; this.h = h; this.on = true; const c = Math.cos(h), s = Math.sin(h), D = duty(this.run);
    this.feet.forEach((f, i) => { const { g, side, off } = this.legs(i), p0 = this.phase + off, p = p0 - Math.floor(p0), ft = footAt(p0, stepOf3(this.b, this.run) * this.reach, 0, D), nx = g.ball[0] + this.go * ft.x, nz = g.ball[2] * side, there = (lx: number, lz: number) => [x + (lx * c - lz * s) * L, z + (lx * s + lz * c) * L];
      if (p < D) { if (!f.down) { const q = there(nx + f.ox, nz + f.oz); f.x = q[0]; f.z = q[1]; f.down = true; } const ex = (f.x - x) / L, ez = (f.z - z) / L; f.ox = ex * c + ez * s - nx; f.oz = -ex * s + ez * c - nz; const far = Math.hypot(f.ox, f.oz), most = g.at[1] * 0.42; if (far > most) { f.ox *= most / far; f.oz *= most / far; const q = there(nx + f.ox, nz + f.oz); f.x = q[0]; f.z = q[1]; } }
      else { f.down = false; const k = Math.exp(-dt * 5 * (0.4 + this.go) - 0) , q = (p - D) / (1 - D); f.ox *= q > 0.92 ? 0 : k; f.oz *= q > 0.92 ? 0 : k; } });
  }
  /** one that has stopped with a foot in an awkward place brings it back under itself: how far out foot `i` is (shares of its length), and `k` of the way home */
  out(i: number) { return Math.hypot(this.feet[i].ox, this.feet[i].oz); }
  home(i: number, k: number) { const f = this.feet[i], { g, side } = this.legs(i), c = Math.cos(this.h), s = Math.sin(this.h); f.ox *= 1 - k; f.oz *= 1 - k; const nx = g.ball[0] + f.ox, nz = g.ball[2] * side + f.oz; f.x = this.x + (nx * c - nz * s) * this.len; f.z = this.z + (nx * s + nz * c) * this.len; }
  now(t: number, more: Partial<Now> = {}): Now { return { t, go: this.go, phase: this.phase, run: this.run, bend: this.bend, lag: this.lag, reach: this.reach, feet: this.feet.flatMap(f => [f.ox, f.oz]), ...more }; }
}
