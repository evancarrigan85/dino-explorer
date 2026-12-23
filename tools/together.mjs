#!/usr/bin/env node
// The “animals together” eval (Evan, 21 Dec 2026: “more in depth of animal analysis interesting connections ways to show their relationship and
// how they live together in the world … keep it accurate, label anything guessed, and add evals for it”).
//
// It reads what the app is given (app/public/data/life.json, together.json, foodwebs.json, made by app/scripts/export-content.mjs) and asks two
// kinds of question, with no browser and no chance:
//
//   RULES   that must hold, or it exits 1: every pair is listed both ways; two animals said to be found alongside lived at the same time; a
//           dig count never rests on a scientific name two cards share; a same-site pair really has sites that close; the classic mistakes
//           never appear (Stegosaurus with Tyrannosaurus, a mammoth with a dinosaur); every animal in a food web lived in its period; no hunter
//           is given a meal its card never overlapped; every “evidence found” link says what was found. Every card says where it lived (land,
//           fresh water, sea, air), no sea reptile or fish is on land, and a card's diet agrees with its food web (no plant-eater given an
//           animal to eat, no meat-eater given only plants).
//   MEASURES that only go up (tools/together-baseline.json, as the benchmark's): the famous pairs it finds, each with where this atlas itself
//           says so; how many of the food webs' eater-and-eaten pairs the digs or the cards' sites also put together (two parts of the atlas
//           made apart, checked against each other); how many pairs of a site scene's animals; how many food webs have a verified paper.
//
//   node tools/together.mjs            run; exits 1 on a broken rule or a measure below the baseline
//   node tools/together.mjs --update   keep the measures as the new baseline (refuses if anything got worse)
//   node tools/together.mjs --json     the whole result as JSON
import { allSites } from './places.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const DATA = path.join(ROOT, 'app', 'public', 'data'), BASE = path.join(ROOT, 'tools', 'together-baseline.json');
const rj = f => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { console.error('together: no ' + f + ' — run  node app/scripts/export-content.mjs  first'); process.exit(2); } };

/** the famous pairs: each must be found alongside, and the atlas must itself say so where `basis` points (a food web that holds both, a site
 *  scene that casts both, or a card that names the other), so a pair is never held true on this file's word alone */
export const NAMED = [
  { a: 'stegosaurus', b: 'allosaurus', basis: ['web', 'jurassic'], say: 'the Morrison floodplain' },
  { a: 'diplodocus', b: 'camarasaurus', basis: ['web', 'jurassic'], say: 'the Morrison floodplain' },
  { a: 'triceratops', b: 'tyrannosaurus-rex', basis: ['web', 'cretaceous'], say: 'Hell Creek' },
  { a: 'spinosaurus', b: 'carcharodontosaurus', basis: ['scene', 'kemkem'], say: 'the Kem Kem' },
  { a: 'velociraptor', b: 'protoceratops', basis: ['card', 'protoceratops'], say: 'the Gobi: the “Fighting Dinosaurs”' },
  { a: 'dimetrodon', b: 'edaphosaurus', basis: ['card', 'edaphosaurus'], say: 'the Texas red beds' },
  { a: 'anomalocaris', b: 'opabinia', basis: ['web', 'cambrian'], say: 'the Burgess Shale' },
  { a: 'saber-toothed-cat-smilodon', b: 'dire-wolf-aenocyon-dirus', basis: ['web', 'quaternary'], say: 'La Brea' },
];
/** the classic mistakes: pairs popular pictures put together that never shared the Earth (or never shared a continent) */
export const NEVER = [
  ['stegosaurus', 'tyrannosaurus-rex', 'about 80 million years apart'],
  ['dimetrodon', 'tyrannosaurus-rex', 'about 200 million years apart; Dimetrodon was no dinosaur'],
  ['velociraptor', 'tyrannosaurus-rex', 'a few million years and an ocean apart'],
  ['woolly-mammoth', 'triceratops', '66 million years apart'],
  ['megalodon', 'mosasaurus', 'the mosasaurs died out 40 million years before it'],
];

export function run() {
  const life = rj('life.json'), T = rj('together.json'), webs = rj('foodwebs.json'), by = new Map(life.map(x => [x.id, x]));
  const SITE_SCENES = allSites();
  const broken = [], rule = (ok, msg) => { if (!ok) broken.push(msg); };
  const overlap = (a, b) => Math.min(a.t[0], b.t[0]) - Math.max(a.t[1], b.t[1]);
  const rad = Math.PI / 180, km = (p, q) => { const h = Math.sin((q[0] - p[0]) * rad / 2) ** 2 + Math.cos(p[0] * rad) * Math.cos(q[0] * rad) * Math.sin((q[1] - p[1]) * rad / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const has = (a, b) => (T.with[a] || []).find(r => r[0] === b) || null;
  // the scientific names more than one card shares: a dig that lists one cannot say which card it was
  const genus = new Map(); for (const x of life) if (x.r && x.r[5]) { if (!genus.has(x.r[5])) genus.set(x.r[5], []); genus.get(x.r[5]).push(x.id); }
  const shared = new Set([...genus.values()].filter(v => v.length > 1).flat());

  // ---- rules: found alongside ----
  let pairs = 0, dug = 0, site = 0;
  for (const [a, rows] of Object.entries(T.with)) { const A = by.get(a); rule(!!A, a + ': listed, but no such card'); if (!A) continue;
    const seen = new Set();
    for (const [b, digs, si] of rows) { const B = by.get(b); rule(!!B, a + ' with ' + b + ': no such card'); if (!B) continue;
      rule(a !== b, A.n + ' is found alongside itself'); rule(!seen.has(b), A.n + ' lists ' + B.n + ' twice'); seen.add(b);
      const back = has(b, a); rule(!!back && back[1] === digs, A.n + ' lists ' + B.n + ', but not the other way round with the same digs');
      rule(overlap(A, B) > 0, A.n + ' and ' + B.n + ' are found alongside, but their times do not overlap (' + A.t.join('–') + ', ' + B.t.join('–') + ')');
      rule(digs > 0 || si >= 0, A.n + ' and ' + B.n + ': neither a dig nor a site');
      rule(!(digs > 0 && (shared.has(a) || shared.has(b))), A.n + ' and ' + B.n + ': a dig count that rests on a scientific name two cards share');
      if (si >= 0) { const p = A.s && A.s[si]; const ages = (s, x) => s[3] || x.t; rule(!!p && (B.s || []).some(q => km(p, q) <= T.km + 0.01 && ages(p, A)[0] > ages(q, B)[1] && ages(q, B)[0] > ages(p, A)[1]), A.n + ' and ' + B.n + ': no two of their sites lie within ' + T.km + ' km, in rocks of one age');
        if (!digs) rule(A.t[0] - A.t[1] <= T.long && B.t[0] - B.t[1] <= T.long, A.n + ' and ' + B.n + ': paired by site though one card covers more than ' + T.long + ' million years'); }
      if (a < b) { pairs++; if (digs) dug++; else site++; } } }
  for (const [a, b, why] of NEVER) { rule(by.has(a) && by.has(b), 'a classic mistake names a card that is gone: ' + a + ', ' + b); rule(!has(a, b), by.get(a)?.n + ' is found alongside ' + by.get(b)?.n + ' (' + why + ')'); }

  // ---- rules: where each lived (life.json `w`, read once from the card by app/scripts/realm-of.mjs: l land, f in or by fresh water, s sea, a air) ----
  const realms = { l: 0, f: 0, s: 0, a: 0 };
  for (const x of life) { rule(typeof x.w === 'string' && x.w in realms, x.n + ': its card does not say where it lived (land, fresh water, sea or air)'); if (x.w in realms) realms[x.w]++;
    rule(!(x.g === 'marine' && x.w !== 's'), x.n + ': a sea reptile that is not in the sea'); rule(!(x.g === 'ptero' && x.w !== 'a'), x.n + ': a pterosaur that is not in the air');
    rule(!(x.g === 'fish' && (x.w === 'l' || x.w === 'a')), x.n + ': a fish on land or in the air'); rule(!((x.hom || x.g === 'hominin') && x.w !== 'l'), x.n + ': one of the human family that is not on land'); }
  const PLANTS = /fruit|lea(f|ves)|seed|plant|fern|forest|tree|grass|alga|moss|flower|wood/i;

  // ---- rules: who ate whom ----
  let links = 0, found = 0, carded = 0, both = 0, bothAlso = 0; const notAlso = [];
  for (const w of webs) { const node = k => w.nodes.find(n => n.k === k), seen = new Set();
    for (const n of w.nodes) { if (!n.id) continue; const x = by.get(n.id); rule(!!x, w.id + ': ' + n.n + ' names no card'); if (!x) continue; carded++;
      rule(Math.min(x.t[0], w.from) - Math.max(x.t[1], w.to) > 0, w.id + ': ' + x.n + ' did not live in the ' + w.period); }
    rule(w.at <= w.from && w.at >= w.to, w.id + ': its moment is outside its period');
    // (how each lived: a card's diet and its food web say the same thing. The Gastornis card called the bird a predator while its web, and the
    //  paper both rest on, had it eating fruit and leaves: found 21 Dec 2026, when the place card first grouped a cast by how each lived)
    for (const n of w.nodes) { const x = n.id && by.get(n.id); if (!x) continue; const meals = w.links.filter(l => l[1] === n.k).map(l => node(l[0])).filter(Boolean); if (!meals.length) continue;
      if (x.d === 'herb') rule(meals.every(m => m.tier === 0), w.id + ': ' + x.n + '’s card says it ate plants, but its food web gives it ' + meals.filter(m => m.tier > 0).map(m => m.n).join(', '));
      if (x.d === 'carn' || x.d === 'pred') rule(!meals.every(m => m.tier === 0 && PLANTS.test(m.n)), w.id + ': ' + x.n + '’s card says it ate meat, but its food web gives it only plants (' + meals.map(m => m.n).join(', ') + ')'); }
    for (const l of w.links) { const a = node(l[0]), b = node(l[1]); links++; rule(!!a && !!b && l[0] !== l[1], w.id + ': a link to nothing'); if (!a || !b) continue;
      rule(!seen.has(l[0] + '>' + l[1]), w.id + ': ' + a.n + ' → ' + b.n + ' twice'); seen.add(l[0] + '>' + l[1]);
      rule(b.tier > 0, w.id + ': ' + b.n + ' makes its own food but is given a meal'); rule(b.tier >= a.tier || a.tier === b.tier, w.id + ': ' + b.n + ' eats ' + a.n + ', a level above it');
      if (l[2]) { found++; rule(!!l[3], w.id + ': ' + a.n + ' → ' + b.n + ' is “evidence found” but does not say what'); }
      const xa = a.id && by.get(a.id), xb = b.id && by.get(b.id);
      if (xa && xb) { rule(overlap(xa, xb) > 0, w.id + ': ' + b.n + ' is given ' + a.n + ' to eat, but their cards’ times do not overlap'); both++; if (has(a.id, b.id)) bothAlso++; else notAlso.push(w.id + ': ' + a.n + ' / ' + b.n); } } }

  // ---- measures ----
  const named = NAMED.map(f => { const r = has(f.a, f.b), A = by.get(f.a), B = by.get(f.b); let basis = false;
    if (A && B) { if (f.basis[0] === 'web') { const w = webs.find(q => q.id === f.basis[1]); basis = !!w && w.nodes.some(n => n.id === f.a) && w.nodes.some(n => n.id === f.b); }
      else if (f.basis[0] === 'scene') { const s = SITE_SCENES.find(q => q.id === f.basis[1]); basis = !!s && [A, B].every(x => s.cast.some(c => x.n.toLowerCase().startsWith(c.name.toLowerCase()))); }
      else { const c = by.get(f.basis[1]), o = c === A ? B : A, text = [c.f, c.k, c.hab, c.dis, c.db].filter(Boolean).join(' '); basis = !!c && text.includes(o.n.split(' ')[0]); } }
    return { id: f.a + '+' + f.b, say: f.say, basis, held: !!r && basis, digs: r ? r[1] : 0, site: !!r && r[2] >= 0 }; });
  let sc = 0, scAlso = 0; for (const s of SITE_SCENES) { const ids = s.cast.map(c => life.find(x => x.n === c.name || x.n.startsWith(c.name + ' '))).filter(Boolean).map(x => x.id);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { sc++; if (has(ids[i], ids[j])) scAlso++; } }
  const withPaper = webs.filter(w => w.papers.length).length;
  const measures = { named: named.filter(f => f.held).length, namedOf: NAMED.length, webPairs: bothAlso, webPairsOf: both, scenePairs: scAlso, scenePairsOf: sc, websWithPaper: withPaper, websOf: webs.length };
  const info = { realms, pairs, dug, site, cards: Object.keys(T.with).length, cardsOf: life.length, links, found, carded, notAlso, noPaper: webs.filter(w => !w.papers.length).map(w => w.period) };
  return { broken, measures, named, info };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const R = run(), args = process.argv.slice(2), base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
  if (args.includes('--json')) { console.log(JSON.stringify(R, null, 1)); process.exit(R.broken.length ? 1 : 0); }
  const m = R.measures, i = R.info, pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  console.log('Animals together');
  console.log(`  found alongside   ${i.pairs} pairs (${i.dug} in the same digs, ${i.site} by their cards' sites alone); ${i.cards} of ${i.cardsOf} cards have a companion`);
  console.log(`  who ate whom      ${m.websOf} food webs, ${i.links} links (${i.found} with evidence found), ${i.carded} animals with a card`);
  console.log(`  how each lived    ${i.realms.l} on land, ${i.realms.f} in or by fresh water, ${i.realms.s} in the sea, ${i.realms.a} in the air`);
  console.log('  measures');
  console.log(`    famous pairs found alongside                     ${m.named} of ${m.namedOf}`);
  for (const f of R.named) console.log(`      ${f.held ? 'ok  ' : 'MISS'} ${f.id}  (${f.say}; ${f.digs ? f.digs + ' digs' : f.site ? 'same site' : 'not found'}${f.basis ? '' : '; THE ATLAS DOES NOT SAY SO WHERE THIS POINTS'})`);
  console.log(`    food-web pairs the digs or sites also join       ${m.webPairs} of ${m.webPairsOf}  (${pc(m.webPairs, m.webPairsOf)})`);
  console.log(`    site-scene pairs the digs or sites also join     ${m.scenePairs} of ${m.scenePairsOf}  (${pc(m.scenePairs, m.scenePairsOf)})`);
  console.log(`    food webs with a verified paper                  ${m.websWithPaper} of ${m.websOf}` + (i.noPaper.length ? '  (not yet: ' + i.noPaper.join(', ') + ')' : ''));
  if (args.includes('--list')) { console.log('  food-web pairs not found alongside (a gap in the digs this atlas holds, or two places in one web):'); for (const s of i.notAlso) console.log('      ' + s); }
  let worse = [];
  if (base) { for (const k of ['named', 'webPairs', 'scenePairs', 'websWithPaper']) if (m[k] < base.measures[k]) worse.push(`${k}: ${m[k]}, was ${base.measures[k]}`);
    for (const id of base.held || []) if (!R.named.find(f => f.id === id && f.held)) worse.push('a famous pair that held is lost: ' + id); }
  if (R.broken.length) { console.log('  BROKEN RULES (' + R.broken.length + ')'); for (const b of R.broken.slice(0, 40)) console.log('    ' + b); }
  else console.log('  rules             all hold');
  if (worse.length) { console.log('  BELOW THE BASELINE'); for (const w of worse) console.log('    ' + w); }
  if (args.includes('--update')) { if (R.broken.length || worse.length) { console.log('  not updated: fix what is broken or worse first'); process.exit(1); }
    fs.writeFileSync(BASE, JSON.stringify({ about: 'The measures of tools/together.mjs: they only go up. Updated with --update, which refuses if anything got worse.', measures: m, held: R.named.filter(f => f.held).map(f => f.id) }, null, 1) + '\n');
    console.log('  baseline updated'); }
  else if (!base) console.log('  (no baseline yet: run with --update to keep these)');
  process.exit(R.broken.length || worse.length ? 1 : 0);
}
