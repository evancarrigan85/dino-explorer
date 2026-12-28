// What there is to hear in the visit (docs/VISIT.md, Sound). It makes no noise itself: after every step it looks what has just happened that one can see, and writes down that it made a sound, what kind, where, and how big whoever made it is.
// A foot sounds when it comes down, on what it comes down on; a jaw when it closes; a breath when the ribs sink. Nothing sounds that is not seen, and nothing by chance. play/sounds.ts makes the sounds themselves.
import type { V3 } from '../creatures/body/sculpt';
import type { One } from '../creatures/troop';
import type { Visit } from './visit';
import { cl } from './walk';
export type Ground = 'earth' | 'leaf' | 'litter' | 'sand' | 'wood';
/** `much`: how hard or how fast, 0 to 1; `big`: how heavy whoever does it is, 0 a dog's paw, 1 the greatest that ever walked */
export interface Sound { t: number; what: 'step' | 'land' | 'knock' | 'pull' | 'chew' | 'breath' | 'sniff' | 'snort' | 'call' | 'voice' | 'bark'; who: string; at: V3; big: number; much: number; ground?: Ground }
const KID = { big: 0.075, middle: 0.06, little: 0.045 } as const, STAMP = [0.48, 0.88, 1.28];
export class Heard { readonly all: Sound[] = []; private down = new Map<string, boolean[]>(); private held = new Map<string, boolean>(); private busy = new Map<string, string>(); private soon: Sound[] = []; private raps = 0; private raps2 = 0; private did = ''; private air = false; private barked = 9; private jaw = 1; private rib = 0;
  /** how heavy the animal is, by its length */ readonly heavy: number;
  constructor(private v: Visit) { this.heavy = cl((v.s.len - 0.6) / 11.4) ** 0.75; }
  /** what one treads on there */
  ground(x: number, z: number): Ground { const G = this.v.glade, q = G.land.packs.soil; return G.fern(x, z, 0.27) ? 'leaf' : q === 'litter' ? 'litter' : q === 'sand' || q === 'ash' ? 'sand' : 'earth'; }
  private add(what: Sound['what'], who: string, at: V3, big: number, much: number, more: Partial<Sound> = {}) { const q: Sound = { t: this.v.t, what, who, at, big, much, ...more }; if (q.t > this.v.t + 1e-6) this.soon.push(q); else this.all.push(q); if (this.all.length > 600) this.all.splice(0, 200); }
  /** the feet that have come down since the step before */
  private feet(id: string, F: readonly { x: number; z: number; down: boolean; up: number }[], each: (x: number, z: number) => void) { const was = this.down.get(id), now = F.map(f => f.down && f.up < 1e-4); if (was) now.forEach((d, i) => { if (d && !was[i]) each(F[i].x, F[i].z); }); this.down.set(id, now); }
  /** once, after each step of the visit */
  step() { const v = this.v, t = v.t, B = v.beast, y = v.you, first = !this.down.size, head = (o: One): V3 => [o.x, o.y + o.L * 0.85, o.z];
    this.soon = this.soon.filter(q => { if (q.t > t) return true; this.all.push(q); return false; });
    this.feet('animal', B.m.feet, (x, z) => { if (B.v > 0.02 || Math.abs(this.turned()) > 0.02) this.add('step', 'animal', [x, 0, z], this.heavy, cl(0.5 + 0.35 * B.v), { ground: this.ground(x, z) }); });
    for (const o of v.all) { const wood = o === y && !!v.up; if (o.air || o === y && v.hop) { this.down.delete(o.id); continue; } this.feet(o.id, o.m.feet, (x, z) => { if (o.v > 0.12) this.add('step', o.id, [x, o.y, z], o.dog ? (o.dog === 'declan' ? 0.02 : 0.008) : KID[o.kid], cl(0.35 + 0.25 * o.v), { ground: wood ? 'wood' : this.ground(x, z) }); }); }
    // (you come down from a jump, or onto the trunk)
    const air = !!v.hop || !!v.jump; if (this.air && !air) this.add('land', y.id, [y.x, y.y, y.z], KID[y.kid], v.up ? 0.8 : 1, { ground: v.up ? 'wood' : this.ground(y.x, y.z) }); this.air = air;
    for (const q of v.raps) if (q.t > this.raps && q.t <= t) { this.raps = q.t; this.add('knock', y.id, q.at, KID[y.kid], 0.8); } for (const q of B.raps) if (q.t > this.raps2) { this.raps2 = q.t; this.add('knock', 'animal', q.at, this.heavy, 1); }
    for (const o of v.kids) { const h = !!o.holds, was = this.busy.get(o.id) ?? '', now = o.busy(t) ?? ''; if (h && !this.held.get(o.id)) this.add('pull', o.id, [o.x + Math.cos(o.h) * 0.3, 0.2, o.z + Math.sin(o.h) * 0.3], KID[o.kid], 0.8); this.held.set(o.id, h); if (now !== was) { if (now === 'call' && !first) this.add('call', o.id, head(o), KID[o.kid], 1, { t: t + 0.22 }); if (now === 'stamp') for (const a of STAMP) this.add('land', o.id, [o.x, 0, o.z], KID[o.kid], 0.7, { t: t + a, ground: this.ground(o.x, o.z) }); } this.busy.set(o.id, now); }
    const D = v.dog; if (D) { const u = D.doing === 'bark' && D.v <= 0.35 ? D.at1(t) : 9; if (u >= 0.12 && u < 0.3 && this.barked < 0.12) this.add('bark', D.id, [D.x, D.L * 0.6, D.z], 0.02, 1); this.barked = u; }
    // the animal's own: its jaw closes on what it eats; its breath, when its nose is close by; and what it answers
    const n = B.noseAt(), did = B.doingWhat, k = Math.sqrt(B.slow); if (did !== this.did) { this.did = did; if (did === 'calls back') this.add('voice', 'animal', n, this.heavy, 1, { t: t + 0.12 }); if (/^smells/.test(did) || did === 'stoops to look at you') for (const a of [0.3, 1]) this.add('sniff', 'animal', n, this.heavy, 0.8, { t: t + a * k }); if (did === 'breathes out') this.add('breath', 'animal', n, this.heavy, 1, { t: t + 0.15 }); if (did === 'snorts' || did === 'shakes itself') this.add('snort', 'animal', n, this.heavy, 1, { t: t + 0.3 * k }); }
    const jaw = Math.sin(t * 5.3), rib = Math.sin(t * 1.5 + B.seed * 1.7), near = Math.hypot(n[0] - y.x, n[2] - y.z); if (jaw < -0.98 && this.jaw >= -0.98 && B.eating > 0.45) this.add('chew', 'animal', n, this.heavy, B.eating); this.jaw = jaw; if (rib < 0.98 && this.rib >= 0.98 && near < 1.7 && did !== 'breathes out') this.add('breath', 'animal', n, this.heavy, 0.55); this.rib = rib; }
  private h = 0; private turned() { const h = this.v.beast.h, d = h - this.h; this.h = h; return d / (1 / 60); }
}
