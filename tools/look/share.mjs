// THE READY-TO-SHARE EVAL (Evan, 16 Dec 2026: “get it ready to share with people. The bar: a clear purpose, polish, elegance, insight and good
// taste throughout … scoring those five as a new person opening the site cold on a phone and a laptop, with a screenshot of each screen”).
// The look eval measures the globe's picture; the geography eval what it draws; this one walks a FIRST VISIT, cold (a fresh browser, nothing
// remembered), as a stranger would: the front door, the landing, moving through time, tapping a place, “Take me to…”, a painting, Life and an
// animal's card, a “?”, the Layers, Beneath the ground, How sure are we?, the classic view and the periods page. Every screen is photographed
// and measured; then a JUDGE scores each screen against a fixed rubric (tools/look/share-rubric.md), and the two are combined into five scores
// (purpose, polish, elegance, insight, taste) per device and one out of 100.
//   The measures are plain functions of the page and its pixels: page errors and failed requests, sideways overflow, tap targets too small for a
// finger, type too small to read, text that does not stand out from its ground (WCAG's 4.5, from the screenshot), words on screen, whether the
// first screen says plainly what this is, jargon, emoji standing in for icons, panels lying on each other, how much of the screen they cover.
//   The judge: there is no model key in the cloud sessions, so the judge is the session (or person) that runs the eval. A run writes
// judge-todo.json in its folder (each screen's picture, its fingerprint, its measures); the judge writes judge.json beside it ({ "<device>/<screen>":
// { hash, purpose, polish, elegance, insight, taste (1–10), why } }) and `--again` scores the run with it. A judgment is kept only while its
// picture's fingerprint (a 256-bit difference hash) stays within 12 bits of the one judged: a screen that changed must be judged again. The
// blessed judgments live in share-baseline.json, so a screen that has not changed keeps its score from run to run.
// Usage: node tools/look/share.mjs [--dist <the app's build to serve as atlas/: default atlas (the live site's), e.g. app/dist>] [--only phone|laptop] [--tag name]
//        [--again (score the last run's pictures again, with its judge.json)] [--update | --bless] [--dsf 1|2] [--json out.json]
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os'; import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const DIST = (arg('--dist') || '').replace(/^\/+|\/+$/g, ''), ONLY = arg('--only'), UPDATE = process.argv.includes('--update'), BLESS = process.argv.includes('--bless');
const DSF = +(arg('--dsf') || 2);
const OUT = path.join(os.homedir(), '.cache/before-us/look', new Date().toISOString().slice(0, 10) + '-share' + (arg('--tag') ? '-' + arg('--tag') : ''));
const BASE = path.join(ROOT, 'tools/look/share-baseline.json'), HIST = path.join(ROOT, 'tools/look/share-history.jsonl');
export const DIMS = ['purpose', 'polish', 'elegance', 'insight', 'taste'];
// a phone held upright and a laptop; both at twice the pixels (the pictures are for people to look at); motion reduced, so the slow turn of the
// first visit does not make every picture different (the movement itself is not judged here: a picture cannot show it)
export const DEVICES = {
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1440, height: 900 } },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain' };
// (the site as it is served: the repo root, with /atlas/ taken from --dist when it is given, e.g. app/dist for a build not yet published)
const APP = path.join(ROOT, DIST || 'atlas');
export const serve = () => new Promise(res => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), base = u.startsWith('/atlas/') ? APP : ROOT;
  let f = path.join(base, base === APP ? u.slice('/atlas'.length) : u); if (f.endsWith('/')) f += 'index.html';
  else if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { r.writeHead(301, { Location: q.url.split('?')[0] + '/' }); return r.end(); }
  if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => res(s)); });

// (in the page) what a stranger's eye meets on this screen
const measure = () => {
  const vw = innerWidth, vh = innerHeight;
  const shown = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.1) return false; } return true; };
  const inView = r => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh;
  const rgb = c => { const v = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  // (seen, not covered: what lies at the middle of its box is it, inside it, around it, or the globe under a name that lets taps through; a word
  // under a welcome's veil, under the top plate of a pile or under the Layers panel is not seen)
  const onTop = (r, e) => { const h = document.elementFromPoint(Math.min(vw - 1, Math.max(0, (r.left + r.right) / 2)), Math.min(vh - 1, Math.max(0, (r.top + r.bottom) / 2)));
    return !h || h === e || e.contains(h) || h.contains(e) || h.tagName === 'CANVAS'; };
  // the words: every text node in view, with the tight box of its letters, its colour and size
  const texts = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), rg = document.createRange(), seen = new Set();
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const tx = n.textContent.replace(/\s+/g, ' ').trim(); if (!tx) continue; const e = n.parentElement;
    if (!e || /^(SCRIPT|STYLE|NOSCRIPT|TITLE|OPTION)$/.test(e.tagName) || !shown(e)) continue;
    rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (!inView(r) || !onTop(r, e)) continue; const s = getComputedStyle(e);
    texts.push({ text: tx.slice(0, 120), words: tx.split(' ').filter(w => /[A-Za-z0-9]/.test(w)).length, box: [r.left, r.top, r.right, r.bottom], color: rgb(s.color),
      size: parseFloat(s.fontSize), weight: +s.fontWeight || 400, family: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), el: e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '') }); seen.add(e); }
  // what a finger can press: its box (an inline link inside a sentence is excused, as WCAG excuses it)
  const targets = [];
  for (const e of document.querySelectorAll('a[href], button, input, select, textarea, [role=button], [role=slider], [role=option], [role=tab], [tabindex]:not([tabindex="-1"])')) {
    if (!shown(e)) continue; const r = e.getBoundingClientRect(); if (!inView(r) || !onTop(r, e)) continue; const s = getComputedStyle(e);
    if (e.tagName === 'A' && s.display === 'inline' && e.parentElement && /^(P|LI|SPAN|DD|TD)$/.test(e.parentElement.tagName) && e.parentElement.textContent.trim().length > e.textContent.trim().length + 12) continue;
    if (e.closest('[role=slider]') && e.getAttribute('role') !== 'slider') continue;
    targets.push({ mark: !!e.closest('.g3-marks, .g3-mk'), w: Math.round(r.width), h: Math.round(r.height), name: (e.getAttribute('aria-label') || e.textContent || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 40), box: [r.left, r.top, r.right, r.bottom] }); }
  // the panels over the globe, and whether any lies on another
  // (a panel is what it paints: its own box if it has a ground, a border or a shadow, else the boxes of its words and painted parts, so a title
  // block as wide as the screen with words only at its left does not count as covering the globe, nor as lying on the buttons beside its words)
  const painted = e => { const s = getComputedStyle(e); return rgb(s.backgroundColor)[3] > 0.05 || s.backgroundImage !== 'none' || s.boxShadow !== 'none'
    || (parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderBottomWidth) > 0 && rgb(s.borderTopColor)[3] > 0.05) || /^(IMG|CANVAS|INPUT|svg)$/.test(e.tagName); };
  const ink = (e, out = []) => { if (!shown(e) || out.length > 400) return out; const r = e.getBoundingClientRect(); if (painted(e)) { out.push([r.left, r.top, r.right, r.bottom]); return out; }
    for (const n of e.childNodes) { if (n.nodeType === 3 && n.textContent.trim()) { rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width) out.push([q.left, q.top, q.right, q.bottom]); } else if (n.nodeType === 1) ink(n, out); }
    return out; };
  const vis4 = b => b[2] > 0 && b[3] > 0 && b[0] < vw && b[1] < vh;
  const panels = [...document.querySelectorAll('.g3-head > *, .g3-time, .g3-right > *, .g3-find, .g3-layers, .g3-sure, .g3-toast')].map(e => ({ el: e, cls: typeof e.className === 'string' ? e.className.split(' ')[0] : '', pop: /^g3-(find|layers|toast)$/.test(typeof e.className === 'string' ? e.className.split(' ')[0] : ''), rects: ink(e).filter(vis4) })).filter(p => p.rects.length);
  const hit = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 4 && h > 4; };
  // (two panels collide when both are seen and their painted parts meet; one inside the other is a part of it, and a panel wholly under a card
  // is not seen, so it collides with nothing)
  for (const P of panels) P.seen = P.rects.some(b => { const h = document.elementFromPoint(Math.min(vw - 1, Math.max(0, (b[0] + b[2]) / 2)), Math.min(vh - 1, Math.max(0, (b[1] + b[3]) / 2))); return h && P.el.contains(h); });
  let overlaps = 0; const ov = [];
  for (let i = 0; i < panels.length; i++) for (let j = i + 1; j < panels.length; j++) { const A = panels[i], B = panels[j]; if (A.pop || B.pop || !A.seen || !B.seen || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    if (A.rects.some(a => B.rects.some(b => hit(a, b)))) { overlaps++; ov.push(A.cls + ' × ' + B.cls); } }
  // how much of the screen the panels cover (an 8 px grid)
  let cov = 0, tot = 0; for (let y = 4; y < vh; y += 8) for (let x = 4; x < vw; x += 8) { tot++; if (panels.some(p => p.rects.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]))) cov++; }
  const imgs = [...document.querySelectorAll('img')].filter(i => shown(i) && inView(i.getBoundingClientRect()));
  const heading = [...document.querySelectorAll('h1, h2, [role=dialog][aria-label], .g3-kicker, header')].some(e => shown(e) && inView(e.getBoundingClientRect()));
  const g = window.__globe3d;
  return { url: location.pathname + location.hash, title: document.title, w: vw, h: vh, texts, targets, panels: panels.length, overlaps, ov, cover: tot ? cov / tot : 0,
    overflow: document.documentElement.scrollWidth > vw + 1, broken: imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src.split('/').pop()), imgs: imgs.length, heading,
    t: g && g.t ? g.t() : null };
};

const STEPS = ['landing', 'time-drag', 'time', 'place', 'find', 'find-go', 'painting-card', 'painting', 'life', 'animal', 'how', 'layers', 'inside', 'sure', 'sure-found', 'classic', 'periods'];
// what each screen is, for the judge and the report
export const WHAT = {
  landing: 'the first screen, as it settles after the front door', 'time-drag': 'dragging the timeline’s handle (the bubble that names the moment)', time: 'let go in the Jurassic',
  place: 'a tap on the middle of the globe (the place card)', find: '“Take me to…” with “Triceratops” typed', 'find-go': 'the result chosen: Triceratops',
  'painting-card': '“Take me to…” the Kem Kem painting: its card on the globe', painting: 'stepping into the painting', life: 'the “Life” list of the moment', animal: 'the first animal of the list, its card',
  how: 'the first “?” (how this is made)', layers: 'the Layers panel', inside: 'Beneath the ground: the Earth cut open', sure: '“How sure are we?” opened', 'sure-found': '“How sure are we?” at its last stop (only what was found)',
  classic: 'the classic view (the older atlas page)', periods: 'the periods page (one painting per period)',
};

async function walk(b, url, dev) {
  const ctx = await b.newContext({ ...DEVICES[dev], deviceScaleFactor: DSF, reducedMotion: 'reduce' }), p = await ctx.newPage(), phone = !!DEVICES[dev].isMobile;
  const shots = {}; let cur = 'landing'; const errs = {}, fails = {};
  const note = (bag, s) => { (bag[cur] = bag[cur] || []).push(s.slice(0, 200)); };
  p.on('pageerror', e => note(errs, e.message)); p.on('console', m => { if (m.type() === 'error') note(errs, m.text()); });
  p.on('requestfailed', q => { const u = q.url(); if (!/^data:|^blob:/.test(u)) note(fails, (q.failure()?.errorText || 'failed') + ' ' + u.replace(url, '')); });
  p.on('response', r => { if (r.status() >= 400) note(fails, r.status() + ' ' + r.url().replace(url, '')); });
  const ready = async () => { await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 300000 }); await p.evaluate(() => window.__globe3d.bench && window.__globe3d.bench(2)); await p.waitForTimeout(500); };
  const vis = sel => p.locator(sel).filter({ visible: true }).first();
  const press = async (sel) => { const l = vis(sel); await l.waitFor({ state: 'visible', timeout: 8000 }); await l.click({ timeout: 8000 }); };
  const shot = async (id, extra = {}) => { cur = id; await p.waitForTimeout(350); const m = await p.evaluate(measure); const file = path.join(OUT, dev + '-' + id + '.png');
    await p.screenshot({ path: file }); shots[id] = { ...m, ...extra, file, errors: [], failed: [] }; process.stderr.write(`${dev} ${id}\n`); };
  const miss = (id, why) => { shots[id] = { missing: String(why).split('\n')[0].slice(0, 160) }; process.stderr.write(`${dev} ${id} MISSING: ${shots[id].missing}\n`); };
  const step = async (id, fn) => { cur = id; try { await fn(); } catch (e) { if (!shots[id]) miss(id, e.message); } };
  const closeCards = () => p.evaluate(() => document.querySelectorAll('.g3-right .x, .g3-sure-head .x').forEach(x => x.click()));
  const t0 = Date.now(); let readyMs = null;
  await step('landing', async () => { await p.goto(url); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 300000 }); readyMs = Date.now() - t0;
    await p.waitForTimeout(1500); await ready(); await shot('landing', { readyMs }); });
  // time: the handle grabbed and moved to the Jurassic, photographed while held (the bubble) and after letting go
  await step('time-drag', async () => { const knob = await vis('.ts-knob').boundingBox(), seg = await p.locator('.ts-seg[data-name="Jurassic"]').first().boundingBox().catch(() => null);
    const bar = await vis('.ts-bar').boundingBox(); const tx = seg ? seg.x + seg.width / 2 : bar.x + bar.width * 0.45, y = knob.y + knob.height / 2;
    await p.mouse.move(knob.x + knob.width / 2, y); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(knob.x + knob.width / 2 + (tx - knob.x - knob.width / 2) * i / 12, y); await p.waitForTimeout(40); }
    await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(400);   // (the quick moment under the held hand, drawn: else the picture is whatever the timing caught)
    await shot('time-drag'); await p.mouse.up(); });
  await step('time', async () => { await p.mouse.up().catch(() => {}); await p.waitForTimeout(800); await ready(); await shot('time'); });
  // a tap on the middle of the Earth
  // a tap on the land nearest the middle of the Earth (well inside its coast), where a stranger's finger goes
  await step('place', async () => { const at = await p.evaluate(() => { const g = window.__globe3d, cv = document.querySelector('canvas.g3-canvas'), c = cv.getBoundingClientRect(), l = g.light(), d = cv.height / c.height;
      const cx = (l.box[0] + l.box[2]) / 2, cy = (l.box[1] + l.box[3]) / 2, m = g.landMask(), mw = Math.ceil(cv.width / 4), mh = Math.ceil(cv.height / 4); let best = null, bd = 1e9;
      const L = (x, y) => x >= 0 && y >= 0 && x < mw && y < mh && m[y * mw + x] === 'l';
      for (let y = 3; y < mh - 3; y++) for (let x = 3; x < mw - 3; x++) { if (!L(x, y)) continue; const dd = (x * 4 - cx) ** 2 + (y * 4 - cy) ** 2; if (dd >= bd) continue;
        let all = true; for (let j = -3; j <= 3 && all; j++) for (let i = -3; i <= 3; i++) if (!L(x + i, y + j)) { all = false; break; } if (all) { bd = dd; best = [x * 4, y * 4]; } }
      const [px, py] = best || [cx, cy]; return [c.left + px / d, c.top + c.height - py / d]; });
    if (phone) await p.touchscreen.tap(at[0], at[1]); else await p.mouse.click(at[0], at[1]);
    await p.waitForSelector('.g3-info', { timeout: 15000 }); await ready(); await shot('place'); await closeCards(); });
  // “Take me to…”: Triceratops
  await step('find', async () => { await press('.g3-findbtn'); await p.waitForSelector('.g3-find input', { timeout: 8000 }); await p.fill('.g3-find input', 'Triceratops'); await p.waitForTimeout(500); await shot('find'); });
  await step('find-go', async () => { await p.keyboard.press('Enter'); await p.waitForTimeout(1500); await ready(); await p.waitForTimeout(1200); await ready(); await shot('find-go'); await closeCards(); });
  // a painting: “Take me to…” the Kem Kem, its card, then step into it
  await step('painting-card', async () => { await press('.g3-findbtn'); await p.fill('.g3-find input', 'Kem Kem'); await p.waitForTimeout(400); await p.keyboard.press('Enter'); await p.waitForTimeout(1500); await ready();
    await p.waitForTimeout(1200); await ready(); await shot('painting-card'); });
  await step('painting', async () => { const go = vis('.g3-right a.go'); await go.waitFor({ state: 'visible', timeout: 8000 }); await go.click();
    await p.waitForFunction(() => location.hash.startsWith('#/site'), null, { timeout: 60000 }); await p.waitForSelector('.site', { timeout: 30000 }); await p.waitForTimeout(3500); await shot('painting');
    await p.goBack(); await p.waitForTimeout(1500); if (!(await p.evaluate(() => !!window.__globe3d))) { await p.goto(url + 'atlas/#/globe3d/0'); } await ready(); });
  // Life, and the first animal on its list
  await step('life', async () => { await closeCards(); await press('.g3-lifebtn'); await p.waitForSelector('.g3-info', { timeout: 15000 }); await ready(); await shot('life'); });
  await step('animal', async () => { const it = vis('.g3-info.lf li button, .g3-info.lf li, .g3-info.lf button.lf-it'); await it.click({ timeout: 8000 }); await p.waitForTimeout(1200); await ready(); await shot('animal'); await closeCards(); });
  // a “?”: how this is made
  await step('how', async () => { await press('.g3-q'); await p.waitForTimeout(600); await shot('how'); await closeCards(); });
  await step('layers', async () => { await closeCards(); await press('.g3-laybtn'); await p.waitForTimeout(500); await shot('layers'); });
  await step('inside', async () => { const bt = p.locator('.g3-layer button[aria-label="Beneath the ground"]'); if (!(await bt.count())) { await p.keyboard.press('Escape'); throw new Error('no “Beneath the ground” layer in this build'); }
    await bt.first().click(); await p.keyboard.press('Escape'); await p.waitForTimeout(800); await ready(); await shot('inside');
    await closeCards(); if (await p.locator('.g3-layer button[aria-label="Beneath the ground"][aria-pressed="true"]').count()) { await press('.g3-laybtn'); await bt.first().click(); await p.keyboard.press('Escape'); } await ready(); });
  await step('sure', async () => { await p.keyboard.press('Escape'); await closeCards(); await press('.g3-surebtn'); await p.waitForTimeout(800); await ready(); await shot('sure'); });
  await step('sure-found', async () => { await vis('.g3-sure-stops button:nth-child(3)').click(); await p.waitForTimeout(1500); await ready(); await shot('sure-found'); await closeCards(); });
  // the other views: the classic page and the periods page, each as a first visit would find it (its link where one is shown)
  await step('classic', async () => { const a = vis('a[href*="dino-explorer.html"]'); if (await a.count()) await a.click({ timeout: 8000 }); else await p.goto(url + 'dino-explorer.html');
    await p.waitForLoadState('load', { timeout: 120000 }); await p.waitForTimeout(9000); await shot('classic'); });
  await step('periods', async () => { await p.goto(url + 'periods/'); await p.waitForLoadState('load', { timeout: 120000 }); await p.waitForTimeout(3000); await shot('periods'); });
  for (const [id, s] of Object.entries(shots)) if (!s.missing) { s.errors = errs[id] || []; s.failed = fails[id] || []; }
  await ctx.close();
  return { shots, readyMs, secs: Math.round((Date.now() - t0) / 1000) };
}

// ── the measures, as five scores out of 100 a device (see share-rubric.md › The measures)
const JARGON = /\b(Ma|MYA|Myr|Gyr|PaleoDEMs?|paleomagnet\w*|palaeomagnet\w*|plate carr[ée]e|lithospher\w*|asthenospher\w*|bathymetr\w*|geoid|APWP|orogen\w*|LLSVPs?|isostas\w*|PREM|V95|CIELAB|WebGL|texel\w*|shader\w*|percentile\w*)\b/g;
const PURPOSE = s => s.split(/(?<=[.!?:])\s+/).some(x => { const w = x.split(/\s+/).filter(Boolean); return w.length >= 6 && /\b(earth|world|life|globe|atlas|history|planet)\b/i.test(x) && /\b(million|billion|years|ago|before|history|evidence|where|lived|changed|how we know)\b/i.test(x); });
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu;   // (emoji drawn as pictures; ▶ and ↗ as plain symbols are type)
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const lerpPen = (v, good, bad, pts) => v <= good ? 0 : v >= bad ? pts : pts * (v - good) / (bad - good);
export function measured(dev, shots, ana) {
  const S = Object.entries(shots).filter(([, s]) => !s.missing), globe = S.filter(([id]) => !/classic|periods|painting$/.test(id)), land = shots.landing && !shots.landing.missing ? shots.landing : null;
  const phone = dev === 'phone', notes = [];
  const words = s => s.texts.reduce((a, t) => a + t.words, 0), allText = s => s.texts.map(t => t.text).join(' ');
  // purpose: the first screen says plainly what this is; not too few words nor too many; every screen says where you are
  const said = land ? land.texts.some(t => PURPOSE(t.text)) : false, lw = land ? words(land) : 0;   // (each piece of text on its own: the words of the whole screen run together are no sentence)
  const purpose = clamp((said ? 50 : 0) + (land ? 25 - lerpPen(Math.abs(lw - 50), 40, 120, 25) : 0) + 25 * (S.filter(([, s]) => s.heading).length / Math.max(1, S.length)));
  if (!said) notes.push('purpose: the first screen has no plain sentence saying what this is');
  // polish
  const errs = S.reduce((a, [, s]) => a + s.errors.length, 0), fails = S.reduce((a, [, s]) => a + s.failed.length, 0), over = S.filter(([, s]) => s.overflow).length;
  const T = S.flatMap(([, s]) => s.targets), tiny = T.filter(t => t.w < 24 || t.h < 24).length, small = T.filter(t => t.w < 44 || t.h < 44).length;
  const X = S.flatMap(([, s]) => s.texts), smallType = X.filter(t => t.size < 12).length, broken = S.reduce((a, [, s]) => a + s.broken.length, 0), missing = Object.values(shots).filter(s => s.missing).length;
  const ovl = S.reduce((a, [, s]) => a + s.overlaps, 0), readyS = land && land.readyMs ? land.readyMs / 1000 : 0;
  const polish = clamp(100 - Math.min(45, 15 * errs) - Math.min(20, 5 * fails) - 10 * over - Math.min(20, 10 * broken) - Math.min(30, 6 * missing) - Math.min(20, 5 * ovl)
    - (phone ? 30 * tiny / Math.max(1, T.length) + 15 * small / Math.max(1, T.length) : 20 * tiny / Math.max(1, T.length)) - 20 * smallType / Math.max(1, X.length) - lerpPen(readyS, 30, 90, 10));
  if (errs) notes.push(`polish: ${errs} page errors`); if (fails) notes.push(`polish: ${fails} failed requests`); if (missing) notes.push(`polish: ${missing} screens a newcomer could not reach`);
  if (ovl) notes.push(`polish: ${ovl} panels lie on others`); if (over) notes.push(`polish: ${over} screens scroll sideways`);
  // elegance: few words over the globe, panels covering little of it, few controls on the first screen, few sizes of type
  const gw = globe.length ? globe.reduce((a, [, s]) => a + words(s), 0) / globe.length : 0, gc = globe.length ? globe.reduce((a, [, s]) => a + s.cover, 0) / globe.length : 0;
  const lc = land ? land.targets.filter(t => !t.mark).length : 0;   // (the controls; the pins on the globe are its content)
  const perSizes = S.length ? S.reduce((a, [, s]) => a + new Set(s.texts.map(t => Math.round(t.size))).size, 0) / S.length : 0;
  const elegance = clamp(100 - lerpPen(gw, 70, 260, 30) - lerpPen(gc, phone ? 0.35 : 0.25, phone ? 0.8 : 0.6, 30) - lerpPen(lc, phone ? 14 : 18, phone ? 34 : 44, 25) - lerpPen(perSizes, 6, 12, 15));
  notes.push(`elegance: ${gw.toFixed(0)} words and ${(100 * gc).toFixed(0)}% of the screen under panels on a globe screen (mean); ${lc} controls on the first screen; ${perSizes.toFixed(1)} sizes of type a screen`);
  // insight: screens that say how we know (a paper, a source, “how we know”, “how sure”), cards with measured numbers, the first screen saying when you are
  const HOW = /how (do )?we know|how sure|et al\.?|\bpapers?\b|\bsources?\b|\bfound\b|\bmeasured\b|\bfossils?\b/i, NUM = /\d[\d,.]*\s?(km|million|billion|°|m\b|metres|years|cm|%)/i;
  const cards = S.filter(([id]) => /place|find-go|animal|painting-card|inside|how|sure/.test(id));
  const insight = clamp(50 * S.filter(([, s]) => HOW.test(allText(s))).length / Math.max(1, S.length) + 25 * cards.filter(([, s]) => NUM.test(allText(s))).length / Math.max(1, cards.length)
    + (land && /(today|million years|years ago|\bnow\b)/i.test(allText(land)) ? 25 : 0));
  // taste: text that stands out from its ground (from the pictures), no jargon unexplained, no emoji standing in for icons
  const cr = Object.keys(shots).filter(id => ana[id] && ana[id].n), good = cr.reduce((a, id) => a + ana[id].good, 0), nCr = cr.reduce((a, id) => a + ana[id].n, 0);
  const jar = new Set(), emo = S.reduce((a, [, s]) => a + (allText(s).match(EMOJI) || []).length, 0);
  for (const [, s] of S) for (const m of allText(s).matchAll(JARGON)) jar.add(m[0]);
  const taste = clamp(60 * (nCr ? good / nCr : 1) + 40 - Math.min(25, 5 * jar.size) - Math.min(15, 3 * emo));
  if (nCr) notes.push(`taste: ${(100 * good / nCr).toFixed(0)}% of ${nCr} pieces of text stand out from their ground (4.5:1, 3:1 if large)`);
  if (jar.size) notes.push(`taste: jargon shown: ${[...jar].join(', ')}`); if (emo) notes.push(`taste: ${emo} emoji in the text`);
  const r = v => Math.round(v * 10) / 10;
  return { purpose: r(purpose), polish: r(polish), elegance: r(elegance), insight: r(insight), taste: r(taste), notes,
    facts: { readyS: r(readyS), errs, fails, missing, overlaps: ovl, overflow: over, targets: T.length, tiny, small, text: X.length, smallType, landingWords: lw, purposeSaid: said, controls: lc, jargon: [...jar], emoji: emo, contrastGood: nCr ? r(100 * good / nCr) : null } };
}

// the judge's scores: a judgment counts only while the picture still matches the one judged (difference hash within 12 of 256 bits)
const ham = (a, b) => { if (!a || !b || a.length !== b.length) return 999; let d = 0; for (let i = 0; i < a.length; i += 2) { let x = parseInt(a.slice(i, i + 2), 16) ^ parseInt(b.slice(i, i + 2), 16); while (x) { d += x & 1; x >>= 1; } } return d; };
const NEAR = 12;
function judgments(run, base) {
  const fresh = fs.existsSync(path.join(OUT, 'judge.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'judge.json'), 'utf8')) : {}, old = (base && base.judge) || {}, out = {}, todo = [], stale = [];
  for (const dev of Object.keys(run)) for (const [id, s] of Object.entries(run[dev].shots)) { if (s.missing) continue; const k = dev + '/' + id, h = run[dev].ana[id]?.hash;
    const j = [fresh[k], old[k]].find(x => x && ham(x.hash, h) <= NEAR); if (j) out[k] = { ...j, hash: j.hash };
    else { if (fresh[k] || old[k]) stale.push(k); todo.push({ key: k, what: WHAT[id], file: s.file, hash: h, measures: { words: s.texts.reduce((a, t) => a + t.words, 0), cover: +s.cover.toFixed(2), errors: s.errors.length, failed: s.failed.length } }); } }
  return { out, todo, stale };
}
function score(run, base) {
  const J = judgments(run, base), res = { devices: {}, judge: J.out, todo: J.todo.length, stale: J.stale };
  for (const dev of Object.keys(run)) { const m = measured(dev, run[dev].shots, run[dev].ana), d = { measured: m, judged: {}, dims: {} };
    for (const k of DIMS) { const js = Object.entries(J.out).filter(([key]) => key.startsWith(dev + '/')).map(([, j]) => j[k]).filter(v => typeof v === 'number');
      const jv = js.length ? (js.reduce((a, v) => a + v, 0) / js.length - 1) / 9 * 100 : null; d.judged[k] = jv == null ? null : Math.round(jv * 10) / 10;
      d.dims[k] = Math.round((jv == null ? m[k] : 0.6 * jv + 0.4 * m[k]) * 10) / 10; }
    d.score = Math.round(DIMS.reduce((a, k) => a + d.dims[k], 0) / DIMS.length * 10) / 10; d.complete = !J.todo.some(t => t.key.startsWith(dev + '/')); res.devices[dev] = d; }
  const ds = Object.values(res.devices); res.score = Math.round(ds.reduce((a, d) => a + d.score, 0) / ds.length * 10) / 10; res.complete = !J.todo.length;
  fs.writeFileSync(path.join(OUT, 'judge-todo.json'), JSON.stringify({ rubric: 'tools/look/share-rubric.md', what: 'score each screen 1–10 on purpose, polish, elegance, insight and taste, as a stranger would, with one line of why; write judge.json beside this file as { "<device>/<screen>": { "hash", "purpose", "polish", "elegance", "insight", "taste", "why" } }, then run share.mjs --again', screens: J.todo }, null, 1));
  return res;
}
function analyze(run) {   // the pictures: fingerprints, text contrast, contact sheets (share_analyze.py)
  const man = path.join(OUT, 'manifest.json'); fs.writeFileSync(man, JSON.stringify({ out: OUT, dsf: DSF, devices: Object.fromEntries(Object.entries(run).map(([d, r]) => [d, Object.fromEntries(Object.entries(r.shots).map(([id, s]) => [id, s.missing ? { missing: s.missing } : { file: s.file, texts: s.texts, what: WHAT[id] }]))])) }));
  const a = JSON.parse(execFileSync('python3', ['-I', path.join(ROOT, 'tools/look/share_analyze.py'), man], { maxBuffer: 1 << 28 }).toString());
  for (const d of Object.keys(run)) run[d].ana = a[d] || {};
  return run;
}
function report(res, run) {
  const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null, worse = [];
  console.log('device   ' + DIMS.map(k => k.padStart(9)).join('') + '    score  (measured | judged)');
  for (const [dev, d] of Object.entries(res.devices)) { console.log(dev.padEnd(9) + DIMS.map(k => String(d.dims[k]).padStart(9)).join('') + String(d.score).padStart(9) + '  (' + DIMS.map(k => d.measured[k]).join(' ') + ' | ' + DIMS.map(k => d.judged[k] ?? '–').join(' ') + ')' + (d.complete ? '' : '  NOT FULLY JUDGED'));
    for (const n of d.measured.notes) console.log('    ' + n);
    for (const [id, s] of Object.entries(run[dev].shots)) if (s.missing) console.log(`    ${id}: not reached (${s.missing})`); }
  console.log(`ready-to-share score ${res.score}` + (base ? ` (baseline ${base.score})` : '') + (res.complete ? '' : `; ${res.todo} screens wait for the judge (${OUT}/judge-todo.json)`) + (res.stale.length ? `; judged before but changed since: ${res.stale.join(', ')}` : ''));
  if (base) { for (const [dev, d] of Object.entries(res.devices)) { const b0 = base.devices?.[dev]; if (!b0) continue;
      for (const k of DIMS) if (b0.dims[k] != null && d.dims[k] < b0.dims[k] - 0.5) worse.push(`${dev} ${k} ${b0.dims[k]} → ${d.dims[k]}`);
      for (const [k, v] of Object.entries(d.measured.facts)) { const v0 = b0.facts?.[k]; if (typeof v === 'number' && typeof v0 === 'number' && ['errs', 'fails', 'missing', 'overlaps', 'overflow'].includes(k) && v > v0) worse.push(`${dev} ${k} ${v0} → ${v}`); } }
    if (worse.length) console.log('WORSE THAN THE BASELINE:\n  ' + worse.join('\n  ')); }
  fs.appendFileSync(HIST, JSON.stringify({ at: new Date().toISOString(), dist: DIST || '.', score: res.score, complete: res.complete, devices: Object.fromEntries(Object.entries(res.devices).map(([d, v]) => [d, { score: v.score, ...v.dims }])) }) + '\n');
  if ((UPDATE && !worse.length && res.complete) || BLESS) {
    const keep = { score: res.score, at: new Date().toISOString().slice(0, 10), dist: DIST || '.', devices: Object.fromEntries(Object.entries(res.devices).map(([d, v]) => [d, { score: v.score, dims: v.dims, judged: v.judged, measured: Object.fromEntries(DIMS.map(k => [k, v.measured[k]])), facts: v.measured.facts }])), judge: { ...(base?.judge || {}), ...res.judge } };
    fs.writeFileSync(BASE, JSON.stringify(keep, null, 1)); console.log(BLESS ? 'Blessed: the baseline is now this run.' : 'Baseline updated.'); }
  else if (UPDATE) console.log(res.complete ? 'Not updated: something got worse (bless it on purpose with --bless after looking at the pictures).' : 'Not updated: judge every screen first.');
  return worse.length ? 1 : 0;
}
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), run = {};
  for (const dev of Object.keys(DEVICES).filter(d => !ONLY || d === ONLY)) { const r = await walk(b, url, dev); run[dev] = r; process.stderr.write(`${dev}: ${r.secs} s\n`); }
  await b.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'run.json'), JSON.stringify(run));
  analyze(run); const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null, res = score(run, base);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(res, null, 1));
  return report(res, run);
}
function again() { const run = JSON.parse(fs.readFileSync(path.join(OUT, 'run.json'), 'utf8')); analyze(run);
  const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null, res = score(run, base);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(res, null, 1));
  return report(res, run); }
void crypto;
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) (process.argv.includes('--again') ? Promise.resolve().then(again) : main()).then(c => process.exit(c), e => { console.error(e); process.exit(2); });
