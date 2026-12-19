// You beside them (17 Dec 2026): at the head of an animal's card on the living globe, the animal drawn to scale beside a child of the
// reader's own height, with one sentence worked out from the two numbers (“Up to about 13 m long: about nine of you lying head to toe.”).
// It is the classic view's entry figure (tools/source/app.js, entryFigure) made again here, not loaded from there.
//
// Where each number comes from. The animal's size is the card's own, read once by the export (app/scripts/size-of.mjs → life.json `len`,
// `lk`, `lq`), so nothing here parses free text and nothing here is typed from memory. The reader's height is one number of centimetres
// under `beforeus.height`, the key the classic view uses: it is read from and written to this device's own storage and goes nowhere else.
// An outline is laid to the length by its own length in pixels, measured along the line of its body (tools/build_sil_extent.py → `p[8]`).
//
// What is never done. A wingspan is a measured line, never an outline stretched to fit. The human family is a measured line of its
// height: no outline of theirs has been checked against the bones yet. An outline that is curled or seen at an angle is not laid to a
// length at all. A card with no usable length says so and draws nothing. The words are templates over the numbers: no chance, no text
// written by a model, and the card's own hedge (“up to”, “perhaps”, “under”, “or more”) stays inside the sentence.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties, type FormEvent } from 'react';
import { silUrl, type Life } from './GlobeLife';

const KEY = 'beforeus.height';                         // as ENTRY_H in the classic view: the two views share the reader's height
export const YOU_DEFAULT = 140, YOU_MIN = 50, YOU_MAX = 230;
/** the reader's height in cm, and whether they gave it (else a ten-year-old's, about 140 cm, as the classic view takes) */
export function readerCm(): { cm: number; set: boolean } {
  try { const v = +(localStorage.getItem(KEY) || 0); if (v >= YOU_MIN && v <= YOU_MAX) return { cm: v, set: true }; } catch { /* no storage: the default */ }
  return { cm: YOU_DEFAULT, set: false };
}
function keep(cm: number | null) { try { if (cm == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(cm)); } catch { /* private mode: it holds for this visit */ } }

// ── the words ──
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** a count in words up to twelve and digits after, to two figures from a hundred (“nine”, “24”, “1,400”) */
export const countWords = (n: number) => n <= 12 ? WORDS[n] : n < 100 ? String(n) : (+n.toPrecision(2)).toLocaleString('en');
/** how many: to the nearest half below three (“one and a half”), the nearest whole after */
export function many(r: number): { n: number; w: string } {
  if (r < 2.75) { const h = Math.max(0.5, Math.round(r * 2) / 2); return { n: h, w: h % 1 ? (h < 1 ? 'half' : WORDS[Math.floor(h)] + ' and a half') : WORDS[h] }; }
  const n = r < 99.5 ? Math.round(r) : +r.toPrecision(2); return { n, w: countWords(n) };
}
/** a size as the card would say it, never rounded past two places: “13 m”, “1.64 m”, “3.5 cm”, “0.1 mm” */
export const sizeWords = (L: number) => L >= 1 ? +L.toFixed(2) + ' m' : L >= 0.01 ? +(L * 100).toFixed(1) + ' cm' : +(L * 1000).toFixed(2) + ' mm';
const FRACS: [number, string][] = [[1 / 3, 'a third'], [1 / 2, 'half'], [2 / 3, 'two-thirds'], [3 / 4, 'three-quarters']];
const HAND = 0.12;                                     // the classic view's line: under 12 cm, “small enough to sit in your hand”

export interface Said { head: string; cmp: string; n: number | null; how: 'of-you' | 'same' | 'part' | 'of-them' | 'hand' | 'times' | 'cm' }
const isHom = (x: Life) => !!x.hom || x.g === 'hominin';
/** the one sentence: the card's size with the card's own hedge, then the comparison with the reader (or, until they give a height, a ten-year-old).
 *  `n` is the number the comparison says (how many of you, how many times, the fraction, the centimetres), for the checks to work out again */
export function say(x: Life, cm: number, set: boolean): Said | null {
  const L = x.len || 0; if (!(L > 0)) return null;
  const you = cm / 100, r = L / you, kind = x.lk || 'l', q = x.lq || '', under = q.includes('n'), orMore = q.includes('o');
  const lead = (q.includes('p') ? 'perhaps ' : '') + (under ? 'under' : q.includes('u') && !orMore ? 'up to about' : 'about');
  const dim = kind === 't' ? 'tall' : kind === 's' ? 'tall at the shoulder' : kind === 'a' ? 'across' : kind === 'w' ? 'from wingtip to wingtip' : 'long';
  const body = (kind === 'sh' ? 'a shell ' : '') + lead + ' ' + sizeWords(L) + ' ' + dim + (orMore ? ' or more' : '');
  const head = body[0].toUpperCase() + body.slice(1), more = orMore ? ', or more' : '';
  const who = set ? 'you' : 'a ten-year-old', whose = set ? 'your' : 'a ten-year-old’s', tallAs = set ? 'you are tall' : 'a ten-year-old is tall';
  const frac = () => FRACS.reduce((a, b) => Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a);
  // near the reader's own height: “about as … as” within 7%, else a little more or a little less
  const near = (as: string, er: string) => Math.abs(r - 1) <= 0.07 ? `about as ${as} as` : r > 1 ? `a little ${er} than` : 'a little shorter than';
  if (isHom(x)) {                                      // one of the human family beside the reader: the difference, in centimetres
    const d = Math.round(L * 100 - cm);
    return { head, how: 'cm', n: d, cmp: under ? (d <= 0 ? `shorter than ${who}` : `no more than ${d} cm taller than ${who}`)
      : Math.abs(d) < 3 ? `about as tall as ${who}` : `about ${Math.abs(d)} cm ${d > 0 ? 'taller' : 'shorter'} than ${who}` };
  }
  if (kind === 't' || kind === 's') {
    if (r >= 1.25) { const m = many(r); return { head, how: 'times', n: m.n, cmp: `${under ? 'less than' : 'about'} ${m.n === 2 ? 'twice' : m.w + ' times'} as tall as ${who}${more}` }; }
    if (r >= 0.8) return { head, how: 'same', n: 1, cmp: under ? (L <= you ? `shorter than ${who}` : `about as tall as ${who}, or less`) : `${near('tall', 'taller')} ${who}` };
    if (r >= 0.29) { const f = frac(); return { head, how: 'part', n: f[0], cmp: under ? `shorter than ${who}` : `about ${f[1]} as tall as ${who}` }; }
    const m = many(1 / r); return { head, how: 'of-them', n: m.n, cmp: `${set ? 'you are' : 'a ten-year-old is'} ${under ? 'more than' : 'about'} ${m.w} times as tall` };
  }
  const wide = kind === 'a' || kind === 'w';
  if (r >= 1.25) { const m = many(r); return { head, how: 'of-you', n: m.n, cmp: `${under ? 'less than' : 'about'} ${m.w} ${set ? 'of you' : 'ten-year-olds'} lying head to toe${more}` }; }
  if (r >= 0.8) return { head, how: 'same', n: 1, cmp: under ? (L <= you ? `shorter than ${tallAs}` : `about as ${wide ? 'wide' : 'long'} as ${tallAs}, or less`) : `${near(wide ? 'wide' : 'long', wide ? 'wider' : 'longer')} ${tallAs}` };
  if (r >= 0.29) { const f = frac(); return { head, how: 'part', n: f[0], cmp: under ? `shorter than ${tallAs}` : `about ${f[1]} as ${wide ? 'wide' : 'long'} as ${tallAs}` }; }
  if (L < HAND && L >= 0.01) return { head, how: 'hand', n: null, cmp: 'small enough to sit in your hand' };
  const m = many(1 / r); return { head, how: 'of-them', n: m.n, cmp: `${under ? 'more than' : 'about'} ${m.w} of them ${wide ? 'side by side' : 'end to end'} would reach ${whose} height` };
}

// ── the drawing: everything in the stage's own units (340 across), worked out from metres. Only the lettering is in screen pixels (12 px
//    type does not shrink with a narrow card), so the room it needs is worked out from `u`, the screen pixels in one unit ──
const W = 340, FOOT = 3, AH = 104, AH_TALL = 150, MINH = 46, KID = 0.4, SMALL = 0.3, MARK = 1.5;
const CH = 6.7, LABEL = 20, TOP = 2, STAGE_MAX = 380;   // screen px: a letter of a label, the room a label takes above its line, the stage's top margin, its widest
export interface Fig {
  mode: 'outline' | 'line' | 'small';
  SH: number; k: number;                               // the stage's height; units per metre (the child's scale)
  kid: { x: number; w: number; h: number };
  out?: { x: number; w: number; h: number; b: number; k: number };   // the outline's picture box, its scale (units per metre), where it stands
  line?: { v: boolean; x: number; y: number; len: number; lab: string; tag?: string; dx: number; k: number };   // the measured line: upright or level, where, how long
  mark?: { x: number; w: number; h: number; dot: boolean; lab?: string };   // a small animal at the child's own scale (named there when it is not drawn again)
  lead?: [number, number, number, number];
  larger: boolean; vert: boolean; outline: boolean;
}
/** where everything goes. `out.k` and `line.k` are the scale each is drawn at: the child's own (`k`), except a small animal drawn again larger */
export function figOf(x: Life, cm: number, u = 1): Fig | null {
  const L = x.len || 0; if (!(L > 0)) return null;
  const you = cm / 100, kind = x.lk || 'l', e = x.p ? x.p[8] : undefined;
  const outline = !!x.p && !!e && e[0] > 0 && kind !== 'w' && !isHom(x);   // an outline that can be laid to this size
  const vert = kind === 't' || kind === 's' || (outline && e![1] === 1);
  const lab = (kind === 'w' ? 'wingspan ' : kind === 's' ? 'shoulder ' : '') + sizeWords(L);
  const P = (px: number) => px / u, ch = P(CH);        // screen pixels, and a letter, in units
  let s = 0, iw = 0, ih = 0;                           // metres per pixel of the outline; its ink's width and height in metres
  if (outline) { s = L / (kind === 't' ? e![5] : kind === 's' ? e![6] : e![0]); iw = e![4] * s; ih = e![5] * s; }
  const dw = outline ? (vert ? iw : Math.max(iw, L)) : vert ? 0 : L, dh = outline ? (vert ? Math.max(ih, L) : ih) : vert ? L : 0;
  const box = (k: number, x0: number) => ({ x: x0 - e![2] * s * k, w: x.p![2] * s * k, h: x.p![3] * s * k, b: FOOT - (x.p![3] - e![3] - e![5]) * s * k, k });
  const clamp = (cx: number, chars: number, lo: number) => { const half = chars * ch / 2; return Math.max(lo + half, Math.min(W - half, cx)) - cx; };
  const high = (top: number) => P(TOP) + Math.max(MINH, top) + FOOT;   // the stage's height, from the highest thing on it
  if (L < SMALL) {
    // too small to see beside a child: a mark on the ground at the child's scale, and (with an outline) drawn again, larger, and said so
    const kh = 84, k = kh / you, kidW = you * KID * k, mx = kidW + 9, mw = Math.max(MARK, (vert ? 0 : L) * k), mh = Math.max(MARK, (vert ? L : 0) * k);
    const mark = { x: mx, w: mw, h: mh, dot: L * k < MARK }, tag = 'drawn larger';
    if (!outline) return { mode: 'small', SH: high(kh), k, kid: { x: 0, w: kidW, h: kh }, mark: { ...mark, lab }, larger: false, vert, outline };
    const side = vert ? Math.max(lab.length, tag.length) * ch + P(14) : 0, x0 = mx + mw + 30, room = W - x0 - side - 2, ke = Math.min(room / dw, 62 / dh);
    const ax = x0 + (room - dw * ke) / 2, ox = ax + (dw - iw) * ke / 2;
    const line = vert ? { v: true, x: ox + iw * ke + 8, y: 0, len: L * ke, lab, tag, dx: 0, k: ke }
      : { v: false, x: ax + (dw - L) * ke / 2, y: ih * ke + P(7), len: L * ke, lab, tag, dx: clamp(ax + dw * ke / 2, lab.length + tag.length + 3, x0 - 24), k: ke };
    return { mode: 'small', SH: high(Math.max(kh, vert ? L * ke : line.y + P(LABEL))), k, kid: { x: 0, w: kidW, h: kh }, mark, out: box(ke, ox), line,
      lead: [mx + mw + 3, mh / 2 + 1, ox - 5, Math.min(ih * ke, 26) / 2], larger: true, vert, outline };
  }
  const side = vert ? lab.length * ch + P(14) : 0, kidWm = you * KID, gap = Math.max(0.25, you * 0.2);
  const mW = kidWm + gap + dw, mH = Math.max(you, dh), kw = (W - side - 2) / mW, k = Math.min(kw, (outline && dh > you && mH * kw > AH ? AH_TALL : AH) / mH);   // (an outline taller than the child gets a taller stage, so the child beside it is not a speck)
  const off = (W - side - 2 - mW * k) / 2, ax = off + (kidWm + gap) * k, ox = ax + (dw - iw) * k / 2;
  const line = vert ? { v: true, x: outline ? ox + iw * k + 8 : ax + 3, y: 0, len: L * k, lab, dx: 0, k }
    : { v: false, x: ax + (dw - L) * k / 2, y: outline ? ih * k + P(7) : you * k * 0.62, len: L * k, lab, dx: clamp(ax + dw * k / 2, lab.length, outline ? 0 : ax - 6), k };
  return { mode: outline ? 'outline' : 'line', SH: high(Math.max(mH * k, vert ? L * k : line.y + P(LABEL))), k, kid: { x: off, w: kidWm * k, h: you * k }, out: outline ? box(k, ox) : undefined, line,
    larger: false, vert, outline };
}

/** the child: one plain friendly figure, the same on every card, as tall as the reader (its head's top to its soles) */
function Kid({ style, label }: { style: CSSProperties; label: string }) {
  return <svg className="bs-kid" viewBox="0 0 56 140" style={style} role="img" aria-label={label}>
    <circle cx="28" cy="13" r="13" />
    <path d="M18 31h20a6 6 0 0 1 6 5.6l2.6 46.6a4 4 0 0 1-4 4.2H13.4a4 4 0 0 1-4-4.2L12 36.6A6 6 0 0 1 18 31z" />
    <rect x="16" y="84" width="9.5" height="52" rx="4.7" /><rect x="30.5" y="84" width="9.5" height="52" rx="4.7" />
    <ellipse cx="18.5" cy="136" rx="8" ry="4" /><ellipse cx="37.5" cy="136" rx="8" ry="4" />
    <path d="M12.5 38.5 6 74" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
    <path d="M43.5 39 51.5 17" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
  </svg>;
}

/** “ten-year-old” is never broken at its hyphens at a line's end (in words, as the sentence's own numbers are up to twelve: with the digits, “nine 10-year-olds” does not read) */
const whole = (t: string): ReactNode[] => t.split(/(ten-year-old(?:’s|s)?)/).map((w, i) => i % 2 ? <span key={i} className="bs-nb">{w}</span> : w);

let LAST: Record<string, unknown> | null = null;
/** for the checks: what was drawn and the numbers it came from, with the drawing's own boxes as the browser laid them out */
export function besideProbe() {
  const el = document.querySelector<HTMLElement>('.bs'); if (!el || !LAST) return null;
  const r = (q: string) => { const n = el.querySelector(q); if (!n) return null; const b = n.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const t = (q: string) => { const n = el.querySelector(q); return n ? (n.textContent || '').replace(/\s+/g, ' ').trim() : null; };
  let kept: string | null = null; try { kept = localStorage.getItem(KEY); } catch { /* none */ }
  return { ...LAST, stage: r('.bs-stage'), kid: r('.bs-kid'), out: r('.bs-out'), line: r('.bs-line'), mark: r('.bs-mark'), says: t('.bs-say'), note: t('.bs-note'), who: t('.bs-who'),
    label: t('.bs-line b') || t('.bs-mark b'), editing: !!el.querySelector('.bs-edit'), kept };
}

export function Beside({ x, help }: { x: Life; help?: ReactNode }) {
  const [me, setMe] = useState(readerCm), [edit, setEdit] = useState(false), [bad, setBad] = useState(false), [u, setU] = useState(1);
  const input = useRef<HTMLInputElement>(null), fig = useRef<HTMLElement>(null);
  useEffect(() => { if (edit && input.current) { input.current.focus(); input.current.select(); } }, [edit]);
  // the stage's width on this screen: the labels are 12 px whatever it is, so on a narrow card they need more of the stage
  useLayoutEffect(() => { const el = fig.current; if (!el) return;
    const fit = () => { const w = Math.min(el.clientWidth, STAGE_MAX); if (w > 0) setU(v => Math.abs(v - w / W) < 0.005 ? v : w / W); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect(); }, []);
  const f = figOf(x, me.cm, u), s = say(x, me.cm, me.set), lv = x.p ? x.p[1] : 0, kind = x.lk || 'l', hom = isHom(x);
  LAST = { id: x.id, len: x.len ?? null, lk: kind, lq: x.lq || '', cm: me.cm, set: me.set, mode: f ? f.mode : 'none', m: f ? W / f.k : null, larger: !!f && f.larger, vert: !!f && f.vert,
    n: s ? s.n : null, how: s ? s.how : null, level: x.p ? lv : null, pic: x.p ? [x.p[2], x.p[3], x.p[8]] : null, outK: f && f.out ? f.out.k : null, lineK: f && f.line ? f.line.k : null, units: W, u };
  if (!f || !s) return <figure className="bs bs-none" data-mode="none" ref={fig}><p className="bs-say">No length is known well enough to draw it to scale.</p></figure>;
  const px = (v: number) => (v / W * 100).toFixed(3) + '%', py = (v: number) => (v / f.SH * 100).toFixed(3) + '%';
  const save = (ev: FormEvent) => { ev.preventDefault(); const raw = input.current ? input.current.value.trim() : '', v = Math.round(+raw);
    if (!raw) { keep(null); setMe({ cm: YOU_DEFAULT, set: false }); setEdit(false); setBad(false); return; }
    if (!(v >= YOU_MIN && v <= YOU_MAX)) { setBad(true); return; }
    keep(v); setMe({ cm: v, set: true }); setEdit(false); setBad(false); };
  const who = me.set ? `you, ${me.cm} cm` : `a ten-year-old, about ${YOU_DEFAULT} cm`, beside = me.set ? 'you' : 'a child';
  const mask = x.p && f.out ? silUrl(x.p[0]) : '';
  // what the drawing is, in a line or two right under it: whose outline and who drew it, what the line measures, what is not to scale
  const notes: ReactNode[] = [];
  if (f.out && lv === 2) notes.push(<>The outline is a relative’s, <i>{x.p![6]}</i>, laid to this size.</>);
  else if (f.out && lv === 1) notes.push(<>The outline is one of the group, <i>{x.p![6]}</i>.</>);
  if (kind === 'w') notes.push(<>The line is its wingspan. No free drawing shows its wings spread, so no outline is stretched to fit.</>);
  else if (hom) notes.push(<>The line is its height. The human family has no outlines here yet: each must first be checked against the bones.</>);
  else if (kind === 's') notes.push(<>The line is the height of its shoulder.</>);
  else if (!f.out && x.p) notes.push(<>{f.mode === 'small' ? 'Its outline cannot be measured in a straight line, so it is not drawn to scale.' : `The line is its ${kind === 't' ? 'height' : 'length'}. Its outline cannot be measured in a straight line, so it is not laid to the line.`}</>);
  else if (!f.out) notes.push(<>{f.mode === 'small' ? 'There is no free outline of it yet.' : `The line is its ${kind === 't' ? 'height' : kind === 'a' ? 'width' : 'length'}: there is no free outline of it yet.`}</>);
  if (f.mode === 'small') notes.push(f.mark && f.mark.dot ? <>Beside {beside} it would be smaller than the dot{f.larger ? ', so it is drawn again, larger' : ''}.</>
    : f.larger ? <>The small mark is its size beside {beside}; it is drawn again, larger, to show its shape.</> : <>The small mark is its size beside {beside}.</>);
  if (f.out) notes.push(<span className="bs-by">Outline by {x.p![4] || 'an unnamed artist'}.</span>);   // (the credit in full, with its licence, is at the foot of the card)
  return <figure className="bs" data-mode={f.mode} ref={fig}>
    <div className="bs-stage" style={{ aspectRatio: `${W} / ${f.SH.toFixed(2)}` }} data-m={(W / f.k).toFixed(5)} role="img" aria-label={`${x.n} beside ${me.set ? 'you' : 'a ten-year-old'}: ${s.head}, ${s.cmp}.`}>
      <Kid style={{ left: px(f.kid.x), width: px(f.kid.w), height: py(f.kid.h), bottom: py(FOOT) }} label={who} />
      {f.mark && <i className={'bs-mark' + (f.mark.dot ? ' dot' : '')} style={{ left: px(f.mark.x), width: px(f.mark.w), height: py(f.mark.h), bottom: py(FOOT) }}>{f.mark.lab && <b>{f.mark.lab}</b>}</i>}
      {f.lead && <svg className="bs-lead" viewBox={`0 0 ${W} ${f.SH.toFixed(2)}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={`M${f.lead[0].toFixed(1)} ${(f.SH - FOOT - f.lead[1]).toFixed(1)}L${f.lead[2].toFixed(1)} ${(f.SH - FOOT - f.lead[3]).toFixed(1)}`} /></svg>}
      {f.out && <i className="bs-out" style={{ left: px(f.out.x), width: px(f.out.w), height: py(f.out.h), bottom: py(f.out.b), WebkitMaskImage: mask, maskImage: mask }} />}
      {f.line && (f.line.v
        ? <i className="bs-line v" style={{ left: px(f.line.x), height: py(f.line.len), bottom: py(FOOT) }}><b>{f.line.lab}{f.line.tag && <small>{f.line.tag}</small>}</b></i>
        : <i className="bs-line h" style={{ left: px(f.line.x), width: px(f.line.len), bottom: py(FOOT + f.line.y) }}><b style={{ marginLeft: (f.line.dx * u).toFixed(1) + 'px' }}>{f.line.lab}{f.line.tag && <small> · {f.line.tag}</small>}</b></i>)}
      <i className="bs-ground" style={{ bottom: py(FOOT) }} />
    </div>
    {edit ? <form className="bs-you bs-edit" onSubmit={save} noValidate>{/* (noValidate: a number out of range is answered in the card's own words, not by the browser's bubble, which lay over the sentence) */}
        <label>Your height <input ref={input} type="number" inputMode="numeric" min={YOU_MIN} max={YOU_MAX} step={1} defaultValue={me.set ? me.cm : ''} placeholder={String(YOU_DEFAULT)} aria-label="Your height in centimetres" /> cm</label>
        <button type="submit" className="link">Done</button>
        <small role={bad ? 'alert' : undefined}>{bad ? <b>Between {YOU_MIN} and {YOU_MAX} cm, or leave it empty for a ten-year-old. </b> : null}It stays on this device and is never sent.</small>
      </form>
      : <div className="bs-you bs-read"><span className="bs-row">{/* (who it is, then what can be done about it: on a narrow card the second goes to a line of its own, and the dot between them, drawn in a strip the edge hides, goes with it out of sight) */}
        <span className="bs-me"><i className="bs-dot" aria-hidden="true" /><span className="bs-who">{who}</span></span>
        <span className="bs-do"><button className="link bs-change" onClick={() => setEdit(true)}>{me.set ? 'change' : 'use my height'}</button>{help}</span></span></div>}
    <p className="bs-say"><b>{s.head}</b>: {whole(s.cmp)}.</p>
    {notes.length > 0 && <p className="bs-note g3-note">{notes.map((n, i) => <span key={i}>{i > 0 ? ' ' : ''}{n}</span>)}</p>}
  </figure>;
}

/** for the checks: every card's drawing and sentence, worked out for a reader of `cm` on a stage of `u` screen pixels to the unit, with no card opened */
export const besideAll = (all: Life[], cm = YOU_DEFAULT, set = false, u = 1) => all.map(x => ({ id: x.id, len: x.len ?? null, lk: x.lk || 'l', lq: x.lq || '', sz: x.sz, hom: isHom(x),
  level: x.p ? x.p[1] : null, pic: x.p ? [x.p[2], x.p[3]] : null, fig: figOf(x, cm, u), said: say(x, cm, set), units: W }));

/** does the card's drawing show the animal's own picture? (when not, the card puts its small picture beside the name) */
export const besideHasOutline = (x: Life) => { const f = figOf(x, YOU_DEFAULT); return !!f && !!f.out; };
