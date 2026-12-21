// THE LOOK EVAL (Evan, 15 Dec 2026: “Why haven't you suggested building an eval? Likewise a hill climb”). The checks say a thing is there and
// not broken; this says how it looks, the same way every time, so a change can be shown to make the living globe better or worse instead of
// being judged from one screenshot. For each fixed scene (a moment, a device, a view, maybe a card open) it draws the globe and measures:
//   names    how many names are shown, how dense they are on the Earth's disc, and whether any lies on another or runs off the screen
//   cover    how much of the Earth's disc the title, the tools and the cards hide
//   share    how much of the screen the Earth fills
//   legible  the smallest type, and how many names stand out from the ground behind them (contrast 4.5 or better, WCAG's bar for small text)
//   vivid    the land's colour (CIELAB chroma), its local contrast and its sharpness: “beautiful, not muddy” as numbers
//   same     drawn twice from a fresh page, the pixels are identical (the rule: everything on screen is a function of the data, the time and
//            the clock, never chance)
//   drift    how far each part of the picture has moved from the blessed baseline (a 24 × 16 grid of mean colours, ΔE)
// The numbers are a guide and a ratchet, not taste itself: none of them may get worse without saying so (--update refuses, as the benchmark
// does), and a change that is meant to alter the look is blessed on purpose (--bless, after looking at the pictures in ~/.cache/before-us/look).
// Usage: node tools/look/look.mjs [--only id,id] [--update] [--bless] [--json out.json] [--dist app/dist|atlas] [--tag name (its own folder of pictures)]
//        [--again (measure the last run's pictures again, without drawing them: to bless a run after looking at it)]
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ONLY = (arg('--only') || '').split(',').filter(Boolean), DIST = arg('--dist') || 'app/dist', UPDATE = process.argv.includes('--update'), BLESS = process.argv.includes('--bless');
const OUT = path.join(os.homedir(), '.cache/before-us/look', new Date().toISOString().slice(0, 10) + (arg('--tag') ? '-' + arg('--tag') : '')), BASE = path.join(ROOT, 'tools/look/baseline.json');
fs.mkdirSync(OUT, { recursive: true });
export const DEVICES = { desktop: { viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1 } };   // (a small laptop: the title's words, the moment's line and a card share 1000 px)
// the scenes: each moment seen from a fixed place (latitude and longitude where things lie at that moment), at the distance that fits the whole
// Earth (zoom 1) or closer; `open` opens a card or a list first; `same` draws it twice from fresh pages
export const SCENES = [
  { id: 'd-today', dev: 'desktop', t: 0, at: [40, 20], same: true }, { id: 'd-rome', dev: 'desktop', t: 0.001908, at: [38, 25] },
  { id: 'd-iceage', dev: 'desktop', t: 0.021, at: [55, -10] }, { id: 'd-66', dev: 'desktop', t: 66, at: [28, -80], same: true },
  { id: 'd-150', dev: 'desktop', t: 150, at: [25, 0] }, { id: 'd-252', dev: 'desktop', t: 252, at: [5, 10] }, { id: 'd-300', dev: 'desktop', t: 300, at: [0, 10] },
  { id: 'd-445', dev: 'desktop', t: 445, at: [-35, 20] }, { id: 'd-500', dev: 'desktop', t: 500, at: [-20, 40] }, { id: 'd-700', dev: 'desktop', t: 700, at: [0, 0] },
  { id: 'd-150-close', dev: 'desktop', t: 150, at: [30, -20], zoom: 0.42 }, { id: 'd-today-close', dev: 'desktop', t: 0, at: [46, 10], zoom: 0.3 },
  { id: 'd-66-card', dev: 'desktop', t: 66, at: [28, -80], open: 'place' }, { id: 'd-150-life', dev: 'desktop', t: 150, at: [25, 0], open: 'life' },
  { id: 'd-150-pencil', dev: 'desktop', t: 150, at: [25, 0], sure: 1.6 }, { id: 'd-today-inside', dev: 'desktop', t: 0, at: [30, 10], open: 'inside' },
  { id: 'p-today', dev: 'phone', t: 0, at: [40, 20], same: true }, { id: 'p-iceage', dev: 'phone', t: 0.021, at: [55, -10] }, { id: 'p-66', dev: 'phone', t: 66, at: [28, -80] },
  { id: 'p-150', dev: 'phone', t: 150, at: [25, 0], same: true }, { id: 'p-300', dev: 'phone', t: 300, at: [0, 10] }, { id: 'p-500', dev: 'phone', t: 500, at: [-20, 40] },
  { id: 'p-today-close', dev: 'phone', t: 0, at: [46, 10], zoom: 0.45 }, { id: 'p-150-card', dev: 'phone', t: 150, at: [25, 0], open: 'place' },
  { id: 'p-today-inside', dev: 'phone', t: 0, at: [30, 10], open: 'inside' }, { id: 'p-66-animal', dev: 'phone', t: 66, at: [28, -80], open: 'animal', life: 'Tyrannosaurus rex' },
  // “The Earth, then” (17 Dec 2026): its card on a phone at the end of the Permian, and the moment’s line under the title on a small laptop
  { id: 'p-252-then', dev: 'phone', t: 252, at: [5, 10], open: 'then' }, { id: 'l-today', dev: 'laptop', t: 0, at: [40, 20] },
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' };
const serve = () => new Promise(res => { const s = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => res(s)); });
// (in the page) what the reader's eye meets: every visible name and its box and colours, the boxes of the title, the tools and the cards, the
// smallest type on the screen, and the Earth's disc
const domMetrics = () => {
  const vis = e => { const s = getComputedStyle(e); return s.visibility === 'visible' && s.display !== 'none' && +s.opacity > 0.05 && e.getClientRects().length; };
  const rgb = c => { const v = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };   // (with its alpha)
  const names = [...document.querySelectorAll('.g3-mk')].filter(e => e.style.visibility === 'visible' && +(e.style.opacity || 1) > 0.05).map(e => {
    const sp = e.querySelector('span'), named = !e.querySelector('span') || (sp && getComputedStyle(sp).display !== 'none'); const tx = named ? (sp || e) : e, r = (sp && named ? sp : e).getBoundingClientRect(), all = e.getBoundingClientRect();
    return { text: e.textContent, named, box: [r.left, r.top, r.right, r.bottom], all: [all.left, all.top, all.right, all.bottom], color: rgb(getComputedStyle(tx).color), size: parseFloat(getComputedStyle(tx).fontSize) }; });
  const ui = [...document.querySelectorAll('.g3-head .g3-views, .g3-head .g3-when > *, .g3-time, .g3-right > *, .g3-find')].filter(vis).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  let minFont = 99, minAt = ''; for (const e of document.querySelectorAll('.g3 *')) { if (!vis(e) || !e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    // (a letter in a drawing is as big as the drawing makes it: the compass's N was 7.5 in a drawing shown at nine tenths, under 7 px)
    const cm = e.getScreenCTM ? e.getScreenCTM() : null, f = parseFloat(getComputedStyle(e).fontSize) * (cm ? Math.hypot(cm.a, cm.b) : 1); if (f < minFont) { minFont = f; minAt = (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] + ' ' : e.tagName.toLowerCase() + ' ') + e.textContent.trim().slice(0, 24); } }
  // (the disc and the land from the canvas's own pixels, read from the bottom up; d is the drawing buffer's pixels per CSS pixel)
  const cv = document.querySelector('canvas.g3-canvas'), cr = cv.getBoundingClientRect(), l = window.__globe3d.light(), d = cv.height / cr.height;
  // (names that belong to something switched off: the cut's own names left standing on a whole Earth, which none of the measures below counted;
  // they stood through three runs of 21 Dec 2026 before a look at the pictures found them)
  const ins = window.__globe3d.inside ? window.__globe3d.inside() : null, stray = ins && !ins.on ? [...document.querySelectorAll('.g3-lay')].filter(vis).map(e => e.textContent) : [];
  return { stray, names, ui, minFont, minAt, disc: { cx: cr.left + (l.box[0] + l.box[2]) / 2 / d, cy: cr.top + cr.height - (l.box[1] + l.box[3]) / 2 / d, r: l.r / d }, w: innerWidth, h: innerHeight,
    cv: [cr.left, cr.top, cr.width, cr.height], mask: window.__globe3d.landMask(), mw: Math.ceil(cv.width / 4), mh: Math.ceil(cv.height / 4) };
};
const settle = async (p, t) => { await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && Math.abs(window.__globe3d.t() - t) < 1e-9, t, { timeout: 300000 });
  await p.waitForTimeout(1200); await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 300000 }); await p.evaluate(() => window.__globe3d.bench(3)); await p.waitForTimeout(300); };
// (each name sets its own visibility, which a hidden parent does not override: the rules reach every element inside)
const UI = ['.g3-head', '.g3-time', '.g3-right', '.g3-find', '.g3-toast', '.g3-status'], MK = ['.g3-marks', '.g3-lines', '.g3-mk'];
const hideCss = sel => sel.flatMap(x => [x, x + ' *']).join(', ') + ' { visibility: hidden !important; }';
const HIDE = hideCss([...UI, ...MK]), HIDE_UI = hideCss(UI);
async function capture(p, sc, base, file) {
  await p.evaluate(h => { location.hash = h; }, '#/globe3d/' + sc.t + (sc.sure ? '?sure=' + sc.sure : ''));
  if (!sc.sure) await p.evaluate(() => document.querySelector('.g3-sure-head .x')?.click());   // (a scene before it may have left the evidence lens open)
  await settle(p, sc.t);
  await p.evaluate(([la, lo, z]) => { const g = window.__globe3d; g.view(la, lo, (g.fitDist() || g.dist()) * z); }, [sc.at[0], sc.at[1], sc.zoom || 1]);
  await p.evaluate(() => window.__globe3d.bench(3)); await p.waitForTimeout(400);
  if (sc.open === 'place') { await p.evaluate(() => { const cv = document.querySelector('canvas.g3-canvas'), c = cv.getBoundingClientRect(), l = window.__globe3d.light(), d = cv.height / c.height;
    window.__globe3d.tapAt((l.box[0] + l.box[2]) / 2 / d, c.height - (l.box[1] + l.box[3]) / 2 / d); });   /* (the middle of the disc, in the canvas's own CSS pixels) */ await p.waitForSelector('.g3-info dl', { timeout: 15000 }).catch(() => {}); }
  // beneath the ground: the layer turned on from the Layers panel (its card opens with it), and off again after
  const insideLayer = async () => { await p.click('.g3-laybtn'); await p.click('.g3-layer button[aria-label="Beneath the ground"]'); await p.keyboard.press('Escape'); };
  if (sc.open === 'inside') { await insideLayer(); await p.waitForSelector('.g3-inside', { timeout: 15000 }).catch(() => {}); await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 300000 }); }
  if (sc.open === 'then') { await p.locator('.g3-lede').click(); await p.waitForSelector('.g3-then', { timeout: 15000 }).catch(() => {}); }   // (the moment’s line under the title opens its card)
  if (sc.open === 'life') { await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.g3-info.lf', { timeout: 15000 }).catch(() => {}); }
  // an animal's card, opened as a reader opens it (the Life list, then the animal): its drawing to scale beside the reader at its head (GlobeBeside.tsx),
  // waited for with the gold area of its digs, so the picture is the same each time
  if (sc.open === 'animal') { await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.g3-info.lf', { timeout: 15000 }).catch(() => {});
    await p.locator('.lf-list button', { hasText: sc.life }).first().click({ timeout: 15000 }).catch(() => {});
    await p.waitForFunction(() => { const g = window.__globe3d, q = g.beside(); return !!q && !!q.says && !!g.marks().range; }, null, { timeout: 60000 }).catch(() => {});
    await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 300000 }); }
  await p.evaluate(() => window.__globe3d.bench(3)); await p.waitForTimeout(600);
  const dom = await p.evaluate(domMetrics);
  await p.screenshot({ path: file + '.png' });
  // the globe alone (no panels, no names), and the globe with its names but no panels: what the panels cover is where these two differ
  for (const [css, suf] of [[HIDE, '-clean'], [HIDE_UI, '-nui']]) { const st = await p.addStyleTag({ content: css }); await p.waitForTimeout(150); await p.screenshot({ path: file + suf + '.png' }); await st.evaluate(e => e.remove()); }
  if (sc.open) await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click()));
  if (sc.open === 'inside') { await insideLayer(); await p.waitForTimeout(300); }
  return dom;
}
export { serve, settle, HIDE, HIDE_UI };
// a page for each device, opened on the first scene's moment
export async function openPages(b, url, devs, t0) { const pages = {};
  for (const dev of devs) { const ctx = await b.newContext({ ...DEVICES[dev], reducedMotion: 'reduce' }), p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
    await p.goto(url + '#/globe3d/' + t0); await settle(p, t0); pages[dev] = p; } return pages; }
// every scene drawn and measured on its device's page; `tune` (presentation settings, the hill climb's) applied first
export async function shoot(pages, scenes, dir, tune) { const out = {};
  for (const dev of Object.keys(pages)) { const p = pages[dev]; if (tune) await p.evaluate(k => window.__globe3d.tune(k), tune);
    for (const sc of scenes.filter(s => s.dev === dev)) { const t0 = Date.now(); out[sc.id] = { dom: await capture(p, sc, null, path.join(dir, sc.id)) }; process.stderr.write(`${sc.id} ${((Date.now() - t0) / 1000).toFixed(0)} s\n`); } }
  return out; }
export function analyze(dir, scenes) { const man = path.join(dir, 'manifest.json'); fs.writeFileSync(man, JSON.stringify({ out: dir, scenes }));
  return JSON.parse(execFileSync('python3', ['-I', path.join(ROOT, 'tools/look/analyze.py'), man, BASE], { maxBuffer: 1 << 28 }).toString()); }
async function main() {
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/${DIST}/`, b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const scenes = SCENES.filter(s => !ONLY.length || ONLY.includes(s.id)), devs = Object.keys(DEVICES).filter(d => scenes.some(s => s.dev === d)), errs = [];
  const pages = await openPages(b, url, devs, scenes[0].t), out = await shoot(pages, scenes, OUT);
  for (const p of Object.values(pages)) { errs.push(...p._errs); await p.context().close(); }
  // the same scene from a fresh page: the pixels must be identical
  for (const sc of scenes.filter(s => s.same)) { const c2 = await b.newContext({ ...DEVICES[sc.dev], reducedMotion: 'reduce' }), q = await c2.newPage();
    await q.goto(url + '#/globe3d/' + sc.t); await settle(q, sc.t); out[sc.id].againDom = await capture(q, sc, null, path.join(OUT, sc.id + '-again')); await c2.close(); out[sc.id].again = path.join(OUT, sc.id + '-again'); }
  await b.close(); srv.close();
  const res = analyze(OUT, out);
  for (const id of Object.keys(out)) if (res.scenes[id] && out[id].dom.stray && out[id].dom.stray.length) res.scenes[id].stray = out[id].dom.stray;
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(res, null, 1));
  return report(res, errs);
}
// the ratchet: a metric may not get worse than its baseline by more than its tolerance; drift and sameness are reported, and drift is blessed
// on purpose. Higher is better for every metric listed here except cover and density (lower), and overlaps and off (must be 0)
export const TOL = { cover: 0.01, share: 0.01, legible: 0.03, minFont: 0, vivid: 0.5, contrast: 0.2, sharp: 0.05, density: 0.6, clip: 0.005, score: 0.5 };
const LOWER = new Set(['cover', 'density', 'clip']);
function report(res, errs) {
  const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : { scenes: {} }, worse = [], rows = [];
  for (const [id, m] of Object.entries(res.scenes)) { const b0 = base.scenes[id];
    if (m.overlaps || m.off) worse.push(`${id}: ${m.overlaps} names lie on others, ${m.off} run off the screen`);
    if (m.stray && m.stray.length) worse.push(`${id}: ${m.stray.length} names of a layer that is off still stand (${m.stray.slice(0, 3).join(', ')}…)`);
    if (m.same === false) worse.push(`${id}: drawn twice from fresh pages, they differ (${m.sameWhy})`);
    if (b0) for (const k of Object.keys(TOL)) { if (b0[k] == null || m[k] == null) continue; const d = LOWER.has(k) ? b0[k] - m[k] : m[k] - b0[k]; if (d < -TOL[k]) worse.push(`${id}: ${k} ${b0[k]} → ${m[k]}`); }
    rows.push([id, m.score, m.names, m.density, m.cover, m.share, m.legible, m.minFont, m.vivid, m.contrast, m.sharp, m.drift == null ? '' : m.drift, m.same == null ? '' : m.same ? 'yes' : 'NO']); }
  console.log(['scene', 'score', 'names', 'dens', 'cover', 'share', 'legib', 'font', 'vivid', 'contr', 'sharp', 'drift', 'same'].map((x, i) => i ? x.padStart(6) : x.padEnd(15)).join(''));
  for (const r of rows) console.log(r.map((x, i) => i ? String(x).padStart(6) : x.padEnd(15)).join(''));
  console.log(`look score ${res.score} (baseline ${base.score ?? 'none'})` + (errs.length ? `; page errors: ${errs.slice(0, 2).join(' | ')}` : ''));
  fs.appendFileSync(path.join(ROOT, 'tools/look/history.jsonl'), JSON.stringify({ at: new Date().toISOString(), score: res.score, scenes: Object.fromEntries(Object.entries(res.scenes).map(([k, v]) => [k, v.score])) }) + '\n');
  if (worse.length) { console.log('WORSE THAN THE BASELINE:\n  ' + worse.join('\n  ')); }
  if ((UPDATE && !worse.length) || BLESS) { const keep = { score: res.score, scenes: ONLY.length ? { ...base.scenes } : {} };   // (a run of some scenes changes only theirs)
    for (const [id, m] of Object.entries(res.scenes)) { const { same, sameWhy, drift, ...rest } = m; keep.scenes[id] = rest; }
    if (ONLY.length) { const v = Object.values(keep.scenes); keep.score = +(v.reduce((a, m) => a + m.score, 0) / v.length).toFixed(2); }
    fs.writeFileSync(BASE, JSON.stringify(keep, null, 1)); console.log(BLESS ? 'Blessed: the baseline is now this look.' : 'Baseline updated.'); }
  else if (UPDATE) console.log('Not updated: something got worse (bless it on purpose with --bless after looking at the pictures).');
  return worse.length ? 1 : 0;
}
// (--again: the pictures and page boxes of the last run in this folder, measured again)
function again() { const man = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')), res = analyze(OUT, man.scenes);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(res, null, 1));
  return report(res, []); }
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) (process.argv.includes('--again') ? Promise.resolve().then(again) : main()).then(c => process.exit(c), e => { console.error(e); process.exit(2); });
