// THE GEOGRAPHY EVAL (Evan, 16 Dec 2026: “run eval on the geography features too”). The benchmark (tools/bench) asks whether the engine's
// data gets the Earth right; the look eval (look.mjs) asks whether the living globe is pleasant and readable. This asks whether the living
// globe DRAWS the geography as its evidence holds it, and whether a reader can see each feature:
//   facts    the benchmark's named sea facts (each with verified papers): at the place and the moment, the globe draws sea or land as the
//            fact says (the engine's own answer is given beside it, so a drawing fault and a data fault are told apart)
//   coast    on a grid every 3° of today's Earth carried to the moment, away from any coast (every neighbour agrees), the land and sea the
//            globe draws against the engine's: the maps of the time as the atlas map draws them (540–3 Ma), else the coast the globe was given
//   relief   how much more texture the picture has over the maps' mountains (over 1,500 m) than over their plains (under 400 m)
//   layers   a feature layer (rivers and lakes, ice, relief) switched off and on again: how much of the Earth it changes, and by how much (ΔE)
//   lakes    the great lakes of today and of the past, at their middles: drawn as water, darker or bluer than the shore round them
//   ice      at the last glacial peak, places the ice records put under ice drawn pale as ice, places they leave free drawn free
//   names    the land's names over land (or over its own flooded shelf, less than 200 m down: Laurentia in the Ordovician), the seas' names over sea
// Everything is read from the globe's own frames and the engine's own answers; geo_analyze.py measures the pictures. The ratchet is
// tools/look/geo-baseline.json (--update refuses if anything got worse; --bless after looking). Pictures: ~/.cache/before-us/look/<date>-geo.
// Usage: node tools/look/geo.mjs [--update] [--bless] [--only facts,coast,layers,lakes,ice] [--dist app/dist|atlas] [--json out.json] [--again]
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
import { DEVICES, serve, settle, HIDE } from './look.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const DIST = arg('--dist') || 'app/dist', ONLY = (arg('--only') || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k);
const OUT = path.join(os.homedir(), '.cache/before-us/look', new Date().toISOString().slice(0, 10) + '-geo'), BASE = path.join(ROOT, 'tools/look/geo-baseline.json');
fs.mkdirSync(OUT, { recursive: true });
const FACTS = require(path.join(ROOT, 'tools/bench/facts.js')).filter(f => f.kind === 'sea');

// the cases, grouped by moment so each moment is built once
const CASES = [];
if (want('facts')) for (const f of FACTS) CASES.push({ kind: 'fact', id: 'fact-' + f.id, t: f.t, fact: { id: f.id, what: f.what, at: f.at, animal: f.animal, site: f.site, expect: f.expect, refs: f.refs } });
// (coast, relief and names from the whole Earth, two sides of it; the moments the look eval also draws)
if (want('coast')) for (const t of [0, 0.021, 66, 150, 252, 300, 445, 500]) for (const [k, at] of [['a', [20, 0]], ['b', [10, -110]]]) CASES.push({ kind: 'coast', id: `coast-${t}-${k}`, t, at, zoom: 1 });
if (want('layers')) CASES.push(
  { kind: 'layer', id: 'layer-rivers-today', t: 0, at: [48, 12], zoom: 0.32, layer: 'Rivers and lakes', what: 'today’s rivers and lakes over Europe' },
  { kind: 'layer', id: 'layer-rivers-iceage', t: 0.021, at: [52, 2], zoom: 0.32, layer: 'Rivers and lakes', what: 'the Ice Age’s rivers across the dry North Sea' },
  { kind: 'layer', id: 'layer-ice-iceage', t: 0.021, at: [58, -60], zoom: 0.7, layer: 'Ice', what: 'the ice sheets at the last glacial peak' },
  { kind: 'layer', id: 'layer-relief-today', t: 0, at: [32, 84], zoom: 0.32, layer: 'Relief', what: 'the Himalaya and Tibet today' },
  { kind: 'layer', id: 'layer-relief-150', t: 150, at: [30, -20], zoom: 0.42, layer: 'Relief', what: 'the land 150 million years ago, close' });
// the lakes: today's from the coast the globe is given (Natural Earth), the past ones from the engine's lakeAt (each with its papers);
// `at` the lake's middle (for the past ones the point of the engine's outline farthest from its shore), `r` how far out the shore is looked
// at (degrees of latitude), beyond the lake's own edge; a shore point the engine puts in a past lake is left out
if (want('lakes')) for (const L of [
  { id: 'superior', name: 'Lake Superior', t: 0, at: [47.6, -87.6], r: 3.0 }, { id: 'victoria', name: 'Lake Victoria', t: 0, at: [-1.1, 33.0], r: 1.9 },
  { id: 'baikal', name: 'Lake Baikal', t: 0, at: [53.3, 108.0], r: 1.0 }, { id: 'caspian', name: 'the Caspian Sea', t: 0, at: [42.0, 50.8], r: 5.5 },
  { id: 'titicaca', name: 'Lake Titicaca', t: 0, at: [-15.8, -69.4], r: 0.9 }, { id: 'ladoga', name: 'Lake Ladoga', t: 0, at: [60.85, 31.5], r: 1.4 },
  { id: 'greatbear', name: 'Great Bear Lake', t: 0, at: [66.0, -121.0], r: 2.4 },
  { id: 'bonneville', name: 'Lake Bonneville', t: 0.017, at: [40.49, -113.56], r: 2.2, past: true }, { id: 'lahontan', name: 'Lake Lahontan', t: 0.0155, at: [39.78, -118.56], r: 1.8, past: true },
  { id: 'megachad', name: 'Lake Mega-Chad', t: 0.008, at: [12.39, 14.77], r: 6.0, past: true },
]) CASES.push({ kind: 'lake', id: 'lake-' + L.id, t: L.t, at: L.at, zoom: L.r > 4 ? 0.5 : 0.3, lake: L });
// the ice at its last peak (21,000 years ago): the expectation is the engine's own ice record (underIce), the places only where to look
if (want('ice')) for (const [k, at] of [['america', [55, -95]], ['europe', [57, 15]]]) CASES.push({ kind: 'ice', id: 'ice-' + k, t: 0.021, at, zoom: 0.62, places: {
  america: [['Hudson Bay', 60, -85], ['Chicago', 41.9, -87.6], ['Winnipeg', 49.9, -97.1], ['Fairbanks', 64.8, -147.7], ['Kansas City', 39.1, -94.6], ['Seattle', 47.6, -122.3], ['Anchorage', 61.2, -149.9], ['Nunavut', 66, -95]],
  europe: [['Oslo', 59.9, 10.7], ['Stockholm', 59.3, 18.1], ['Dublin', 53.3, -6.3], ['Edinburgh', 55.95, -3.2], ['Berlin', 52.5, 13.4], ['Paris', 48.85, 2.35], ['London', 51.5, -0.13], ['Moscow', 55.75, 37.6], ['Helsinki', 60.17, 24.94], ['Warsaw', 52.23, 21.0]] }[k] });

// (in the page) carry places of today to the moment (each tied to the plate block that existed then, as the globe ties a fossil site), find them on the screen, and read the globe's own land-and-sea frame there
const PROBE = ({ pts, t }) => {
  const W = window.WorldMap, g = window.__globe3d, cv = document.querySelector('canvas.g3-canvas'), r = cv.getBoundingClientRect(), D = Math.PI / 180;
  const cam = g.cam(), cl = Math.hypot(cam[0], cam[1], cam[2]), mask = g.landMask(true), mw = Math.ceil(cv.width / 4), k = cv.height / r.height;
  return pts.map(([lat, lon, extra]) => {
    const a = W.attach(lat, lon, t), ll = a && a.f >= 0 ? W.locate(a, t) : null; if (!ll) return { lat, lon, extra, on: false };
    const plon = ll[0], plat = ll[1], v = [Math.cos(plat * D) * Math.cos(plon * D), Math.sin(plat * D), -Math.cos(plat * D) * Math.sin(plon * D)];
    const facing = (v[0] * cam[0] + v[1] * cam[1] + v[2] * cam[2]) / cl, s = g.screenOf(plat, plon);
    if (!s || facing < 0.45) return { lat, lon, extra, plat, plon, on: false };
    const bx = Math.floor(s[0] * k / 4), by = Math.floor((cv.height - 1 - s[1] * k) / 4), m = by >= 0 && bx >= 0 && bx < mw ? mask[by * mw + bx] || '-' : '-';
    const gr = g.ground(plat, plon), sea = t >= 3 && t <= 540 ? W.seaAt(lat, lon, t) : null;
    return { lat, lon, extra, plat, plon, on: true, x: r.left + s[0], y: r.top + s[1], drawn: m, sea, given: g.landAt(plat, plon), h: gr ? gr.h : null,
      ice: t <= 2.6 ? W.underIce(lat, lon, t) : 0, lake: W.lakeAt ? !!W.lakeAt(lat, lon, t) : false, facing: +facing.toFixed(3) };
  });
};
// (in the page) the names on the globe for the land and the seas, where each sits, and whether it is fully shown
const NAMES = () => [...document.querySelectorAll('.g3-mk.land, .g3-mk.ocean, .g3-mk.super')].filter(e => e.style.visibility === 'visible' && +(e.style.opacity || 1) >= 0.9)
  .map(e => { const b = e.getBoundingClientRect(); return { text: e.textContent, sea: !e.classList.contains('land'), x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }; });

// (the globe shows a change lighter first and sharp a moment later, 24 Dec 2026: the picture is taken when the sharp one has stood for a third of a second)
const sharp = async p => { for (let i = 0, n = 0; i < 400 && n < 3; i++) { n = await p.evaluate(() => { const g = window.__globe3d; return !g.sharp || g.sharp(); }) ? n + 1 : 0; await p.waitForTimeout(120); } };
async function clean(p, file) { const st = await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(150); await sharp(p); await p.screenshot({ path: file }); await st.evaluate(e => e.remove()); }
async function layer(p, word, on) {
  await p.locator('.g3-laybtn').click(); const b = p.locator(`#g3-layers button[aria-label="${word}"]`);
  // (a lesser switch waits under “More layers”: open them first)
  if (!(await b.count())) { const m = p.locator('#g3-layers .g3-laymore[aria-expanded="false"]'); if (await m.count()) await m.click(); }
  if ((await b.getAttribute('aria-pressed')) !== String(on)) await b.click();
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 300000 }); await p.evaluate(() => window.__globe3d.bench(3)); }
const view = (p, at, z) => p.evaluate(([la, lo, z]) => { const g = window.__globe3d; g.view(la, lo, (g.fitDist() || g.dist()) * z); g.bench(3); }, [at[0], at[1], z]);
// (a case's `at` is where to look at the moment: for a place of today, carried to it first)
const carried = (p, at, t) => p.evaluate(([la, lo, t]) => { const W = window.WorldMap, a = W.attach(la, lo, t), ll = a && a.f >= 0 ? W.locate(a, t) : null; return ll ? [ll[1], ll[0]] : [la, lo]; }, [at[0], at[1], t]);
const around = (at, r) => [0, 45, 90, 135, 180, 225, 270, 315].map(b => { const B = b * Math.PI / 180; return [at[0] + r * Math.cos(B), at[1] + r * Math.sin(B) / Math.cos(at[0] * Math.PI / 180)]; });

async function main() {
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/${DIST}/`, b = await chromium.launch();
  const ctx = await b.newContext({ ...DEVICES.desktop, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const life = {}; let t0 = null; const out = {};
  CASES.sort((a, b) => a.t - b.t);
  await p.goto(url + '#/globe3d/' + CASES[0].t); await settle(p, CASES[0].t);
  if (CASES.some(c => c.fact && c.fact.animal)) Object.assign(life, await p.evaluate(async () => { const d = await (await fetch('data/life.json')).json(); const o = {}; for (const c of d) o[c.n] = c.s || []; return o; }));
  for (const c of CASES) {
    const s0 = Date.now();
    if (c.t !== t0) { await p.evaluate(t => { location.hash = '#/globe3d/' + t; }, c.t); await settle(p, c.t); t0 = c.t; }
    const file = path.join(OUT, c.id);
    if (c.kind === 'fact') {
      const f = c.fact, pts = f.animal ? (life[f.animal] || []).filter(s => !f.site || String(s[2]).includes(f.site)).map(s => [s[0], s[1], s[2]]) : f.at ? [[f.at[0], f.at[1], '']] : [];
      const res = [];
      for (const q of pts) { const at = await carried(p, q, c.t); await view(p, at, 0.55); res.push(...await p.evaluate(PROBE, { pts: [q], t: c.t })); }
      out[c.id] = { ...c, pts: res };
    } else if (c.kind === 'coast') {
      await view(p, c.at, 1); const pts = []; for (let la = -78; la <= 78; la += 3) for (let lo = -180; lo < 180; lo += 3) pts.push([la, lo]);
      const res = await p.evaluate(PROBE, { pts, t: c.t }), names = await p.evaluate(NAMES); await clean(p, file + '.png');
      const nm = await p.evaluate(({ names, t }) => { const g = window.__globe3d, cv = document.querySelector('canvas.g3-canvas'), r = cv.getBoundingClientRect(), k = cv.height / r.height, mask = g.landMask(true), mw = Math.ceil(cv.width / 4);
        const where = new Map(g.marks().where.map(([n, la, lo]) => [n, [la, lo]]));
        return names.map(n => { const bx = Math.floor((n.x - r.left) * k / 4), by = Math.floor((cv.height - 1 - (n.y - r.top) * k) / 4), w = where.get(n.text), gr = w ? g.ground(w[0], w[1]) : null;
          return { ...n, drawn: mask[by * mw + bx] || '-', h: gr ? gr.h : null }; }); }, { names, t: c.t });
      out[c.id] = { ...c, pts: res.filter(q => q.on), names: nm, png: file + '.png' };
    } else if (c.kind === 'layer') {
      const at = await carried(p, c.at, c.t); await view(p, at, c.zoom); await clean(p, file + '-on.png');
      await layer(p, c.layer, false); await view(p, at, c.zoom); await clean(p, file + '-off.png'); await layer(p, c.layer, true);
      const disc = await p.evaluate(() => { const cv = document.querySelector('canvas.g3-canvas'), r = cv.getBoundingClientRect(), l = window.__globe3d.light(), d = cv.height / r.height;
        return { cx: r.left + (l.box[0] + l.box[2]) / 2 / d, cy: r.top + r.height - (l.box[1] + l.box[3]) / 2 / d, r: l.r / d }; });
      out[c.id] = { ...c, on: file + '-on.png', off: file + '-off.png', disc };
    } else if (c.kind === 'lake') {
      const at = await carried(p, c.at, c.t); await view(p, at, c.zoom);
      const [mid] = await p.evaluate(PROBE, { pts: [c.at], t: c.t }), ring = await p.evaluate(PROBE, { pts: around(c.at, c.lake.r), t: c.t }); await clean(p, file + '.png');
      out[c.id] = { ...c, mid, ring: ring.filter(q => q.on), png: file + '.png' };
    } else if (c.kind === 'ice') {
      await view(p, await carried(p, c.at, c.t), c.zoom); const res = await p.evaluate(PROBE, { pts: c.places.map(([n, la, lo]) => [la, lo, n]), t: c.t }); await clean(p, file + '.png');
      out[c.id] = { ...c, pts: res, png: file + '.png' };
    }
    process.stderr.write(`${c.id} ${((Date.now() - s0) / 1000).toFixed(0)} s\n`);
  }
  await b.close(); srv.close();
  const man = path.join(OUT, 'manifest.json'); fs.writeFileSync(man, JSON.stringify({ out: OUT, cases: out }));
  return measure(man, errs);
}
// (--again: measure the last run's pictures and probes again, without drawing them)
function measure(man, errs) {
  const res = JSON.parse(execFileSync('python3', ['-I', path.join(ROOT, 'tools/look/geo_analyze.py'), man], { maxBuffer: 1 << 28 }).toString());
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(res, null, 1));
  return report(res, errs);
}

// the ratchet: every summary number may not fall below its baseline (by more than a hair); a fact that was drawn right may not be drawn wrong
function report(res, errs) {
  const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null, worse = [], S = res.summary;
  console.log('GEOGRAPHY, as the living globe draws it');
  for (const [k, v] of Object.entries(S)) console.log('  ' + k.padEnd(22) + String(v.value).padStart(8) + '   ' + v.say + (base && base.summary[k] != null ? `   (baseline ${base.summary[k]})` : ''));
  for (const f of res.facts.filter(f => !f.drawnOk)) console.log(`  · ${f.id}: ${f.what} — drawn ${f.drawn.join('/')}, the engine says ${f.engine.join('/')}, expected ${f.expect.join(' or ')}`);
  for (const l of res.lakes.filter(l => !l.ok)) console.log(`  · ${l.name}: ${l.why}`);
  for (const i of res.ice.filter(i => !i.ok)) console.log(`  · ${i.name}: the ice record says ${i.under ? 'under ice' : 'free of ice'}, drawn ${i.pale ? 'pale as ice' : 'as ground'}`);
  for (const n of res.names.filter(n => !n.ok)) console.log(`  · the name “${n.text}” sits over ${n.drawn === 'l' ? 'land' : n.drawn === 'r' ? 'land the sea covered at times' : n.drawn === 's' ? 'sea' : 'nothing'}`);
  if (base) { for (const [k, v] of Object.entries(S)) if (base.summary[k] != null && v.value < base.summary[k] - 0.005) worse.push(`${k} ${base.summary[k]} → ${v.value}`);
    for (const f of res.facts) if (base.factsOk.includes(f.id) && !f.drawnOk) worse.push(`fact ${f.id} was drawn right, now is not`); }
  fs.appendFileSync(path.join(ROOT, 'tools/look/geo-history.jsonl'), JSON.stringify({ at: new Date().toISOString(), summary: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.value])) }) + '\n');
  if (errs.length) console.log('page errors: ' + errs.slice(0, 2).join(' | '));
  if (worse.length) console.log('WORSE THAN THE BASELINE:\n  ' + worse.join('\n  '));
  const UPDATE = process.argv.includes('--update'), BLESS = process.argv.includes('--bless');
  if ((UPDATE && !worse.length) || BLESS) { fs.writeFileSync(BASE, JSON.stringify({ summary: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.value])), factsOk: res.facts.filter(f => f.drawnOk).map(f => f.id) }, null, 1)); console.log(BLESS ? 'Blessed.' : 'Baseline updated.'); }
  else if (UPDATE) console.log('Not updated: something got worse.');
  return worse.length ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) (process.argv.includes('--again') ? Promise.resolve().then(() => measure(path.join(OUT, 'manifest.json'), [])) : main()).then(c => process.exit(c), e => { console.error(e); process.exit(2); });
