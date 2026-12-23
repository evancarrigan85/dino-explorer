// Builds the one self-contained page. The content lives in content/ — periods.json, animals/<period id>.json (one
// file per period) and geology.json — and the rest in the data modules here; everything is checked before it is written,
// and any problem stops the build.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const SRC = new URL('.', import.meta.url).pathname, OUT = process.argv[2];
const CONTENT = process.env.BU_CONTENT || SRC + '../../content/';   // BU_CONTENT: tools/test.js checks that the build refuses broken content
const readJSON = f => JSON.parse(fs.readFileSync(CONTENT + f, 'utf8'));
const { HOMININS, MILESTONES } = require('./data_hominins.js');
const T = require('./data_time.js');
const C = require('./data_class.js');
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const problems = [];

// ── periods and their animals ──
// The fields an animal may have (an unknown field is a problem: usually a typo). Each animal is written to the page with
// its fields in the order its file gives them; new animals should follow this order.
const ORDER = ['name', 'emoji', 'diet', 'size', 'habitat', 'lived', 't', 'g', 'c', 'means', 'fact', 'know', 'debate', 'taxonomy', 'discovery', 'keyResearchers', 'citation', 'weird', 'sites'];
const periods = readJSON('periods.json');
const byId = Object.fromEntries(periods.map(p => [p.id, p]));
{ const files = new Set(fs.readdirSync(CONTENT + 'animals').filter(f => f.endsWith('.json')));
  for (const p of periods) {
    if (!p.insight) problems.push('no insight: ' + p.id);
    if (!(p.start > p.end)) problems.push('period ' + p.id + ': start must be older than end');
    const f = p.id + '.json'; if (!files.delete(f)) { problems.push('content/animals/' + f + ' is missing'); p.creatures = []; continue; }
    p.creatures = readJSON('animals/' + f);
    for (const c of p.creatures) for (const [k, v] of Object.entries(c)) {
      if (!ORDER.includes(k)) problems.push(c.name + ': unknown field ' + k + ' (allowed: ' + ORDER.join(', ') + ')');
      else if (v === '' || v === null) problems.push(c.name + ': ' + k + ' is empty — leave the field out instead');
    }
  }
  for (const f of files) problems.push('content/animals/' + f + ': no period has that id');
  periods.forEach((p, i) => { if (i && !(p.start <= periods[i - 1].start)) problems.push('period ' + p.id + ' is out of order in periods.json'); });
}
const allC = periods.flatMap(p => p.creatures);
const allNames = new Set(allC.map(c => c.name));
const SITE_REFS = JSON.parse(fs.readFileSync(SRC + 'refs.json', 'utf8'));
// checks
const keys = new Set(HOMININS.map(h => h.id));
const TYPES = ['dino', 'bird', 'ptero', 'marine', 'croc', 'reptile', 'synapsid', 'mammal', 'hominin', 'amphib', 'fish', 'invert', 'plant', 'micro'];
// sister branches: a family line may hold one of each pair, never both (30 Nov: three cards had Ornithischia inside Saurischia)
const SISTERS = [['Saurischia', 'Ornithischia'], ['Theropoda', 'Sauropodomorpha'], ['Synapsida', 'Sauropsida'], ['Synapsida', 'Reptilia'], ['Dinosauria', 'Pterosauria']];
const NOT_SYNAPSID = s => /mammal family tree/i.test(s) || /\b(?:a|an|first|early) (?:[\w-]+ ){0,3}synapsids?\b/i.test(s);
if (!NOT_SYNAPSID('One of the first synapsids to return to water!') || NOT_SYNAPSID('It hunted the synapsids of its day, the mammals’ distant relatives.')) problems.push('the synapsid check no longer tells its two test sentences apart');
for (const p of periods) for (const c of p.creatures) {
  const tx = c.taxonomy ? c.taxonomy.split(' › ') : [];
  for (const [a, b] of SISTERS) if (tx.includes(a) && tx.includes(b)) problems.push(`${c.name}: its family line puts ${a} and ${b} in one line, but they are separate branches`);
  const k = slug(c.name); if (keys.has(k)) problems.push('duplicate key ' + k); keys.add(k);
  // a card filed outside the mammals' side may not call itself one of it (21 Dec 2026: Mesosaurus, a reptile, was “one of the first synapsids … part of the mammal family tree”)
  if (!['synapsid', 'mammal', 'hominin'].includes(c.g) && NOT_SYNAPSID(c.fact || '')) problems.push(`${c.name}: filed as ${c.g}, but its words call it a synapsid or part of the mammal family tree`);
  for (const f of ['name', 'emoji', 'diet', 'size', 'lived', 't', 'g', 'c', 'fact', 'sites']) if (c[f] === undefined) problems.push(c.name + ' missing ' + f);
  if (c.t && !(c.t[0] >= c.t[1])) problems.push(c.name + ' bad t');
  if (!TYPES.includes(c.g)) problems.push(c.name + ' bad type ' + c.g);
  if (c.t && (c.t[0] < p.end - 1e-9 || c.t[1] > p.start + 1e-9)) problems.push(`${c.name} [${c.t}] never overlaps its period ${p.id} [${p.start},${p.end}]`);
  for (const s of c.sites || []) if (!(Math.abs(s[0]) <= 90 && Math.abs(s[1]) <= 180 && typeof s[2] === 'string')) problems.push(c.name + ' bad site ' + JSON.stringify(s));
  // the age of a site's own rocks, where it is given: oldest first, meeting the animal's own time, from a verified paper
  for (const s of c.sites || []) if (s[3] && !(s[3][0] >= s[3][1] && s[3][0] >= c.t[1] && s[3][1] <= c.t[0] && SITE_REFS[s[3][2]])) problems.push(c.name + ': its site ' + s[2] + ' has an age that is out of order, misses its life, or cites no verified paper');
}
for (const h of HOMININS) for (const s of h.sites) if (!(Math.abs(s[0]) <= 90 && Math.abs(s[1]) <= 180)) problems.push(h.id + ' bad site');
// ── each card against the fossil record (1 Dec, after the Denver test): its dates and family against the Paleobiology
// Database (content/pbdb_ages.json, from tools/build_ages.py). A difference stops the build unless content/ages_reviewed.json
// says why; a card whose difference is still 'to check' says so on the page (ageNote).
const AGES = { checked: 0, kinds: {}, synonyms: 0 };
const REC = readJSON('pbdb_record.json').cards;
{ const A = readJSON('pbdb_ages.json').cards, R = readJSON('ages_reviewed.json'), KINDS = ['name clash', 'living', 'debated', 'to check'];
  for (const k of Object.keys(REC)) if (!A[k]) problems.push(`content/pbdb_record.json has ${k}, which content/pbdb_ages.json does not: rebuild it with tools/build_record.py`);
  for (const c of allC) {
    const r = A[c.name], rv = R[c.name];
    if (!r) { if (rv) problems.push(`${c.name}: listed in content/ages_reviewed.json but not in content/pbdb_ages.json`); continue; }
    AGES.checked++;
    const [asked, pname, , fa, la, phylum, , , family] = r, tol = Math.max(2, 0.04 * c.t[0]);
    if (!asked.startsWith('!')) { c.pg = [...new Set([asked, pname.split(' ')[0]])]; c.pn = r[9];
      // what the fossil record holds, for "How do we know?" (content/pbdb_record.json, tools/build_record.py): fossils and dig sites
      // the database lists, who named it and when, and its first and last appearance there
      const rec = REC[c.name]; if (rec && rec[0] > 0) c.rec = [rec[0], rec[1], rec[2], rec[3], rec[4], pname.split(' ')[0]]; }   // its genus in the database (a dig's finds lead to the card) and how many finds it has there (the list's 'best known first')
    if (asked.replace('!', '') !== pname.split(' ')[0]) AGES.synonyms++;
    const dates = asked.startsWith('!') ? `the fossil database has only a ${phylum} called ${asked.slice(1)}`
      : c.t[1] > fa + tol ? `[${c.t}] is older than its oldest find in the fossil database (${fa} Ma)`
      : c.t[0] < la - tol ? `[${c.t}] is younger than its youngest find in the fossil database (${la} Ma)` : '';
    const fam = family && !/^NO_/.test(family) && c.taxonomy && !c.taxonomy.split(' › ').includes(family) ? `its family line leaves out ${family}, the fossil database’s family for it` : '';
    const issue = [dates, fam].filter(Boolean).join('; ');
    if (issue && !rv) problems.push(`${c.name}: ${issue} — fix the card, or say why in content/ages_reviewed.json`);
    else if (!issue && rv) problems.push(`${c.name}: agrees with the fossil database now — take it out of content/ages_reviewed.json`);
    else if (rv) {
      if (!KINDS.includes(rv.kind) || !rv.note) problems.push(`${c.name}: content/ages_reviewed.json needs a kind (${KINDS.join(', ')}) and a note`);
      AGES.kinds[rv.kind] = (AGES.kinds[rv.kind] || 0) + 1;
      if (rv.kind === 'to check') c.ageNote = (dates ? `The Paleobiology Database, a shared list of fossil finds, dates its fossils ${fa}–${la} million years ago; this card says ${c.t[0]}–${c.t[1]}.`
        : `The Paleobiology Database, a shared list of fossil finds, puts it in a different family, ${family}.`) + ' Which is right has not been checked here yet.';
    }
  }
  for (const k of Object.keys(R)) if (!k.startsWith('_') && !allNames.has(k)) problems.push('content/ages_reviewed.json: no animal named ' + k);
}
// ── geology cards ── (content/geology.json)
const geo = readJSON('geology.json');

// ── emit ──
const J = JSON.stringify;
let data = `// ============================================================
// DATA — periods, animals, the human family, the time scale
// ============================================================
// An animal:  name, emoji, diet, size, habitat, lived (text), fact
//   t      [first, last] in million years ago      g  kind of animal
//   c      lineage, broad to narrow                means  what the name means
//   know / debate   museum-label notes ("How do we know?", "Still debated")
//   sites  fossil localities today [lat, lon, label] — the map carries each
//          one back to where that spot was when the animal was alive
const PERIODS = [\n`;
for (const p of periods) {
  const head = Object.assign({}, p); delete head.creatures; delete head.insight;
  data += `{\n  ${Object.entries(head).filter(([, v]) => v !== undefined).map(([k, v]) => k + ':' + J(v)).join(', ')},\n`;
  data += `  insight: ${J(p.insight, null, 1).replace(/\n\s*/g, ' ')},\n  creatures: [\n`;
  data += p.creatures.map(c => '    ' + J(c)).join(',\n') + '\n  ]\n},\n';
}
data += '];\n\n';
const hsrc = fs.readFileSync(SRC + 'data_hominins.js', 'utf8');
data += hsrc.slice(0, hsrc.indexOf("if (typeof module")).trim() + '\n';
const { FOODWEBS } = require('./data_foodweb.js');
// who ate whom, kept honest (21 Dec 2026: five links joined animals whose cards never overlapped in time, Hyneria and Tiktaalik among them,
// and one “fossil proof” named no fossil): a link is proof or likely; proof says what was found; two animals with cards are joined only if
// their cards' times overlap by more than a shared edge; an animal with a card lived in its web's period
{ const cardOf = new Map(allC.map(c => [c.name, c]));
  for (const [pid, w] of Object.entries(FOODWEBS)) { const P = byId[pid]; if (!P) continue; const seen = new Set();
    for (const [k, n] of Object.entries(w.nodes)) { const c = n[3] && cardOf.get(n[3]); if (![0, 1, 2, 3].includes(n[2])) problems.push(`foodweb ${pid}: ${n[0]} has no level`);
      if (c && !(Math.min(c.t[0], P.start) - Math.max(c.t[1], P.end) > 0)) problems.push(`foodweb ${pid}: ${c.name} [${c.t}] did not live in its period`); }
    for (const l of w.links) { const a = w.nodes[l[0]], z = w.nodes[l[1]]; if (!a || !z) continue; const name = a[0] + ' → ' + z[0];
      if (l[2] !== 'proof' && l[2] !== 'likely') problems.push(`foodweb ${pid}: ${name} is neither proof nor likely`);
      if (l[2] === 'proof' && !l[3]) problems.push(`foodweb ${pid}: ${name} is fossil proof but does not say what was found`);
      if (z[2] === 0) problems.push(`foodweb ${pid}: ${z[0]} makes its own food but is given a meal`);
      if (seen.has(l[0] + '>' + l[1])) problems.push(`foodweb ${pid}: ${name} is listed twice`); seen.add(l[0] + '>' + l[1]);
      const ca = a[3] && cardOf.get(a[3]), cz = z[3] && cardOf.get(z[3]);
      if (ca && cz && !(Math.min(ca.t[0], cz.t[0]) - Math.max(ca.t[1], cz.t[1]) > 0)) problems.push(`foodweb ${pid}: ${z[0]} is given ${a[0]} to eat, but their cards’ times never overlap ([${ca.t}], [${cz.t}])`); } } }
for (const [pid, w] of Object.entries(FOODWEBS)) { if (!byId[pid]) problems.push('foodweb: bad period ' + pid); for (const [id, n] of Object.entries(w.nodes)) if (n[3] && !allNames.has(n[3])) problems.push('foodweb ' + pid + ': no animal named ' + n[3]); for (const l of w.links) if (!w.nodes[l[0]] || !w.nodes[l[1]]) problems.push('foodweb ' + pid + ': bad link ' + l.join('>')); }
const fsrc = fs.readFileSync(SRC + 'data_foodweb.js', 'utf8');
data += fsrc.slice(fsrc.indexOf('// ===='), fsrc.indexOf("if (typeof module")).trim() + '\n';
const dsrc = fs.readFileSync(SRC + 'data_drowned.js', 'utf8');
data += dsrc.slice(dsrc.indexOf('// ===='), dsrc.indexOf("if (typeof module")).trim() + '\n';
// ── peer-reviewed sources (verified against Crossref by tools/verify_refs.py) ──
const RAW = JSON.parse(fs.readFileSync(SRC + 'refs.json', 'utf8'));
const { CULTURES } = require('./data_cultures.js'), { DROWNED } = require('./data_drowned.js');
const { FINDS, FIND_ERAS, FIND_THEMES, INSPIRATIONS } = require('./data_finds.js');
const { TREES } = require('./data_trees.js');
const { EXTINCTIONS } = require('./data_extinctions.js');
{ const { STORIES } = require('./data_stories.js');
  for (const st of STORIES) {
    if (!st.steps.length || st.steps[0][0] !== 0 || st.steps.some((s, i) => i && s[0] <= st.steps[i - 1][0])) problems.push('story ' + st.id + ': steps must start at 0 and rise');
    const ck = st.ka || st.ma;
    if (!ck || ck[0][0] !== 0 || ck[ck.length - 1][0] !== 1 || ck.some((a, i) => i && (a[0] <= ck[i - 1][0] || a[1] > ck[i - 1][1]))) problems.push('story ' + st.id + ': the clock must run 0→1, forward in time');
    if (!st.onmap || !st.know || !st.debate) problems.push('story ' + st.id + ': needs onmap, know and debate');
    if (st.margin && st.margin.edges.some(e => e[1].length !== st.margin.lons.length)) problems.push('story ' + st.id + ': every ice edge needs one latitude per longitude');
  }
  const ssrc = fs.readFileSync(SRC + 'data_stories.js', 'utf8');
  data += ssrc.slice(ssrc.indexOf('// ===='), ssrc.indexOf("if (typeof module")).trim() + '\n';
}
{ for (const e of EXTINCTIONS) {
    const p = byId[e.id];
    if (!p || !p.insight || !p.insight.ext) { problems.push('extinction ' + e.id + ': its period has no extinction entry (insight.ext in content/periods.json)'); continue; }
    if (!(e.from > e.to && e.t <= e.from && e.t >= e.to - 1e-9)) problems.push('extinction ' + e.id + ': the scene must run through its moment');
    if (!(e.win[0] >= e.from && e.win[1] <= e.to)) problems.push('extinction ' + e.id + ': the timeline window must hold the scene');
    if (!e.steps.length || e.steps[0][0] !== 0 || e.steps.some((s, i) => i && s[0] <= e.steps[i - 1][0])) problems.push('extinction ' + e.id + ': steps must start at 0 and rise');
    if (!['ice', 'anoxia', 'traps', 'rift', 'impact', 'people', 'now'].includes(e.scene)) problems.push('extinction ' + e.id + ': unknown scene ' + e.scene);
  }
  const xsrc = fs.readFileSync(SRC + 'data_extinctions.js', 'utf8');
  data += xsrc.slice(xsrc.indexOf('// ===='), xsrc.indexOf("if (typeof module")).trim() + '\n';
}
const { SITE_SCENES } = require('./data_sites.js');
// silhouettes-data.js holds three constants: SIL (the scenes), SILI (every picture) and SILA (every animal card → picture)
const silSrc = fs.readFileSync(SRC + 'silhouettes-data.js', 'utf8');
const silConst = name => { const i = silSrc.indexOf('const ' + name + ' = '); if (i < 0) return null; const a = silSrc.indexOf('{', i); return JSON.parse(silSrc.slice(a, silSrc.indexOf(';\n', a))); };
{ // icons: every emoji in the table has a drawn icon, and every animal stand-in is that animal’s own silhouette
  const { EMOJI_ICON, EMOJI_SIL } = require('./icon_map.js'), { ICONS } = require('./icons-data.js'), SA = silConst('SILA') || {};
  for (const [e, n] of Object.entries(EMOJI_ICON)) if (!ICONS[n]) problems.push('icon_map: ' + e + ' wants icon ' + n + ', which icons-data.js does not have (run tools/build_icons.mjs)');
  for (const [e, n] of Object.entries(EMOJI_SIL)) if (!SA[n] || SA[n][1] !== 0) problems.push('icon_map: ' + e + ' stands for ' + n + ', which has no silhouette of its own');
}
{ const SILI = silConst('SILI'), SILA = silConst('SILA');
  if (SILA) {
    for (const [k, i] of Object.entries(SILI)) {
      if (!fs.existsSync(SRC + '../../tiles/sil/p/' + k + '.png')) problems.push('silhouette picture ' + k + ' is missing from tiles/sil/p');
      if (![0, 1, 2, 3].includes(i[3])) problems.push('silhouette picture ' + k + ' has a licence that is not CC0, public domain or CC BY');
    }
    for (const [n, a] of Object.entries(SILA)) { if (!allNames.has(n)) problems.push('silhouette for ' + n + ', which is not an animal here'); if (!SILI[a[0]]) problems.push('silhouette for ' + n + ': picture ' + a[0] + ' is not in SILI'); }
  }
}
{ const ok = new Set(['air', 'bank', 'edge', 'sand', 'water']);
  for (const st of SITE_SCENES) {
    if (!st.cast || !st.cast.length) problems.push('site ' + st.id + ': no animals');
    for (const c of st.cast || []) { if (!ok.has(c.zone)) problems.push('site ' + st.id + ': ' + c.name + ' has no zone'); const refKeys = new Set(Object.keys(JSON.parse(fs.readFileSync(SRC + 'refs.json', 'utf8'))));
      if (!(c.len > 0) || !c.sz || !(c.sz.a > 0)) problems.push('site ' + st.id + ': ' + c.name + ' needs a size (len and sz) — “size not known” is not allowed; give the best estimate and its basis');
      if (c.basis && !['paper', 'museum', 'popular', 'relatives'].includes(c.basis.k)) problems.push('site ' + st.id + ': ' + c.name + ': unknown basis ' + c.basis.k);
      if (c.basis && c.basis.ref && !refKeys.has(c.basis.ref)) problems.push('site ' + st.id + ': ' + c.name + ': its size cites ' + c.basis.ref + ', which is not a verified reference (refs.json)');
      if (c.basis && !c.basis.text) problems.push('site ' + st.id + ': ' + c.name + ': its size basis needs words for the page'); }
    for (const n of st.open || []) if (!allNames.has(n)) problems.push('site ' + st.id + ': opens from ' + n + ', which is not an animal here');
    { const SIL = silConst('SIL');
      for (const c of st.cast || []) if (c.sil && !SIL[c.sil]) problems.push('site ' + st.id + ': ' + c.name + ' wants silhouette ' + c.sil + ', which silhouettes-data.js does not have');
      for (const k in SIL) if (!fs.existsSync(SRC + '../../' + SIL[k].f)) problems.push('silhouette ' + k + ': ' + SIL[k].f + ' is missing'); }
  }
  const ssrc = fs.readFileSync(SRC + 'data_sites.js', 'utf8');
  data += ssrc.slice(ssrc.indexOf('// ===='), ssrc.indexOf("if (typeof module")).trim() + '\n';
}
const { EMPIRES, BELIEFS, BELIEF_FAMILIES, TRADE, WORKS, OLD } = require('./data_history.js');
{ const ids = new Set();
  for (const e of EMPIRES) {
    if (ids.has(e.id)) problems.push('empire ' + e.id + ': duplicate id'); ids.add(e.id);
    if (!(e.from < e.to && e.peak >= e.from && e.peak <= e.to)) problems.push('empire ' + e.id + ': peak must lie between its start and end');
    if (!(Math.abs(e.cap[0]) <= 90 && Math.abs(e.cap[1]) <= 180)) problems.push('empire ' + e.id + ': bad capital');
    if (e.poly && (e.poly.length < 4 || e.poly.some(q => !(Math.abs(q[0]) <= 90 && Math.abs(q[1]) <= 180)))) problems.push('empire ' + e.id + ': bad sketch');
    if (!e.story || !e.legacy || !e.where || !e.color) problems.push('empire ' + e.id + ': missing a field');
  }
  for (const b of BELIEFS) {
    if (ids.has(b.id)) problems.push('belief ' + b.id + ': duplicate id'); ids.add(b.id);
    if (!BELIEF_FAMILIES.some(f => f[0] === b.fam)) problems.push('belief ' + b.id + ': unknown family ' + b.fam);
    for (const g of b.grew || []) if (!BELIEFS.some(x => x.id === g)) problems.push('belief ' + b.id + ': grew from unknown ' + g);
    if (!b.idea || !b.who || !b.when || !b.today) problems.push('belief ' + b.id + ': missing a field');
    for (const sp of b.spread) if (!(sp[0] >= b.year && Math.abs(sp[1]) <= 90 && Math.abs(sp[2]) <= 180)) problems.push('belief ' + b.id + ': bad spread point ' + sp[3]);
  }
  const okPt = q => Array.isArray(q) && Math.abs(q[0]) <= 90 && Math.abs(q[1]) <= 180;
  for (const e of EMPIRES) for (const [i, st] of (e.stages || []).entries()) {
    if (!(st[0] >= e.from && st[0] <= e.to) || (i && st[0] <= e.stages[i - 1][0])) problems.push('empire ' + e.id + ': stage years must rise within its lifetime');
    if (st[1] === null ? !e.poly : st[1].some(poly => poly.length < 4 || !poly.every(okPt))) problems.push('empire ' + e.id + ': bad stage sketch at ' + st[0]);
    if (!st[2]) problems.push('empire ' + e.id + ': stage ' + st[0] + ' needs a note');
  }
  for (const r of TRADE) {
    if (ids.has(r.id)) problems.push('route ' + r.id + ': duplicate id'); ids.add(r.id);
    if (!(r.from < r.to) || !okPt(r.label) || !r.paths.length || r.paths.some(pa => pa.length < 2 || !pa.every(okPt))) problems.push('route ' + r.id + ': bad dates or path');
    if (!r.goods || !r.story || !r.legacy || !r.color) problems.push('route ' + r.id + ': missing a field');
  }
  for (const w of WORKS) {
    if (ids.has(w.id)) problems.push('work ' + w.id + ': duplicate id'); ids.add(w.id);
    if (!(w.year <= w.done) || !okPt(w.at) || (w.end != null && w.end < w.done)) problems.push('work ' + w.id + ': bad dates or place');
    if (!w.story || !w.who || !w.where) problems.push('work ' + w.id + ': missing a field');
  }
  for (const o of OLD) {
    if (ids.has(o.id)) problems.push('old place ' + o.id + ': duplicate id'); ids.add(o.id);
    if (!['sumer', 'nile', 'indus'].includes(o.area)) problems.push('old place ' + o.id + ': unknown area ' + o.area);
    if (!['city', 'river', 'fields'].includes(o.kind) || !okPt(o.at) || !(o.from < o.to) || !o.note) problems.push('old place ' + o.id + ': bad kind, place, dates or note');
    if (o.kind === 'river' && !(o.path && o.path.length > 1 && o.path.every(okPt))) problems.push('old place ' + o.id + ': bad river path');
    if (o.kind === 'fields' && !(o.poly && o.poly.length > 3 && o.poly.every(okPt))) problems.push('old place ' + o.id + ': bad fields sketch');
  }
  const hsrc = fs.readFileSync(SRC + 'data_history.js', 'utf8');
  data += hsrc.slice(hsrc.indexOf('// ===='), hsrc.indexOf("if (typeof module")).trim() + '\n';
}
const { YOU_LINE } = require('./data_you.js');
{ YOU_LINE.forEach((y, i) => {
    if (i && YOU_LINE[i - 1].to !== y.from) problems.push('you: gap or overlap before ' + y.from);
    if (!(y.at <= y.from && y.at >= y.to)) problems.push('you: "at" outside its range at ' + y.from);
    if (y.like && !allNames.has(y.like)) problems.push('you: no animal card named ' + y.like);
    if (y.hom && !HOMININS.some(h => h.id === y.hom)) problems.push('you: no hominin ' + y.hom);
    const c = y.like && allC.find(x => x.name === y.like); if (c && (y.at > c.t[0] + 12 || y.at < c.t[1] - 12)) problems.push('you: ' + y.like + ' did not live near ' + y.at);
  });
  if (YOU_LINE[0].from !== 4567 || YOU_LINE[YOU_LINE.length - 1].to !== 0) problems.push('you: the line must run from 720 to 0');
  const ysrc = fs.readFileSync(SRC + 'data_you.js', 'utf8');
  data += ysrc.slice(ysrc.indexOf('// ===='), ysrc.indexOf("if (typeof module")).trim() + '\n';
}
{ const paths = allC.map(c => c.c), ids = new Set();
  const walk = (n, tree) => {
    if (!n.n) problems.push('tree ' + tree + ': a branch has no name');
    for (const p of n.paths || []) if (!paths.some(q => q === p || q.startsWith(p + ' › '))) problems.push('tree ' + tree + ': no animal on the path "' + p + '" (branch ' + n.n + ')');
    const trunks = (n.kids || []).filter(k => k.trunk).length; if (trunks > 1) problems.push('tree ' + tree + ': ' + n.n + ' has two trunks');
    if (n.link && !TREES.some(t => t.id === n.link)) problems.push('tree ' + tree + ': ' + n.n + ' links to unknown tree ' + n.link);
    (n.kids || []).forEach(k => walk(k, tree));
  };
  for (const t of TREES) { if (ids.has(t.id)) problems.push('tree ' + t.id + ': duplicate id'); ids.add(t.id); walk(t.root, t.id); }
  const tsrc = fs.readFileSync(SRC + 'data_trees.js', 'utf8');
  data += tsrc.slice(tsrc.indexOf('// ===='), tsrc.indexOf("if (typeof module")).trim() + '\n';
}
{ const seen = new Set();
  for (const f of FINDS) {
    if (seen.has(f.id)) problems.push('find ' + f.id + ': duplicate id'); seen.add(f.id);
    if (!FIND_ERAS.some(e => e[0] === f.era)) problems.push('find ' + f.id + ': unknown era ' + f.era);
    if (!FIND_THEMES[f.theme]) problems.push('find ' + f.id + ': unknown theme ' + f.theme);
    if (f.animal && !allNames.has(f.animal)) problems.push('find ' + f.id + ': no animal card named ' + f.animal);
    if (f.hom && !HOMININS.some(h => h.id === f.hom)) problems.push('find ' + f.id + ': no hominin ' + f.hom);
    if (f.at && !(Math.abs(f.at[0]) <= 90 && Math.abs(f.at[1]) <= 180)) problems.push('find ' + f.id + ': bad coordinates');
    if (!f.story || !f.who || !f.where || !f.when || typeof f.year !== 'number') problems.push('find ' + f.id + ': missing a field');
  }
  const fsrc = fs.readFileSync(SRC + 'data_finds.js', 'utf8');
  data += fsrc.slice(fsrc.indexOf('// ===='), fsrc.indexOf("if (typeof module")).trim() + '\n';
}
{ // what helped people and what threatened them (Humans tab, “At this time”)
  const { SURVIVAL } = require('./data_survival.js'), seen = new Set();
  for (const v of SURVIVAL) {
    if (seen.has(v.id)) problems.push('survival ' + v.id + ': duplicate id'); seen.add(v.id);
    if (!['help', 'threat'].includes(v.kind)) problems.push('survival ' + v.id + ': kind must be help or threat');
    const w = v.t || v.y;
    if (!!v.t === !!v.y || !Array.isArray(w) || w.length !== 2 || !(v.t ? w[0] > w[1] && w[1] >= 0 : w[0] < w[1])) problems.push('survival ' + v.id + ': needs one of t [from, to] (Ma, from > to) or y [from, to] (calendar years)');
    if (!v.icon || !v.name || !v.text || !v.where) problems.push('survival ' + v.id + ': missing a field');
    if (/'/.test(v.name + v.text + v.where + (v.debate || ''))) problems.push('survival ' + v.id + ': use ’ not a straight quote');
  }
  const vsrc = fs.readFileSync(SRC + 'data_survival.js', 'utf8');
  data += vsrc.slice(vsrc.indexOf('// ===='), vsrc.indexOf("if (typeof module")).trim() + '\n';
}
const { CHAPTERS } = require('./data_mammals.js');
{ // the Age of Mammals, chapter by chapter: one per epoch, inside its period, in order
  const seen = new Set();
  for (const c of CHAPTERS) {
    if (seen.has(c.id) || byId[c.id]) problems.push('chapter ' + c.id + ': duplicate id'); seen.add(c.id);
    if (!(c.start > c.end) || !c.title || !c.desc || !c.mapTitle || !c.big || !c.know || !c.today || !Array.isArray(c.signs) || c.signs.length < 3) problems.push('chapter ' + c.id + ': missing a field');
    if (/'/.test(JSON.stringify(c))) problems.push('chapter ' + c.id + ': use ’ not a straight quote');
  }
  for (let i = 1; i < CHAPTERS.length; i++) if (CHAPTERS[i].start !== CHAPTERS[i - 1].end) problems.push('chapter ' + CHAPTERS[i].id + ': does not start where ' + CHAPTERS[i - 1].id + ' ends');
  const msrc = fs.readFileSync(SRC + 'data_mammals.js', 'utf8');
  data += msrc.slice(msrc.indexOf('// ===='), msrc.indexOf("if (typeof module")).trim() + '\n';
}
{ // reconstruction briefs (content/briefs/): every decision with its status, its reason and its verified papers
  const { loadBriefs, checkBrief } = await import('../briefs.mjs'), { loadPlaces } = await import('../places.mjs'), places = loadPlaces(), refs = JSON.parse(fs.readFileSync(SRC + 'refs.json', 'utf8')), { SITE_SCENES } = require('./data_sites.js');
  for (const B of loadBriefs()) problems.push(...checkBrief(B, { refs, site: [...SITE_SCENES, ...places].find(s => s.id === B.site) }));
  for (const s of SITE_SCENES) if (!loadBriefs().some(B => B.site === s.id)) problems.push('site scene ' + s.id + ': no reconstruction brief in content/briefs/');
}
{ // life on the map (data_mapfauna.js, drawn by creatures.js): a real card, a plan that exists, and words for any group
  const { LIFE_ON_MAP } = require('./data_mapfauna.js'), { CREATURES } = require('./creatures.js'), seen = new Set();
  for (const f of LIFE_ON_MAP) {
    const who = 'life on the map: ' + f.name;
    if (!allNames.has(f.name)) problems.push(who + ': no animal card has that name');
    if (!CREATURES.PLANS[f.plan]) problems.push(who + ': creatures.js has no plan ' + f.plan);
    if (!['land', 'sea', 'air', 'shore'].includes(f.where)) problems.push(who + ': where must be land, sea, air or shore');
    if (!(f.m > 0)) problems.push(who + ': no length');
    if (f.n > 1 && !(f.group && f.group.length > 20)) problems.push(who + ': drawn as a group of ' + f.n + ' with no words saying why (group)');
    if (f.guess && !/guess/.test(f.group || '')) problems.push(who + ': a guessed group must say it is a guess');
    if (f.n > 1 && !f.as) problems.push(who + ': a group needs `as` (a herd, a nesting colony …) to be named on the map');
    if (/'/.test(JSON.stringify(f))) problems.push(who + ': use ’ not a straight quote');
    if (seen.has(f.name)) problems.push(who + ': listed twice'); seen.add(f.name);
  }
  const lsrc = fs.readFileSync(SRC + 'data_mapfauna.js', 'utf8');
  data += lsrc.slice(lsrc.indexOf('// ===='), lsrc.indexOf("if (typeof module")).trim() + '\n';
}
const okTarget = { a: n => allNames.has(n), h: id => HOMININS.some(h => h.id === id), c: id => CULTURES.some(c => c.id === id), d: id => DROWNED.some(d => d.id === id),
  p: id => !!byId[id] || CHAPTERS.some(c => c.id === id), f: id => !!FOODWEBS[id], x: id => FINDS.some(f => f.id === id), t: id => TREES.some(t => t.id === id), j: id => ['you', 'extinctions', 'drift', 'finds'].includes(id), e: id => EXTINCTIONS.some(e => e.id === id), k: id => EMPIRES.some(e => e.id === id), b: id => BELIEFS.some(b => b.id === id), r: id => TRADE.some(r => r.id === id), w: id => WORKS.some(w => w.id === id), o: id => ['sumer', 'nile', 'indus'].includes(id) || OLD.some(o => o.id === id), i: id => INSPIRATIONS.some(x => x.id === id), v: id => require('./data_survival.js').SURVIVAL.some(x => x.id === id), s: id => require('./data_stories.js').STORIES.some(st => st.id === id), m: id => ['plates', 'sealevel', 'time', 'climate', 'history', 'landcover', 'rocks', 'seas', 'terrain', 'checks', 'sound', 'ice', 'rivers', 'geoid', 'sky', 'fossils', 'lakes', 'cities', 'peoples', 'wetlands', 'inside'].includes(id), n: id => T.EVENTS.some(e => e[5] === id), z: id => require('./data_sites.js').SITE_SCENES.some(x => x.id === id) };
const FAMOWN = new Set(fs.readdirSync(SRC + '../../content/families').filter(f => f.endsWith('.json')).flatMap(f => JSON.parse(fs.readFileSync(SRC + '../../content/families/' + f, 'utf8')).members.filter(m => m.own).map(m => m.name)));
const REFS = {}, SRCMAP = {};
for (const [k, r] of Object.entries(RAW)) {
  if (!['journal-article', 'book-chapter', 'book', 'edited-book', 'monograph', 'reference-entry'].includes(r.type)) problems.push('source ' + k + ': not a published paper (' + r.type + ') — run tools/verify_refs.py --audit');
  // names as people should read them: the surname we were told to show, and no SHOUTING
  const names = r.authors.map((n, i) => i === 0 && r.first ? r.first : n === n.toUpperCase() && n !== 'et al.' ? n.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (x, s, c) => s + c.toUpperCase()) : n);
  REFS[k] = { a: names.length ? names.join(', ').replace(', et al.', ' et al.') : '', y: r.year, t: r.title, j: r.journal, d: r.doi };
  for (const t of r.targets) {
    const [kind, ...rest] = t.split(':'), id = rest.join(':');
    if (kind === 'n' && !(okTarget.n && okTarget.n(id)) && fs.existsSync(SRC + '../../content/briefs/' + id + '.json')) continue;   // (a place only the app shows: its brief is there, this page has nothing to hang the paper on)
    if (kind === 'x' && id === 'behaviours' && fs.existsSync(SRC + '../../content/behaviours.json')) continue;   // (how animals meet, in the app's scenes)
    if (kind === 'a' && FAMOWN.has(id)) continue;   // (a member of a family page that has no card in the atlas)
    if (!okTarget[kind] || !okTarget[kind](id)) { problems.push('source ' + k + ': unknown target ' + t); continue; }
    (SRCMAP[t] = SRCMAP[t] || []).push(k);
  }
}
{ const hung = new Set(Object.values(SRCMAP).flat()); for (const k in REFS) if (!hung.has(k)) delete REFS[k]; }   // a paper only the app cites (its scenes, families and behaviours) is not carried by this page
for (const t in SRCMAP) SRCMAP[t].sort((x, y) => REFS[x].y - REFS[y].y);
{ const X = require('./data_extinctions.js');
  for (const id of X.SMALL_CRISES || []) if (!T.EVENTS.some(e => e[5] === id)) problems.push('smaller crisis ' + id + ': no timeline event with that id'); }
{ const Y = require('./data_you.js');
  for (const sp of Y.SPARKS) { const ev = T.EVENTS.find(e => e[5] === sp[8]); if (!ev) problems.push('spark ' + sp[6] + ': belongs to no timeline event (its ninth element)'); else if (ev[0] > sp[2] + 2 || ev[0] < sp[3] - 2) problems.push('spark ' + sp[6] + ': its event ' + sp[8] + ' is at ' + ev[0] + ' Ma, outside its time'); } }
{ const ids = T.EVENTS.map(e => e[5]).filter(Boolean), seen = new Set();
  for (const id of ids) { if (seen.has(id)) problems.push('event id ' + id + ' is used twice'); seen.add(id); if (!SRCMAP['n:' + id]) problems.push('event ' + id + ' has an id but no verified source (n:' + id + ')'); } }
data += `// ── peer-reviewed sources: every entry verified against the Crossref DOI registry (tools/verify_refs.py) ──\nconst REFS = ${J(REFS)};\nconst SRCMAP = ${J(SRCMAP)};\n`;
{ // the benchmark's current scores (tools/bench), shown in "How this map is made"
  const base = JSON.parse(fs.readFileSync(SRC + '../bench/baseline.json', 'utf8'));
  const hist = fs.readFileSync(SRC + '../bench/history.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l)), last = hist[hist.length - 1];
  data += `const BENCH = ${J({ scores: base.scores, facts: base.passing.length, of: last.of, date: last.date, runs: hist.length })};\n`;
}
const csrc = fs.readFileSync(SRC + 'data_cultures.js', 'utf8');
data += csrc.slice(0, csrc.indexOf("if (typeof module")).trim() + '\n';
data += `const HOMININ_LINEAGE = ${J(C.HOMININ_LINEAGE)};\n\n`;
data += `// ── geology cards ── (at: where to pin the card on the map, today's lat/lon; null = not pinned)\nconst GEO_FEATURES = [\n${geo.map(g => '  ' + J(g)).join(',\n')}\n];\n\n`;
const psrc = fs.readFileSync(SRC + 'data_periods.js', 'utf8');
data += psrc.slice(psrc.indexOf('// ── famous fossil sites'), psrc.indexOf('if (typeof module')).trim() + '\n\n';
const tsrc = fs.readFileSync(SRC + 'data_time.js', 'utf8');
data += tsrc.slice(tsrc.indexOf('// Epochs (rank 1)'), tsrc.indexOf("if (typeof module")).trim() + '\n';

const total = periods.reduce((n, p) => n + p.creatures.length, 0) + HOMININS.length;
const css = fs.readFileSync(SRC + 'style.css', 'utf8'), body = fs.readFileSync(SRC + 'body.html', 'utf8');
const d3 = fs.readFileSync(SRC + 'd3-geo-bundle.min.js', 'utf8').trim();
const plates = fs.readFileSync(SRC + 'plates-data.js', 'utf8').trim();
const shelf = fs.readFileSync(SRC + 'shelf-data.js', 'utf8').trim();
const relief = fs.readFileSync(SRC + 'relief-data.js', 'utf8').trim();
const landcover = fs.readFileSync(SRC + 'landcover-data.js', 'utf8').trim();
const rocks = fs.readFileSync(SRC + 'rocks-data.js', 'utf8').trim();
const apwp = fs.readFileSync(SRC + 'apwp-data.js', 'utf8').trim();
{ const A = JSON.parse(apwp.match(/APWP = (\{.*\});/)[1]);   // the polar wander path the pin card's latitude range is read from
  if (A.p.length < 30 || A.p.some((x, i) => x[0] !== i * A.step || !(x[3] > 0 && x[3] < 20) || !(x[1] < 0))) problems.push('apwp-data.js: expected a south pole every ' + A.step + ' Myr from 0 with its 95% circle — rebuild with tools/build_apwp.py');
  // the authors' plate circuit: the plates the pin card's anchor cities name, each turned from today (no turn at 0 Ma) every A.step Myr
  const C = A.c || {}; for (const pid of ['101', '102', '201', '202', '301', '501', '503', '601', '701', '702', '709', '714', '715', '801'])
    if (!C[pid] || C[pid][0].some(v => v !== 0) || C[pid].some(e => e.length !== 3 || !(Math.abs(e[0]) <= 90 && Math.abs(e[2]) < 180))) problems.push('apwp-data.js: plate ' + pid + ' of the authors’ circuit is missing or malformed — rebuild with tools/build_apwp.py and the circuit file'); }
const seas = fs.readFileSync(SRC + 'seas-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'seas-fossil-data.js', 'utf8').trim();
{ // the sea its own animals show (tools/build_fossil_seas.py): pixels of the seas maps, by map, each with its digs and kinds
  const F = JSON.parse(fs.readFileSync(SRC + 'seas-fossil-data.js', 'utf8').match(/SEAS_FOSSIL = (\{.*\});/s)[1]), P = JSON.parse(seas.match(/SEAS_PACKED = (\{.*?\});/s)[1].replace(/([{,])(\w+):/g, '$1"$2":'));
  if (F.step !== P.step || !F.groups || F.groups.length > 8) problems.push('seas-fossil-data.js: made for another seas map — rebuild with tools/build_fossil_seas.py');
  for (const [s, a] of Object.entries(F.s)) if (+s < 1 || +s >= P.stages || a.length % 3 || a.some((v, i) => i % 3 === 0 ? !(v >= 0 && v < P.n) : i % 3 === 1 ? !(v >= 1) : !(v > 0 && v < 256))) { problems.push('seas-fossil-data.js: map ' + s + ' is malformed — rebuild with tools/build_fossil_seas.py'); break; }
}
const demIndex = fs.readFileSync(SRC + 'dem-index.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'fossils-index.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'finds-index.js', 'utf8').trim();
{ // every square of dig sites the index promises must be beside the page (tools/build_finds.py)
  const fh = JSON.parse(fs.readFileSync(SRC + 'finds-index.js', 'utf8').match(/FINDS_HAVE = (\{.*\});/)[1]);
  for (const i of fh.tiles) { const f = SRC + '../../tiles/finds/t' + String(i).padStart(3, '0') + '.bin'; if (!fs.existsSync(f)) problems.push('missing dig-site square ' + f + ' (run tools/build_finds.py)'); }
}
{ // every slice of fossil finds the index promises must be beside the page
  const fh = JSON.parse(fs.readFileSync(SRC + 'fossils-index.js', 'utf8').match(/FOSSIL_HAVE = (\{.*\});/)[1]);
  for (let k = 0; k < fh.slices; k++) { const f = SRC + '../../tiles/fossils/f' + String(k * fh.step).padStart(3, '0') + '.bin'; if (!fs.existsSync(f)) problems.push('missing fossil slice ' + f + ' (run tools/build_fossils.py)'); }
}
const rivers = fs.readFileSync(SRC + 'rivers-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'regions-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'greensahara-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'icevegetation-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'cities-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'peoples-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'wetlands-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'lakes-past-data.js', 'utf8').trim();
{ // the Green Sahara (tools/build_green_sahara.py): 1° cells of northern Africa and Arabia, each with its colour and its wet share
  const G = JSON.parse(fs.readFileSync(SRC + 'greensahara-data.js', 'utf8').match(/GREEN_SAHARA = (\{.*\});/s)[1]);
  if (G.cells.length < 1300 || G.cells.some(c => !(c[0] >= 9 && c[0] <= 31 && c[1] >= -18 && c[1] <= 61) || !/^[0-9a-f]{6}$/.test(c[2]) || !(c[3] >= 0 && c[3] <= 100) || !(c[4] > 0 && c[4] <= 100))) problems.push('greensahara-data.js: cells missing or malformed — rebuild with tools/build_green_sahara.py');
}
{ // the great cities (tools/build_cities.py): each with a place and at least one series of [year, thousands] in time order
  const Cs = JSON.parse(fs.readFileSync(SRC + 'cities-data.js', 'utf8').match(/CITIES_PAST = (\[.*\]);/s)[1]);
  const okS = s => s.length % 2 === 0 && s.every((v, i) => i % 2 ? v > 0 : Number.isInteger(v) && (i < 2 || v > s[i - 2]));
  if (Cs.length < 1000 || Cs.some(c => !c[0] || !(Math.abs(c[1]) <= 90 && Math.abs(c[2]) <= 180) || ![1, 2, 3].includes(c[3]) || !(c[4].length + c[5].length) || !okS(c[4]) || !okS(c[5]))) problems.push('cities-data.js: missing or malformed — rebuild with tools/build_cities.py');
}
{ // the great wetlands (tools/build_wetlands.py, GLWD v2): a packed string that unpacks to well over a thousand pieces
  const m = fs.readFileSync(SRC + 'wetlands-data.js', 'utf8').match(/WETLANDS_PACKED = "([A-Za-z0-9_-]+)";/);
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let n = 0; if (m) { let sh = 0, c, i = 0; do { c = A.indexOf(m[1][i++]); n += (c & 31) * 2 ** sh; sh += 5; } while (c & 32); }
  if (!m || n < 800) problems.push('wetlands-data.js: missing or malformed — rebuild with tools/build_wetlands.py');
}
{ // the nations of the first peoples (tools/build_peoples.py, Glottolog): each a name, a place, a family it can name, a glottocode
  const P = JSON.parse(fs.readFileSync(SRC + 'peoples-data.js', 'utf8').match(/PEOPLES = (\{.*\});/s)[1]);
  const bad = P.list.filter(x => !x[0] || !(Math.abs(x[1]) <= 90 && Math.abs(x[2]) <= 180) || !(x[3] === -1 || P.fams[x[3]]) || !/^[a-z0-9]{4}\d{4}$/.test(x[5]));
  if (P.list.length < 1200 || P.list.filter(x => x[4]).length < 80 || bad.length) problems.push('peoples-data.js: missing or malformed' + (bad.length ? ' (' + bad.slice(0, 3).map(x => x[0]).join(', ') + ')' : '') + ' — rebuild with tools/build_peoples.py');
}
{ // the vegetation of the last ice age (tools/build_ice_age_veg.py): its classes, each with a name and a colour
  const V = JSON.parse(fs.readFileSync(SRC + 'icevegetation-data.js', 'utf8').match(/ICE_VEG = (\{.*\});/s)[1]);
  if (V.classes.length < 15 || V.classes.some(c => !c[1] || !/^[0-9a-f]{6}$/.test(c[2])) || V.packed.length < 10000) problems.push('icevegetation-data.js: missing or malformed — rebuild with tools/build_ice_age_veg.py');
}
{ // the names of the land's great regions (tools/build_rivers.py): each with a place, a kind and a rank
  const N = JSON.parse(fs.readFileSync(SRC + 'regions-data.js', 'utf8').match(/PHYS_NAMES = (\[.*\]);/s)[1]);
  if (N.length < 100 || N.some(n => !n[0] || !(Math.abs(n[1]) <= 180 && Math.abs(n[2]) <= 90) || !'rpdhwas'.includes(n[3]) || !(n[4] >= 1 && n[4] <= 5))) problems.push('regions-data.js: names missing or malformed — rebuild with tools/build_rivers.py');
}
{ // the great lakes of the past (tools/build_lakes.py): every stage names a traced level, and every outline encloses its lake, not the
  // rest of the globe (the winding d3 needs: checked with d3's own area against the area traced from the heights)
  const vm = await import('node:vm'), cx = {}; vm.createContext(cx);
  vm.runInContext(fs.readFileSync(SRC + 'd3-geo-bundle.min.js', 'utf8') + ';this.d3 = d3;' + fs.readFileSync(SRC + 'lakes-past-data.js', 'utf8') + ';this.LP = LAKES_PAST;', cx);
  for (const k of cx.LP) {
    for (const s of k.stages) if (!(s[0] > s[1]) || !k.levels[s[2]]) problems.push('lakes-past-data.js: ' + k.id + ' has a stage ' + JSON.stringify(s) + ' with no traced level — rebuild with tools/build_lakes.py');
    for (const [lv, L] of Object.entries(k.levels)) { const a = cx.d3.geoArea(L.geo) * 6371.0088 ** 2;
      if (Math.abs(a - L.drawn) > L.drawn * 0.03) problems.push('lakes-past-data.js: ' + k.id + ' at ' + lv + ' m covers ' + Math.round(a) + ' km² as drawn, not ' + L.drawn + ' (an outline wound the wrong way?)');
      if (Math.abs(L.drawn - L.area) > L.area * 0.2) problems.push('lakes-past-data.js: ' + k.id + ' at ' + lv + ' m: the drawing (' + L.drawn + ' km²) strays too far from the lake (' + L.area + ' km²)'); }
  }
}
const quat = fs.readFileSync(SRC + 'icon_map.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'icons-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'silhouettes-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'quaternary-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'shelf-rivers-data.js', 'utf8').trim() + '\n' + fs.readFileSync(SRC + 'geoid-data.js', 'utf8').trim();
const hillIndex = fs.readFileSync(SRC + 'hill-index.js', 'utf8').trim();
const coastIndex = fs.readFileSync(SRC + 'coast-index.js', 'utf8').trim();
{ const csrc = fs.readFileSync(SRC + 'data_climate.js', 'utf8'); data += csrc.slice(csrc.indexOf('// ===='), csrc.indexOf("if (typeof module")).trim() + '\n'; }
const csrc_ = fs.readFileSync(SRC + 'creatures.js', 'utf8'), engine = csrc_.slice(csrc_.indexOf('// ===='), csrc_.indexOf('if (typeof module')).trim() + '\n\n' + fs.readFileSync(SRC + 'engine.js', 'utf8').trim(), quiz = fs.readFileSync(SRC + 'quiz.js', 'utf8').trim();
let app = fs.readFileSync(SRC + 'app.js', 'utf8').trim();
if (!/\ninit\(\);$/.test(app)) throw new Error('app.js must end with init();');
app = app.replace(/\ninit\(\);$/, '\n\n' + quiz + '\n\ninit();');
const desc = `Slide through 4.5 billion years of Earth and life — continents moving for the last 1.8 billion — continents that drift with real plate-tectonic data, ${Math.floor(total / 10) * 10}+ animals placed where their fossils were found, the whole human family, and a zoomable timeline from Snowball Earth to today.`;
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Before Us — a deep-time atlas of Earth, life and people</title>
<meta name="description" content="${desc}">
<meta property="og:title" content="Before Us — a deep-time atlas of Earth, life and people">
<meta property="og:description" content="${desc}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%A6%95%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Cinzel+Decorative:wght@400;700&display=swap" rel="stylesheet">
<style>
${css.trim()}
</style>
</head>
<body>
${body.trim()}

<!-- ─── GENERATED: d3-geo (map projection library, ISC licence, © Mike Bostock). Rebuild with tools/README.md — do not edit ─── -->
<script>
${d3}
</script>
<!-- ─── END GENERATED: d3-geo ─── -->

<!-- ─── GENERATED: plate data. Rebuild with tools/README.md — do not edit ─── -->
<script>
${plates}
</script>
<!-- ─── END GENERATED: plate data ─── -->

<!-- ─── GENERATED: continental shelves for Ice Age sea level. Rebuild with tools/build_shelf.py — do not edit ─── -->
<script>
${shelf}
</script>
<!-- ─── GENERATED: today's high ground, for the Ice Age map. Rebuild with tools/build_relief.py — do not edit ─── -->
<script>
${relief}
</script>
<!-- ─── GENERATED: today's landscapes from measured climate. Rebuild with tools/build_landcover.py — do not edit ─── -->
<script>
${landcover}
</script>
<!-- ─── GENERATED: climate read from dated rocks, for the deep-time land. Rebuild with tools/build_rocks.py — do not edit ─── -->
<script>
${rocks}
</script>
<!-- ─── GENERATED: where the magnetism of rocks puts the pole, 0–320 Ma (Vaes et al. 2023). Rebuild with tools/build_apwp.py — do not edit ─── -->
<script>
${apwp}
</script>
<!-- ─── GENERATED: seas over the continents, 540 million years ago to today, and the sea its own animals show. Rebuild with tools/build_seas.py and tools/build_fossil_seas.py — do not edit ─── -->
<script>
${seas}
</script>
<!-- ─── GENERATED: which ancient elevation maps exist (tiles/dem). Rebuild with tools/build_dem.py — do not edit ─── -->
<script>
${demIndex}
</script>
<!-- ─── GENERATED: today's great rivers and lakes. Rebuild with tools/build_rivers.py — do not edit ─── -->
<script>
${rivers}
</script>
<!-- ─── GENERATED: the last 3.6 million years — sea level, ice sheets, rivers on the dry sea floor. Rebuild with tools/build_quaternary.py, then tools/build_shelf_rivers.py — do not edit ─── -->
<script>
${quat}
</script>
<!-- ─── GENERATED: which terrain tiles exist (tiles/relief). Rebuild with tools/build_hillshade.py — do not edit ─── -->
<script>
${hillIndex}
</script>
<!-- ─── GENERATED: which detailed-coast tiles exist (tiles/coast). Rebuild with tools/build_coast.py — do not edit ─── -->
<script>
${coastIndex}
</script>
<!-- ─── END GENERATED: shelves ─── -->

<script>
${data.trim()}

${engine}

${app}
</script>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log(`card dates: ${AGES.checked} cards checked against the fossil database (${AGES.synonyms} under another name there); differ, with reasons: ${Object.entries(AGES.kinds).map(([k, v]) => v + ' ' + k).join(', ') || 'none'}`);
console.log(`animals ${total} (${periods.map(p => p.id.slice(0, 4) + ':' + p.creatures.length).join(' ')} + ${HOMININS.length} hominins) · dinosaurs ${periods.flatMap(p => p.creatures).filter(c => c.g === 'dino').length} · page ${(html.length / 1024).toFixed(0)} KB`);
if (problems.length) { console.log('PROBLEMS:\n  ' + problems.join('\n  ')); process.exitCode = 1; }
