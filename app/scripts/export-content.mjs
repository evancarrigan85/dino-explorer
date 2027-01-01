// Copies what the new app needs from the content and data modules into app/src/content (JSON) and app/public
// (pictures), so the app never reaches outside its own folder at run time. Run by `npm run dev` and `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { sizeOf, measures } from './size-of.mjs';
import { realmOf, realmFault, PIN as REALM_PIN } from './realm-of.mjs';
import { allSites, loadPlaces, outlines } from '../../tools/places.mjs';
import { loadBriefs, checkBrief } from '../../tools/briefs.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SRC = path.join(ROOT, 'tools', 'source'), OUT = path.join(ROOT, 'app', 'src', 'content'), PUB = path.join(ROOT, 'app', 'public');
// a big list, one file to each: the app fetches the one it needs (app/src/atlas.ts), and the last build's leftovers go
const onePerFile = (dir, list) => { const D = path.join(OUT, dir); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); for (const x of list) fs.writeFileSync(path.join(D, x.id + '.json'), JSON.stringify(x)); };
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(path.join(PUB, 'sil'), { recursive: true });

const SITE_SCENES = allSites();   // (the old page's site scenes, and the places drawn only in code: content/places/, tools/places.mjs)
// silhouettes-data.js is a browser file of constants: read the SIL object out of it
const silSrc = fs.readFileSync(path.join(SRC, 'silhouettes-data.js'), 'utf8');
const silAt = silSrc.indexOf('{', silSrc.indexOf('const SIL = ')), SIL = JSON.parse(silSrc.slice(silAt, silSrc.indexOf(';\n', silAt)));
Object.assign(SIL, outlines());
const refs = JSON.parse(fs.readFileSync(path.join(SRC, 'refs.json'), 'utf8'));

// every picture passes the art review (tools/review_art.py, tools/paint/art.json) before a reader sees it: one that was
// not reviewed, failed, or was rejected by the curator is left out; the rest carry how they were checked
const REG = fs.existsSync(path.join(ROOT, 'tools', 'paint', 'art.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'paint', 'art.json'), 'utf8')) : {};
const shown = id => { const a = REG[id]; return !!(a && a.review && a.review.status !== 'fail' && !a.rejected && !a.held); };
const check = id => { const a = REG[id], r = a.review; return {
  status: r.status, reviewer: r.reviewer, date: r.date, approved: !!a.approved, version: a.version,
  items: r.items.map(i => ({ item: i.item.replace(/^MUST NOT: /, ''), kind: i.kind, verdict: i.verdict, why: i.why })), other: r.other_errors,
  emotion: r.emotion, emotionNotes: r.emotion_notes, hard: a.hard || null }; };
const withCheck = (id, obj) => obj && shown(id) ? { ...obj, check: check(id) } : null;
const gated = [];
let globeOut = null;   // what goes into globe.json (the living globe's names, sparks, towns, climate, firsts, insides, and the reader's own line)
// whether a place's scene is a sea seen from the side (app/src/diorama/side.ts), so that nothing calls it a view from above
const standIn = id => { const f = path.join(ROOT, 'content', 'dioramas', id + '.json'); return fs.existsSync(f) && !!JSON.parse(fs.readFileSync(f, 'utf8')).stand || undefined; };   // (or one you stand in)
const sideView = id => { const f = path.join(ROOT, 'content', 'dioramas', id + '.json'); return fs.existsSync(f) && !!JSON.parse(fs.readFileSync(f, 'utf8')).side || undefined; };
// the reconstruction brief of a site (content/briefs/): every decision, with the papers it rests on (verified, from refs.json)
const briefOf = id => {
  const f = path.join(ROOT, 'content', 'briefs', id + '.json'); if (!fs.existsSync(f)) return null;
  const B = JSON.parse(fs.readFileSync(f, 'utf8')), keys = new Set(Object.values(B.layers).flat().flatMap(d => d.refs || []));
  const short = a => (a || []).length > 2 ? a[0] + ' et al.' : (a || []).join(' & ');
  return { ...B, refs: Object.fromEntries([...keys].map(k => [k, { a: short(refs[k].authors), y: refs[k].year, t: refs[k].title, j: refs[k].journal, d: refs[k].doi }])) };
};
// a place as one complete thought (content/stories/; Evan, 21 Dec 2026): what its card says first, who leads, who ate whom there. The animals
// are the site's own list, never a second one; the story only points into it
const paperOf = k => { const r = refs[k]; return r && { key: k, a: r.first || r.authors[0], b: r.authors.length === 2 ? r.authors[1] : undefined, n: r.authors.length, y: r.year, t: r.title, j: r.journal, d: r.doi }; };
const storyOf = s => {
  const f = path.join(ROOT, 'content', 'stories', s.id + '.json'); if (!fs.existsSync(f)) return null;
  const S = JSON.parse(fs.readFileSync(f, 'utf8')), B = briefOf(s.id), dec = new Set(B ? Object.values(B.layers).flat().map(d => d.id) : []), bad = [], has = n => s.cast.some(c => c.name === n);
  const words = S.say.split(/\s+/).length; if (words > 60) bad.push('its opening is ' + words + ' words, 60 at most');
  if (/\d\s*°|latitude|longitude/i.test(S.say)) bad.push('its opening gives coordinates');
  if (!(s.t <= S.from && s.t >= S.to)) bad.push('the site’s moment is outside its ages');
  for (const k of [...S.rests, S.ground.from]) if (!dec.has(k)) bad.push('no decision “' + k + '” in the brief');
  if (S.lead.length > 5) bad.push('more than five animals lead');
  for (const l of S.lead) if (!has(l.name)) bad.push(l.name + ' leads but is not in the site’s list');
  for (const l of [...S.lead, S.tie]) { if (!['documented', 'inferred', 'imagined'].includes(l.status)) bad.push('no status: ' + (l.name || 'the tie')); if (!l.refs.length) bad.push('no paper: ' + (l.name || 'the tie')); }
  for (const k of [...S.lead, S.tie, S.web || { refs: [] }].flatMap(l => l.refs)) if (!refs[k]) bad.push('no verified paper ' + k);
  // (a place where no meal is known has no food web, and its story says so in `noweb`: Mistaken Point, Strelley Pool)
  if (!S.web && !S.noweb) bad.push('no food web, and no `noweb` to say why');
  if (S.web) { const named = Object.values(S.web.nodes).map(n => n[3] || n[0]);
  for (const c of s.cast) if (!named.includes(c.name)) bad.push('its food web leaves out ' + c.name);
  // (anything else in it is a plant, a small thing in general, or named in `also` with why it is not in the site's own list)
  for (const [k, v] of Object.entries(S.web.also || {})) if (!v || !Object.values(S.web.nodes).some(n => n[0] === k)) bad.push('its food web’s “also” names ' + k + ', which is not in it or has no reason');
  for (const n of Object.values(S.web.nodes)) if (n[2] > 0 && !/plants|small/i.test(n[0]) && !(S.web.also || {})[n[0]] && !s.cast.some(c => c.name === (n[3] || n[0]))) bad.push('its food web holds ' + n[0] + ', which is not in the site’s list'); }
  if (bad.length) { console.error('PROBLEMS: the story of ' + s.id + ': ' + bad.join('; ')); process.exit(1); }
  const { web, about, ...rest } = S; return { ...rest, papers: Object.fromEntries([...new Set([...S.lead, S.tie].flatMap(l => l.refs))].map(k => [k, paperOf(k)])) };
};
{ const P = loadPlaces().flatMap(s => { const B = loadBriefs().find(b => b.site === s.id); return B ? checkBrief(B, { refs, site: s }) : ['place ' + s.id + ': no reconstruction brief in content/briefs/']; });   // (the old page's build checks the others)
  if (P.length) { console.error('PROBLEMS: ' + P.join('; ')); process.exit(1); } }
const sites = SITE_SCENES.map(s => {
  const sil = {};
  for (const c of s.cast) if (c.sil && SIL[c.sil]) {
    const k = SIL[c.sil]; sil[c.sil] = { ...k, f: 'sil/' + path.basename(k.f) };
    fs.copyFileSync(path.join(ROOT, k.f), path.join(PUB, 'sil', path.basename(k.f)));
  }
  const papers = Object.entries(refs).filter(([, r]) => (r.targets || []).includes('z:' + s.id)).map(([key, r]) => ({ key, doi: r.doi, title: r.title, journal: r.journal, year: r.year, authors: r.authors }));
  // the painted ground (tools/paint.py ground / choose-ground), if this site has one
  const gj = path.join(PUB, 'ground', s.id + '.json');
  const ground = fs.existsSync(gj) ? JSON.parse(fs.readFileSync(gj, 'utf8')) : null;
  // the Earth opening, painted (tools/paint.py earth-brush), if this site has it
  const ej = path.join(PUB, 'earth', s.id + '-1-painted.json');
  const earth = fs.existsSync(ej) ? JSON.parse(fs.readFileSync(ej, 'utf8')) : null;
  // painted animals (tools/paint.py animal / choose-animal), two approaches each, and the scene painting
  const pj = f => { const p = path.join(PUB, 'painted', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
  const cast = s.cast.map(c => {
    if (!c.sil) return c;
    const outline = withCheck(`animal:${c.sil}:outline`, pj(c.sil + '-outline.json')), free = withCheck(`animal:${c.sil}:free`, pj(c.sil + '-free.json'));
    return outline || free ? { ...c, painted: { outline, free } } : c;
  });
  // the painting's detail tiles (tools/paint.py detail / detail-assemble): loaded only when the reader zooms in
  const hi0 = pj(s.id + '-hi/index.json'), sc = pj('scene-' + s.id + '.json'), hi = hi0 && sc && hi0.candidate === sc.candidate ? hi0 : null;   // zoom tiles only for the painting they were cut from
  if (hi0 && !hi) console.log('zoom tiles for ' + s.id + ' were cut from another painting (' + hi0.candidate + ', now ' + (sc && sc.candidate) + '): not used until remade');
  for (const [id, v] of [['scene:' + s.id, pj('scene-' + s.id + '.json')], ['ground:' + s.id, ground], ['earth:' + s.id, earth], ['plants:' + s.id, pj(s.id + '-plants.json')]]) if (v && !shown(id)) gated.push(id);
  // the parts of the painting (content/regions/, tools/build_regions.py), for "How sure are we?": only for the painting they were
  // traced on, and every spot and decision they name must exist
  const regionsOf = painting => {
    const def = path.join(ROOT, 'content', 'regions', s.id + '.json'), built = pj(s.id + '-regions.json');
    if (!painting || !fs.existsSync(def) || !built) return null;
    if (built.painting !== painting.f || built.candidate !== painting.candidate) { console.log('regions for ' + s.id + ' were traced on another painting: not used until rebuilt'); return null; }
    const R = JSON.parse(fs.readFileSync(def, 'utf8')), B = briefOf(s.id), dec = new Set(B ? Object.values(B.layers).flat().map(d => d.id) : []), bad = [];
    if (JSON.stringify(R.regions.map(r => r.id)) !== JSON.stringify(built.order)) bad.push('the region map is older than content/regions/' + s.id + '.json: run tools/build_regions.py');
    for (const r of R.regions) {
      for (const k of r.spots || []) if (!(s.spots || []).some(x => x.id === k)) bad.push(r.id + ': no spot ' + k);
      for (const k of r.decisions || []) if (!dec.has(k)) bad.push(r.id + ': no decision ' + k + ' in the brief');
      if (!(r.spots || []).length && !(r.decisions || []).length) bad.push(r.id + ': names no spot or decision, so nothing says how sure it is');
    }
    if (bad.length) { console.error('PROBLEMS: regions of ' + s.id + ': ' + bad.join('; ')); process.exit(1); }
    return { f: built.regions, pencil: built.pencil, w: built.w, h: built.h, list: R.regions.map(({ id, title, kind, spots, decisions }) => ({ id, title, kind, spots, decisions })) };
  };
  const painting = withCheck('scene:' + s.id, pj('scene-' + s.id + '.json'));
  // where the fossils of the painting's animals were found (tools/build_site_finds.py) and this atlas's map of the region
  const fj = path.join(ROOT, 'content', 'sitefinds', s.id + '.json'), finds = fs.existsSync(fj) ? JSON.parse(fs.readFileSync(fj, 'utf8')) : null;
  if (finds) { const bad = Object.keys(finds.cast).filter(n => !s.cast.some(c => c.name === n)); if (bad.length) { console.error('PROBLEMS: sitefinds/' + s.id + ' names animals not in the scene: ' + bad.join(', ')); process.exit(1); } }
  return { ...s, story: storyOf(s), dio: fs.existsSync(path.join(ROOT, 'content', 'dioramas', s.id + '.json')), side: sideView(s.id), stand: standIn(s.id), finds, findsMap: finds ? pj(s.id + '-finds-map.json') : null, regions: regionsOf(painting), brief: briefOf(s.id), cast, sil, papers, ground: withCheck('ground:' + s.id, ground), earth: withCheck('earth:' + s.id, earth), painting: withCheck('scene:' + s.id, pj('scene-' + s.id + '.json')), plantSprites: withCheck('plants:' + s.id, pj(s.id + '-plants.json')), paintingHi: hi ? { dir: 'painted/' + s.id + '-hi', n: hi.n } : null };
});
fs.writeFileSync(path.join(OUT, 'sites.json'), JSON.stringify(sites, null, 1)); onePerFile('site', sites);

// The globe home: this atlas's own map engine (tools/source/engine.js — plates, seas, relief, ice, rivers: everything in
// "How this map is made", benchmark-tested), moved in whole as one cached script with the data it draws from, in the same
// order the old page inlines them (tools/source/assemble.mjs). Its close-up tiles are the old page's own, linked in.
{
  const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8').trim(), cr = rd('creatures.js');
  const parts = ['d3-geo-bundle.min.js', 'plates-data.js', 'shelf-data.js', 'relief-data.js', 'landcover-data.js', 'seas-data.js', 'seas-fossil-data.js', 'dem-index.js', 'fossils-index.js', 'data_climate.js', 'rocks-data.js',
    'rivers-data.js', 'regions-data.js', 'greensahara-data.js', 'icevegetation-data.js', 'wetlands-data.js', 'lakes-past-data.js', 'quaternary-data.js', 'shelf-rivers-data.js', 'geoid-data.js', 'hill-index.js', 'coast-index.js'].map(rd);
  // (SMOOTH, 24 Dec 2026: the engine unpacks its plates, ice, shores and rivers as it starts, a fifth of a second in one go on a laptop and most of a second on a slow phone, all of it
  // a stop. For the app it is made to breathe: the same words in the same order, but its unpacking gives the page back every few milliseconds, and WorldMapReady says when it is done.
  // Each change is held to the one place it is meant for: if the engine's own text moves, the export stops here instead of shipping a different engine.)
  let eng = rd('engine.js'); const swap = (from, to, n = 1) => { const k = eng.split(from).length - 1; if (k !== n) { console.error('PROBLEMS: the engine has ' + k + ' of “' + from.slice(0, 60) + '”, not ' + n + ': see the breathing engine in export-content.mjs'); process.exit(1); } eng = eng.split(from).join(to); }, REST = 'if (performance.now() > __due) await __rest(); ';
  swap('const WorldMap = (() => {', 'window.WorldMapReady = (async () => {\n  let __due = performance.now() + 5; const __rest = () => new Promise(ok => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); __due = performance.now() + 5; ok(); }; m.port2.postMessage(0); });');
  swap('  (function decode(P) {', '  await (async function decode(P) {'); swap('    for (let p = 0; p < np; p++) {\n      const f = u(), hi', '    for (let p = 0; p < np; p++) { ' + REST + '\n      const f = u(), hi');
  swap('const unpackLevels = d => {', 'const unpackLevels = async d => {'); swap('? [] : unpackLevels(', '? [] : await unpackLevels(', 4); swap('      for (let p = 0; p < np; p++) {\n        const nr = u(), rings = [];', '      for (let p = 0; p < np; p++) { ' + REST + '\n        const nr = u(), rings = [];');
  swap('  const RIVERS = (() => {', '  const RIVERS = await (async () => {'); swap('    for (let i = 0; i < nl; i++) { const r = u(); byRank', '    for (let i = 0; i < nl; i++) { ' + REST + 'const r = u(); byRank'); swap('const rings = () => { const out = [], nk', 'const rings = async () => { const out = [], nk');
  swap('for (let i = 0; i < nk; i++) { const ring = pts();', 'for (let i = 0; i < nk; i++) { ' + REST + 'const ring = pts();'); swap('const lakes = rings(), playas = rings(), marsh = rings();', 'const lakes = await rings(), playas = await rings(), marsh = await rings();');
  swap('  const SHELF_RV = (() => {', '  const SHELF_RV = await (async () => {'); swap('    for (let i = 0; i < np; i++) { const n = u(), p = []; let x = 0, y = 0, q = 0;', '    for (let i = 0; i < np; i++) { ' + REST + 'const n = u(), p = []; let x = 0, y = 0, q = 0;'); swap('  const IV = (() => {', '  ' + REST + '\n  const IV = (() => {');
  swap("pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(buf => {\n      const b = new Uint8Array(buf), n = P.n, S = P.stages;", "pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(async buf => { await __rest();\n      const b = new Uint8Array(buf), n = P.n, S = P.stages;");
  swap('      const val = new Uint8Array(n * S); for (let i = 0; i < n * S; i++) val', '      ' + REST + 'const val = new Uint8Array(n * S); for (let i = 0; i < n * S; i++) val'); swap('      const cell = new Int32Array(GW * GH).fill(-1); let first = 0;', '      ' + REST + 'const cell = new Int32Array(GW * GH).fill(-1); let first = 0;');
  swap("fos, st: 'ready' });\n      seaBase();", "fos }); await __rest(); seaBase(); SEA.st = 'ready';");
  if (!eng.endsWith('  return api;\n})();')) { console.error('PROBLEMS: the engine no longer ends with its api: see the breathing engine in export-content.mjs'); process.exit(1); } eng += '\nwindow.WorldMapReady.then(W => { window.WorldMap = W; });\n';
  const bundle = '/* GENERATED by app/scripts/export-content.mjs from tools/source — do not edit. The atlas map engine (WorldMap) and its data. */\n' +
    parts.join('\n;\n') + '\n;\n' + cr.slice(cr.indexOf('// ===='), cr.indexOf('if (typeof module')).trim() + '\n;\n' + eng;
  fs.mkdirSync(path.join(PUB, 'engine'), { recursive: true }); fs.writeFileSync(path.join(PUB, 'engine', 'worldmap.js'), bundle);
  fs.mkdirSync(path.join(PUB, 'tiles'), { recursive: true });
  for (const d of ['dem', 'coast', 'relief', 'fossils', 'sil', 'inside']) { const l = path.join(PUB, 'tiles', d); if (!fs.existsSync(l)) fs.symlinkSync(path.join(ROOT, 'tiles', d), l, 'dir'); }
  // the globe's own words and marks, as the old page gives them to the engine: continents and oceans by time (data_periods.js), and
  // the eruptions and impacts (SPARKS, data_you.js), each with its timeline event's verified papers ("every glow is named")
  const { LABELS, OCEANS, SUPEROCEAN } = require(path.join(SRC, 'data_periods.js')), { SPARKS } = require(path.join(SRC, 'data_you.js'));
  const papersOf = tgt => Object.entries(refs).filter(([, r]) => (r.targets || []).includes(tgt)).map(([key, r]) => ({ key, a: r.first || r.authors[0], n: r.authors.length, ...(r.authors.length === 2 ? { b: r.authors[1] } : {}), y: r.year, t: r.title, d: r.doi }));
  const sparks = SPARKS.map(([lat, lon, from, to, kind, r, name, note, ev]) => ({ lat, lon, from, to, kind, r, name, note, ev, papers: papersOf('n:' + ev) }));
  const bad = sparks.filter(s => !s.papers.length).map(s => s.name); if (bad.length) { console.error('PROBLEMS: eruptions or impacts with no verified papers: ' + bad.join(', ')); process.exit(1); }
  // the towns of “Where was my town?” (app.js CITIES), so the living globe offers the same places
  const cm = rd('app.js').match(/const CITIES = (\([\s\S]*?\))\s*\.split\(';'\)/); if (!cm) { console.error('PROBLEMS: app.js has no CITIES list'); process.exit(1); }
  const towns = new Function('return ' + cm[1])().split(';').map(x => { const [n, a, b] = x.split(','); return [n, +a, +b]; });
  if (towns.some(([n, a, b]) => !n || !(Math.abs(a) <= 90) || !(Math.abs(b) <= 180))) { console.error('PROBLEMS: a town with no name or place'); process.exit(1); }
  // the lakes of the past (lakes-past-data.js, tools/build_lakes.py): each with the verified papers that date it, for the place card
  const lp = rd('lakes-past-data.js'), la = lp.indexOf('[', lp.indexOf('const LAKES_PAST = ')), pastIds = JSON.parse(lp.slice(la, lp.indexOf('];', la) + 1)).map(k => k.id);
  const LAKE_PAPERS = { megachad: ['armitage2015', 'leblanc2006'], bonneville: ['oviatt2015'], lahontan: ['adams2019'], chotts: ['causse1989', 'causse2003'] };
  const lakes = {}, lbad = [];
  for (const id of pastIds) { const ks = LAKE_PAPERS[id] || []; if (!ks.length) lbad.push(id + ' has no papers');
    lakes[id] = ks.map(key => { const r = refs[key]; if (!r || !(r.targets || []).includes('m:lakes')) { lbad.push(id + ': ' + key + ' is not a verified paper for the lakes'); return null; }
      return { key, a: r.first || r.authors[0], n: r.authors.length, ...(r.authors.length === 2 ? { b: r.authors[1] } : {}), y: r.year, t: r.title, d: r.doi }; }).filter(Boolean); }
  if (lbad.length) { console.error('PROBLEMS: lakes of the past: ' + lbad.join('; ')); process.exit(1); }
  // the climate of each moment (the atlas map's cartouche): Earth's average temperature for every million years back to 540 million years ago
  // (data_climate.js, Scotese et al. 2021), with the papers for it, for the sea level of the last 3.6 million years and for the seas over the continents
  const { TEMP_MA, TEMP_TODAY } = require(path.join(SRC, 'data_climate.js'));
  const climate = { temp: TEMP_MA, today: TEMP_TODAY, papers: { temp: papersOf('m:climate'), sea: papersOf('m:sealevel'), seas: papersOf('m:seas'),
    // the time scale's names and dates (the timeline bar's zoom): the ICS chart
    time: papersOf('m:time'),
    // the treeline's rule: Körner & Paulsen 2004 (the growing season's warmth), and why trees reach the poles in the warm ages
    land: papersOf('m:landcover').filter(p => ['korner2004', 'holland2003', 'spicer1990', 'rees2004'].includes(p.key)),
      pangaea: papersOf('m:landcover').filter(p => p.key === 'kutzbach1989'),
    // the Devonian's forests: lowlands first, the uplands only with the seed plants at the end of the Devonian
      seeds: papersOf('m:landcover').filter(p => p.key === 'algeo1998'),
    // the first land plants: their oldest spores, about 470 million years ago
      firstPlants: papersOf('m:landcover').filter(p => p.key === 'rubinstein2010'),
    // the Permian's ice: the ice of the Late Paleozoic ice age as a review sees it, and eastern Australia's glaciers to about 260 million years ago
      lpia: papersOf('m:ice').filter(p => ['montanez2013', 'fielding2008'].includes(p.key)),
    // the ice at the end of the Devonian, before the warm Mississippian
      devIce: papersOf('m:ice').filter(p => p.key === 'isaacson2008'),
    // the Silurian: the cold of the late Ordovician lasting into the Early Silurian, and the ice in Brazil through the Llandovery
      sil: papersOf('m:ice').filter(p => ['finnegan2011', 'grahn1992'].includes(p.key)),
    // the end of the Ordovician: the North African ice sheet
      hirn: papersOf('m:ice').filter(p => p.key === 'leheron2009'),
      // (the fossil record: the database, and why its map of finds is a map of where people have looked; the globe's “How sure are we?”)
      found: papersOf('m:fossils').filter(p => ['peters2016pbdb', 'raja2022'].includes(p.key)) } };
  if (TEMP_MA.length < 500 || TEMP_MA.some(v => !(v > 50 && v < 400)) || Object.values(climate.papers).some(ps => !ps.length)) { console.error('PROBLEMS: the climate curve or its papers'); process.exit(1); }
  // the firsts and lasts of life (content/eras.json, the guardrails): when each first appears in the fossil record and when each group that died
  // out was last seen, with its verified paper, so “Take me to…” can go to the first flowers or the last trilobites
  const eras = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'eras.json'), 'utf8')).things, ebad = [];
  const firsts = eras.map(x => { const r = refs[x.src]; if (!r) { ebad.push(x.id + ': ' + x.src); return null; }
    return { id: x.id, name: x.name, ...(x.first != null ? { first: x.first } : { last: x.last }), how: x.how,
      papers: [{ key: x.src, a: r.first || r.authors[0], n: r.authors.length, ...(r.authors.length === 2 ? { b: r.authors[1] } : {}), y: r.year, t: r.title, d: r.doi }] }; }).filter(Boolean);
  if (ebad.length) { console.error('PROBLEMS: firsts and lasts with no verified paper: ' + ebad.join(', ')); process.exit(1); }
  // beneath the ground (the “Inside” layer): the layers of the Earth to scale from PREM, the crust's thickness, why mountains have roots, the
  // plates' stiff shell, and who found each boundary and how; the inner core's age is still argued (two papers that disagree, both shown)
  const ip = papersOf('m:inside'), ik = ks => ip.filter(p => ks.includes(p.key));
  const inside = { papers: { prem: ik(['dziewonski1981']), crust: ik(['mooney1998']), roots: ik(['airy1855']), shell: ik(['barrell1914']),
    moho: ik(['herak2007']), core: ik(['oldham1906']), liquid: ik(['jeffreys1926']), inner: ik(['kolblebert2001']),
    innerAge: ik(['biggin2015', 'bono2019']), drill: ik(['kozlovsky1984']), slabs: ik(['vandermeer2018']),
    // today's insides as measured (tiles/inside, tools/build_mantle.py and build_litho.py): the mantle's fast and slow rock from earthquake waves,
    // the crust's layers and the plates' depth, the two great slow masses at the mantle's base, and why the colours are the ones they are
    tomo: ik(['ritsema2011']), litho: ik(['pasyanos2014']), llsvp: ik(['garnero2016']), colour: ik(['crameri2020']) } };
  { const miss = Object.entries(inside.papers).filter(([k, ps]) => !ps.length || (k === 'innerAge' && ps.length < 2)).map(([k]) => k);
    if (miss.length) { console.error('PROBLEMS: beneath the ground has no verified paper for: ' + miss.join(', ')); process.exit(1); } }
  // (written further down, once the animal cards have their ids: the reader's own line names its stand-ins by them)
  globeOut = { labels: LABELS, oceans: OCEANS, superocean: SUPEROCEAN, sparks, towns, lakes, climate, firsts, inside };
  const periods = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'periods.json'), 'utf8')).map(p => ({ id: p.id, name: p.name, start: p.start, end: p.end, color: p.color }));
  fs.writeFileSync(path.join(OUT, 'periods.json'), JSON.stringify(periods));
  // the time scale's epochs and ages (rank 1 and 2; ICS 2024, as the classic timeline has them, data_time.js): the timeline bar zooms into them
  const { DIVS } = require(path.join(SRC, 'data_time.js'));
  fs.writeFileSync(path.join(OUT, 'timescale.json'), JSON.stringify(DIVS.map(([name, start, end, rank]) => ({ name, start, end, rank }))));
  console.log('content: the map engine (' + Math.round(bundle.length / 1024) + ' KB) and ' + periods.length + ' periods');
}

// Life on the living globe: every animal card (content/animals) and every member of the human family (data_hominins.js), with what
// the old page adds at build time (tools/source/assemble.mjs): its silhouette (SILA/SILI, PhyloPic, credited), its fossil record in the
// Paleobiology Database (content/pbdb_record.json; finds per million years for 'best known first') and its verified papers (refs.json,
// a:<name> and h:<id>). Fetched by the globe when it opens (app/public/data/life.json), not bundled.
{
  const slug = x => String(x).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const silConst = name => { const i = silSrc.indexOf('const ' + name + ' = '); if (i < 0) return {}; const a = silSrc.indexOf('{', i); return JSON.parse(silSrc.slice(a, silSrc.indexOf(';\n', a))); };
  const SILI = silConst('SILI'), SILA = silConst('SILA'), rj = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
  const AGES = rj('pbdb_ages.json').cards, REC = rj('pbdb_record.json').cards;
  const EXT = rj('sil_extent.json');   // each outline's own length in its pixels, along the line of its body (tools/build_sil_extent.py)
  const papers = tgt => Object.entries(refs).filter(([, r]) => (r.targets || []).includes(tgt)).sort((x, y) => x[1].year - y[1].year)
    .map(([key, r]) => ({ key, a: r.first || r.authors[0], n: r.authors.length, ...(r.authors.length === 2 ? { b: r.authors[1] } : {}), y: r.year, t: r.title, j: r.journal, d: r.doi }));
  const life = [], problems = [], genOf = new Map();
  for (const per of JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'periods.json'), 'utf8'))) {
    const f = path.join(ROOT, 'content', 'animals', per.id + '.json'); if (!fs.existsSync(f)) continue;
    for (const c of JSON.parse(fs.readFileSync(f, 'utf8'))) {
      const x = { id: slug(c.name), n: c.name, e: c.emoji, t: c.t, g: c.g, c: c.c, d: c.diet, sz: c.size, hab: c.habitat, l: c.lived, f: c.fact, k: c.know, db: c.debate,
        tx: c.taxonomy, dis: c.discovery, s: c.sites, per: per.id };
      const a = SILA[c.name], i = a && SILI[a[0]]; if (i) x.p = [a[0], a[1], i[0], i[1], i[2], i[3], i[4], i[5]];   // picture, level (0 itself, 1 one of the group, 2 a relative), w, h, artist, licence, shows, PhyloPic id
      if (i) { if (EXT[a[0]]) x.p.push(EXT[a[0]]); else problems.push(c.name + ': its outline has no measure (run tools/build_sil_extent.py)'); }   // p[8]: the outline's own length in pixels, upright or not, the ink's box, its back's height
      const r = AGES[c.name];
      if (r && !r[0].startsWith('!')) { x.pn = r[9]; const rec = REC[c.name]; if (rec && rec[0] > 0) x.r = [rec[0], rec[1], rec[2], rec[3], rec[4], r[1].split(' ')[0]];
        genOf.set(x.id, { g: [...new Set([r[0], r[1].split(' ')[0]])], t: c.t, of: rec ? rec[1] : 0 }); }   // its genus in the fossil database, as the build's date check found it (c.pg)
      x.refs = papers('a:' + c.name);
      if (!(c.t && c.t[0] >= c.t[1])) problems.push(c.name + ': no time');
      life.push(x);
    }
  }
  const { HOMININS } = require(path.join(SRC, 'data_hominins.js')), { HOMININ_LINEAGE } = require(path.join(SRC, 'data_class.js'));
  for (const h of HOMININS) life.push({ id: h.id, n: h.name, nick: h.nick, e: h.emoji, t: h.t, g: 'hominin', c: HOMININ_LINEAGE[h.group], d: h.diet, sz: h.height, hab: h.habitat, l: h.lived,
    f: h.fact, k: h.know, dis: h.discovery, s: h.sites, hom: true, refs: papers('h:' + h.id) });
  // "You beside them" (the card's drawing to scale beside the reader, GlobeLife.tsx): the one size each drawing is laid out by, read here from the
  // card's own words (size-of.mjs) so the app never parses free text — len (metres), lk (what it measures; none: long; 'w': a wingspan, which is drawn
  // as a measured line and never by stretching an outline), lq (how the card hedges it). Never larger than the largest measure the card gives.
  const sized = { long: 0, across: 0, wing: 0, tall: 0, shoulder: 0, family: 0, none: 0, outline: 0, line: 0 };
  for (const x of life) { const e = x.p && x.p[8], hom = !!x.hom || x.g === 'hominin', r = sizeOf(x.sz, { hom, upright: !!e && e[1] === 1 });
    if (!r) { sized.none++; continue; }
    if (!(r.len > 0) || r.len > measures(x.sz).reduce((m, q) => Math.max(m, q.v), 0) + 1e-9) problems.push(x.n + ': a size to draw that its card does not give');
    x.len = r.len; if (r.lk !== 'l') x.lk = r.lk; if (r.lq) x.lq = r.lq;
    sized[hom ? 'family' : r.lk === 'w' ? 'wing' : r.lk === 't' ? 'tall' : r.lk === 's' ? 'shoulder' : r.lk === 'l' ? 'long' : 'across']++;
    sized[e && e[0] > 0 && r.lk !== 'w' && !hom ? 'outline' : 'line']++; }
  // “A place, told whole” (GlobePlace.tsx) groups the animals of a place by where each lived: w, read from the card's habitat and group by
  // realm-of.mjs ('l' land, 'f' in or by fresh water, 's' the sea, 'a' the air), with the cards its rule misreads pinned there by eye
  const realms = { l: 0, f: 0, s: 0, a: 0 };
  for (const x of life) { x.w = realmOf(x); realms[x.w]++; const bad = realmFault(x, x.w); if (bad) problems.push(bad); }
  for (const k of Object.keys(REALM_PIN)) if (!life.some(x => x.id === k)) problems.push('realm-of.mjs pins “' + k + '”, which is no card');
  const ids = new Set(); for (const x of life) { if (ids.has(x.id)) problems.push('two animals with the id ' + x.id); ids.add(x.id);
    for (const st of x.s || []) if (!(Math.abs(st[0]) <= 90 && Math.abs(st[1]) <= 180)) problems.push(x.n + ': a site with no place'); }
  // the climate rocks (tools/source/rocks-data.js, from Boucot, Chen & Scotese 2013 by tools/build_rocks.py): each row kind, lat/cell, lon/cell, from, to
  const rs = fs.readFileSync(path.join(SRC, 'rocks-data.js'), 'utf8'), cell = +(/const ROCK_CELL = (\d+)/.exec(rs) || [])[1], ra = rs.indexOf('[', rs.indexOf('const ROCKS = '));
  const rows = JSON.parse(rs.slice(ra, rs.indexOf('];', ra) + 1)), rpap = papers('m:rocks');
  if (!cell || rows.length % 5 || !rpap.length) problems.push('the climate rocks: ' + (!cell ? 'no cell size' : rows.length % 5 ? 'rows not in fives' : 'no verified paper'));
  // the reader's own line (“Your ancestor, then”; tools/source/data_you.js YOU_LINE): what the reader's ancestors were at each moment, in spans
  // that cover all of Earth's history with no gap (4,567 million years ago to today; at a shared edge the older span holds, as on the classic
  // page), each with the card that stands in for it (a close cousin, never the ancestor itself: the real ones are almost never found) by its
  // id in life.json, and the verified papers of the line (j:you). A stand-in that names no card stops the build.
  { const { YOU_LINE } = require(path.join(SRC, 'data_you.js')), ypap = papers('j:you');
    const spans = YOU_LINE.map(y => { const id = y.hom || (y.like ? slug(y.like) : null);
      if (id && !ids.has(id)) problems.push('the reader’s line: no card for the stand-in “' + (y.hom || y.like) + '” (' + y.from + '–' + y.to + ' million years ago)');
      if (y.hom && !life.find(x => x.id === id && x.hom)) problems.push('the reader’s line: ' + y.hom + ' is not a card of the human family');
      if (!y.what || !y.text || !(y.from > y.to) || !(y.at <= y.from && y.at >= y.to)) problems.push('the reader’s line: a span without its words or its time (' + y.from + '–' + y.to + ')');
      return { from: y.from, to: y.to, at: y.at, what: y.what, text: y.text, id }; });
    spans.forEach((y, i) => { if (y.from !== (i ? spans[i - 1].to : 4567)) problems.push('the reader’s line: a gap or an overlap at ' + y.from + ' million years ago'); });
    if (!spans.length || spans[spans.length - 1].to !== 0) problems.push('the reader’s line does not reach today');
    if (!ypap.length) problems.push('the reader’s line has no verified paper (j:you)');
    globeOut.you = { spans, papers: ypap }; }
  if (problems.length) { console.error('PROBLEMS: ' + problems.join('; ')); process.exit(1); }
  fs.writeFileSync(path.join(OUT, 'globe.json'), JSON.stringify(globeOut));
  fs.mkdirSync(path.join(PUB, 'data'), { recursive: true }); fs.writeFileSync(path.join(PUB, 'data', 'rocks.json'), JSON.stringify({ cell, rows, papers: rpap }));
  // recorded history (fetched by the living globe when it first reaches the last 5,700 years): the empires and kingdoms with their sketches by
  // date (data_history.js; a sketch holds from its year until the next one's, as on the atlas map) and the great cities' counts (cities-data.js:
  // Chandler's and Modelski's, as Reba, Reitsma & Seto 2016 mapped them), each with its verified papers
  {
    const { EMPIRES, BELIEFS, BELIEF_FAMILIES, TRADE, WORKS } = require(path.join(SRC, 'data_history.js')), cs = fs.readFileSync(path.join(SRC, 'cities-data.js'), 'utf8'), ca = cs.indexOf('[', cs.indexOf('const CITIES_PAST = '));
    const cities = JSON.parse(cs.slice(ca, cs.lastIndexOf('];') + 1)), hp = [];
    const empires = EMPIRES.map(e => {
      const stages = e.stages ? e.stages.map((st, i) => ({ year: st[0], until: i + 1 < e.stages.length ? e.stages[i + 1][0] : e.to, polys: st[1] || [e.poly], note: st[2] || '' }))
        : e.poly ? [{ year: e.from, until: e.to, polys: [e.poly], note: '' }] : [];
      const pp = papers('k:' + e.id);   // (none for a few: the card says so, as the atlas page shows none)
      if (stages.some(st => st.polys.some(q => !q || q.length < 3 || q.some(([a, b]) => !(Math.abs(a) <= 90 && Math.abs(b) <= 180))))) hp.push(e.name + ': a sketch with no shape');
      return { id: e.id, name: e.name, icon: e.icon, kind: e.kind, from: e.from, to: e.to, peak: e.peak, area: e.area || null, cap: e.cap, where: e.where, color: e.color,
        story: e.story, legacy: e.legacy || '', debate: e.debate || '', staged: !!e.stages, stages, papers: pp };
    });
    if (cities.some(c => !c[0] || !(Math.abs(c[1]) <= 90 && Math.abs(c[2]) <= 180) || c[4].length % 2 || c[5].length % 2)) hp.push('a great city with no name, place or counts');
    const cityPapers = papers('m:cities'), sketchPapers = papers('m:history'); if (!cityPapers.length || !sketchPapers.length) hp.push('the great cities or the empires’ sizes have no verified paper');
    // the beliefs (each from where it began, and the places it had reached by each date), the trade routes (their main stops) and the great works
    // (a place; a wall or a road also its course), as the atlas map's Humans tab has them; a place must be a place
    const okAt = q => Array.isArray(q) && Math.abs(q[0]) <= 90 && Math.abs(q[1]) <= 180;
    const beliefs = BELIEFS.map(x => { if ((x.origin && !okAt(x.origin)) || x.spread.some(sp => !okAt(sp.slice(1)) || !sp[3])) hp.push(x.name + ': a place with no position');
      return { id: x.id, fam: x.fam, name: x.name, year: x.year, end: x.end ?? null, when: x.when, where: x.where, origin: x.origin, who: x.who, idea: x.idea, spread: x.spread,
        today: x.today || '', know: x.know || '', debate: x.debate || '', grew: x.grew || [], papers: papers('b:' + x.id) }; });
    const families = BELIEF_FAMILIES.map(([id, name, sub]) => ({ id, name, sub }));
    const routes = TRADE.map(r => { if (!okAt(r.label) || r.paths.some(pa => pa.length < 2 || pa.some(q => !okAt(q)))) hp.push(r.name + ': a route with no course');
      return { id: r.id, name: r.name, from: r.from, to: r.to, color: r.color, label: r.label, paths: r.paths, goods: r.goods, story: r.story, legacy: r.legacy || '',
        know: r.know || '', debate: r.debate || '', papers: papers('r:' + r.id) }; });
    const works = WORKS.map(w => { if (!okAt(w.at) || (w.paths && w.paths.some(pa => pa.length < 2 || pa.some(q => !okAt(q))))) hp.push(w.name + ': a work with no place');
      return { id: w.id, name: w.name, year: w.year, done: w.done ?? w.year, end: w.end ?? null, at: w.at, where: w.where, who: w.who, story: w.story, know: w.know || '',
        debate: w.debate || '', wrong: w.wrong || '', left: w.left || '', legacy: w.legacy || '', line: w.line || null, paths: w.paths || null, papers: papers('w:' + w.id) }; });
    if (hp.length) { console.error('PROBLEMS: recorded history: ' + hp.join('; ')); process.exit(1); }
    const nop = empires.filter(e => !e.papers.length).map(e => e.name), none = (xs, k) => xs.filter(x => !x.papers.length).length;
    fs.writeFileSync(path.join(PUB, 'data', 'history.json'), JSON.stringify({ empires, cities, cityPapers, sketchPapers, beliefs, families, routes, works }));
    console.log('content: recorded history, ' + empires.length + ' empires and kingdoms (' + (empires.length - nop.length) + ' with verified papers; not yet: ' + nop.join(', ') + '), ' + cities.length + ' great cities, '
      + beliefs.length + ' beliefs (' + none(beliefs) + ' without a paper yet), ' + routes.length + ' trade routes (' + none(routes) + '), ' + works.length + ' great works (' + none(works) + ')');
  }
  // the scenes an animal is in, by its own name or by its kind's (“Mosasaurus” is at home where Mosasaurus beaugei is): its card goes straight there
  const DIO = path.join(ROOT, 'content', 'dioramas'), dio = fs.readdirSync(DIO).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(DIO, f), 'utf8')));
  const atHome = (...names) => { const N = names.filter(Boolean).flatMap(n => [n.replace(/ \(.*$/, ''), (n.match(/\(([A-Z][a-z]{4,}(?: [a-z]{4,})?)\)/) || [])[1]]).filter(Boolean), is = c => N.some(n => c.name.toLowerCase() === n.toLowerCase() || c.name.toLowerCase() === n.toLowerCase() + 's' || (/^[A-Z][a-z]{4,}$/.test(n) && c.name.startsWith(n + ' ') && !/[(]/.test(c.name))); return dio.filter(d => d.cast.some(is)).map(d => ({ id: d.id, name: d.name, t: d.t, side: !!d.side, who: d.cast.find(is).name })); };
  for (const x of life) { const h = atHome(x.n); if (h.length) x.sc = h; }
  const out = JSON.stringify(life); fs.writeFileSync(path.join(PUB, 'data', 'life.json'), out);
  // who each animal is (content/characters; docs/ENGINE.md; Evan, 24 Dec 2026: “every animal has a personality, behaviors, loops, and a purpose”). Its job in its world is a fact, and names a verified paper
  { const dir = path.join(ROOT, 'content', 'characters'), T = fs.readFileSync(path.join(ROOT, 'app', 'src', 'engine', 'types.ts'), 'utf8'), words = k => [...T.match(new RegExp('export const ' + k + ' = \\[(.*?)\\]'))[1].matchAll(/'(\w+)'/g)].map(m => m[1]), DO = words('DOINGS'), MV = words('MOVES'), all = {}, bad = [], pairs = {}, tells = {};
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) for (const [id, c] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))) { const say = w => bad.push(id + ' (' + f + '): ' + w); if (all[id]) say('is in two files'); all[id] = c;
      if (!(c.pair && c.pair.length === 2 && c.wants && c.tell && c.tell.says && c.tell.keys && c.tell.keys.length >= 3)) { say('needs a pair, a want and a tell of three moments or more'); continue; } if (!['fond', 'playful', 'easy'].includes(c.temper)) say('takes to the child how? ' + c.temper);
      const key = [...c.pair].sort().join(' '); if (pairs[key]) say('is the same two words as ' + pairs[key]); pairs[key] = id; if (tells[c.tell.says]) say('has the same tell as ' + tells[c.tell.says]); tells[c.tell.says] = id;
      c.tell.keys.forEach(([at, p], i) => { if (i && at <= c.tell.keys[i - 1][0]) say('its tell goes back in time'); for (const [m, v] of Object.entries(p)) if (!MV.includes(m) || Math.abs(v) > 1) say('no such move: ' + m + ' ' + v); }); if (Object.keys(c.tell.keys.at(-1)[1]).length) say('its tell must end at rest, {}');
      const n = (c.loop || []).reduce((a, b) => a + b[1], 0); if (!c.loop || c.loop.length < 4 || c.loop.length > 8 || n < 60 || n > 150) say('its loop is ' + (c.loop || []).length + ' beats and ' + n + ' seconds (4 to 8 beats, 60 to 150)'); for (const [d] of c.loop || []) if (!DO.includes(d)) say('no such doing: ' + d);
      if (c.job) { if (!['documented', 'inferred'].includes(c.job.status) || !c.job.refs?.length) say('its job needs a paper'); for (const k of c.job.refs || []) if (!refs[k]) say('unverified paper ' + k); c.job.refs = (c.job.refs || []).filter(k => refs[k]).map(k => ({ a: refs[k].authors[0].replace(/^[A-Z]{3,}$/, n => n[0] + n.slice(1).toLowerCase()), y: refs[k].year, t: refs[k].title, d: refs[k].doi })); } }
    if (bad.length) { console.error('PROBLEMS: characters: ' + bad.join('; ')); process.exit(1); } fs.writeFileSync(path.join(OUT, 'characters.json'), JSON.stringify(all)); console.log('content: characters, ' + Object.keys(all).length); }
  // the creature library's families (content/families, docs/briefs/creatures.md): who stands beside whom, one true thing about each and how it is
  // known. Each member is an animal of this atlas; each fact says how sure it is and names a verified paper; its scenes are the ones it is in.
  { const dir = path.join(ROOT, 'content', 'families'), order = ['tyrannosaurs', 'humans', 'snakes', 'sea-reptiles', 'spinosaurs', 'horned', 'ankylosaurs', 'raptors', 'sauropods', 'giant-mammals', 'oviraptors'], bad = [];
    const fams = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((a, b) => (order.indexOf(a.id) + 99) % 99 - (order.indexOf(b.id) + 99) % 99);
    for (const F of fams) for (const m of F.members) { const x = m.own ? { id: m.id, n: m.name, t: m.own.t, sz: m.own.sz, s: [[0, 0, m.own.at]] } : life.find(l => l.id === m.id);   // (own: one the atlas has no card for yet, with its age, size and place here)
      if (!x) { bad.push(F.id + ': no animal ' + m.id); continue; }
      for (const h of m.how) { if (!['documented', 'inferred', 'imagined'].includes(h.status)) bad.push(m.id + ': how sure? ' + h.says); for (const k of h.refs) if (!refs[k]) bad.push(m.id + ': unverified paper ' + k); h.refs = h.refs.filter(k => refs[k]).map(k => ({ a: refs[k].authors[0].replace(/^[A-Z]{3,}$/, n => n[0] + n.slice(1).toLowerCase()), y: refs[k].year, t: refs[k].title, d: refs[k].doi })); }
      Object.assign(m, { t: x.t, sz: x.sz, at: x.s && x.s[0] ? x.s[0][2].split(' — ')[0] : '', scenes: atHome(m.name, x.n, ...(m.also || [])) }); }
    if (bad.length) { console.error('PROBLEMS: families: ' + bad.join('; ')); process.exit(1); }
    fs.writeFileSync(path.join(OUT, 'families.json'), JSON.stringify(fams)); // (and as the family's page wants them: a file for each family, with what its page says of each member and no more; and for all of them how each takes to the child, its own habit, and whether it eats plants off the ground or the trees: party.ts asks no more. The habits of a family's own animals are in its file; all of them together, habits.json, are for the scripts that have no page)
    const CH = JSON.parse(fs.readFileSync(path.join(OUT, 'characters.json'), 'utf8')); fs.rmSync(path.join(OUT, 'family'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'family'), { recursive: true });
    const habit = c => ({ keys: c.tell.keys, ...(c.loop.some(l => l[0] === 'graze' || l[0] === 'browse') ? { grazes: 1 } : {}) });
    // the visit one plays (content/visits, docs/VISIT.md): what an animal wants, how it answers, and what one can find out there. A find is never written twice: it names a line of the animal's own page, and has its words and its mark from there
    const VIS = path.join(ROOT, 'content', 'visits'), WANTS = ['fern', 'knock', 'smell', 'copy'], ANSWERS = { rush: ['draws back', 'plays', 'stands still'], still: ['eats its way nearer', 'knocks for you', 'stoops to look', 'bows for you'], offer: ['takes it', 'smells it and leaves it'], behind: ['turns round to see', 'looks over its shoulder'], away: ['follows, eating', 'goes past and waits', 'comes along'] }, BY = ['side', 'tail', 'nose', 'nose again', 'ferns', 'beside'], visits = {};
    for (const f of fs.readdirSync(VIS).filter(f => f.endsWith('.json')).sort()) { const id = f.slice(0, -5), v = JSON.parse(fs.readFileSync(path.join(VIS, f), 'utf8')), m = fams.find(F => F.id === v.family)?.members.find(m => m.id === id), wrong = w => { console.error('PROBLEM: visits/' + f + ': ' + w); process.exit(1); }; if (!m) wrong('no such animal in the family ' + v.family); if (!WANTS.includes(v.wants)) wrong('wants ' + v.wants); for (const [k, L] of Object.entries(ANSWERS)) if (!L.includes(v.answers[k])) wrong('no answer to ' + k);
      visits[id] = m.visit = { wants: v.wants, answers: v.answers, finds: v.finds.map(q => { const [w, n] = q.line.split(' '), l = w === 'job' ? CH[id]?.job : m.how[+n]; if (!BY.includes(q.by)) wrong('found by ' + q.by); if (!l) wrong('its page has no line ' + q.line); return { by: q.by, says: l.says, status: l.status }; }) }; }
    fs.writeFileSync(path.join(OUT, 'visits.json'), JSON.stringify(visits));
    // walking about in a whole place (content/play, docs/VISIT.md): who is met there and how each takes to a child, and what lies about to be picked up. Every sentence names the line of the scene's brief that it rests on, and is as sure as that line and no surer
    { const dir = path.join(ROOT, 'content', 'play'); fs.rmSync(path.join(OUT, 'play'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'play'), { recursive: true }); for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) { const id = f.slice(0, -5), P = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), wrong = w => { console.error('PROBLEM: play/' + f + ': ' + w); process.exit(1); }, B = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'briefs', f), 'utf8')).layers).flat(), sure = q => { const l = B.find(l => l.id === q.from); if (!l) wrong('its brief has no line ' + q.from); if (l.status === 'imagined') wrong(q.from + ' is imagined, and nothing is learned from that'); for (const k of l.refs) if (!refs[k]) wrong('unverified paper ' + k); return { status: l.status, from: q.from }; };
      const who = Object.fromEntries(Object.entries(P.who).map(([b, w]) => { if (w.as) { if (!visits[w.as]) wrong('no visit for ' + w.as); return [b, { id: w.as, grazes: !!visits[w.as] && habit(CH[w.as]).grazes === 1, sheet: visits[w.as] }]; } if (!WANTS.includes(w.wants)) wrong(b + ' wants ' + w.wants); for (const [k, L] of Object.entries(ANSWERS)) if (!L.includes(w.answers[k])) wrong(b + ': no answer to ' + k); if (w.shy && !(w.grazes && w.answers.rush === 'draws back')) wrong(b + ' is shy, and does not draw back or eats no plants: one does not creep up on that'); return [b, { grazes: !!w.grazes, ...(w.shy ? { shy: true } : {}), sheet: { wants: w.wants, answers: w.answers, finds: w.finds.map(q => { if (!BY.includes(q.by)) wrong('found by ' + q.by); return { by: q.by, says: q.says, ...sure(q) }; }) } }]; }));
      sure(P.green); if (new Set(P.things.map(q => q.id)).size !== P.things.length) wrong('two things of one name'); fs.writeFileSync(path.join(OUT, 'play', f), JSON.stringify({ id, walk: P.walk, green: [P.green.a, P.green.the], who, /* (the small drawings one makes there: play/draw.ts) */ draw: (P.draw ?? []).map(d => { for (const m of d.does) if (!['drink', 'eat', 'rest', 'look', 'young', 'walk'].includes(m)) wrong('nobody can be drawn doing ' + m); return { band: d.band, name: d.name, does: d.does }; }), things: P.things.map(q => ({ id: q.id, name: q.name, at: q.at, size: q.size, hint: q.hint || wrong('no hint where to look for ' + q.name), says: q.says, ...sure(q) })),
        /* (the trails of footprints one can go along: play/tracks.ts. Those of people are gone along beside, never in) */ ...(P.tracks ? { tracks: P.tracks.map(q => { if (!q.hint || !q.starts || !q.name) wrong('a trail without its words: ' + q.id); if (!['foot', 'three', 'round', 'bird', 'halves', 'paw'].includes(q.foot)) wrong('no such foot: ' + q.foot); if (q.foot === 'foot' && !(Math.abs(q.beside) >= 0.6)) wrong(q.id + ': one walks beside the footprints of people, not in them'); if (!(q.pace > 0.3 && q.pace < 3.3) || !(q.to >= 8 && q.to <= 24) || q.way.length < 2) wrong('a trail nobody can go along: ' + q.id); return { ...q, ...sure(q) }; }) } : {}) })); } }
    for (const F of fams) fs.writeFileSync(path.join(OUT, 'family', F.id + '.json'), JSON.stringify({ ...F, members: F.members.map(m => { const c = CH[m.id]; return c ? { ...m, nature: { pair: c.pair, wants: c.wants, says: c.tell.says, ...(c.job ? { job: c.job } : {}) }, habit: habit(c) } : m; }) }));
    fs.writeFileSync(path.join(OUT, 'habits.json'), JSON.stringify(Object.fromEntries(Object.entries(CH).map(([id, c]) => [id, habit(c)]))));
    fs.writeFileSync(path.join(OUT, 'tempers.json'), JSON.stringify(Object.fromEntries(Object.entries(CH).map(([id, c]) => [id, c.temper])))); console.log('content: families, ' + fams.map(f => f.id + ' ' + f.members.length).join(', ')); }
  // the family trees (data_trees.js, as on the atlas page's Life tab): each a nest of branches, each with the new feature it added; an animal hangs on
  // the branch with the longest matching path (worked out by the globe from life.json, as the page does); each tree with its verified papers (t:<id>)
  {
    const { TREES } = require(path.join(SRC, 'data_trees.js')), ids = new Set(TREES.map(T => T.id)), tp = [];
    const walk = (T, b) => { if (!b.n) tp.push(T.id + ': a branch with no name'); if (b.link && !ids.has(b.link)) tp.push(T.id + ': ' + b.n + ' links to no tree'); (b.kids || []).forEach(k => walk(T, k)); };
    const trees = TREES.map(T => { walk(T, T.root); const ps = papers('t:' + T.id); if (!ps.length) tp.push(T.id + ' has no verified paper'); return { ...T, papers: ps }; });
    if (tp.length) { console.error('PROBLEMS: family trees: ' + tp.join('; ')); process.exit(1); }
    fs.writeFileSync(path.join(PUB, 'data', 'trees.json'), JSON.stringify(trees));
    console.log('content: family trees, ' + trees.map(T => T.title).join(', '));
  }
  // where each animal's fossils have been dug up (the living globe's “where it is known from”): every dig site in tiles/finds (tools/build_finds.py,
  // the Paleobiology Database) that lists the card's genus, its rock dated within the card's life (as the build's date check allows), gathered
  // into half-degree cells of today's map: [lat, lon, middle of the rock's age, digs]. The globe ties each to its plate at that age and draws the
  // area round them. tiles/finds keeps the first three kinds listed at each dig, so a kind found with many others is missed at some of its digs:
  // `of` is how many dig sites the database lists for it in all (content/pbdb_record.json), and the card says how many are drawn.
  {
    const zlib = require('node:zlib'), want = new Map();
    for (const [id, x] of genOf) for (const g of x.g) { if (!want.has(g)) want.set(g, []); want.get(g).push(id); }
    const cells = new Map(), TD = path.join(ROOT, 'tiles', 'finds');
    for (const f of fs.readdirSync(TD).filter(f => /^t\d+\.bin$/.test(f))) {
      const d = JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(TD, f))).toString('utf8'));
      for (const c of d.c) { const [, lat, lon, mx, mn] = c, seen = new Set();
        for (const gi of c[8]) for (const id of want.get(d.g[gi]) || []) { if (seen.has(id)) continue; seen.add(id);
          const x = genOf.get(id), tol = Math.max(2, 0.04 * x.t[0]); if (mn > x.t[0] + tol || mx < x.t[1] - tol) continue;
          const mid = Math.min(x.t[0], Math.max(x.t[1], (mx + mn) / 2)), key = Math.round(lat * 2) + ',' + Math.round(lon * 2);
          let m = cells.get(id); if (!m) cells.set(id, m = new Map()); const k = m.get(key);
          if (k) { k[3]++; k[2] = Math.round(((k[2] * (k[3] - 1)) + mid) / k[3] * 10) / 10; } else m.set(key, [Math.round(lat * 4) / 4, Math.round(lon * 4) / 4, Math.round(mid * 10) / 10, 1]); } } }
    const ranges = {}; let digs = 0;
    for (const [id, m] of cells) { const c = [...m.values()], n = c.reduce((s, k) => s + k[3], 0); digs += n; ranges[id] = { n, of: Math.max(n, genOf.get(id).of || 0), c }; }
    const rs = JSON.stringify(ranges); fs.writeFileSync(path.join(PUB, 'data', 'ranges.json'), rs);
    console.log('content: where each animal is known from, ' + Object.keys(ranges).length + ' animals, ' + digs + ' dig sites (' + Math.round(rs.length / 1024) + ' KB)');
  }
  // Found alongside (GlobeTogether.tsx; Evan, 21 Dec 2026: “more in depth of animal analysis interesting connections ways to show their relationship
  // and how they live together in the world and how the world moved”): which of the atlas's animals were found with which, two ways, each said on
  // the card for what it is.
  //   digs: the dig sites of tiles/finds (the Paleobiology Database) that list both, each one's rock dated within its card's life. FOUND. A genus
  //         that more than one card shares (the mammoths, the hippos) is left out: a dig that lists it cannot say which card it was. tiles/finds
  //         keeps the first three kinds of each dig, so the count is “at least”.
  //   site: the two cards' own fossil sites lie within SITE_KM of each other. WORKED OUT from the cards. A card that covers more than LONG
  //         million years (a whole group: the trilobites, the ammonites) is left out, since its sites can be of any age within that: the
  //         trilobites' Bohemia is Cambrian, an amphibian's Bohemia 200 million years younger.
  // Either way the two lives must overlap by more than a shared edge (so never Stegosaurus with Tyrannosaurus), and neither says they met: a dig
  // can gather the bones of thousands of years or more. together.json: id → [[other id, digs (0: none), index of this card's site they share (-1: none)], …], most digs first.
  {
    const zlib = require('node:zlib'), SITE_KM = 50, LONG = 60, one = new Map(), TD = path.join(ROOT, 'tiles', 'finds');
    { const by = new Map(); for (const [id, x] of genOf) for (const g of x.g) { if (!by.has(g)) by.set(g, []); by.get(g).push(id); }
      for (const [g, ids] of by) if (ids.length === 1) one.set(g, ids[0]); }
    const byId = new Map(life.map(x => [x.id, x])), meet = (a, b) => Math.min(a.t[0], b.t[0]) - Math.max(a.t[1], b.t[1]) > 0, pair = new Map();
    const put = (a, b) => { const k = a < b ? a + '|' + b : b + '|' + a; let p = pair.get(k); if (!p) pair.set(k, p = { a: a < b ? a : b, b: a < b ? b : a, digs: 0, sa: -1, sb: -1 }); return p; };
    let both = 0;
    for (const f of fs.readdirSync(TD).filter(f => /^t\d+\.bin$/.test(f))) {
      const d = JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(TD, f))).toString('utf8'));
      for (const c of d.c) { const mx = c[3], mn = c[4], here = [];
        for (const gi of c[8]) { const id = one.get(d.g[gi]); if (!id || here.includes(id)) continue; const x = genOf.get(id), tol = Math.max(2, 0.04 * x.t[0]);
          if (mn > x.t[0] + tol || mx < x.t[1] - tol) continue; here.push(id); }
        if (here.length > 1) both++;
        for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) if (meet(byId.get(here[i]), byId.get(here[j]))) put(here[i], here[j]).digs++; } }
    const rad = Math.PI / 180, km = (p, q) => { const h = Math.sin((q[0] - p[0]) * rad / 2) ** 2 + Math.cos(p[0] * rad) * Math.cos(q[0] * rad) * Math.sin((q[1] - p[1]) * rad / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
    const brief = x => x.t[0] - x.t[1] <= LONG;
    for (let i = 0; i < life.length; i++) for (let j = i + 1; j < life.length; j++) { const a = life[i], b = life[j]; if (!a.s || !b.s || !brief(a) || !brief(b) || !meet(a, b)) continue;
      let best = SITE_KM, sa = -1, sb = -1; a.s.forEach((p, ia) => b.s.forEach((q, ib) => { const d = km(p, q); if (d <= best && (p[3] ? p[3][0] : a.t[0]) > (q[3] ? q[3][1] : b.t[1]) && (q[3] ? q[3][0] : b.t[0]) > (p[3] ? p[3][1] : a.t[1])) { best = d; sa = ia; sb = ib; } }));   // (and rocks of one age, where a site gives its own)
      if (sa < 0) continue; const p = put(a.id, b.id); if (p.a === a.id) { p.sa = sa; p.sb = sb; } else { p.sa = sb; p.sb = sa; } }
    const together = {}, known = id => byId.get(id).pn || 0;
    for (const p of pair.values()) { (together[p.a] = together[p.a] || []).push([p.b, p.digs, p.sa]); (together[p.b] = together[p.b] || []).push([p.a, p.digs, p.sb]); }
    for (const id in together) together[id].sort((x, y) => y[1] - x[1] || (y[2] >= 0) - (x[2] >= 0) || known(y[0]) - known(x[0]) || (x[0] < y[0] ? -1 : 1));
    const fp = papers('m:fossils').filter(q => q.key === 'peters2016pbdb'); if (!fp.length) { console.error('PROBLEMS: found alongside: the fossil database has no verified paper (m:fossils)'); process.exit(1); }
    const ts = JSON.stringify({ km: SITE_KM, long: LONG, papers: fp, with: together }); fs.writeFileSync(path.join(PUB, 'data', 'together.json'), ts);
    const ps = [...pair.values()];
    console.log('content: found alongside, ' + ps.length + ' pairs of animals (' + ps.filter(p => p.digs).length + ' in the same digs, ' + ps.filter(p => !p.digs).length + ' by their cards’ sites alone), '
      + Object.keys(together).length + ' of ' + life.length + ' cards; ' + both + ' digs hold two or more (' + Math.round(ts.length / 1024) + ' KB)');
  }
  // Who ate whom (GlobeTogether.tsx): the classic view's food webs (tools/source/data_foodweb.js), one real ecosystem a period. A link is 'proof'
  // (the meal itself was found: stomach contents, bite marks, droppings; or, for living animals, seen today), which must say what the evidence is,
  // or 'likely' (worked out from teeth, size and who lived beside it). Each web with its verified papers (f:<period>); a web with none says so on
  // the page. `at`: the moment most of its animals with cards were alive (the middle one of their middles, kept inside the period).
  {
    const { FOODWEBS } = require(path.join(SRC, 'data_foodweb.js')), pers = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'periods.json'), 'utf8')), wp = [];
    const byName = new Map(life.map(x => [x.n, x])), webs = [];
    // (a site's own food web, from its story, goes among them by its time; a node there may name a site's animal that has no card yet)
    const all = Object.entries(FOODWEBS).map(([pid, w]) => ({ pid, w, per: pers.find(q => q.id === pid) }));
    for (const s of SITE_SCENES) { const f = path.join(ROOT, 'content', 'stories', s.id + '.json'); if (!fs.existsSync(f)) continue; const S = JSON.parse(fs.readFileSync(f, 'utf8')), big = pers.find(q => s.t <= q.start && s.t >= q.end); if (!S.web) continue;
      const nodes = Object.fromEntries(Object.entries(S.web.nodes).map(([k, [n, e, tier, who]]) => [k, [n, e, tier, byName.has(who || n) ? who || n : undefined]]));
      const it = { pid: s.id, w: { ...S.web, nodes }, per: { name: big.name, start: S.from, end: S.to }, at: s.t, site: s.id }, i = all.findIndex(q => q.per && q.per.id && (q.per.start + q.per.end) / 2 < s.t && q.pid !== big.id);
      const own = all.findIndex(q => q.pid === big.id); all.splice(own >= 0 ? own : i, 0, it); }
    for (const { pid, w, per, at: fixedAt, site } of all) { if (!per) { wp.push(pid + ': no such period'); continue; }
      const nodes = Object.entries(w.nodes).map(([k, [n, e, tier, card]]) => { const x = card ? byName.get(card) : null; if (card && !x) wp.push(pid + ': no card “' + card + '”');
        if (!(tier >= 0 && tier <= 3)) wp.push(pid + ': ' + n + ' has no tier'); return { k, n, e, tier, ...(x ? { id: x.id } : {}) }; });
      const has = new Set(nodes.map(n => n.k)), tierOf = Object.fromEntries(nodes.map(n => [n.k, n.tier]));
      const links = w.links.map(([a, b, kind, note]) => { if (!has.has(a) || !has.has(b) || a === b) wp.push(pid + ': a link to nothing (' + a + ' → ' + b + ')');
        if (kind !== 'proof' && kind !== 'likely') wp.push(pid + ': ' + a + ' → ' + b + ' is neither proof nor likely');
        if (kind === 'proof' && !note) wp.push(pid + ': ' + a + ' → ' + b + ' is called proof but does not say what was found');
        if (tierOf[b] === 0) wp.push(pid + ': ' + b + ' makes its own food but is given a meal');
        // (two animals with cards are joined only if their cards' times overlap: the Devonian web once had Hyneria eating Tiktaalik, 7 million years its elder)
        { const A = nodes.find(n => n.k === a), B = nodes.find(n => n.k === b), xa = A && A.id && life.find(q => q.id === A.id), xb = B && B.id && life.find(q => q.id === B.id);
          if (xa && xb && !(Math.min(xa.t[0], xb.t[0]) - Math.max(xa.t[1], xb.t[1]) > 0)) wp.push(pid + ': ' + B.n + ' is given ' + A.n + ' to eat, but their cards’ times do not overlap (' + xa.t.join('–') + ' and ' + xb.t.join('–') + ' million years ago)'); }
        if (w.links.filter(q => q[0] === a && q[1] === b).length > 1) wp.push(pid + ': ' + a + ' → ' + b + ' is listed twice');
        return [a, b, kind === 'proof' ? 1 : 0, ...(note ? [note] : [])]; });
      for (const n of nodes) if (n.id) { const x = life.find(q => q.id === n.id); if (!(Math.min(x.t[0], per.start) - Math.max(x.t[1], per.end) > 0)) wp.push(pid + ': ' + x.n + ' did not live in the ' + per.name); }
      const mids = nodes.filter(n => n.id).map(n => { const x = life.find(q => q.id === n.id); return Math.min(per.start, Math.max(per.end, (x.t[0] + x.t[1]) / 2)); }).sort((p, q) => p - q);
      const m = mids.length ? mids[mids.length >> 1] : (per.start + per.end) / 2, at = m >= 10 ? Math.round(m) : m >= 1 ? +m.toFixed(1) : +m.toFixed(4);
      webs.push({ id: pid, period: per.name, from: per.start, to: per.end, at: fixedAt ?? at, title: w.title, where: w.where, note: w.note, nodes, links, papers: site ? w.refs.map(paperOf) : papers('f:' + pid), ...(site ? { site, unknown: w.unknown } : {}) }); }
    if (wp.length) { console.error('PROBLEMS: food webs: ' + wp.join('; ')); process.exit(1); }
    const ws = JSON.stringify(webs); fs.writeFileSync(path.join(PUB, 'data', 'foodwebs.json'), ws);
    const nl = webs.reduce((s, w) => s + w.links.length, 0), np = webs.reduce((s, w) => s + w.links.filter(l => l[2]).length, 0), bare = webs.filter(w => !w.papers.length).map(w => w.period);
    console.log('content: who ate whom, ' + webs.length + ' food webs, ' + nl + ' links (' + np + ' with the meal itself found, ' + (nl - np) + ' worked out), ' + webs.reduce((s, w) => s + w.nodes.filter(n => n.id).length, 0)
      + ' animals with a card; ' + (bare.length ? 'no verified paper yet for ' + bare.join(', ') : 'every web has a verified paper') + ' (' + Math.round(ws.length / 1024) + ' KB)');
  }
  console.log('content: life on the globe, ' + life.length + ' animals and relatives (' + Math.round(out.length / 1024) + ' KB), ' + life.filter(x => x.p).length + ' with a silhouette, '
    + life.filter(x => x.refs.length).length + ' with verified papers');
  console.log('content: a place, told whole: of ' + life.length + ' cards ' + realms.l + ' lived on land, ' + realms.f + ' in or by fresh water, ' + realms.s + ' in the sea, ' + realms.a + ' in the air');
  console.log('content: you beside them, of ' + life.length + ' cards ' + (sized.long + sized.across) + ' give a length (' + sized.across + ' of them across, or a shell’s), ' + sized.wing + ' a wingspan, '
    + (sized.tall + sized.shoulder + sized.family) + ' a height (' + sized.tall + ' tall, ' + sized.shoulder + ' at the shoulder, ' + sized.family + ' of the human family), ' + sized.none + ' nothing to draw to scale; '
    + sized.outline + ' are drawn as an outline to scale, ' + sized.line + ' as a measured line');
}

// The dioramas (content/dioramas/; Evan, 20 Dec 2026: “a bird's eye view of the ages … at different fossil sites first … It's like a
// diorama view”): a famous fossil site seen from the sky, drawn in code. Each part of the ground names the decision of the site's
// reconstruction brief it rests on and takes its status (documented, inferred, imagined) and papers from it; each animal is one the
// site's own papers list, at the length the site scene draws. A part with no decision, or an animal or a size that is not the site's,
// stops the build. Fetched by the app when a diorama opens (app/public/data/dioramas.json), not bundled.
{
  const dir = path.join(ROOT, 'content', 'dioramas'), list = [], bad = [];
  const lifeId = new Map(JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'life.json'), 'utf8')).map(x => [x.n, x.id]));   // (an animal with a card of its own links to it)
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : []) {
    const D = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), S = SITE_SCENES.find(s => s.id === D.site), B = briefOf(D.site), say = m => bad.push(D.id + ': ' + m);
    if (!S) { say('no site scene ' + D.site + ' in tools/source/data_sites.js'); continue; }
    if (!B) { say('no reconstruction brief content/briefs/' + D.site + '.json'); continue; }
    const dec = Object.fromEntries(Object.entries(B.layers).flatMap(([layer, v]) => v.map(d => [d.id, { ...d, layer }]))), used = new Set();
    const from = (what, id) => { if (!dec[id]) { say(what + ' rests on no decision of the brief (“' + id + '”)'); return null; } used.add(id); return id; };
    for (const g of D.ground) from('the ground part ' + g.id, g.from);
    for (const a of D.acts || []) from('the land’s act “' + a.say + '”', a.from);
    from('the light', D.light.from); from('what the animals do', D.behaviour.from); from('the animals being together', D.behaviour.together);
    if (dec[D.light.from] && dec[D.light.from].status !== 'imagined' && !D.light.sun_from) say('the light has no direction');
    const LIFE = JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'life.json'), 'utf8'));   // (an animal under its fuller name, “Mosasaurus beaugei”, has the card of its kind)
    const cast = D.cast.map(c => {
      const sc = S.cast.find(x => x.name === c.name);
      if (!sc) { say(c.name + ' is not in the site’s own list of animals'); return c; }
      if (sc.len !== c.len_m) say(c.name + ' is ' + c.len_m + ' m here and ' + sc.len + ' m in the site scene');
      if (sc.zone !== c.zone) say(c.name + ' is in “' + c.zone + '” here and “' + sc.zone + '” in the site scene');
      if (((sc.sz || {}).m === 'wingspan') !== (c.len_is === 'wingspan')) say(c.name + ': a wingspan in one place and a length in the other');
      if (c.from) from(c.name, c.from);
      if ((c.lives === 'herd' || c.lives === 'pair') && !(c.from && dec[c.from] && dec[c.from].status !== 'imagined' && (dec[c.from].refs || []).length)) say(c.name + ' lives as a ' + c.lives + ' with no finding behind it (from: a decision with a paper)');
      return { ...c, card: lifeId.get(c.name) || (c.card && LIFE.some(x => x.id === c.card) ? c.card : null) || (LIFE.find(x => (x.sc || []).some(h => h.id === D.id && h.who === c.name)) || {}).id || null, note: sc.note, sz: sc.sz || null, basis: sc.basis ? { k: sc.basis.k, text: sc.basis.text } : null, sil: sc.sil && SIL[sc.sil] ? 'sil/' + path.basename(SIL[sc.sil].f) : null,
        art: sc.sil && SIL[sc.sil] ? { by: SIL[sc.sil].by, lic: SIL[sc.sil].lic, licUrl: SIL[sc.sil].licUrl, of: SIL[sc.sil].of, level: SIL[sc.sil].level, img: SIL[sc.sil].img } : null };   // (whose outline it is, for its credit)
    });
    for (const sc of S.cast) if (!D.cast.some(c => c.name === sc.name)) say('the site lists ' + sc.name + ', which the diorama leaves out without saying so');
    const words = [D.caption, ...D.ground.flatMap(g => [g.says]), ...D.cast.map(c => c.says)].join(' ').toLowerCase();
    // (the small picture on a place's card is framed by these three; one missing drew nothing at all, 21 Dec 2026)
    if (D.card && !(Number.isFinite(D.card.x) && Number.isFinite(D.card.y) && D.card.wide_m > 0)) say('its card picture needs x, y and wide_m');
    for (const w of D.never || []) if (new RegExp('\\b' + w + '(s|es)?\\b').test(words.replace(/\bno [^.;:]*/g, '').replace(/\bnot [^.;:]*/g, ''))) say('its words name “' + w + '”, which it says must never be drawn');
    // who ate whom here, from the place's own food web: the animals of the view from above decide by it (app/src/diorama/behave.ts)
    const sf = path.join(ROOT, 'content', 'stories', D.site + '.json'), web = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')).web : null, nameOf = k => { const n = web.nodes[k]; return (S.cast.find(c => c.name === (n[3] || n[0])) || {}).name; };
    const ties = web ? web.links.map(([food, eater, kind]) => [nameOf(eater), nameOf(food), kind === 'proof' ? 1 : 0]).filter(([a, b]) => a && b) : [];
    // the behaviour grid (content/behaviours.json), for the scenes that go by it: what each walker spends its time on, and what it does about the others
    const GRID = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'behaviours.json'), 'utf8')); let grid;
    if (GRID.scenes.includes(D.id)) { const own = {}; for (const c of D.cast.filter(c => c.zone === 'bank')) { const g = GRID.animals[c.name]; if (!g) say(c.name + ' has no row in the behaviour grid'); else own[c.name] = g; }
      for (const [k, g] of [...Object.entries(GRID.acts), ...Object.entries(GRID.animals), ...Object.entries(GRID.between), ...GRID.meets.map(m => [m.hunter + ' and ' + m.prey, m]), ...(GRID.bouts || []).map(b => [b.who + ' and another', b])]) { if (!['documented', 'inferred', 'imagined'].includes(g.sure) || !g.why) say('the behaviour grid does not say how sure “' + k + '” is, and why'); for (const q of g.refs || []) if (!refs[q]) say('the behaviour grid cites ' + q + ', which is not verified'); }
      grid = { acts: GRID.acts, animals: own, between: GRID.between, meets: GRID.meets.filter(m => own[m.hunter] && own[m.prey]), bouts: (GRID.bouts || []).filter(b => own[b.who]), first: GRID.first[D.id] };
      // a meeting of a hunter and its prey rests on the place's own food web; where the web has no such pair the grid must call it imagined, and it may only be a small one running off or keeping still
      for (const m of grid.meets) if (!ties.some(q => q[0] === m.hunter && q[1] === m.prey) && (m.sure !== 'imagined' || Object.keys(m.cards).some(c => c !== 'dash' && c !== 'freeze'))) say('the grid has ' + m.hunter + ' hunting ' + m.prey + ', which the food web here does not');
      for (const f of grid.first || []) if (!grid.meets.some(m => m.hunter === f.hunter && m.prey === f.prey && m.cards[f.card])) say('the meeting it opens on is not in the grid'); }
    // who feeds on plants, from the same food web: they graze when they stop (scene.ts, busy)
    if (web) { const green = Object.keys(web.nodes).filter(k => /plant|leaves|grass/i.test(web.nodes[k][0]) && !/rotting|floating|carcass/i.test(web.nodes[k][0])); for (const [food, eater] of web.links) if (green.includes(food)) { const c = cast.find(q => q.name === nameOf(eater)); if (c) c.grazes = true; } }
    list.push({ ...D, cast, ties, grid, about: undefined, story: fs.existsSync(path.join(ROOT, 'content', 'stories', D.site + '.json')), at: S.at, decisions: Object.fromEntries([...used].map(id => [id, { says: dec[id].says, status: dec[id].status, why: dec[id].why, layer: dec[id].layer, refs: dec[id].refs || [] }])),
      refs: Object.fromEntries([...new Set([...used].flatMap(id => dec[id].refs || []))].map(k => [k, B.refs[k]])) });
  }
  if (bad.length) { console.error('PROBLEMS: dioramas: ' + bad.join('; ')); process.exit(1); }
  list.sort((a, b) => SITE_SCENES.findIndex(s => s.id === a.site) - SITE_SCENES.findIndex(s => s.id === b.site));   // (in the places' own order)
  fs.mkdirSync(path.join(PUB, 'data'), { recursive: true }); const ds = JSON.stringify(list); fs.writeFileSync(path.join(PUB, 'data', 'dioramas.json'), ds);   // (all of them, for the checks; the app fetches one at a time, below)
  onePerFile('diorama', list);
  console.log('content: dioramas, ' + list.length + ' (' + list.map(d => d.id + ': ' + d.ground.length + ' parts of the ground, ' + d.cast.length + ' animals').join('; ') + '; ' + Math.round(ds.length / 1024) + ' KB)');
}

// the great events, painted (tools/paint.py event / choose-event), each with its verified papers
// where on the globe an event happened, when the atlas knows: its eruption or impact on the map (SPARKS), or its story's view
const EVENT_PLACE = { cretaceous: ['spark', 'chicxulub'], greatlakes: ['story', 'greatlakes'] };
const placeOf = id => { const w = EVENT_PLACE[id]; if (!w) return undefined;
  if (w[0] === 'spark') { const s = require(path.join(SRC, 'data_you.js')).SPARKS.find(x => x[8] === w[1]); return s ? [s[0], s[1]] : undefined; }
  const st = require(path.join(SRC, 'data_stories.js')).STORIES.find(x => x.id === w[1]); return st && st.view ? [st.view[0], st.view[1]] : undefined; };
const evDir = path.join(PUB, 'painted', 'events'), prefix = { extinction: 'e:', crisis: 'n:', drift: 'n:', story: 's:' };
const events = fs.existsSync(evDir) ? fs.readdirSync(evDir).filter(f => f.endsWith('.json')).map(f => {
  const e = JSON.parse(fs.readFileSync(path.join(evDir, f), 'utf8')), tgt = prefix[e.kind] + e.id;
  // a period's plate (content/compositions/period-<id>.json) is one place at one moment: its papers are the ones its brief names
  const brief = e.kind === 'period' ? JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'compositions', e.id + '.json'), 'utf8')) : null;
  const papers = Object.entries(refs).filter(([key, r]) => brief ? brief.sources.includes(key) : (r.targets || []).includes(tgt)).map(([key, r]) => ({ key, doi: r.doi, title: r.title, journal: r.journal, year: r.year, authors: r.authors }));
  if (!shown('event:' + e.id)) { gated.push('event:' + e.id); return null; }
  return { id: e.id, kind: e.kind, title: e.title, t: e.t, text: e.text, f: e.f, w: e.w, h: e.h, model: e.model, prompt: e.prompt, differs: e.differs, sentence: e.sentence, beats: e.beats, papers, check: check('event:' + e.id), at: brief ? brief.at : placeOf(e.id), place: brief ? brief.place : undefined, period: brief ? brief.period : undefined, essence: brief ? brief.essence : undefined, pano: e.pano,
    key: (f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).key : undefined)(path.join(ROOT, 'content', 'keys', e.id + '.json')) };
}).filter(Boolean).sort((a, b) => b.t - a.t) : [];
fs.writeFileSync(path.join(OUT, 'events.json'), JSON.stringify(events, null, 1));
console.log('content: ' + events.length + ' painted events');
// The short list (docs/SMOOTH.md: bring only what this page needs): what every screen has to know of the places, the paintings and the families to name them and lead to them, and no more. The rest of each comes when it is
// opened (app/src/atlas.ts). `body`: the sheet an animal of a place is drawn from (creatures/cast.ts), `own` when it is one of the first sheets (creatures/sheets.ts), so a row of names need not bring the animals.
{ const src = f => fs.readFileSync(path.join(ROOT, 'app', 'src', 'creatures', f + '.ts'), 'utf8'), idsOf = t => new Set([...t.matchAll(/\bid: '([^']+)'/g)].map(m => m[1])), own = idsOf(src('sheets')), cast = src('cast'), at = cast.indexOf('export const DRAWN'), ids = new Set([...own, ...idsOf(cast.slice(0, at)), ...fs.readdirSync(path.join(ROOT, 'app', 'src', 'creatures', 'kin')).flatMap(f => [...idsOf(src('kin/' + f.replace('.ts', '')))])]);
  const drawn = Object.fromEntries([...cast.slice(at).matchAll(/(?:'((?:[^'\\]|\\.)+)'|\b([A-Za-z]+)): '([a-z0-9-]+)'/g)].map(m => [(m[1] || m[2]).replace(/\\/g, ''), m[3]]).filter(([, id]) => ids.has(id))); if (Object.keys(drawn).length < 100) { console.error('PROBLEMS: who is drawn in code could not be read from app/src/creatures/cast.ts'); process.exit(1); }
  const fams = JSON.parse(fs.readFileSync(path.join(OUT, 'families.json'), 'utf8')), dio = JSON.parse(fs.readFileSync(path.join(PUB, 'data', 'dioramas.json'), 'utf8'));
  const short = { sites: sites.map(s => ({ id: s.id, name: s.name, where: s.where, at: s.at, t: s.t, when: s.when, blurb: s.blurb, dio: s.dio, side: s.side, stand: s.stand, land: (dio.find(d => d.id === s.id) || {}).land, painting: s.painting ? { f: s.painting.f } : null, story: s.story && { from: s.story.from, to: s.story.to, short: s.story.short }, cast: s.cast.map(c => ({ name: c.name, body: drawn[c.name], own: own.has(drawn[c.name]) || undefined })) })),
    events: events.map(e => ({ id: e.id, kind: e.kind, title: e.title, t: e.t, text: e.text.split(/(?<=\.)\s/)[0], f: e.f, at: e.at, place: e.place })), families: fams.map(f => ({ id: f.id, name: f.name, short: f.short, land: f.land, tall: f.tall, members: f.members.map(m => ({ id: m.id, name: m.name, t: m.t, land: m.land })) })) };
  const { castIn, castOut, kinIn, kinOut } = await import('../src/short.mjs'), small = { ...short, sites: short.sites.map(s => ({ ...s, cast: castIn(s.cast) })), families: short.families.map(f => ({ ...f, members: kinIn(f.members) })) }, back = { ...small, sites: small.sites.map(s => ({ ...s, cast: castOut(s.cast) })), families: small.families.map(f => ({ ...f, members: kinOut(f.members) })) }; (await import('assert')).default.deepStrictEqual(JSON.parse(JSON.stringify(back)), JSON.parse(JSON.stringify(short)), 'the short list does not come out as it went in');
  const out = JSON.stringify(small); fs.writeFileSync(path.join(OUT, 'index.json'), out); console.log('content: the short list, ' + Math.round(out.length / 1024) + ' KB'); }
if (gated.length) console.log('art review: left out (not reviewed, failed or rejected): ' + gated.join(', '));
// the review page: every picture, its review and sign-off
fs.writeFileSync(path.join(OUT, 'art.json'), JSON.stringify(Object.entries(REG).map(([id, a]) => ({ id, kind: a.kind, title: a.title, file: a.file, t: a.t, version: a.version,
  status: a.review ? a.review.status : 'not reviewed', emotion: a.review ? a.review.emotion : null, emotionAvg: a.review ? a.review.emotion_avg : null, raise: a.review ? a.review.raise_it : '',
  bad: a.review ? a.review.items.filter(i => i.verdict === 'contradicted').map(i => i.item.replace(/^MUST NOT: /, '') + ' — ' + i.why) : [], other: a.review ? a.review.other_errors : [],
  approved: !!a.approved, rejected: a.rejected ? a.rejected.why || 'rejected' : null, held: a.held ? a.held.why : null })), null, 1));
console.log('content: ' + sites.length + ' site scene(s), ' + sites.reduce((n, s) => n + Object.keys(s.sil).length, 0) + ' silhouettes');
