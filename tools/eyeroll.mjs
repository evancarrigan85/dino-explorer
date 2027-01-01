// The eyeroll test (Evan, 7 Dec 2026: “harden the systems and eyeroll test”): would a palaeontologist, a teacher or a
// curious 10-year-old who has read one good book roll their eyes? Every sentence a reader can see — cards, briefs, keys,
// stories, the quiz, the page itself — is read for the classic mistakes of popular deep time. A rule names the mistake,
// why it is wrong, and the words that make a sentence fine ("not a dinosaur" is the cure, not the disease).
// A sentence that trips a rule on purpose (quoting the old idea to correct it) goes in content/eyeroll_ok.json with why.
//
//   node tools/eyeroll.mjs            # every hit; exit 1 if any is not excused
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const RULES = [
  { id: 'not-dinosaur', why: 'pterosaurs, plesiosaurs, mosasaurs, ichthyosaurs and Dimetrodon are not dinosaurs',
    re: /\b(pterosaurs?|pterodactyls?|pteranodon|quetzalcoatlus|plesiosaurs?|elasmosaurus|mosasaurs?|mosasaurus|ichthyosaurs?|dimetrodon|sea reptiles?|flying reptiles?)\b[^.;:!?]{0,40}\b(is|are|was|were|the)\s+(a\s+|the\s+)?(kind of\s+|type of\s+)?(flying\s+|swimming\s+|sea\s+|marine\s+|giant\s+)?dinosaurs?\b/i,
    ok: /\bnot\b|n[’']t\b|\bnever\b|\bcousins?\b|\bbefore\b|\bolder than\b|\bmistak|\boften called\b|\bmany people\b/i },
  { id: 'sea-dino', why: 'there were no swimming or sea dinosaurs of the plesiosaur kind; say sea reptiles',
    re: /\b(sea|marine|swimming|underwater) dinosaurs?\b/i, ok: /\bnot\b|n[’']t\b|\bno\b|\bspinosaurus\b|\bbirds?\b|\bpenguins?\b|\bhesperornis\b/i },
  { id: 'all-dinos-died', why: 'birds are dinosaurs: the non-bird dinosaurs died out, not all of them',
    re: /\b(all|every one of) (of )?(the )?dinosaurs (died|went extinct|were wiped|vanished|disappeared)|\bdinosaurs (all )?(died out|went extinct|were wiped out|vanished|disappeared)\b/i,
    ok: /\bbirds?\b|non-bird|non-avian|except|but one|apart from|(big|giant|great|large) dinosaurs|ground|the last of the|most\b/i },
  { id: 'people-dinos', why: 'no person ever saw a non-bird dinosaur: 66 million years apart',
    re: /\b(people|humans|cavem[ae]n|early humans|our ancestors)\b[^.;:!?]{0,30}\b(lived|walked|hunted|coexisted|existed)\b[^.;:!?]{0,12}\b(with|alongside|among|beside)\b[^.;:!?]{0,10}\bdinosaurs\b/i, ok: /\bnot\b|n[’']t\b|\bnever\b|\bno\b|\bbirds?\b|\bmyth\b|\bfilms?\b|\bcartoons?\b/i },
  { id: 'caveman', why: '“cavemen” is a cartoon; people lived in many places, rarely deep in caves',
    re: /\bcave ?m[ae]n\b/i, ok: /\bnot\b|n[’']t\b|\bcartoon|\bmyth|\bso-called|“cave|\bfalse\b/i },
  { id: 'missing-link', why: 'there is no single missing link; there is a branching bush of relatives',
    re: /\bmissing link\b/i, ok: /\bnot\b|n[’']t\b|\bno\b|\bno single\b|\bso-called\b|\bmyth\b|“missing link”/i },
  { id: 'from-monkeys', why: 'people did not evolve from monkeys or chimpanzees; we share ancestors with them',
    re: /\b(evolved|descended|came) from (the )?(monkeys?|chimpanzees?|chimps?|gorillas?|modern apes)\b/i, ok: /\bnot\b|n[’']t\b|\bnever\b|\bshare|\bcousins?\b/i },
  { id: 'trex-jurassic', why: 'Tyrannosaurus lived at the very end of the Cretaceous, about 68–66 million years ago',
    re: /\b(tyrannosaurus|t\. rex|t-rex|trex)\b[^.;:!?]{0,50}\bjurassic\b|\bjurassic\b[^.;:!?]{0,50}\b(tyrannosaurus|t\. rex|t-rex)\b/i, ok: /\bnot\b|n[’']t\b|\bjurassic park\b|\bnever\b|\bafter\b|\bcloser to\b|\bmillion years (after|later)\b|\bancestors?\b|\brelatives?\b|\bproceratosaur|\bguanlong|\bstokesosaur/i },
  { id: 'brontosaurus-fake', why: 'Brontosaurus was restored as its own genus (Tschopp et al. 2015)',
    re: /\bbrontosaurus\b[^.;:!?]{0,40}\b(never existed|isn[’']t real|was never real|does not exist|doesn[’']t exist|is not real|fake)\b/i, ok: /\bonce\b|\bthought\b|\buntil\b|\bbut\b|\b2015\b/i },
  { id: 'neanderthal-brute', why: 'Neanderthals made tools, fire, ornaments and art; “brutish” is a 1900s myth',
    re: /\bneand[e]?rthals?\b[^.;:!?]{0,40}\b(stupid|brutish|brutes|dim-witted|apes|primitive savages)\b/i, ok: /\bnot\b|n[’']t\b|\bnever\b|\bonce\b|\bmyth\b|\bwrong\b|\bthought\b/i },
  { id: 'just-theory', why: 'in science a theory is a well-tested explanation, not a guess',
    re: /\b(evolution|plate tectonics) is (only |just )a theory\b/i, ok: /\bnot\b|n[’']t\b|\bsome say\b|\bpeople say\b/i },
  { id: 'trilobite-insect', why: 'trilobites are arthropods, not insects (and not related to insects more than to crabs)',
    re: /\btrilobites?\b[^.;:!?]{0,25}\b(is|are|was|were) (an |the )?(first |early |ancient )?insects?\b/i, ok: /\bnot\b|n[’']t\b/i },
  { id: 'mammoth-dino', why: 'mammoths and sabre-toothed cats lived 66 million years after the last non-bird dinosaurs',
    re: /\b(mammoths?|mastodons?|sabre-?tooth|saber-?tooth|smilodon)\b[^.;:!?]{0,30}\b(dinosaurs?)\b/i, ok: /\bnot\b|n[’']t\b|\bnever\b|\bafter\b|\blong after\b|\bmillion years\b|\bmistak|\bmany people|\boften\b/i },
  { id: 'ancestor-of', why: 'a fossil is almost never shown to be “the ancestor” of a group; say a relative close to its ancestry, or hedge',
    re: /\bancestor of\b/i, ok: /\bnot\b|n[’']t\b|\bmay\b|\bmight\b|\bperhaps\b|\bclose to\b|\bcommon ancestor\b|\bpossible\b|\bpossibly\b|\bprobably\b|\bwould\b|\bwild ancestor\b|\bseen as\b|\bdrawn as\b|\bsee\b|\bthought\b|\bcharacters\b|\bsome\b|\bif\b|\bcould\b|\bcandidate\b|\bnear\b|\bdomestic|\bdescended\b|\bto be sure\b/i },
  { id: 'first-ever-fish-to-walk', why: 'fish did not decide to leave the water; avoid giving evolution a purpose',
    re: /\b(in order to|so that it could|so they could|decided to|wanted to|tried to) (evolve|grow|become|walk on land|fly)\b/i, ok: /\bnot\b|n[’']t\b|\bnever\b|\bnobody\b|\bno animal\b/i },
  { id: 'sure-colour', why: 'colour is known only for a few feathered fossils (melanosomes); others are a guess and should say so',
    re: /\b(tyrannosaurus|t\. rex|triceratops|stegosaurus|diplodocus|velociraptor|spinosaurus|allosaurus)\b[^.;:!?]{0,30}\b(was|were) (green|red|blue|yellow|grey|gray|brown|orange|purple)\b/i, ok: /\bmay\b|\bmight\b|\bperhaps\b|\bguess|\bnobody knows|\bunknown|\bimagined|\bpainted\b/i },
];

// where reader text lives: content (not the database caches), the page's data and app, the new app's screens
const SKIP = /pbdb_|ages_reviewed|eyeroll_ok|regions\/|sitefinds\//;
const FILES = [];
const walk = d => { for (const f of fs.readdirSync(path.join(ROOT, d))) { const p = path.join(d, f), s = fs.statSync(path.join(ROOT, p));
  if (s.isDirectory()) walk(p); else if (/\.(json|md)$/.test(f) && !SKIP.test(p)) FILES.push(p); } };
walk('content');
for (const f of fs.readdirSync(path.join(ROOT, 'tools/source'))) if (/^(data_.*|app|quiz)\.js$|^(body|periods)\.html$/.test(f)) FILES.push('tools/source/' + f);
for (const f of fs.readdirSync(path.join(ROOT, 'app/src'))) if (/\.tsx$/.test(f)) FILES.push('app/src/' + f);

const OK = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'content/eyeroll_ok.json'), 'utf8')); } catch { return {}; } })();
export function scan() {
  const hits = [];
  for (const f of FILES) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const sent of text.split(/(?<=[.!?…])\s+|\n|\\n/)) {
      for (const r of RULES) {
        const m = sent.match(r.re); if (!m || r.ok.test(sent)) continue;
        const s = sent.trim().slice(0, 240), key = r.id + ': ' + s.slice(0, 120);
        hits.push({ file: f, rule: r.id, why: r.why, text: s, excused: OK[key] || null, key });
      }
    }
  }
  return hits;
}
// sizes: a brief or key that names an animal with a card must not make it bigger than the card's own size (the card carries the source)
const LEN = s => [...s.matchAll(/(\d+(?:[.,]\d+)?)(?:\s*(?:to|–|-)\s*(\d+(?:[.,]\d+)?))?\s*(cm|centimetres?|m|metres?|meters?)\b(?!\s*(?:at the shoulder|tall|high|wing))/gi)]
  .map(m => { const k = /^c/i.test(m[3]) ? 0.01 : 1; return [parseFloat(m[1].replace(',', '.')) * k, parseFloat((m[2] || m[1]).replace(',', '.')) * k]; });
export function sizes() {
  const cards = []; for (const f of fs.readdirSync(path.join(ROOT, 'content/animals'))) for (const c of JSON.parse(fs.readFileSync(path.join(ROOT, 'content/animals', f), 'utf8')))
    if (c.size && !/shoulder|tall|wing|height|span/i.test(c.size)) { const L = LEN(c.size); if (L.length) cards.push({ name: c.name.replace(/\s*\(.*$|\s*“.*$/, ''), max: Math.max(...L.map(x => x[1])), size: c.size }); }
  const out = [];
  for (const d of ['content/compositions', 'content/keys']) for (const f of fs.readdirSync(path.join(ROOT, d))) {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, d, f), 'utf8')), text = d.endsWith('keys') ? (j.key || []).map(k => k.name + ': ' + k.text).join('\n') : ['focal', 'depth', 'text', 'anatomy'].map(k => j[k] || '').join('\n');
    for (const sent of text.split(/(?<=[.!?])\s+|\n/)) for (const c of cards) {
      // the size read is the one right after the animal's name, so a sentence naming two animals is read for each
      if (c.name.length < 5 || !new RegExp('\\b' + c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?\\b', 'i').test(sent)) continue;
      const at = sent.search(new RegExp('\\b' + c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')), L = LEN(sent.slice(at, at + c.name.length + 60)); if (!L.length) continue; const big = Math.max(...L.map(x => x[1]));
      if (big > c.max * 1.15) out.push({ file: d + '/' + f, name: c.name, said: big, card: c.size, text: sent.trim().slice(0, 200) });
    }
  }
  return out;
}
// the guardrails (content/eras.json, Evan, 7 Dec 2026: “guardrails and reference tables for each period”): no brief, key or plate text
// at time t names a thing that first appears after t, or a group whose last died out before t (`last`); each line's source must be a verified paper. The same rule as the preflight.
export const ERAS = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/eras.json'), 'utf8')).things;
export function anachronisms(text, t, simile) {
  const plain = (simile ? text.replace(/\b(?:like|later|today|now)\b[^.;:]*/gi, ' ') : text).replace(/\b(?:no|not|never|nothing|nor|without|before|yet to)\b[^.;:]*/gi, ' ')
    .replace(/\b(?:nearer|closer|related|kin|cousins?|ancestors?|relatives?|than|mistaken for)\b[^.;:]*/gi, ' ');   // a comparison is not a depiction
  const soon = ERAS.filter(e => e.words && e.first != null && t > e.first).map(e => [e, plain.match(new RegExp(e.words, 'i'))]).filter(x => x[1]).map(([e, m]) => `${m[0]} (${e.name.toLowerCase()}: first about ${e.first} million years ago, ${e.src})`);
  const after = plain.replace(/\b(?:after|since|gone|survivors?|survived|outlived|died|extinct|vanished|fossils? of|fossil)\b[^.;:]*/gi, ' ');   // “after the dinosaurs”, a fossil trilobite: not alive
  return soon.concat(ERAS.filter(e => e.words && e.last != null && t < e.last).map(e => [e, after.match(new RegExp(e.words, 'i'))]).filter(x => x[1]).map(([e, m]) => `${m[0]} (${e.name.toLowerCase()}: the last about ${e.last} million years ago, ${e.src}; too late)`));
}
export function eras() {
  const refs = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/source/refs.json'), 'utf8')), out = [];
  for (const e of ERAS) if (!refs[e.src]) out.push({ file: 'content/eras.json', text: e.id + ': its source ' + e.src + ' is not a verified paper' });
  for (const f of fs.readdirSync(path.join(ROOT, 'content/compositions'))) {
    const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/compositions', f), 'utf8')); if (c.t == null) continue;
    const kf = path.join(ROOT, 'content/keys', f), key = fs.existsSync(kf) ? JSON.parse(fs.readFileSync(kf, 'utf8')).key.map(k => k.name + '. ' + k.text).join('\n') : '';
    const brief = ['focal', 'depth', 'moment', 'figure', 'view', 'anatomy'].map(k => c[k] || '').join('\n') + '\n' + Object.values(c.wings || {}).join('\n');
    for (const [where, text] of [['brief', brief], ['key', key], ['plate text', [c.sentence, c.text].join('\n')]]) for (const a of anachronisms(text, +c.t, where === 'plate text')) out.push({ file: f, text: `${where} at ${c.t} million years ago names ${a}` });
  }
  // the dioramas (content/dioramas): what a reader is told of a scene from above, at the scene's own time
  const dd = path.join(ROOT, 'content/dioramas');
  if (fs.existsSync(dd)) for (const f of fs.readdirSync(dd)) { const d = JSON.parse(fs.readFileSync(path.join(dd, f), 'utf8')); if (d.t == null) continue;
    const said = [d.caption, ...(d.ground || []).flatMap(g => [g.name, g.says]), ...(d.cast || []).map(c => c.says)].filter(Boolean).join('\n');
    for (const z of anachronisms(said, +d.t, true)) out.push({ file: 'dioramas/' + f, text: `diorama at ${d.t} million years ago names ${z}` }); }
  // the places one walks about in (content/play): what one is told there, and what lies about, at the time of the place's own scene
  const pd = path.join(ROOT, 'content/play');
  if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd)) { const p = JSON.parse(fs.readFileSync(path.join(pd, f), 'utf8')), t = fs.existsSync(path.join(dd, f)) ? JSON.parse(fs.readFileSync(path.join(dd, f), 'utf8')).t : null; if (t == null) { out.push({ file: 'play/' + f, text: 'no scene of that name with a time' }); continue; }
    for (const z of anachronisms([...Object.values(p.who).flatMap(w => (w.finds || []).map(q => q.says)), ...p.things.flatMap(q => [q.name, q.hint, q.says]), ...(p.tracks || []).flatMap(q => [q.name, q.hint, q.starts, q.says])].join('\n'), +t, true)) out.push({ file: 'play/' + f, text: `a place at ${t} million years ago names ${z}` }); }
  return out;
}
// Words made at run time from templates (the living globe's “The Earth, then” and “Your ancestor, then”, app/src/GlobeThen.tsx): the files above hold
// only their patterns, so app/scripts/check.cjs renders them at every plate and at its fixed moments and hands them here, each as { where, text, t }.
// Every sentence is read with the same rules. One that says what was there at its moment (`t`, million years ago) is also held to the guardrails.
// `line: true` marks the reader's own line, which names a forerunner by what came after it or by a likeness (“a proto-mammal”, “a mammal forerunner”,
// “lizard-shaped”): such a name claims no mammal and no lizard, so it is taken out before the guardrails read the rest (“a small furry mammal” stays).
export function read(list) {
  const out = [];
  for (const { where, text, t, line } of list) {
    for (const sent of text.split(/(?<=[.!?…])\s+|\n/)) for (const r of RULES) {
      const m = sent.match(r.re); if (!m || r.ok.test(sent)) continue;
      const s = sent.trim().slice(0, 240), key = r.id + ': ' + s.slice(0, 120); if (!OK[key]) out.push({ where, rule: r.id, why: r.why, text: s });
    }
    if (t == null) continue;
    const said = line ? text.replace(/\bproto-\w+|\b[\w-]+ forerunners?\b|\b\w+-(?:shaped|like|sized)\b/gi, ' ') : text;
    for (const a of anachronisms(said, t, true)) out.push({ where, rule: 'guardrail', text: `at ${t} million years ago names ${a}` });
  }
  return out;
}
export { RULES, FILES };

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const hits = scan(), bad = hits.filter(h => !h.excused);
  for (const h of hits) console.log(`${h.excused ? '  excused' : '  EYEROLL'} [${h.rule}] ${h.file}\n      “${h.text}”\n      ${h.excused ? 'why: ' + h.excused : h.why}`);
  const er = eras(); for (const z of er) console.log(`  TOO SOON ${z.file}: ${z.text}`);
  const sz = sizes(); for (const z of sz) console.log(`  SIZE     ${z.file}: ${z.name} drawn up to ${z.said} m, its card says “${z.card}”\n      “${z.text}”`);
  console.log(`eyeroll: ${FILES.length} files read, ${RULES.length} rules, ${hits.length} hits, ${bad.length} not excused, ${sz.length} sizes larger than the card, ${er.length} things before their time`);
  process.exit(bad.length || sz.length || er.length ? 1 : 0);
}
