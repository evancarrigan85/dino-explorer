// Read aloud (docs/VISIT.md, “Read to me”): the words of a card or of the notebook, the very same ones, in a voice that the device itself has. Nothing is sent anywhere: a voice that would have to ask another computer is not used, and where there is none, there is no button.
// Whoever has asked for it once is read every card that comes after it, until they say stop, or the page is closed.
import { useSyncExternalStore } from 'react';
const S = (): SpeechSynthesis | null => typeof speechSynthesis === 'undefined' ? null : speechSynthesis, ears = new Set<() => void>(), tell = () => ears.forEach(f => f()); let voice: SpeechSynthesisVoice | null = null, on = false, now = '', n = 0;
/** the best that this device has: English, its own, and the one it would choose itself */
const look = () => { const L = (S()?.getVoices() ?? []).filter(v => v.localService && /^en\b/i.test(v.lang.replace('_', '-'))), v = L.find(q => q.default) ?? L.find(q => q.lang.replace('_', '-') === navigator.language) ?? L[0] ?? null; if (v !== voice) { voice = v; tell(); } };
let listens = false; const hears = (f: () => void) => { if (!listens) { listens = true; S()?.addEventListener?.('voiceschanged', look); } look(); ears.add(f); return () => { ears.delete(f); }; };
/** is there a voice here; has it been asked for; and what is it reading */
export const useAloud = () => { const k = useSyncExternalStore(hears, () => (voice ? '1' : '0') + (on ? '1' : '0') + now); return { can: k[0] === '1', on: k[1] === '1', now: k.slice(2) }; };
/** reads these words, instead of whatever it was reading */
export function read(words: string, asked = false) { const s = S(); if (!s || !voice) return; if (asked) on = true; const u = new SpeechSynthesisUtterance(words), me = ++n, end = () => { if (me === n && now) { now = ''; tell(); } }; u.voice = voice; u.lang = voice.lang; u.rate = 0.92; u.onend = u.onerror = end; s.cancel(); now = words; s.speak(u); tell(); }
/** quiet; and for good, if it was the reader who said so */
export function hush(asked = false) { n++; if (asked) on = false; if (now) S()?.cancel(); now = ''; tell(); }
