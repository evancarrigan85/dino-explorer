// The two dogs' voices (docs/PARTY.md, The two dogs): short, made here of a tone and a breath of noise, no recording. Each one goes with a bark that is seen (dogways.ts, barking): the picture says when, with an event of its own ('bark').
import type { DogId } from './walkers';

/** what is said in the picture, and from which side of it: -1 left, 1 right */
export interface Bark { dog: DogId; side: number }
/** how many are heard of all that are seen: two of any one scene, and six each time the reader asks for sound, or a dog who is just tired would never be done */
export const HEARD = { scene: 2, visit: 6 };
const KEY = 'before-us-sound', kept = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
/** whether anybody listens, and how often sound has been asked for (HearThem.tsx says it, the picture asks: Stroll.tsx). What nobody hears is not counted */
export const EARS = { open: false, asked: 0, /** what the reader chose last, wherever that was: the visit begins with it (play/Play.tsx). It is kept on this device, so that nobody has to ask for it again every day; and even then nothing sounds before the reader has begun a visit */ wants: kept() }; export const listening = () => EARS.open ? EARS.asked : 0;
const told = new Set<() => void>(); export const onEars = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
/** the reader asks for sound, or for quiet: one choice, whether it is made on the page or in the visit. (`left`: nobody chose; the page it was asked for on is gone) */
export function hark(yes: boolean, left = false) { if (!left) { EARS.wants = yes; try { if (yes) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* then until the page is closed */ } } if (yes === EARS.open) return; EARS.open = yes; if (yes) EARS.asked++; for (const f of [...told]) f(); }
/** Declan's is bright and quick; Stuart's is higher, sharper and shorter. (hertz as it begins, at its top and as it ends; seconds; the second tone over it; how much breath) */
const VOICE: Record<DogId, { hz: [number, number, number]; s: number; over: number; air: number }> = { declan: { hz: [420, 640, 330], s: 0.13, over: 2.02, air: 0.5 }, stuart: { hz: [820, 1240, 760], s: 0.085, over: 1.52, air: 0.35 } };

/** a dog's voice in a page: nothing at all until it is asked for. An animal's call is 0.22 (engine/voice.ts); a bark is half that */
export class Barks { private C: AudioContext | null = null; private air?: AudioBuffer; private yes = false;
  on(yes: boolean) { this.yes = yes; if (yes) { this.C ??= new AudioContext(); void this.C.resume(); } else void this.C?.suspend(); }
  hide(away: boolean) { if (this.C && this.yes) void (away ? this.C.suspend() : this.C.resume()); }
  end() { void this.C?.close(); this.C = null; }
  say(b: Bark) { if (this.yes && this.C) bark(this.C, this.C.destination, b, this.C.currentTime, this.air ??= breath(this.C)); } }

/** a short noise, always the same */
export function breath(C: BaseAudioContext) { const B = C.createBuffer(1, Math.floor(C.sampleRate * 0.2), C.sampleRate), d = B.getChannelData(0); let s = 1234567; for (let i = 0; i < d.length; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; d[i] = s / 2147483648 - 1; } return B; }
export function bark(C: BaseAudioContext, out: AudioNode, b: Bark, when: number, air: AudioBuffer, loud = 0.11) { const V = VOICE[b.dog], pan = C.createStereoPanner(), body = C.createBiquadFilter(); pan.pan.value = Math.max(-0.7, Math.min(0.7, b.side * 0.7)); body.type = 'bandpass'; body.frequency.value = V.hz[1] * 1.7; body.Q.value = 0.8; body.connect(pan); pan.connect(out);
  const shape = (top: number, long: number) => { const g = C.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(top, when + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, when + long); g.connect(body); return g; };
  for (const [k, l, type] of [[1, loud, 'sawtooth'], [V.over, loud * 0.4, 'square']] as const) { const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(V.hz[0] * k, when); o.frequency.exponentialRampToValueAtTime(V.hz[1] * k, when + V.s * 0.3); o.frequency.exponentialRampToValueAtTime(V.hz[2] * k, when + V.s); o.connect(shape(l, V.s)); o.start(when); o.stop(when + V.s + 0.03); }
  const n = C.createBufferSource(); n.buffer = air; n.connect(shape(loud * V.air, V.s * 0.7)); n.start(when, 0, V.s); }
