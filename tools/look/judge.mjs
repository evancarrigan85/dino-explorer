// THE DESIGN-BOOK JUDGE (Evan, 21 Dec 2026: “the performance of the globe the way it's shown we should be doing the same process”: the process his
// design book gives each product in his studio: a bar in his own dated words, then a judge that did not build the work answering pass or fail
// against a rubric, before and after, then a climb on what fails). The bar and the rubric are docs/DESIGN.md and tools/look/rubric.json.
//   The look eval counts what a machine can count (names that collide, contrast, the Earth's share of the screen). This one asks what it cannot:
// does the screen look made with care, and does it keep the project's rules where a reader can see them? It photographs TEN FIXED SCREENS on a
// desktop and a phone, each from a fresh visit with less motion asked for (so the same build gives the same pictures): the living globe at four
// moments (the first being the screen it opens on), three cards over it, and the Kem Kem rivers from above three ways. A screen the build does not have (the diorama, before 21 Dec) is
// left out and said so.
//   The judge: there is no model key in the cloud sessions, and the book asks for a judge that did not build the work, so the judge is a session
// or a person given only the pictures and the rubric. A run writes judge-todo.json in its folder (each screen's picture, what it is, its
// fingerprint, the checks that apply); the judge writes judge.json beside it:
//   { "<device>/<screen>": { "hash": "<the todo's>", "checks": { "V1": { "pass": true, "why": "one sentence" }, … }, "test30": { "pass": true, "why": "…" } } }
// and `--again` counts it. A verdict is kept only while its picture's fingerprint (a 256-bit difference hash) stays within 12 bits of the one
// judged: a screen that changed is judged again. Verdicts on unchanged pictures live in judge-baseline.json, one set per build named by --tag.
//   What it prints: for each check, how many screens pass of those judged; the screens with a fail on a check that blocks (Evan's own, kind
// 'evan', and the project's rules, kind 'project'); the inferred checks apart, which never block. The verdicts are advice until the judge has
// agreed with Evan's own pass or fail on about 20 screens (the book's rule); he has marked none yet.
// Usage: node tools/look/judge.mjs [--dist app/dist] [--tag after] [--only id,id] [--dev phone|desktop]     photograph, write judge-todo.json
//        node tools/look/judge.mjs --again [--tag after] [--update]                                          count judge.json; --update keeps it
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
import { serve } from './share.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const TAG = arg('--tag') || (arg('--dist') ? 'after' : 'before'), ONLY = (arg('--only') || '').split(',').filter(Boolean), DEV = arg('--dev');
const OUT = arg('--out') || path.join(os.homedir(), '.cache/before-us/look', 'judge-' + TAG);
const BASE = path.join(ROOT, 'tools/look/judge-baseline.json'), HIST = path.join(ROOT, 'tools/look/judge-history.jsonl');
export const RUBRIC = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/look/rubric.json'), 'utf8'));
export const DEVICES = { desktop: { viewport: { width: 1400, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
// the fixed screens. kind says which checks are asked of it (rubric.json `applies`); `need` is what must be on the page for the picture to count
export const SCREENS = [
  { id: 'globe-first', kind: 'globe', what: 'the first screen a new visitor sees: the living globe as it opens, 66 million years ago, when the asteroid struck', go: '', cold: true },
  { id: 'globe-jurassic', kind: 'globe', what: 'the living globe 150 million years ago (the Jurassic)', go: '#/globe3d/150' },
  { id: 'globe-today', kind: 'globe', what: 'the living globe today', go: '#/globe3d/0' },
  { id: 'globe-iceage', kind: 'globe', what: 'the living globe 20,000 years ago, at the peak of the last ice age', go: '#/globe3d/0.02' },
  { id: 'then-card', kind: 'card', what: '“The Earth, then” opened 150 million years ago: the moment in words and figures', go: '#/globe3d/150?open=then', need: '.g3-then' },
  { id: 'animal-card', kind: 'card', what: 'an animal’s card (Stegosaurus) 150 million years ago', go: '#/globe3d/150?open=life:stegosaurus', need: '.lf-card' },
  { id: 'place-card', kind: 'card', what: 'a tap on the land 150 million years ago: the place card', go: '#/globe3d/150', tap: true, need: '.g3-info dl' },
  { id: 'diorama', kind: 'diorama', what: 'the Kem Kem rivers of Morocco about 100 to 95 million years ago, from above, as the view opens', go: '#/diorama/kemkem', dio: 'open' },
  { id: 'diorama-card', kind: 'diorama', what: 'the same view with an animal’s card open (Spinosaurus)', go: '#/diorama/kemkem', dio: 'card', need: '.dio-card' },
  { id: 'diorama-sure', kind: 'diorama', what: 'the same view with “How sure are we?” open', go: '#/diorama/kemkem', dio: 'sure', need: '.dio-sure' },
];
export const checksFor = kind => RUBRIC.checks.filter(c => c.applies.includes(kind));
const ham = (a, b) => { if (!a || !b || a.length !== b.length) return 999; let d = 0; for (let i = 0; i < a.length; i += 2) { let x = parseInt(a.slice(i, i + 2), 16) ^ parseInt(b.slice(i, i + 2), 16); while (x) { d += x & 1; x >>= 1; } } return d; };
const NEAR = 12;
// (the fingerprint the share eval uses: 16 × 16 differences of a 17 × 16 grey thumbnail)
const PY = `import sys, json\nimport numpy as np\nfrom PIL import Image\nout = {}\nfor f in sys.argv[1:]:\n    g = np.asarray(Image.open(f).convert('L').resize((17, 16), Image.LANCZOS), dtype=np.int16)\n    b = (g[:, 1:] > g[:, :-1]).flatten()\n    out[f] = ''.join('%02x' % int(''.join('1' if x else '0' for x in b[i:i + 8]), 2) for i in range(0, 256, 8))\nprint(json.dumps(out))`;
const hashes = files => files.length ? JSON.parse(execFileSync('python3', ['-I', '-c', PY, ...files], { maxBuffer: 1 << 26 }).toString()) : {};

async function shoot(b, url, dev, sc) {
  const ctx = await b.newContext({ ...DEVICES[dev], deviceScaleFactor: 2, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  const file = path.join(OUT, dev + '-' + sc.id + '.png'), miss = async why => { await ctx.close(); return { missing: why }; };
  try {
    await p.goto(url + 'atlas/' + sc.go, { waitUntil: 'load', timeout: 120000 });
    if (sc.dio) {
      const ok = await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 45000 }).then(() => true, () => false);
      if (!ok) return miss('this build has no view from above');
      await p.evaluate(() => window.__diorama.set(0)); await p.waitForTimeout(300);
      if (sc.dio === 'card') { const a = await p.evaluate(() => window.__diorama.cast(0).find(x => x.name === 'Spinosaurus')); if (DEVICES[dev].hasTouch) await p.touchscreen.tap(a.sx, a.sy); else await p.mouse.click(a.sx, a.sy); }
      if (sc.dio === 'sure') await p.locator('.dio-cap .link').click();
    } else {
      await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 300000 });
      if (!sc.cold) await p.keyboard.press('Shift');   // (any key sends the first visit's opener away: only the first screen is judged with it)
      // (the tap: the land most nearly under the eye, as the globe's own hook finds it — the middle of the disc at 150 million years ago is sea)
      if (sc.tap) { await p.evaluate(() => window.__globe3d.bench(3)); await p.waitForTimeout(400);
        const at = await p.evaluate(() => { const q = window.__globe3d.landPoint(); if (q) window.__globe3d.tapAt(q[0], q[1]); return q; }); if (!at) return miss('no land in view to tap'); }
      await p.waitForTimeout(1200); await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 300000 }); await p.evaluate(() => window.__globe3d.bench && window.__globe3d.bench(2));
    }
    if (sc.need && !await p.waitForSelector(sc.need, { state: 'visible', timeout: 20000 }).then(() => true, () => false)) { await p.screenshot({ path: file.replace(/\.png$/, '.missing.png') }).catch(() => {}); return miss('this build does not open it (' + sc.need + ')'); }
    await p.waitForTimeout(700); await p.screenshot({ path: file });
    const words = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 4000));
    await ctx.close(); return { file, words, errors: errs };
  } catch (e) { return miss(String(e.message).split('\n')[0].slice(0, 160)); }
}

const load = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
// count the verdicts: fresh ones (judge.json) and kept ones (the baseline's, for this tag) whose picture has not changed
function count(shots) {
  const fresh = load(path.join(OUT, 'judge.json')) || {}, base = (load(BASE) || {})[TAG] || {}, kept = {}, todo = [], stale = [];
  for (const [k, s] of Object.entries(shots)) { if (s.missing) continue; const sc = SCREENS.find(x => x.id === k.split('/')[1]), want = checksFor(sc.kind).map(c => c.id);
    const j = [fresh[k], base[k]].find(x => x && ham(x.hash, s.hash) <= NEAR && want.every(id => x.checks && x.checks[id] && typeof x.checks[id].pass === 'boolean'));
    if (j) kept[k] = j; else { if (fresh[k] || base[k]) stale.push(k); todo.push({ key: k, kind: sc.kind, what: sc.what, file: s.file, hash: s.hash, checks: want }); } }
  const per = {}, blocked = [], flagged = [];
  for (const c of RUBRIC.checks) per[c.id] = { name: c.name, kind: c.kind, pass: 0, of: 0, fails: [] };
  for (const [k, j] of Object.entries(kept)) for (const [id, v] of Object.entries(j.checks)) { const c = per[id]; if (!c) continue; c.of++; if (v.pass) c.pass++; else { c.fails.push(k); (c.kind === 'inferred' ? flagged : blocked).push(k + ' ' + id + ': ' + (v.why || '')); } }
  const t30 = Object.values(kept).filter(j => j.test30), clean = Object.keys(kept).filter(k => !blocked.some(b => b.startsWith(k + ' ')));
  return { kept, todo, stale, per, blocked, flagged, judged: Object.keys(kept).length, clean: clean.length, test30: t30.length ? [t30.filter(j => j.test30.pass).length, t30.length] : null };
}
function report(shots) {
  const r = count(shots), missing = Object.entries(shots).filter(([, s]) => s.missing).map(([k, s]) => k + ' (' + s.missing + ')');
  fs.writeFileSync(path.join(OUT, 'judge-todo.json'), JSON.stringify({ rubric: 'tools/look/rubric.json', book: 'docs/DESIGN.md',
    what: 'For each screen: look at the picture cold, as a reader who did not build it. For each check listed, answer pass or fail with one sentence of why (the rubric says when a check fails). Then the 30-second test. Write judge.json beside this file as { "<key>": { "hash": "<this screen\'s>", "checks": { "<id>": { "pass": true|false, "why": "…" } }, "test30": { "pass": true|false, "why": "…" } } }, then run judge.mjs --again with the same --tag.',
    screens: r.todo }, null, 1));
  console.log(`design-book judge, build “${TAG}”: ${r.judged} of ${Object.keys(shots).length - missing.length} screens judged` + (r.todo.length ? `; ${r.todo.length} wait for the judge (${path.join(OUT, 'judge-todo.json')})` : '') + (r.stale.length ? `; judged before but changed since: ${r.stale.join(', ')}` : ''));
  if (missing.length) console.log('  not in this build: ' + missing.join('; '));
  if (r.judged) { for (const [id, c] of Object.entries(r.per)) if (c.of) console.log(`  ${id} ${c.name}${c.kind === 'inferred' ? ' [inferred]' : c.kind === 'project' ? ' [project rule]' : ''}: ${c.pass} of ${c.of} pass` + (c.fails.length ? '   fails: ' + c.fails.join(', ') : ''));
    console.log(`  screens with no fail on a check that blocks: ${r.clean} of ${r.judged}` + (r.test30 ? `; the 30-second test: ${r.test30[0]} of ${r.test30[1]}` : ''));
    for (const b of r.blocked) console.log('  FAIL ' + b); for (const f of r.flagged) console.log('  flag ' + f); }
  return r;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch(), shots = {};
  for (const dev of Object.keys(DEVICES).filter(d => !DEV || d === DEV)) for (const sc of SCREENS.filter(s => !ONLY.length || ONLY.includes(s.id))) {
    const s = await shoot(b, url, dev, sc); shots[dev + '/' + sc.id] = s; process.stderr.write(`${dev} ${sc.id}${s.missing ? ' MISSING: ' + s.missing : ''}\n`); }
  await b.close(); srv.close();
  const H = hashes(Object.values(shots).filter(s => s.file).map(s => s.file)); for (const s of Object.values(shots)) if (s.file) s.hash = H[s.file];
  const old = load(path.join(OUT, 'shots.json')) || {}; fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify({ ...(ONLY.length || DEV ? old : {}), ...shots }, null, 1));
  report(load(path.join(OUT, 'shots.json'))); return 0;
}
function again() {
  const shots = load(path.join(OUT, 'shots.json')); if (!shots) { console.error('no run to count in ' + OUT + ': run judge.mjs first'); return 1; }
  const r = report(shots);
  if (process.argv.includes('--update')) { const all = load(BASE) || {}; all[TAG] = r.kept; fs.writeFileSync(BASE, JSON.stringify(all, null, 1) + '\n');
    fs.appendFileSync(HIST, JSON.stringify({ tag: TAG, judged: r.judged, clean: r.clean, test30: r.test30, checks: Object.fromEntries(Object.entries(r.per).filter(([, c]) => c.of).map(([id, c]) => [id, [c.pass, c.of]])) }) + '\n');
    console.log('kept in tools/look/judge-baseline.json under “' + TAG + '”'); }
  return 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) (process.argv.includes('--again') ? Promise.resolve().then(again) : main()).then(c => process.exit(c || 0), e => { console.error(e); process.exit(1); });
