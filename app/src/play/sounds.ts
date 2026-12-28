// The sounds of the visit themselves (docs/VISIT.md, Sound), made out of noise and a few tones by the engine that lets a living scene be heard (engine/voice.ts); no recording is played. play/heard.ts says what there is to hear.
// How any of these animals sounded nobody knows: its voice is the same made-up one it has everywhere in the atlas, by its length, and the page says that it is made up.
import { bark, breath } from '../creatures/barks';
import type { DogId, KidId } from '../creatures/walkers';
import { hash } from '../engine/hash';
import { Voice } from '../engine/voice';
import type { Sound } from './heard';
import type { Visit } from './visit';
import { cl, mix } from './walk';
/** how high each of the children calls, hertz: two notes, the second a third lower, as one calls anybody in to tea */
const CALLS: Record<KidId, number> = { big: 400, middle: 455, little: 540 };
export class Sounds extends Voice { private air?: AudioBuffer; private late: number[] = [];
  /** what the air does all the while: the wind of this land, no more than a breath of it */
  still(v: Visit) { const C = v.glade.land, e = v.lens.eye().at; this.hear({ t: v.t, x: e[0], z: e[2], look: -Math.PI / 2, gust: 0.04 + 0.16 * C.wind, leaves: 0.4 * C.wood, water: 0, rain: 0, thunder: [], ...v.air(), steps: [], calls: [] }); }
  /** one sound, heard by whoever you are; the camera always looks the same way, so that right is right */
  play(q: Sound, you: { x: number; z: number }, when = this.ctx.currentTime) { const C = this.ctx, far = Math.hypot(q.at[0] - you.x, q.at[2] - you.z), g = C.createGain(), pan = C.createStereoPanner(), f = C.createBiquadFilter(), b = cl(q.big), quiet = Math.exp(-far / (3.5 + 26 * b)), k = hash(Math.floor(q.t * 60), Math.floor(q.at[0] * 10), 5) /* (no two alike; the same visit sounds the same) */; pan.pan.value = cl((q.at[0] - you.x) / 6, -0.7, 0.7); f.type = 'lowpass'; f.frequency.value = 11000 * Math.exp(-far / 30) + 500; g.gain.value = 1; f.connect(g); g.connect(pan); pan.connect(this.master);
    const { sharp, dull } = this, on = (loud: number, step = false) => { const l = loud * quiet; if (l < 0.004) return 0; if (step) { this.late = this.late.filter(t => t > when - 0.4); if (this.late.length > 7) return 0; this.late.push(when); } return l; };
    switch (q.what) {
      case 'step': case 'land': { const land = q.what === 'land', l = on((land ? 0.42 : 0.24 + 0.4 * b ** 1.2) * mix(0.6, 1.2, q.much), !land); if (!l) return; const G = q.ground, s = 1 + 1.2 * b;
        if (G === 'wood') { this.strike(f, when, 170 + 30 * k, 0.11, l * 0.8, 'triangle'); this.burst(sharp, f, when, 900, l * 0.5, 0.003, 0.05, k * 5); }
        else if (G === 'sand') { this.burst(sharp, f, when, 1500 / s, l * 0.8, 0.02, 0.12 * s, k * 5, 'bandpass'); this.burst(sharp, f, when + 0.05, 2600 / s, l * 0.35, 0.02, 0.1 * s, k * 3, 'bandpass'); }
        else if (G === 'leaf' || G === 'litter') { const hz = G === 'leaf' ? 3300 : 2300; this.burst(sharp, f, when, hz / s, l * 0.7, 0.012, 0.08 * s, k * 5, 'bandpass'); this.burst(sharp, f, when + 0.04 + 0.03 * k, hz * 1.25 / s, l * 0.55, 0.008, 0.07 * s, k * 4, 'bandpass'); this.burst(sharp, f, when, 380, l * 0.5, 0.006, 0.07, k * 5); }
        else this.burst(sharp, f, when, (430 + 260 * k) / Math.sqrt(s), l * 1.1, 0.006, 0.09 * s, k * 5);
        if (b > 0.12) { this.tone(f, when, [mix(125, 66, b), mix(80, 44, b), mix(58, 32, b)], 0.16 + 0.22 * b, l, 'sine'); this.burst(dull, f, when, mix(240, 130, b), l * 0.7, 0.012, 0.2 + 0.25 * b, k * 6); } return; }
      /* a hollow old trunk: a click, and two notes of it that die away at once. Your knuckles are light and high; a nose as heavy as a sack of corn is deep */
      case 'knock': { const l = on(mix(0.34, 0.6, b)); if (!l) return; const hz = mix(395, 165, Math.sqrt(b)); this.strike(f, when, hz, mix(0.13, 0.24, b), l, 'sine'); this.strike(f, when, hz * 1.71, mix(0.07, 0.13, b), l * 0.5, 'triangle'); this.burst(sharp, f, when, mix(2300, 900, b), l * 0.6, 0.002, 0.03, k * 5); return; }
      /* roots let go, one after another; and a little earth falls */
      case 'pull': { const l = on(0.4); if (!l) return; for (const [i, a] of [0, 0.055, 0.1, 0.13, 0.2].entries()) this.burst(sharp, f, when + a, 1500 + 420 * i, l * (i === 3 ? 1 : 0.55), 0.004, 0.05, k * 5 + i * 0.3, 'bandpass'); this.burst(sharp, f, when + 0.17, 520, l * 0.6, 0.02, 0.12, k * 4); return; }
      case 'chew': { const l = on(mix(0.17, 0.32, b) * q.much); if (!l) return; for (const [i, a] of [0, 0.045, 0.1].entries()) this.burst(sharp, f, when + a, mix(2600, 1500, b) * (1 + 0.16 * i), l * (1 - 0.25 * i), 0.006, 0.045, k * 5 + i * 0.4, 'bandpass'); return; }
      case 'breath': case 'sniff': case 'snort': { const what = q.what, l = on((what === 'snort' ? 0.62 : what === 'sniff' ? 0.36 : 0.34) * mix(0.55, 1.2, b) * q.much); if (!l) return; const hz = mix(1500, 430, Math.sqrt(b)) * (what === 'sniff' ? 1.7 : 1), long = what === 'breath' ? mix(0.55, 1.5, b) : what === 'sniff' ? 0.13 : 0.3; if (what === 'sniff') for (const a of [0, 0.22]) this.burst(sharp, f, when + a, hz, l, 0.07, long, k * 5 + a, 'bandpass'); else { this.burst(sharp, f, when, hz, l, long * (what === 'snort' ? 0.08 : 0.35), long, k * 5, 'bandpass'); this.burst(sharp, f, when, hz * 0.45, l * 0.9, long * 0.3, long, k * 3, 'lowpass'); } return; }
      case 'call': { const l = on(0.15), hz = CALLS[q.who as KidId] ?? 455; if (!l) return; for (const [a, n, s] of [[0, 1, 0.26], [0.3, 0.841, 0.46]] as const) { this.tone(f, when + a, [hz * n * 0.96, hz * n, hz * n * 0.985], s, l, 'triangle'); this.tone(f, when + a, [hz * n * 1.93, hz * n * 2, hz * n * 1.97], s, l * 0.22, 'sine'); this.burst(sharp, f, when + a, hz * n * 3, l * 0.12, 0.05, s, k * 5, 'bandpass'); } return; }
      case 'bark': { const l = 0.11 * quiet ** 0.6; bark(C, f, { dog: q.who as DogId, side: 0 }, when, this.air ??= breath(C), l); return; }
      /* (its voice is the one it has in a living scene: engine/voice.ts, by its length) */
      case 'voice': { const l = 0.22 * Math.exp(-far / 36); this.voice(f, when, this.len, l); /* (the voice of a very big one is lower than a telephone can sing: the breath in it is what one hears there) */ if (this.len > 6) this.burst(sharp, f, when, 460, l * 0.8, 0.4, 1.1, 1, 'bandpass'); } } }
  /** something hard struck: there at once, and dying away */
  private strike(to: AudioNode, when: number, hz: number, secs: number, loud: number, type: OscillatorType) { const C = this.ctx, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(hz * 1.08, when); o.frequency.exponentialRampToValueAtTime(hz, when + 0.03); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud), when + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, when + secs); o.connect(g); g.connect(to); o.start(when); o.stop(when + secs + 0.03); }
  /** how long the animal is, metres */ len = 5; }
