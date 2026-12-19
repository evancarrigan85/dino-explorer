// The one size a card's drawing is laid out by, read here from the card's own words (content/animals `size`, data_hominins.js `height`)
// so that the app never parses free text. Nothing is added: every number returned is a number the card states.
//
//   sizeOf(text, { hom, upright })  →  null, or { len, lk, lq }
//     len  metres
//     lk   what it measures: 'l' long (the export leaves it out), 't' tall, 's' tall at the shoulder, 'a' across, 'sh' a shell's length,
//          'w' from wingtip to wingtip (never drawn by stretching an outline: a measured line)
//     lq   how the card hedges it, any of: 'u' the top of a range or an "up to", 'o' "over" or "or more", 'n' "under", 'p' "perhaps"
//
// The classic view (tools/source/app.js, `c.len`) takes the largest measure anywhere in the text. That draws Dunkleosteus at the 9 m its card
// calls an older books' figure, an aye-aye at the length of its tail, and three animals known from a skull at the skull's length. So here:
// words in brackets are asides and are not measures; a measure of a part (skull, tail, tusk, wings, a hatchling, a footprint) is not the
// animal; a clause the card hedges ("est.", "perhaps") is used only when it has no plain one; and of what is left, the largest.
const MEAS = /(\d+(?:\.\d+)?)\s*(?:(?:[–—-]|to)\s*(\d+(?:\.\d+)?)\s*)?(mm|cm|meters?|metres?|m)\b/gi;
const PART = /\b(skulls?|heads?|necks?|tusks?|jaws?|teeth|tooth|horns?|antlers?|claws?|hatchlings?|bab(?:y|ies)|newborns?|juveniles?|young|footprints?|tracks?|eggs?|wings?|fragments?|legs?|arms?|hands?|sails?|spines?|crests?|frills?|fronds?|leaves|leaf|seeds?|fins?|flippers?|plates?|burrows?|nests?|reefs?|mounds?)\b/i;
const TAIL_PART = /\btails?\b/i, TAIL_WHOLE = /\b(with|including|incl\.?|counting)\s+(?:(?:its|the|a|that)\s+)?(?:long\s+)?tail|most of (?:it|that|which)(?: is)? tail|nose to tail|head to tail|snout to tail|tip of (?:the )?tail/i;
const HEDGE = /\b(perhaps|maybe|est\.?|estimated?|estimates?|probably|possibly|uncertain|unknown|guess(?:ed)?|may have|might|roughly guessed|if complete|scaled from|judging)\b|\?/i;

export function measures(text) {   // every length the text states, in metres (the top of a range)
  const out = []; let m; MEAS.lastIndex = 0;
  while ((m = MEAS.exec(text))) { const k = /^mm/i.test(m[3]) ? 0.001 : /^cm/i.test(m[3]) ? 0.01 : 1; out.push({ v: Math.max(+m[1], +(m[2] || 0)) * k, lo: m[2] ? Math.min(+m[1], +m[2]) * k : null, at: m.index, end: m.index + m[0].length }); }
  return out;
}

export function sizeOf(text, opt = {}) {
  if (!text) return null;
  const asides = (String(text).match(/\([^)]*\)/g) || []).join(' ').toLowerCase();
  if (/\bfragments?\b|\bincomplete\b|\bpartial\b|\ba piece\b/.test(asides)) return null;        // the measure is of what was found, not of the animal
  const unsure = /estimat|uncertain|not certain|guess|disputed|debated|\bfrom (?:a |the |its )?(?:footprints?|tracks?|tooth|teeth|jaws?|skull|bones?)\b/.test(asides);
  const main = String(text).replace(/\([^)]*\)/g, ' ');                       // asides in brackets are not measures of the animal
  const cands = [];
  for (const clause of main.split(/[;,]|\s—\s|(?<![\d.])\s–\s|\bplus\b|\bbut\b|\band\b/i)) {      // (a dash between two numbers is a range, not a break)
    const ms = measures(clause); if (!ms.length) continue;
    const c = clause.toLowerCase();
    const part = (PART.test(c) && !/\bat the head\b|\bhead[- ]body\b|\bhead and body\b/.test(c)) || (TAIL_PART.test(c) && !TAIL_WHOLE.test(c) && !/\bwith(?:out)?\b|\bbody\b/.test(c));
    const wing = /wing\s?span|wingtip|wing tip/.test(c);
    const lk = wing ? 'w' : opt.hom ? 't' : /\bshoulders?\b|\bat the hip\b|\bhip height\b|\bwithers\b/.test(c) ? 's' : /\b(tall|high|height|standing|stood|stands)\b/.test(c) ? 't'
      : /\b(across|wide|width|diameter)\b/.test(c) ? 'a' : /\bshells?\b|\bcarapace\b/.test(c) ? 'sh' : 'l';
    for (const q of ms) {
      const before = c.slice(0, q.at);
      let lq = '';
      if (!/\baverages?\b/.test(c) && (q.lo != null || /\b(up to|as much as|as long as|at most|max(?:imum)?|largest|biggest|reach(?:ed|ing|es)?|to)\b[^0-9]*$/.test(before))) lq += 'u';
      if (/\b(over|more than|at least|above)\b[^0-9]*$/.test(before) || /^\s*(?:or more|or longer|\+)/.test(c.slice(q.end))) lq += 'o';
      if (/\b(under|less than|below|smaller than|shorter than)\b[^0-9]*$/.test(before)) lq += 'n';
      if (unsure || HEDGE.test(c)) lq += 'p';
      cands.push({ len: q.v, lk, lq, part: part && !wing });
    }
  }
  const whole = cands.filter(q => !q.part); if (!whole.length) return null;
  const wings = whole.filter(q => q.lk === 'w');
  let pool = wings.length ? wings : whole;
  if (!wings.length && opt.upright && whole.some(q => q.lk === 't')) pool = whole.filter(q => q.lk === 't');   // an outline seen standing tall is laid out by the card's height
  const plain = pool.filter(q => !q.lq.includes('p')); if (plain.length) pool = plain;
  const best = pool.reduce((a, b) => (b.len > a.len ? b : a));
  let lq = best.lq;
  if (!lq.includes('u') && !lq.includes('o') && !lq.includes('n') && !/\baverages?\b/i.test(main) && pool.some(q => q.lk === best.lk && q.len < best.len * 0.999)) lq = 'u' + lq;   // the card gives smaller ones too (females, other kinds)
  return { len: +best.len.toFixed(6), lk: best.lk, lq };
}
