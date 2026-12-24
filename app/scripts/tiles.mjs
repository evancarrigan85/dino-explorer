// The small pictures of the animals (the rows under the globe and under a scene, a scene's “be this animal”): node app/scripts/tiles.mjs [id ...] [--all] [--check]
// Each is the animal's own solid body, painted by the app's own code on a page nobody is led to (src/creatures/Tiles.tsx) and kept as public/doors/beasts/<id>.webp, so a tile has its picture the moment it is seen (Evan, 24 Dec 2026:
// tiles stood blank for many seconds while each body was sculpted). Beside them, made.json keeps for each a hash of what the animal is drawn from: its sheet, the measures of its body, and that body roughly sculpted, so that a change
// in the sculpting itself counts too. Only those whose hash has changed are painted again (all of them with --all, or the ones named); --check paints nothing and fails if one is missing or out of date.
// It needs a build (app/dist, or CHECK_DIST) made after the change.
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(APP, 'public/doors/beasts'), LIST = path.join(OUT, 'made.json');
export const fileOf = k => k.replace(':', '-') + '.webp';
/** every tile there is (an animal's id, or a country and an animal: a family's tile) and the hash of what it is drawn from */
export async function wanted() { const { createServer } = await import('vite'), sv = await createServer({ root: APP, configFile: path.join(APP, 'vite.config.ts'), server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
  try { const get = f => sv.ssrLoadModule('/src/' + f), { BANDS } = await get('GlobeDoor.tsx'), { KIN, SITES } = await get('atlas.ts'), { castSheet, drawnAs } = await get('creatures/index.ts'), { BODIES, build } = await get('creatures/body/plans.ts'), { swimOf, buildSwim } = await get('creatures/body/swim.ts');
    const T = new Set([...BANDS.flatMap(b => b.beasts.map(q => q.id)), ...KIN.flatMap(f => [f.members[0].id, f.land + ':' + f.members[0].id]), ...SITES.flatMap(s => s.cast.flatMap(c => [c.body, drawnAs(c.name)?.id]))].filter(Boolean)), out = {}, known = new Map();
    for (const k of [...T].sort()) { const id = k.split(':').pop(), s = castSheet(id); if (!s) throw Error('no sheet for the tile ' + k); let h = known.get(id);
      if (!h) { const q = id in BODIES ? BODIES[id] : swimOf(s), m = q && (id in BODIES ? build(q, 4) : buildSwim(q, 4)), H = createHash('sha256').update(JSON.stringify([s, q])); if (m) { H.update(String(m.tri.length)); H.update(JSON.stringify(Array.from(m.pos, v => Math.round(v * 500)))); } known.set(id, h = H.digest('hex').slice(0, 12)); } out[k] = h; }
    return out; } finally { await sv.close(); } }
/** what is wrong with the pictures kept: one line for each that is missing, or drawn from what the animal no longer is */
export async function stale() { const W = await wanted(), made = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST)) : {}, bad = []; for (const [k, h] of Object.entries(W)) if (!fs.existsSync(path.join(OUT, fileOf(k)))) bad.push(k + ': no picture'); else if (made[k] !== h) bad.push(k + ': older than the animal');
  return { bad, of: Object.keys(W).length, W, made }; }

if (process.argv[1] === fileURLToPath(import.meta.url)) { const A = process.argv.slice(2), named = A.filter(a => !a.startsWith('--')), S = await stale();
  if (A.includes('--check')) { console.log(S.bad.length ? S.bad.join('\n') : S.of + ' tiles, each with its picture, none older than its animal'); process.exit(S.bad.length ? 1 : 0); }
  const todo = Object.keys(S.W).filter(k => A.includes('--all') || (named.length ? named.includes(k.split(':').pop()) : S.bad.some(b => b.startsWith(k + ': ')))); if (!todo.length) { console.log('nothing to paint: ' + S.of + ' tiles are up to date'); process.exit(0); }
  const DIST = process.env.CHECK_DIST || path.join(APP, 'dist'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' }, { chromium } = createRequire(import.meta.url)('playwright'); fs.mkdirSync(OUT, { recursive: true });
  const sv = http.createServer((q, r) => fs.readFile(path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || (q.url === '/' ? 'text/html' : 'application/octet-stream') }); r.end(d); })); await new Promise(r => sv.listen(0, r));
  const b = await chromium.launch(); let bytes = 0;
  // (twelve at a time: as many as stand on one screen, for one out of sight is not painted; and three such pages side by side)
  const lots = []; for (let i = 0; i < todo.length; i += 12) lots.push(todo.slice(i, i + 12));
  const lane = async () => { const p = await b.newPage({ viewport: { width: 1640, height: 680 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); for (let some = lots.shift(); some; some = lots.shift()) { await p.goto('about:blank'); await p.goto(`http://localhost:${sv.address().port}/#/tiles/${some.join(',')}`);
    await p.waitForFunction(n => document.querySelectorAll('[data-tile] canvas[data-drawn]').length === n, some.length, { timeout: 180000 }); await p.waitForTimeout(400);
    const got = await p.evaluate(() => [...document.querySelectorAll('[data-tile]')].map(e => { const k = e.dataset.tile, c = e.querySelector('canvas'), land = k.includes(':'), o = document.createElement('canvas'), g = o.getContext('2d'); let x0 = 0, y0 = 0, w = c.width, h = c.height;
      // (cut to the animal, so that every tile can fit it as large as it goes)
      if (!land) { const d = c.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = 0, t = h, u = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 110) { if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; if (y > u) u = y; } if (b - a < 20 || u - t < 8) return { k, w: 0, h: 0, url: ',' }; x0 = Math.max(0, a - 2); y0 = Math.max(0, t - 2); w = Math.min(w, b + 3) - x0; h = Math.min(h, u + 5) - y0;
        // (the shadow, where it runs on past the animal, thins away before the edge)
        const e = c.getContext('2d'), P = e.getImageData(x0, y0, w, h), D = P.data, m = w * 0.09; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3, k = Math.min(1, Math.min(x, w - 1 - x) / m); if (D[i] < 100 && k < 1) D[i] *= k; } e.putImageData(P, x0, y0); }
      const s = land ? 1 : Math.min(1, 240 / w, 128 / h); o.width = Math.max(1, Math.round(w * s)); o.height = Math.max(1, Math.round(h * s)); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height); return { k, w: o.width, h: o.height, solid: c.dataset.solid, url: o.toDataURL('image/webp', 0.84) }; }));
    for (const q of got) { const d = Buffer.from(q.url.split(',')[1], 'base64'); bytes += d.length; if (q.w < 24 || q.h < 12) throw Error('nothing painted for ' + q.k); fs.writeFileSync(path.join(OUT, fileOf(q.k)), d); S.made[q.k] = S.W[q.k]; console.log(q.k, q.w + 'x' + q.h, (d.length / 1024).toFixed(1) + ' KB', q.solid === 'true' ? '' : 'FLAT'); } } await p.close(); };
  await Promise.all([lane(), lane(), lane()]);
  // (what no tile asks for any more is let go)
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.webp') && !Object.keys(S.W).some(k => fileOf(k) === f)) fs.unlinkSync(path.join(OUT, f));
  fs.writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.keys(S.W).filter(k => S.made[k]).map(k => [k, S.made[k]])), null, 1) + '\n'); console.log(todo.length + ' painted, ' + Math.round(bytes / 1024) + ' KB'); await b.close(); sv.close(); }
