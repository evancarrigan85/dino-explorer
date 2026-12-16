// THE HILL CLIMB (Evan, 15 Dec 2026: “Likewise a hill climb”): the living globe's presentation settings, tuned against the look eval. Only how
// things are shown may move (the sky's haze, the waterlines, the relief's shading, the land's colour grade, when lesser names appear); never the
// data, never what a colour means. Coordinate ascent: each setting a step up and a step down, kept only if the look score rises by more than
// MIN and nothing gets worse than the baseline (names on names, names off the screen, any ratcheted measure); every step is written to
// tools/look/climb.jsonl. It ends by printing the best settings: they go into the code by hand, then the checks run and the look eval blesses
// the new look after the pictures have been looked at (~/.cache/before-us/look/climb). The score is a guide, not taste: no setting leaves its range.
// Usage: node tools/look/climb.mjs [--passes 2] [--scenes id,id] [--dist app/dist]
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module';
import { SCENES, TOL, serve, openPages, shoot, analyze } from './look.mjs';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
// each setting: [lowest, highest, step]; its starting value is the code's own (tune() returns them)
// (ranges kept to what a person would still call this look: the colours no more than a little stronger than the film curve gives them, the
// exposure within about a tenth, the relief between flat and embossed; the score cannot take a setting past them)
// (the sky's glow and haze, atmo and rim, and the waterlines' ink, wl, are settings too, but the eval measures none of them, they lie at the rim
// or on the sea, so they are left to the eye: tune() takes them for trying by hand)
export const KNOBS = { relief: [1.8, 3.4, 0.4], sat: [0.76, 1.06, 0.06], expo: [0.9, 1.12, 0.04], nameR: [200, 320, 30] };
const FAST = (arg('--scenes') || 'd-today,d-66,d-150,d-300,p-today,p-150').split(','), PASSES = +(arg('--passes') || 2), MIN = 0.2, DIST = arg('--dist') || 'app/dist';
const LOWER = new Set(['cover', 'density', 'clip']), LOG = path.join(ROOT, 'tools/look/climb.jsonl'), DIR = path.join(os.homedir(), '.cache/before-us/look/climb');
fs.mkdirSync(DIR, { recursive: true });
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/look/baseline.json'), 'utf8'));
const worse = res => { const w = []; for (const [id, m] of Object.entries(res.scenes)) { const b0 = base.scenes[id]; if (m.overlaps || m.off) w.push(id + ': names collide');
  if (b0) for (const k of Object.keys(TOL)) if (k !== 'score' && b0[k] != null && m[k] != null && (LOWER.has(k) ? b0[k] - m[k] : m[k] - b0[k]) < -TOL[k]) w.push(`${id}: ${k}`); } return w; };
const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/${DIST}/`, b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const scenes = SCENES.filter(s => FAST.includes(s.id)), pages = await openPages(b, url, [...new Set(scenes.map(s => s.dev))], scenes[0].t);
let cur = await Object.values(pages)[0].evaluate(() => window.__globe3d.tune({}));
const score = async k => { const res = analyze(DIR, await shoot(pages, scenes, DIR, k)); return { s: res.score, w: worse(res), res }; };
let best = await score(cur); fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), start: cur, score: best.s, worse: best.w }) + '\n');
console.log('start', JSON.stringify(cur), best.s, best.w.length ? 'WORSE: ' + best.w.join('; ') : '');
for (let pass = 0; pass < PASSES; pass++) { let moved = false;
  for (const [k, [lo, hi, st]] of Object.entries(KNOBS)) for (const dir of [1, -1]) {
    const v = +(cur[k] + dir * st).toFixed(4); if (v < lo - 1e-9 || v > hi + 1e-9) continue;
    const tryK = { ...cur, [k]: v }, r = await score(tryK), keep = r.s > best.s + MIN && !r.w.length;
    fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), k, v, score: r.s, keep, worse: r.w }) + '\n');
    console.log(`${keep ? 'keep' : '    '} ${k}=${v} ${r.s}${r.w.length ? ' (worse: ' + r.w.slice(0, 3).join('; ') + ')' : ''}`);
    if (keep) { cur = tryK; best = r; moved = true; break; } }
  if (!moved) break; }
await Object.values(pages)[0].evaluate(k => window.__globe3d.tune(k), cur);
console.log('best', JSON.stringify(cur), 'score', best.s, '(write these into the code, run the checks, look at the pictures, then node tools/look/look.mjs --bless)');
await b.close(); srv.close();
