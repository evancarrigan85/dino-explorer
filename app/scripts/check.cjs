// Checks on the built app (app/dist), served over http as it will be: node app/scripts/check.cjs [--only place,diorama] [--list]  (after npm run build)
// Exits 1 on any failure. Uses the Playwright installed at the repository root.
const { chromium } = require('../../node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.CHECK_DIST || path.join(__dirname, '..', 'dist');   // (CHECK_DIST: another build, so that one can be looked at while this one is being checked)
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
let pass = 0, fail = 0;
// Named blocks: --only place,diorama runs just those; --list names them all; no option runs everything (each block says how long it took).
// A block is an “if (run('name'))” at the top level below; the names are read from this file, so the list cannot fall behind.
const BLOCKS = [...fs.readFileSync(__filename, 'utf8').matchAll(/^  if \(run\('([\w-]+)'\)\)/gm)].map(m => m[1]);
const ONLY = (() => { const i = process.argv.indexOf('--only'); return i < 0 ? null : (process.argv[i + 1] || '').split(',').filter(Boolean); })();
if (process.argv.includes('--list')) { console.log(BLOCKS.join('\n')); process.exit(0); }
if (ONLY && (!ONLY.length || ONLY.some(k => !BLOCKS.includes(k)))) { console.error('no such block: ' + (ONLY.filter(k => !BLOCKS.includes(k)).join(', ') || '(none given)') + '. The blocks: ' + BLOCKS.join(', ')); process.exit(2); }
let block = null;
const lap = next => { if (block) console.log('  ' + block.k + ': ' + (pass - block.pass) + ' passed, ' + (fail - block.fail) + ' failed, ' + Math.round((Date.now() - block.at) / 1000) + ' s'); block = next && { k: next, at: Date.now(), pass, fail }; };
// (the scenes that open on the ground, and who is met there: src/places/index.ts. A check of the view from above asks for that one)
const GROUND = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/places/ground.json'), 'utf8')), UP = id => GROUND[id] ? '/above' : '';
const run = k => { if (ONLY && !ONLY.includes(k)) return false; lap(k); return true; };
const ok = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.log('  FAIL', name, extra); } };
// a moment of the living globe, reached as a reader reaches it: “Take me to…”, whose first offers are the moments (Evan, 15 Dec 2026: “Fix the time
// controls”; they left the time panel, and beside the title only on a tall wide screen)
const moment = async (p, label) => { await p.locator('.g3-findbtn:visible').first().click(); await p.locator('.g3-find-it', { hasText: label }).first().click(); };
// “The Earth, then” and “Your ancestor, then” (GlobeThen.tsx): what their words should say of a moment, worked out here a second time from the
// exported data (the temperature's curve, the lands' names, the eruptions and impacts, the firsts and lasts, the reader's own line) and from what
// the engine answers in the page (the sea level, the seas over the continents, how far its ice reaches). The checks hold the page's words to these
// (the warning is a weather app whose summaries disagreed with their own bars).
const GJ = require('../src/content/globe.json');
const thenWant = (t, e) => { const C = GJ.climate, n = C.temp.length - 1, today = t <= 0.00001, i = Math.floor(t), k = t - i;
  const T = t > n ? null : t < 2.58 ? C.today + 6.1 * e.sl / 125 : (C.temp[i] * (1 - k) + C.temp[Math.min(n, i + 1)] * k) / 10;
  const d = T == null ? null : T - C.today, deg = d == null ? null : Math.round(Math.abs(d)), same = d != null && Math.abs(d) < 0.75, dir = d > 0 ? 'warmer' : 'colder';
  const N = Math.max(e.ice.n, e.ice.rn), S = Math.max(e.ice.s, e.ice.rs), seaIce = Math.max(e.ice.sn, e.ice.ss);
  const sea = t <= 3.6 && !today ? Math.round(e.sl) : null, bare = s => s.replace(/\s*\(.*\)$/, '');
  return { today, T, d, deg, same, dir, warm: d == null ? null : same ? 'about as warm as today' : 'about ' + deg + ' °C ' + dir + ' than today',
    ice: N >= 89.5 && S >= 89.5 ? '90°' : N > 0 || S > 0 ? Math.round(Math.max(N, S)) + '°' : seaIce > 0 ? Math.round(seaIce) + '°' : 'None',
    sea, seas: today ? e.seas0 : sea == null && e.share ? e.share.pct : null, rank: T == null ? null : C.temp.filter(v => v / 10 < T).length / C.temp.length,
    lands: t > e.maxt ? [] : GJ.labels.filter(l => t <= l[3] && (t > l[4] || l[4] === 0)).map(l => bare(l[0])), sparks: GJ.sparks.filter(s => t <= s.from && t >= s.to).map(s => bare(s.name)),
    // (the reader's own line: at an edge two spans share, the older one holds)
    you: GJ.you.spans.find(y => t <= y.from && t >= y.to) }; };
// (a stretch of time in words, as the card's “for 55 million years”)
const gapWords = d => { const th = Math.round(d * 1000); return th < 1000 ? th.toLocaleString('en') + ' thousand years' : d >= 1000 ? +(d / 1000).toFixed(1) + ' billion years' : (+(d < 10 ? d.toFixed(1) : Math.round(d))).toLocaleString('en') + ' million years'; };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
// every painting the timeline bar can preview has its small copy (tools/build_thumbs.py), so a finger running past one fetches kilobytes, not a megabyte
{ const want = [...require('../src/content/sites.json').filter(x => x.at && x.painting).map(x => x.painting.f), ...require('../src/content/events.json').filter(e => e.at && e.kind !== 'extinction').map(e => e.f)];
  const miss = want.filter(f => !fs.existsSync(path.join(ROOT, 'painted', 'thumbs', path.basename(f))) || fs.statSync(path.join(ROOT, 'painted', 'thumbs', path.basename(f))).size > 40000);
  ok('every painting on the timeline bar has a small copy (under 40 kB) for its preview', want.length > 10 && !miss.length, JSON.stringify(miss)); }
srv.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  if (run('site')) for (const [dev, vp, mob] of [['desktop', { width: 1400, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const p = await b.newPage({ viewport: vp, isMobile: mob, hasTouch: mob }); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url + '#/at/97'); await p.waitForTimeout(3500);   // the drawn globe (an empty address opens the living globe: checked below)
    { const l = await p.locator('a.gh-plates'); const box = await l.boundingBox().catch(() => null);
      ok(dev + ': the home leads plainly to the periods, painted (a link that can be tapped, inside the screen)', await l.count() === 1 && await l.getAttribute('href') === '#/events' && box && box.x >= 0 && box.x + box.width <= vp.width && box.height >= 32, JSON.stringify(box));
      const nb = await p.locator('.gh-note').boundingBox().catch(() => null);
      ok(dev + ': the link to the periods and the note on how the globe is made do not overlap', !nb || !box || nb.y >= box.y + box.height || nb.y + nb.height <= box.y, JSON.stringify([box, nb])); }
    // the globe home: the atlas's own globe at a moment in time, the moments the app can open on its timeline
    { const events = require('../src/content/events.json'), names = () => p.evaluate(() => WorldMap._placeNames().map(n => n.name));
      const h = await p.evaluate(() => ({ canvas: !!document.querySelector('.globe-home canvas.gh-map'), moments: document.querySelectorAll('.gh-moment').length, site: !!document.querySelector('.gh-moment.k-site'), when: document.querySelector('.gh-now b').textContent, hash: location.hash }));
      ok(dev + ': the home is the globe at the Kem Kem’s time, with every site and painted event on its timeline', h.canvas && h.site && h.moments === 1 + events.length && /^97 million years ago$/.test(h.when) && h.hash === '#/at/97', JSON.stringify(h));
      ok(dev + ': the globe draws (the picture has detail)', (await p.locator('.globe-home canvas.gh-map').screenshot()).length > 60000);
      ok(dev + ': the Kem Kem is pinned on the globe at its time, on its plate, and named', (await names()).some(n => /Kem Kem/.test(n)), JSON.stringify(await names()));
      await p.click('.gh-moment[aria-label^="The asteroid"]'); await p.waitForTimeout(2600);
      // (the map says which places it named when it was last drawn, and the words change a moment before the map is drawn again: read in between, it still named the Kem Kem. So: once the clock has arrived, the map is drawn quickly and then finely, and is read after that)
      await p.waitForFunction(() => { if (document.querySelector('.gh-now b').textContent !== '66 million years ago') return false; const n = WorldMap._fullDraws(); window.__from ??= n; return n >= window.__from + 2 && !WorldMap._isLite(); }, null, { timeout: 30000, polling: 50 }).catch(() => {});
      const a = await p.evaluate(() => ({ when: document.querySelector('.gh-now b').textContent, card: (document.querySelector('.gh-card') || {}).innerText || '', go: (document.querySelector('.gh-go') || {}).getAttribute?.('href') }));
      ok(dev + ': choosing a moment turns the clock to it (the asteroid: 66 million years ago) and opens its card, with a way to its painting', a.when === '66 million years ago' && /A mass extinction/i.test(a.card) && a.go === '#/events/cretaceous', JSON.stringify(a));
      ok(dev + ': and the Kem Kem’s pin leaves: it is 30 million years older', !(await names()).some(n => /Kem Kem/.test(n)));
      await p.click('.gh-go'); await p.waitForTimeout(900);
      ok(dev + ': “See the painting” raises it over the globe as a plate (the globe stays behind it), and closing returns to the globe at the same moment', await p.locator('.plate[role=dialog]').count() === 1 && await p.locator('.globe-home canvas.gh-map').count() === 1 && /#\/at\/66/.test(await p.evaluate(() => location.hash)));
      await p.click('.plate-close'); await p.waitForTimeout(700);
      ok(dev + ': the plate closes back to the globe', await p.locator('.plate').count() === 0 && await p.locator('.gh-card').count() === 1);
      // the globe's own words and marks: continents and oceans of each time, and every eruption and impact, named and sourced
      { const g = await p.evaluate(() => window.__globe), G = require('../src/content/globe.json');
        ok(dev + ': the globe is given the atlas’s continents, oceans and every eruption and impact, each with verified papers', g && g.labels >= 25 && g.oceans >= 8 && g.sparks === G.sparks.length && G.sparks.every(s => s.papers.length > 0), JSON.stringify(g));
        const sp = await p.evaluate(() => { const c = document.querySelector('canvas.gh-map').getBoundingClientRect(), f = {}; for (let y = 4; y < c.height; y += 4) for (let x = 4; x < c.width; x += 4) { const h = WorldMap.hit(x, y); if (h && h.spark && !f[h.spark.name]) f[h.spark.name] = [x + c.left, y + c.top]; } return f; });
        ok(dev + ': at the asteroid the globe turns to it, and the impact is on the map, named', !!sp['Chicxulub impact'], JSON.stringify(Object.keys(sp)));
        if (sp['Chicxulub impact']) { await p.click('.gh-card .x').catch(() => {}); await p.mouse.click(...sp['Chicxulub impact']); await p.waitForTimeout(500); }
        const card = await p.locator('.gh-card').innerText().catch(() => '');
        ok(dev + ': tapping it says what it was, when, how we know (its papers) and leads to its painting', /An asteroid impact/i.test(card) && /Chicxulub impact/.test(card) && /about 66 million years ago/.test(card) && /Hildebrand et al\. 1991/.test(card) && await p.locator('.gh-card a.gh-go[href="#/events/cretaceous"]').count() === 1, card.slice(0, 200));
        ok(dev + ': the event leaves no second pin beside its own mark', !(await names()).some(n => /asteroid/i.test(n))); }
      await p.click('.gh-moment.k-site'); await p.waitForTimeout(2600);
      await p.evaluate(() => addEventListener('hashchange', () => { window.__had = performance.getEntriesByType('resource').map(r => r.name.split('/').pop()).filter(n => /^(SiteView-|kemkem-|scene-kemkem\.jpg)/.test(n)); }, { once: true }));
      await p.click('.gh-go'); await p.waitForTimeout(4200);
      ok(dev + ': “Step into it” zooms the live globe in, and the site’s painting takes over with no second opening', /^#\/site\/kemkem\/from-globe$/.test(await p.evaluate(() => location.hash)) && await p.locator('.earth').count() === 0 && await p.locator('.pview img').count() === 1);
      { const had = await p.evaluate(() => window.__had || []); ok(dev + ': the site’s page and its painting are fetched while the globe zooms in, so no wait stands between the two', had.some(n => /^SiteView/.test(n)) && had.some(n => /^kemkem/.test(n)) && had.includes('scene-kemkem.jpg'), JSON.stringify(had)); }
      await p.click('.bar .back'); await p.waitForTimeout(2500);
      ok(dev + ': back from the site, the globe is home again', await p.locator('.globe-home canvas.gh-map').count() === 1 && (await p.locator('.globe-home canvas.gh-map').screenshot()).length > 60000); }
    await p.goto(url + '#/site/kemkem'); await p.waitForTimeout(600);
    ok(dev + ': the scene opens on the Earth at that time, zooming to the site, and says so', await p.locator('.earth img.globe').count() === 1 && /The Earth about 100–95 million years ago/.test(await p.locator('.earth .cap').innerText()));
    ok(dev + ': the opening uses the painted Earth (the map’s own coasts)', /kemkem-1-painted\.jpg/.test(await p.locator('.earth img.globe').getAttribute('src')));
    await p.waitForTimeout(6000);
    ok(dev + ': the opening ends by itself, and Where on Earth brings it back', await p.locator('.earth').count() === 0 && await p.locator('.where').count() === 1);
    // the painting is how a site is seen: spots to find, hover for a name, tap to read and collect
    ok(dev + ': after the opening comes The Scene: the painting alone, nothing competing with it, and the AI note in the title bar', await p.locator('.pview img').count() === 1 && await p.locator('.spot').count() === 0 && await p.locator('.found-btn').count() === 0 && /Painted by AI|A painting by AI/.test(await p.locator('.bar em.ai').innerText()));
    // (the blind judges of the share eval, 17 Dec 2026, of a phone's painting: “the header wraps into four ragged lines”, “the m/ft switch has
    // nothing to measure”, “a ragged cluster of four pills”, “Knight’s manner is opaque”)
    { const h = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), lines = e => { const rg = document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].map(r => Math.round(r.top))).size; };
        const v = [...document.querySelectorAll('.views button')].map(e => { const r = R(e); return [e.textContent, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }), w = R(document.querySelector('.where'));
        return { title: lines(document.querySelector('.bar b')), place: lines(document.querySelector('.bar div > span')), credit: document.querySelector('.bar em.ai').textContent, px: parseFloat(getComputedStyle(document.querySelector('.bar em.ai')).fontSize),
          units: document.querySelectorAll('.bar .units').length, v, hit: v.some(b => b[1] < w.right && b[1] + b[3] > w.left && b[2] < w.bottom && b[2] + b[4] > w.top) }; });
      ok(dev + ': a painting’s header gives its title and its place and age each whole on one line, the credit names the painter and is 12 px or more', h.title === 1 && h.place === 1 && /Charles R\. Knight/.test(h.credit) && h.px >= 12, JSON.stringify(h));
      if (mob) ok('phone: the four ways into a painting lie two by two, all one size, clear of Where on Earth, and the m/ft switch is not in the header (nothing there is measured)',
        h.units === 0 && h.v.length === 4 && h.v.every(b => b[3] === h.v[0][3] && b[4] === h.v[0][4]) && h.v[0][2] === h.v[1][2] && h.v[2][2] === h.v[3][2] && h.v[0][1] === h.v[2][1] && !h.hit, JSON.stringify(h));
      else ok('desktop: the m/ft switch is in a painting’s header', h.units === 1, JSON.stringify(h));
      if (mob) { await p.click('.views button:has-text("About this place")'); await p.waitForTimeout(400);
        const u = await p.evaluate(() => { const g = document.querySelector('.panel h3 .units'); return g ? { label: g.getAttribute('aria-label'), pressed: [...g.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed')), h3: g.closest('h3').firstChild.textContent } : null; });
        const before = await p.locator('.panel .cast').innerText(); await p.click('.panel h3 .units button[aria-pressed="false"]'); await p.waitForTimeout(250); const after = await p.locator('.panel .cast').innerText();
        ok('phone: the switch sits beside the lengths it changes (Who was found here), says what it is and which is chosen, and changes them', !!u && /metres or feet/.test(u.label) && u.pressed.filter(x => x === 'true').length === 1 && /Who was found here/.test(u.h3) && before !== after && /\d m\b/.test(before + after) && /\d ft\b/.test(before + after), JSON.stringify(u) + ' ' + before.slice(0, 60) + ' / ' + after.slice(0, 60));
        await p.click('.panel h3 .units button[aria-pressed="false"]'); await p.waitForTimeout(150); await p.click('.panel .x'); await p.waitForTimeout(250); } }
    await p.click('.views button:has-text("The Evidence")'); await p.waitForTimeout(300);
    ok(dev + ': The Evidence shows the 13 parts of the picture, each ringed by what it rests on (documented, inferred, imagined), with the three questions', await p.locator('.spot').count() === 13 && await p.locator('.spot.st-documented').count() >= 5 && await p.locator('.spot.st-inferred').count() >= 1 && await p.locator('.pview .questions button').count() === 3);
    ok(dev + ': it opens on the leading animal (Spinosaurus in view)', await p.evaluate(() => { const r = document.querySelector('.spot[aria-label$="Spinosaurus"]').getBoundingClientRect(); return r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight; }));
    ok(dev + ': nothing is found yet', /Found 0 of 13/.test(await p.locator('.found-btn').innerText()));
    // How sure are we? — the painting you can question: each part goes to pencil as the slider passes how sure it is (from the brief)
    { const site = require('../src/content/sites.json')[0], R = site.regions, B = site.brief, all = Object.values(B.layers).flat();
      const decs = r => { const m = new Map(); for (const k of r.decisions || []) m.set(k, all.find(d => d.id === k));
        for (const k of r.spots || []) { const sp = site.spots.find(x => x.id === k); for (const d of all) if ((d.spots || []).includes(k) || (d.cast && (sp.cast || []).includes(d.cast) && !(d.spots || []).length)) m.set(d.id, d); }
        return [...m.values()]; };
      const want = R.list.map(r => { const ds = decs(r); return ds.some(d => d.status === 'imagined') ? 'imagined' : ds.some(d => d.status === 'inferred') ? 'inferred' : 'documented'; });
      const by = Object.fromEntries(R.list.map((r, i) => [r.id, want[i]]));
      ok(dev + ': the parts of the painting take how sure they are from the brief: the sky and the animals as painted imagined, the trees inferred, the river and banks documented',
        by.sky === 'imagined' && by.spinosaurus === 'imagined' && by['pterosaur-left'] === 'imagined' && by.trees === 'inferred' && by.plants === 'inferred' && by.water === 'documented' && by.land === 'documented', JSON.stringify(by));
      const s0 = await p.evaluate(() => ({ bar: !!document.querySelector('.sure-bar'), canvas: document.querySelectorAll('.sure-canvas').length, cap: document.querySelector('.sure-cap').textContent }));
      ok(dev + ': How sure are we? starts on the whole painting, nothing in pencil', s0.bar && s0.canvas === 0 && /as the artist painted it/.test(s0.cap), JSON.stringify(s0));
      // which parts are pencil now: each part's inmost pixel on the canvas, closer to the pencil drawing or to the painting
      const probe = () => p.evaluate(async R => {
        const cv = document.querySelector('.sure-canvas'); if (!cv || cv.dataset.ready !== '1') return null;
        const img = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = src; });
        const [Pm, Pn, M] = await Promise.all([img(document.querySelector('.pview .layer img').getAttribute('src')), img(R.pencil), img(R.f)]);
        const px = (im, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
        const W = cv.width, H = cv.height, out = cv.getContext('2d').getImageData(0, 0, W, H).data, a = px(Pm, W, H), b = px(Pn, W, H), m = px(M, R.w, R.h), res = {};
        R.list.forEach((r, i) => { let best = null;
          for (const q of [5, 1]) for (let y = 6; y < R.h - 6 && !best; y += q > 1 ? 3 : 1) for (let x = 6; x < R.w - 6; x += q > 1 ? 3 : 1) { let inside = true;   // its inmost pixel (thin parts: any with its neighbours)
            for (let dy = -q; dy <= q && inside; dy += q) for (let dx = -q; dx <= q; dx += q) if (m[((y + dy) * R.w + x + dx) * 4] !== i + 1) { inside = false; break; }
            if (inside) { best = [x, y]; break; } }
          if (!best) return; const X = Math.round(best[0] / R.w * W), Y = Math.round(best[1] / R.h * H), k = (Y * W + X) * 4;
          const d = q => Math.abs(out[k] - q[k]) + Math.abs(out[k + 1] - q[k + 1]) + Math.abs(out[k + 2] - q[k + 2]);
          res[r.id] = d(b) < d(a) ? 'pencil' : 'paint'; });
        return res; }, R);
      const expect = lvl => Object.fromEntries(R.list.map((r, i) => [r.id, (want[i] === 'imagined' && lvl >= 1) || (want[i] === 'inferred' && lvl >= 2) ? 'pencil' : 'paint']));
      for (const lvl of [1, 2]) {
        await p.click(`.sure-stops button >> nth=${lvl}`); await p.waitForTimeout(900);
        const got = await probe(), exp = expect(lvl), cap = await p.locator('.sure-cap').innerText();
        ok(dev + ': at “' + ['', 'Without the artist’s guesses', 'Only what was found here'][lvl] + '” exactly the parts the brief says are ' + (lvl === 1 ? 'imagined' : 'imagined or inferred') + ' are in pencil, the rest in paint',
          got && R.list.every(r => got[r.id] === exp[r.id]), JSON.stringify({ got, exp }));
        ok(dev + ': and its words say so', lvl === 1 ? /what the artist imagined/.test(cap) : mob ? /only what the rocks here record/.test(cap) : /what scientists reason from clues/.test(cap) && /monkey-puzzle conifers/.test(cap) && /the river/.test(cap), cap);
      }
      // a tap anywhere says what that part is: the sky (no spot) opens its own card; the slider goes back to the painting
      const where = id => p.evaluate(([id, R]) => { const i = R.list.findIndex(r => r.id === id), v = document.querySelector('.pview'), L = document.querySelector('.pview .layer'), lr = L.getBoundingClientRect(), vr = v.getBoundingClientRect();
        const c = document.createElement('canvas'); return new Promise(res => { const im = new Image(); im.onload = () => { c.width = R.w; c.height = R.h; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, R.w, R.h).data;
          for (let sy = vr.top + 10; sy < vr.bottom - 10; sy += 9) for (let sx = vr.left + 10; sx < vr.right - 10; sx += 9) {
            const fx = (sx - lr.left) / lr.width, fy = (sy - lr.top) / lr.height; if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) continue;
            if (d[(Math.floor(fy * R.h) * R.w + Math.floor(fx * R.w)) * 4] !== i + 1) continue;
            const e = document.elementFromPoint(sx, sy); if (e && e.closest('.layer') && !e.closest('.spot')) return res([sx, sy]); }
          res(null); }; im.src = R.f; }); }, [id, R]);
      const sky = await where('sky');
      if (sky) { await p.mouse.click(sky[0], sky[1]); await p.waitForTimeout(300); }
      const card = await p.locator('.panel.part').innerText().catch(() => '');
      ok(dev + ': tapping the sky, where there is no spot, says what it is and how sure: imagined, a hot hazy afternoon', !!sky && /The sky/.test(card) && /Imagined/i.test(card) && /hot, hazy afternoon/.test(card), JSON.stringify({ sky, card: card.slice(0, 160) }));
      await p.click('.panel.part .x').catch(() => {}); await p.click('.sure-stops button >> nth=0'); await p.waitForTimeout(800);
      ok(dev + ': back on the whole painting, nothing is in pencil and the found count is untouched', await p.locator('.sure-canvas').count() === 0 && /Found 0 of 13/.test(await p.locator('.found-btn').innerText())); }
    { const box = await p.locator('.pview').boundingBox();
      for (let i = 0; i < 14; i++) { await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.wheel(0, -300); await p.waitForTimeout(40); }
      await p.waitForTimeout(1500);
      const tiles = await p.evaluate(() => [...document.querySelectorAll('.pview img.hi')].filter(i => i.complete && i.naturalWidth > 2000).length);
      const site = require('../src/content/sites.json')[0];
      if (site.paintingHi) ok(dev + ': zoomed in, the sharp detail tiles in view load (and only those)', tiles >= 1 && tiles <= 4, String(tiles));
      else ok(dev + ': the zoom tiles were cut from an older painting, so none load (they are remade with the painting)', tiles === 0, String(tiles));
      for (let i = 0; i < 14; i++) { await p.mouse.wheel(0, 300); await p.waitForTimeout(30); }
      await p.waitForTimeout(400); }
    if (!mob) { await p.hover('.spot[aria-label$="Spinosaurus"]'); await p.waitForTimeout(150);
      ok(dev + ': hovering a spot shows its name', /Spinosaurus/.test(await p.locator('.spot.on .tip').innerText())); }
    await p.click('.spot[aria-label$="Spinosaurus"]'); await p.waitForTimeout(400);
    { const c = await p.locator('.spotcard').innerText();
      ok(dev + ': its card says what is documented, inferred and imagined about it, with the papers', /Documented/i.test(c) && /Another reading/.test(c) && await p.locator('.spotcard .decision .refs a[href^="https://doi.org/"]').count() >= 2);
      ok(dev + ': tapping it opens its card (size, today’s reconstruction, where its fossils were found) and collects it — and no 3D', /Spinosaurus/.test(c) && /As reconstructed today/.test(c) && /Where its fossils were found: 15 dig sites/.test(c) && !/3D/.test(c) && /Found 1 of 13/.test(await p.locator('.found-btn').innerText())); }
    await p.click('.spotcard .x'); await p.waitForTimeout(150);
    await p.locator('.spot[aria-label$="The river"]').dispatchEvent('click'); await p.waitForTimeout(300);   // off-screen on a phone until you pan
    ok(dev + ': a place spot rests on the brief’s decision (the river: “flowing north to a delta on the Tethys Sea”, documented)', /delta on the Tethys Sea/.test(await p.locator('.spotcard').innerText()) && await p.locator('.spotcard .decision.documented').count() >= 1);
    await p.click('.spotcard .x'); await p.click('.pview .questions button:has-text("How do we know?")'); await p.waitForTimeout(250);
    { const q = await p.locator('.panel.evidence').innerText();
      ok(dev + ': “How do we know?” tells who found it and who changed the picture, and what the artist supplied', /How we came to know it/i.test(q) && /What the artist supplied/i.test(q) && /Imagined/i.test(q) && /current as of/i.test(q)); }
    await p.click('.panel.evidence .x');
    await p.locator('.spot[aria-label$="The river"]').dispatchEvent('click'); await p.waitForTimeout(200);
    await p.click('.spotcard .x'); await p.click('.found-btn'); await p.waitForTimeout(200);
    ok(dev + ': the tray lists what is found and keeps the rest a mystery', /✓ Spinosaurus/.test(await p.locator('.tray').innerText()) && /✓ The river/.test(await p.locator('.tray').innerText()) && (await p.locator('.tray li span').count()) === 11);
    await p.click('.found-btn');
    await p.reload(); await p.waitForTimeout(800); await p.click('.earth').catch(() => {}); await p.waitForTimeout(600);
    await p.click('.views button:has-text("The Evidence")'); await p.waitForTimeout(250);
    ok(dev + ': what you found is remembered on this device', /Found 2 of 13/.test(await p.locator('.found-btn').innerText()));
    // no 3D models for now (Evan, 1 Dec 2026): the painting is the scene; the dig sites are one tap from it
    ok(dev + ': no button leads to a 3D scene', await p.locator('button:has-text("3D")').count() === 0 && await p.locator('.site canvas').count() === 0);
    await p.locator('.spot[aria-label$="Carcharodontosaurus"]').dispatchEvent('click'); await p.waitForTimeout(300);   // on a phone it is off-screen until you pan
    await p.click('.spotcard button:has-text("Where its fossils were found")'); await p.waitForTimeout(600);
    { const F = require('../src/content/sites.json')[0].finds, f = await p.evaluate(() => ({ marks: document.querySelectorAll('.finds-map .dig').length, faint: document.querySelectorAll('.finds-map .dig.faint').length,
        chip: (document.querySelector('.finds .chips button[aria-pressed="true"]') || {}).textContent, inset: !!document.querySelector('.where-inset img'), head: document.querySelector('.finds header p').textContent }));
      ok(dev + ': its dig sites open on a map of every Kem Kem dig with an animal of the painting, its own lit, with where on Earth they are', F.digs.length >= 30 && f.chip === 'Carcharodontosaurus (' + F.cast.Carcharodontosaurus.length + ')' && f.marks > 10 && f.faint > 0 && f.inset && /Kem Kem Group/.test(f.head) && /Paleobiology Database/.test(f.head), JSON.stringify(f));
      ok(dev + ': every dig is in the Kem Kem Group and holds an animal of the painting', F.digs.every(d => d.group === 'Kem Kem' && d.cast.length > 0 && d.cast.every(n => F.cast[n].includes(d.id))));
      await p.click('.finds .chips button:has-text("Spinosaurus")'); await p.locator('.finds-map .dig[aria-label*="Zrigat"]').dispatchEvent('click'); await p.waitForTimeout(300);
      const card = await p.locator('.dig-card').innerText();
      ok(dev + ': a dig says its rock, who dug it and when, what of the painting was found there, how exactly its place is known, and its record', /Zrigat/.test(card) && /Douira Formation, Kem Kem Group/.test(card) && /Dug by N\. Ibrahim et al\./.test(card) && /From the painting: Spinosaurus/.test(card) && /Where exactly: to within about 2 km/.test(card) && /Semiaquatic adaptations/.test(card) && await p.locator('.dig-card a[href^="https://paleobiodb.org/data1.2/colls/single.txt?id=205828"]').count() === 1, card.slice(0, 300));
      await p.locator('.dig-card section:has-text("Zrigat") button.link:has-text("Spinosaurus")').click(); await p.waitForTimeout(500);
      ok(dev + ': and its animal opens back in the painting, its card shown, not counted as found', await p.locator('.finds').count() === 0 && /Spinosaurus/.test(await p.locator('.spotcard h2').innerText()) && /Found 3 of 13/.test(await p.locator('.found-btn').innerText())); }
    await p.click('.spotcard .x').catch(() => {});
    // the 3D scene is kept at an unlisted address for work on it
    await p.goto(url + '#/site/kemkem/3d'); await p.waitForTimeout(4500);
    await p.click('text=Overview'); await p.waitForTimeout(3500);
    { const shot = await p.locator('.site canvas').screenshot();         // a blank or flat picture compresses to almost nothing
      ok(dev + ': the scene draws (the picture has detail)', shot.length > 60000, String(shot.length)); }
    ok(dev + ': every animal of the site is in the scene with a label (13)', await p.locator('.tag').count() === 13, String(await p.locator('.tag').count()));
    { const words = await p.evaluate(() => [...document.querySelectorAll('.tag')].map(t => t.innerText).join(' | '));
      ok(dev + ': no animal is “size not known”', !/not known/.test(words), words.slice(0, 200)); }
    ok(dev + ': the title says where and when', /Kem Kem/.test(await p.locator('.bar b').innerText()) && /100–95 million years ago/.test(await p.locator('.bar div > span').innerText()));
    await p.click('text=About this place'); await p.waitForTimeout(300);
    const panel = await p.locator('.panel').innerText();
    ok(dev + ': the panel says how the pictures were made: the Earth from the map in Knight’s manner, the ground painted by AI from the scene’s map, the prompt one tap away', /the pictures/i.test(panel) && /Charles R\. Knight/.test(panel) && /painted by AI/.test(panel) && await p.locator('.panel details.prompt').count() >= 2);
    ok(dev + ': the panel gives the place, how we know, what is debated, what is a guess, and the papers with DOIs', ['The place', 'How do we know?', 'Still debated', 'What is a guess', 'Sources'].every(h => panel.toLowerCase().includes(h.toLowerCase())) && await p.locator('.panel .papers a[href^="https://doi.org/"]').count() >= 8);
    await p.locator('.panel .cast button', { hasText: 'Spinosaurus' }).click(); await p.waitForTimeout(2500);
    const card = await p.locator('.panel').innerText();
    ok(dev + ': choosing an animal shows its size, whether it is to scale, and its silhouette credit and licence', /about 14 m|about 46 ft/.test(card) && /drawn to scale/.test(card) && /Silhouette by/.test(card) && /CC0|CC BY/.test(card));
    // metric and imperial
    await p.click('.units button:has-text("m")'); await p.waitForTimeout(200);
    const met = await p.locator('.panel .size').innerText();
    await p.click('.units button:has-text("ft")'); await p.waitForTimeout(200);
    const imp = await p.locator('.panel .size').innerText();
    ok(dev + ': the units switch between metres and feet (Spinosaurus: about 14 m / about 46 ft)', /about 14 m/.test(met) && /about 46 ft/.test(imp), met + ' / ' + imp);
    await p.click('.units button:has-text("m")'); await p.waitForTimeout(150);
    await p.click('.panel .x'); await p.waitForTimeout(200);
    await p.click('text=Overview'); await p.waitForTimeout(3500);               // back to the whole place, so every name is on screen
    // (a label rides its animal in the 3D scene, which headless Chromium's software renderer draws at about two frames a second: 30 frames took
    //  13 s, measured 21 Dec 2026, and the label moved in a third of them. Playwright clicks only a target that stood still for two frames
    //  running, so the click was a race against its 30 s, and twice that day the whole run stopped here with nothing checked. A label that
    //  does not stand still within 8 s is sent its click directly, as the dig's mark is above; the check below still holds that the card it
    //  opens is that animal's)
    const tapTag = async i => { const t = p.locator('.tag').nth(i); await t.click({ timeout: 8000 }).catch(() => t.dispatchEvent('click')); };
    await tapTag(2); await p.waitForTimeout(2500);        // the third animal's label: Carcharodontosaurus
    { await p.click('.panel .x'); await tapTag(4); await p.waitForTimeout(2500);   // the abelisaurid: its size has a paper
      const c = await p.locator('.panel').innerText();
      ok(dev + ': an estimated size says where it comes from, with its paper', /From a paper/.test(c) && /Chiarenza/.test(c) && await p.locator('.panel .basis a[href^="https://doi.org/10.7717/peerj.1754"]').count() === 1, c.slice(0, 160));
      await p.click('.panel .x'); await p.click('text=Overview'); await p.waitForTimeout(3500); await tapTag(2); await p.waitForTimeout(2500); }
    ok(dev + ': tapping a name opens that animal’s card (not the place)', (await p.locator('.panel h2').count()) === 1 && /Carcharodontosaurus/.test(await p.locator('.panel h2').innerText()));
    await p.click('.panel .x'); await p.waitForTimeout(200);
    ok(dev + ': the panel closes from its own button', await p.locator('.panel').count() === 0);
    await p.click('text=Overview'); await p.waitForTimeout(3000);
    ok(dev + ': only the sky view: no eye-level button', await p.locator('text=Eye level').count() === 0);
    { const box = await p.locator('.site canvas').boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      for (let i = 0; i < 30; i++) { await p.mouse.wheel(0, -240); await p.waitForTimeout(25); }   // try hard to zoom down to the ground
      await p.waitForTimeout(1500);
      const h = await p.evaluate(() => window.__sky());
      ok(dev + ': zooming in as far as it goes still leaves the camera in the sky (at least 19 m up)', h >= 19, h.toFixed(1)); }
    // the approaches: painted animals two ways, and the scene as one painting with what it gets wrong
    { const btn = p.locator('.views button.style');
      ok(dev + ': the animals can be shown three ways, starting with the scientists’ outlines', /outlines/i.test(await btn.innerText()));
      await btn.click(); await p.waitForTimeout(2500);
      const got = await p.evaluate(() => performance.getEntriesByType('resource').map(r => r.name).filter(n => /painted\/.*-outline\.png/.test(n)).length);
      ok(dev + ': “painted in outline” loads the painted dinosaurs (3)', /painted in outline/i.test(await btn.innerText()) && got >= 3, String(got));
      await btn.click(); await p.waitForTimeout(2500);
      const got2 = await p.evaluate(() => performance.getEntriesByType('resource').map(r => r.name).filter(n => /painted\/.*-free\.png/.test(n)).length);
      ok(dev + ': “painted freely” loads the free paintings (3)', /painted freely/i.test(await btn.innerText()) && got2 >= 3, String(got2));
      await btn.click(); await p.waitForTimeout(300);
      await p.click('text=About this place'); await p.waitForTimeout(300);
      const cap = await p.locator('.panel').innerText();
      ok(dev + ': About this place says who painted the scene, in whose manner, and where it still differs from the evidence', /in the manner of Charles R\. Knight/.test(cap) && /still differs from the evidence/i.test(cap) && /colours of every animal are guesses/.test(cap));
      ok(dev + ': About this place shows how the painting was checked, item by item, including how Spinosaurus is reconstructed today', await p.locator('.panel details.checked').count() === 1 && /Spinosaurus, as reconstructed today/.test(await p.locator('.panel details.checked').textContent()));
      await p.click('.panel .x'); await p.waitForTimeout(200);
      await p.click('.views button:has-text("Painting")'); await p.waitForTimeout(600); await p.click('.views button:has-text("The Evidence")'); await p.waitForTimeout(300);
      ok(dev + ': “Painting” goes back to the painting, with what was found kept', await p.locator('.pview img').count() === 1 && await p.locator('.site canvas').count() === 0 && /Found 3 of 13/.test(await p.locator('.found-btn').innerText())); }
    ok(dev + ': no errors', errs.length === 0, errs.join(' | '));
    await p.close();
  }
  // the great events, painted: every one with its own words, what the painting gets wrong, and its papers
  if (run('events')) { const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/events'); await p.waitForTimeout(1200);
    const n = await p.locator('.ev').count(), groups = await p.locator('.events h2').count();
    const ev = require('../src/content/events.json'), art = require('../src/content/art.json'), evArt = art.filter(a => a.kind === 'event' && !/^event:period-/.test(a.id)), isPer = e => e.kind === 'period';
    ok('events: all 32 great events are painted and reviewed; the gallery shows exactly the ones that passed, in their groups', evArt.length === 32 && evArt.every(a => a.status !== 'not reviewed') && n === ev.length && ev.filter(e => !isPer(e)).length === evArt.filter(a => a.status !== 'fail' && !a.rejected && !a.held).length && groups >= 3, n + ' shown / ' + evArt.length + ' / ' + groups + ' groups');
    { const pa = art.filter(a => /^event:period-/.test(a.id)), per = ev.filter(isPer), want = ['cambrian', 'ordovician', 'silurian', 'devonian', 'carboniferous', 'permian', 'triassic', 'jurassic', 'cretaceous', 'paleogene', 'neogene', 'quaternary'];
      ok('periods: every period from the Cambrian to the Quaternary has a plate painted from its brief and reviewed; the gallery shows the ones that passed, first, oldest first',
        want.every(w => pa.some(a => a.id === 'event:period-' + w && a.status !== 'not reviewed')) && per.length === pa.filter(a => a.status !== 'fail' && !a.rejected && !a.held).length
        && per.every((e, i) => !i || per[i - 1].t > e.t) && await p.locator('.events section').first().locator('.ev').count() === per.length, per.length + ' shown of ' + pa.length);
      ok('periods: each plate shown is one real place at one moment, with its sentence, three or more placed beats, what is imagined, two or more verified papers and its place on the globe',
        per.every(e => e.place && e.sentence && e.beats && e.beats.length >= 3 && e.beats.every(x => x.x > 0 && x.x < 1 && x.y > 0 && x.y < 1 && x.z >= 1 && x.text.length > 30) && e.differs.length > 40 && e.papers.length >= 2 && e.papers.every(q => q.doi) && e.at && e.at.length === 2), per.map(e => e.id + ':' + e.papers.length).join(' ')); }
    ok('events: no painting that failed its review is shown', ev.every(e => isPer(e) ? art.find(a => a.id === 'event:' + e.id && a.status !== 'fail' && !a.rejected && !a.held) : evArt.find(a => a.id === 'event:' + e.id && a.status !== 'fail' && !a.rejected && !a.held)));
    ok('events: every painting shown says where it differs from the evidence, keeps its prompt, and carries its review', ev.every(e => e.differs && e.differs.length > 20 && !/^Under review/.test(e.differs) && e.prompt && e.f && e.check && /pass|fix/.test(e.check.status) && e.check.items.length >= 4));
    ok('events: the painter was told what could not yet exist (no palms before 100 Ma, bare land before 470 Ma ...) for the old events', ev.filter(e => e.t > 100).every(e => /could not yet exist/.test(e.prompt)) || ev.filter(e => e.t > 100 && !/could not yet exist/.test(e.prompt)).map(e => e.id).every(id => ['cretaceous', 'endediacaran', 'kalkarindji', 'ireviken', 'oae2', 'moon', 'snowball'].includes(id)));
    const one = ev.find(e => e.id === 'permian') || ev[0];
    await p.locator('.ev', { hasText: one.title }).first().click(); await p.waitForTimeout(600);
    const t = await p.locator('.plate-label').innerText();
    ok('events: a painting opens as a plate over the page, with its words, where it is the artist’s, the credit and its verified papers', await p.locator('.plate[role=dialog] .plate-pic').count() === 1 && /the artist’s/.test(t) && /Charles R\. Knight/.test(t) && await p.locator('.plate-label .papers a[href^="https://doi.org/"]').count() >= 1, t.slice(0, 120));
    await p.click('.plate-label details.checked summary'); await p.waitForTimeout(200);
    const ck = await p.locator('.plate-label details.checked').innerText();
    ok('events: “How this picture was checked” names the science it follows, each item of the checklist with its verdict, and how it works on a viewer', /The science it follows/.test(ck) && await p.locator('.plate-label details.checked .items li').count() >= 4 && /wonder \d/.test(ck) && /curator/.test(ck));
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    ok('events: Esc puts the plate away', await p.locator('.plate').count() === 0);
    // a painting composed from a brief (docs/ART.md › How a painting tells a story) walks the reader through its beats, then rests with its label
    const ast = ev.find(e => e.id === 'cretaceous');
    ok('events: the asteroid is composed from a brief: one sentence, three or more beats placed on the painting, each with a caption', ast && ast.sentence && ast.beats && ast.beats.length >= 3 && ast.beats.every(x => x.x > 0 && x.x < 1 && x.y > 0 && x.y < 1 && x.z >= 1 && x.text.length > 30));
    await p.locator('.ev', { hasText: ast.title }).first().click(); await p.waitForTimeout(300);
    const dark = await p.locator('.plate-move.dark').count(); await p.waitForTimeout(1800);
    const c1 = await p.locator('.plate-cap.on-pic').innerText(), tf = await p.locator('.plate-move').getAttribute('data-z');
    ok('events: the plate opens in the dark, then the view moves to the first beat with its caption', dark === 1 && new RegExp('1\\s*of\\s*' + ast.beats.length, 'i').test(c1) && /Look up/.test(c1) && tf === String(ast.beats[0].z), c1 + ' | ' + tf);
    for (let i = 1; i < ast.beats.length; i++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
    const c3 = await p.locator('.plate-cap.on-pic').innerText();
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200);
    ok('events: the arrows step through the beats; after the last, the whole painting rests with its numbered marks and its label', new RegExp(ast.beats.length + '\\s*of\\s*' + ast.beats.length, 'i').test(c3) && await p.locator('.plate-mark').count() === ast.beats.length && await p.locator('.plate-frame.done .plate-label').isVisible() && await p.locator('.plate-move').getAttribute('data-z') === '1');
    ok('events: no errors', errs.length === 0, errs.join(' | ')); await p.close(); }
  // the app writes sizes exactly as the data module does (tools/source/data_sites.js sizeText), in both units
  if (run('sizes')) { const { SITE_SCENES, sizeText } = require('../../tools/source/data_sites.js');
    const p = await b.newPage(); await p.goto(url + '#/site/kemkem'); await p.waitForTimeout(800);
    const want = SITE_SCENES[0].cast.flatMap(c => [sizeText(c, 'metric'), sizeText(c, 'imperial')]);
    ok('sizes: every animal has a size, and the app and the old page agree on its words (metric and imperial)', SITE_SCENES.every(s => s.cast.every(c => c.len > 0 && c.sz)) && want.every(w => w && !/not known/.test(w)));
    await p.close(); }
  // motion on, as most readers have it: the living globe turns slowly by itself, and its loop runs at most once a screen refresh (8 Dec 2026: a
  // frame that asked twice for the next one doubled them at every refresh, and the first load froze on Evan's phone)
  if (run('turn')) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.goto(url + '#/globe3d/66');
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }).then(() => true, () => false);
    await p.waitForTimeout(2000); const a = ready ? await p.evaluate(() => window.__globe3d.perf()) : null, s0 = Date.now();
    await p.waitForTimeout(2000); const c = ready ? await p.evaluate(() => window.__globe3d.perf()) : null, ms = Date.now() - s0;
    const runs = a && c ? c.frames + c.idle - a.frames - a.idle : -1;
    // (it opens on the asteroid's side of the Earth, with nothing to turn first: `look` in MOMENTS. For some days it had opened on the side away from it)
    { const v = ready ? await p.evaluate(() => { const m = window.__globe3d.shown().list.find(q => q.text === 'Chicxulub impact'); return m && { facing: m.f, x: m.x, y: m.y }; }) : null;
      ok('the globe opens looking at the moment’s own mark, the asteroid’s', !!v && v.facing > 0.9, JSON.stringify(v)); }
    ok('motion on: the living globe turns by itself, and its loop runs at most once a screen refresh, so the page never freezes', ready && runs > 0 && runs <= ms / 1000 * 90 && c.frames > a.frames,
      JSON.stringify({ runs, ms, drawn: a && c ? c.frames - a.frames : null }));
    // its slow turn goes by the time passed, never faster than its rate (0.35 of a turn a minute ÷ 60: about 2° a second), whatever the screen's
    // refresh; a step a frame had turned it twice as fast on a phone that refreshes 120 times a second
    { const az = q => Math.atan2(q[0], q[2]), c0 = ready ? await p.evaluate(() => window.__globe3d.cam()) : null, s1 = Date.now(); await p.waitForTimeout(2000);
      const c1 = ready ? await p.evaluate(() => window.__globe3d.cam()) : null, sec = (Date.now() - s1) / 1000;
      let d = c0 && c1 ? Math.abs(az(c1) - az(c0)) : -1; if (d > Math.PI) d = 2 * Math.PI - d;
      ok('motion on: the slow turn goes by the time passed, never faster than about 2° a second', d > 0 && d <= 1.25 * 0.35 * 2 * Math.PI / 60 * sec, JSON.stringify({ deg: +(d * 180 / Math.PI).toFixed(3), sec })); }
    await ctx.close(); }
  // STEADY (24 Dec 2026: “Needs to run smoothly in browser”). The globe's moments are made off the page; once it stands still nothing is drawn and no frame runs; while a finger turns it nothing is made, nothing is read back from
  // the chip or a canvas, and nothing new is sent to it; and the small animals under it are painted once, as pictures, only those in sight, after the Earth is there
  if (run('steady')) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    await p.addInitScript(() => { const N = window.__n = { jobs: 0, back: 0, sent: 0, before: 0 }, on = (P, L, k) => { for (const n of L) { const o = P[n]; P[n] = function (...a) { N[k]++; return o.apply(this, a); }; } };
      on(WebGL2RenderingContext.prototype, ['readPixels', 'getError'], 'back'); on(CanvasRenderingContext2D.prototype, ['getImageData'], 'back'); on(WebGL2RenderingContext.prototype, ['texSubImage2D', 'bufferData', 'linkProgram'], 'sent');
      // (each picture, by the array it is sent from: how often it goes to the chip)
      const went = new Map(), sub = WebGL2RenderingContext.prototype.texSubImage2D; WebGL2RenderingContext.prototype.texSubImage2D = function (...a) { const d = a[8]; if (ArrayBuffer.isView(d) && a[4] >= 512 && a[5] >= 256) went.set(d, (went.get(d) || 0) + 1); return sub.apply(this, a); }; window.__twice = () => ({ pictures: went.size, twice: [...went.values()].filter(n => n > 1).length });
      const w = setInterval(() => { const W = window.WorldMap; if (!W || !W.globeCoastJob) return; clearInterval(w); on(W, ['globeCoastJob', 'globeLayersJob'], 'jobs'); }, 5); });
    await p.goto(url + '#/globe3d/66'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }); 
    // (each has its picture as a file, there with the Earth, and no body is sculpted for the row: only the one a pointer is on comes alive)
    const tiles = () => p.evaluate(() => { const u = document.querySelector('.scenes ul').getBoundingClientRect(), L = [...document.querySelectorAll('.scenes a.beast')].map(a => { const r = a.getBoundingClientRect(), i = a.querySelector('.tile img'); return { seen: r.left < u.right - 4 && r.right > u.left + 4, pic: !!i && i.complete && i.naturalWidth > 20 && getComputedStyle(i).visibility === 'visible', n: a.querySelectorAll('canvas').length }; }); return { seen: L.filter(q => q.seen).length, bare: L.filter(q => q.seen && !q.pic).length, busy: L.filter(q => q.n).length, of: L.length, bad: L.filter(q => !q.pic).length }; });
    await p.waitForTimeout(300); const soon = await tiles(); await p.waitForTimeout(8000); const row = await tiles();
    ok('steady: the small animals under the globe have their pictures as soon as the Earth is there, and no body is sculpted for them', soon.seen >= 1 && !soon.bare && !soon.busy && !row.bad && !row.busy && row.of > 20, JSON.stringify([soon, row]));
    { const L = p.locator('.scenes a.beast').filter({ visible: true }), one = L.nth(await L.evaluateAll(E => { const u = document.querySelector('.scenes ul').getBoundingClientRect(), W = E.map(a => { const r = a.getBoundingClientRect(); return Math.min(r.right, u.right) - Math.max(r.left, u.left); }); return W.indexOf(Math.max(...W)); }));  /* (the one most in view: on a phone none may be whole, and one out of sight rightly stays asleep) */ await one.evaluate(a => a.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })));
      const alive = await one.locator('canvas[data-drawn]').waitFor({ state: 'attached', timeout: 60000 }).then(() => true, () => false), hid = await one.evaluate(a => getComputedStyle(a.querySelector('.tile img')).visibility); await one.evaluate(a => a.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))); await p.waitForTimeout(600); const back = await tiles();
      ok('steady: the animal a pointer is on comes alive in its picture’s place, and is a picture again when the pointer goes', alive && hid === 'hidden' && !back.busy && !back.bare, JSON.stringify({ alive, hid, back })); }
    await p.waitForTimeout(2500);
    const at = () => p.evaluate(() => { const f = window.__globe3d.perf(); return { ran: f.frames + f.idle, frames: f.frames, raised: f.raised, builds: f.builds.length, ...window.__n }; }), a = await at(); await p.waitForTimeout(2500); const c = await at();
    ok('steady: a globe that stands still draws nothing and runs no frame', c.ran === a.ran && c.back === a.back && c.sent === a.sent, JSON.stringify([a, c]));
    ok('steady: the moments are made off the page, and the ground’s corners are shared', c.jobs === 0 && c.builds >= 1 && await p.evaluate(() => { const f = window.__globe3d.perf(), W = window.WorldMap._seaWorker(); return W.on && Object.keys(f.parts).length > 5 && f.verts < f.tris; }), JSON.stringify(c));
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }), from = await p.evaluate(() => window.__globe3d.cam()); await touch('touchStart', [[120, 380]]); for (let i = 1; i <= 30; i++) { await touch('touchMove', [[120 + i * 5, 380 + i]]); await p.waitForTimeout(16); }
    const d = await at(), to = await p.evaluate(() => window.__globe3d.cam()); await touch('touchEnd', []);
    ok('steady: while a finger turns the globe nothing is made, read back or sent to the graphics chip: only the view moves (the ground’s heights were worked out once, for the moment shown)', d.frames > c.frames && d.builds === c.builds && c.raised >= 1 && d.raised === c.raised && d.back === c.back && d.sent === c.sent && Math.hypot(...to.map((v, i) => v - from[i])) > 0.1, JSON.stringify([c, d, from, to]));
    // (the first small Earth was let go of while the painter still held it, and went to the chip once more with whatever frame came next: under a finger, as often as not)
    const sent = await p.evaluate(() => window.__twice()); ok('steady: no picture of a moment is sent to the graphics chip twice', sent.pictures >= 4 && !sent.twice, JSON.stringify(sent)); await ctx.close(); }
  // THE GRAPHICS CHIP: a phone may take it from a page in the background and give it back, and a browser keeps sixteen contexts at the most: each picture comes back by itself, and a globe that has been left holds none
  if (run('chip')) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await ctx.newPage();
    await p.addInitScript(() => { const G = HTMLCanvasElement.prototype.getContext, L = window.__gl = []; HTMLCanvasElement.prototype.getContext = function (k, o) { const c = G.call(this, k, o); if (c && /webgl/.test(k) && !L.includes(c)) L.push(c); return c; }; });
    const globe = async () => { await p.waitForFunction(() => document.querySelector('.g3-canvas') && window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }); await p.waitForTimeout(500); await still(); }, perf = () => p.evaluate(() => { const f = window.__globe3d.perf(); return { frames: f.frames, ran: f.frames + f.idle, px: f.px }; });
    const still = async () => { for (let i = 0, was = -1; i < 40; i++) { const f = (await perf()).ran; if (f === was) return true; was = f; await p.waitForTimeout(1500); } return false; };
    // (the Earth as it is on the screen, not as a hook would draw it: how much of the middle of it is lit)
    const clip = { x: 95, y: 260, width: 200, height: 150 }, lit = async () => { const s = (await p.screenshot({ clip })).toString('base64'); return p.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0); const d = q.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] > 150) n++; return +(n / d.length * 4).toFixed(3); }, s); };
    await p.goto(url + '#/globe3d/66'); await globe(); const a = await perf(), l0 = await lit(); await p.evaluate(() => { window.__globe3d.octaves(0); }); await p.waitForTimeout(500); const rested = await still(), c = await perf();
    ok('chip: a change made while the globe stands still is painted, sharp, and then it rests again', c.frames > a.frames && c.px === a.px && rested, JSON.stringify([a, c]));
    await p.evaluate(async () => { const g = window.__gl.find(g => g.canvas.isConnected && g.canvas.className === 'g3-canvas'), x = g.getExtension('WEBGL_lose_context'), wait = ms => new Promise(r => setTimeout(r, ms)); x.loseContext(); await wait(800); x.restoreContext(); await wait(500); }); const again = await still(), l1 = await lit();
    ok('chip: the Earth comes back by itself when the graphics chip was taken away and given back, and rests again', l0 > 0.6 && Math.abs(l1 - l0) < 0.05 && again, JSON.stringify([l0, l1, again]));
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { location.hash = '#/site/kemkem'; }); await p.waitForFunction(() => !document.querySelector('.g3-canvas')); await p.evaluate(() => { location.hash = '#/globe3d/66'; }); await globe(); }
    const held = await p.evaluate(() => { const L = window.__gl.filter(g => /g3-canvas/.test(g.canvas.className)); return { made: L.length, alive: L.filter(g => !g.isContextLost()).length }; }); ok('chip: a globe that has been left gives its graphics context back', held.made === 3 && held.alive === 1, JSON.stringify(held));
    /* (a visit with motion: for less motion the ground is painted into the one still picture, and there is no ground of its own to lose) */ const cm = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), m = await cm.newPage(); await m.addInitScript(() => { const G = HTMLCanvasElement.prototype.getContext, L = window.__gl = []; HTMLCanvasElement.prototype.getContext = function (k, o) { const c = G.call(this, k, o); if (c && /webgl/.test(k) && !L.includes(c)) L.push(c); return c; }; }); await m.goto(url + '#/diorama/hellcreek/at/67/above'); const land = () => m.waitForFunction(() => { const c = document.querySelector('.dio-earth'), g = c && window.__gl.find(g => g.canvas === c); return g && !g.isContextLost() && c.width > 100; }, null, { timeout: 120000 }).then(() => true, () => false), first = await land();
    await m.evaluate(() => { const g = window.__gl.find(g => g.canvas === document.querySelector('.dio-earth')); if (g) g.getExtension('WEBGL_lose_context').loseContext(); }); await m.waitForTimeout(600); const second = await land(); ok('chip: the lit ground of a scene comes back too, on a new one', first && second, JSON.stringify([first, second])); await cm.close(); await ctx.close(); }
  // THE PACE of everything that moves, by a clock of its own (scripts/pace.mjs): softer on a slow device, sharp again when it can be, and a screen of thirty pictures a second is no slow device
  if (run('pace')) { const r = require('child_process').spawnSync('node', [path.join(__dirname, 'pace.mjs')], { encoding: 'utf8' }); ok('pace: every law of it holds (node app/scripts/pace.mjs)', r.status === 0, (r.stdout + r.stderr).split('\n').filter(l => !l.startsWith('ok ')).join(' | ').slice(0, 600)); }
  // THE ANIMALS' TILES: every one has its picture, painted from the animal as it is drawn now (scripts/tiles.mjs: by a hash of its sheet and its body, not by a date)
  if (run('tiles')) { const { stale } = await import(require('url').pathToFileURL(path.join(__dirname, 'tiles.mjs')).href), S = await stale();
    ok('tiles: each of the ' + S.of + ' small animals has its picture, and none is older than what the animal is drawn from (node app/scripts/tiles.mjs paints those that are)', S.of > 80 && !S.bad.length, S.bad.slice(0, 12).join(' | '));
    ok('tiles: so has every animal of the ' + S.kept.meet + ' kept pictures on the family pages (node app/scripts/meet.cjs <id> paints them)', S.kept.meet > 180 && !S.meet.length, S.meet.slice(0, 12).join(' | '));
    ok('tiles: and each of the ' + S.kept.doors + ' scenes’ small pictures shows its animals as they are now (node app/scripts/doors.cjs <id>)', S.kept.doors > 20 && !S.doors.length, S.doors.slice(0, 12).join(' | ')); }
  // reduced motion: no fly-in, and the clock stays still
  if (run('less-motion')) { const ctx = await b.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(url + '#/site/kemkem'); await p.waitForTimeout(2500);
    const a = await p.screenshot(); await p.waitForTimeout(1200); const c = await p.screenshot();
    ok('reduced motion: the scene holds still', Buffer.compare(a, c) === 0); await ctx.close(); }
  // QUIET: a page asks for nothing that is not there, and no painter complains. (Every place but the Kem Kem asked for two pictures of its Earth that were never made; and for less motion the children's painter was told what was meant for the animals')
  if (run('quiet')) { for (const less of [false, true]) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: less ? 'reduce' : 'no-preference' }), lost = [], opens = {}; let i = 0; const SITES = require('../src/content/sites.json');
      await Promise.all([0, 1, 2].map(async () => { const p = await ctx.newPage(); let at = ''; p.on('response', r => { if (r.status() >= 400) lost.push(at + ' ' + r.url().replace(url, '')); }); while (i < SITES.length) { const q = SITES[i++]; at = q.id; await p.goto('about:blank'); await p.goto(url + '#/site/' + q.id); await p.waitForSelector('.site .bar', { timeout: 60000 }); await p.waitForTimeout(700); opens[q.id] = await p.evaluate(() => [document.querySelectorAll('.earth').length, document.querySelectorAll('.where').length, [...document.querySelectorAll('.earth img, .where img')].filter(e => e.complete && !e.naturalWidth).length].join()); } await p.close(); }));
      const odd = SITES.filter(q => opens[q.id] !== (q.earth ? (less ? '0,1,0' : '1,1,0') : '0,0,0')).map(q => q.id + ' ' + opens[q.id]);
      ok('quiet: every place asks only for what is there' + (less ? ', for less motion too' : '') + ', and only one whose Earth has been painted opens with it and has a button to see it again', SITES.length > 20 && !lost.length && !odd.length, JSON.stringify([lost.slice(0, 6), odd.slice(0, 6)])); await ctx.close(); }
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), said = [], seen = []; await ctx.addInitScript(() => localStorage.setItem('before-us-walkers', JSON.stringify({ kids: ['big', 'middle', 'little'], dog: 'declan', looks: {} })));
    for (const id of ['raptors/velociraptor', 'horned/triceratops', 'giant-mammals/woolly-mammoth', 'sauropods/patagotitan']) { const p = await ctx.newPage(); p.on('console', m => { if (/WebGL|uniform|GL_INVALID/.test(m.text()) && !/GPU stall/.test(m.text())) said.push(id + ' ' + m.text().slice(0, 140)); }); await p.goto(url + '#/family/' + id); const there = await p.waitForSelector('canvas.fam-big[data-drawn=true]', { timeout: 120000 }).then(() => true, () => false); await p.waitForTimeout(4000);
      if (there) seen.push(await p.evaluate(() => document.querySelector('canvas.fam-big').dataset.scene)); await p.close(); }
    ok('quiet: for less motion a family’s picture is painted without a complaint from the graphics chip', seen.length === 4 && !said.length, JSON.stringify([seen, said.slice(0, 4)])); await ctx.close(); }
  if (run('deck')) { const ctx = await b.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(url + '#/events/cretaceous'); await p.waitForTimeout(1200);
    ok('reduced motion: a painting opens at rest, its beats as numbered marks beside its label', await p.locator('.plate.still .plate-frame.done').count() === 1 && await p.locator('.plate-mark').count() === require('../src/content/events.json').find(e => e.id === 'cretaceous').beats.length && await p.locator('.plate-cap').count() === 0);
    await ctx.close(); }
  if (run('panoramas')) { const ctx = await b.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(), hint = {};   // the periods as panoramas
    for (const [id, want] of [['devonian', 'to the left'], ['permian', 'to the right'], ['triassic', 'both ways']]) {
      await p.goto(url + '#/events/period-' + id); await p.reload(); await p.waitForTimeout(1200);
      hint[id] = (await p.locator('.plate-hint').innerText().catch(() => '')).includes(want) && await p.locator('.plate-frame.pano').count() === 1 && await p.locator('.plate-mini .win').count() === 1; }
    ok('periods: each opens as a panorama with its strip below, and says which way the land runs on (Devonian left, Permian right, Triassic both)', Object.values(hint).every(Boolean), JSON.stringify(hint));
    const pic = await p.locator('.plate-pic').boundingBox(), x0 = await p.locator('.plate-move').getAttribute('data-x');
    await p.mouse.move(pic.x + pic.width / 2, pic.y + pic.height / 2); await p.mouse.down(); await p.mouse.move(pic.x + pic.width / 2 - 250, pic.y + pic.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300);
    const x1 = await p.locator('.plate-move').getAttribute('data-x');
    ok('periods: dragging the painting looks along the panorama', +x1 > +x0, x0 + ' → ' + x1);
    { const n = require('../src/content/events.json').find(e => e.id === 'period-triassic').key.length, all = require('../src/content/events.json').filter(e => e.kind === 'period');
      await p.getByRole('button', { name: /Key/ }).click(); await p.waitForTimeout(200);
      const dots = await p.locator('.plate-key-dot').count(); await p.locator('.plate-key-dot').nth(3).hover(); await p.waitForTimeout(150);
      const tip = await p.locator('.plate-key-tip').innerText().catch(() => ''), list = await p.locator('.plate-key-list li').count();
      ok('periods: every plate has a numbered key; “Key” shows a dot for each creature and plant, a hover names it, and the glossary lists them all',
        all.every(e => e.key && e.key.length >= 4 && e.key.every(k => k.name && k.text && k.x >= 0 && k.x <= 1 && k.y >= 0 && k.y <= 1)) && dots === n && list === n && tip.length > 10, JSON.stringify({ dots, n, list, tip }));
      await p.getByRole('button', { name: /Hide the key/ }).click(); }
    await p.getByRole('button', { name: /Widen to the whole panorama/ }).click(); await p.waitForTimeout(400);
    ok('periods: “Widen” shows the whole panorama at once', await p.locator('.plate-frame.wide').count() === 1 && await p.locator('.plate.has-wide').count() === 1);
    await ctx.close(); }
  // the living globe (Globe3D.tsx, a pilot): this atlas's own evidence in three.js, at any moment from 540 million years ago
  if (run('globe')) for (const [dev, vp, mob] of [['desktop', { width: 1000, height: 640 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' }); const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url);   // the standard view: an empty address opens the living globe
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }).then(() => true, () => false);
    // (the two older views: quiet words in a wide screen's header, one tap away; on a phone, where the judges of 17 Dec 2026 found the words meant
    //  nothing to a newcomer at the head of the screen, they are in About, in a sentence that says what each is)
    const v0 = await p.evaluate(() => ({ hash: location.hash, links: [...document.querySelectorAll('.g3-views a')].map(a => [a.textContent, a.getAttribute('href'), a.getClientRects().length > 0]) }));
    const pr = ready ? await p.evaluate(() => window.__globe3d.probe()) : null;
    ok(dev + ': the living globe draws the Earth 66 million years ago, lit, in the space between the title and the controls', ready && pr && pr.lit > 0.12 && pr.lit < 0.8 && pr.rgb && pr.rgb.some(v => v > 30),
      JSON.stringify(pr));
    // on a phone the Earth has most of the screen (Evan, 13 Dec 2026, from a phone: “The main view for the 3d globe is pretty bad”; it had 250 px
    // between a tall title and a tall time panel, and sat under the climate line): most of the width, below the title, above the time panel
    if (mob && ready) { const lay = await p.evaluate(() => { const l = window.__globe3d.light(), d = window.devicePixelRatio, st = getComputedStyle(document.querySelector('.g3'));
        return { top: Math.round((l.h - l.box[3]) / d), bot: Math.round((l.h - l.box[1]) / d), d: Math.round(2 * l.r / d), head: parseFloat(st.getPropertyValue('--g3-top')),
          foot: innerHeight - parseFloat(st.getPropertyValue('--g3-foot')), w: innerWidth }; });
      ok(dev + ': on a phone the Earth fills most of the width, below the title and above the time panel', lay.d >= 0.72 * lay.w && lay.top >= lay.head - 6 && lay.bot <= lay.foot + 6, JSON.stringify(lay)); }
    // the first screen says what this is, in a sentence, and what to try first (the share eval, 16 Dec 2026: no word said it). Since 17 Dec 2026
    // the line under the period is the moment's own (“The Earth, then”), from the first frame, so the sentence that says what this is sits with
    // the hint in one pill above the time panel: a phone's header holds one paragraph, never two. The pill goes at the first touch, key or wheel
    // (a first visit's words), so the Earth keeps the screen; the moment's line stays; the pill lies on none of the Earth's controls
    { const seen = () => p.evaluate(() => { const v = e => !!e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.5, i = document.querySelector('.g3-hint .g3-intro'), h = document.querySelector('.g3-hint'), l = document.querySelector('.g3-when .g3-lede');
        const hr = h && h.getBoundingClientRect(), tr = document.querySelector('.g3-time').getBoundingClientRect();
        return { intro: v(i) ? i.textContent : '', hint: v(h) ? h.textContent : '', above: !!hr && hr.bottom <= tr.top - 4, inside: !!hr && hr.left >= 0 && hr.right <= innerWidth, size: i ? parseFloat(getComputedStyle(i).fontSize) : 0,
          lede: v(l) ? l.textContent : '', prose: document.querySelectorAll('.g3-when p, .g3-when .g3-intro, .g3-when .g3-climrow').length }; });
      const f0 = await seen(); await p.keyboard.press('Shift'); await p.waitForTimeout(700); const f1 = await seen();
      const said = s => s.split(/(?<=[.!?:])\s+/).some(x => x.split(/\s+/).length >= 6 && /\b(earth|planet|globe)\b/i.test(x) && /\b(evidence|lived|where)\b/i.test(x));
      ok(dev + ': the first screen says what this is in a sentence a child can read, and what to try first, in one pill above the time panel; the pill goes at the first key or touch, and the moment’s own line stays under the period',
        said(f0.intro) && f0.size >= 13 && /Drag the timeline/.test(f0.hint) && /Tap the globe/.test(f0.hint) && f0.above && f0.inside && !f1.hint && !f1.intro
          && /warmer than today/.test(f0.lede) && f1.lede === f0.lede && f0.prose === 0, JSON.stringify({ f0, f1 })); }
    // (Evan, 22 Dec 2026: “Why is … the old globe still accessible”: no way to the classic view or the drawn globe is offered, in the header or in
    //  About; a browser that cannot draw the living globe is still offered them, checked below. About is opened after the first screen's own check)
    { let old = null; if (ready) { await p.locator('.g3-about').click(); await p.waitForSelector('.g3-how [data-how]', { timeout: 8000 }).catch(() => {});
        old = await p.evaluate(() => [...document.querySelectorAll('a')].map(a => a.getAttribute('href') || '').filter(h => /dino-explorer\.html|^#\/at\//.test(h)));
        await p.locator('.g3-how .x').click(); await p.waitForTimeout(250); }   // (its ✕: on a phone the card stands in the time panel's place, the About button under it)
      ok(dev + ': the site opens on the living globe, 66 million years ago, and nothing leads to the older views, in the header or in About', v0.hash === '#/globe3d/66' && !v0.links.length && old && !old.length, JSON.stringify({ v0, old })); }
    // the time panel is three rows (Evan, 15 Dec 2026: “Fix the time controls”): the bar with ▶ and its “?”, the chapters, and one row of buttons;
    // the moments are always the first thing “Take me to…” offers, and sit beside the title on no screen (17 Dec 2026: the moment's own line took
    // their place under the title; they repeated the bar's marks and these first offers)
    { const tp = await p.evaluate(() => ({ scenes: document.querySelector('.g3-time .scenes').offsetHeight, h: Math.round(document.querySelector('.g3-time').getBoundingClientRect().height - document.querySelector('.g3-time .scenes').offsetHeight), side: document.querySelectorAll('.g3-moments').length,
        rows: new Set([...document.querySelectorAll('.g3-time button')].filter(b => b.offsetParent).map(b => Math.round(b.getBoundingClientRect().top / 8))).size }));
      await p.locator('.g3-findbtn:visible').first().click(); await p.waitForTimeout(200);
      tp.offer = (await p.locator('.g3-find-it').allInnerTexts()).map(x => x.split('\n')[0]); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      ok(dev + ': the time panel is small (the bar, its chapters and one row of buttons) under the row of live scenes, and the moments are the first thing “Take me to…” offers', tp.h <= 160 && tp.scenes <= (mob ? 150 : 84) && tp.side === 0
        && tp.offer.length === 8 && tp.offer[0] === 'Today' && tp.offer.includes('The asteroid') && await p.locator('.g3-find').count() === 0, JSON.stringify(tp)); }
    // a pin and a “?” take a finger's 44 px on a touch screen, unseen round the dot (the share eval: most of a phone's targets were smaller)
    if (mob && ready) { const hit = await p.evaluate(() => { const b = [...document.querySelectorAll('button.g3-mk')].find(e => e.style.visibility !== 'hidden' && e.querySelector('i'));
        if (!b) return null; const d = b.querySelector('i').getBoundingClientRect(), cx = (d.left + d.right) / 2, cy = (d.top + d.bottom) / 2, at = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === b || b.contains(h)); };
        const q = document.querySelector('.g3-q'), qa = q && getComputedStyle(q, '::after');
        return { coarse: matchMedia('(pointer: coarse)').matches, w: parseFloat(getComputedStyle(b, '::before').width), up: at(cx, cy - 19), down: at(cx, cy + 19), q: q ? q.getBoundingClientRect().width - 2 * parseFloat(qa.left) : 0 }; });
      ok(dev + ': on a touch screen a pin takes a 44 px tap round its dot, and a “?” 44 px', hit && hit.coarse && hit.w === 44 && hit.up && hit.down && hit.q >= 44, JSON.stringify(hit)); }
    ok(dev + ': the living globe offers the life of the moment', await p.locator('.g3-lifebtn').isVisible());
    // the timeline bar (Evan, 14 Dec 2026: “the slider for the timeline is still kind of not intuitive”): all of Earth's history on one bar, the
    // periods its chapters; it is the standard, says it is stretched, and puts each moment where its share of the bar says (66 million years ago
    // at the start of the Age of Mammals' share, 0.455 of the way along; it was 0.555 until the Age of Mammals and the Ice Age were given more room, 22 Dec 2026); what has not happened yet is dimmed; the zooming dial is one tap away
    { const tb = await p.evaluate(() => { const b = document.querySelector('.ts-bar'), r = b.getBoundingClientRect(), k = document.querySelector('.ts-knob').getBoundingClientRect(),
          a = document.querySelector('.ts-ahead').getBoundingClientRect();
        return { u: (k.left + k.width / 2 - r.left) / r.width, ahead: Math.abs(a.left - (k.left + k.width / 2)) < 2 && a.right >= r.right - 1, segs: document.querySelectorAll('.ts-seg').length,
          eras: [...document.querySelectorAll('.ts-eras .ts-name')].map(e => e.textContent), on: document.querySelector('.ts-eras .ts-name.on')?.textContent,
          clash: [...document.querySelectorAll('.ts-eras .ts-name')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return [q.left, q.right]; })
            .some((q, i, all) => i && q[0] < all[i - 1][1] + 4),
          help: document.querySelector('.ts-main > .g3-q')?.getAttribute('aria-label'), play: !!document.querySelector('.ts-main > .g3-play, .ts-main > button.g3-play'),
          vt: b.getAttribute('aria-valuetext'), role: b.getAttribute('role'), dial: !!document.querySelector('.td-cv') }; });
      ok(dev + ': the timeline bar is the standard: all of time on one bar, its periods as chapters (named where there is room, never one name over another), 66 million years ago where its share says, the rest of time dimmed, stretched and saying so, the zooming dial a tap away',
        !tb.dial && tb.role === 'slider' && Math.abs(tb.u - 0.455) < 0.006 && tb.ahead && tb.segs === 16 && (mob ? tb.eras.length >= 4 : tb.eras.length === 6 && tb.eras[0] === 'Precambrian') && tb.on === 'Mesozoic' && !tb.clash
        && /^How is this made\? The timeline bar/.test(tb.help || '') && tb.vt === '66 million years ago, Cretaceous', JSON.stringify(tb)); }
    // a hand on the bar: dragging moves time (older to the left); slid up off the bar it moves slower, a tenth as fast at the most; letting go near a
    // painting settles on it; the bubble over the hand names the moment, its period and its hour of Earth's day, with the painting it is near
    { const bb = await p.locator('.ts-bar').boundingBox(), y = bb.y + bb.height / 2, kx = async () => p.evaluate(() => { const k = document.querySelector('.ts-knob').getBoundingClientRect(); return k.left + k.width / 2; });
      const tNow = () => p.evaluate(() => +document.querySelector('.ts-bar').getAttribute('aria-valuenow')), x0 = await kx();
      await p.mouse.move(x0, y); await p.mouse.down(); for (let i = 1; i <= 5; i++) await p.mouse.move(x0 - i * 8, y); await p.waitForTimeout(60); const t1 = await tNow(), dx1 = x0 - await kx();
      for (let i = 1; i <= 5; i++) await p.mouse.move(x0 - 40, y - i * 40); await p.waitForTimeout(60); const bub = await p.locator('.ts-bub').innerText().catch(() => '');
      const x2 = await kx(); await p.mouse.move(x0 - 140, y - 200); await p.waitForTimeout(60); const dx2 = x2 - await kx(); await p.mouse.up();
      await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 240000 }).catch(() => {});
      // (the Permian painting, 285 million years ago: hovered, then let go of near it)
      const pm = await p.evaluate(() => { const k = document.querySelector('.ts-mk.painting[data-label^="The Permian"]').getBoundingClientRect(); return k.left + k.width / 2; });
      let hov = '';
      if (!mob) { await p.mouse.move(pm, y); await p.waitForTimeout(200); hov = await p.evaluate(() => { const b = document.querySelector('.ts-bub'); return b ? b.innerText + ' | ' + (b.querySelector('img')?.getAttribute('src') || '') : ''; }); }
      const k2 = await kx(); await p.mouse.move(k2, y); await p.mouse.down(); await p.mouse.move((k2 + pm) / 2, y); await p.mouse.move(pm, y); await p.mouse.up();   // (on a phone the Emeishan eruptions lie 6 px on: let go on the painting itself)
      await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 240000 }).catch(() => {});
      const t3 = await tNow();
      ok(dev + ': dragging the timeline bar moves time, older to the left, slower when the hand slides up (a tenth as fast), and the bubble says where and when',
        t1 > 66 && Math.abs(dx1 - 40) < 3 && dx2 > 8 && dx2 < 14 && /million years ago/.test(bub) && /Earth’s history as one day: \d+:\d\d(:\d\d)? pm/.test(bub) && /tenth/.test(bub), JSON.stringify({ t1, dx1, dx2, bub }));
      ok(dev + ': letting go of the timeline bar near a painting settles on it' + (mob ? '' : ', and hovering shows it, small, with its time and period'), t3 === 285
        && (mob || (/The Permian/.test(hov) && /285 million years ago/.test(hov) && /Permian/.test(hov) && /painted\/thumbs\/period-permian\.jpg$/.test(hov))), JSON.stringify({ t3, hov })); }
    // true scale: the same bar as it really is, the share of each part said in words; the choice is kept on the device
    { await p.click('.ts-main > .g3-q'); await p.waitForTimeout(200); const part = await p.locator('.g3-how').innerText().catch(() => '');
      await p.locator('.g3-howbtns button', { hasText: 'True scale' }).click(); await p.waitForTimeout(900);
      const tr = await p.evaluate(() => { const r = document.querySelector('.ts-bar').getBoundingClientRect(), k = document.querySelector('.ts-knob').getBoundingClientRect(),
          cam = document.querySelector('.ts-seg[data-name="Cambrian"]').getBoundingClientRect();
        return { u: (k.left + k.width / 2 - r.left) / r.width, t: +document.querySelector('.ts-bar').getAttribute('aria-valuenow'), cam: (cam.left - r.left) / r.width, words: document.querySelector('.ts-eras').innerText, kept: localStorage.getItem('beforeus.globe3d.truescale') }; });
      tr.part = /The timeline bar/.test(part) && /stretched/.test(part) && /The zooming dial/.test(part); tr.closed = await p.locator('.g3-how').count() === 0;
      await p.locator('.ts-truthrow button.link', { hasText: 'Back to the stretched bar' }).click(); await p.waitForTimeout(900);
      ok(dev + ': the bar’s “?” opens how the bar is made, with “True scale” in it, which shows the bar as it really is (the Cambrian 88% of the way along) and says how thin the last parts are; the choice is kept on the device',
        Math.abs(tr.u - (4567 - tr.t) / 4567) < 0.004 && Math.abs(tr.cam - 0.882) < 0.008 && /88% of the bar/.test(tr.words) && /last 1\.4%/.test(tr.words) && /1\/[\d,]+ of a pixel/.test(tr.words) && tr.kept === '1' && tr.part && tr.closed
        && await p.evaluate(() => localStorage.getItem('beforeus.globe3d.truescale')) === '0', JSON.stringify(tr)); }
    // the keys: End is today, Home the Earth's birth, Page Down the next chapter (from the Earth's birth, the Archean)
    { const vn = () => p.evaluate(() => +document.querySelector('.ts-bar').getAttribute('aria-valuenow'));
      await p.focus('.ts-bar'); await p.keyboard.press('End'); const e0 = await vn(); await p.keyboard.press('Home'); const e1 = await vn();
      await p.keyboard.press('PageDown'); const e2 = await vn(), vt = await p.locator('.ts-bar').getAttribute('aria-valuetext');
      ok(dev + ': the timeline bar answers the keys: End today, Home the Earth’s birth, Page Down the next chapter', e0 === 0 && e1 === 4567 && e2 > 4000 && e2 < 4031 && /Eoarchean/.test(vt || ''), JSON.stringify({ e0, e1, e2, vt })); }
    // the names under the bar zoom it (Evan, 16 Dec 2026, of the classic view's range chips: “select the different periods to quickly change the
    // range of the slider? That's convenient”): “Mesozoic” makes the bar the Mesozoic, its names its periods, the moment kept where it is; “Jurassic”
    // its epochs; “‹” back up; a stretch the moment is not in takes it to the stretch's middle; a moment moved outside by another way zooms the bar
    // out to fit it; in a zoom, Home and End are its ends and Escape zooms out
    { const go = async t => { await p.evaluate(t => { location.hash = '#/globe3d/' + t; }, t); await p.waitForFunction(t => window.__globe3d.ready() && window.__globe3d.t() === t, t, { timeout: 240000 }).catch(() => {}); };
      const rd = () => p.evaluate(() => { const b = document.querySelector('.ts-bar'), k = document.querySelector('.ts-knob').getBoundingClientRect(), r = b.getBoundingClientRect();
        return { min: +b.getAttribute('aria-valuemin'), max: +b.getAttribute('aria-valuemax'), now: +b.getAttribute('aria-valuenow'), u: +((k.left + k.width / 2 - r.left) / r.width).toFixed(3),
          names: [...document.querySelectorAll('.ts-eras .ts-name')].map(e => e.textContent), up: document.querySelector('.ts-eras .ts-up')?.textContent || '' }; });
      const name = async n => { await p.locator('.ts-eras .ts-name', { hasText: new RegExp('^' + n + '$') }).click(); await p.waitForTimeout(800); return rd(); };
      await go(150); const z0 = await rd(), z1 = await name('Mesozoic'), z2 = await name('Jurassic');
      await p.click('.ts-eras .ts-up'); await p.waitForTimeout(800); const z3 = await rd(); await p.click('.ts-eras .ts-up'); await p.waitForTimeout(800); const z4 = await rd();
      const z5 = await name('Paleozoic'); await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 240000 }).catch(() => {});
      await go(66); const z6 = await rd(); await name('Mesozoic'); await p.focus('.ts-bar'); await p.keyboard.press('Home'); await p.waitForTimeout(300); const h = await rd();
      await p.keyboard.press('End'); await p.waitForTimeout(300); const e = await rd(); await p.keyboard.press('Escape'); await p.waitForTimeout(800); const z7 = await rd();
      const zz = { z0, z1, z2, z3, z4, z5, z6, h: h.now, e: e.now, z7 };
      ok(dev + ': the names under the timeline bar zoom it: the Mesozoic to its periods, the Jurassic to its epochs, “‹” back up; a stretch the moment is not in takes it there; a moment moved outside zooms the bar out; Home, End and Escape work inside a zoom',
        z0.min === 0 && z0.max === 4567 && z1.min === 66 && z1.max === 252 && z1.now === 150 && ['Jurassic', 'Cretaceous'].every(n => z1.names.includes(n)) && /^‹/.test(z1.up)
        && z2.min === 143 && z2.max === 201 && z2.now === 150 && z2.names.includes('Late Jurassic') && Math.abs(z2.u - (201 - 150) / 58) < 0.01
        && z3.min === 66 && z3.max === 252 && z4.max === 4567 && !z4.up && z5.min === 252 && z5.max === 539 && z5.now < 539 && z5.now > 252 && z5.names.includes('Permian')
        && z6.max === 4567 && z6.now === 66 && h.now === 252 && e.now === 66 && z7.max === 4567, JSON.stringify(zz)); }
    // the zooming dial, one tap away and remembered on the device
    await p.evaluate(() => { location.hash = '#/globe3d/66'; }); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 66, null, { timeout: 240000 }).catch(() => {});
    await p.click('.ts-main > .g3-q'); await p.locator('.g3-howbtns button', { hasText: 'The zooming dial' }).click(); await p.waitForTimeout(400);
    ok(dev + ': “The zooming dial”, in the bar’s “?”, swaps the timeline bar for the zooming dial, remembered on the device', await p.locator('.td-cv').count() === 1 && await p.locator('.ts-bar').count() === 0
      && await p.evaluate(() => localStorage.getItem('beforeus.globe3d.timebar')) === 'ruler');
    // the time dial: the ruler ends at today, with nothing drawn past it (no dark block), and where its bands run on past the dial's edge
    // they fade out there; on a phone the row of moments scrolls sideways and fades only at an edge that has more beyond it
    { const dl = await p.evaluate(() => { const c = document.querySelector('.td-cv'), g = c.getContext('2d'), k = c.width / c.clientWidth, y = Math.round(58 * k);
        const a = x => g.getImageData(Math.round(x * k), y, 1, 1).data[3]; const w = c.clientWidth;
        let xn = -1; for (let x = w - 1; x > w * 0.5; x--) if (a(x) > 0) { xn = x; break; }
        return { past: a(Math.min(w - 2, xn + 6)), edge: a(1), inner: a(40), xn, w }; });
      ok(dev + ': the time dial ends at today with nothing drawn past it, and its bands fade at an edge where they run on', dl.xn > dl.w * 0.85 && dl.xn < dl.w - 8 && dl.past === 0 && dl.edge < dl.inner * 0.5, JSON.stringify(dl)); }
    await p.click('.td-zoom .g3-swap'); await p.waitForTimeout(400);
    ok(dev + ': “Timeline bar” brings the bar back', await p.locator('.ts-bar').count() === 1 && await p.evaluate(() => localStorage.getItem('beforeus.globe3d.timebar')) === 'scrub');
    // the layer switches: one button opens a panel of them, each with a line on what it shows, on screen; Escape closes it
    // (a phone's time panel is hidden 0.2 s after the sheet opens, `visibility 0s .2s`, as it fades: a wait of 200 ms read it at that very instant, and one
    //  whole run in many failed there, 21 Dec 2026; a wait of 600 ms failed once more the same day, because the page's own clock runs behind the wall's
    //  when headless frames are slow. So the check waits for the state itself, at most 8 s, and then holds it: the sheet on the screen, the time panel gone)
    await p.click('.g3-laybtn');
    await p.waitForFunction(() => { const g = document.querySelector('.g3-layers'); if (!g) return false; const sh = g.closest('.g3-laysheet');
      return !sh || (sh.getBoundingClientRect().bottom <= innerHeight && getComputedStyle(document.querySelector('.g3-time')).visibility === 'hidden'); }, null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(300);
    // (grouped: the main switches first, the rest under a quiet “More layers”, which opens them all; the share eval, 16 Dec 2026, found seventeen at once)
    const main = await p.evaluate(() => { const g = document.querySelector('.g3-layers'); return g ? { n: g.querySelectorAll('.g3-layer').length, more: !!g.querySelector('.g3-laymore'),
      // (on a phone the panel is a sheet in the time panel's place, so there it must lie on the screen; on a wide screen, above the time panel)
      fits: g.closest('.g3-laysheet') ? g.closest('.g3-laysheet').getBoundingClientRect().bottom <= innerHeight && getComputedStyle(document.querySelector('.g3-time')).visibility === 'hidden'
        : g.getBoundingClientRect().bottom <= (document.querySelector('.g3-time') || document.body).getBoundingClientRect().top + 2,
      read: g.closest('.g3-laysheet') ? { bottom: Math.round(g.closest('.g3-laysheet').getBoundingClientRect().bottom), screen: innerHeight, time: getComputedStyle(document.querySelector('.g3-time')).visibility } : null,
      names: [...g.querySelectorAll('.g3-layer > button')].map(b => b.getAttribute('aria-label')) } : null; });
    if (main && main.more) { await p.click('.g3-laymore'); await p.waitForTimeout(200); }
    const lay = await p.evaluate(() => { const g = document.querySelector('.g3-layers'); if (!g) return null; const r = g.getBoundingClientRect(), bs = [...g.querySelectorAll('.g3-layer > button:not(.g3-q)')], qs = g.querySelectorAll('.g3-layer > .g3-q').length;
      return { n: bs.length, notes: bs.filter(b => b.querySelector('small') && b.querySelector('small').textContent.length > 8).length, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0, rocks: bs.some(b => b.getAttribute('aria-label') === 'Climate rocks'), qs }; });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(dev + ': the living globe’s layers are one button and a panel of switches, each saying what it shows, on screen, closed by Escape', lay && lay.n >= 10 && lay.notes === lay.n && lay.qs === lay.n && lay.on && lay.rocks && await p.locator('.g3-layers').count() === 0, JSON.stringify(lay));
    ok(dev + ': the Layers panel opens on its main switches (names, places, life, waters, ice, plates, fossils, beneath the ground), all above the time panel (on a phone, in a sheet in its place), and “More layers” opens the other nine',
      main && main.more && main.n === 8 && main.fits && ['Names', 'Life', 'Fossil finds', 'Beneath the ground'].every(w => main.names.includes(w)) && !main.names.includes('Empires') && lay && lay.n === 17, JSON.stringify(main));
    // the Layers panel on a phone is a sheet (the blind judges, 17 Dec 2026: lying over the Earth it hid what a switch did, and the globe's names showed
    // through it): titled, saying how many are on in words, closed by its ✕, the Earth whole above it AS THE PAGE SHOWS IT (a fully opaque sheet made
    // headless Chromium leave the Earth's top half undrawn while the frame read back from the graphics chip was whole, so the page's own picture is read),
    // and a switch is seen to work while the sheet stays
    if (mob) { await p.click('.g3-laybtn'); await p.waitForSelector('.g3-laysheet', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700);
      const disc = () => p.evaluate(() => { const g = window.__globe3d, l = g.light(), d = devicePixelRatio; return { top: (l.h - l.box[3]) / d, bottom: (l.h - l.box[1]) / d, left: l.box[0] / d, right: l.box[2] / d }; });
      const sh = await p.evaluate(() => { const s = document.querySelector('.g3-laysheet'); if (!s) return null; const r = s.getBoundingClientRect(), bg = getComputedStyle(s).backgroundColor.match(/[\d.]+/g).map(Number);
        return { top: r.top, bottom: r.bottom, vh: innerHeight, alpha: bg.length > 3 ? bg[3] : 1, title: s.querySelector('h2').textContent, on: s.querySelector('.g3-layon').textContent, x: !!s.querySelector('button.x'),
          inTime: document.querySelectorAll('.g3-time .g3-layers').length, head: document.querySelector('.g3-head').getBoundingClientRect().bottom, nOn: s.querySelectorAll('.g3-layer > button[aria-pressed="true"]').length }; });
      const d1 = await disc();
      // (the page's own picture: a column of pixels down the Earth's middle, from a screenshot read back inside the page)
      const lit = async d => { const b64 = (await p.screenshot({ clip: { x: Math.round((d.left + d.right) / 2) - 2, y: Math.round(d.top), width: 4, height: Math.round(d.bottom - d.top) } })).toString('base64');
        return p.evaluate(async b64 => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
          const x = c.getContext('2d'); x.drawImage(bm, 0, 0); const px = x.getImageData(0, 0, c.width, c.height).data; let n = 0, tot = 0;
          for (let y = 0; y < c.height; y++) { const i = (y * c.width + 1) * 4; tot++; if (px[i] + px[i + 1] + px[i + 2] > 120) n++; } return n / tot; }, b64); };
      const shown = sh ? await lit(d1) : 0;
      const names0 = await p.evaluate(() => window.__globe3d.marks().shown.length);
      await p.click('.g3-laysheet button[aria-label="Names"]'); await p.waitForTimeout(700);
      const off = await p.evaluate(() => ({ names: window.__globe3d.marks().shown.length, sheet: !!document.querySelector('.g3-laysheet'), on: document.querySelector('.g3-layon') && document.querySelector('.g3-layon').textContent }));
      await p.click('.g3-laysheet button[aria-label="Names"]'); await p.waitForTimeout(400); const back = await p.evaluate(() => window.__globe3d.marks().shown.length);
      // (a hand on the Earth turns it and the sheet stays)
      // (a finger on the canvas itself, as the hand's own checks press it: a press on a pin would open its card, and a card takes the sheet's place)
      const turned = await p.evaluate(async () => { const g = window.__globe3d, c = document.querySelector('.g3-host canvas'), r = c.getBoundingClientRect(), m = g.centre(), cam0 = g.cam();
        const ev = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
        ev('pointerdown', m[0], m[1]); for (let i = 1; i <= 6; i++) { ev('pointermove', m[0] + i * 8, m[1] + i * 2); await new Promise(f => setTimeout(f, 30)); } ev('pointerup', m[0] + 48, m[1] + 12);
        await new Promise(f => setTimeout(f, 300)); g.hand(true); const cam1 = g.cam(); return Math.hypot(cam1[0] - cam0[0], cam1[1] - cam0[1], cam1[2] - cam0[2]); });
      const stays = turned > 0.05 ? await p.locator('.g3-laysheet').count() : 0;
      await p.click('.g3-laysheet .x'); await p.waitForTimeout(600);
      const shut = await p.evaluate(() => ({ sheet: !!document.querySelector('.g3-laysheet'), time: getComputedStyle(document.querySelector('.g3-time')).visibility }));
      ok('phone: the Layers panel is a sheet in the time panel’s place, titled, saying in words how many are on, with the whole Earth shown above it and below the title; a switch is seen to work while it stays, a hand on the Earth leaves it open, and its ✕ brings the time panel back',
        sh && sh.x && sh.inTime === 0 && sh.title === 'Layers: what the globe shows' && /^\d+ of the 17 are on\./.test(sh.on)
          && sh.bottom <= sh.vh && d1.bottom <= sh.top + 1 && d1.top >= sh.head - 1 && sh.alpha < 1 && sh.alpha > 0.97 && shown > 0.9
          && off.sheet && off.names < names0 && parseInt(off.on) === parseInt(sh.on) - 1 && back === names0 && stays === 1 && !shut.sheet && shut.time === 'visible',
        JSON.stringify({ sh, d1, shown, names0, off, back, turned, stays, shut })); }
    ok(dev + ': nothing over the living globe is blurred through (iOS Safari can paint ghosts where a blur sits over a WebGL canvas: a red swirl on a phone, Dec 2026)',
      await p.evaluate(() => [...document.querySelectorAll('.g3 *')].every(e => { const st = getComputedStyle(e); return (st.backdropFilter || 'none') === 'none' && (st.webkitBackdropFilter || 'none') === 'none'; })));
    ok(dev + ': the living globe fits the screen, and its words say when and which period', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && /^66 million years ago$/.test(await p.locator('.g3-when h1').innerText()) && /Cretaceous/.test(await p.locator('.g3-per').innerText()));
    // an open card shares the screen (Evan, 8 Dec 2026: “pops cover too much”): on a phone it takes the time panel's place at the bottom and its
    // handle raises it; on a wide screen the globe moves out from under it; closing it brings the time panel back
    { const off0 = await p.evaluate(() => window.__globe3d.offset());
      await p.locator('.g3-lifebtn').click(); await p.waitForTimeout(800);
      const sh = await p.evaluate(() => { const r = document.querySelector('.g3-right').getBoundingClientRect(), ts = getComputedStyle(document.querySelector('.g3-time'));
        // (where the Earth should sit on a wide screen: midway between the end of the title's words that are there and the card. The opener, folded
        //  away at the first touch, is not there: counted, it had left the Earth 70 px further under the card, the cut into it behind the card)
        let Lc = 0; const x0 = document.querySelector('canvas.g3-canvas').getBoundingClientRect().left, rg = document.createRange();
        for (const e of document.querySelectorAll('.g3-when, .g3-moments.g3-side')) { const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.textContent.trim() || getComputedStyle(n.parentElement).visibility === 'hidden') continue; rg.selectNodeContents(n); Lc = Math.max(Lc, rg.getBoundingClientRect().right - x0); } }
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, timeHidden: ts.opacity === '0' && ts.pointerEvents === 'none' && ts.visibility === 'hidden', off: window.__globe3d.offset(),
          want: Math.round(innerWidth / 2 - (Lc + document.querySelector('.g3-right').offsetLeft - 16) / 2), intro: getComputedStyle(document.querySelector('.g3-intro')).visibility,
          // (the moment's line under the period steps aside beside a card on a narrow desktop, and on a phone: its words are not there to be counted)
          lede: (b => b.display === 'none' ? 'none' : b.visibility)(getComputedStyle(document.querySelector('.g3-ledebox'))) }; });
      if (mob) { await p.click('.g3-grip'); await p.waitForTimeout(300); sh.up = Math.round(await p.evaluate(() => document.querySelector('.g3-right').getBoundingClientRect().top)); }
      await p.locator('.g3-info.lf > .x').first().click(); await p.waitForTimeout(800);
      sh.back = await p.evaluate(() => getComputedStyle(document.querySelector('.g3-time')).opacity === '1' && !document.querySelector('.g3.carded')); sh.off1 = await p.evaluate(() => window.__globe3d.offset());
      ok(dev + (mob ? ': an open card takes the time panel’s place at the bottom, its handle raises it, and closing it brings the time panel back'
        : ': with a card open the globe moves out from under it, midway between the title’s words and the card (the first visit’s words, gone, and the moment’s line, stepped aside, not counted), and back when it closes'), mob ? sh.timeHidden && sh.bottom > sh.h - 30 && sh.top > sh.h * 0.45 && sh.up < sh.h * 0.2 && sh.back && sh.lede === 'none'
        : !sh.timeHidden && sh.off > off0 + 20 && sh.intro === 'hidden' && sh.lede === 'hidden' && Math.abs(sh.off - Math.max(off0, sh.want)) <= 2 && sh.off1 === off0 && sh.back, JSON.stringify({ off0, ...sh })); }
    // speed: the sphere's corners are shared (each height read once a corner), and nothing is drawn while nothing moves
    { await p.waitForTimeout(2500); const a = await p.evaluate(() => window.__globe3d.perf()); await p.waitForTimeout(1500); const c = await p.evaluate(() => window.__globe3d.perf());
      ok(dev + ': the living globe shares its sphere’s corners and draws no frames while nothing moves', a.verts < a.tris && c.frames === a.frames && c.frames > 0, JSON.stringify({ verts: a.verts, tris: a.tris, frames: [a.frames, c.frames], idle: c.idle })); }
    // a hand dragging the dial through ten moments: they are not all built one after another (the dial would stall), the last one is, and
    // letting go builds it in full
    { const n0 = (await p.evaluate(() => window.__globe3d.perf())).builds.length;
      await p.evaluate(() => window.__globe3d.scrub([65, 64, 63, 62, 61, 60, 59, 58, 57, 56]));
      const n1 = (await p.evaluate(() => window.__globe3d.perf())).builds.length;
      const last = await p.waitForFunction(() => { const b = window.__globe3d.perf().builds; return b[b.length - 1][0] === 56 && b; }, null, { timeout: 120000 }).then(h => h.jsonValue(), () => null);
      await p.evaluate(() => window.__globe3d.go(66));
      await p.waitForFunction(() => { const b = window.__globe3d.perf().builds; return b[b.length - 1][0] === 66 && window.__globe3d.ready(); }, null, { timeout: 240000 }).catch(() => {});
      ok(dev + ': dragging the dial through ten moments builds a few of them, not all ten, ending on the last; letting go builds it in full',
        n1 - n0 <= 2 && last && last.length - n0 < 10 && await p.evaluate(() => window.__globe3d.t() === 66 && window.__globe3d.perf().tex.land >= 2048), JSON.stringify({ n0, n1, built: last && last.slice(n0).map(x => x[0]) }));
      // and each of those moments was made a piece at a time, the globe drawing its frames between (Evan, 15 Dec 2026: “the movement is choppy
      // too”: made in one go, a moment held the page 0.4–1.2 s at every step of ▶ and the dial, longer on a phone): no piece over 200 ms, the
      // whole a good deal more than its longest piece, and the maps of the seas traced by the engine's worker, off the page
      const q = await p.evaluate(() => { const f = window.__globe3d.perf(), s = window.WorldMap._seaWorker(); return { slices: f.slices.slice(-3), cpu: f.builds.slice(-3).map(x => x[1]), piece: f.piece, worker: { on: s.on, made: s.made } }; });
      ok(dev + ': a moment is made in pieces of a few milliseconds, none over 200 ms, and the maps of the seas are traced off the page', q.slices.length >= 2 && Math.max(...q.slices) <= 200
        && q.cpu.some((c, i) => c > 2.5 * q.slices[i]) && q.worker.on && q.worker.made > 0, JSON.stringify(q)); }
    // a hand on the globe: its frames are drawn smaller into a picture of their own and stretched over the canvas, which keeps its size (resizing
    // it as a touch began and ended had cost ~50 ms each time), in the same colours as a still frame
    { const L = await p.evaluate(async () => { const g = window.__globe3d, mean = url => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 64;
          const x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) m[j] += d[i + j] / 4096; res(m); }; im.src = url; });
        const cv = document.querySelector('canvas.g3-canvas'), sharp = await mean(g.snap()), l = g.snapLight(), light = await mean(l.url), f = g.perf();
        return { px: l.px, full: f.canvasPx, w: l.w, h: l.h, cw: cv.width, ch: cv.height, sharp: sharp.map(Math.round), light: light.map(Math.round) }; });
      ok(dev + ': a moving frame is drawn lighter and stretched, the canvas keeps its size, and the colours match a still frame', L.px < L.full && L.w === L.cw && L.h === L.ch && L.sharp.every((v, j) => Math.abs(v - L.light[j]) <= 3), JSON.stringify(L)); }
    if (dev === 'desktop') {
      // (a switch under “More layers” is reached by opening it first)
      const layer = async w => { if (!(await p.locator('.g3-layers').count())) await p.click('.g3-laybtn'); const b = p.locator('.g3-layers').getByRole('button', { name: w, exact: true });
        if (!(await b.count())) await p.click('.g3-laymore'); await b.click(); };
      const ev = await p.evaluate(() => { const W = window.WorldMap, at = (c, lat, lon) => { if (!c) return 0; const d = c.getContext('2d').getImageData(Math.round((lon + 180) * 2), Math.round((90 - lat) * 2), 1, 1).data; return d[3]; };
        const i21 = W.globeLayers(0.021, 720, 360, null).ice, i0 = W.globeLayers(0, 720, 360, null).ice, c66 = W.globeCells(66);
        return { scand21: at(i21, 64, 15), canada21: at(i21, 58, -90), scand0: at(i0, 64, 15), cells: c66 && c66.n, noCap252: c66 && W.globeCells(66).caps.s === 0 }; });
      ev.cap300 = await p.waitForFunction(() => { const c = window.WorldMap.globeCells(300); return c && c.caps.s; }, null, { timeout: 120000 }).then(h => h.jsonValue(), () => null);
      // the Permian's southern ice follows the climate rocks (Montañez & Poulsen 2013; Fielding et al. 2008): gone by 286 million years ago, so the coal
      // of the time (the Glossopteris swamps on the ground the ice had left) is neither under ice nor drawn as tundra, as 67 and 23 of its 188 sites were
      ev.perm = await p.waitForFunction(() => { const W = window.WorldMap, c = W.globeCells(286); if (!c) return null; let coal = 0, tu = 0;
        for (let j = 0; j < ROCKS.length; j += 5) { if (ROCKS[j] !== 0 || !(ROCKS[j + 3] >= 286 && ROCKS[j + 4] <= 286)) continue; coal++;
          const la = ROCKS[j + 1] * ROCK_CELL, lo = ROCKS[j + 2] * ROCK_CELL; let bi = -1, bd = 9;
          for (let i = 0; i < c.n; i++) { const d = Math.abs(c.LA[i] - la) + Math.abs(c.LO[i] - lo) * Math.cos(la * Math.PI / 180); if (d < bd) { bd = d; bi = i; } }
          if (bi >= 0 && c.look[bi] === 'tundra') tu++; }
        return { cap: c.caps.s, sea: +c.caps.ss.toFixed(1), coal, tundra: tu }; }, null, { timeout: 120000 }).then(h => h.jsonValue(), () => null);
      // the Carboniferous: a cap for the ice about the end of the Devonian (Isaacson et al. 2008), none in the warm Mississippian (it had held at 10–14°
      // through 352–340 Ma with no stones left by ice near the pole), the ice age's cap again by 318; and in the coal-forest age the low ground beside
      // coal is swamp (or rainforest higher up, or forest in the cold), never the plain forest it mostly was
      ev.carb = await p.waitForFunction(() => { const W = window.WorldMap, c = W.globeCells(306); if (!c) return null; let land = 0, wet = 0, plain = 0;
        for (let j = 0; j < ROCKS.length; j += 5) { if (ROCKS[j] !== 0 || !(ROCKS[j + 3] >= 306 && ROCKS[j + 4] <= 306)) continue;
          const la = ROCKS[j + 1] * ROCK_CELL, lo = ROCKS[j + 2] * ROCK_CELL; let bi = -1, bd = 9;
          for (let i = 0; i < c.n; i++) { const d = Math.abs(c.LA[i] - la) + Math.abs(c.LO[i] - lo) * Math.cos(la * Math.PI / 180); if (d < bd) { bd = d; bi = i; } }
          const k = bi >= 0 ? c.look[bi] : null; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue; land++; if (/^(swamp|rainforest|boreal)$/.test(k)) wet++; if (k === 'forest') plain++; }
        return { cap360: W.globeDeep(360).caps.s, cap345: W.globeDeep(345).caps.s, sea345: W.globeDeep(345).caps.ss, cap318: W.globeDeep(318).caps.s, land, wet, plain }; },
        null, { timeout: 120000 }).then(h => h.jsonValue(), () => null);
      ok('the living globe takes its ice from the atlas’s records: the ice sheets over Scandinavia and Canada 21,000 years ago, none on Scandinavia today, no polar cap at 66 million years ago, the Late Paleozoic cap at 300, gone by 286 with sea ice in the far south, and no coal of the time under ice or drawn as tundra; a cap about the end of the Devonian, none in the warm Mississippian, and the coal age’s coal on swamp', ev.scand21 > 150 && ev.canada21 > 150 && ev.scand0 === 0 && ev.cells > 10000 && ev.noCap252 && ev.cap300 > 30
        && ev.perm && ev.perm.cap === 0 && ev.perm.sea > 15 && ev.perm.coal > 150 && ev.perm.tundra === 0
        && ev.carb && ev.carb.cap360 > 10 && ev.carb.cap345 === 0 && ev.carb.sea345 === 0 && ev.carb.cap318 > 30 && ev.carb.land > 60 && ev.carb.plain === 0 && ev.carb.wet >= 0.95 * ev.carb.land, JSON.stringify(ev));
      // the Devonian: no forest before the oldest fossil forest (385 million years ago); then it climbs from the shore, the uplands and dry ground last
      // (Algeo & Scheckler 1998: only the seed plants, at the end of the Devonian, left the wet lowlands), so the forest's share of the land grows through
      // the Late Devonian instead of jumping from none to most at 385, and it stands lower than the moss and bare ground beside it; at the end of the
      // Devonian the cap and its sea ice reach the stones the ice left (Isaacson et al. 2008), which a cap of 14° had missed
      const dev = await p.waitForFunction(() => { const W = window.WorldMap, out = { f: {} };
        for (const t of [386, 382, 375, 368, 358]) { const c = W.globeCells(t); if (!c) return null; let land = 0, fo = 0, fe = 0, oe = 0, on = 0;
          for (let i = 0; i < c.n; i++) { const k = c.look[i]; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue; land++;
            if (/^(forest|rainforest|swamp|boreal)$/.test(k)) { fo++; fe += c.E[i]; } else if (k === 'moss' || k === 'bare') { on++; oe += c.E[i]; } }
          out.f[t] = +(fo / land).toFixed(3); if (t === 375) out.up = [Math.round(fe / fo), Math.round(oe / on)]; }
        const caps = W.globeDeep(360).caps; let n = 0, sea = 0;
        for (let j = 0; j < ROCKS.length; j += 5) { if (ROCKS[j] !== 3 || !(ROCKS[j + 3] >= 360 && ROCKS[j + 4] <= 360)) continue;
          const q = W.locate(W.attach(ROCKS[j + 1] * ROCK_CELL, ROCKS[j + 2] * ROCK_CELL, 360), 360); if (!q) continue; n++; if (90 + q[1] < caps.ss) sea++; }
        return Object.assign(out, { cap: caps.s, ss: caps.ss, n, sea }); }, null, { timeout: 240000 }).then(h => h.jsonValue(), () => null);
      ok('the living globe’s Devonian: no forest before the oldest fossil forest, then the forest climbs from the shore through the Late Devonian, the uplands last; at its end the ice reaches the stones it left',
        !!dev && dev.f[386] === 0 && dev.f[382] > 0.01 && dev.f[382] < 0.2 && dev.f[375] > 0.3 && dev.f[375] < 0.65 && dev.f[368] > dev.f[375] && dev.f[358] > 0.8
        && dev.up[0] < dev.up[1] && dev.cap >= 25 && dev.n >= 5 && dev.sea >= dev.n - 1, JSON.stringify(dev));
      // the Silurian: the cap holds through the Llandovery (Finnegan et al. 2011; Grahn & Caputo 1992) and is gone by 431; and before the forests cold
      // ground is tundra only beside the stones the ice left: the sketch's cold rule came in only where the greening had passed its threshold, so at
      // 430 Ma 14% of the land flicked to tundra for a dip of the temperature curve, while the Hirnantian, 7 °C colder, had none
      const sil = await p.waitForFunction(() => { const W = window.WorldMap, out = { tu: {} };
        for (const t of [436, 432, 430, 426]) { const c = W.globeCells(t); if (!c) return null; let land = 0, tu = 0;
          for (let i = 0; i < c.n; i++) { const k = c.look[i]; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue; land++; if (k === 'tundra') tu++; }
          out.tu[t] = +(tu / land).toFixed(3); }
        return Object.assign(out, { cap436: W.globeDeep(436).caps.s, cap431: W.globeDeep(431).caps.s }); }, null, { timeout: 240000 }).then(h => h.jsonValue(), () => null);
      ok('the living globe’s Silurian: the cap holds through the Llandovery and is gone by 431; before the forests no land flicks to tundra for a dip of the temperature curve',
        !!sil && sil.cap436 >= 25 && sil.cap431 === 0 && Object.values(sil.tu).every(v => v < 0.03), JSON.stringify(sil));
      // the Ordovician: the first land plants (spores from 470 Ma, Rubinstein et al. 2010) spread over the wet coasts in patches over thirty million
      // years, where the land had been bare until about 458 and then half of it low green within a few million years; no tundra beside the stones
      // ice left before the age had ice (they had made it from 470, twenty million years early); and the cap at its greatest about 445 Ma (a great
      // ice sheet over North Africa, Le Heron & Dowdeswell 2009) reaches 40° from the equator, over 18 of the 24 stones (it had reached 14)
      const ord = await p.waitForFunction(() => { const W = window.WorldMap, out = { moss: {}, tu: {} };
        for (const t of [466, 458, 450, 440]) { const c = W.globeCells(t); if (!c) return null; let land = 0, mo = 0, tu = 0;
          for (let i = 0; i < c.n; i++) { const k = c.look[i]; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue; land++; if (k === 'moss') mo++; if (k === 'tundra') tu++; }
          out.moss[t] = +(mo / land).toFixed(3); out.tu[t] = +(tu / land).toFixed(3); }
        const caps = W.globeDeep(445).caps; let n = 0, inCap = 0;
        for (let j = 0; j < ROCKS.length; j += 5) { if (ROCKS[j] !== 3 || !(ROCKS[j + 3] >= 445 && ROCKS[j + 4] <= 445)) continue;
          const q = W.locate(W.attach(ROCKS[j + 1] * ROCK_CELL, ROCKS[j + 2] * ROCK_CELL, 445), 445); if (!q) continue; n++; if (90 + q[1] < caps.s) inCap++; }
        return Object.assign(out, { cap: caps.s, ss: caps.ss, n, inCap, first: W.LANDPLANTS_MA }); }, null, { timeout: 240000 }).then(h => h.jsonValue(), () => null);
      const firstPlants = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'eras.json'), 'utf8')).things.find(x => x.id === 'landplants').first;
      ok('the living globe’s Ordovician: the first land plants spread over the wet coasts from their oldest spores over thirty million years; no tundra before the ice; the cap at its greatest over most of the stones the ice left',
        !!ord && ord.first === firstPlants && ord.moss[466] < 0.01 && ord.moss[458] > 0.02 && ord.moss[458] < 0.2 && ord.moss[450] > 0.2 && ord.moss[450] < 0.45 && ord.moss[440] > 0.4
        && ord.tu[466] === 0 && ord.tu[458] === 0 && ord.cap >= 48 && ord.n >= 20 && ord.inCap >= 18, JSON.stringify(ord));
      // the Cambrian: before plants, dry land (where the sketch would put scrub or desert: the dry belts, beside the salt of the age) is sand, and so is
      // dry ground the plants had not yet reached in the Devonian; it had all been the same bare brown, and nearly all the salt on land lay on it
      const camb = await p.waitForFunction(() => { const W = window.WorldMap, out = { sand: {} };
        for (const t of [500, 440, 380]) { const c = W.globeCells(t); if (!c) return null; let land = 0, sd = 0;
          for (let i = 0; i < c.n; i++) { const k = c.look[i]; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue; land++; if (k === 'desert') sd++; }
          out.sand[t] = +(sd / land).toFixed(3);
          if (t === 500) { let sl = 0, sOn = 0, bl = 0, bOn = 0;
            for (let j = 0; j < ROCKS.length; j += 5) { const kd = ROCKS[j]; if ((kd !== 1 && kd !== 2) || !(ROCKS[j + 3] >= t && ROCKS[j + 4] <= t)) continue;
              const la = ROCKS[j + 1] * ROCK_CELL, lo = ROCKS[j + 2] * ROCK_CELL; let bi = -1, bd = 9;
              for (let i = 0; i < c.n; i++) { const d = Math.abs(c.LA[i] - la) + Math.abs(c.LO[i] - lo) * Math.cos(la * Math.PI / 180); if (d < bd) { bd = d; bi = i; } }
              const k = bi >= 0 ? c.look[bi] : null; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue;
              if (kd === 1) { sl++; if (k === 'desert') sOn++; } else { bl++; if (k === 'desert') bOn++; } }
            Object.assign(out, { saltLand: sl, saltSand: sOn, hotLand: bl, hotSand: bOn }); } }
        return out; }, null, { timeout: 240000 }).then(h => h.jsonValue(), () => null);
      ok('the living globe’s Cambrian: dry land with no plants is sand, nearly all the salt on land lies on it, the land beside hot, wet clays is not; dry Devonian ground the plants had not reached is sand too',
        !!camb && camb.sand[500] > 0.03 && camb.sand[500] < 0.25 && camb.saltLand >= 5 && camb.saltSand >= 0.8 * camb.saltLand && camb.hotSand === 0 && camb.sand[440] > 0.03 && camb.sand[380] > 0.03, JSON.stringify(camb));
      // the atlas's names and places on their plates: the continents and oceans of the time, the asteroid's crater turned to, its card and papers
      const nm = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.shown.includes('Chicxulub impact') && m; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => p.evaluate(() => window.__globe3d.marks()));
      ok('the living globe names the land and seas of the time and turns to the asteroid’s crater, where it lay then', nm.names.includes('North America') && nm.names.includes('Tethys Sea') && nm.places.includes('Chicxulub impact') && nm.shown.includes('Chicxulub impact') && nm.shown.includes('North America'), JSON.stringify({ names: nm.names, shown: nm.shown }));
      await p.locator('button.g3-mk', { hasText: 'Chicxulub impact' }).click();
      const pk = await p.locator('.g3-pick').innerText().catch(() => ''), doi = await p.locator('.g3-pick .src a').first().getAttribute('href').catch(() => '');
      ok('the living globe: an impact’s card says what it was, when, and the paper that dates it', /An impact/.test(pk) && /million years ago/.test(pk) && /How we know/.test(pk) && /^https:\/\/doi\.org\/10\./.test(doi || ''), pk.replace(/\s+/g, ' ').slice(0, 200));
      await p.locator('.g3-pick .x').click();
      await layer('Names'); await p.waitForTimeout(300);
      const off = await p.evaluate(() => window.__globe3d.marks());
      ok('the living globe: the Names switch takes the names away and leaves the places', !off.shown.includes('North America') && off.shown.includes('Chicxulub impact'), JSON.stringify(off.shown));
      await layer('Names'); await p.keyboard.press('Escape');
      // life: the animals alive at the moment pinned at their fossil sites where they lay; the list (best known first, each with its span), an animal's
      // card (how we know, the fossil record, its family, where it was found, its picture credited), its branch through time, and a member from another time
      const lf = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.life.length > 10 && m; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => p.evaluate(() => window.__globe3d.marks()));
      ok('the living globe pins the fossil sites of the animals alive 66 million years ago, Tyrannosaurus among them', lf.life.length > 10 && lf.life.includes('Tyrannosaurus rex'), JSON.stringify(lf.life.slice(0, 12)));
      await p.locator('.g3-lifebtn').click();
      const lrows = await p.locator('.lf-list li').count(), lnames = await p.locator('.lf-list .lf-name').allInnerTexts(), lbars = await p.locator('.lf-list .lf-bar').count();
      ok('the living globe lists life at the moment, best known first, each with its span on a strip of time', lrows > 10 && lbars === lrows && lnames.some(n => /Tyrannosaurus rex/.test(n)), lnames.slice(0, 5).join(' | '));
      await p.locator('.lf-list button', { hasText: 'Tyrannosaurus rex' }).click();
      const lcard = await p.locator('.lf-card').innerText(), lsel = await p.evaluate(() => window.__globe3d.marks().lifeSel);
      ok('the living globe: an animal’s card says when it lived, how we know (with the fossil record), its family and where it was found, credits its picture, and picks out its pins',
        /68–66 million years ago/.test(lcard) && /How do we know/i.test(lcard) && /Paleobiology Database/.test(lcard) && /Hell Creek/.test(lcard) && /PhyloPic/.test(lcard) && /doi:10\./.test(lcard) && lsel === 'tyrannosaurus-rex'
        && await p.locator('.lf-path button', { hasText: 'Theropods' }).count() === 1, lcard.slice(0, 160) + ' ' + lsel);
      // where it is known from: its dig sites in the fossil database, each carried on its plate to this moment, shaded on the globe; the card says how many,
      // how far round each, that it is not the whole of where it lived, and how many of the database's digs this atlas's copy misses
      const rng = await p.waitForFunction(() => window.__globe3d.marks().range, null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
      const rtx = await p.locator('.lf-range').innerText().catch(() => '');
      ok('the living globe: an animal’s card shades where its fossils have been dug up, carried to this moment, and says what the area is and is not',
        !!rng && rng.id === 'tyrannosaurus-rex' && rng.t === 66 && rng.placed === rng.cells + rng.sites && rng.sites === 4 && rng.cells >= 15 && rng.digs >= 30
        && new RegExp('gold area on the globe is where its fossils have been dug up: the places below and ' + rng.digs + ' dig sites in the Paleobiology Database').test(rtx)
        && /about 250 km round it/.test(rtx) && /not all of where it lived/.test(rtx) && /of the 82 dig sites/.test(rtx), JSON.stringify(rng) + ' ' + rtx.slice(0, 200));
      // the family tree: from the card, the tree it hangs on with its own branch opened and the animal picked out; another tree one tap away; back to the card
      const tgo = await p.waitForSelector('.lf-treego button', { timeout: 30000 }).then(() => p.locator('.lf-treego').innerText(), () => '');
      ok('the living globe: an animal’s card names the family tree it hangs on', /Tyrannosaurs, on the dinosaur family tree/.test(tgo), tgo);
      if (tgo) {
        await p.locator('.lf-treego button').click();
        const tv = await p.locator('.lf-tree').innerText(), topen = await p.locator('.tn.open .tn-name').allInnerTexts();
        const tsel = await p.locator('.tn.open .tn-mem button.on').allInnerTexts(), ttrunk = await p.locator('.tn.trunk').count(), tsteps = await p.locator('.tn-step').count();
        ok('the living globe: the family tree shows the trunk, each branch’s new feature and time, its own branch open with the animal picked out, what is argued and its papers',
          /The dinosaur family tree/.test(tv) && ttrunk >= 3 && tsteps >= 10 && topen.some(n => /^Tyrannosaurs/.test(n)) && tsel.some(n => /Tyrannosaurus rex/.test(n))
          && /Where the experts disagree/i.test(tv) && /doi:10\./.test(tv) && await p.locator('.tn.live').count() > 3, topen.join(' | ') + ' / ' + tsel.join(' | ') + ' ' + ttrunk + ' ' + tsteps);
        await p.locator('.lf-kids button', { hasText: 'The road to mammals' }).click();
        const tm = await p.locator('.lf-tree h2').innerText();
        await p.locator('.lf-tree .lf-back').click();
        const tback = await p.locator('.lf-card h2').innerText().catch(() => '');
        ok('the living globe: another family tree is one tap away, and Back returns to the animal’s card', tm === 'The road to mammals' && tback === 'Tyrannosaurus rex', tm + ' / ' + tback);
      }
      await p.locator('.lf-path button', { hasText: 'Theropods' }).click();
      const lbr = await p.locator('.lf-branch').innerText(), lbrRows = await p.locator('.lf-rows button').count();
      ok('the living globe: a branch of the family through time, every member on the cards as a bar, and its narrower branches', /Theropods through time/.test(lbr) && lbrRows > 30
        && await p.locator('.lf-kids button', { hasText: 'Tyrannosaurs' }).count() === 1, lbr.slice(0, 120));
      await p.locator('.lf-rows button', { hasText: /^Allosaurus$/ }).click();
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() > 140, null, { timeout: 240000 }).catch(() => {});
      const lat = await p.evaluate(() => window.__globe3d.t()), lac = await p.locator('.lf-card h2').innerText().catch(() => '');
      const lm = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.life.includes('Allosaurus') && m; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
      ok('the living globe: a member of the branch from another time takes the globe to its time, opens its card and pins its sites', lat >= 145 && lat <= 155 && lac === 'Allosaurus' && !!lm
        && /alive at this moment/.test(await p.locator('.lf-card').innerText()), lat + ' ' + lac);
      const arng = await p.waitForFunction(() => { const r = window.__globe3d.marks().range; return r && r.id === 'allosaurus' && r; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
      // the gold is named on the card itself, in a line under its dates, and only while there is gold to name (the animal alive at the moment): a
      // judge on a phone, 17 Dec 2026, could not tell what the gold shape on the Earth was without scrolling the card to its sites
      const gold1 = await p.locator('.lf-gold').innerText().catch(() => '');
      await p.evaluate(() => { location.hash = '#/globe3d/100'; });
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 100 && /not at this moment/.test(document.querySelector('.lf-lived')?.textContent || ''), null, { timeout: 240000 }).catch(() => {});
      const gold0 = await p.evaluate(() => ({ gold: !!document.querySelector('.lf-gold'), range: window.__globe3d.marks().range, lived: document.querySelector('.lf-lived')?.textContent || '', card: document.querySelector('.lf-card h2')?.textContent || '' }));
      ok('the living globe: an animal’s card says what the gold on the globe is, in a line under its dates, and only while the animal is alive at the moment (at another time the card stays, without the line or the gold)',
        /^Gold on the globe: where its fossils have been found\.$/.test(gold1.trim()) && !gold0.gold && gold0.range === null && /not at this moment/.test(gold0.lived) && gold0.card === 'Allosaurus', gold1 + ' ' + JSON.stringify(gold0));
      await p.locator('.lf-card .x').click();
      const rgone = await p.waitForFunction(() => window.__globe3d.marks().range === null, null, { timeout: 20000 }).then(() => true, () => false);
      ok('the living globe: the area follows the chosen animal to its own time, and goes when its card closes', !!arng && arng.t === lat && arng.placed >= 20 && rgone, JSON.stringify(arng) + ' ' + rgone);
      await moment(p, 'The asteroid');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 66, null, { timeout: 240000 }).catch(() => {});
      // a working model: the plate model's blocks, where they were heading, the fossil finds of the moment, and a card for any place
      for (const w of ['Plates', 'Plate motion', 'Fossil finds', 'Climate rocks']) await layer(w);
      await p.keyboard.press('Escape');
      const mk = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.finds > 0 && m; }, null, { timeout: 120000 }).then(h => h.jsonValue(), () => null);
      const legend = await p.locator('.g3-legend').innerText().catch(() => '');
      ok('the living globe as a model: the plate model’s blocks 66 million years ago, where each was heading (India fastest, over 10 cm a year), the fossil finds of the moment where they lay, each named in the legend',
        mk && mk.plates > 20 && mk.arrows > 100 && mk.fastest > 10 && mk.fastest < 30 && mk.finds > 100 && /blocks of the plate model/.test(legend) && /cm a year/.test(legend) && /Paleobiology Database/.test(legend), JSON.stringify(mk) + ' ' + legend.slice(0, 120));
      // the climate rocks (Boucot, Chen & Scotese 2013): a symbol at each rock of the moment, where it lay, counted by kind in the legend with its paper
      const rk = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.rocks > 0 && m.rocks; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => 0);
      const rleg = await p.locator('.g3-legend .lg-rocks').innerText().catch(() => ''), rdoi = await p.locator('.g3-legend .lg-rocks a').getAttribute('href').catch(() => '');
      ok('the living globe: the climate rocks of 66 million years ago where they lay, coal and salt counted in the legend, with the paper they come from',
        rk > 300 && /coal \d+/.test(rleg) && /salt or desert crust \d+/.test(rleg) && /Boucot/.test(rleg) && rdoi === 'https://doi.org/10.2110/sepmcsp.11', rk + ' ' + rleg.replace(/\s+/g, ' ') + ' ' + rdoi);
      const lp = await p.evaluate(() => window.__globe3d.landPoint());
      if (lp) await p.evaluate(([x, y]) => window.__globe3d.tapAt(x, y), lp);
      await p.waitForFunction(() => /block \d+/.test((document.querySelector('.g3-info') || {}).innerText || ''), null, { timeout: 10000 }).catch(() => {});
      const card = await p.locator('.g3-info').innerText().catch(() => '');
      ok('the living globe: a tap on land or shelf says where that ground lay and lies today, its height and source, its plate block and speed, and its fossil finds',
        /[Tt]oday this ground is (at|near) /.test(card) && /(above|below) the sea of the time|not known/.test(card) && /Scotese/.test(card) && !/block \d+/i.test(card) && /cm a year/.test(card) && !/fingernails/.test(card) && !/Block \d+ of the model/.test(card) && /Merdith/.test(card) && /Paleobiology Database/.test(card), card.replace(/\s+/g, ' ').slice(0, 300));
      // (it leads with a plain sentence: land or sea and how high or deep, how far from the equator, and where that ground is today)
      const lead = await p.locator('.g3-info .g3-lead').innerText().catch(() => '');
      ok('the living globe: a place card leads with a plain sentence — land or sea, how high, how far from the equator, and where that ground is today',
        /^(Land [\d,]+ m above the sea of the time|Shallow sea, about [\d,]+ m deep|Sea about [\d,]+ m deep|Land of unknown height|Sea of unknown depth), (\d+° (north|south) of the equator|on the equator)\. Today this ground is (near|at|about [\d,]+ km from) /.test(lead), lead);
      ok('the living globe: the place card says what the climate rocks within 600 km of where that ground lay record', /Climate rocks/i.test(card) && /Boucot, Chen & Scotese 2013, within 600 km/.test(card)
        && (/\(\d+\): /.test(card) || /None of this age mapped within 600 km/.test(card)), card.replace(/\s+/g, ' ').slice(-300));
      // a “?” beside each thing it explains (Evan, 15 Dec 2026: “break out the how this globe is made”): the place card's lines each open their part,
      // the card stepping aside while the part is open and coming back when it closes
      { const qn = await p.locator('.g3-info .g3-q').count(), drawn = await p.locator('.g3-info .g3-drawn').innerText().catch(() => '');
        await p.locator('.g3-info .g3-q[aria-label^="How is this made? The plates"]').first().click(); await p.waitForTimeout(200);
        const part = await p.locator('.g3-how.part').innerText().catch(() => ''), hid = !(await p.locator('.g3-info').isVisible());
        await p.locator('.g3-how .x').click(); await p.waitForTimeout(200);
        ok('the living globe: the place card has a “?” beside each thing it explains; one opens how the plates are drawn, the card stepping aside until it closes',
          qn >= 6 && /sketch of the climate/.test(drawn) && /painted/.test(drawn) && /The plates/.test(part) && /Merdith/.test(part) && /All of how this globe is made/.test(part) && hid
          && await p.locator('.g3-info').isVisible() && await p.locator('.g3-how').count() === 0, JSON.stringify({ qn, drawn, part: part.slice(0, 200), hid })); }
      // “Where was my town?”: follow the ground just tapped, then choose a town; its pin and its card (its path over 540 million years is worked out
      // for the distance, and not drawn: Evan, 10 Dec 2026, “way too messy”)
      await p.locator('.g3-info .link', { hasText: 'Follow this ground' }).click();
      const fol = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.town && m.town; }, null, { timeout: 30000 }).then(h => h.jsonValue(), () => null);
      ok('the living globe: a tapped place’s ground can be followed through time, named by the nearest town (or where it is), so a pin left on the device says what it is', fol && /^Ground (near|at|about [\d,]+ km from) /.test(fol.name) && fol.steps > 400 && new RegExp(fol.name.replace(/[()°]/g, '.') + ', 66 million years ago').test(await p.locator('.g3-towncard').innerText().catch(() => '')), JSON.stringify(fol));
      await p.locator('.g3-townbtn').click(); await p.locator('.g3-town input').fill('Toronto'); await p.keyboard.press('Enter');
      await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.town && m.town.name === 'Toronto'; }, null, { timeout: 30000 }).catch(() => {});
      const tc = await p.locator('.g3-towncard').innerText().catch(() => ''), tm = await p.evaluate(() => window.__globe3d.marks()), kept = await p.evaluate(() => localStorage.getItem('beforeus.globe3d.town'));
      const pathDrawn = await p.evaluate(() => document.querySelectorAll('.g3-mk.tick').length + [...document.querySelectorAll('.g3-mk')].filter(e => /^\d+ million years ago$/.test(e.textContent)).length);
      ok('the living globe: Where was my town? puts a pin on Toronto where its ground lay 66 million years ago, draws no path across the globe, says how far the plate has carried it and from what evidence, and remembers it on this device',
        tm.town && tm.town.name === 'Toronto' && tm.town.steps > 500 && tm.places.includes('Toronto') && pathDrawn === 0 && !/dotted/.test(tc) && /Toronto, 66 million years ago/.test(tc) && /Today at 44°N, 79°W/.test(tc) && /carried it about [\d,]+ km/.test(tc)
        && /Scotese/.test(tc) && /Merdith/.test(tc) && /Toronto/.test(kept || ''), tc.replace(/\s+/g, ' ').slice(0, 300));
      await p.locator('.g3-townbtn').click(); await p.locator('.g3-town .link', { hasText: 'Take the pin away' }).click();
      ok('the living globe: the town’s pin can be taken away, and is forgotten', !(await p.evaluate(() => window.__globe3d.marks())).town && !(await p.evaluate(() => localStorage.getItem('beforeus.globe3d.town'))));
      // “Use where I am”, said to stay on the device; and a share (Evan, 15 Dec 2026: “Search and shareable links”) never sends that place: it goes as
      // the nearest town on the atlas's list within 100 km, or, far from any, as a place rounded to half a degree
      { await p.context().grantPermissions(['clipboard-read', 'clipboard-write', 'geolocation'], { origin: new URL(url).origin });
        const shareNow = async () => { await p.evaluate(() => navigator.clipboard.writeText('')); await p.locator('.g3-share').click(); await p.waitForTimeout(300); return p.evaluate(() => navigator.clipboard.readText()); };
        const here = async (latitude, longitude) => { await p.context().setGeolocation({ latitude, longitude }); await p.locator('.g3-townbtn').click(); const d = await p.locator('.g3-town').innerText().catch(() => '');
          await p.locator('.g3-here').click(); const m = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.town && /^My place/.test(m.town.name) && m.town; }, null, { timeout: 30000 }).then(h => h.jsonValue(), () => null);
          return { d, m, s: await shareNow(), toast: await p.locator('.g3-toast').innerText().catch(() => '') }; };
        const away = async () => { await p.locator('.g3-townbtn').click(); await p.locator('.g3-town .link', { hasText: 'Take the pin away' }).click(); };
        const a = await here(43.7123, -79.4012); await away(); const c = await here(58.3, -96.2);   // (the pin taken away between, so the second is waited for)
        ok('the living globe: “Use where I am” pins the reader’s own place, said to stay on this device; a shared link sends the nearest town on the atlas’s list instead, never the place itself',
          /Use where I am/.test(a.d) && /stays on this device/.test(a.d) && a.m && /^My place \((at|near) Toronto\)$/.test(a.m.name) && /#\/globe3d\/66\?v=-?[\d.]+,-?[\d.]+,[\d.]+&town=Toronto,43\.65,-79\.38(&|$)/.test(a.s)
          && !/43\.71|79\.4[01]/.test(a.s) && /Link copied/.test(a.toast), JSON.stringify(a));
        ok('the living globe: far from any town on the list, a shared link sends “a place near” one, rounded to half a degree (about 50 km)', c.m && /&town=A\+place\+[^,&]+,58\.5,-96(&|$)/.test(c.s) && !/58\.3/.test(c.s), JSON.stringify(c));
        await p.locator('.g3-townbtn').click(); await p.locator('.g3-town .link', { hasText: 'Take the pin away' }).click(); }
      await p.locator('.g3-play').click();
      const moved = await p.waitForFunction(() => window.__globe3d.t() < 65, null, { timeout: 120000 }).then(() => true, () => false);
      await p.locator('.g3-play').click();
      ok('the living globe: ▶ runs the plates towards today, and pauses', moved && await p.locator('.g3-play').getAttribute('aria-pressed') === 'false');
      await moment(p, 'The Cambrian');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 500, null, { timeout: 240000 }).catch(() => {});
      const cam = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.shown.includes('the Burgess Shale sea') && m; }, null, { timeout: 30000 }).then(h => h.jsonValue(), () => p.evaluate(() => window.__globe3d.marks()));
      await p.locator('button.g3-mk', { hasText: 'the Burgess Shale sea' }).click({ timeout: 10000 }).catch(() => {});
      const bc = await p.locator('.g3-pick').innerText().catch(() => ''), go = await p.locator('.g3-pick .go').getAttribute('href').catch(() => '');
      ok('the living globe: the Cambrian painting’s place is on the globe at its time, with the land of the time named, and opens the painting', cam.places.includes('the Burgess Shale sea') && cam.names.includes('Gondwana') && !cam.names.includes('Africa')
        && /British Columbia/.test(bc) && go === '#/events/period-cambrian', JSON.stringify({ places: cam.places, names: cam.names }) + ' ' + go);
      await moment(p, 'Today');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {});
      const gone = await p.waitForFunction(() => { const m = window.__globe3d.marks(); return m.life.length > 5 && m.life; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => []);
      ok('the living globe today: the living animals, and none that died out (no dodo, thylacine, mammoth or passenger pigeon)', gone.length > 5 && !gone.some(n => /Dodo|Thylacine|Mammoth|Passenger Pigeon|Great Auk/.test(n)), JSON.stringify(gone.slice(0, 12)));
      ok('the living globe: a moment turns the clock to it and keeps it in the address', await p.locator('.g3-when h1').innerText() === 'Today' && /#\/globe3d\/0$/.test(await p.evaluate(() => location.hash)));
      // today's own ridges and valleys (the atlas map's shaded relief) for the last two million years, none at 66 million years ago
      const rel = await p.waitForFunction(() => { const r = window.__globe3d.relief(); return r.loaded && r.w[1] === 1 && r; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => p.evaluate(() => window.__globe3d.relief()));
      ok('the living globe shows today’s ridges and valleys from the shaded relief, at full strength today, at least 4,096 points round the world', rel.loaded && rel.w[1] === 1 && rel.width >= 4096, JSON.stringify(rel));
      // today's land as satellites saw it, and the sea floor's shape, both at full strength today
      const sat = await p.waitForFunction(() => { const r = window.__globe3d.sat(); return r.loaded && r.w[1] === 1 && r; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => p.evaluate(() => window.__globe3d.sat()));
      ok('the living globe today: the land in its satellite colours and the ocean floor’s shape, at full strength, at least 4,096 points round', sat.loaded && sat.w[1] === 1 && sat.bath[1] === 1 && sat.width >= 4096, JSON.stringify(sat));
      // the Caspian is a sea, north and south (the plate data had lost it: tools/cut_plate_seas.py), and the land beside it and the Black Sea are as they were
      const casp = await p.evaluate(() => [[46, 50], [42, 50.5], [38.5, 51], [48, 40], [43, 34]].map(([a, o]) => +window.__globe3d.landAt(a, o).toFixed(2)));
      const ic0 = await p.evaluate(() => window.__globe3d.ice());
      ok('the living globe today: no ice sheet is given a painted height (today’s ice keeps the maps’ own heights)', ic0.max === 0, JSON.stringify(ic0));
      ok('the living globe today: the Caspian is water, north and south, with land beside it and the Black Sea still sea', casp[0] < 0.2 && casp[1] < 0.2 && casp[2] < 0.2 && casp[3] > 0.8 && casp[4] < 0.2, JSON.stringify(casp));
      // a sea the maps give no depth (the Caspian) is the plain middle blue the page says: darker than the shallows, lighter than the deep (the
      // geography eval found it the palest water on the screen, read as a shelf, though its south is about 1,000 m deep)
      const PL = ['Plates', 'Plate motion', 'Fossil finds', 'Climate rocks'];   // (on since the plate checks: the plates' tint colours the sea; off for this, then on again)
      const panelOpen = await p.locator('.g3-layers').count(); for (const w of PL) await layer(w);
      await p.evaluate(() => { const g = window.__globe3d; g.view(42, 45, g.fitDist() * 0.5); }); await p.waitForTimeout(1500);   // (the fade from the last moment done)
      const blue = await p.evaluate(() => { const g = window.__globe3d; g.bench(2); const Y = c => c ? Math.round(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) : null;
        return { caspian: Y(g.colourAt(41.5, 51.0)), deep: Y(g.colourAt(43.2, 34.0)), shelf: Y(g.colourAt(46.1, 36.8)) }; });
      ok('the living globe today: the Caspian, whose depth the maps do not give, is a middle blue, darker than the Sea of Azov’s shallows and lighter than the deep Black Sea',
        blue.caspian != null && blue.deep != null && blue.shelf != null && blue.caspian > blue.deep + 8 && blue.caspian < blue.shelf - 8, JSON.stringify(blue));
      for (const w of PL) await layer(w); if (!panelOpen) await p.keyboard.press('Escape');
      // the waters: today's rivers, lakes, marshes and salt flats, as on the atlas map
      const wt = await p.evaluate(() => window.__globe3d.marks().waters);
      ok('the living globe draws today’s rivers, lakes, marshes and salt flats', wt && wt.rivers > 300 && wt.lakes > 100 && wt.marsh > 100 && wt.salt > 10, JSON.stringify(wt));
      // they ride the plates as the land does: a point on the Murray, 3 million years ago, lay where the plate model puts that ground (about 95 km from
      // where it is now, in the model's frame)
      const cr = await p.evaluate(() => { const a = WorldMap.attach(-34.2, 142.2, 0), at = WorldMap.locate(a, 3), c = WorldMap._carry(-34.2, 142.2, 3), still = WorldMap._carry(-34.2, 142.2, 0.01);
        const km = (x, y) => { const R = Math.PI / 180; return 6371 * Math.acos(Math.min(1, Math.sin(x[1] * R) * Math.sin(y[1] * R) + Math.cos(x[1] * R) * Math.cos(y[1] * R) * Math.cos((x[0] - y[0]) * R))); };
        return { moved: km(c, [142.2, -34.2]), off: km(c, at), still: km(still, [142.2, -34.2]) }; });
      ok('the living globe: rivers ride their plates (the Murray, 3 million years ago, moved with Australia; nothing moves in the last 20,000 years)', cr.moved > 50 && cr.off < 30 && cr.still < 0.01, JSON.stringify(cr));
      // a lake of the past: Lake Mega-Chad in the Green Sahara, named on the globe, and a tap in it says what it was and how we know
      await p.evaluate(() => { location.hash = '#/globe3d/0.009'; });
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.009, null, { timeout: 240000 }).catch(() => {});
      await p.evaluate(() => window.__globe3d.view(15.5, 16.5, 2.2)); await p.waitForTimeout(600);
      const sat9 = await p.evaluate(() => window.__globe3d.sat());
      ok('the living globe 9,000 years ago: the land’s colours are its climate’s again (no satellite picture), the ocean floor’s shape still shown', sat9.w[1] === 0 && sat9.bath[1] === 1, JSON.stringify(sat9));
      // (a name is placed with the picture it belongs to, and a picture waits until the graphics chip has finished the one before it: so wait for the name, not for a time)
      await p.waitForFunction(() => window.__globe3d.marks().shown.includes('Lake Mega-Chad'), null, { timeout: 30000 }).catch(() => {});
      const mc = await p.evaluate(() => ({ m: window.__globe3d.marks(), at: window.__globe3d.screenOf(16.0, 17.0) }));
      if (mc.at) await p.evaluate(([x, y]) => window.__globe3d.tapAt(x, y), mc.at);
      const lk = await p.locator('.g3-info').innerText().catch(() => '');
      ok('the living globe: 9,000 years ago Lake Mega-Chad fills the Green Sahara, named, and a tap in it says what it was and gives its papers', mc.m.lakes.includes('Lake Mega-Chad') && mc.m.shown.includes('Lake Mega-Chad')
        && /Lake Mega-Chad: a freshwater lake/.test(lk) && /Armitage/.test(lk), JSON.stringify({ lakes: mc.m.lakes, at: mc.at }) + ' ' + lk.slice(0, 200));
      await p.locator('.g3-info .x').click().catch(() => {});
      // the landscapes of their own time, as on the atlas map: the Green Sahara 9,000 years ago, the Ice Age's vegetation 21,000 years ago, neither 50,000
      const ls = await p.evaluate(() => { const a = (t, lat, lon) => { const L = WorldMap.globeLayers(t, 720, 360, null, () => '#00ff00'); if (!L.cover) return 0;
        return L.cover.getContext('2d').getImageData(Math.floor((lon + 180) * 2), Math.floor((90 - lat) * 2), 1, 1).data[3]; };
        return { sahara: a(0.009, 20, 10), europe: a(0.021, 50, 20), none: a(0.05, 20, 10) + a(0.05, 50, 20) }; });
      ok('the living globe: the Sahara is green 9,000 years ago and Europe has its Ice Age plants 21,000 years ago, and neither 50,000 years ago', ls.sahara > 100 && ls.europe > 100 && ls.none === 0, JSON.stringify(ls));
      ok('the living globe: no empires, great cities, beliefs, trade routes or great works before recorded history (9,000 years ago)', mc.m.empires.length === 0 && mc.m.cities.length === 0 && mc.m.washed === 0
        && mc.m.beliefs.length === 0 && mc.m.routes.length === 0 && mc.m.works.length === 0 && mc.m.lines.length === 0, JSON.stringify({ e: mc.m.empires, c: mc.m.cities, b: mc.m.beliefs }));
      // recorded history: 117 CE, the Roman Empire at its greatest reach and the Han; their lands washed on the globe and named, the great cities of the
      // year; an empire's card steps through its borders, keeping the card; a city's card gives its count and how we know; the switch takes the washes away
      await moment(p, 'Rome and Han China');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.001908 && window.__globe3d.marks().washed > 0, null, { timeout: 240000 }).catch(() => {});
      const hs = await p.evaluate(() => window.__globe3d.marks()), per = await p.locator('.g3-per').innerText();
      ok('the living globe: no animal after its last fossil — no woolly mammoth in 117 CE', hs.life.length > 0 && !hs.life.includes('Woolly Mammoth'), JSON.stringify(hs.life.slice(0, 12)));
      ok('the living globe: in 117 CE the Roman Empire and the Han are washed on the land and named, with the great cities of the year (Rome the biggest) and the year in the title',
        hs.empires.includes('Roman Empire') && hs.empires.includes('Han dynasty') && hs.washed >= 3 && hs.cities[0] === 'Rome' && hs.cities.length >= 20 && /117 CE/.test(per), JSON.stringify({ e: hs.empires, c: hs.cities.slice(0, 5), w: hs.washed, per }));
      // speed: the landscapes and the empires' washes are softened, so they are drawn 2,048 wide; the land's coasts keep 4,096
      { const pf = await p.evaluate(() => window.__globe3d.perf());
        ok('the living globe draws recorded history’s landscapes 2,048 wide and the coasts 4,096, and times each step of a moment', pf.tex && pf.tex.cover === 2048 && pf.tex.land === 4096 && ['cells', 'splat', 'layers', 'pc'].every(k => pf.parts[k] >= 0), JSON.stringify({ tex: pf.tex, parts: pf.parts })); }
      await p.evaluate(() => [...document.querySelectorAll('.g3-mk.empire')].find(e => e.textContent === 'Roman Empire').click());
      const rc = await p.locator('.g3-pick').innerText().catch(() => '');
      ok('the living globe: the Roman Empire’s card says how its borders moved, that the shading is a sketch, and gives its papers', /How its borders moved/i.test(rc) && /117 CE/.test(rc) && /rough sketch/.test(rc) && /Taagepera/.test(rc), rc.slice(0, 240));
      await p.locator('.g3-stages button', { hasText: '27 BCE' }).click();
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.002052, null, { timeout: 240000 }).catch(() => {});
      const on = await p.locator('.g3-stages li.on').innerText().catch(() => '');
      ok('the living globe: a date in an empire’s card takes the globe there and keeps the card open, that sketch marked', /27 BCE/.test(on) && /Augustus/.test(on) && /27 BCE/.test(await p.locator('.g3-per').innerText()), on);
      await p.evaluate(() => [...document.querySelectorAll('.g3-mk.city')].find(e => e.textContent === 'Rome').click());
      const cc = await p.locator('.g3-pick').innerText().catch(() => '');
      ok('the living globe: a great city’s card gives how many lived there, which count, that the records miss much of the Americas and Africa, and the paper', /About [\d,.]+( million)? people/.test(cc) && /Chandler/.test(cc) && /Americas and Africa/.test(cc) && /Reba/.test(cc), cc.slice(0, 240));
      await p.locator('.g3-pick .x').click().catch(() => {});
      await p.evaluate(() => window.__globe3d.view(42.5, 13, 2.2)); await p.waitForTimeout(500);
      const it = await p.evaluate(() => window.__globe3d.screenOf(42.5, 13)); if (it) await p.evaluate(([x, y]) => window.__globe3d.tapAt(x, y), it);
      const held = await p.locator('.g3-info').innerText().catch(() => '');
      ok('the living globe: a tap on Italy in 27 BCE says the Roman Empire held it, as a sketch and not a surveyed border', /Held by/i.test(held) && /Roman Empire/.test(held) && /rough sketch/.test(held), held.slice(0, 240));
      const dOpen = await p.evaluate(() => window.__globe3d.dist());
      await p.locator('.g3-info .x').click().catch(() => {}); await p.waitForTimeout(600);
      const dShut = await p.evaluate(() => window.__globe3d.dist());
      ok('the living globe: a card opening and closing slides the Earth aside and back, and leaves it as close as the reader had it', Math.abs(dOpen - 2.2) < 0.01 && Math.abs(dShut - 2.2) < 0.01, JSON.stringify({ dOpen, dShut }));
      await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-layers button[aria-label="Empires"]').count())) await p.locator('.g3-laymore').click(); await p.locator('.g3-layers button[aria-label="Empires"]').click(); await p.keyboard.press('Escape');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.marks().washed === 0, null, { timeout: 240000 }).catch(() => {});
      await p.waitForFunction(() => window.__globe3d.marks().shown.length > 0, null, { timeout: 30000 }).catch(() => {});   // (the names come back with the next picture painted)
      const eoff = await p.evaluate(() => window.__globe3d.marks());
      ok('the living globe: switching the empires off takes their washes and names away, and leaves the cities', eoff.washed === 0 && !eoff.shown.includes('Roman Empire') && eoff.cities[0] === 'Rome' && eoff.shown.filter(x => eoff.cities.includes(x)).length >= 4, JSON.stringify({ w: eoff.washed, shown: eoff.shown.slice(0, 8) }));
      await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-layers button[aria-label="Empires"]').count())) await p.locator('.g3-laymore').click(); await p.locator('.g3-layers button[aria-label="Empires"]').click(); await p.keyboard.press('Escape');
      // beliefs, trade routes and great works in 117 CE: each belief at the place it began, the routes of the year drawn and named, the Roman roads cased
      // and the Great Wall ticked along their courses; a belief's card draws where it had travelled by the year, and a year in it moves the globe
      await moment(p, 'Rome and Han China');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.001908 && window.__globe3d.marks().washed > 0, null, { timeout: 240000 }).catch(() => {});
      await p.evaluate(() => window.__globe3d.view(34, 40, 2.4)); await p.waitForTimeout(600);
      await p.waitForFunction(() => { const L = window.__globe3d.marks().lines; return ['r:silkroad', 'r:incense', 'w:roman-roads'].every(k => L.some(l => l.drawn && l.key.startsWith(k))); }, null, { timeout: 30000 }).catch(() => {});   // (the lines come with the next picture painted)
      const bw = await p.evaluate(() => window.__globe3d.marks()), drawn = k => bw.lines.filter(l => l.key.startsWith(k) && l.drawn).length;
      ok('the living globe: in 117 CE the beliefs of the year are marked where they began (Christianity and Buddhism, not yet Islam), and the trade routes of the year named',
        ['Judaism', 'Christianity', 'Buddhism', 'Hinduism'].every(x => bw.beliefs.includes(x)) && !bw.beliefs.includes('Islam') && bw.routes.includes('The Silk Roads') && bw.routes.includes('The Incense Route')
        && !bw.routes.includes('The Cape route') && bw.works.length >= 8, JSON.stringify({ b: bw.beliefs, r: bw.routes, w: bw.works.length }));
      ok('the living globe: the routes are drawn along their stops, the Roman roads as roads and the Great Wall as a wall', drawn('r:silkroad') > 0 && drawn('r:incense') > 0 && drawn('w:roman-roads') > 0
        && bw.lines.some(l => l.key === 'w:greatwall' && l.style === 'wall') && !bw.lines.some(l => l.style === 'spread'), JSON.stringify(bw.lines.filter(l => l.drawn).map(l => l.key)));
      await p.evaluate(() => [...document.querySelectorAll('.g3-mk.belief')].find(e => e.textContent === 'Christianity').click()); await p.waitForTimeout(400);
      const cb = await p.evaluate(() => window.__globe3d.marks()), cbt = await p.locator('.g3-pick').innerText().catch(() => '');
      ok('the living globe: Christianity’s card, as its followers see it, draws a line from Jerusalem to each place it had reached by 117 CE (Antioch, Rome; not yet Ireland)',
        /Christians hold/.test(cbt) && /How it travelled/i.test(cbt) && /roughly/.test(cbt) && cb.spread.includes('Antioch · 50 CE') && cb.spread.includes('Rome · 60 CE') && !cb.spread.some(x => /Ireland/.test(x))
        && cb.lines.filter(l => l.style === 'spread').length === 2 && cb.shown.includes('Christianity'), JSON.stringify({ spread: cb.spread, n: cb.lines.filter(l => l.style === 'spread').length }) + ' ' + cbt.slice(0, 160));
      await p.locator('.g3-stages button', { hasText: '432 CE' }).click();
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.001593, null, { timeout: 240000 }).catch(() => {});
      const ir = await p.evaluate(() => window.__globe3d.marks()), irc = await p.locator('.g3-pick').innerText().catch(() => '');
      ok('the living globe: a year in a belief’s card takes the globe there and keeps the card; by 432 CE the line reaches Ireland', ir.spread.some(x => /Ireland · 432 CE/.test(x)) && /Christianity/.test(irc) && /432 CE/.test(await p.locator('.g3-per').innerText()),
        JSON.stringify(ir.spread));
      await p.locator('.g3-pick .x').click().catch(() => {}); await p.waitForTimeout(300);
      ok('the living globe: closing a belief’s card takes its travels away', (await p.evaluate(() => window.__globe3d.marks().spread.length)) === 0);
      await p.evaluate(() => [...document.querySelectorAll('.g3-mk.route')].find(e => e.textContent === 'The Silk Roads').click());
      const sr = await p.locator('.g3-pick').innerText().catch(() => '');
      ok('the living globe: a trade route’s card gives its years, what it carried, that its line is a sketch of its stops, and its paper', /A trade route/.test(sr) && /130 BCE to 1450 CE/.test(sr) && /carried/i.test(sr) && /straight hops/.test(sr) && /Frachetti/.test(sr), sr.slice(0, 200));
      await p.evaluate(() => [...document.querySelectorAll('.g3-mk.work')].find(e => e.textContent === 'Stonehenge').click());
      const sh = await p.locator('.g3-pick').innerText().catch(() => '');
      ok('the living globe: a great work’s card says when it was built, where and by whom', /Stonehenge/.test(sh) && /Built from 3000 BCE to 2000 BCE/.test(sh) && /Salisbury Plain/.test(sh), sh.slice(0, 200));
      await p.locator('.g3-pick .x').click().catch(() => {});
      await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-layers button[aria-label="Trade routes"]').count())) await p.locator('.g3-laymore').click(); await p.locator('.g3-layers button[aria-label="Trade routes"]').click(); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      const roff = await p.evaluate(() => window.__globe3d.marks());
      ok('the living globe: switching the trade routes off takes their lines and names away, and leaves the roads', !roff.lines.some(l => l.key.startsWith('r:') && l.drawn) && !roff.shown.includes('The Silk Roads')
        && roff.lines.some(l => l.key === 'w:roman-roads' && l.drawn), JSON.stringify(roff.lines.filter(l => l.drawn).map(l => l.key)));
      await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-layers button[aria-label="Trade routes"]').count())) await p.locator('.g3-laymore').click(); await p.locator('.g3-layers button[aria-label="Trade routes"]').click(); await p.keyboard.press('Escape');
      await p.evaluate(() => { location.hash = '#/globe3d/0'; });
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {});
      await p.locator('.g3-about').click();
      const about = await p.locator('.g3-card').innerText();
      ok('the living globe says how it is made: the plates, the heights and their source, how much taller they are drawn, what is a sketch', /Merdith/.test(about) && /Scotese/.test(about) && /22 times taller/.test(about) && /sketch/.test(about) && /not a map/.test(about) && /shaded relief/.test(about) && /Natural Earth/.test(about) && /PhyloPic/.test(about) && /Rivers and lakes/.test(about) && /Mega-Chad/.test(about) && /Hoelzmann/.test(about) && /Ray and Adams/.test(about) && /Chandler/.test(about) && /Taagepera/.test(about) && /as its followers see it/.test(about) && /Earth’s average temperature/.test(about) && /The Earth, then is the line under the period/.test(about) && /family trees are the/.test(about) && /Where it is known from/.test(about) && /not a\s+map of where it lived/.test(about) && /Boucot, Chen and\s+Scotese/.test(about) && /no clouds/i.test(about) && /Paleobiology Database/.test(about) && /next million years/.test(about) && /smaller than the maps’ one degree \(about 110 km\) is painted, not a map/.test(about) && /today’s coasts, carried on their plates, are not\s+touched/.test(about) && /None of it is evidence/.test(about) && /The timeline bar is stretched/.test(about) && /True scale/.test(about), about.slice(0, 200));
      await p.locator('.g3-about').click();
      // the time dial (the zooming one, a tap away): the whole of Earth's history under a needle; a drag moves time, + zooms in, a tap on a band fits it
      await p.click('.ts-main > .g3-q'); await p.locator('.g3-howbtns button', { hasText: 'The zooming dial' }).click(); await p.waitForTimeout(400);
      const dial = p.locator('.td-cv'), db = await dial.boundingBox(), sc0 = await p.locator('.td-scale').innerText();
      // the climate of the moment, in the line under the period (“The Earth, then”; until 17 Dec 2026 the climate line): 21,000 years ago much colder
      // with the sea far down; 66 million years ago a little warmer, with seas on the continents; its card charts the temperature through 540
      // million years and gives the papers for each part
      const ledeNow = () => p.evaluate(() => (document.querySelector('.g3-lede')?.textContent || '').replace(/\u00a0/g, ' '));
      await moment(p, 'The Ice Age');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.021, null, { timeout: 240000 }).catch(() => {});
      await p.waitForFunction(() => /°C/.test(document.querySelector('.g3-lede')?.textContent || ''), null, { timeout: 30000 }).catch(() => {}); const ci = await ledeNow(); await p.evaluate(() => document.querySelector('.g3-lede')?.click()); await p.waitForTimeout(300);
      const cic = (await p.locator('.g3-then').innerText().catch(() => '')).replace(/\u00a0/g, ' ');
      ok('the living globe: 21,000 years ago the line under the period says about 6 °C colder than today, the sea about 130 m lower and great northern ice sheets drawn, and its card says why and how we know',
        /About 6 °C colder than today/.test(ci) && /The sea stands 13\d m lower/.test(ci) && /the map draws great northern ice sheets/.test(ci) && /−13\d m/.test(cic) && /dry ground/.test(cic) && /worked out from the sea level/.test(cic) && /Scotese/.test(cic) && /Lambeck/.test(cic), ci + ' | ' + cic.slice(0, 200));
      // the ice sheets' painted height (the profile of an ice sheet on its bed): the North American ice about 4 km at its middle, the European about 3;
      // with the ice switched off it is gone, and today none is painted (today's ice keeps the maps' heights)
      const ic = await p.evaluate(() => window.__globe3d.ice());
      ok('the living globe 21,000 years ago: the ice sheets have height, about 4 km over North America and 3 over northern Europe', ic.america > 3300 && ic.america < 5000 && ic.europe > 2200 && ic.europe < 4000, JSON.stringify(ic));
      // the Barents Sea's ice sheet rests on the sea floor, its deep troughs too (where too thick to float), and buries today's small ice caps;
      // Greenland, a great sheet still there, keeps the maps' heights. West Siberia, where Ray & Adams drew lakes held back by ice that the ice
      // records here do not have, takes the plants around it (it showed today's forest through the holes)
      const ia = await p.evaluate(() => ({ barents: window.__globe3d.ice(76, 40), trough: window.__globe3d.ice(74.5, 22), svalbard: window.__globe3d.ice(78.5, 17), nz: window.__globe3d.ice(75, 58), greenland: window.__globe3d.ice(72, -40) }));
      ok('the living globe 21,000 years ago: the Barents Sea’s ice rests on its floor, troughs and all, and buries today’s small ice caps; Greenland keeps the maps’ heights',
        ia.barents.th > 1500 && ia.trough.th > 500 && ia.svalbard.th > 150 && ia.nz.th > 500 && ia.greenland.th === 0, JSON.stringify(ia));
      const wsib = await p.evaluate(() => { const L = WorldMap.globeLayers(0.021, 720, 360, null, (c) => '#' + c), c = L.cover.getContext('2d');
        return [[62, 75], [60, 70], [57, 74], [64, 85]].map(([la, lo]) => c.getImageData(Math.floor((lo + 180) * 2), Math.floor((90 - la) * 2), 1, 1).data[3]); });
      ok('the living globe 21,000 years ago: West Siberia, where the vegetation map has lakes held back by ice, takes the plants around them, not today’s forest', wsib.every((a) => a > 200), JSON.stringify(wsib));
      await moment(p, 'The asteroid');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 66, null, { timeout: 240000 }).catch(() => {});
      await p.waitForFunction(() => /66 million/.test(document.querySelector('.g3-then .th-eyebrow')?.textContent || ''), null, { timeout: 30000 }).catch(() => {}); const ca = await ledeNow(), cac = (await p.locator('.g3-then').innerText().catch(() => '')).replace(/\u00a0/g, ' ');
      const chart = await p.evaluate(() => { const q = document.querySelector('.g3-tc path'), c = document.querySelector('.g3-tc circle'); return { n: q ? q.getAttribute('d').split('L').length : 0, dot: !!c, seas: document.querySelector('.g3-then .th-fig[data-k="seas"] b')?.textContent || '' }; });
      ok('the living globe: 66 million years ago the line under the period and its open card follow the time: a little warmer than today, the impact named, seas over a fifth of the continents, the curve charted with the moment marked',
        /About 1 °C warmer than today/.test(ca) && /The Chicxulub impact happens about now/.test(ca) && /^2\d%$/.test(chart.seas) && /about 16 °C on average/.test(cac) && /66 million years ago/i.test(cac) && /drowned edges/.test(cac) && /Kocsis/.test(cac) && chart.n > 500 && chart.dot,
        ca + ' | ' + JSON.stringify(chart) + ' | ' + cac.slice(0, 160));
      await p.locator('.g3-then .x').click().catch(() => {});
      await p.mouse.move(db.x + db.width / 2, db.y + 58); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(db.x + db.width / 2 + i * 15, db.y + 58); await p.mouse.up();
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() > 66, null, { timeout: 240000 }).catch(() => {});
      const dragged = await p.evaluate(() => window.__globe3d.t());
      await p.locator('.td-zoom button[aria-label^="Zoom in"]').click(); const sc1 = await p.locator('.td-scale').innerText();
      await p.mouse.click(db.x + db.width * 0.5, db.y + 58);
      await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 240000 }).catch(() => {});
      const vt = await dial.getAttribute('aria-valuetext'), per1 = await p.locator('.g3-per').innerText();
      ok('the living globe: the time dial moves time by dragging (older to the left), zooms, and fits a period when one is tapped', dragged > 66 && sc0 !== sc1 && /years ago$/.test(vt || '') && per1.length > 2,
        JSON.stringify({ dragged, sc0, sc1, vt, per1 }));
      await p.click('.td-zoom .g3-swap'); await p.waitForTimeout(400);
      // before the elevation maps: the plate model's land, flat; the Snowball Earths whole; before 1,800 million years ago only the sea, and words
      await moment(p, 'Snowball Earth');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 700, null, { timeout: 240000 }).catch(() => {});
      const sb = await p.evaluate(() => ({ pr: window.__globe3d.probe(), m: window.__globe3d.marks() })), note = await ledeNow();   // (the line under the period says it now: the note it had stood in was one more line of the header)
      ok('the living globe: 700 million years ago, Snowball Earth: lit and white, the plate model’s land named, and the page says the land is drawn flat', sb.pr.lit > 0.12 && sb.pr.rgb && Math.min(...sb.pr.rgb) > 95
        && sb.m.names.includes('Laurentia') && /drawn flat/.test(note), JSON.stringify({ pr: sb.pr, names: sb.m.names, note }));
      await p.goto(url + '#/globe3d/3000'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 3000, null, { timeout: 240000 }).catch(() => {});
      // (the line under the period says no one knows; the words on the Earth say what is drawn and from when a map exists, once, not the same again;
      //  they lie on the Earth's middle, wherever it sits on the screen)
      const bn = await p.locator('.g3-banner').innerText().catch(() => ''), m3 = await p.evaluate(() => window.__globe3d.marks()), l3 = await ledeNow();
      // (the whole Earth first: a check before this one leaves the view close in, and the lit disc's box, cut by the screen, is then not the Earth's middle)
      await p.evaluate(() => { const g = window.__globe3d; g.view(20, -30, g.fitDist()); g.bench(2); }); await p.waitForTimeout(600);
      const b3 = await p.evaluate(() => { const r = document.querySelector('.g3-banner').getBoundingClientRect(), g = window.__globe3d.light(), d = devicePixelRatio;
        return { bx: Math.round((r.left + r.right) / 2), by: Math.round((r.top + r.bottom) / 2), ex: Math.round((g.box[0] + g.box[2]) / 2 / d), ey: Math.round((g.h - (g.box[1] + g.box[3]) / 2) / d) }; });
      ok('the living globe: 3,000 million years ago the line under the period says no one knows where the land was, the words on the Earth’s middle say the globe shows only the sea and when the oldest map begins, and it draws no land or names',
        /^No one knows where the land was this far back\.$/.test(l3) && /The globe shows only the sea/.test(bn) && /oldest map of the continents begins 1\.8 billion years ago/.test(bn) && !/knows where the land was/i.test(bn)
          && Math.abs(b3.bx - b3.ex) <= 12 && Math.abs(b3.by - b3.ey) <= 12 && !m3.names.length && /Mesoarchean/.test(await p.locator('.g3-per').innerText()), JSON.stringify({ l3, bn, b3 }));
      // the seams of a squeezed range: going back, the plate model's rigid blocks part over Tibet (squeezed shorter since); the gap is filled from
      // the high ground either side, never where its sides draw apart on the way to today (a young sea: the Gulf of Aden 5 million years ago)
      await p.goto(url + '#/globe3d/15'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 15, null, { timeout: 240000 }).catch(() => {});
      const sm15 = await p.evaluate(() => { const g = window.__globe3d, s = g.seams(), tib = s.at.filter(([la, lo]) => la > 24 && la < 36 && lo > 70 && lo < 97); return { n: s.n, tib: tib.length, low: tib.filter(([la, lo]) => g.seams(la, lo) < 1500).length }; });
      // trees stop with height (Körner & Paulsen 2004): the plateau's 6 km is rock and alpine meadow, not the sketch's forest; the Congo's lowland
      // stays rainforest; and the sketch's colours are blended, so across the savanna belt no half-degree step jumps (its classes used to flip
      // cell by cell into 100–200 km patches)
      const tl = await p.evaluate(() => { const g = window.__globe3d, veg = c => c[1] - Math.max(c[0], c[2]), hi = [25, 26, 27, 28, 29, 30].map(la => g.ground(la, 82));
        let jump = 0, prev = null; for (let lo = -5; lo <= 15; lo += 0.5) { const c = g.ground(12, lo).c; if (prev) jump = Math.max(jump, ...c.map((v, j) => Math.abs(v - prev[j]))); prev = c; }
        return { hi: hi.map(o => [o.h, veg(o.c)]), congo: veg(g.ground(2, 20).c), jump }; });
      await p.locator('.g3-about').click(); const tlAbout = await p.locator('.g3-card').innerText(); await p.locator('.g3-about').click();
      ok('the living globe 15 million years ago: high ground above the treeline is rock and meadow, not forest; the lowland forest stays green; the land’s colours step gently',
        tl.hi.every(([h, v]) => h > 5000 && v < 3) && tl.congo > 20 && tl.jump <= 10 && /Trees stop with height/.test(tlAbout) && /Körner/.test(tlAbout) && /steeper than about 35°/.test(tlAbout), JSON.stringify(tl));
      await p.goto(url + '#/globe3d/5'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 5, null, { timeout: 240000 }).catch(() => {});
      const sm5 = await p.evaluate(() => window.__globe3d.seams().at.filter(([la, lo]) => la > 8 && la < 17 && lo > 40 && lo < 55).length);
      ok('the living globe 15 million years ago: Tibet’s seams between the plate model’s blocks are high land, filled from either side, and the Gulf of Aden 5 million years ago is left a sea',
        sm15.n > 300 && sm15.tib > 10 && sm15.low === 0 && sm5 === 0, JSON.stringify({ sm15, sm5 }));
      // “Take me to…” (Evan, 15 Dec 2026: “Search and shareable links”): an animal from the start of its name, a first, a town; Enter takes the first
      const find = async q => { await p.locator('.g3-findbtn:visible').first().click(); await p.fill('.g3-find input', q); await p.waitForTimeout(200); return (await p.locator('.g3-find-it').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')); };
      const f1 = await find('tricera'); await p.keyboard.press('Enter');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() >= 66 && window.__globe3d.t() <= 68, null, { timeout: 240000 }).catch(() => {});
      const f1c = await p.locator('.lf-card h2').innerText().catch(() => '');
      ok('the living globe: “Take me to…” finds an animal from the start of its name and takes the globe to its time with its card open', /^Triceratops/.test(f1[0] || '') && f1c === 'Triceratops', JSON.stringify({ f1: f1.slice(0, 3), f1c }));
      const f2 = await find('first flowers'); await p.keyboard.press('Enter');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 130, null, { timeout: 240000 }).catch(() => {});
      const f2c = await p.locator('aside.g3-info').innerText().catch(() => '');
      ok('the living globe: “first flowers” finds when the oldest flowering plant is known from, and its card says it is the oldest found so far, with its paper',
        /^Flowering plants/.test(f2[0] || '') && /First known 130 million years ago/.test(f2c) && /oldest evidence found so far/.test(f2c) && /How we know: \S/.test(f2c), JSON.stringify({ f2: f2.slice(0, 2), f2c: f2c.slice(0, 220) }));
      const f3 = await find('toron'); await p.fill('.g3-find input', 'qqqzz'); await p.waitForTimeout(200); const f4 = await p.locator('.g3-find-none').innerText().catch(() => ''); await p.keyboard.press('Escape');
      ok('the living globe: “Take me to…” finds a town, says so when nothing matches, and Escape closes it', /^Toronto/.test(f3[0] || '') && f4.length > 5 && await p.locator('.g3-find').count() === 0, JSON.stringify({ f3: f3.slice(0, 2), f4 }));
      // (the blind judges, 17 Dec 2026: “the result’s silhouette is dark on dark green”; and a tree was listed as an “Animal”, a date cut with an ellipsis)
      { await p.locator('.g3-findbtn:visible').first().click(); await p.fill('.g3-find input', 'tr'); await p.waitForTimeout(400);
        const fr = await p.evaluate(() => [...document.querySelectorAll('.g3-find-it')].map(li => { const i = li.querySelector('.g3-find-ic'), b = getComputedStyle(i, '::before'), sm = li.querySelector('small');
          const c = (b.backgroundColor.match(/[\d.]+/g) || []).map(Number); return { t: li.querySelector('b').textContent, sub: sm.textContent, sil: i.classList.contains('sil'), light: c.length >= 3 && (c[0] + c[1] + c[2]) / 3 > 180, mask: /url\(/.test(b.maskImage || b.webkitMaskImage || ''), bg: getComputedStyle(i).backgroundImage, cut: sm.scrollWidth > sm.clientWidth + 1 }; }));
        const sils = fr.filter(r => r.sil), tree = fr.find(r => /Archaeopteris/.test(r.t));
        ok('the living globe: in “Take me to…” an animal’s outline is drawn light on its dark disc, a tree is not called an animal, and no result’s line is cut short',
          sils.length >= 3 && sils.every(r => r.light && r.mask && r.bg === 'none') && !!tree && !/Animal/.test(tree.sub) && /^Plants/.test(tree.sub) && fr.some(r => /^Animal · /.test(r.sub)) && fr.every(r => !r.cut), JSON.stringify(fr.slice(0, 9)));
        await p.keyboard.press('Escape'); }
      // a shared link opened afresh: its time, its view, its town (shown, not kept on this device) and its card; shared again, the same link
      { const link = url + '#/globe3d/250?v=60,95,2.6&town=Toronto,43.65,-79.38&open=spark:Siberian+Traps';
        await p.goto('about:blank'); await p.goto(link); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 250, null, { timeout: 240000 }).catch(() => {});
        const got = await p.waitForFunction(() => { const c = document.querySelector('aside.g3-info'), m = window.__globe3d.marks(); return c && /Siberian Traps/.test(c.innerText) && m.town && { card: c.innerText.slice(0, 80), town: m.town.name }; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
        await p.waitForTimeout(500); await p.evaluate(() => navigator.clipboard.writeText('')); await p.locator('.g3-share').click(); await p.waitForTimeout(300);
        const again = await p.evaluate(() => navigator.clipboard.readText()), kept = await p.evaluate(() => localStorage.getItem('beforeus.globe3d.town'));
        ok('the living globe: a shared link opens at its time, view, town and card; the town is shown and not kept on this device; shared again it is the same link',
          got && got.town === 'Toronto' && again === link && !/Toronto/.test(kept || ''), JSON.stringify({ got, again, kept }));
        // a shared link opened in a tab already showing the globe: an empire, whose card waits for recorded history to be fetched
        await p.evaluate(() => { location.hash = '#/globe3d/0.002?open=empire:rome'; });
        const emp = await p.waitForFunction(() => { const c = document.querySelector('aside.g3-info'); return window.__globe3d.t() === 0.002 && c && /Roman Empire/.test(c.innerText) && c.innerText.slice(0, 60); }, null, { timeout: 240000 }).then(h => h.jsonValue(), () => null);
        ok('the living globe: a shared link opened in a tab already showing the globe moves it and opens the card it names (an empire, once recorded history is fetched)', !!emp, JSON.stringify(emp)); }
    }
    // the painted grain below the maps' degree (Evan, 9 Dec 2026: “the textures and detail needs major work through the time periods”): close over
    // Pangaea (inland Africa, the camera turned there first, so the place does not hang on what the checks before left in view) the picture holds
    // at least twice the fine grain of the maps alone; a phone paints fewer octaves of it
    { await p.goto(url + '#/globe3d/252'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 252, null, { timeout: 240000 }).catch(() => {});
      const gr = await p.evaluate(async () => { const g = window.__globe3d; g.view(-15, 29, 3); await new Promise(r => setTimeout(r, 600)); const ll = g.landLL(); if (!ll) return null; g.view(ll[0], ll[1], 1.5); await new Promise(r => setTimeout(r, 800));
        const k = g.octaves(), a = g.grain(); g.octaves(0); const b = g.grain(); g.octaves(k); return { ll: ll.map(Math.round), k, painted: a, maps: b }; });
      ok(dev + ': close over the land, the living globe paints a grain below the maps’ one degree (at least twice the fine detail of the maps alone), fewer octaves on a phone',
        gr && gr.painted >= 2 * gr.maps && gr.painted > 0.6 && gr.k === (mob ? 5 : 7), JSON.stringify(gr)); }
    // the evidence lens, “How sure are we?” (docs/PLAN.md, 14 Dec 2026, idea 1; as the paintings have it): a button opens its bar. “Without what is
    // painted” takes the grain below the maps' degree away (no octaves; the fine detail drops); “Only what was found” turns the rest to pencil (the
    // colour gone from the land and sea) and draws the fossil finds and the climate rocks, inked, its words giving their count; a phone leaves out
    // the legend the lens brought (it covered the globe); today it stays in colour (measured); a shared link carries it; closing the bar puts the
    // whole globe back; the bar opening leaves the reader as close as they were (the taller time panel had fitted the whole Earth again)
    { await p.goto(url + '#/globe3d/150?v=20,-30,2.9'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 150, null, { timeout: 240000 }).catch(() => {});
      await p.waitForTimeout(800);   // (close over the land, where the grain is: the bar opening must leave the reader as close as they were)
      const near = await p.evaluate(async () => { const g = window.__globe3d; g.view(20, -30, 2.9); await new Promise(r => setTimeout(r, 600)); const ll = g.landLL(); if (ll) g.view(ll[0], ll[1], 1.5);
        await new Promise(r => setTimeout(r, 800)); return g.dist(); });
      const st = () => p.evaluate(() => { const g = window.__globe3d; return { ...g.lens(), grain: g.grain(), ch: g.probe().chroma, dist: +g.dist().toFixed(3) }; });
      await p.locator('.g3-surebtn').click(); await p.waitForTimeout(600);
      const s0 = await st(), nStops = await p.locator('.g3-sure-stops button').count();
      await p.locator('.g3-sure-stops button').nth(1).click(); await p.waitForTimeout(800); const s1 = await st(), key1 = await p.locator('.g3-sure-key').count();
      await p.locator('.g3-sure-stops button').nth(2).click();
      const words = await p.waitForFunction(() => { const e = document.querySelector('.g3-sure p'); return e && /[\d,]+ fossil finds/.test(e.innerText) && e.innerText; }, null, { timeout: 120000 }).then(h => h.jsonValue(), () => p.locator('.g3-sure p:not(.g3-sure-key)').innerText());
      await p.waitForTimeout(1000); const s2 = await st();
      // the marks it brings are keyed where the reader is looking: on a phone the legend is left out, so the lens's own bar names them (a judge
      // on a phone, 17 Dec 2026: squares, diamonds and dots over the Earth and nothing saying what they are); on a wide screen the legend does
      const key2 = await p.evaluate(() => { const k = document.querySelector('.g3-sure-key'), L = document.querySelector('.g3-legend'), bar = document.querySelector('.g3-sure').getBoundingClientRect(), r = k && k.getBoundingClientRect();
        return { text: k ? k.innerText.replace(/\s+/g, ' ') : null, glyphs: k ? k.querySelectorAll('svg.rk, i.sw').length : 0, inBar: !!r && r.top >= bar.top && r.bottom <= bar.bottom + 1 && r.left >= bar.left && r.right <= bar.right + 1, onScreen: !!r && r.bottom <= innerHeight && r.right <= innerWidth,
          fs: k ? parseFloat(getComputedStyle(k).fontSize) : 0, legend: !!L && getComputedStyle(L).display !== 'none' && /fossil finds/.test(L.innerText) && L.querySelectorAll('svg.rk').length >= 4 }; });
      ok(dev + ': “How sure are we?” keys the marks it brings where the reader looks: ' + (mob ? 'on a phone its own bar names the fossil finds’ three colours and the four climate rocks, each with its mark, from the first touch of pencil and not before' : 'on a wide screen the legend does, and the bar adds no second key'),
        mob ? key1 === 0 && !!key2.text && /a fossil find: blue in the sea, green at the shore, gold on land/.test(key2.text) && /coal/.test(key2.text) && /salt or desert crust/.test(key2.text) && /hot-climate clays/.test(key2.text) && /rubble dropped by glaciers/.test(key2.text)
          && key2.glyphs === 5 && key2.inBar && key2.onScreen && key2.fs >= 12 && !key2.legend
          : key1 === 0 && key2.text === null && key2.legend, key1 + ' ' + JSON.stringify(key2));
      // (the colour read on the whole Earth, where there is colour to lose: close over a desert there is little)
      const chroma = () => p.evaluate(() => window.__globe3d.probe().chroma);
      await p.evaluate(() => window.__globe3d.view(20, -30, 3.2)); await p.waitForTimeout(900); const c2 = await chroma();
      await p.locator('.g3-sure-stops button').nth(0).click(); await p.waitForTimeout(900); const c0 = await chroma();
      await p.locator('.g3-sure-stops button').nth(2).click(); await p.waitForTimeout(900);
      const leg = await p.evaluate(() => { const e = document.querySelector('.g3-legend'); return e ? { shown: e.getBoundingClientRect().height > 0, text: e.innerText.slice(0, 80) } : null; });
      let link = null; if (!mob) { await p.evaluate(() => navigator.clipboard.writeText('')); await p.locator('.g3-share').click(); await p.waitForTimeout(300); link = await p.evaluate(() => navigator.clipboard.readText()); }
      await p.evaluate(() => { location.hash = '#/globe3d/0?sure=2'; });
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0 && window.__globe3d.lens().v === 2, null, { timeout: 240000 }).catch(() => {});
      await p.waitForTimeout(1500); const t2 = await st(); await p.locator('.g3-sure-stops button').nth(0).click(); await p.waitForTimeout(800); const t0 = await st();
      await p.locator('.g3-sure-stops button').nth(2).click(); await p.waitForTimeout(300); await p.locator('.g3-sure-head .x').click(); await p.waitForTimeout(500);
      const sc = await p.evaluate(() => window.__globe3d.lens()), barGone = await p.locator('.g3-sure').count() === 0, k = mob ? 5 : 7;
      ok(dev + ': “How sure are we?” takes away what is painted, then turns what is worked out from clues to pencil, leaving the fossil finds and the climate rocks in colour (counted); today stays in colour; a link carries it; closing it puts the whole globe back; opening it keeps the reader as close as they were',
        nStops === 3 && s0.v === 0 && s0.paint === 1 && s0.oct === k && !s0.finds && Math.abs(s0.dist - near) < 0.01 && Math.abs(s2.dist - near) < 0.01
        && s1.paint === 0 && s1.pencil === 0 && s1.oct === 0 && !s1.finds && s1.grain < 0.8 * s0.grain
        && s2.pencil === 1 && s2.finds && s2.rocks && s2.ink === 1 && c0 > 20 && c2 < 0.4 * c0 && /fossil finds/.test(words || '')
        && (mob ? !!leg && !leg.shown : !!leg && leg.shown && /fossil finds/.test(leg.text)) && (mob || /[?&]sure=2(&|$)/.test(link || ''))
        && t2.v === 2 && t2.ch >= 0.7 * t0.ch && sc.v === 0 && sc.paint === 1 && sc.oct === k && !sc.finds && barGone,
        JSON.stringify({ near, nStops, s0, s1, s2, c0, c2, words: (words || '').slice(0, 120), leg, link, t0, t2, sc, barGone })); }
    // the coasts only the maps of the time draw take the grain too (Evan, 9 Dec 2026: “Work backwards … not cutting edge”): 90 million years ago,
    // close over Europe, which the Cretaceous sea had mostly covered, the coast with the grain and without it differ a little (bays and headlands,
    // some tens of kilometres); today, close over the same place, today's coasts are never moved (no difference)
    if (!mob) { const flip = async t => { await p.goto(url + '#/globe3d/' + t);
        await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t, t, { timeout: 240000 }).catch(() => {});
        return p.evaluate(async () => { const g = window.__globe3d; g.view(48, 12, 1.4); await new Promise(r => setTimeout(r, 800));
          const k = g.octaves(), a = g.landMask(); g.octaves(0); const b = g.landMask(); g.octaves(k); let n = 0, d = 0, s = 0;
          for (let i = 0; i < a.length; i++) { if (a[i] === '-' || b[i] === '-') continue; n++; if (a[i] !== b[i]) d++; if (a[i] === 's') s++; }
          return { n, flip: +(d / Math.max(1, n)).toFixed(4), sea: +(s / Math.max(1, n)).toFixed(3) }; }); };
      const c90 = await flip(90), c0 = await flip(0);
      await p.locator('.g3-about').click(); const cAbout = await p.locator('.g3-card').innerText(); await p.locator('.g3-about').click();
      ok('the living globe 90 million years ago: the coasts the maps of the time draw over Europe take painted bays and headlands; today’s coasts are never moved',
        c90.n > 1000 && c90.sea > 0.2 && c90.flip > 0.005 && c90.flip < 0.06 && c0.n > 1000 && c0.flip < 0.0005 && /where they clearly\s+disagree with today’s coast/.test(cAbout),
        JSON.stringify({ c90, c0 })); }
    // drawn as the atlas draws (Evan, 13 Dec 2026: “when you take it as a whole, it doesn't even stand a candle to the older style”): 120 million
    // years ago the globe's coast is the atlas map's own (W.globeCoast), so where that map says sea or land, away from its coasts, the globe
    // agrees; the waterlines' field is a true distance from the coast (never more than the way along the equator to the nearest land, the open
    // Pacific at its far end); and the Earth is lit evenly, with no night side
    if (!mob) { await p.goto(url + '#/globe3d/120');
      await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 120, null, { timeout: 240000 }).catch(() => {});
      await p.waitForFunction(() => window.WorldMap.seaAt(0, 20, 120) != null, null, { timeout: 120000 }).catch(() => {});
      const at = await p.evaluate(() => { const W = window.WorldMap, g = window.__globe3d, t = 120; let n = 0, ag = 0;
        for (let lat = -60; lat <= 75; lat += 4) for (let lon = -180; lon < 180; lon += 4) { const s = W.seaAt(lat, lon, t); if (s !== 'sea' && s !== 'land') continue;
          if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, o]) => W.seaAt(lat + a, lon + o, t) !== s)) continue;
          const ll = W.locate(W.attach(lat, lon, 0), t); if (!ll) continue; n++; if ((g.landAt(ll[1], ll[0]) > 0.5) === (s === 'land')) ag++; }
        const q = []; for (let lon = -180; lon < 180; lon += 0.5) q.push([g.landAt(0, lon) > 0.5, g.coast(0, lon).km]);
        let sea = 0, far = 0, band = 0, max = 0; const L = q.length;
        for (let i = 0; i < L; i++) { if (q[i][0]) continue; sea++; let j = 1; while (j < L && !q[(i + j) % L][0] && !q[(i - j + L) % L][0]) j++;
          if (q[i][1] > j * 0.5 * 111.2 + 60) far++; if (q[i][1] > 20 && q[i][1] < 400) band++; max = Math.max(max, q[i][1]); }
        const li = g.light().cells, mid = [li[1], li[3], li[4], li[5], li[7]];
        return { n, share: +(ag / Math.max(1, n)).toFixed(3), coast: g.coast(), sea, far, band, max, light: li, even: +(Math.min(...mid) / Math.max(...mid)).toFixed(2) }; });
      await p.locator('.g3-about').click(); const aAbout = await p.locator('.g3-card').innerText(); await p.locator('.g3-about').click();
      ok('the living globe 120 million years ago is drawn as the atlas map draws it: its coast agrees with the map’s sea and land, its waterlines lie at true distances from the coast, and it is lit evenly, with no night side',
        at.n > 500 && at.share > 0.96 && at.coast && at.coast.atlas && at.sea > 100 && at.far === 0 && at.band > 10 && at.max === 480 && at.even >= 0.6
        && /waterlines/.test(aAbout) && /over your shoulder/.test(aAbout), JSON.stringify(at)); }
    // the land the sea covered at times (Kocsis & Scotese 2021, and the sea creatures' own fossils), drawn as the atlas map draws it: where the
    // engine says the sea reached a place (away from the edges of that ground), the globe draws its wash and ripples there; on its dry land, not;
    // a tap there says so, and today has none (the geography eval found Borealopelta, found in sea rocks, and the Gogo reef standing on dry land)
    if (!mob) { const rc = await p.evaluate(() => { const W = window.WorldMap, g = window.__globe3d, t = 120; const n = { reached: 0, drawn: 0, land: 0, dry: 0 }; let pick = null;
        for (let lat = -60; lat <= 75; lat += 2) for (let lon = -180; lon < 180; lon += 2) { const s = W.seaAt(lat, lon, t); if (s !== 'reached' && s !== 'land') continue;
          if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, o]) => W.seaAt(lat + a, lon + o, t) !== s)) continue;
          const ll = W.locate(W.attach(lat, lon, t), t); if (!ll) continue; const r = g.reach(ll[1], ll[0]);
          if (s === 'reached') { n.reached++; if (r >= 0.5) { n.drawn++; if (!pick) pick = ll; } } else { n.land++; if (r < 0.5) n.dry++; } }
        // and at the edges of that ground: places well inside their own pixel of the map (the same answer 0.3° every way) with a neighbour
        // pixel that differs (edge), or with at most one neighbour the same (lone: a strip or a single pixel); and dry land with the wash
        // a pixel or two away, which must stay clear
        const e = { edge: 0, edgeDrawn: 0, lone: 0, loneDrawn: 0, near: 0, nearClear: 0 }, is = (la, lo) => W.seaAt(la, lo, t);
        for (let lat = -60; lat <= 75; lat += 1) for (let lon = -180; lon < 180; lon += 1) { const s = is(lat, lon); if (s !== 'reached' && s !== 'land') continue;
          if ([[0, 0.3], [0, -0.3], [0.3, 0], [-0.3, 0]].some(([a, o]) => is(lat + a, lon + o) !== s)) continue;
          const nb = [[1, 0], [-1, 0], [0, 1.1], [0, -1.1]].map(([a, o]) => is(lat + a, lon + o)), same = nb.filter(x => x === s).length;
          if (s === 'reached' ? same === 4 : same < 4) continue;
          if (s === 'land' && [[2, 0], [-2, 0], [0, 2.2], [0, -2.2], [1, 1.1], [1, -1.1], [-1, 1.1], [-1, -1.1]].every(([a, o]) => is(lat + a, lon + o) === 'land')) continue;
          const ll = W.locate(W.attach(lat, lon, t), t); if (!ll) continue; const r = g.reach(ll[1], ll[0]);
          if (s === 'reached') { e.edge++; if (r >= 0.5) e.edgeDrawn++; if (same <= 1) { e.lone++; if (r >= 0.5) e.loneDrawn++; } } else { e.near++; if (r < 0.5) e.nearClear++; } }
        let mask = 0; if (pick) { const d = g.fitDist(); g.view(pick[1], pick[0], d * 0.6); g.bench(2); const m = g.landMask(true); for (const c of m) if (c === 'r') mask++; }
        return { on: g.reach(), n, pick, mask, e }; });
      let card = '';
      if (rc.pick) { const xy = await p.evaluate(ll => { const s = window.__globe3d.screenOf(ll[1], ll[0]); return s ? [s[0], s[1]] : null; }, rc.pick);
        if (xy) { await p.evaluate(xy => window.__globe3d.tapAt(xy[0], xy[1]), xy); const pc = p.locator('.g3-info', { hasText: 'This place' }).first();
          await pc.waitFor({ timeout: 15000 }).catch(() => {}); card = await pc.innerText().catch(() => ''); await pc.locator('.x').first().click().catch(() => {}); } }
      ok('the living globe 120 million years ago draws the land the sea covered at times, as the atlas map does: its wash and ripples where the engine says the sea reached, not on the dry land beside it, and a tap there says so',
        rc.on && rc.n.reached > 10 && rc.n.drawn / rc.n.reached > 0.9 && rc.n.land > 100 && rc.n.dry / rc.n.land > 0.97 && rc.mask > 20 && /the sea at times/i.test(card), JSON.stringify(rc) + ' ' + card.slice(0, 200));
      // (the wash is filled from the map's own pixels, each a quarter bigger, then eased. From the traced outline, which thins a strip one
      // pixel wide to slivers, the easing had left 59% of the edge pixels drawn and 24% of the lone ones, where the hard-edged wash had 84%
      // and 75%: the geography eval found Tendaguru, where the map says the sea reached at times, drawn as plain land, 21 Dec 2026)
      ok('the wash of the sea at times keeps the map’s narrow strips: 120 million years ago most pixels at the edge of that ground are drawn, most of those with at most one neighbour too, and the dry land a pixel or two away stays clear',
        rc.e.edge > 300 && rc.e.edgeDrawn / rc.e.edge >= 0.8 && rc.e.lone > 100 && rc.e.loneDrawn / rc.e.lone >= 0.75 && rc.e.near > 500 && rc.e.nearClear / rc.e.near >= 0.97, JSON.stringify(rc.e)); }
    // BENEATH THE GROUND (Evan, 15 Dec 2026: “How the crust is like a shell”; GlobeInside.tsx): a layer that cuts a corner out of the Earth towards
    // the reader and draws its layers on the cut's faces, to scale from PREM. Turned on from the Layers panel it opens its card; the names and pins in
    // the cut are not drawn; at true scale the crust is a line a pixel or two thick, stretched it shows; a tap on a face names its layer; under the
    // evidence lens it is all pencil; the inner core is drawn as its argued age allows; turned off, the Earth is whole again
    { await p.goto(url + '#/globe3d/0'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {});
      await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click()));
      await p.evaluate(() => { const g = window.__globe3d; g.view(20, -30, g.fitDist()); });   // (the whole Earth: the check before may have left the view close in)
      const layer = async () => { await p.click('.g3-laybtn'); await p.click('.g3-layer button[aria-label="Beneath the ground"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); };
      await layer(); await p.waitForFunction(() => { const I = window.__globe3d.inside(); return I.shown.length > 0 && I.n.every(v => v.some(x => x)); }, null, { timeout: 30000 }).catch(() => {});   // (where the cut points, and the names in it, are set with the first picture painted of it)
      const st = await p.evaluate(() => { const g = window.__globe3d, I = g.inside('outer'), L = g.inside('lower'), D = Math.PI / 180, N = I.n;
        const inCut = ([, la, lo]) => { const v = [Math.cos(la * D) * Math.cos(lo * D), Math.sin(la * D), -Math.cos(la * D) * Math.sin(lo * D)]; return N.every(n => n[0] * v[0] + n[1] * v[1] + n[2] * v[2] > 0); };
        const m = g.marks(), shown = new Set(m.shown), cutNames = m.where.filter(w => shown.has(w[0]) && inCut(w)).map(w => w[0]);
        return { I, core: I.at ? g.pixel(I.at[0], I.at[1]) : null, mantle: L.at ? g.pixel(L.at[0], L.at[1]) : null, cutNames,
          card: document.querySelector('.g3-inside')?.innerText || '', first: document.querySelector('.g3-inside h2')?.nextElementSibling?.className || '' }; });
      ok(dev + ': the living globe opens beneath the ground from the Layers panel: a corner cut away, the outer core drawn orange where it is, no map name in the cut, and its card, the slider first',
        st.I.on && st.I.cut === 1 && st.core && st.core[0] > 170 && st.core[0] > st.core[1] && st.core[1] > st.core[2] && st.mantle
          && !st.cutNames.length && /Beneath the ground/.test(st.card) && /earthquake waves/.test(st.card) && /Kozlovsky 1984/.test(st.card) && /Mohorovičić/.test(st.card) && /Lehmann/.test(st.card)
          && st.first === 'g3-stretch', JSON.stringify({ ...st, card: st.card.slice(0, 120) }));
      // TODAY, AS MEASURED (Evan, 16 Dec 2026: “The layers need a much richer generated result”): the mantle in vik's colours from S40RTS, red where
      // earthquake waves cross it slower than average for its depth, blue where faster; lines every ½%; a ruler of true km on one edge; the crust's
      // layers and the plates' floor from LITHO1.0; a key in the card; a tap says the speed there in words
      await p.waitForFunction(() => window.__globe3d.inside().tomo.loaded, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(300);
      const ms = await p.evaluate(() => { const g = window.__globe3d, I = g.inside(), k = I.face; let slow = null, fast = null;
        for (let i = 2; i < 19; i++) for (const z of [900, 1400, 2000, 2600]) { const a = g.insideAt(k, i / 20 * Math.PI / 2, z); if (!a || a.dvs == null) continue;
          if (!slow || a.dvs < slow.dvs) slow = a; if (!fast || a.dvs > fast.dvs) fast = a; }
        return { tomo: I.tomo, ruler: I.ruler, face: k, slow, fast, cs: slow && g.pixel(slow.x, slow.y), cf: fast && g.pixel(fast.x, fast.y), key: !!document.querySelector('.g3-tomokey .g3-tomobar'),
          legend: document.querySelector('.g3-tomokey')?.textContent || '' }; });
      ok(dev + ': today the mantle is drawn as measured (S40RTS): its slowest rock in view drawn red, its fastest blue, a key in the card, and a ruler of true kilometres along one edge of the cut',
        ms.tomo.loaded && ms.tomo.litho && ms.tomo.w === 1 && ms.slow && ms.slow.dvs < -0.4 && ms.cs && ms.cs[0] > ms.cs[2] + 25 && ms.fast && ms.fast.dvs > 0.3 && ms.cf && ms.cf[2] > ms.cf[0] + 10
          && ms.key && /1½% faster/.test(ms.legend) && /Ritsema et al\. 2011/.test(ms.legend) && /Crameri et al\. 2020/.test(ms.legend) && ms.ruler.face >= 0 && ms.ruler.shown.length >= 2, JSON.stringify(ms));
      // the lines: where the speed crosses a whole or half per cent along an arc near the mantle's floor, the drawing is darker than either side
      const iso = await p.evaluate(() => { const g = window.__globe3d, k = g.inside().face, n = 90, pts = [], L = c => c ? 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] : 0, out = [];
        for (let i = 0; i <= n; i++) pts.push(g.insideAt(k, (0.12 + 0.76 * i / n) * Math.PI / 2, 2650));
        for (let i = 1; i <= n && out.length < 6; i++) { const a = pts[i - 1], b = pts[i]; if (!a || !b) continue;
          for (const c of [-1.5, -1, -0.5, 0.5, 1, 1.5]) if ((a.dvs - c) * (b.dvs - c) < 0) { const f = (c - a.dvs) / (b.dvs - a.dvs), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
            const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, at = s => L(g.pixel(Math.round(x + ux * s), Math.round(y + uy * s)));
            const dark = Math.min(at(-2), at(-1), at(0), at(1), at(2)), side = (at(-7) + at(7)) / 2; out.push({ c, drop: +(side - dark).toFixed(1) }); } }
        return out; });
      ok(dev + ': today the mantle carries lines every ½% faster or slower: where its speed crosses one, the drawing is darker than on either side',
        iso.length >= 2 && iso.filter(o => o.drop > 6).length >= Math.ceil(iso.length / 2), JSON.stringify(iso));
      // the two great slow masses named where the cut shows them, drawn red there: the globe turned until the cut shows each (and a little closer
      // in where the whole Earth leaves a small screen's cut no room for the name)
      const mass = async (id, views) => { for (const [la, lo] of views) for (const k of [1, 0.75]) {
        await p.evaluate(a => { const g = window.__globe3d; g.view(a[0], a[1], g.fitDist() * a[2]); }, [la, lo, k]); await p.waitForTimeout(500);
        const r = await p.evaluate(id => { const g = window.__globe3d, m = g.inside().masses.find(x => x.id === id); return { m, c: m && g.pixel(m.x, m.y),
          el: [...document.querySelectorAll('.g3-lay.mass')].filter(x => x.style.visibility === 'visible').map(x => x.textContent) }; }, id);
        if (r.m) return { ...r, view: [la, lo, k] }; } return { el: [] }; };
      const ma = await mass('africa', [[20, -30], [-20, -50], [0, -50]]), mp = await mass('pacific', [[-10, 150], [40, 160], [40, 180], [20, 150]]);
      ok(dev + ': the great slow masses at the mantle’s floor are named where the cut shows them, under Africa and under the Pacific, and drawn red there',
        [ma, mp].every(mm => mm.m && mm.m.dvs < -1.2 && mm.c && mm.c[0] > mm.c[2] + 15 && mm.c[0] > mm.c[1]) && ma.el.some(t => /under Africa/.test(t)) && mp.el.some(t => /under the Pacific/.test(t)), JSON.stringify({ ma, mp }));
      await p.evaluate(() => { const g = window.__globe3d; g.view(20, -30, g.fitDist()); }); await p.waitForTimeout(600);
      // a tap on the slow rock: the card says, in words, how much slower than average for its depth, what that likely means, and how we know
      if (ms.slow) await p.evaluate(a => window.__globe3d.tapAt(a.x, a.y), ms.slow); await p.waitForSelector('.g3-here', { timeout: 5000 }).catch(() => {});
      const hr = await p.evaluate(() => document.querySelector('.g3-here')?.textContent || '');
      ok(dev + ': a tap on today’s mantle says in words how much slower than average for its depth earthquake waves cross the rock there, what that likely means, and how we know (S40RTS, LITHO1.0)',
        /slower than the average for its depth/.test(hr) && /likely warmer/.test(hr) && /S40RTS/.test(hr) && /LITHO1\.0/.test(hr) && /Moho/.test(hr), hr);
      // true scale and stretched: the crust's band on the screen, and the words for each
      const sc = await p.evaluate(async () => { const g = window.__globe3d, a = g.inside(), w0 = document.querySelector('.g3-stretch p').textContent;
        document.querySelector('.g3-inside .g3-sure-stops button:last-child').click(); await new Promise(r => setTimeout(r, 400)); g.bench(1);
        const b = g.inside(), w1 = document.querySelector('.g3-stretch p').textContent; return { t: a.crustPx, s: b.crustPx, w0, w1, named: b.shown }; });
      ok(dev + ': at true scale the crust is drawn a line under 3 pixels thick, “thinner than the shell” of an egg; stretched to see it is several times thicker, and the card says how many times',
        sc.t > 0.2 && sc.t < 3 && sc.s > (mob ? 4 : 6) && sc.s / sc.t > 5 && /True scale/.test(sc.w0) && /thinner than the shell/.test(sc.w0) && /Stretched to see: the crust drawn about \d+ times thicker/.test(sc.w1)
          && sc.named.includes('crust') && sc.named.includes('outer'), JSON.stringify(sc));
      // a tap on a face names its layer, and the card opens it with how we know
      const at = await p.evaluate(() => window.__globe3d.inside('lower').at);
      if (at) await p.evaluate(xy => window.__globe3d.tapAt(xy[0], xy[1]), at); await p.waitForFunction(() => window.__globe3d.inside().sel, null, { timeout: 5000 }).catch(() => {});
      const tp = await p.evaluate(() => ({ sel: window.__globe3d.inside().sel, on: document.querySelector('.g3-layerlist li.on')?.innerText || '', info: !!document.querySelector('.g3-info dl') }));
      ok(dev + ': a tap on the cut names the layer it lands on: the lower mantle, opened in the card with how we know, and no place card', tp.sel === 'lower' && /The lower mantle/.test(tp.on) && /How we know/.test(tp.on) && !tp.info, JSON.stringify(tp));
      // 100 million years ago the mantle cannot be measured: the measured view fades out between 2 and 10 million years ago, and the cut is the
      // average Earth's again (PREM's layers, the key's colours: the lower mantle a deep red), no slow masses named, no key to the speeds
      { await p.evaluate(() => { location.hash = '#/globe3d/100'; }); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 100, null, { timeout: 240000 }).catch(() => {});
        await p.waitForTimeout(400);
        const past = await p.evaluate(() => { const g = window.__globe3d, I = g.inside(), a = g.insideAt(I.face, Math.PI / 4, 2000);
          return { w: I.tomo.w, masses: I.masses.length, c: a && g.pixel(a.x, a.y), key: !!document.querySelector('.g3-tomokey'), here: !!document.querySelector('.g3-here'), ruler: I.ruler.shown.length }; });
        ok(dev + ': 100 million years ago the mantle is not drawn as measured (it cannot be): no speeds, no slow masses named, no key to them; the average Earth’s lower mantle, a deep red, and the ruler stays',
          past.w === 0 && !past.masses && !past.key && !past.here && past.c && past.c[0] > past.c[2] + 40 && past.c[0] > past.c[1] + 25 && past.ruler >= 2, JSON.stringify(past));
        await p.evaluate(() => { location.hash = '#/globe3d/0'; }); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {}); }
      if (!mob) {
        // under the evidence lens all of it is pencil (it is all worked out); the inner core as its argued age allows; and off, the Earth is whole
        await p.click('.g3-surebtn'); await p.click('.g3-sure .g3-sure-stops button:last-child'); await p.waitForTimeout(500);
        const pen = await p.evaluate(() => { const g = window.__globe3d, a = g.inside('outer').at; return { c: a ? g.pixel(a[0], a[1]) : null, words: document.querySelector('.g3-sure p')?.textContent || '' }; });
        await p.click('.g3-sure-head .x'); await p.waitForTimeout(300);
        const deep = [];
        for (const t of [300, 1000, 2500]) { await p.evaluate(t => window.__globe3d.go(t), t); await p.waitForFunction(t => window.__globe3d.ready() && window.__globe3d.t() === t, t, { timeout: 240000 }).catch(() => {});
          await p.waitForFunction(t => { const S = window.__globe3d.inside().shown; return S.length && (t === 1000 || S.includes('inner') === (t === 300)); }, t, { timeout: 30000 }).catch(() => {});   // (its names come with the first picture painted of that time)
          await p.waitForTimeout(300); deep.push(await p.evaluate(() => ({ inner: window.__globe3d.inside().inner, shown: window.__globe3d.inside().shown, card: [...document.querySelectorAll('.g3-layerlist small')].map(x => x.textContent).join('|') }))); }
        await p.evaluate(() => window.__globe3d.go(0)); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {});
        await layer(); await p.waitForFunction(() => ![...document.querySelectorAll('.g3-lay')].some(x => getComputedStyle(x).visibility === 'visible'), null, { timeout: 30000 }).catch(() => {});   // (the names go with the next picture painted)
        const off = await p.evaluate(() => ({ ...window.__globe3d.inside(), card: !!document.querySelector('.g3-inside'), names: [...document.querySelectorAll('.g3-lay')].filter(x => getComputedStyle(x).visibility === 'visible').map(x => x.textContent) }));
        ok('beneath the ground is all pencil under the lens (its words say so); its inner core is drawn 300 million years ago, dashed 1,000 million years ago when its age is argued, and not drawn 2,500 million years ago; turned off, the Earth is whole again and none of the cut’s names is left standing on it (each name sets its own visibility, which hiding their parent did not undo: “Upper mantle” and the ruler’s numbers stayed on a whole Earth)',
          pen.c && Math.max(...pen.c) - Math.min(...pen.c) < 40 && /Beneath the ground is all pencil/.test(pen.words) && deep[0].inner === 2 && deep[1].inner === 1 && deep[2].inner === 0
            && deep[0].shown.includes('inner') && !deep[2].shown.includes('inner') && !off.on && off.cut === 0 && !off.card && !off.names.length, JSON.stringify({ pen, deep, off: { on: off.on, cut: off.cut, card: off.card, names: off.names } })); }
      else { await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300); await layer();   // (on a phone the card covers the tools: closed first)
        await p.waitForFunction(() => ![...document.querySelectorAll('.g3-lay')].some(x => getComputedStyle(x).visibility === 'visible'), null, { timeout: 30000 }).catch(() => {});
        const off = await p.evaluate(() => ({ ...window.__globe3d.inside(), names: [...document.querySelectorAll('.g3-lay')].filter(x => getComputedStyle(x).visibility === 'visible').map(x => x.textContent) }));
        ok('phone: closing the card brings back the tools, the layer turns off from the Layers panel, and none of the cut’s names is left standing on the Earth', !off.on && off.cut === 0 && !off.names.length, JSON.stringify(off)); }
    }
    // the land's colours follow the climate of their own age (Scotese et al. 2021; the app's copy of the map engine lacked the temperature curve,
    // so every age had today's cold one, Dec 2026) and the climate rocks of the time where there are any (Boucot, Chen & Scotese 2013): 150 million
    // years ago, in the warm Jurassic, the land poleward of 60° is forest, tundra only near the stones dropped by ice in north-east Siberia; 300
    // million years ago, in the Late Paleozoic ice age, tundra comes in; the Morrison country, ringed by salt and desert crusts, is dry; the
    // lowlands near the Jurassic North Pole are green (the poles warm more than the average, so the treeline does not come down to the sea there),
    // and the pole itself is the maps' low ground, not a hole of deep sea
    if (!mob) { const at = async t => { await p.goto(url + '#/globe3d/' + t);
        await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t && !!window.WorldMap.globeCells(t), t, { timeout: 240000 }).catch(() => {}); };   // (its cells can be asked for once its fossils are in too, a moment after the Earth is)
      const polar = t => p.evaluate(t => { const c = window.WorldMap.globeCells(t); if (!c) return null; let n = 0, tu = 0, mo = null, trees = 0, low = 0;
        for (let i = 0; i < c.n; i++) { const k = c.look[i]; if (/^(forest|rainforest|boreal|swamp)$/.test(k)) trees++; if (k === 'moss') low++;
          if (c.LA[i] === 38 && Math.abs(c.LO[i] + 104) < 1) mo = k; if (!(c.E[i] >= 0) || Math.abs(Math.asin(c.P[i * 3 + 2])) < Math.PI / 3) continue; n++; if (k === 'tundra') tu++; }
        return { n, tundra: +(tu / Math.max(1, n)).toFixed(3), morrison: mo, trees, low, TREES: window.WorldMap.TREES_MA }; }, t);
      await at(150); const j = await polar(150);
      const jg = await p.evaluate(() => { const g = window.__globe3d, pole = [0, 60, 120, 180, 240, 300].map(lo => Math.round(g.ground(89.9, lo - 180).h)); let low = 0, green = 0;
        for (let la = 78; la <= 88; la += 2) for (let lo = -180; lo < 180; lo += 10) { const q = g.ground(la, lo); if (q.h > 0 && q.h < 300) { low++; if (q.c[1] > q.c[0] + 10) green++; } }
        return { pole, low, green }; });
      await at(300); const c300 = await polar(300); await at(400); const c400 = await polar(400);
      const firstTrees = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'eras.json'), 'utf8')).things.find(x => x.id === 'trees').first;
      await p.locator('.g3-about').click(); const rAbout = await p.locator('.g3-card').innerText(); await p.locator('.g3-about').click();
      ok('the living globe: the land’s colours follow the warmth of their age and the climate rocks of the time — the Jurassic poles forested to their lowlands, the Morrison country dry, tundra in the Late Paleozoic ice age, no forest before the oldest fossil forest; no hole at the pole',
        j && j.n > 2000 && j.tundra < 0.15 && /^(scrub|desert)$/.test(j.morrison) && c300 && c300.tundra > 0.3 && c300.trees > 1000 && c400 && c400.trees === 0 && c400.low > 500
        && c400.TREES === firstTrees && jg.low > 20 && jg.green >= 0.6 * jg.low
        && jg.pole.every(h => h > -200) && Math.max(...jg.pole) - Math.min(...jg.pole) < 60 && /the colours of the land lean on them/.test(rAbout) && /forests reach the poles/.test(rAbout)
        && /In the Permian the cap follows the stones/.test(rAbout) && /Montañez & Poulsen 2013/.test(rAbout) && /Fielding et al\. 2008/.test(rAbout)
        && /approximate extents\. At the end of the Ordovician, about 445 million years ago, a great ice sheet lay over North Africa/.test(rAbout) && /Le Heron & Dowdeswell 2009/.test(rAbout)
        && /The first land plants/.test(rAbout) && /Dry land with no plants/.test(rAbout) && /Rubinstein et al\. 2010/.test(rAbout) && /In the Silurian the cold that began late in the Ordovician lasted on/.test(rAbout) && /Grahn & Caputo 1992/.test(rAbout) && /Finnegan et al\. 2011/.test(rAbout) && /At the end of the Devonian/.test(rAbout) && /Algeo & Scheckler 1998/.test(rAbout) && /The first forests grew on wet lowlands/.test(rAbout) && /Isaacson et al\. 2008/.test(rAbout) && /the low ground beside it is swamp/.test(rAbout),
        JSON.stringify({ j, c300, c400, firstTrees, jg }));
      // the age of Pangaea (Kutzbach & Gallimore 1989: dry, all year or for part of it, everywhere but its eastern coasts, its tropical western
      // coast and beyond 40°): 230 million years ago the land within 12° of the equator is no longer mostly rainforest (it was 60%, Dec 2026); across
      // six ages the land at the climate rocks agrees with them (salt on rainforest or swamp, or coal on desert, under 2%: it was 22% for salt);
      // the painted fossil forest of Arizona stands in forest and Newark, by its salt, in dry ground; and where belts meet they meet in patches:
      // fewer pixels of a close view lie midway between its darkest and lightest than with the maps alone (with no patches it was 0.072 against
      // 0.073, with them 0.055; since the relief light of 13 Dec 2026 spreads every belt's brightness it is read from the ground's own colour,
      // before light or a layer's tint). Since 14 Dec it is the maps' own colours with no painted grain, patches off and on (`patches(2)`), in a
      // window round the ground in view: with the grain the share moved either way from one window to the next (the shorter timeline bar moved
      // the Earth and the old check failed), without it every place where belts meet shows it (Newark 0.113 → 0.082; Arizona, Australia, India
      // a quarter fewer; one belt alone, no change)
      await at(215);
      const cellsAt = t => p.waitForFunction(t => !!window.WorldMap.globeCells(t), t, { timeout: 240000, polling: 500 }).catch(() => {});
      const ag = { salt: 0, saltWet: 0, coal: 0, coalDry: 0 };
      for (const t of [300, 230, 200, 150, 90, 20]) { await cellsAt(t);
        const r = await p.evaluate(t => { const c = window.WorldMap.globeCells(t); if (!c) return null; const idx = new Map(), o = { salt: 0, saltWet: 0, coal: 0, coalDry: 0 };
          for (let i = 0; i < c.n; i++) idx.set(Math.round(c.LA[i]) + ',' + Math.round(c.LO[i]), i);
          for (let j = 0; j < ROCKS.length; j += 5) { if (!(ROCKS[j + 3] >= t && ROCKS[j + 4] <= t) || ROCKS[j] > 1) continue;
            const i = idx.get(ROCKS[j + 1] * ROCK_CELL + ',' + ROCKS[j + 2] * ROCK_CELL), k = i === undefined ? null : c.look[i]; if (!k || /^(shallow|shelf|deep)$/.test(k)) continue;
            if (ROCKS[j] === 1) { o.salt++; if (/^(rainforest|swamp)$/.test(k)) o.saltWet++; } else { o.coal++; if (k === 'desert') o.coalDry++; } }
          return o; }, t);
        if (r) for (const k in ag) ag[k] += r[k]; }
      await cellsAt(230);
      const pan = await p.evaluate(() => { const c = window.WorldMap.globeCells(230); if (!c) return null; let n = 0, rain = 0, dry = 0;
        for (let i = 0; i < c.n; i++) { if (!(c.E[i] >= 0) || Math.abs(Math.asin(c.P[i * 3 + 2])) > 12 * Math.PI / 180) continue; n++; const k = c.look[i]; if (k === 'rainforest') rain++; if (k === 'scrub' || k === 'desert') dry++; }
        return { n, rain: +(rain / n).toFixed(3), dry: +(dry / n).toFixed(3) }; });
      await cellsAt(215);
      const sites = await p.evaluate(() => { const c = window.WorldMap.globeCells(215); if (!c) return null;
        const near = (la, lo) => { let b = -1, bd = 9; for (let i = 0; i < c.n; i++) { const d = Math.hypot(c.LA[i] - la, (c.LO[i] - lo) * Math.cos(la * Math.PI / 180)); if (d < bd && c.look[i]) { bd = d; b = i; } } return c.look[b]; };
        return { petrified: near(34.9, -109.8), newark: near(40.4, -74.5) }; });
      const nw = await p.evaluate(() => window.WorldMap.locate(window.WorldMap.attach(40.4, -74.5, 0), 215));
      await p.evaluate(ll => window.__globe3d.view(ll[1], ll[0], 1.6), nw); await p.waitForTimeout(3000);
      const belts = await p.evaluate(() => { const g = window.__globe3d, k = g.octaves(); g.octaves(0); const b = g.belts(); g.patches(2); const a = g.belts(); g.patches(1); g.octaves(k); return { patches: a, maps: b }; });
      await p.locator('.g3-about').click(); const pAbout = await p.locator('.g3-card').innerText(); await p.locator('.g3-about').click();
      ok('the living globe: in the age of Pangaea the land far from the sea is dry even near the equator; the land at the climate rocks agrees with them in every age; Arizona’s fossil forest stands in forest; belts of colour meet in patches, not a blur',
        ag.salt > 300 && ag.coal > 400 && ag.saltWet / ag.salt < 0.02 && ag.coalDry / ag.coal < 0.02 && pan && pan.n > 1500 && pan.rain < 0.45 && pan.dry > 0.2
        && sites && /^(forest|rainforest)$/.test(sites.petrified) && /^(scrub|desert)$/.test(sites.newark)
        && belts.patches && belts.maps && belts.patches.mid < 0.85 * belts.maps.mid && /In the age of\s+Pangaea/.test(pAbout) && /Kutzbach & Gallimore 1989/.test(pAbout) && /meeting in patches/.test(pAbout),
        JSON.stringify({ ag, pan, sites, belts })); }
    // TASTE AND PRESENTATION (Evan, 15 Dec 2026: “I want the taste and presentation to be improved”): the other views are quiet words beside the
    // search, not pills that compete with the title; the tools under the timeline are one set, each an icon and a word, a count in quiet type (no
    // coloured badge), all one height; on a phone they are one row, as a phone's own tab bar is
    if (ready) { await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300);
      const pr = await p.evaluate(() => { const vis = e => e.offsetParent !== null, cs = e => getComputedStyle(e), clear = c => /^rgba\(0, 0, 0, 0\)$|^transparent$/.test(c);
        const tools = [...document.querySelectorAll('.g3-time .g3-row button')].filter(vis);
        return { alt: [...document.querySelectorAll('.g3-views .g3-alt a')].map(a => cs(a).borderTopWidth === '0px' && clear(cs(a).backgroundColor)),
          all: tools.every(b => b.classList.contains('g3-tool') && !!b.querySelector('svg, i.ic') && !!b.querySelector('.g3-lab')), n: tools.length,
          rows: new Set(tools.map(b => Math.round(b.getBoundingClientRect().top))).size, heights: new Set(tools.map(b => Math.round(b.getBoundingClientRect().height))).size,
          badges: [...document.querySelectorAll('.g3-time .g3-ct')].filter(vis).map(c => clear(cs(c).backgroundColor)),
          says: ['.g3-laybtn', '.g3-lifebtn'].map(q => { const b = document.querySelector(q); return [b.getAttribute('aria-label') || '', b.getAttribute('title') || '']; }) }; });
      // (the counts beside Layers and Life: quiet numbers on a wide screen; a phone leaves the bare numbers out, the judges of 17 Dec 2026 could
      //  not tell what “12” and “42” counted; on both, each button's label and its title say what is counted)
      ok(dev + ': the other views are quiet words; the tools are one set, an icon and a word each, ' + (mob ? 'in one row, with no bare numbers' : 'the counts without badges') + ', and the Layers and Life buttons say what their numbers count',
        !pr.alt.length && pr.all && pr.n === (mob ? 6 : 5) && pr.heights === 1 && (!mob || pr.rows === 1) && pr.badges.length === (mob ? 0 : 2) && pr.badges.every(Boolean)
          && /^Layers: \d+ of \d+ shown$/.test(pr.says[0][0]) && /^\d+ of the \d+ layers are shown$/.test(pr.says[0][1])
          && /^Life (then|today): \d+ of this atlas’s animals and plants (lived at this moment|are alive today)$/.test(pr.says[1][0]) && /^\d+ of this atlas’s animals and plants/.test(pr.says[1][1]), JSON.stringify(pr));
      // a place card reads down the card: each label over its words, so the words have the card's width (beside the labels they had a third of it)
      await p.evaluate(() => { window.__globe3d.view(20, 10, 3.2); const c = document.querySelector('canvas.g3-canvas').getBoundingClientRect(); window.__globe3d.tapAt(c.width * 0.5, c.height * 0.45); });
      await p.waitForSelector('.g3-info dl dd', { timeout: 8000 }).catch(() => {});
      const st = await p.evaluate(() => { const dl = document.querySelector('.g3-info dl'); if (!dl) return null; const dt = dl.querySelector('dt'), dd = dl.querySelector('dd');
        return { d: getComputedStyle(dl).display, gap: Math.round(dd.getBoundingClientRect().top - dt.getBoundingClientRect().bottom), w: Math.round(dd.getBoundingClientRect().width), cw: Math.round(dl.getBoundingClientRect().width) }; });
      ok(dev + ': a place card reads down the card, each label over its words, the words the card’s full width', !!st && st.d === 'block' && st.gap >= -1 && st.w >= st.cw - 2, JSON.stringify(st));
      await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); }
    // THE NAMES, THINNED BY HOW BIG THE EARTH IS ON THE SCREEN (PLAN.md 14 Dec: “everything named at once on a phone”): on a phone's whole Earth today
    // the faiths are their rings and the trade routes their dashes, unnamed, the cities the four biggest at most, the animals three; closer in, the
    // faiths are named; and whatever the view, no name lies on another or runs off the screen
    if (ready && mob) {
      const d0 = await p.evaluate(() => { const g = window.__globe3d, d = g.fitDist ? g.fitDist() : 9.5; g.go(0); g.view(30, 40, d); return d; });
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0 && window.__globe3d.marks().places.includes('Islam'), null, { timeout: 240000 }).catch(() => {});
      // (the pointer is put aside first: a touch names an unnamed dot, and since each dot's touch area is 44 px a pointer left near one named it,
      //  “Judaism” over the Bahá’í Faith's ring)
      await p.mouse.move(1, 1); await p.waitForTimeout(600);
      const names = async () => p.evaluate(() => { const m = window.__globe3d.marks(), cls = k => [...document.querySelectorAll('.g3-mk.' + k)].map(e => e.textContent);
        // (a name that stands under or over its dot is outside its button's own box: its own box is the one that must lie on no other)
        const bx = [...document.querySelectorAll('.g3-mk')].filter(e => e.style.visibility === 'visible' && +(e.style.opacity || 1) > 0.05).map(e => { const r = (/ (under|over)( |$)/.test(e.className) ? e.lastElementChild : e).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, e.className.replace('g3-mk ', '') + ':' + e.textContent]; });
        let over = 0, off = 0; const pairs = []; bx.forEach((a, i) => { if (a[0] < 0 || a[2] > innerWidth) off++; for (let j = i + 1; j < bx.length; j++) { const c = bx[j]; if (a[0] < c[2] - 1.5 && a[2] > c[0] + 1.5 && a[1] < c[3] - 1.5 && a[3] > c[1] + 1.5) { over++; pairs.push(a[4] + ' / ' + c[4]); } } });
        const nm = new Set(m.named); return { R: m.R, beliefs: cls('belief').filter(x => nm.has(x)).length, beliefsShown: cls('belief').filter(x => m.shown.includes(x)).length,
          routes: cls('route').filter(x => nm.has(x)).length, cities: cls('city').filter(x => nm.has(x)).length, life: cls('life').filter(x => nm.has(x)).length, over, off, n: bx.length, pairs }; });
      const far = await names();
      await p.evaluate(d => window.__globe3d.view(31, 36, d * 0.45), d0); await p.waitForTimeout(900);
      const near = await names();
      // (21 Dec 2026: this had held three or more faiths as unnamed dots on the whole Earth, the very thing the design-book judge marked down,
      //  “seven rings … unnamed”; a faith's ring and a trade route now wait for the size at which they can be named)
      ok('phone: on the whole Earth no faith’s ring and no trade route is drawn (they wait for the size at which they can be named), the cities are four at most, the animals three; closer in the faiths are named; no name lies on another or off the screen',
        far.R < 240 && far.beliefsShown === 0 && far.beliefs === 0 && far.routes === 0 && far.cities <= 4 && far.life <= 3 && near.R >= 260 && near.beliefs >= 1
        && far.over === 0 && near.over === 0 && far.off === 0 && near.off === 0, JSON.stringify({ far, near })); }
    // the hand (Evan, 16 Dec 2026: “the movement needs to be reactive and buttery smooth”): the point under the finger stays under it at every frame
    // (OrbitControls' damping had left the globe trailing behind the hand); a flick glides on, slowing; a release after a pause stays put; two fingers
    // pinch closer (a wheel on a desktop), the point between them, or under the pointer, kept where it is. (Last: a touched globe no longer turns to
    // the land of a new moment by itself, which checks above rely on)
    if (ready) { const H = await p.evaluate(async mob => {
        const g = window.__globe3d, c = document.querySelector('canvas.g3-canvas'), r = c.getBoundingClientRect(), fr = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
        const ev = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
        const busy = ms => { const t = performance.now(); while (performance.now() - t < ms); }, deg = (u, v) => u && v ? Math.hypot(u[0] - v[0], (u[1] - v[1]) * Math.cos(u[0] * Math.PI / 180)) : 99;
        g.view(20, 10, g.fitDist() * 0.8); await fr(); g.hand(true);
        const x0 = r.width * 0.5, y0 = r.height * (mob ? 0.4 : 0.5), a = g.under(x0, y0), out = { touch: getComputedStyle(c).touchAction, a };
        // grab and drag, a frame at a time
        ev('pointerdown', 1, x0, y0); let worst = 0;
        for (let k = 1; k <= 4; k++) { ev('pointermove', 1, x0 + 14 * k, y0 + 9 * k); await fr(); worst = Math.max(worst, deg(a, g.under(x0 + 14 * k, y0 + 9 * k))); }
        busy(260); ev('pointerup', 1, x0 + 56, y0 + 36); out.grab = +worst.toFixed(4); out.paused = g.hand().gliding;
        // a flick: ten moves 8 ms apart, let go while moving
        const f0 = g.hand().flings, cam = () => g.cam(), ang = (u, v) => Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v))) * 180 / Math.PI;
        ev('pointerdown', 1, x0, y0); for (let k = 1; k <= 10; k++) { busy(8); ev('pointermove', 1, x0 - 18 * k, y0); } ev('pointerup', 1, x0 - 180, y0);
        const G = [], tg = performance.now(), gliding = g.hand().gliding; let u = cam(); while (g.hand().gliding && performance.now() - tg < 30000) { await fr(); const v = cam(); G.push(ang(u, v)); u = v; }
        const third = Math.max(1, Math.floor(G.length / 3)), sum = L => +L.reduce((x, y) => x + y, 0).toFixed(3);
        out.flick = { flung: g.hand().flings - f0, gliding, n: G.length, first: sum(G.slice(0, third)), last: sum(G.slice(-third)), rest: !g.hand().gliding }; g.hand(true);
        // closer: a pinch on a phone, a wheel on a desktop, about a point off the middle
        const px = x0 + 40, py = y0 + 20, b = g.under(px, py), d0 = g.dist(); let pin = 0;
        if (mob) { ev('pointerdown', 1, px - 40, py); ev('pointerdown', 2, px + 40, py);
          for (let k = 1; k <= 3; k++) { ev('pointermove', 1, px - 40 - 16 * k, py); ev('pointermove', 2, px + 40 + 16 * k, py); await fr(); pin = Math.max(pin, deg(b, g.under(px, py))); }
          ev('pointerup', 1, px - 88, py); ev('pointerup', 2, px + 88, py); }
        else { c.dispatchEvent(new WheelEvent('wheel', { deltaY: -300, clientX: r.left + px, clientY: r.top + py, bubbles: true, cancelable: true }));
          for (let k = 0; k < 3; k++) { await fr(); pin = Math.max(pin, deg(b, g.under(px, py))); } g.hand(true); }
        out.closer = { d0: +d0.toFixed(3), d1: +g.dist().toFixed(3), kept: +pin.toFixed(4) }; out.hand = g.hand();
        return out; }, mob);
      ok(dev + ': the point under the finger stays under it at every frame of a drag (no trailing), and a release after a pause stays put', H.touch === 'none' && H.a && H.grab < 0.05 && !H.paused, JSON.stringify(H));
      ok(dev + ': a flick glides on after the hand lets go, slowing', H.flick.flung === 1 && H.flick.gliding && H.flick.n >= 3 && H.flick.first > 0.05 && H.flick.last < H.flick.first / 2, JSON.stringify(H.flick));
      ok(dev + (mob ? ': two fingers pinch closer, the point between them kept between them' : ': a wheel comes closer about the point under the pointer'), H.closer.d1 < H.closer.d0 * 0.97 && H.closer.kept < 0.05, JSON.stringify(H.closer)); }
    // a glide to a place on the far side of the Earth goes round it along the great circle at an even pace (a straight line between the two
    // directions, normalised, had rushed through the middle and, to the far side, passed near the centre and flipped)
    if (ready) { const G = await p.evaluate(async () => { const g = window.__globe3d, fr = () => new Promise(r => requestAnimationFrame(r));
        g.view(10, 20, 3.5); await fr(); g.turnTo(-10, -160, 4000); const P = []; const t0 = performance.now();
        while (performance.now() - t0 < 6000 && P.length < 400) { P.push(g.cam()); await fr(); }
        const len = P.map(v => Math.hypot(...v)), ang = (u, v) => Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v))) * 180 / Math.PI;
        const steps = P.slice(1).map((v, i) => ang(P[i], v)), end = g.cam(), D = Math.PI / 180, want = [Math.cos(-10 * D) * Math.cos(-160 * D), Math.sin(-10 * D), -Math.cos(-10 * D) * Math.sin(-160 * D)];
        return { n: P.length, dMin: +Math.min(...len).toFixed(3), dMax: +Math.max(...len).toFixed(3), maxStep: +Math.max(...steps).toFixed(2), total: +steps.reduce((a, b) => a + b, 0).toFixed(1), off: +ang(end, want).toFixed(2) }; });
      ok(dev + ': a glide to the far side of the Earth goes round it at an even distance and ends over the place', G.dMax - G.dMin < 0.01 && G.off < 0.5 && G.total < 185 && G.n >= 3, JSON.stringify(G)); }
    // turned like a knob (Evan, 16 Dec 2026: “One or two finger control for the knob turn style. And a reset orientation button”): one finger
    // that starts on the space round the Earth turns it about its middle, as a dial; two fingers twist it on a phone (past about 12°), Shift and a
    // drag on a desktop; the light stays at the screen's upper left; with north turned the point under the finger still stays under it and a
    // flick still glides the hand's way; a dial let go while turning turns on and slows; the compass shows north and a tap puts it back up, then
    // (north up, closer in) brings the whole Earth back; a shared link carries the turn
    if (ready) { const K = await p.evaluate(async mob => {
        const g = window.__globe3d, c = document.querySelector('canvas.g3-canvas'), r = c.getBoundingClientRect(), fr = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
        const ev = (type, id, x, y, o = {}) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: o.mouse ? 'mouse' : 'touch', isPrimary: id === 1, clientX: r.left + x, clientY: r.top + y,
          bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, shiftKey: !!o.shift }));
        const busy = ms => { const t = performance.now(); while (performance.now() - t < ms); }, deg = (u, v) => u && v ? Math.hypot(u[0] - v[0], (u[1] - v[1]) * Math.cos(u[0] * Math.PI / 180)) : 99;
        const D = Math.PI / 180, wait = async ms => { const t = performance.now(); while (performance.now() - t < ms) await fr(); };
        const lit = async () => { const n = g.perf().frames, t = performance.now(); while (g.perf().frames < n + 2 && performance.now() - t < 20000) await fr(); };   // (the light is worked out when a picture is painted: it is read after two of them)
        g.view(20, 10, g.fitDist() * 1.1); await fr(); g.hand(true); await lit();
        const [cx, cy] = g.centre(), sun0 = g.hand().sun, out = { centre: [Math.round(cx), Math.round(cy)] };
        let rim = 0; while (rim < 2000 && g.under(cx, cy - rim)) rim += 4; const up = cy - rim - 30 > 0, Rd = rim + 30, sg = up ? 1 : -1;
        const at = a => [cx + Rd * Math.cos(a * D), cy - Rd * Math.sin(a * D)], a0 = up ? 90 : -90;
        // one finger on the space round the Earth turns it as a dial: 40° anticlockwise, then held still, then let go
        out.off = !g.under(...at(a0)); ev('pointerdown', 1, ...at(a0));
        for (let k = 1; k <= 8; k++) { ev('pointermove', 1, ...at(a0 + 5 * k)); await fr(); }
        busy(260); ev('pointerup', 1, ...at(a0 + 40)); await fr(); await lit();
        const h1 = g.hand(); out.dial = { roll: h1.roll, gliding: h1.gliding, compass: h1.compass, sun: h1.sun, sun0 };
        out.lightKept = Math.max(...h1.sun.map((v, i) => Math.abs(v - sun0[i])));
        // with north turned, the point under the finger still stays under it
        const x0 = cx, y0 = cy + (mob ? -20 : 0), a = g.under(x0, y0); ev('pointerdown', 1, x0, y0); let worst = 0;
        for (let k = 1; k <= 4; k++) { ev('pointermove', 1, x0 + 14 * k, y0 + 9 * k); await fr(); worst = Math.max(worst, deg(a, g.under(x0 + 14 * k, y0 + 9 * k))); }
        busy(260); ev('pointerup', 1, x0 + 56, y0 + 36); out.grab = +worst.toFixed(4); g.hand(true);
        // and a flick glides on the way the hand went (a gentle one: its whole glide, which a slow machine's frames may run to the end, keeps the point on
        // the near side; with reduced motion north comes back at once, so the frames that relabel the compass are waited for)
        const L = mob ? 60 : 100, xs = x0 + L / 2; ev('pointerdown', 1, xs, y0); for (let k = 1; k <= 10; k++) { busy(30); ev('pointermove', 1, xs - L / 10 * k, y0); }
        const q = g.under(xs - L, y0); ev('pointerup', 1, xs - L, y0); await fr(); await fr(); const s = q && g.screenOf(q[0], q[1]);
        out.flick = { q, s: s && s.map(Math.round), left: s ? xs - L - s[0] : null, drift: s ? Math.abs(s[1] - y0) : null }; g.hand(true);
        // the compass: north back up; then, north up and closer, the whole Earth back
        const cb = document.querySelector('.g3-compass'); cb.click(); for (let i = 0; i < 40 && Math.abs(g.hand().roll) > 0.5; i++) await fr(); await fr(); await fr();
        const h2 = g.hand(); out.north = { roll: h2.roll, label: h2.compass.label };
        g.view(20, 10, g.fitDist() * 0.6); await fr(); await fr(); out.closeLabel = g.hand().compass.label; cb.click(); for (let i = 0; i < 40 && g.dist() < g.fitDist() * 0.99; i++) await fr(); await fr();
        await wait(400); out.whole = { d: +g.dist().toFixed(3), fit: +g.fitDist().toFixed(3), label: g.hand().compass.label, shown: g.hand().compass.shown };
        // two fingers twisting on a phone (the turn begins past about 12°), Shift and a drag with the mouse on a desktop: 30° anticlockwise
        g.view(20, 10, g.fitDist() * 0.8); await fr(); g.hand(true); const [mx, my] = g.centre(), m0 = g.under(mx, my), d0 = g.dist();
        if (mob) { const p2 = a => [[mx - 60 * Math.cos(a * D), my + 60 * Math.sin(a * D)], [mx + 60 * Math.cos(a * D), my - 60 * Math.sin(a * D)]];
          let P = p2(0); ev('pointerdown', 1, ...P[0]); ev('pointerdown', 2, ...P[1]); let kept = 0;
          for (let k = 1; k <= 10; k++) { P = p2(3 * k); ev('pointermove', 1, ...P[0]); ev('pointermove', 2, ...P[1]); await fr(); kept = Math.max(kept, deg(m0, g.under(mx, my))); }
          ev('pointerup', 1, ...P[0]); ev('pointerup', 2, ...P[1]); await fr(); out.twist = { roll: g.hand().roll, kept: +kept.toFixed(4), d: +(g.dist() / d0).toFixed(4) }; }
        else { const pa = a => [mx + 80 * Math.cos(a * D), my - 80 * Math.sin(a * D)]; ev('pointerdown', 1, ...pa(0), { mouse: true, shift: true });
          for (let k = 1; k <= 6; k++) { ev('pointermove', 1, ...pa(5 * k), { mouse: true, shift: true }); await fr(); }
          busy(260); ev('pointerup', 1, ...pa(30), { mouse: true }); await fr(); out.twist = { roll: g.hand().roll, d: +(g.dist() / d0).toFixed(4) }; }
        // a dial let go while it turns turns on a little, slowing
        g.view(20, 10, g.fitDist() * 1.1); await fr(); g.hand(true); const f0 = g.hand().flings, r0 = g.hand().roll;
        ev('pointerdown', 1, ...at(a0)); for (let k = 1; k <= 10; k++) { busy(8); ev('pointermove', 1, ...at(a0 + 4 * k)); } ev('pointerup', 1, ...at(a0 + 40));
        const ra = g.hand().roll; await fr(); const rb = g.hand().roll; await fr(); const rc = g.hand().roll;
        out.spin = { flung: g.hand().flings - f0, r0, ra, rb, rc }; g.hand(true); g.view(20, 10, g.fitDist());
        return out; }, mob);
      ok(dev + ': a drag begun beside the Earth turns it about its middle as a dial, the compass turning with it, the light staying put',
        K.off && Math.abs(K.dial.roll + 40) < 1.5 && !K.dial.gliding && K.dial.compass.label === 'Put north back up' && K.dial.compass.turn === '-40.00deg' && K.lightKept < 1e-3, JSON.stringify(K.dial));
      ok(dev + ': with north turned, the point under the finger stays under it and a flick glides the way the hand went',
        K.grab < 0.05 && K.flick.left > 0 && K.flick.drift < K.flick.left, JSON.stringify({ grab: K.grab, flick: K.flick }));
      ok(dev + ': the compass puts north back up, then brings the whole Earth back, and is gone while there is nothing to put back',
        K.dial.compass.shown && Math.abs(K.north.roll) < 0.6 && K.north.label === 'North is up' && K.closeLabel === 'Back to the whole Earth' && Math.abs(K.whole.d / K.whole.fit - 1) < 0.01 && K.whole.shown === false, JSON.stringify({ north: K.north, closeLabel: K.closeLabel, whole: K.whole }));
      ok(dev + (mob ? ': two fingers twisting turn the globe with them, about the point between them, without zooming' : ': Shift and a drag turn the globe as a dial, without zooming'),
        (mob ? K.twist.roll <= -12 && K.twist.roll >= -20 && K.twist.kept < 0.05 : Math.abs(K.twist.roll + 30) < 1.5) && Math.abs(K.twist.d - 1) < 0.01, JSON.stringify(K.twist));
      ok(dev + ': a dial let go while it turns turns on a little, slowing', K.spin.flung === 1 && K.spin.rb < K.spin.ra && K.spin.rc < K.spin.rb && K.spin.ra - K.spin.rb > K.spin.rb - K.spin.rc, JSON.stringify(K.spin));
      await p.evaluate(() => { location.hash = '#/globe3d/66?v=20,-90,3.2,30'; });
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 66 && Math.abs(window.__globe3d.hand().roll - 30) < 0.5, null, { timeout: 240000 }).catch(() => {});
      const SR = await p.evaluate(() => { const h = window.__globe3d.hand(); return { roll: h.roll, compass: h.compass }; });
      ok(dev + ': a shared link that turns north opens turned so, the compass saying so', Math.abs(SR.roll - 30) < 0.5 && SR.compass.label === 'Put north back up', JSON.stringify(SR)); }
    // YOU BESIDE THEM (17 Dec 2026, the first of the features learnt from the best; the classic view's entry figure made again for the living globe,
    // GlobeBeside.tsx): at the head of an animal's card the animal is drawn to scale beside a child of the reader's height, with one sentence worked
    // out from the two numbers. It takes the place of the big picture and the three chips, which become one quiet line under it. Held here: the scale
    // (the child's drawn height and the animal's drawn length give the same pixels to the metre, within 1 px, on a laptop and on a phone); the
    // sentence's number, worked out again here from the card's length and the height; a size never bigger than the card's own; a wingspan and the
    // human family as a measured line, no outline stretched or borrowed; a relative's outline named beside the drawing, with its artist; a card with
    // no length saying so; and the reader's height staying on the device (no request, no address and no shared link carries it)
    if (ready) {
      const sent = [], onReq = r => sent.push([r.method(), r.url(), r.postData() || '']); p.on('request', onReq);
      const card = async id => { await p.evaluate(h => { location.hash = h; }, '#/globe3d/66?open=life:' + id);
        return p.waitForFunction(id => { const q = window.__globe3d.beside(); return q && q.id === id && q.says && (q.mode === 'none' || (q.stage && q.kid && q.kid.h > 0)) && q; }, id, { timeout: 120000 }).then(h => h.jsonValue(), () => null); };
      const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], count = r => r < 2.75 ? Math.round(r * 2) / 2 : r < 99.5 ? Math.round(r) : +r.toPrecision(2);
      const pxm = q => q.kid.h / (q.cm / 100);                               // screen pixels to the metre, from the child alone
      const body = q => q.pic[2][0] * q.out.w / q.pic[0];                    // the outline's own length along its body (in its picture's pixels), as it is drawn
      const head = () => p.evaluate(() => { const r = q => { const e = document.querySelector('.lf-card ' + q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
        const k = document.querySelector('.lf-card .lf-kind'), sil = document.querySelector('.lf-card .lf-h2sil i'), sb = sil && sil.getBoundingClientRect();
        return { h2: r('h2'), bs: r('.bs'), kind: r('.lf-kind'), lived: r('.lf-lived'), kindText: k ? [...k.querySelectorAll('b')].map(b => b.textContent).join(' · ') : '', line: k ? parseFloat(getComputedStyle(k).lineHeight) : 0, vh: innerHeight,
          old: document.querySelectorAll('.lf-card .lf-hero, .lf-card .lf-chips').length, sil: sb ? sb.width / sb.height : null, credit: (document.querySelector('.lf-card .lf-credit') || {}).textContent || '' }; });
      // Tyrannosaurus beside a ten-year-old: an outline of the animal itself, laid to the card's 13 m
      const B = await card('tyrannosaurus-rex'), H = await head(), scale = q => !!q && !!q.out && !!q.line ? { ink: +(body(q) - q.len * pxm(q)).toFixed(2), line: +(q.line.w - q.len * pxm(q)).toFixed(2), shape: +(q.out.w / q.out.h - q.pic[0] / q.pic[1]).toFixed(4) } : null;
      const S0 = scale(B), fits = s => !!s && Math.abs(s.ink) <= 1 && Math.abs(s.line) <= 1 && Math.abs(s.shape) < 0.01;
      ok(dev + ': an animal’s card opens with the animal drawn to scale beside a ten-year-old: its outline and its measured line as long as the card’s length, to the pixel, the outline’s shape kept',
        !!B && B.mode === 'outline' && B.len === 13 && B.cm === 140 && !B.set && fits(S0) && B.label === '13 m' && B.who === 'a ten-year-old, about 140 cm' && B.level === 0 && /^Outline by .+\.$/.test(B.note || ''),
        JSON.stringify({ S0, pxm: B && +pxm(B).toFixed(2), label: B && B.label, who: B && B.who, note: B && B.note }));
      ok(dev + ': its sentence is worked out from the two numbers (13 m over 1.4 m is nine), and keeps the card’s own “up to”',
        !!B && B.says === 'Up to about 13 m long: about ' + NUM[count(B.len / 1.4)] + ' ten-year-olds lying head to toe.' && B.n === count(B.len / 1.4) && B.n === 9, B && B.says);
      ok(dev + ': the drawing takes the place of the big picture and the three chips, which are one quiet line under it' + (mob ? '; on a phone the title, the drawing, the sentence and when it lived show without scrolling' : ''),
        !!H.h2 && !!H.bs && !!H.kind && !!H.lived && H.old === 0 && H.bs.t >= H.h2.b - 2 && H.kind.t >= H.bs.b - 2 && H.lived.t >= H.kind.b - 2 && H.kindText === 'Dinosaurs · Meat-eater · Cretaceous' && H.kind.h < 1.6 * H.line
        && (!mob || H.lived.b <= H.vh - 8), JSON.stringify(H));
      // every card, none opened: what each would draw for the default child at this width (the stage's own pixels to the unit)
      const all = B ? await p.evaluate(u => window.__globe3d.besideAll(140, false, u), B.u) : [];
      { const RE = /(\d+(?:\.\d+)?)\s*(?:(?:[–—-]|to)\s*(\d+(?:\.\d+)?)\s*)?(mm|cm|meters?|metres?|m)\b/gi;   // (the classic view's own reading of a card's size: every length its words state)
        const stated = t => { const out = []; let m; RE.lastIndex = 0; while ((m = RE.exec(t || ''))) { const k = /^mm/i.test(m[3]) ? 0.001 : /^cm/i.test(m[3]) ? 0.01 : 1; out.push(+m[1] * k); if (m[2]) out.push(+m[2] * k); } return out; };
        const drawn = all.filter(x => x.len != null), near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, b);
        const notSaid = drawn.filter(x => !stated(x.sz).some(v => near(x.len, v))).map(x => x.id), bigger = drawn.filter(x => x.len > Math.max(0, ...stated(x.sz)) + 1e-9).map(x => x.id);
        const noFig = all.filter(x => (x.len != null) !== (!!x.fig && !!x.said)).map(x => x.id);
        const stretched = all.filter(x => x.fig && x.fig.out && Math.abs(x.fig.out.w / x.fig.out.h - x.pic[0] / x.pic[1]) > 1e-6 * x.pic[0] / x.pic[1]).map(x => x.id);
        const borrowed = all.filter(x => x.fig && x.fig.out && (x.lk === 'w' || x.hom)).map(x => x.id);
        const wings = all.filter(x => x.lk === 'w'), family = all.filter(x => x.hom && x.fig), small = all.filter(x => x.fig && x.fig.mode === 'small'), larger = small.filter(x => x.fig.larger);
        const offScale = all.filter(x => x.fig && x.fig.line && Math.abs(x.fig.line.len - x.len * x.fig.line.k) > 1e-6).concat(all.filter(x => x.fig && x.fig.mode !== 'small' && ((x.fig.line && x.fig.line.k !== x.fig.k) || (x.fig.out && x.fig.out.k !== x.fig.k)))).map(x => x.id);
        const offStage = all.filter(x => { const f = x.fig; if (!f) return false; const W = x.units, e = 0.51;
          return f.kid.x < -e || f.kid.x + f.kid.w > W + e || f.kid.h > f.SH + e || (f.line && (f.line.v ? f.line.len > f.SH + e || f.line.x > W + e : f.line.x < -e || f.line.x + f.line.len > W + e)); }).map(x => x.id);
        const badTag = small.filter(x => (x.len >= 0.3) || (x.fig.larger !== !!(x.fig.out && x.fig.line && x.fig.line.tag === 'drawn larger')) || (x.fig.larger && !(x.fig.out.k > x.fig.k))).map(x => x.id);
        const wrongN = all.filter(x => { const s = x.said; if (!s) return false; const r = x.len / 1.4;
          return s.how === 'of-you' || s.how === 'times' ? !(r >= 1.25 && s.n === count(r)) : s.how === 'of-them' ? !(r < 0.29 && s.n === count(1 / r)) : s.how === 'same' ? !(r >= 0.8 && r < 1.25) : s.how === 'part' ? !(r >= 0.29 && r < 0.8 && Math.abs(s.n - r) < 0.1)
            : s.how === 'hand' ? !(x.len < 0.12) : s.how === 'cm' ? !(x.hom && s.n === Math.round(x.len * 100 - 140)) : true; }).map(x => x.id);
        ok(dev + ': of every card, the size drawn is a size its own words state and never bigger than the biggest; a card with a size gets a drawing and a sentence, one without gets neither',
          all.length > 700 && drawn.length > 600 && !notSaid.length && !bigger.length && !noFig.length, JSON.stringify({ cards: all.length, drawn: drawn.length, notSaid: notSaid.slice(0, 6), bigger: bigger.slice(0, 6), noFig: noFig.slice(0, 6) }));
        ok(dev + ': no outline is stretched (each keeps its picture’s shape), none is drawn for a wingspan or for the human family, and every drawing keeps to its stage at one scale',
          !stretched.length && !borrowed.length && wings.length >= 10 && wings.every(x => x.fig && (x.fig.mode === 'small' || (x.fig.mode === 'line' && !x.fig.line.v))) && family.length >= 10 && family.every(x => x.fig.mode === 'line' && x.fig.line.v) && !offScale.length && !offStage.length,
          JSON.stringify({ stretched: stretched.slice(0, 6), borrowed: borrowed.slice(0, 6), wings: wings.length, family: family.length, offScale: offScale.slice(0, 6), offStage: offStage.slice(0, 6) }));
        ok(dev + ': an animal under 30 cm is a mark beside the child and, where it has an outline, is drawn again larger and labelled so; every sentence’s number is the card’s length over the height',
          small.length > 50 && larger.length > 30 && !badTag.length && !wrongN.length && all.filter(x => x.said && x.said.how === 'hand').length > 20, JSON.stringify({ small: small.length, larger: larger.length, badTag: badTag.slice(0, 6), wrongN: wrongN.slice(0, 6) })); }
      // the reader's own height: one tap, one number; the child becomes “you”, the scale and the sentence are worked out again, and it stays here
      const n0 = sent.length; await p.locator('.bs-change').click(); await p.waitForSelector('.bs-edit input', { timeout: 5000 }).catch(() => {});
      const promise = await p.locator('.bs-edit').innerText().catch(() => ''), fields = await p.locator('.bs-edit input').count();
      // (a number no person is: the card answers in its own words, keeps the field open and keeps nothing)
      await p.fill('.bs-edit input', '300').catch(() => {}); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
      const wrong = await p.evaluate(() => ({ says: (document.querySelector('.bs-edit small') || {}).textContent || '', open: !!document.querySelector('.bs-edit input'), kept: localStorage.getItem('beforeus.height'), cm: window.__globe3d.beside().cm }));
      await p.fill('.bs-edit input', '123').catch(() => {}); await p.keyboard.press('Enter');
      const B2 = await p.waitForFunction(() => { const q = window.__globe3d.beside(); return q && q.cm === 123 && !q.editing && q; }, null, { timeout: 10000 }).then(h => h.jsonValue(), () => null), S2 = scale(B2);
      ok(dev + ': “use my height” opens one number field that says it stays on this device; 300 is refused in plain words and nothing is kept; with 123 cm the child is “you”, the drawing is to scale again and the sentence says eleven of you',
        fields === 1 && /stays on this device and is never sent/.test(promise) && /^Between 50 and 230 cm, or leave it empty for a ten-year-old\./.test(wrong.says) && wrong.open && wrong.kept === null && wrong.cm === 140 && !!B2 && B2.set && B2.who === 'you, 123 cm' && B2.kept === '123' && fits(S2) && B2.kid.h < 0.95 * B.kid.h
        && B2.says === 'Up to about 13 m long: about ' + NUM[count(13 / 1.23)] + ' of you lying head to toe.' && B2.n === 11 && await p.locator('.bs-change').innerText() === 'change',
        JSON.stringify({ promise, fields, wrong, S2, kid: B2 && [+B.kid.h.toFixed(1), +B2.kid.h.toFixed(1)], who: B2 && B2.who, kept: B2 && B2.kept, says: B2 && B2.says }));
      // a wingspan is a measured line: no outline in the drawing, the small picture beside the name its own shape, and a relative's said so
      const Q = await card('quetzalcoatlus'), HQ = await head();
      ok(dev + ': a wingspan is a measured line as long as the card’s wingspan, to the pixel, with no outline stretched to fit; its small picture keeps its shape beside the name',
        !!Q && Q.mode === 'line' && Q.lk === 'w' && !Q.out && !!Q.line && Math.abs(Q.line.w - Q.len * pxm(Q)) <= 1 && Q.label === 'wingspan 11 m' && /The line is its wingspan\..+no outline is stretched to fit\./.test(Q.note || '')
        && Q.says === 'Up to about 11 m from wingtip to wingtip: about ' + NUM[count(11 / 1.23)] + ' of you lying head to toe.' && HQ.sil != null && Math.abs(HQ.sil - Q.pic[0] / Q.pic[1]) < 0.03 * Q.pic[0] / Q.pic[1] && /outline of a relative/.test(HQ.credit),
        JSON.stringify({ mode: Q && Q.mode, d: Q && Q.line && +(Q.line.w - Q.len * pxm(Q)).toFixed(2), says: Q && Q.says, note: Q && Q.note, sil: HQ.sil }));
      // a relative's outline says whose it is right under the drawing, with its artist; the credit in full stays at the foot of the card
      const R = await card('pachycephalosaurus'), HR = await head(), SR2 = scale(R);
      ok(dev + ': a relative’s outline is named right under the drawing with its artist, laid to the card’s length to the pixel, and the card’s foot still credits the picture in full',
        !!R && R.mode === 'outline' && R.level === 2 && fits(SR2) && /^The outline is a relative’s, .+, laid to this size\. Outline by .+\.$/.test(R.note || '') && /Silhouette by .+, from PhyloPic\./.test(HR.credit) && HR.sil == null,
        JSON.stringify({ SR2, note: R && R.note, credit: HR.credit.slice(0, 140) }));
      // a card whose size is not a length (“Duck-sized”) says so and draws nothing to scale; its picture stays small beside its name
      const V = await card('vegavis'), HV = await head();
      ok(dev + ': a card with no length says so and draws nothing to scale', !!V && V.mode === 'none' && V.len == null && !V.stage && !V.kid && !V.out && !V.line && V.says === 'No length is known well enough to draw it to scale.' && HV.sil != null,
        JSON.stringify(V && { mode: V.mode, says: V.says, stage: V.stage }));
      // the “?” beside the child says how the drawing is made, and that the height stays here
      await card('tyrannosaurus-rex'); await p.locator('.bs-you .g3-q').click(); await p.waitForTimeout(250);
      const part = await p.locator('.g3-how.part').innerText().catch(() => ''); await p.locator('.g3-how .x').click().catch(() => {}); await p.waitForTimeout(200);
      ok(dev + ': the “?” beside the child opens how the drawing is made: whose size, how an outline is laid to it, what is not drawn, and that the height stays on this device',
        /You beside them/.test(part) && /Your height stays on this device/.test(part) && /The size is the card’s own/.test(part) && /A wingspan is a measured line/.test(part) && await p.locator('.lf-card .bs').count() === 1, part.slice(0, 160));
      // nothing carried it away: no request since it was typed, no address, no cookie, no shared link; only this device's own storage holds it
      let link = null; if (!mob) { await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
        await p.evaluate(() => navigator.clipboard.writeText('')); await p.locator('.g3-share').click(); await p.waitForTimeout(300); link = await p.evaluate(() => navigator.clipboard.readText()); }
      const kept = await p.evaluate(() => ({ href: location.href, cookie: document.cookie, keys: Object.keys(localStorage).filter(k => localStorage.getItem(k) === '123'), session: Object.keys(sessionStorage).length }));
      const carried = sent.slice(n0).filter(([m, u, body]) => m !== 'GET' || /123|height/i.test(u.replace(/^https?:\/\/[^/]+/, '') + ' ' + body));
      ok(dev + ': the reader’s height never leaves the device: no request carries it, nor the address, a cookie or a shared link; one key of this device’s storage holds it',
        carried.length === 0 && !/123|height/i.test(kept.href.replace(/^https?:\/\/[^/]+/, '')) && !/123/.test(kept.cookie) && JSON.stringify(kept.keys) === '["beforeus.height"]' && (mob || (/open=life:tyrannosaurus-rex/.test(link) && !/123|height/i.test(link.replace(/^https?:\/\/[^/]+/, '')))),
        JSON.stringify({ after: sent.length - n0, carried: carried.slice(0, 3), kept, link }));
      // emptied, the field gives the ten-year-old back and forgets the number
      await p.locator('.bs-change').click(); await p.fill('.bs-edit input', '').catch(() => {}); await p.keyboard.press('Enter');
      const B3 = await p.waitForFunction(() => { const q = window.__globe3d.beside(); return q && !q.set && !q.editing && q; }, null, { timeout: 10000 }).then(h => h.jsonValue(), () => null);
      ok(dev + ': the field left empty gives the ten-year-old back and the device forgets the number', !!B3 && B3.cm === 140 && B3.kept === null && B3.who === 'a ten-year-old, about 140 cm' && /nine ten-year-olds/.test(B3.says), JSON.stringify(B3 && { cm: B3.cm, kept: B3.kept, says: B3.says }));
      p.off('request', onReq); await p.locator('.lf-card .x').click().catch(() => {}); await p.waitForTimeout(300); }
    // “THE EARTH, THEN” AND “YOUR ANCESTOR, THEN” (GlobeThen.tsx; Evan, 17 Dec 2026, of an app that says its moment in a headline, a sentence and
    // three figures: “consider some features Google earth has or even apps like this one”). The line under the period says the moment in words, and
    // opens a card: a paragraph, at most three figures, what was already here, not yet and gone, and the temperature's curve with a sentence that
    // reads it. Every word is a template filled from the atlas's own numbers, so at twelve fixed moments and at every plate each number is worked
    // out again here (thenWant) and the words are held to it
    if (ready) {
      const TS = [0, 0.02, 3, 66.1, 150, 252, 300, 445, 540, 700, 1000, 2000], sp = s => String(s == null ? '' : s).replace(/\u00a0/g, ' '), words = s => (s.match(/\S+/g) || []).length;
      const PL = [...new Set([...require('../src/content/events.json'), ...require('../src/content/sites.json')].map(x => +x.t).filter(x => x > 0 && !TS.includes(x)))];
      await p.goto(url + '#/globe3d/150');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 150 && !!(window.__globe3d.then(150).you || {}).shown, null, { timeout: 240000 }).catch(() => {});
      const got = await p.evaluate(ts => { const W = window.WorldMap, any = W.seaShare(100);
        return ts.map(t => ({ t, th: window.__globe3d.then(t), e: { sl: W.seaLevel(t), share: W.seaShare(t), ice: W.iceReach(t), ice0: W.iceReach(0), seas0: any ? any.today : null, maxt: W.MAXT } })); }, [...TS, ...PL]);
      const bad = { words: [], warmth: [], sea: [], ice: [], land: [], event: [], read: [], bold: [], stage: [], you: [] }, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const LANDS = [...new Set(GJ.labels.map(l => l[0].replace(/\s*\(.*\)$/, '')))], SPARKS = [...new Set(GJ.sparks.map(s => s.name.replace(/\s*\(.*\)$/, '')))], T0 = GJ.climate.today;
      for (const { t, th, e } of got) { const w = thenWant(t, e), lede = sp(th.lede), para = sp(th.para), at = t + ': ', both = lede + ' ' + para;
        const figs = th.figs.map(f => ({ k: f.k, num: sp(f.num), line: sp(f.line), today: sp(f.today) })), fig = k => figs.find(f => f.k === k), all = [both, ...figs.map(f => f.num + ' ' + f.line + ' ' + f.today)].join(' ');
        // a line of at most 20 words, a paragraph of at most 60, at most three figures
        if (words(lede) > 20 || words(para) > 60 || words(lede) !== th.ledeWords || words(para) !== th.paraWords || figs.length > 3) bad.words.push(at + [words(lede), words(para), figs.length].join('/'));
        // warmth against today, from the curve (inside the Ice Age from the sea level); no temperature where the record has none
        const fw = fig('warmth');
        if (w.T == null) { if (/°C/.test(all) || fw || !/gives no temperature/.test(th.read)) bad.warmth.push(at + 'a temperature where the record has none'); }
        else if (w.today) { if (!fw || fw.num !== T0 + ' °C' || !para.includes('about ' + T0 + ' °C')) bad.warmth.push(at + JSON.stringify(fw)); }
        else { const num = w.same ? '0 °C' : (w.d > 0 ? '+' : '−') + w.deg + ' °C';
          if (!fw || fw.num !== num || !fw.today.includes(T0 + ' °C') || (!w.same && !fw.line.includes('about ' + Math.round(w.T) + ' °C on average')) || !lede.toLowerCase().includes(w.warm.toLowerCase())
            || !para.includes(w.same ? 'about as warm as today' : 'about ' + w.deg + ' °C ' + w.dir + ' than today')) bad.warmth.push(at + [num, w.warm, fw && fw.num, lede].join(' ~ ')); }
        // the sea level of the last 3.6 million years, measured from today's; else the share of the continents under the sea, as the map of that time
        // draws it, with no share of today's beside it (the lead, 20 Dec 2026: “21% then, 25% today” at the end of the Cretaceous read as less sea
        // over the land in a warm age without ice caps; the step from today's map to the one of 5 million years ago, 25% to 19%, is the maps', not the sea's)
        const fl = fig('sea'), fz = fig('seas');
        if (w.sea != null) { const a = Math.abs(w.sea), dir = w.sea < 0 ? 'lower' : 'higher';
          if (!fl || fz || fl.num !== (w.sea > 0 ? '+' : w.sea < 0 ? '−' : '') + a + ' m' || (a >= 10 && !lede.includes('The sea stands ' + a + ' m ' + dir)) || (a >= 5 && !para.includes(a + ' m ' + dir + ' than today'))
            || (a < 5 && /\d m (lower|higher)/.test(both))) bad.sea.push(at + [w.sea, fl && fl.num, lede].join(' ~ ')); }
        else if (w.seas != null) { if (fl || !fz || fz.num !== Math.round(w.seas) + '%' || (!w.today && (fz.today !== 'As the map of that time draws it.' || /\d\s*%/.test(fz.today)))) bad.sea.push(at + [w.seas, JSON.stringify(fz)].join(' ~ ')); }
        else if (fl || fz) bad.sea.push(at + 'a figure for the sea with no record behind it');
        // the ice as the map draws it: the figure is the engine's reach, and no sentence speaks of ice but as what the map draws
        const fi = fig('ice'), iceSaid = (both.match(/\bice\b/g) || []).length, iceDrawn = (both.match(/the map draws [^.;]*?\bice\b/gi) || []).length;
        if ((t > e.maxt ? figs.length > 0 : !fi || fi.num !== w.ice) || iceSaid !== iceDrawn || (w.ice === 'None' && iceSaid && !/the map draws no ice caps/i.test(both)) || (w.ice !== 'None' && /no ice/i.test(both)))
          bad.ice.push(at + [w.ice, fi && fi.num, iceSaid, iceDrawn].join(' ~ '));
        // the lands: only names lettered on the globe at that age; drawn flat, and said so, before the elevation maps begin; none before the oldest map
        const said = LANDS.filter(n => new RegExp('\\b' + esc(n) + '\\b').test(both));
        if (t > e.maxt ? lede !== 'No one knows where the land was this far back.' || said.length > 0 || !/oldest map of the continents begins 1\.8 billion years ago/.test(para)
          : said.some(n => !w.lands.includes(n)) || th.raw.land.names.some(n => !w.lands.includes(n)) || (t > 540 && !(/drawn flat/.test(lede) && /drawn flat/.test(para))) || (t <= 540 && /drawn flat/.test(both)))
          bad.land.push(at + [said.join(','), w.lands.join(',')].join(' ~ '));
        // the eruption or impact of the moment, by its name on the globe, and none where the data has none
        const ev = SPARKS.filter(n => both.includes(n));
        if (w.today || t > e.maxt || !w.sparks.length ? ev.length > 0 : !(ev.length >= 1 && ev.every(n => w.sparks.includes(n)) && lede.includes(ev[0]) && para.includes(ev[0]))) bad.event.push(at + [ev.join(','), w.sparks.join(',')].join(' ~ '));
        // the sentence that reads the curve, counted from the curve
        const k = w.rank == null ? 0 : Math.round(w.rank * 10), rd = w.rank == null ? 'The record of Earth’s warmth stops ' + (GJ.climate.temp.length - 1) + ' million years ago.' : w.rank >= 0.95 ? 'Warmer than almost every moment'
          : w.rank <= 0.05 ? 'Colder than almost every moment' : k === 5 ? 'Near the middle: warmer than about half the moments' : k > 5 ? 'Warmer than about ' + k + ' in 10 moments' : 'Colder than about ' + (10 - k) + ' in 10 moments';
        if (!th.read.startsWith(rd) || (w.rank != null && !th.read.endsWith('of the last ' + (GJ.climate.temp.length - 1) + ' million years.'))) bad.read.push(at + th.read + ' ~ ' + rd);
        // every bold value opens how it is known: its “?” part, the eruption's own card, or the card that stands in for the ancestor
        if (!th.bold.length || !th.bold.every(v => (v.how || v.spark || v.you) && para.includes(sp(v.v)))) bad.bold.push(at + JSON.stringify(th.bold));
        // already here, not yet, gone: the nearest few of the guardrails' firsts and lasts, each with its distance in time
        const F = GJ.firsts, near = d => d < Math.max(t * 0.02, 0.001), want = {
          here: F.filter(f => f.first != null && f.first >= t).sort((a, b) => a.first - b.first).slice(0, 3).map(f => [f.id, near(f.first - t) ? 'just appearing' : 'for ' + gapWords(f.first - t)]),
          yet: F.filter(f => f.first != null && f.first < t).sort((a, b) => b.first - a.first).slice(0, 2).map(f => [f.id, 'in ' + gapWords(t - f.first)]),
          gone: F.filter(f => f.last != null && f.last > t).sort((a, b) => a.last - b.last).slice(0, 2).map(f => [f.id, near(f.last - t) ? 'just gone' : 'for ' + gapWords(f.last - t)]) };
        const have = { here: th.stage.here.map(r => [r.id, r.say]), yet: th.stage.yet.map(r => [r.id, r.say]), gone: th.stage.gone.map(r => [r.id, r.say]) };
        if (JSON.stringify(want) !== JSON.stringify(have)) bad.stage.push(at + JSON.stringify(have) + ' ~ ' + JSON.stringify(want));
        // the reader's own line closes the paragraph (not at Today, where the reader is): the span's words, and for a stand-in that it is a cousin, with its own age
        const u = th.you, y = w.you;
        if (w.today ? u : !u || u.what !== y.what || u.id !== y.id || u.from !== y.from || u.to !== y.to || !para.endsWith(': ' + y.what + '.') || !/^Your ancestors? then$/.test(u.lead)
          || (y.id ? !/close cousin|not the ancestor/.test(u.shown || '') || (u.alive === false && !/It lived (about )?[\d.,–]+ (million|thousand)? ?years ago\./.test(u.shown)) : u.shown != null)) bad.you.push(at + JSON.stringify(u)); }
      const no = (name, list) => ok(dev + ': the Earth, then: ' + name, got.length >= 12 && !list.length, list.slice(0, 4).join(' | '));
      no('at twelve fixed moments and every plate the line is at most 20 words, the paragraph at most 60, with at most three figures', bad.words);
      no('the warmth in the line, the paragraph and the figure is the curve’s own, against today’s; before 540 million years ago no temperature is given', bad.warmth);
      no('the sea level (the last 3.6 million years) or the seas over the continents is the engine’s own figure; the sea level is measured from today’s, and no share of today’s is set beside a past map’s (today’s map is measured, an older one worked out: the small print says so)', bad.sea);
      no('the ice figure is how far the engine’s ice reaches, and ice is only ever spoken of as what the map draws', bad.ice);
      no('the lands named are the ones lettered on the globe at that age; drawn flat is said before 540 million years ago, and no land before the oldest map', bad.land);
      no('the eruption or impact of the moment is named, and none where the data has none', bad.event);
      no('the sentence that reads the temperature’s curve is counted from the curve', bad.read);
      no('every bold value in the paragraph opens how it is known', bad.bold);
      no('already here, not yet and gone are the nearest firsts and lasts of the guardrails, each with its distance in time', bad.stage);
      no('your ancestor closes the paragraph with its span’s words; a stand-in is called a close cousin, and gives its own age when it lived at another time', bad.you);
      // the reader's own line: every moment of Earth's history lies in exactly one span (at a shared edge the older span holds), with no gap; the page
      // answers the same at every edge and either side of it; every stand-in is a card of this atlas (a human-family card for the human family)
      { const S = GJ.you.spans, edges = [...new Set(S.flatMap(y => [y.from, y.to]))], life = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'life.json'), 'utf8'));
        const probes = [...edges, ...edges.map(x => x + 1e-4), ...edges.map(x => x - 1e-4), ...Array.from({ length: 46 }, (_, i) => i * 100 + 33)].filter(x => x >= 0 && x <= 4567);
        const one = probes.filter(t => S.filter(y => t >= y.to && (t < y.from || (y === S[0] && t === y.from))).length !== 1), joined = S.every((y, i) => y.from === (i ? S[i - 1].to : 4567) && y.from > y.to) && S[S.length - 1].to === 0;
        const page = await p.evaluate(ts => ts.map(t => { const u = window.__globe3d.then(t).you; return u ? u.from : null; }), probes.filter(t => t > 0.001));
        const differ = probes.filter(t => t > 0.001).filter((t, i) => page[i] !== S.find(y => t <= y.from && t >= y.to).from);
        const cards = S.map(y => y.id ? life.find(x => x.id === y.id) : null), lost = S.filter((y, i) => y.id && !cards[i]).map(y => y.id), early = S.filter(y => !y.id);
        ok(dev + ': your ancestor: every moment from today to 4,567 million years ago lies in exactly one span of the line (the older span holds a shared edge), and the page answers so',
          S.length > 20 && joined && !one.length && !differ.length, JSON.stringify({ n: S.length, joined, one, differ }));
        ok(dev + ': your ancestor: every stand-in is a card of this atlas; only the three oldest spans, before 600 million years ago, have none; the line has its papers',
          !lost.length && early.length === 3 && early.every(y => y.to >= 600) && GJ.you.papers.length > 0 && GJ.you.papers.every(r => r.d && r.y), JSON.stringify({ lost, early: early.map(y => y.from) })); }
      // the eyeroll test reads every sentence the templates make (tools/eyeroll.mjs read()): the classic mistakes, and the guardrails at each moment
      // (nothing named before its first, no group after its last); “Not yet” and “Gone” say what is not there, so they are read for mistakes only
      { const { read } = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'tools', 'eyeroll.mjs')).href), list = [];
        for (const { t, th } of got) { const para = sp(th.para), cut = para.search(/Your ancestors? then: /);
          list.push({ where: t + ' line', text: sp(th.lede), t }, { where: t + ' paragraph', text: cut < 0 ? para : para.slice(0, cut), t }, { where: t + ' figures', text: th.figs.map(f => sp(f.label + ': ' + f.num + ' ' + f.line + ' ' + f.today)).join('\n'), t },
            { where: t + ' already here', text: th.stage.here.map(r => r.name + ', ' + r.say + '.').join('\n'), t }, { where: t + ' not yet, gone, the curve', text: [...th.stage.yet, ...th.stage.gone].map(r => r.name + ', ' + r.say + '.').join('\n') + '\n' + th.read });
          if (th.you) list.push({ where: t + ' ancestor', text: th.you.lead + ': ' + th.you.what + '.', t, line: true }, { where: t + ' stand-in', text: th.you.shown || '' }); }
        for (const y of GJ.you.spans) list.push({ where: 'span from ' + y.from, text: y.what + '.', t: y.from, line: true }, { where: 'span to ' + y.to, text: y.what + '.', t: y.to, line: true }, { where: 'span ' + y.from + '–' + y.to, text: y.text });
        const hits = read(list), trap = read([{ where: 'x', text: 'The dinosaurs died out.' }, { where: 'x', text: 'Tiktaalik is the ancestor of all land animals.' }, { where: 'x', text: 'Grass covers the plain.', t: 150 }, { where: 'x', text: 'A small furry mammal.', t: 300, line: true },
          { where: 'x', text: 'An early proto-mammal, lizard-shaped.', t: 330, line: true }, { where: 'x', text: 'The map draws no ice caps.', t: 150 }]);
        ok(dev + ': the eyeroll test reads every sentence the templates make, at the twelve moments, every plate and every span of the reader’s line: no classic mistake, nothing before its first, no group after its last',
          list.length > 150 && !hits.length && trap.length === 4, JSON.stringify({ n: list.length, hits: hits.slice(0, 4), trap: trap.map(h => h.rule) })); }
      // on the screen: the line under the period is the moment's own, and the header holds nothing else in prose (the climate line and the opener's
      // paragraph are gone from it); on a phone it stays in its three lines' room, above the Earth
      // (the whole Earth first: in the whole run a check before this block leaves the view close in, the Earth then filling the screen behind the header)
      await p.evaluate(() => { const g = window.__globe3d; g.view(20, -30, g.fitDist()); g.bench(2); }); await p.waitForTimeout(400);
      const head = await p.evaluate(() => { const l = document.querySelector('.g3-lede'), r = e => e.getBoundingClientRect(), g = window.__globe3d.light(), d = devicePixelRatio, lr = r(l.querySelector('.g3-lede-t'));
        return { lede: l.textContent, hook: window.__globe3d.then().lede, under: r(l).top >= r(document.querySelector('.g3-per')).bottom - 2, lines: Math.round(lr.height / parseFloat(getComputedStyle(l).lineHeight)), foot: Math.round(lr.bottom),
          right: Math.round(lr.right), w: innerWidth, earthTop: Math.round((g.h - g.box[3]) / d), other: document.querySelectorAll('.g3-when p, .g3-when .g3-climrow, .g3-when .g3-intro, .g3-head .g3-moments').length,
          size: parseFloat(getComputedStyle(l).fontSize), tall: Math.round(r(l).height), label: l.getAttribute('aria-label') || '' }; });
      ok(dev + ': the line under the period is the moment in words, a button that opens “The Earth, then”; the header holds no other prose' + (mob ? ', and on a phone it keeps to three lines, above the Earth' : ''),
        head.lede === head.hook && sp(head.lede) === 'Two great lands, Laurasia and Gondwana. About 6 °C warmer than today; the map draws no ice caps.' && head.under && head.other === 0 && head.size >= 13 && head.right <= head.w - 8
          && /Open The Earth, then/.test(head.label) && (!mob || (head.lines <= 3 && head.foot <= head.earthTop && head.tall >= 44)), JSON.stringify(head));
      // the card: an eyebrow and a headline, the paragraph with its bold values, the figures between hairlines, the three lists, the curve and its sentence;
      // each is the hook's own words, so nothing on the card can differ from what was checked above
      await p.click('.g3-lede'); await p.waitForSelector('.g3-then', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(500);
      const card = await p.evaluate(() => { const c = document.querySelector('.g3-then'); if (!c) return null; const q = s => [...c.querySelectorAll(s)], tx = e => e ? e.textContent : '', th = window.__globe3d.then(), box = document.querySelector('.g3-ledebox'), bs = getComputedStyle(box);
        return { eyebrow: tx(c.querySelector('.th-eyebrow')), head: tx(c.querySelector('.th-head')), para: tx(c.querySelector('.th-para')) === th.para, bold: q('.th-para .th-v').map(e => [e.textContent, e.dataset.opens, e.getAttribute('role'), e.tabIndex]), nBold: th.bold.length,
          figs: JSON.stringify(q('.th-fig').map(f => [f.dataset.k, tx(f.querySelector('b')), tx(f.querySelector('.th-line')), tx(f.querySelector('.th-today'))])) === JSON.stringify(th.figs.map(f => [f.k, f.num, f.line, f.today])), nFigs: q('.th-fig').length,
          figQ: q('.th-fig').every(f => !!f.querySelector('.g3-q')), serif: /Georgia/.test(getComputedStyle(c.querySelector('.th-fig b')).fontFamily) && /Georgia/.test(getComputedStyle(c.querySelector('.th-head')).fontFamily),
          groups: q('.th-grp').map(g => [tx(g.querySelector('h3')), [...g.querySelectorAll('.th-n')].map(tx).join('|')]), stage: [th.stage.here, th.stage.yet, th.stage.gone].map(l => l.map(r => r.name).join('|')),
          read: tx(c.querySelector('.th-read')) === th.read, chart: { n: (c.querySelector('.g3-tc path')?.getAttribute('d') || '').split('L').length, dot: !!c.querySelector('.g3-tc circle') }, rule: /moves only with a new paper/.test(tx(c)),
          papers: q('.src a[href^="https://doi.org/"]').length, expanded: document.querySelector('.g3-lede').getAttribute('aria-expanded'), ledeAside: bs.display === 'none' || bs.visibility === 'hidden', small: Math.min(...q('p, span, button:not(.g3-q):not(.x), h3').filter(e => e.offsetParent && tx(e).trim()).map(e => parseFloat(getComputedStyle(e).fontSize))) }; });
      ok(dev + ': the card opens from the line: the period and the time in an eyebrow, a serif headline, the paragraph and the figures as checked, each bold value a button with what it opens, each figure with its “?”',
        card && card.eyebrow === 'Jurassic · 150 million years ago' && /^The Earth, then/.test(card.head) && card.para && card.bold.length === card.nBold && card.bold.length >= 4 && card.bold.every(v => v[1] && v[2] === 'button' && v[3] === 0)
          && card.figs && card.nFigs === 3 && card.figQ && card.serif && card.expanded === 'true' && card.small >= 12, JSON.stringify(card));
      ok(dev + ': the card lists what was already here, not yet and gone, says a date moves only with a new paper, and charts the temperature with the moment marked under the sentence that reads it',
        card && JSON.stringify(card.groups.map(g => g[0])) === JSON.stringify(['Already here', 'Not yet', 'Gone']) && JSON.stringify(card.groups.map(g => g[1])) === JSON.stringify(card.stage) && /Birds/.test(card.stage[0]) && /Flowering plants/.test(card.stage[1])
          && card.rule && card.read && card.chart.n > 500 && card.chart.dot && card.papers >= 2, JSON.stringify(card && [card.groups, card.stage, card.chart, card.papers]));
      ok(dev + (mob ? ': on a phone the line steps aside while a card is open' : ': on a narrow desktop the line steps aside while a card is open, so no words lie on the Earth beside the card'), card && card.ledeAside, JSON.stringify(card && card.ledeAside));
      // a bold value opens its “?” part with the papers; a name in the lists opens its paper; then the card is back
      { await p.locator('.th-para .th-v[data-opens="climate"]').first().click(); await p.waitForTimeout(300);
        const part = await p.locator('.g3-how.part').innerText().catch(() => ''); await p.locator('.g3-how.part .x').click().catch(() => {}); await p.waitForTimeout(200);
        await p.locator('.th-grp .th-n', { hasText: 'Flowering plants' }).click(); await p.waitForTimeout(200);
        const fact = await p.evaluate(() => { const f = document.querySelector('.th-fact'); return f ? { text: f.textContent, doi: f.querySelectorAll('a[href^="https://doi.org/"]').length } : null; });
        ok(dev + ': a bold value opens how it is known, with its papers, and a name in the lists opens its oldest evidence and its paper', /Warmth, sea level and the seas/.test(part) && /Scotese/.test(part) && /540 million years ago/.test(part)
          && fact && /Flowering plants\. First known 130 million years ago/.test(fact.text) && /oldest evidence found so far/.test(fact.text) && fact.doi >= 1 && await p.locator('.g3-then').isVisible(), part.slice(0, 120) + ' | ' + JSON.stringify(fact)); }
      // the card follows the time, and a shared link opens it: at the end of the Permian it names Pangaea and the Siberian Traps, whose name opens the eruption's own card
      { let link = null; if (!mob) { await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin }); await p.evaluate(() => navigator.clipboard.writeText('')).catch(() => {}); await p.locator('.g3-share').click(); await p.waitForTimeout(300); link = await p.evaluate(() => navigator.clipboard.readText()).catch(() => null); }
        await p.goto(url + '#/globe3d/252?open=then');
        await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 252 && /252 million/.test(document.querySelector('.g3-then .th-eyebrow')?.textContent || ''), null, { timeout: 240000 }).catch(() => {});
        const pm = await p.evaluate(() => { const c = document.querySelector('.g3-then'), th = window.__globe3d.then(); return c ? { eyebrow: c.querySelector('.th-eyebrow').textContent, para: c.querySelector('.th-para').textContent, same: c.querySelector('.th-para').textContent === th.para,
          nums: [...c.querySelectorAll('.th-fig b')].map(b => b.textContent.replace(/\u00a0/g, ' ')), read: c.querySelector('.th-read').textContent } : null; });
        ok(dev + ': a shared link opens the card at its moment (open=then): 252 million years ago, one great land, Pangaea, about 15 °C warmer, no ice caps drawn, the Siberian Traps erupting',
          (mob || /[?&]open=then\b/.test(link || '')) && pm && pm.eyebrow === 'Permian · 252 million years ago' && pm.same && /one great land, Pangaea\./.test(pm.para) && /The Siberian Traps were erupting\./.test(pm.para)
            && JSON.stringify(pm.nums) === JSON.stringify(['+15 °C', '12%', 'None']) && /^Warmer than almost every moment/.test(pm.read), JSON.stringify({ link, pm }));
        await p.locator('.th-para .th-v[data-opens="spark"]').click().catch(() => {}); await p.waitForTimeout(600);
        const sk = await p.evaluate(() => ({ pick: document.querySelector('.g3-pick h2')?.textContent || '', then: !!document.querySelector('.g3-then') }));
        ok(dev + ': the eruption’s name in the paragraph opens the eruption’s own card', /Siberian Traps/.test(sk.pick) && !sk.then, JSON.stringify(sk));
        await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300);
        // with a town set, one clause speaks from it: how far from the equator its ground lay then (the engine's own answer, worked out again here),
        // and whether that was land or sea; its bold value opens “Where was my town?”; the paragraph keeps to its 60 words
        await p.goto(url + '#/globe3d/252?town=Toronto,43.65,-79.38&open=then');
        await p.waitForFunction(() => { const m = window.__globe3d.marks(); return window.__globe3d.ready() && m.town && m.town.name === 'Toronto' && /Toronto/.test(document.querySelector('.g3-then .th-para')?.textContent || ''); }, null, { timeout: 120000 }).catch(() => {});
        const tw = await p.evaluate(() => { const c = document.querySelector('.g3-then'), W = window.WorldMap, ll = W.locate(W.attach(43.65, -79.38, W.MAXT), 252), th = window.__globe3d.then(), v = c && c.querySelector('.th-v[data-opens="town"]');
          return c ? { para: c.querySelector('.th-para').textContent.replace(/\u00a0/g, ' '), same: c.querySelector('.th-para').textContent === th.para, words: th.paraWords, lat: ll && ll[1], bold: v ? v.textContent : null, kept: localStorage.getItem('beforeus.globe3d.town') } : null; });
        if (tw && tw.bold) { await p.locator('.th-para .th-v[data-opens="town"]').click(); await p.waitForTimeout(300); }
        const twPart = await p.locator('.g3-how.part').innerText().catch(() => ''); await p.locator('.g3-how.part .x').click().catch(() => {}); await p.waitForTimeout(200);
        const twWant = tw && tw.lat != null ? Math.round(Math.abs(tw.lat)) + '° ' + (tw.lat > 0 ? 'north' : 'south') : null;
        // (the link's town is shown, never kept; its pin is taken away again, so the checks after this one see none)
        await p.evaluate(() => { document.querySelectorAll('.g3-right .x').forEach(x => x.click()); }); await p.waitForTimeout(300);
        await p.locator('.g3-townbtn:visible').first().click().catch(() => {}); await p.locator('.g3-town .link', { hasText: 'Take the pin away' }).click().catch(() => {}); await p.waitForTimeout(300);
        const twGone = await p.evaluate(() => !window.__globe3d.marks().town);
        ok(dev + ': with a town set, the paragraph says where its ground lay then: as far from the equator as the engine puts it, on land or under the sea; the value opens “Where was my town?”, and the paragraph keeps to 60 words',
          tw && twWant && tw.same && tw.words <= 60 && tw.bold === twWant && new RegExp('The ground under Toronto lay ' + twWant + ' of the equator, (on land|under the sea)\\. Your ancestor then: ').test(tw.para) && /Where was my town/.test(twPart) && !tw.kept && twGone,
          JSON.stringify({ tw, twWant, twGone, part: twPart.slice(0, 60) }));
        await p.evaluate(() => { document.querySelectorAll('.g3-right .x').forEach(x => x.click()); }); await p.waitForTimeout(300); }
      // your ancestor leads the “Life then” list: the line, which card is shown for it (a close cousin, with its own age), and a tap opens that card
      // at the reader's moment, with the way to its own time; the count's sentence is short, to make the row's room
      { await p.goto(url + '#/globe3d/150'); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 150, null, { timeout: 240000 }).catch(() => {});
        await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.g3-info.lf .lf-you', { timeout: 60000 }).catch(() => {});
        const row = await p.evaluate(() => { const l = document.querySelector('.g3-info.lf'), y = l && l.querySelector('.lf-you'), list = l && l.querySelector('.lf-list'), tx = s => l.querySelector(s)?.textContent || '', u = window.__globe3d.then().you;
          return y ? { first: !!list && !!(y.compareDocumentPosition(list) & 4) && !l.querySelector('.lf-list .lf-you'), k: tx('.lf-you-k'), what: tx('.lf-you-what'), shown: tx('.lf-you-shown'), u, pic: !!y.querySelector('.lf-you-pic > *'), button: !!y.querySelector('button.lf-you-b'),
            q: !!y.querySelector('.g3-q'), sub: tx('.lf-sub'), boxed: getComputedStyle(y).borderLeftWidth !== '0px' || getComputedStyle(y).backgroundColor !== 'rgba(0, 0, 0, 0)' } : null; });
        ok(dev + ': your ancestor is the first row of “Life then”: the line, an outline, and under it which card is shown, a close cousin and not the ancestor itself, with its own age',
          row && row.first && row.k === 'Your ancestor then' && row.what === 'A small furry mammal in the dinosaurs’ shadow' && row.shown === row.u.shown && row.shown === 'Shown: Eomaia, a close cousin, not the ancestor itself. It lived about 125 million years ago.'
            && row.u.alive === false && row.pic && row.button && row.q && !row.boxed && row.sub.split(/\s+/).length <= 12 && /Best known first/.test(row.sub), JSON.stringify(row));
        await p.locator('button.lf-you-b').click(); await p.waitForSelector('.lf-card .lf-you-note', { timeout: 30000 }).catch(() => {});
        const note = await p.evaluate(() => { const c = document.querySelector('.lf-card'), n = c && c.querySelector('.lf-you-note'); return n ? { name: c.querySelector('h2').textContent, t: window.__globe3d.t(), text: n.textContent, doi: n.querySelectorAll('a[href^="https://doi.org/"]').length, go: !!n.querySelector('.lf-you-go button') } : null; });
        await p.locator('.lf-you-go button').click().catch(() => {}); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 125, null, { timeout: 240000 }).catch(() => {}); await p.waitForTimeout(400);
        const there = await p.evaluate(() => ({ t: window.__globe3d.t(), card: document.querySelector('.lf-card h2')?.textContent || '', go: !!document.querySelector('.lf-you-go button'), note: !!document.querySelector('.lf-you-note') }));
        ok(dev + ': a tap opens the stand-in’s card at the reader’s moment: the span’s own words, that it is a close cousin and not the ancestor itself, the line’s papers, and “Take me to its time”, which goes there',
          note && note.name === 'Eomaia' && note.t === 150 && /Your ancestor, 165 to 66 million years ago/i.test(note.text) && /your ancestors stay small/.test(note.text) && /close cousin/.test(note.text) && /not the ancestor itself/.test(note.text) && note.doi >= 1 && note.go
            && there.t === 125 && there.card === 'Eomaia' && there.note && !there.go, JSON.stringify({ note, there }));
        await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300);
        // before 600 million years ago no card stands in: the row is words only, and says so; before 540 the card gives no temperature and one figure, the ice
        await p.goto(url + '#/globe3d/700'); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 700, null, { timeout: 240000 }).catch(() => {});
        await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.g3-info.lf .lf-you', { timeout: 60000 }).catch(() => {});
        const old = await p.evaluate(() => { const y = document.querySelector('.g3-info.lf .lf-you'); return y ? { text: y.textContent, button: !!y.querySelector('button.lf-you-b'), k: y.querySelector('.lf-you-k').textContent } : null; });
        await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300);
        await p.click('.g3-lede'); await p.waitForSelector('.g3-then', { timeout: 30000 }).catch(() => {});
        const deep = await p.evaluate(() => { const c = document.querySelector('.g3-then'); return c ? { lede: document.querySelector('.g3-lede').textContent, text: c.textContent, figs: [...c.querySelectorAll('.th-fig')].map(f => f.dataset.k + ' ' + f.querySelector('b').textContent), dot: !!c.querySelector('.g3-tc circle'), read: c.querySelector('.th-read').textContent } : null; });
        ok(dev + ': 700 million years ago: your ancestors are words only (no card stands in this far back), the land is drawn flat and said so, the map’s ice is said as the map’s, and no temperature is given',
          old && !old.button && old.k === 'Your ancestors then' && /Specks of life in the sea/.test(old.text) && /Words only: no card in this atlas stands in this far back/.test(old.text)
            && deep && /drawn flat/.test(deep.lede) && /The map draws ice from pole to pole/.test(deep.lede) && !/°C/.test(deep.lede + deep.text.replace(/30 °C|10 °C|today’s [\d.]+ °C/g, '')) && JSON.stringify(deep.figs) === JSON.stringify(['ice 90°']) && !deep.dot && /gives no temperature/.test(deep.read),
          JSON.stringify({ old, deep: deep && { lede: deep.lede, figs: deep.figs, read: deep.read } }));
        await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300);
        // before the oldest map of the land: the card has no figures and says why; the words written on the Earth (“The globe shows only the sea”) ride
        // on its middle, so with the card open on a phone they move up with it and stay clear of the card (they had stood still, the card's handle across them)
        await p.goto(url + '#/globe3d/2000'); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 2000, null, { timeout: 240000 }).catch(() => {});
        await p.waitForFunction(() => !!document.querySelector('.g3-lede'), null, { timeout: 60000 }).catch(() => {});
        // (the whole Earth first: in the whole run a check before this one leaves the view close in, and the lit disc's box, cut by the screen, is then not the Earth's middle)
        await p.evaluate(() => { const g = window.__globe3d; g.view(20, -30, g.fitDist()); g.bench(2); }); await p.waitForTimeout(400);
        await p.click('.g3-lede'); await p.waitForSelector('.g3-then', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(900);
        const nomap = await p.evaluate(() => { const c = document.querySelector('.g3-then'), bn = document.querySelector('.g3-banner'); if (!c || !bn) return null; const r = bn.getBoundingClientRect(), g = window.__globe3d.light(), d = devicePixelRatio, card = document.querySelector('.g3-right').getBoundingClientRect();
          const eb = c.querySelector('.th-eyebrow'), parts = [...eb.querySelectorAll('.th-ebs > span')].map(e => e.getBoundingClientRect());
          return { para: c.querySelector('.th-para').textContent, figs: c.querySelectorAll('.th-fig').length, banner: bn.textContent, bx: Math.round((r.left + r.right) / 2), by: Math.round((r.top + r.bottom) / 2), bFoot: Math.round(r.bottom), bRight: Math.round(r.right),
            ex: Math.round((g.box[0] + g.box[2]) / 2 / d), ey: Math.round((g.h - (g.box[1] + g.box[3]) / 2) / d), cardTop: Math.round(card.top), cardLeft: Math.round(card.left), eyebrow: eb.textContent,
            // (each part of the eyebrow on one line of its own height: no word of the time left alone on a second line)
            whole: parts.every(q => q.height < 1.6 * parseFloat(getComputedStyle(eb).lineHeight)), read: c.querySelector('.th-read').textContent }; });
        ok(dev + ': 2,000 million years ago: the card says no one knows where the land was and from when a map exists, with no figures and no temperature; the words on the Earth stay on its middle, clear of the card; the eyebrow’s period and time each keep to one line',
          nomap && /^No one knows where the land was this far back\. The oldest map of the continents begins 1\.8 billion years ago\. Your ancestors then: /.test(nomap.para) && nomap.figs === 0 && /gives no temperature/.test(nomap.read)
            && /The globe shows only the sea/.test(nomap.banner) && Math.abs(nomap.bx - nomap.ex) <= 12 && Math.abs(nomap.by - nomap.ey) <= 12 && (mob ? nomap.bFoot <= nomap.cardTop - 8 : nomap.bRight <= nomap.cardLeft - 8)
            && nomap.eyebrow === 'Orosirian · 2,000 million years ago' && nomap.whole, JSON.stringify(nomap));
        await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300); }
    }
    // (the end of “The Earth, then”)
    // THE HAND ON A NAME, AND WHAT A TURN WRITES (smooth motion, 17 Dec 2026; Evan: “the movement needs to be reactive and buttery smooth”). In
    // 1500 CE the names cover a tenth of the Earth's disc, and a drag that began on one did nothing: now a press on a name that moves 6 px is a
    // grab (a real mouse on a desktop, a real finger on a phone), a tap or the keyboard still opens its card, a drag never does, and the panels
    // over the Earth still do not turn it. And a turn costs less: a line whose layer is off is not written at all (each had an empty string
    // written to it on every frame), a line is written only when it changes, to the half pixel; no name's style or classes are read back from
    // the page; the pass that chooses which names are shown runs on every third moving frame, the names only carried on the two between,
    // and what stands when the hand stops is a full pass's
    if (ready) {
      // (the counters first, so the names of the moment about to be made are born inside them: every read of a name's style or classes is counted)
      await p.evaluate(() => { const sd = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'style'), cd = Object.getOwnPropertyDescriptor(Element.prototype, 'className'), has = DOMTokenList.prototype.contains,
          ga = Element.prototype.getAttribute, gcs = window.getComputedStyle, RX = /\bg3-(mk|lay)\b/, mine = e => RX.test(cd.get.call(e)), R = { style: 0, cls: 0, attr: 0, made: 0, what: [] }, px = new WeakMap();
        Object.defineProperty(HTMLElement.prototype, 'style', { configurable: true, enumerable: true, set: sd.set, get() { const s = sd.get.call(this); if (!mine(this)) return s; let q = px.get(this);
          if (!q) { R.made++; q = new Proxy(s, { set(t, k, v) { t[k] = v; return true; }, get(t, k) { const v = t[k]; if (typeof v === 'function') return k === 'getPropertyValue' ? (...a) => { R.style++; return v.apply(t, a); } : v.bind(t);
            if (typeof k === 'string') { R.style++; if (R.what.length < 6) R.what.push(k); } return v; } }); px.set(this, q); } return q; } });
        DOMTokenList.prototype.contains = function (...a) { if (RX.test(this.value)) R.cls++; return has.apply(this, a); };
        Object.defineProperty(Element.prototype, 'className', { configurable: true, enumerable: true, set: cd.set, get() { const v = cd.get.call(this); if (typeof v === 'string' && RX.test(v)) R.cls++; return v; } });
        Element.prototype.getAttribute = function (n) { if ((n === 'style' || n === 'class') && mine(this)) R.attr++; return ga.call(this, n); };
        window.getComputedStyle = function (e, ...a) { if (e instanceof Element && mine(e)) R.attr++; return gcs.call(window, e, ...a); };
        window.__rb = { R, off() { Object.defineProperty(HTMLElement.prototype, 'style', sd); Object.defineProperty(Element.prototype, 'className', cd); DOMTokenList.prototype.contains = has; Element.prototype.getAttribute = ga; window.getComputedStyle = gcs; } }; });
      await p.evaluate(() => { document.querySelectorAll('.g3-right .x').forEach(x => x.click()); window.__globe3d.hand(true); location.hash = '#/globe3d/0.000525'; });
      await p.waitForFunction(() => { const g = window.__globe3d, m = g.ready() && g.t() === 0.000525 && g.marks(); return m && m.cities.length > 0 && m.lines.length > 0; }, null, { timeout: 240000 }).catch(() => {});
      await p.mouse.move(1, 1);
      // (a view is at rest once its frame is drawn and its names placed in full)
      const fit = await p.evaluate(() => window.__globe3d.fitDist()), cam = () => p.evaluate(() => window.__globe3d.cam()), card = () => p.evaluate(() => (document.querySelector('.g3-pick') || {}).innerText || '');
      const rest = async () => { await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.marks().settled && !window.__globe3d.hand().gliding, null, { timeout: 60000 }).catch(() => {}); };
      const home = async () => { await p.evaluate(d => { const g = window.__globe3d; document.querySelectorAll('.g3-right .x').forEach(x => x.click()); g.hand(true); g.view(25, 60, d); }, fit); await p.waitForTimeout(700); await rest(); };
      const ang = (u, v) => Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v))) * 180 / Math.PI;
      // a name with a dot, shown in full, nothing over it, near enough the middle that 120 px towards the middle stays on the Earth
      const nameAt = want => p.evaluate(want => { const g = window.__globe3d, [cx, cy] = g.centre(), c = document.querySelector('canvas.g3-canvas').getBoundingClientRect(), R = g.marks().R; let best = null;
        for (const e of document.querySelectorAll('button.g3-mk:not(.life)')) { if (e.style.visibility !== 'visible' || +e.style.opacity < 1 || (want && e.textContent !== want)) continue;
          const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); if (!top || !e.contains(top)) continue;
          const dx = c.left + cx - x, dy = c.top + cy - y, d = Math.hypot(dx, dy); if (d > R * 0.45) continue;
          if (!best || d < best.d) best = { text: e.textContent, x, y, d: Math.round(d), ux: d > 1 ? dx / d : 1, uy: d > 1 ? dy / d : 0 }; }
        return best; }, want);
      const cdp = mob ? await ctx.newCDPSession(p) : null, touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 })) });
      // (the hand as the device has it; held still a moment before it lets go, so nothing glides on)
      const drag = async (x, y, ux, uy) => { if (mob) { await touch('touchStart', [[x, y]]); for (let k = 1; k <= 12; k++) await touch('touchMove', [[x + ux * 10 * k, y + uy * 10 * k]]); await p.waitForTimeout(400); await touch('touchEnd', []); }
        else { await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 12; k++) await p.mouse.move(x + ux * 10 * k, y + uy * 10 * k); await p.waitForTimeout(400); await p.mouse.up(); await p.mouse.move(1, 1); }
        await p.waitForTimeout(500); await p.evaluate(() => window.__globe3d.hand(true)); };
      await home(); const n = await nameAt(null), c0 = await cam(), h0 = await p.evaluate(() => window.__globe3d.hand());
      if (n) await drag(n.x, n.y, n.ux, n.uy);
      const c1 = await cam(), h1 = await p.evaluate(() => window.__globe3d.hand()), nd = { name: n, turned: +ang(c0, c1).toFixed(2), grabs: h1.soft - h0.soft, card: await card(), focus: await p.evaluate(() => document.activeElement ? document.activeElement.className : '') };
      ok(dev + ': a drag that begins on a name turns the Earth, 120 px of ' + (mob ? 'a finger' : 'the mouse') + ' more than 5° (it had not moved), opens no card and leaves no name focused',
        !!n && nd.turned > 5 && nd.grabs === 1 && !nd.card && !/g3-mk/.test(nd.focus), JSON.stringify(nd));
      // a tap on the same name, and the keyboard on it, still open its card
      await home(); const n1 = n && await nameAt(n.text);
      if (n1) { if (mob) await p.touchscreen.tap(n1.x, n1.y); else await p.mouse.click(n1.x, n1.y); await p.waitForSelector('.g3-pick', { timeout: 8000 }).catch(() => {}); }
      const tapped = await card(); await p.mouse.move(1, 1); await home();
      if (n) { await p.evaluate(want => { const e = [...document.querySelectorAll('button.g3-mk')].find(e => e.textContent === want && e.style.visibility === 'visible'); if (e) e.focus(); }, n.text); await p.keyboard.press('Enter'); await p.waitForSelector('.g3-pick', { timeout: 8000 }).catch(() => {}); }
      const keyed = await card();
      ok(dev + ': a tap on that name still opens its card, and so does the keyboard', !!n && !!n1 && Math.abs(n1.x - n.x) < 1.5 && Math.abs(n1.y - n.y) < 1.5 && tapped.includes(n.text) && keyed.includes(n.text), JSON.stringify({ n, n1, tapped: tapped.slice(0, 60), keyed: keyed.slice(0, 60) }));
      // the panels over the Earth do not turn it: the same drag begun on the title
      await home(); const ttl = await p.evaluate(() => { const r = document.querySelector('.g3-when h1').getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 60), y: r.top + r.height / 2, on: document.elementFromPoint(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2).tagName }; });
      const c2 = await cam(); await drag(ttl.x, ttl.y, 0.6, 0.8); const c3 = await cam(), h3 = await p.evaluate(() => window.__globe3d.hand());
      ok(dev + ': a drag that begins on the title, a panel over the Earth, does not turn it', ttl.on === 'H1' && ang(c2, c3) < 0.01 && h3.soft === h1.soft, JSON.stringify({ ttl, turned: ang(c2, c3), grabs: h3.soft - h1.soft }));
      // a second finger beside one that began on a name: a pinch, at once, and no card
      if (mob && n) { await home(); const two = await p.evaluate(async want => { const g = window.__globe3d, c = document.querySelector('canvas.g3-canvas'), fr = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
          const e = [...document.querySelectorAll('button.g3-mk')].find(e => e.textContent === want && e.style.visibility === 'visible'), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, d0 = g.dist(), s0 = g.hand().soft;
          const ev = (on, type, id, x, y) => on.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
          ev(e, 'pointerdown', 1, x, y); const waits = g.hand().holding; ev(c, 'pointerdown', 2, x + 60, y); const both = g.hand().holding;
          for (let k = 1; k <= 3; k++) { ev(e, 'pointermove', 1, x - 14 * k, y); ev(c, 'pointermove', 2, x + 60 + 14 * k, y); await fr(); }
          ev(e, 'pointerup', 1, x - 42, y); ev(c, 'pointerup', 2, x + 102, y); await fr(); g.hand(true);
          return { waits, both, d0: +d0.toFixed(3), d1: +g.dist().toFixed(3), grabs: g.hand().soft - s0, card: !!document.querySelector('.g3-pick') }; }, n.text);
        ok('phone: a finger that began on a name waits; a second finger beside it makes the two a pinch, which comes closer and opens no card', !two.waits && two.both && two.d1 < two.d0 * 0.9 && two.grabs === 1 && !two.card, JSON.stringify(two)); }
      // what a turn writes: the lines' layers off (as the judge measured: 46 empty strings a frame), a hand turning the Earth for three seconds, a move on every frame
      const sw = async w => { await p.locator('.g3-laybtn').click(); if (!(await p.locator(`.g3-layers button[aria-label="${w}"]`).count())) await p.locator('.g3-laymore').click(); await p.locator(`.g3-layers button[aria-label="${w}"]`).click(); await p.keyboard.press('Escape'); };
      const turn = (min, ms) => p.evaluate(async ([min, ms]) => { const g = window.__globe3d, c = document.querySelector('canvas.g3-canvas'), r = c.getBoundingClientRect(), R = window.__rb.R, raf = () => new Promise(res => requestAnimationFrame(res));
        const ev = (type, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
        const M = { d: 0, style: 0, cls: 0, per: [], over: 0 }, take = l => { for (const x of l) M[x.attributeName === 'd' ? 'd' : x.attributeName === 'style' ? 'style' : 'cls']++; }, mo = new MutationObserver(take);
        // (the paths that hold a line now: a frame may write to those drawn before it or after it, and to no other)
        const PATHS = [...document.querySelectorAll('svg.g3-lines path')], held = () => { const h = new Set(); PATHS.forEach((e, i) => { if (e.getAttribute('d')) h.add(i); }); return h; };
        mo.observe(document.querySelector('svg.g3-lines'), { subtree: true, attributes: true, attributeFilter: ['d'] }); mo.observe(document.querySelector('.g3-marks'), { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        const [cx, cy] = g.centre(), A = g.marks().R * 0.3, at = k => [cx + A * Math.sin(k * 0.16), cy + A * 0.5 * Math.sin(k * 0.32)], u = v => { const s = Math.hypot(...v); return v.map(x => x / s); };
        const c0 = u(g.cam()), f0 = g.perf(), r0 = { ...R }, t0 = performance.now(); let k = 0, far = 0;
        ev('pointerdown', ...at(0)); await raf();
        while ((k < min || performance.now() - t0 < ms) && k < 400) { k++; const d0 = M.d, h0 = held(); const n0 = g.perf().frames, w0 = performance.now(); let j = 0; do { ev('pointermove', ...at(k + 0.2 * Math.sin(j++))); await raf(); } while (g.perf().frames === n0 && performance.now() - w0 < 6000); /* (one step of the hand for each picture really painted: nothing is sent to a chip that is still busy) */ take(mo.takeRecords()); M.per.push(M.d - d0);
          const h1 = held(); let un = h1.size; for (const i of h0) if (!h1.has(i)) un++; M.over = Math.max(M.over, M.d - d0 - un);
          const c1 = u(g.cam()); far = Math.max(far, Math.acos(Math.min(1, c0[0] * c1[0] + c0[1] * c1[1] + c0[2] * c1[2])) * 180 / Math.PI); }
        const t = performance.now(); while (performance.now() - t < 260); ev('pointerup', ...at(k)); await raf(); take(mo.takeRecords()); mo.disconnect(); const f1 = g.perf(); g.hand(true);
        return { moves: k, ms: Math.round(performance.now() - t0), turned: +far.toFixed(1), frames: f1.frames - f0.frames, d: M.d, perFrame: Math.max(0, ...M.per), over: M.over, style: M.style, cls: M.cls,
          read: { style: R.style - r0.style, cls: R.cls - r0.cls, attr: R.attr - r0.attr, what: R.what }, names: { full: f1.names.full - f0.names.full, carried: f1.names.carried - f0.names.carried } }; }, [min, ms]);
      // (each name as the page holds it: shown or not, its classes, its opacity and its place)
      const names = () => p.evaluate(() => [...document.querySelectorAll('.g3-mk')].map(e => e.style.visibility === 'visible' ? [e.className, e.textContent, e.style.opacity, e.style.transform].join('~') : 'hidden~' + e.textContent).join('\n'));
      await home(); await sw('Trade routes'); await sw('Great works');
      await p.waitForFunction(() => window.__globe3d.marks().lines.every(l => !l.drawn), null, { timeout: 20000 }).catch(() => {}); await rest();
      // (the counters count: the names were made inside them, and a read made here on purpose is seen)
      const live = await p.evaluate(() => { const R = window.__rb.R, a = R.style, b = R.cls, e = document.querySelector('.g3-mk'); void e.style.visibility; void e.classList.contains('named'); return { marks: document.querySelectorAll('.g3-mk').length, made: R.made, style: R.style - a, cls: R.cls - b,
        paths: document.querySelectorAll('svg.g3-lines path').length, drawn: window.__globe3d.marks().lines.filter(l => l.drawn).length }; });
      const off = await turn(9, 3000);
      ok(dev + ': a hand turning the Earth with the trade routes and great works switched off writes to no line (each had an empty string written to it on every frame), while the names follow it',
        live.paths > 20 && live.drawn === 0 && off.moves >= 9 && off.ms >= 3000 && off.frames >= off.moves - 1 && off.turned > 5 && off.d === 0 && off.style > off.moves, JSON.stringify({ live, off }));
      ok(dev + ': and reads no name’s style or classes back from the page (the counters, which see a read made on purpose, count none)',
        live.made >= live.marks && live.marks > 60 && live.style === 1 && live.cls === 1 && off.read.style === 0 && off.read.cls === 0 && off.read.attr === 0, JSON.stringify({ live, read: off.read }));
      ok(dev + ': while it turns, which names are shown is worked out on every third frame and the names only carried on the two between',
        off.names.carried >= off.names.full && off.names.full >= 2 && off.names.carried >= 4 && off.names.full + off.names.carried >= off.moves - 1, JSON.stringify({ moves: off.moves, frames: off.frames, names: off.names }));
      // when the hand stops, what stands is a full pass's: the same names, on the same sides, as when every name is placed afresh
      await rest(); const left = await names(); await p.evaluate(() => window.__globe3d.tune({})); const afresh = await names();
      ok(dev + ': when the hand stops the names stand as a full pass places them', left === afresh && left.split('\n').filter(x => !x.startsWith('hidden')).length > 8, JSON.stringify({ shown: left.split('\n').filter(x => !x.startsWith('hidden')).length, same: left === afresh }));
      // and then the loop rests (rule 5: no frames when nothing moves): names that were only carried keep it asking for frames until a full pass has
      // placed them, and no longer — within a few seconds there is a second and a half in which it neither draws nor runs at all
      const quiet = await p.waitForFunction(() => { const g = window.__globe3d, f = g.perf(), n = f.frames + f.idle, now = performance.now(), S = window.__q || (window.__q = { n: -1, at: now });
        if (n !== S.n) { S.n = n; S.at = now; return false; } return now - S.at >= 1500 && g.marks().settled ? { runs: n, stillMs: Math.round(now - S.at) } : false; }, null, { timeout: 30000, polling: 250 }).then(h => h.jsonValue(), () => null);
      ok(dev + ': and once the names have settled after a turn the loop asks for no more frames', !!quiet && quiet.stillMs >= 1500, JSON.stringify(quiet));
      // the lines on again: a frame with the view still writes nothing; turning, only the lines drawn are written, each point to the half pixel
      // (closer in: on a whole Earth smaller than the size at which their names are lettered no route or great work is drawn, so a phone's
      //  whole Earth has no line to measure; at half the distance both devices draw them, 21 Dec 2026)
      await home(); await sw('Trade routes'); await sw('Great works'); await p.waitForTimeout(300); /* (the page remembers where its panels are for a quarter of a second) */ await p.evaluate(d => window.__globe3d.view(25, 60, d * 0.5), fit); await p.waitForTimeout(700);
      await p.waitForFunction(() => window.__globe3d.marks().lines.some(l => l.drawn), null, { timeout: 20000 }).catch(() => {}); await rest();
      const still = await p.evaluate(async () => { const g = window.__globe3d; let d = 0, st = 0; const take = l => { for (const x of l) if (x.attributeName === 'd') d++; else st++; }, mo = new MutationObserver(take);
        mo.observe(document.querySelector('svg.g3-lines'), { subtree: true, attributes: true, attributeFilter: ['d'] }); mo.observe(document.querySelector('.g3-marks'), { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        const f0 = g.perf().frames; for (let i = 0; i < 3; i++) g.pixel(4, 4); g.tune({}); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); take(mo.takeRecords()); mo.disconnect();
        return { frames: g.perf().frames - f0, d, names: st, drawn: g.marks().lines.filter(l => l.drawn).length }; });
      const on = await turn(4, 0), halves = await p.evaluate(() => { let n = 0, bad = 0, paths = 0; for (const e of document.querySelectorAll('svg.g3-lines path')) { const d = e.getAttribute('d') || ''; if (d) paths++;
        d.replace(/[ML](-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => { n += 2; if (!Number.isInteger(+x * 2)) bad++; if (!Number.isInteger(+y * 2)) bad++; return ''; }); } return { n, bad, paths }; });
      ok(dev + ': with the lines switched on, frames drawn with the view still write to no line and move no name; turning, only the lines in view are written, each point to the half pixel',
        // (`over`: the most writes in one frame beyond the paths drawn before it or after it. It had been “no more than the paths drawn at the
        //  end, and six”: close in, where the lines are now measured, a turn brings lines into view and takes others out, so the count at the
        //  end is not the count in a frame; what must not happen is a write to a path that holds no line before or after, and that is counted)
        still.drawn > 0 && still.frames >= 3 && still.d === 0 && still.names === 0 && on.d > 0 && on.over <= 2 && on.perFrame < live.paths && halves.n > 100 && halves.bad === 0, JSON.stringify({ still, on: { d: on.d, perFrame: on.perFrame, over: on.over, moves: on.moves }, paths: live.paths, halves }));
      await home();   // (the whole Earth again: the checks after this one begin from it)
      await p.evaluate(() => { window.__rb.off(); delete window.__rb; }); await p.mouse.move(1, 1); }
    // THE JUDGES' PHONE LIST (blind judges on a phone, 17 Dec 2026; the lead's fixes, 20 Dec): what they marked down, each held here.
    // P1, the life list: a row's kind and dates are a line of their own, never cut (“About 107–73 mil…” was on every row); the key to the bar and
    // the tick stands above the first row; a card whose words run on fades at its lower edge and not at its end, taking no room; a finger leaves
    // no hover behind it (a row shaded by the last tap read as chosen); today's list says “are alive today”
    { await p.goto(url + '#/globe3d/66'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 66, null, { timeout: 240000 }).catch(() => {});
      await p.keyboard.press('Shift'); await p.waitForTimeout(400); await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.lf-list li', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(700);
      const L1 = await p.evaluate(() => { const c = document.querySelector('.g3-info.lf'), rows = [...c.querySelectorAll('.lf-list button')], key = c.querySelector('.lf-axis .lf-key'), bg = e => e ? getComputedStyle(e).backgroundColor : '';
        const af = getComputedStyle(c, '::after');
        return { n: rows.length, cut: rows.filter(r => [...r.querySelectorAll('.lf-when, .lf-name')].some(e => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis')).length,
          whole: rows.filter(r => { const w = r.querySelector('.lf-when'), t = (r.getAttribute('title') || '').split(' — ').pop(); return w && t && w.textContent.endsWith(' · ' + t) && w.getBoundingClientRect().top >= r.querySelector('.lf-name').getBoundingClientRect().bottom - 1; }).length,
          key: key ? key.textContent : '', keyFirst: !!key && !!(key.compareDocumentPosition(rows[0]) & 4), same: !!key && bg(key.querySelector('.kb')) === bg(rows[0].querySelector('.lf-bar')) && bg(key.querySelector('.kn')) === bg(rows[0].querySelector('.lf-now')),
          more: c.dataset.more || null, fade: [af.position, af.height, af.pointerEvents].join(' '), sh: c.scrollHeight, ch: c.clientHeight }; });
      await p.locator('.lf-list li').nth(2).locator('button').hover(); await p.waitForTimeout(200);
      const hov = await p.evaluate(() => getComputedStyle(document.querySelectorAll('.lf-list button')[2]).backgroundColor);
      await p.evaluate(() => { const c = document.querySelector('.g3-info.lf'); c.scrollTop = c.scrollHeight; }); await p.waitForTimeout(500);
      const L2 = await p.evaluate(() => { const c = document.querySelector('.g3-info.lf'); return { more: c.dataset.more || null, sh: c.scrollHeight, end: c.scrollHeight - c.scrollTop - c.clientHeight }; });
      await p.locator('.g3-info.lf .x').click(); await p.waitForTimeout(300);
      ok(dev + ': the life list gives every row its kind and dates whole on a line of their own, with the key to the bar and the tick above the first row',
        L1.n > 10 && L1.cut === 0 && L1.whole === L1.n && L1.key === 'when it livedthis moment' && L1.keyFirst && L1.same, JSON.stringify(L1));
      ok(dev + ': a card whose words run on fades out at its lower edge (no line cut in half), takes no room for it, and does not fade once read to its end',
        L1.sh > L1.ch + 40 && L1.more === '1' && L1.fade === 'sticky 40px none' && L2.more === null && L2.end <= 1 && L2.sh === L1.sh, JSON.stringify([L1.more, L1.fade, L1.sh, L1.ch, L2]));
      ok(dev + (mob ? ': a finger leaves no hover behind it in the life list (a row shaded by the last tap read as chosen)' : ': a pointer over a row of the life list shades it'),
        mob ? hov === 'rgba(0, 0, 0, 0)' : hov !== 'rgba(0, 0, 0, 0)', hov);
    }
    // P4, the Earth and the title: with the life list, an animal's card or a “?” part open, a phone's Earth moves up into the room above the card;
    // its top, the sky's haze included, stays below the title's last line, at the size it had (it had been let 8 px above the title's foot, the haze
    // further: the judges saw the Earth's edge and a pin under the title's words)
    if (mob) {
      const disc = () => p.evaluate(() => { const g = window.__globe3d; g.bench(2); const l = g.light(), d = devicePixelRatio, r = (l.box[2] - l.box[0]) / 2 / d, hd = document.querySelector('.g3-head').getBoundingClientRect(), rt = document.querySelector('.g3-right').getBoundingClientRect();
        return { top: +((l.h - l.box[3]) / d).toFixed(1), haze: +((l.h - l.box[3]) / d - r * 0.075).toFixed(1), w: Math.round(2 * r), head: +hd.bottom.toFixed(1), card: Math.round(rt.top), seen: +(((rt.top - (l.h - l.box[3]) / d) / (2 * r))).toFixed(2) }; });
      const E0 = await disc(), E = {};
      await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.lf-list li', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(900); E.list = await disc();
      await p.locator('.lf-list button').first().click(); await p.waitForSelector('.lf-card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(900); E.animal = await disc();
      await p.locator('.lf-card .g3-q').first().click(); await p.waitForSelector('.g3-how', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(900); E.how = await disc();
      const how = await p.locator('.g3-how').count();
      for (let i = 0; i < 4; i++) { const x = p.locator('.g3-right .x:visible').first(); if (!(await x.count())) break; await x.click(); await p.waitForTimeout(250); }
      ok('phone: with the life list, an animal’s card or a “?” part open, the Earth’s top, its sky’s haze too, stays below the title’s last line, at the size it had, most of it above the card',
        how === 1 && Object.values(E).every(e => e.haze >= e.head && e.top - e.head <= 30 && Math.abs(e.w - E0.w) <= 2 && e.seen >= 0.8 && e.card > e.head + 200), JSON.stringify({ E0, ...E }));
    }
    // P6, no land's or sea's name hangs off the Earth, at rest or while a hand turns it (mid-drag “LAURASIA” ran from the rim out over the stars;
    // measured over 24 views of three moments, a third of the names shown had letters off the disc). A name near the rim is moved in along its own
    // line, never further than keeps it lying across its own point (so names are not lost: dropping them left a phone's view with no land named)
    { await p.goto(url + '#/globe3d/66'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 66, null, { timeout: 240000 }).catch(() => {});
      const names = () => p.evaluate(() => { const g = window.__globe3d, l = g.light(), d = devicePixelRatio, cx = (l.box[0] + l.box[2]) / 2 / d, cy = (l.h - (l.box[1] + l.box[3]) / 2) / d, R = (l.box[2] - l.box[0]) / 2 / d, out = [];
        for (const e of document.querySelectorAll('.g3-mk.land, .g3-mk.ocean, .g3-mk.super, .g3-mk.lake')) { const st = getComputedStyle(e); if (st.visibility === 'hidden' || +st.opacity === 0) continue; const r = e.getBoundingClientRect();
          out.push([e.textContent, Math.round(Math.hypot(Math.max(cx - r.left, r.right - cx), Math.max(cy - r.top, r.bottom - cy)) - R)]); }
        return { n: out.length, off: out.filter(o => o[1] > 2), rim: out.filter(o => o[1] > -6).length }; });
      let shown = 0, rim = 0; const off = [];
      for (let lon = -180; lon < 180; lon += 45) for (const lat of [-35, 20]) { await p.evaluate(a => { const g = window.__globe3d; g.view(a[0], a[1], g.fitDist()); g.bench(2); }, [lat, lon]); const r = await names(); shown += r.n; rim += r.rim; for (const o of r.off) off.push([lat, lon, ...o]); }
      // a hand turns it: a real mouse on a desktop, a real finger on a phone; the names are read between its moves
      const mid = await p.evaluate(() => { const g = window.__globe3d; g.view(20, -60, g.fitDist()); g.bench(2); const l = g.light(), d = devicePixelRatio; return [(l.box[0] + l.box[2]) / 2 / d, (l.h - (l.box[1] + l.box[3]) / 2) / d, (l.box[2] - l.box[0]) / 2 / d]; });
      const cdp6 = mob ? await ctx.newCDPSession(p) : null, touch6 = (type, pts) => cdp6.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 })) });
      const fr = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))), x0 = mid[0] - mid[2] * 0.5, step = mid[2] / 24; let dragN = 0; const dragOff = [];
      if (mob) await touch6('touchStart', [[x0, mid[1]]]); else { await p.mouse.move(x0, mid[1]); await p.mouse.down(); }
      for (let i = 1; i <= 24; i++) { const x = x0 + i * step, y = mid[1] + (i % 4); if (mob) await touch6('touchMove', [[x, y]]); else await p.mouse.move(x, y); await fr(); const r = await names(); dragN += r.n; for (const o of r.off) dragOff.push([i, ...o]); }
      if (mob) await touch6('touchEnd', []); else await p.mouse.up(); await p.waitForTimeout(300);
      const pn = await p.evaluate(() => { const g = window.__globe3d; g.hand(true); return g.perf().names; });
      ok(dev + ': no land’s or sea’s name hangs off the Earth, in sixteen views at rest or while a hand turns it; names near the rim are moved in along their own line, not lost',
        shown >= (mob ? 14 : 18) && off.length === 0 && rim >= 2 && dragN >= 12 && dragOff.length === 0 && pn.carried > 0, JSON.stringify({ shown, rim, off: off.slice(0, 5), dragN, dragOff: dragOff.slice(0, 5), pn }));
    }
    // P5, a “?” part says which line it explains (the part hides the card that line was on: a judge on a phone could no longer see what he had
    // asked about): a card's row with its label, without the “?”s and the small print; one phrase of a line that holds several; nothing for a
    // heading, whose part's title already says it, or for the whole account. Its closing link is the app's (it had been a browser's blue), inside
    // the card; where its words run on it fades at its lower edge; and the account no longer says “the atlas map’s” (insider talk)
    { const lp = await p.evaluate(() => { const g = window.__globe3d; g.view(35, -100, g.fitDist()); g.bench(2); return g.landPoint(); });
      if (lp) await p.evaluate(a => window.__globe3d.tapAt(a[0], a[1]), lp); await p.waitForSelector('.g3-info dl', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500);
      const row = await p.evaluate(() => { const dt = [...document.querySelectorAll('.g3-info dl dt')].find(d => /^(Height|Depth)/.test(d.textContent)); if (!dt) return null; const dd = dt.nextElementSibling;
        return { label: dt.childNodes[0].textContent, value: dd.childNodes[0].textContent, small: (dd.querySelector('small') || {}).textContent || '' }; });
      const part = () => p.evaluate(() => { const c = document.querySelector('.g3-how'); if (!c) return null; const a = c.querySelector('.g3-asked'), l = c.querySelector('.src .link'), cr = c.getBoundingClientRect(), lr = l && l.getBoundingClientRect(), af = getComputedStyle(c, '::after');
        return { h2: c.querySelector('h2').textContent, said: a ? a.textContent : null, quoted: a ? getComputedStyle(a.querySelector('q')).quotes : '', size: a ? parseFloat(getComputedStyle(a).fontSize) : 0,
          link: l ? l.textContent : '', colour: l ? getComputedStyle(l).color : '', line: l ? getComputedStyle(l).textDecorationLine : '', inside: !!lr && lr.left >= cr.left && lr.right <= cr.right + 0.5,
          more: c.dataset.more || null, fade: [af.position, af.height, af.pointerEvents].join(' '), runs: c.scrollHeight > c.clientHeight + 8, cards: [...document.querySelectorAll('.g3-right > .g3-info')].filter(e => e.getClientRects().length).length }; });
      const open = async sel => { await p.locator(sel).first().click(); await p.waitForSelector('.g3-how', { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(350); const r = await part(); return r; };
      const shut = async () => { await p.locator('.g3-how .x').click().catch(() => {}); await p.waitForTimeout(250); };
      const h = await open('.g3-info dl dt .g3-q'); await shut();
      const coast = await open('.g3-info dd.g3-drawn .g3-q >> nth=1'); await shut();
      const painted = await open('.g3-info dd.g3-drawn .g3-q >> nth=-1');
      await p.locator('.g3-how .src .link').click(); await p.waitForTimeout(400);
      const whole = await p.evaluate(() => { const c = document.querySelector('.g3-how'); return { part: c.classList.contains('part'), asked: !!c.querySelector('.g3-asked'), words: c.innerText }; }); await shut();
      await p.locator('.g3-right .x:visible').first().click().catch(() => {}); await p.waitForTimeout(250);
      await p.locator('.g3-lifebtn').click(); await p.waitForSelector('.lf-list li', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(400);
      const head = await open('.g3-info.lf h2 .g3-q'); await shut(); await p.locator('.g3-info.lf .x').click().catch(() => {}); await p.waitForTimeout(250);
      ok(dev + ': a “?” part says which line it explains: a card’s row with its label, less the “?” and the source’s small print; one phrase of a line that holds several “?”s; nothing for a heading or for the whole account',
        row && h && h.said === 'This explains: ' + row.label + ': ' + row.value && row.small.length > 8 && !h.said.includes(row.small) && /“.*”/.test(h.quoted) && h.size >= 12 && h.cards === 0
          && coast && coast.said === 'This explains: How it is drawn: the coast' && painted && painted.said === 'This explains: How it is drawn: anything under about 110 km is painted'
          && head && head.said === null && /^Life/.test(head.h2) && !whole.part && !whole.asked, JSON.stringify({ row, h, coast: coast && coast.said, painted: painted && painted.said, head: head && [head.h2, head.said] }));
      ok(dev + ': a “?” part’s closing link is the app’s own gold, underlined, inside the card; a part whose words run on fades at its lower edge; the account never says “the atlas map’s”',
        h && h.link === 'All of how this globe is made →' && h.colour === 'rgb(243, 215, 156)' && /underline/.test(h.line) && h.inside && painted.inside
          && (!h.runs || (h.more === '1' && h.fade === 'sticky 40px none')) && (mob ? h.runs : true) && !/atlas map/i.test(whole.words) && /classic view’s map/.test(whole.words),
        JSON.stringify({ h, atlas: (whole.words.match(/.{30}atlas map.{20}/i) || [])[0] }));
    }
    // a card opens high enough to show its title, its first lines and its main action, and on a phone the Earth moves up into the room above it
    // (the share eval: the Kem Kem's card had shown only its picture, everything to read below the fold. Its words and first animals now stand there
    // instead of “Step into it”, which moved below the animals: the picture at the card's head, drawn in code, is itself a way in)
    // (last of the device's checks: “Take me to…” turns the globe, as a reader's hand does, so the moments after it would no longer turn to their land)
    if (ready) {
      await p.locator('.g3-findbtn:visible').first().click(); await p.fill('.g3-find input', 'Kem Kem'); await p.waitForTimeout(300); await p.keyboard.press('Enter');
      await p.waitForSelector('.g3-pick .go', { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(900);
      const cd = await p.evaluate(() => { const r = e => e && e.getBoundingClientRect(), c = r(document.querySelector('.g3-right')), h = r(document.querySelector('.g3-pick h2')), g = r(document.querySelector('.g3-pick .ss-lead li')), im = r(document.querySelector('.g3-pick .ss-pic a[href^="#/diorama/"] canvas[data-drawn="true"]')), l = window.__globe3d.light(), d = devicePixelRatio;
        return c && h && g ? { top: Math.round(c.top), h2: Math.round(h.bottom), go: Math.round(g.bottom), im: im ? Math.round(im.height) : 0, vh: innerHeight, shown: +((c.top - (l.h - Math.max(l.box[1], l.box[3])) / d) / (Math.abs(l.box[3] - l.box[1]) / d)).toFixed(2) } : null; });
      // (its card is taller than an animal's, so the Earth's middle is under it: a third of the Earth or more shows above, with the place's own pin in it, which the story block checks)
      ok(dev + ': a famous place’s card shows its place from above, drawn in code (a way in), its title, its words and its first animal without scrolling' + (mob ? ', and a third of the Earth or more shows above it' : ''), cd && cd.h2 < cd.vh && cd.im >= 60 && cd.go <= cd.vh - 8
        && (!mob || cd.shown > 0.33), JSON.stringify(cd)); }
    ok(dev + ': the living globe raises no errors', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close(); }
  // NEVER CHANCE, DRAWN (CLAUDE.md rule 5; Evan, 15 Dec 2026: “an eyeroll test on the presence, effectiveness and adequacy of the deterministic
  // systems”): the same moment and view is the same picture whatever came before it. A fresh page, and a page that has been to other moments,
  // opened a card and come back: the globe's frame identical to the pixel (hash()), the same names shown and named, and the same words: the line
  // under the period and everything its card says (“The Earth, then”, templates filled from the data: then())
  if (run('same-picture')) { const look = async (p, t) => { await p.evaluate(t => { location.hash = '#/globe3d/' + t; }, t);
      await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t, t, { timeout: 240000 }).catch(() => {});
      await p.waitForTimeout(800); await p.waitForFunction(() => window.__globe3d.ready() && !!(window.__globe3d.then().you || {}).shown, null, { timeout: 240000 }).catch(() => {});
      return p.evaluate(() => { const g = window.__globe3d; g.view(25, 0, g.fitDist()); g.bench(2); const m = g.marks(), th = g.then();
        return { ...g.hash(), named: m.named.slice().sort().join('|'), shown: m.shown.length, words: JSON.stringify([document.querySelector('.g3-lede').textContent, th.lede, th.para, th.figs, th.stage, th.read, th.you]) }; }); };
    const page = async () => { const c = await b.newContext({ viewport: { width: 900, height: 640 }, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto(url + '#/globe3d/150'); return [c, p]; };
    const [c1, p1] = await page(), a = await look(p1, 150); await c1.close();
    const [c2, p2] = await page(); await look(p2, 66);
    await p2.evaluate(() => { const c = document.querySelector('canvas.g3-canvas').getBoundingClientRect(); window.__globe3d.tapAt(c.width / 2, c.height / 2); }); await p2.waitForTimeout(400);
    await p2.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await look(p2, 0.021);
    const c = await look(p2, 150); await c2.close();
    ok('never chance, drawn: 150 million years ago from a fresh page, and again after other moments and a card, is the same picture to the pixel with the same names',
      a.hash && a.hash === c.hash && a.named === c.named && a.shown === c.shown, JSON.stringify({ a: { ...a, words: 0 }, c: { ...c, words: 0 } }));
    ok('never chance, said: 150 million years ago the line under the period and all its card says are the same words from a fresh page and after other moments and a card',
      a.words && a.words.length > 600 && a.words === c.words && /Two great lands, Laurasia and Gondwana/.test(a.words) && /Eomaia, a close cousin/.test(a.words), JSON.stringify([a.words, c.words].map(w => (w || '').slice(0, 300)))); }
  // THE FIRST SCREEN, WHEREVER IT OPENS (17 Dec 2026). The line under the period is the moment's own from the first frame, so a first visit must
  // still read what this is and what to try first: at Today the line itself says to drag the timeline, and the pill above the time panel says
  // what this is and to tap; on a link shared at another moment the pill says both. A phone's header holds the title, the period and that one
  // line (three lines' room at most), above the Earth; a link that opens with north turned shows the compass under the header, off the line
  if (run('first-screen')) { const first = async hash => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto(url + hash);
      await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && !!document.querySelector('.g3-lede'), null, { timeout: 240000 }).catch(() => {});
      // (a link's own turn of north is applied once the first moment is built, and the compass fades in)
      await p.waitForFunction(h => !/[?&]v=/.test(h) || (window.__globe3d.hand().compass.shown && +getComputedStyle(document.querySelector('.g3-compass')).opacity > 0.9), hash, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(600);
      const r = await p.evaluate(() => { const v = e => !!e && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && +getComputedStyle(e).opacity > 0.5, q = s => document.querySelector(s), R = e => e.getBoundingClientRect();
        const tx = e => v(e) ? e.textContent.replace(/\u00a0/g, ' ') : '', g = window.__globe3d.light(), d = devicePixelRatio, lt = R(q('.g3-lede-t')), cp = q('.g3-compass'), cr = R(cp);
        return { title: tx(q('.g3-when h1')), lede: tx(q('.g3-lede')), hook: window.__globe3d.then().lede.replace(/\u00a0/g, ' '), intro: tx(q('.g3-hint .g3-intro')), tryit: tx(q('.g3-hint .g3-try')),
          blocks: [...q('.g3-when').children].filter(e => v(e) && e.textContent.trim() && R(e).height > 0).map(e => e.className.split(' ')[0]), lines: Math.round(lt.height / parseFloat(getComputedStyle(q('.g3-lede')).lineHeight)),
          headFoot: Math.round(R(q('.g3-when')).bottom), ledeFoot: Math.round(lt.bottom), ledeRight: Math.round(lt.right), earthTop: Math.round((g.h - g.box[3]) / d), hintFoot: Math.round(R(q('.g3-hint')).bottom), timeTop: Math.round(R(q('.g3-time')).top),
          compass: v(cp) ? [Math.round(cr.left), Math.round(cr.top), Math.round(cr.right), Math.round(cr.bottom)] : null, w: innerWidth,
          ground: +((getComputedStyle(q('.g3-hint')).backgroundColor.match(/rgba?\(([^)]+)\)/) || [0, '0,0,0,1'])[1].split(',')[3] || 1), blur: getComputedStyle(q('.g3-hint')).backdropFilter || 'none',
          alt: [...document.querySelectorAll('.g3-views .g3-alt a')].filter(e => e.getClientRects().length).length, counts: [...document.querySelectorAll('.g3-time .g3-ct')].filter(e => e.getClientRects().length).length }; });
      await c.close(); return r; };
    const said = s => s.split(/\s+/).length >= 6 && /\b(earth|planet|globe)\b/i.test(s) && /\b(evidence|lived|where)\b/i.test(s), BLOCKS = JSON.stringify(['g3-kicker', 'g3-titlerow', 'g3-per', 'g3-ledebox']);
    const now = await first('#/globe3d/0'), link = await first('#/globe3d/252'), turned = await first('#/globe3d/252?v=20,-90,3.2,30');
    ok('phone, a first visit at Today: the line under the title says this is our Earth today and to drag the timeline back 4.6 billion years; the pill says what this is and to tap the globe',
      now.title === 'Today' && now.lede === 'Our Earth today, as satellites see it. Drag the timeline to go back 4.6 billion years.' && now.lede === now.hook && said(now.intro) && /^Tap the globe/.test(now.tryit) && now.hintFoot <= now.timeTop - 4, JSON.stringify(now));
    // (the judges on a phone, 17 Dec 2026: stars showed through the opener's sentence; “Classic view | The drawn globe” and the bare “12” and “42”
    //  beside Layers and Life meant nothing to a newcomer)
    ok('phone, a first visit: the opener’s sentence stands on a quiet dark ground with no blur, and the screen holds no “Classic view | The drawn globe” and no bare numbers beside the tools',
      [now, link].every(r => r.ground >= 0.9 && r.blur === 'none' && r.alt === 0 && r.counts === 0), JSON.stringify([now, link].map(r => [r.ground, r.blur, r.alt, r.counts])));
    ok('phone, a first visit on a link to another moment: the line is that moment’s own, and the pill says what this is, to drag the timeline and to tap the globe',
      link.title === '252 million years ago' && /^One great land, Pangaea\./.test(link.lede) && link.lede === link.hook && said(link.intro) && /Drag the timeline/.test(link.tryit) && /Tap the globe/.test(link.tryit) && link.hintFoot <= link.timeTop - 4, JSON.stringify(link));
    // (the third link asks for a close view, so there the Earth fills the screen behind the header, as the reader who sent it saw it)
    ok('phone: the header never stacks three paragraphs: the title, the period and one line of at most three lines, inside the screen and, with the whole Earth in view, above it',
      [now, link, turned].every(r => JSON.stringify(r.blocks) === BLOCKS && r.lines >= 1 && r.lines <= 3 && r.ledeFoot <= r.headFoot && (r === turned || r.headFoot <= r.earthTop + 2) && r.ledeRight <= r.w - 8), JSON.stringify([now, link, turned].map(r => [r.blocks, r.lines, r.ledeFoot, r.headFoot, r.earthTop])));
    ok('phone: a link that opens with north turned shows the compass under the header, clear of the line', !now.compass && !!turned.compass && turned.compass[1] >= turned.ledeFoot && turned.compass[2] <= turned.w, JSON.stringify({ c: turned.compass, foot: turned.ledeFoot })); }
  // A FAMOUS PLACE AS ONE COMPLETE THOUGHT (GlobeSite.tsx, content/stories/; Evan, 21 Dec 2026: “a complete thought” · “this cohesion is what we
  // want” · “how they live together in the world and how the world moved”). One list of animals, the site's own, feeds the card, the view from
  // above, the painting's page and the food web: the same names in each, and a way from each to the others. The card opens with words short enough
  // to read aloud, with no figure of latitude; its first animals are seen before any scrolling; every measurement and doubt is behind “How do we know?”
  if (run('story')) { const SITES = require('../src/content/sites.json').filter(s => s.story), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')), DIO = J('dioramas.json'), WEBS = J('foodwebs.json'), LIFE = J('life.json');
    const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort()), low = s => s.toLowerCase();
    ok('a famous place: the Kem Kem has its story', SITES.some(s => s.id === 'kemkem'));
    for (const s of SITES) { const S = s.story, W = WEBS.find(w => w.site === s.id), D = DIO.find(d => d.site === s.id), names = s.cast.map(c => c.name), SW = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'stories', s.id + '.json'), 'utf8')).web || null, also = SW && SW.also || {}, is = !SW ? {} : Object.fromEntries(Object.values(SW.nodes).filter(n => n[3]).map(n => [n[0], n[3]])), words = S.say.split(/\s+/).length;
      ok(s.id + ': its opening is 60 words or fewer, in two sentences or more, with no coordinates', words <= 60 && !/\d+(\.\d+)?\s*°/.test(S.say) && !/latitude|longitude/i.test(S.say), words + ' words');
      if (!SW) ok(s.id + ': no meal is known here, its story says so, and no food web is shown for it', !W && /\w{3}/.test(S.noweb || ''), S.noweb || '');
      else ok(s.id + ': the food web holds every animal of the place and no other animal', W && same(names.map(low), W.nodes.filter(n => !/plants|small/i.test(n.n) && !(also[n.n] && n.tier > 0)).map(n => low(is[n.n] || names.find(q => low(n.n).startsWith(low(q))) || '?' + n.n))), W && W.nodes.map(n => n.n).join(', '));
      ok(s.id + ': the view from above holds the same animals', !D || same(names, D.cast.map(c => c.name)));
      ok(s.id + ': it leads with five animals or fewer, all of the place, and none is called found without a paper', S.lead.length <= 5 && S.lead.every(l => names.includes(l.name) && (l.status !== 'documented' || l.refs.length)), ''); }
    for (const [dev, vp, mob] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 800 }, false]]) {
      const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      const s = SITES.find(x => x.id === 'kemkem'), S = s.story, names = s.cast.map(c => c.name), D = DIO.find(d => d.site === s.id), card = s.t + '?open=place:' + s.id;
      await p.goto(url + '#/globe3d/' + card);
      const up = await p.waitForSelector('.g3-pick .ss', { timeout: 240000 }).then(() => true, () => false); if (!up) { ok(dev + ': the Kem Kem’s card opens as its story', false, errs.join(' | ')); await ctx.close(); continue; }
      await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }).catch(() => {}); await p.waitForTimeout(1500);
      const first = await p.evaluate(() => { const c = document.querySelector('.g3-info'), b = c.getBoundingClientRect(), foot = Math.min(b.bottom, innerHeight), vis = e => { const r = e.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= foot + 1; };
        const m = [...document.querySelectorAll('button.g3-mk')].find(e => /Kem Kem/.test(e.textContent)), r = m && m.getBoundingClientRect();
        return { say: vis(c.querySelector('.ss-say')) ? c.querySelector('.ss-say').textContent : '', rows: [...c.querySelectorAll('.ss-lead li')].filter(vis).map(e => e.dataset.name), dl: !!c.querySelector('dl, .ss-known'), text: c.innerText, pin: r ? Math.round(r.top) : null, top: Math.round(b.top), left: Math.round(b.left), pinx: r ? Math.round(r.left) : null, pinOn: !!m && getComputedStyle(m).visibility === 'visible' }; });
      ok(dev + ': the card’s first screen is the opening words and ' + 'at least three' + ' of its first animals, unscrolled, and no measurement', first.say === S.say && first.rows.length >= 3 && !first.dl && !/\d°|\bkm²|latitude/i.test(first.text), JSON.stringify({ rows: first.rows, dl: first.dl }));
      // (three, not five, on a phone too: with five the card covered three quarters of the screen, and all three judges, 21 Dec 2026, said what Evan had said on 8 Dec, that it “covers too much”)
      ok(dev + ': the card leaves a third of a phone’s screen or more to the Earth', !mob || first.top >= 844 * 0.33, String(first.top));
      ok(dev + ': the place stands on the globe clear of its card, named', first.pinOn && (mob ? first.pin + 10 < first.top && first.pin > 60 : first.pinx < first.left), JSON.stringify({ pin: first.pin, top: first.top, on: first.pinOn }));
      // (Evan, 21 Dec 2026: “lean into code visualizations”: the card's picture is the view from above itself, drawn in code; the painting is a link further down)
      // (24 Dec 2026: an animal drawn in code stands beside its name in the list as a picture kept as a file, creatures/Tile.tsx. That is no painting, so it is not counted; any other picture on the card still is)
      const strip = async () => p.evaluate(() => { const c = document.querySelector('.ss-pic canvas'); if (!c || c.dataset.drawn !== 'true') return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, cols = new Set(); let h = 0; for (let i = 0; i < d.length; i += 4) { h = Math.imul(h ^ (d[i] << 16 | d[i + 1] << 8 | d[i + 2]), 16777619); if (i % 64 === 0) cols.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); } return { h, cols: cols.size, href: c.closest('a').getAttribute('href'), imgs: [...document.querySelectorAll('.ss img')].filter(i => !(i.closest('.ss-cast .tile') && /\/doors\/beasts\/[\w-]+\.webp$/.test(i.src))).length }; });
      const s0 = await strip(), moved = async want => { for (let i = 0; i < 20; i++) { const s = await strip(); if (s && s.h !== want) return true; await p.waitForTimeout(150); } return false; };
      ok(dev + ': the card’s head is its place from above, drawn in code, a way in to it, and no painting stands on the card', s0 && s0.cols > 20 && s0.href === '#/diorama/' + s.id + '/at/' + s.t && s0.imgs === 0, JSON.stringify(s0));
      ok(dev + ': with less motion asked for the card’s picture is still', s0 && !await moved(s0.h));
      const btn = t => p.locator('.ss button', { hasText: t }).first();
      await btn('Meet all').click(); await p.waitForTimeout(150);
      const listed = await p.evaluate(() => [...document.querySelectorAll('.ss-cast li')].map(e => e.dataset.name));
      ok(dev + ': “Meet all” shows every animal of the place, once', same(listed, names) && new Set(listed).size === names.length, listed.join(', '));
      // every row opens a note: its size, a way to find it from above; and one with a card of its own opens that card, whose Back is this place
      const bad = []; for (const n of names) { const li = p.locator('.ss-cast li[data-name="' + n + '"]'); await li.locator('button').first().click(); await p.waitForTimeout(40); const t = await li.locator('.ss-note').innerText().catch(() => ''), a = await li.locator('.ss-note a[href*="#/diorama/"]').getAttribute('href').catch(() => ''), has = LIFE.some(x => x.n === n);
        if (!/Its fossils are found in these rocks/.test(t) || !/\d ?(m|cm|ft|in)\b/.test(t) || a !== '#/diorama/' + s.id + '/at/' + s.t + '?who=' + encodeURIComponent(n) || /Open its card/.test(t) !== has) bad.push(n + ': ' + t.slice(0, 80) + ' ' + a); }
      ok(dev + ': every animal’s note gives its size and the way to it from above, and those with a card open it', !bad.length, bad.join(' | '));
      const small = await p.evaluate(mob => { const c = document.querySelector('.ss'), out = []; for (const e of c.querySelectorAll('*')) { if (!e.getClientRects().length) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && fs < (e.closest('.ss-credit, .badge') ? 12 : 14)) out.push(e.className + ' ' + fs);
          if (mob && e.matches('button, .ss-ways a, .ss-go a, a.ss-paint') && e.getBoundingClientRect().height < 43.5) out.push('low ' + e.textContent.slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().height)); } return out; }, mob);
      ok(dev + ': its words are 14 px or more (credits and badges 12)' + (mob ? ', and every button 44 px high' : ''), !small.length, small.slice(0, 5).join(' | '));
      // everything measured is behind one button, and nothing of the old card is lost: the bones, the debate, the papers, then this ground's own figures
      await btn('How do we know?').click(); await p.waitForTimeout(200);
      const kn = await p.locator('.ss-known').innerText().catch(() => '');
      ok(dev + ': “How do we know?” holds the bones, what is argued over, when, and papers', kn.includes(s.know) && kn.includes(s.debate) && kn.includes(s.when) && await p.locator('.ss-known a[href^="https://doi.org/"]').count() >= 5);
      const ms = btn('This ground, measured'); if (await ms.count()) { await ms.click(); await p.waitForSelector('.g3-famous dl', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(400); }
      const dl = await p.evaluate(() => { const c = document.querySelector('.g3-famous'); return c ? { terms: [...c.querySelectorAll('.ss-known dt')].map(e => e.textContent), out: [...c.querySelectorAll('dl')].filter(e => !e.closest('.ss-known')).length } : null; });
      ok(dev + ': the ground’s own figures open there and nowhere else on the card', dl && dl.out === 0 && dl.terms.length >= 5, JSON.stringify(dl));
      // the food web, and back
      await btn('Who ate whom here').click(); await p.waitForSelector('.lf-webv', { timeout: 20000 }).catch(() => {});
      const wt = await p.locator('.lf-webv').innerText().catch(() => ''); await p.locator('.lf-webv .lf-back').click().catch(() => {}); await p.waitForTimeout(300);
      ok(dev + ': its food web opens with every animal and says what is not known, and its Back is the place', names.every(n => low(wt).includes(low(n))) && /Not known:/.test(wt) && await p.locator('.ss').count() === 1, wt.slice(0, 120));
      // from above: the place's own link; an animal's link opens on that animal; and the way back to the story and to an animal's card
      const dioUp = () => p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }).then(() => true, () => false);
      await p.goto(url + '#/diorama/' + s.id + '/at/' + s.t + '?who=' + encodeURIComponent('Carcharodontosaurus')); await p.reload(); await dioUp(); await p.waitForTimeout(300);
      const who = await p.evaluate(() => { const D = window.__diorama, a = D.cast().find(x => x.name === 'Carcharodontosaurus'), c = document.querySelector('.dio-card'), r = c && c.getBoundingClientRect(), v = D.view(); return { h: c ? c.querySelector('h2').textContent : '', clear: a.sx > 10 && a.sx < v.w - 10 && a.sy > 60 && a.sy < v.h - 10 && !(r && a.sx > r.left && a.sy > r.top && a.sy < r.bottom), its: (document.querySelector('.dio-its a') || { getAttribute() { return ''; } }).getAttribute('href'), story: (document.querySelector('.dio-story') || { getAttribute() { return ''; } }).getAttribute('href') }; });
      ok(dev + ': an animal found from above is in view, named, clear of its card, with ways on to its card and to the story', who.h === 'Carcharodontosaurus' && who.clear && who.its === '#/globe3d/' + s.t + '?open=life:' + D.cast.find(c => c.name === who.h).card && who.story === '#/globe3d/' + card, JSON.stringify(who));
      // no two of the big animals ever meet: nothing drawn here can be read as a hunt or a meal (no such moment is known)
      const gap = await p.evaluate(() => { const D = window.__diorama; let m = [9, '']; const big = n => /^(Spinosaurus|Carcharodontosaurus|Rebbachisaurus|Deltadromeus|an abelisaurid|Onchopristis|Elosuchus)$/.test(n);
        for (let t = 0; t < 2400; t += 1.5) { const C = D.cast(t).filter(a => big(a.name)); for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const k = Math.hypot(C[i].x - C[j].x, C[i].y - C[j].y) / ((C[i].len + C[j].len) / 2); if (k < m[0]) m = [+k.toFixed(2), C[i].name + ' and ' + C[j].name + ' at ' + t]; } } return m; });
      ok(dev + ': no two of the big animals from above ever come within touching distance', gap[0] > 0.8, gap.join(' '));
      await p.goto(url + '#/site/' + s.id + '/from-globe'); await p.waitForTimeout(1200); await p.locator('button', { hasText: 'About this place' }).first().click().catch(() => {}); await p.waitForTimeout(300);
      const sv = await p.evaluate(() => [...document.querySelectorAll('.panel a.sv-link')].map(a => a.getAttribute('href'))), svn = await p.evaluate(() => [...document.querySelectorAll('.panel ol.cast li b')].map(e => e.textContent));
      ok(dev + ': the painting’s page lists the same animals and leads to the story', sv.includes('#/globe3d/' + card) && same(svn, names), JSON.stringify({ sv, svn }));
      ok(dev + ': the story raises no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close(); } }
  // “Step into it” from the living globe: the globe turns to the Kem Kem where it lay 97 million years ago and comes down close over it, then the
  // site's painting takes over with no second opening (readers who ask for less motion go straight there, the link's own address)
  // (it opens with less motion, so the globe does not spin in the software drawing of a headless browser, then allows motion for the tap)
  if (run('step-in')) { const ctx = await b.newContext({ viewport: { width: 1000, height: 640 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/globe3d/97');
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 97, null, { timeout: 240000 }).then(() => true, () => false);
    if (ready) {
      const d0 = await p.evaluate(() => window.__globe3d.dist());
      await p.evaluate(() => { location.hash = '#/globe3d/97?open=place:kemkem'; }); await p.reload(); await p.waitForSelector('.g3-pick a[href^="#/site/"]', { timeout: 240000 }).catch(() => {}); await p.waitForTimeout(300);
      const go = await p.locator('.g3-pick a[href^="#/site/"]').first().innerText().catch(() => '');
      // (the card's second way in: the same place from the sky, Diorama.tsx; its address carries the moment, so its Back returns here)
      { const dio = await p.evaluate(() => { const a = document.querySelector('.g3-pick a.g3-dio'); return a ? [a.textContent, a.getAttribute('href')] : null; });
        ok('the living globe: the card of a place that has a diorama offers “See it from above”, at the moment shown', dio && /See it from above/.test(dio[0]) && dio[1] === '#/diorama/kemkem/at/97', JSON.stringify(dio)); }
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      // (how close the camera had come when the address changed, noted as it changes: a frame drawn in software can take long enough for the
      // whole glide to end between two questions from here, Dec 2026)
      await p.evaluate(() => { window.__hc = null; addEventListener('hashchange', () => { if (!window.__hc) window.__hc = { hash: location.hash, dist: window.__globe3d.dist() }; }); });
      await p.locator('.g3-pick a[href^="#/site/"]').first().click().catch(() => {});
      const st = await p.evaluate(() => window.__globe3d.stepping());
      const d1 = await p.waitForFunction(() => window.__globe3d.dist() < 1.6 && window.__globe3d.dist(), null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
      await p.waitForFunction(() => location.hash === '#/site/kemkem/from-globe3d', null, { timeout: 60000 }).catch(() => {});
      await p.waitForTimeout(1200);
      const hash = await p.evaluate(() => location.hash), hc = await p.evaluate(() => window.__hc);
      ok('the living globe: “Step into it” turns to the Kem Kem and comes down over it, then the site’s painting takes over with no second opening',
        /step into the painting/.test(go) && st === 'kemkem' && hc && hc.hash === '#/site/kemkem/from-globe3d' && hc.dist < 1.6 && d0 > 2.5 && d1 != null && hash === '#/site/kemkem/from-globe3d' && await p.locator('.earth').count() === 0
          && await p.locator('.pview img').count() === 1, JSON.stringify({ go, st, hc, d0, d1, hash }));
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.locator('.bar .back').click().catch(() => {});
      const back = await p.waitForFunction(() => location.hash === '#/globe3d/97' && document.querySelector('.g3 .g3-host canvas'), null, { timeout: 120000 }).then(() => true, () => false);
      ok('the living globe: back from the site is the living globe again, at the site’s time', back, await p.evaluate(() => location.hash));
    } else ok('the living globe: “Step into it” (the globe was not ready)', false);
    ok('the living globe’s step into a site raises no errors', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close(); }
  // THE WAY INTO THE DIORAMA FROM THE GLOBE (Evan, 20 Dec 2026: “for the view of the globe, where you're like zooming in, and then you can like
  // look to see a bird's eye view of the ages”): close over a place that has a diorama the globe offers the view from above, and not from far
  // off, over another place or at another time; “Take me to…” finds it; the offer opens it and its Back returns to the same moment
  if (run('diorama-door')) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/globe3d/97');
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 97, null, { timeout: 240000 }).then(() => true, () => false);
    if (ready) { await p.keyboard.press('Shift'); await p.waitForTimeout(300);
      const seen = () => p.evaluate(() => { const a = document.querySelector('.g3-over'), r = a && a.getBoundingClientRect(), tp = document.querySelector('.g3-time').getBoundingClientRect();
        return { over: window.__globe3d.over(), text: a ? a.textContent : '', href: a ? a.getAttribute('href') : '', r: r && [r.left, r.right, r.top, r.bottom, tp.top].map(Math.round), fits: !r || (r.left >= 0 && r.right <= innerWidth && r.bottom <= tp.top && r.height >= 44) }; });
      const at = async (lat, lon, dist) => { await p.evaluate(([a, o, d]) => { window.__globe3d.view(a, o, d); return window.__globe3d.bench(2); }, [lat, lon, dist]); await p.waitForTimeout(250); return seen(); };
      const far = await seen(), K = (await p.evaluate(() => window.__globe3d.dios())).find(d => d.id === 'kemkem');
      const close = K ? await at(K.lat, K.lon, 1.6) : null, aside = K ? await at(K.lat, K.lon + 30, 1.6) : null, high = K ? await at(K.lat, K.lon, 2.6) : null, again = K ? await at(K.lat, K.lon, 1.6) : null;
      ok('the living globe: close over a place that has a diorama it offers the view from above (not from far off, nor over another place), in a pill above the time panel that fits a phone',
        K && !far.over && !far.text && close.over === 'kemkem' && /You are over the Kem Kem rivers/.test(close.text) && /See it from above/.test(close.text) && close.href === '#/diorama/kemkem/at/97' && close.fits
          && !aside.over && !aside.text && !high.over && again.over === 'kemkem', JSON.stringify({ K, far, close, aside, high }));
      // “Take me to…” finds it by the words a reader might type
      await p.locator('.g3-findbtn:visible').first().click(); await p.locator('.g3-find input').fill('from above'); await p.waitForTimeout(250);
      const offers = (await p.locator('.g3-find-it').allInnerTexts()).map(x => x.replace(/\n/g, ' · ')); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      ok('the living globe: “Take me to…” offers the diorama for “from above”', offers.some(o => /The Kem Kem rivers, from above/.test(o) && /From above/.test(o)), JSON.stringify(offers.slice(0, 4)));
      // the offer opens the diorama; its Back is the globe at the same moment
      await p.locator('.g3-over').click().catch(() => {});
      const opened = await p.waitForFunction(() => window.__diorama && window.__diorama.ready() && location.hash === '#/diorama/kemkem/at/97', null, { timeout: 30000 }).then(() => true, () => false);
      if (opened) await p.locator('.dio-back').click();
      const back = opened && await p.waitForFunction(() => location.hash === '#/globe3d/97' && document.querySelector('.g3 .g3-host canvas'), null, { timeout: 120000 }).then(() => true, () => false);
      ok('the living globe: the offer opens the diorama, and its Back is the living globe at the same moment', opened && back, await p.evaluate(() => location.hash));
      // at a moment far from the place's own the offer is not made, whatever the view. (66 million years ago the Mosasaurus sea lies beside the same ground: that is what is offered then, in its own words)
      await p.evaluate(() => { location.hash = '#/globe3d/66'; }); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 66, null, { timeout: 240000 }).catch(() => {});
      await p.keyboard.press('Shift'); await p.waitForTimeout(300);   // (the globe just opened keeps its offers back till the reader does something, as above)
      const other = K ? await at(K.lat, K.lon, 1.6) : null;
      ok('the living globe: at another moment the place itself is not offered over the same ground, only one of that moment, in its own words', other && other.over === 'khouribga' && /You are over the Mosasaurus sea/.test(other.text) && /See it from the side/.test(other.text) && other.href === '#/diorama/khouribga/at/66' && other.fits, JSON.stringify(other));
      await p.evaluate(() => { location.hash = '#/globe3d/150'; }); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 150, null, { timeout: 240000 }).catch(() => {});
      const none = K ? await at(K.lat, K.lon, 1.6) : null; ok('the living globe: at a moment with no scene there, none is offered over the same ground', none && !none.over && !none.text, JSON.stringify(none));
    } else ok('the living globe: the way into the diorama (the globe was not ready)', false);
    ok('the way into the diorama from the globe raises no errors', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close(); }
  // ONE TAP TO EVERY LIVE SCENE (GlobeDoor.tsx; Evan, 21 Dec 2026: “We need easy one tap access to all the nearby live scenes, right now too convoluted” ·
  // “don't need the place card, just zoom to the scene”). On a phone: the row on the globe holds every scene, the one nearest the moment in the middle and in
  // view; one tap on it, or on the place's own mark on the globe, comes down into the scene with no card between; the same row stands in the scene and one tap
  // goes to the next; and Back stays back
  if (run('scene-row')) { const DIO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/globe3d/66'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 66 && document.querySelector('.scenes a.near'), null, { timeout: 120000 }); await p.waitForTimeout(900);
    const row = () => p.evaluate(() => { const u = document.querySelector('.scenes ul'), U = u.getBoundingClientRect(), n = u.querySelector('a.near'), N = n && n.getBoundingClientRect(); return { ids: [...u.querySelectorAll('a[data-place]')].map(a => a.dataset.place), near: n && n.dataset.place, seen: !!N && N.left >= U.left - 2 && N.right <= U.right + 2, h: N && Math.round(N.height), small: Math.min(...[...u.querySelectorAll('b, span')].map(e => parseFloat(getComputedStyle(e).fontSize))), here: (u.querySelector('[aria-current]') || { dataset: {} }).dataset.place }; });
    const A = await row(); ok('live scenes: the row on the globe holds every scene, oldest first, with the one nearest the moment in view and big enough to tap', JSON.stringify(A.ids) === JSON.stringify(DIO.slice().sort((a, b) => b.t - a.t).map(d => d.id)) && A.near === 'hellcreek' && A.seen && A.h >= 44 && A.small >= 12, JSON.stringify(A));
    // (Evan, 22 Dec 2026: “a few scenes per time, so the moving band may have vertically stacked scenes or animals in that band”)
    { const s = await p.evaluate(() => { const L = [...document.querySelectorAll('.scenes li[data-band]')], box = a => a.getBoundingClientRect(), bad = []; let high = 0; for (const li of L) { const A = [...li.querySelectorAll('a')].map(box); for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(li.dataset.band); } if (new Set(A.map(a => Math.round(a.top))).size > 1) high++; } const n = document.querySelector('.scenes li.now'); return { bands: L.length, high, bad, now: n && n.dataset.band, beasts: n ? n.querySelectorAll('a.beast .creature').length : 0, wide: L.filter(l => l.querySelectorAll('a').length > 1).length }; });
      ok('live scenes: the row is laid out by period, scenes and that time’s animals stacked two high, none over another, with the moment’s own period lit', s.bands >= 10 && !s.bad.length && s.high === s.wide && s.now === 'cretaceous' && s.beasts >= 2, JSON.stringify(s)); }
    // (Evan, 22 Dec 2026: “as we get closer to modern time, the scale and speed of time warp needs to slow down considerably”)
    { const s = await p.evaluate(() => { const { pace, step } = window.__play, secs = (a, b) => { let t = a, n = 0; while (t > b && n < 1e6) { t -= pace(t) * 0.05; n++; } return n * 0.05; }, T = [500, 250, 66, 20, 5, 1, 0.1, 0.02]; return { fall: T.every((t, i) => !i || pace(t) <= pace(T[i - 1])), last: pace(0.02), mam: secs(66, 2.58), ice: secs(2.58, 0.0117), dino: secs(252, 66), step: [66, 3, 0.036].map(t => +(Math.abs(step(t * 0.985) - step(t)) / t).toFixed(3)) }; });
      ok('play: time slows as today comes nearer (the dinosaurs ' + s.dino.toFixed(0) + ' s, the Age of Mammals ' + s.mam.toFixed(0) + ' s, the Ice Age ' + s.ice.toFixed(0) + ' s)', s.fall && s.last < 0.002 && s.mam > 30 && s.ice > 45 && s.step.every(q => q > 0 && q < 0.05), JSON.stringify(s)); }
    await p.evaluate(() => { window.__cards = 0; new MutationObserver(() => { if (document.querySelector('.g3-pick, .g3-place, .lf-card')) window.__cards++; }).observe(document.body, { childList: true, subtree: true }); });
    // (22 Dec 2026: twenty scenes were drawn on the phone one after another and stood blank for many seconds)
    // (24 Dec 2026: the animals beside the scenes are kept pictures too now, creatures/Tile.tsx, so the scenes' own are counted on the scenes' links; none of either may be missing)
    { const pics = await p.evaluate(async () => { const I = [...document.querySelectorAll('.scenes a img')], L = [...document.querySelectorAll('.scenes a[data-place]')]; await Promise.all(I.map(i => i.decode().catch(() => {}))); return { links: L.length, bad: I.filter(i => !i.naturalWidth).map(i => i.src.split('/').pop()), n: L.filter(a => a.querySelectorAll('img').length === 1).length, own: new Set(L.map(a => (a.querySelector('img') || {}).src)).size, beasts: document.querySelectorAll('.scenes a.beast img').length, all: I.length }; });
      ok('live scenes: every scene in the row has its own picture, there as soon as the page is', pics.n === pics.links && pics.own === pics.links && pics.n >= 20 && pics.all === pics.n + pics.beasts && !pics.bad.length, JSON.stringify(pics)); }
    const into = async id => p.waitForFunction(id => location.hash.startsWith('#/diorama/' + id + '/at/') && window.__diorama && window.__diorama.ready() && document.querySelector('.scenes [aria-current]'), id, { timeout: 20000 }).then(() => true, () => false);
    let t0 = Date.now(); await p.evaluate(() => document.querySelector('.scenes a.near').scrollIntoView({ inline: 'center' })); await p.locator('.scenes a.near').tap(); const one = await into('hellcreek'), ms = Date.now() - t0;
    ok('live scenes: one tap on the row comes down over the place and opens its scene, with no card between', one && !(await p.evaluate(() => window.__cards)), ms + ' ms');
    const B = await row(); ok('live scenes: the same row stands in the scene, with this one marked and in view', B.ids.length === DIO.length && B.here === 'hellcreek' && B.seen, JSON.stringify(B));
    await p.locator('.scenes a[data-place=djadokhta]').tap(); ok('live scenes: from inside a scene one tap opens the next', await into('djadokhta'), await p.evaluate(() => location.hash));
    await p.locator('.dio-back').tap(); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && document.querySelector('.g3-host canvas') && location.hash.startsWith('#/globe3d/'), null, { timeout: 120000 }); await p.waitForTimeout(3600);
    ok('live scenes: Back is the globe, and it stays there', (await p.evaluate(() => location.hash)).startsWith('#/globe3d/75'), await p.evaluate(() => location.hash));
    const mark = await p.evaluate(() => { const m = [...document.querySelectorAll('button.g3-mk.place')].find(e => /Flaming Cliffs|Bayan|Djadokhta/i.test(e.textContent)); if (m) m.click(); return m ? m.textContent : null; });
    ok('live scenes: a tap on the place’s own mark on the globe goes into its scene too', !!mark && await into('djadokhta'), mark + ' ' + await p.evaluate(() => location.hash));
    ok('live scenes raise no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close(); }
  // THE DIORAMA (Diorama.tsx, diorama/scene.ts, diorama/draw.ts, diorama/figures.ts; Evan, 20 Dec 2026: “a bird's eye view of the ages … at
  // different fossil sites first … so then they have an idea of the type of environment” · “It's like a diorama view”; and of the picture he
  // sent, “Something about this art style speaks to me”): a fossil site seen from the sky, drawn in code, its animals moving by the clock.
  // Held here: what is drawn rests on the site's brief and list; one scale in every direction, the plan turned as its arrow for north says;
  // it opens close, on animals big enough to read; the animals that stand are artists' outlines, each credited on its card; every animal on
  // its own ground at every time, and a walker stands a while between walks; the same clock gives the same picture; a tap says what a thing
  // is and how sure it is; a hand can reach all of it on a phone; readers who ask for less motion get a still picture.
  // every place drawn from above, Hell Creek and those after it (Evan, 21 Dec 2026: “2 living scenes from each era”, “herds and solitary”): on a phone its first
  // view shows at least three animals on their own ground; a herd keeps together and nobody else does; nothing touches; the land's play runs and says what
  // it does; a creature's outline is a body (many tones and an eye), and its name for what it does now is on its card
  if (run('scenes')) for (const d of JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(q => !q.stand)) { const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.cast, null, { timeout: 60000 }); await p.waitForTimeout(900);
    // (the ground covered is added up tenth by tenth: one that turns back has walked both ways)
    // (a run has a longer stride than a walk: up to 1.55 of it, by how hard it runs)
    // (a sea seen from the side has no steps to match, and one animal swims behind another there: the block “sea” holds what must hold in its place)
    // no walking animal of a scene is a cut-out, and its steps cover the ground it covers: a stride's worth for each stride, so no foot slides
    { const w = await p.evaluate(() => { const D = window.__diorama, cut = new Set(), slip = new Set(); let was = D.cast(0), at = was; for (let t = 0.5; t <= 60; t += 0.5) { const way = was.map(() => 0); for (let q = 4; q >= 0; q--) { const c = D.cast(t - q * 0.1); c.forEach((a, i) => { way[i] += Math.hypot(a.x - at[i].x, a.y - at[i].y); }); at = c; } const now = at; now.forEach((a, i) => { if (a.cut) cut.add(a.name); const o = was[i], d = way[i], go = (a.phase - o.phase) * a.stride, more = 1 + 0.55 * Math.max(a.run, o.run); if (a.drawn && a.doing && !(a.under > 0.9 || o.under > 0.9 || a.doing === 'held') /* (out of sight, or in a snake's grip) */ && (go - d > 0.04 * a.stride + 0.02 || d - go * more > 0.04 * a.stride + 0.02)) slip.add(a.name + ' ' + ((a.phase - o.phase) * a.stride).toFixed(2) + '/' + d.toFixed(2)); }); was = now; } return { cut: [...cut], slip: [...slip].slice(0, 4) }; });
      ok(d.id + ': no walking animal is a cut-out, and its feet cover the ground it covers', !w.cut.length && (!!d.side || !w.slip.length), JSON.stringify(w)); }
    const r = await p.evaluate(() => { const D = window.__diorama; D.set(0); const v = D.view(), on = a => a.gx > 0 && a.gx < v.w && a.gy > 60 && a.gy < v.h - 120, at = D.cast(0), seen = new Set(at.filter(on).map(a => a.name)); let gap = 9, still = JSON.stringify(D.cast(41)), spread = {};
        for (let t = 0; t <= 300; t += 1) { const c = D.cast(t).filter(q => q.doing && !q.dead && !['strike', 'butt', 'held'].includes(q.doing) && q.hurt < 0.9 && !(q.under > 0.9)); c.forEach((q, i) => c.forEach((o, j) => { if (j > i) { const s = q.body ? q : o.body ? o : null, z = s === q ? o : q; gap = Math.min(gap, s ? Math.min(...s.body.map(b => Math.hypot(b[0] - z.x, b[1] - z.y))) / (z.len / 2 + 0.35) : Math.hypot(q.x - o.x, q.y - o.y) / ((q.len + o.len) / 2)); } }));   // (a long snake is measured from the line of its body, not from its middle)
         
          for (const n of new Set(c.map(q => q.name))) { const f = c.find(q => q.name === n), h = c.filter(q => q.name === n && q.i === f.i);   /* (a scene may hold several herds of a kind: the first is measured) */ if (h.length > 2) (spread[n] ||= []).push(Math.max(...h.map(q => Math.hypot(q.x - h[0].x, q.y - h[0].y) / h[0].len))); } }
        const mean = Object.fromEntries(Object.entries(spread).map(([n, s]) => [n, +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2)])); return { seen: [...seen], gap: +gap.toFixed(2), same: JSON.stringify(D.cast(41)) === still, mean }; });
    const bar = await p.evaluate(() => { const b = document.querySelector('.dio-bar'), z = [...document.querySelectorAll('.dio-zoom button')].map(q => q.getBoundingClientRect()); if (!b || z.length < 2) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), clear: r.right <= innerWidth && z.every(q => q.left >= 0 && q.right <= innerWidth && (q.left >= r.right || q.right <= r.left || q.top >= r.bottom || q.bottom <= r.top)) }; });
    ok('from above, ' + d.id + ': at its first view the scale bar fits, clear of the zoom buttons, and both buttons are on the screen', !!bar && bar.clear, JSON.stringify(bar));
    const herds = d.cast.filter(c => c.lives === 'herd');
    ok('from above, ' + d.id + ': its first view on a phone holds three kinds of animal or more, none ever touches another (but in a hunt, or a charge that lands), and the same moment is always the same', !errs.length && r.seen.length >= 3 && (!!d.side || r.gap > 0.8) && r.same, JSON.stringify({ ...r, errs }));
    if (herds.length) ok('from above, ' + d.id + ': a herd keeps together and follows its first (on average within four body lengths), and rests on a finding with a paper', herds.every(c => r.mean[c.name] < 4 && d.decisions[c.from].status !== 'imagined' && d.decisions[c.from].refs.length > 0), JSON.stringify(r.mean));
    if (d.acts) { const say = []; for (const a of d.acts) { await p.evaluate(t => window.__diorama.set(t), a.at + 2); await p.waitForFunction(s => (document.querySelector('.dio-land') || {}).textContent === s, a.say, { timeout: 4000 }).catch(() => {}); say.push(await p.locator('.dio-land').innerText().catch(() => '')); }
      ok('from above, ' + d.id + ': the land goes through its acts, each said in a line that rests on the brief', d.acts.length >= 3 && d.acts.every((a, i) => say[i] === a.say && d.decisions[a.from]), JSON.stringify(say)); }
    await p.close(); }
  // every living scene (Evan, 21 Dec 2026: “at least 20 different living scenes”, “at least 2 living scenes from each era”): the lands are lit, and where they
  // cannot be the first ground is drawn; one moment is one picture everywhere; what is rooted stays put; the great swimmer a sea is named for is on the
  // screen most of the time; nobody steps in the asphalt; and what is as small as a finger says its real size
  // the behaviour grid at work (content/behaviours.json): ten minutes of each scene that goes by it, looked at every second
  // THE ANIMALS IN THE ROUND (Evan, 23 Dec 2026: “they look bad in movement”; “the animal frames and structures”). Without a browser: every walker has a body,
  // a planted foot stays put, nothing snaps, and each act looks different (bodies.mjs). In one: they are painted in the round, the same moment is the same
  // picture however it was reached, nothing moves for someone who asked for less motion, and a phone with no 3D still shows the scene.
  if (run('bodies')) { const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'bodies.mjs')], { encoding: 'utf8' }); ok('in the round: every walking animal has a body whose feet stay planted, that never snaps, and whose acts look different; every swimmer one whose back bends without stretching', r.status === 0, (r.stdout || r.stderr).slice(-600));
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    for (const id of ['hellcreek', 'karoo', 'pampas']) { await p.goto('about:blank'); await p.goto(url + '#/diorama/' + id + UP(id)); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.ready(), id, { timeout: 60000 }).catch(() => {});
      const q = await p.evaluate(async () => { const D = window.__diorama, rest = ms => new Promise(f => setTimeout(f, ms)); const f0 = D.frames(); await rest(900); const moved = D.frames() - f0; D.set(40); const v = D.view(), a = D.hash(), one = D.round(); D.set(75); const other = D.hash(); D.look(v.cx + 9, v.cy - 7); D.set(12); D.look(v.cx, v.cy); D.set(40); return { moved, a, again: D.hash(), other, one, whole: D.whole() }; });
      ok(id + ': every animal in the picture that has a body is painted in the round', q.one.asked > 0 && q.one.round === q.one.asked, JSON.stringify(q)); ok(id + ': the same moment is the same picture, however it was reached', q.a === q.again && q.a !== q.other, JSON.stringify(q)); ok(id + ': nothing moves for someone who asked for less motion', q.moved === 0, String(q.moved)); }
    // (and in the seas seen from the side, where the water is a cut-away and the swimmers are the whole scene)
    for (const id of ['khouribga', 'pisco']) { await p.goto('about:blank'); await p.goto(url + '#/diorama/' + id + UP(id)); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.ready(), id, { timeout: 60000 }).catch(() => {});
      const q = await p.evaluate(() => { const D = window.__diorama, sea = [], h = []; for (const t of [20, 48, 90, 20]) { D.set(t); sea.push(D.round().sea); h.push(D.hash()); } return { sea, h }; });
      ok(id + ': everything that swims there is painted in the round, and the same moment is the same picture', q.sea.every(s => s[0] > 4 && s[0] === s[1]) && q.h[0] === q.h[3] && q.h[0] !== q.h[1], JSON.stringify(q)); }
    // (and in the waters seen from above: fishes, whales, crocodiles, turtles)
    for (const id of ['smokyhill', 'wadialhitan', 'gogo', 'solnhofen']) { await p.goto('about:blank'); await p.goto(url + '#/diorama/' + id + UP(id)); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.ready(), id, { timeout: 60000 }).catch(() => {});
      const q = await p.evaluate(() => { const D = window.__diorama, n = [], h = []; for (const t of [20, 48, 90, 20]) { D.set(t); const r = D.round(); n.push([r.swim, r.asked, r.round, r.fly]); h.push(D.hash()); } return { n, h }; });
      ok(id + ': what swims there, seen from above, is painted in the round, and the same moment is the same picture', q.n.some(s => s[0] > 0) && q.n.every(s => s[1] === s[2]) && q.h[0] === q.h[3] && q.h[0] !== q.h[1], JSON.stringify(q)); if (id === 'smokyhill' || id === 'solnhofen') ok(id + ': and what flies over it', q.n.some(s => s[3] > 0), JSON.stringify(q.n)); }
    // (and they have something to do when they stop: Evan, 23 Dec 2026, “the creatures need more animation”)
    for (const id of ['karoo', 'pampas', 'djadokhta', 'agate']) { await p.goto('about:blank'); await p.goto(url + '#/diorama/' + id + UP(id)); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.ready(), id, { timeout: 60000 }).catch(() => {});
      const q = await p.evaluate(() => { const n = {}, wrong = [], jumps = []; let was = null, stood = 0, idle = 0; for (let t = 20; t < 80; t += 0.5) { const C = window.__diorama.cast(t).filter(a => a.zone === 'bank'); C.forEach((a, i) => { const does = { grazing: a.act === 'graze', resting: a.lie > 0.3, looking: Math.abs(a.turned) > 0.3, sniffing: a.nose > 0.3, shaking: a.shake > 0, swishing: a.flick > 0, calling: a.call > 0.3, watching: a.alert > 0.9 }; for (const k in does) if (does[k]) n[k] = (n[k] || 0) + 1; if (does.grazing && !a.grazes) wrong.push(a.name);
        if (a.gait < 0.02) { stood++; if (!Object.values(does).some(Boolean)) idle++; } if (a.gait > 0.3 && (a.feed > 0.05 || a.lie > 0.05)) wrong.push(a.name + ' walks while busy'); if (was) for (const k of ['feed', 'lie', 'alert', 'nose']) if (Math.abs(a[k] - was[i][k]) > 0.8) jumps.push(a.name + ' ' + k + ' at ' + t); }); was = C; } return { n, idle: idle / stood, wrong: wrong.slice(0, 3), jumps: jumps.slice(0, 3) }; });
      ok(id + ': animals that stop have something to do, at least six different things in a minute, and only what the food web feeds on plants grazes', Object.keys(q.n).length >= 6 && q.idle < 0.45 && !q.wrong.length && !q.jumps.length, JSON.stringify(q)); }
    ok('in the round: no errors', !errs.length, errs[0]); await c.close();
    const nb = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl'] }), n = await nb.newPage({ viewport: { width: 390, height: 780 } }), bad = []; n.on('pageerror', e => bad.push(e.message)); await n.goto(url + '#/diorama/hellcreek/above'); await n.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }).catch(() => {});
    const flat = await n.evaluate(() => { const D = window.__diorama; D.set(40); return { ready: D.ready(), ...D.round(), n: D.cast(40).length }; }); ok('a phone with no 3D still shows Hell Creek, with its animals drawn flat', flat.ready && flat.round === 0 && flat.n > 20 && !bad.length, JSON.stringify([flat, bad[0]])); await nb.close(); }
  if (run('behaviour')) for (const d of JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(q => q.grid)) { const p = await b.newPage({ viewport: { width: 390, height: 780 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/diorama/' + d.id + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.cast, null, { timeout: 60000 });
    const r = await p.evaluate(({ meets, ties }) => { const D = window.__diorama, bad = [], did = {}, note = (k, t) => { (did[k] = did[k] || []).push(t); }, mid = a => a.sort((x, y) => x - y)[a.length >> 1], near = [], limps = []; let was = [], ends = 0, chases = 0, tense = 0, lives = 0; const fell = {}, eaters = new Set();
      const pair = (a, b) => ties.some(q => (q[0] === a && q[1] === b) || (q[1] === a && q[0] === b));
      for (let t = 0; t <= 600; t++) { const C = D.cast(t), W = C.filter(a => a.doing);
        W.forEach((a, i) => { lives++; if (['face', 'stalk', 'rush', 'chase', 'flee', 'off', 'strike'].includes(a.doing)) tense++; if (a.dead) { const k = a.name + a.k, o = fell[k]; if (!o) fell[k] = { t, x: a.x, y: a.y, young: a.young }; else if (Math.hypot(o.x - a.x, o.y - a.y) > 0.01) bad.push(t + ': the body of ' + a.name + ' moved'); } if (a.meal) { note(a.act === 'feed' ? 'meal' : 'tomeal', t); eaters.add(a.name); if (!ties.some(q => q[0] === a.name && q[1] === a.meal)) bad.push(t + ': ' + a.name + ' eats ' + a.meal + ', which the food web does not have'); } if (!a.ok) bad.push(t + ': ' + a.name + ' is off its ground'); W.forEach((q, j) => { if (j > i && !a.dead && !q.dead && a.doing !== 'strike' && q.doing !== 'strike' && a.doing !== 'butt' && q.doing !== 'butt' && !(a.hurt > 0.9 || q.hurt > 0.9) && pair(a.name, q.name) && Math.hypot(a.x - q.x, a.y - q.y) < 1.2 * (a.len + q.len) / 2) bad.push(t + ': ' + a.name + ' and ' + q.name + ' are ' + Math.hypot(a.x - q.x, a.y - q.y).toFixed(1) + ' m apart'); });
          if (a.lie > 0.05 && a.gait > 0) bad.push(t + ': ' + a.name + ' walks lying down'); if (a.act === 'drink' && a.feed > 0.6) { note('drink', t); const dx = Math.cos(a.h) > 0 ? 1 : -1; if (D.kind(a.x + dx * a.len * 0.72 * Math.abs(Math.cos(a.h)), a.y + Math.sin(a.h) * a.len * 0.72) !== 'water') note('dry', t + ' ' + a.name); } if (a.lie > 0.9) note('rest', t); if (a.doing === 'flee') note('flee', t); if (a.doing === 'face') note('face', t); if (a.want === 'food') note('food', t); if (a.want === 'water') note('water', t);
          if (a.young) { const g = W.filter(q => q.i === a.i && !q.young); near.push(Math.min(...g.map(q => Math.hypot(q.x - a.x, q.y - a.y) / ((q.len + a.len) / 2)))); }
          if (a.doing === 'greet' || a.doing === 'spar') { note(a.doing, t); const q = W.filter(z => z !== a && z.name === a.name && z.doing === a.doing).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y))[0]; if (!q || Math.hypot(q.x - a.x, q.y - a.y) > 0.62 * (a.len + q.len)) bad.push(t + ': ' + a.name + ' is alone in its ' + a.doing); }
          if (a.hit > 0) note('hit', t); if (a.jolt > 0) note('jolt', t); if (a.hurt > 0.35) { note('hurt', t); if (a.gait > 0 && a.act !== 'graze') { const o2 = was[i]; if (o2 && o2.hurt > 0.35) limps.push(Math.hypot(o2.x - a.x, o2.y - a.y) / a.len); } }
          const o = was[i]; if (o && a.doing === 'chase' && o.doing !== 'chase') chases++; if (o && a.doing === 'off' && o.doing !== 'off') ends++; if (o && Math.hypot(o.x - a.x, o.y - a.y) > 9) bad.push(t + ': ' + a.name + ' jumped'); });
        was = W; }
      const say = t => JSON.stringify(D.cast(t).map(a => [a.x, a.y, a.h, a.doing, a.act])), one = say(431.3); D.cast(17); const first = D.cast(1).filter(a => a.doing === 'face').map(a => a.name);
      // (a herd opens closed up: each one has another of its own herd within a body and a half, and it is no wider than it must be)
      const herds = [], H0 = D.cast(1).filter(q => q.doing && !q.dead); for (const i of new Set(H0.filter(q => q.young).map(q => q.i))) { const M = H0.filter(q => q.i === i); if (M.length > 2) herds.push([M[0].name, M.length, +Math.max(...M.map(q => Math.min(...M.filter(z => z !== q).map(z => Math.hypot(z.x - q.x, z.y - q.y))) / Math.max(...M.map(z => z.len)))).toFixed(2)]); }
      return { over: H0.map(q => [q.name, q.x, q.y, q.len]), herds, bad, did, near: mid(near.slice()), far: near.filter(q => q > 3).length / (near.length || 1), again: say(431.3) === one, first, ends, chases, tense: tense / lives, young: near.length, limps, healed: D.cast(600).some(a => !(a.hurt > 0)), fell, eaters: [...eaters] }; }, { meets: d.grid.meets, ties: d.ties });
    const at = k => (r.did[k] || []).length;
    { const lying = (d.ground || []).flatMap(g => g.carcasses || []); if (lying.length) ok('bodies, ' + d.id + ': it opens with a hunter eating at one, or the first hunter standing over it', (r.did.meal || [])[0] <= 1 || r.over.some(o => o[0] === d.grid.first?.[0]?.hunter && lying.some(b => Math.hypot(o[1] - b.at[0], o[2] - b.at[1]) < o[3])), JSON.stringify((r.did.meal || []).slice(0, 3))); }
    if (r.herds.length) ok('herds, ' + d.id + ': each one opens closed up, nobody more than a body and a half from another of its own', r.herds.every(h => h[2] <= 1.5), JSON.stringify(r.herds));
    ok(d.id + ': in ten minutes nobody leaves its ground, jumps, walks lying down, or comes within reach of what hunted it' + (r.bad.length ? ' (' + r.bad.length + ': ' + r.bad.slice(0, 5).join('; ') + ')' : ''), !r.bad.length);
    ok(d.id + ': it opens on ' + d.grid.first[0].hunter + ' and ' + d.grid.first[0].prey + ' face to face', r.first.includes(d.grid.first[0].hunter) && r.first.includes(d.grid.first[0].prey));
    ok(d.id + ': hunters try their luck and give up (' + r.ends + ' times, ' + r.chases + ' of them after a chase)', r.ends >= 3 && r.chases >= 1 && at('flee') > 0);
    // (Evan, 22 Dec 2026: “you should be able to see like a carcass, a former kill, where like animals would go to eat”; “It's OK if there's a killing on screen”)
    { const want = d.grid.first.filter(f => f.card === 'catch').length, n = Object.keys(r.fell), lies = d.ground.flatMap(g => g.carcasses || []).length;
      ok(d.id + ': a hunt ends in a kill as often as the scene says (' + want + '), never of a young one, and the body stays where it fell (' + (n.map(k => k + ' at ' + r.fell[k].t + ' s').join(', ') || 'none') + ')', n.length === want && n.every(k => !r.fell[k].young && r.fell[k].t < 300));
      ok(d.id + ': hunters come to the bodies and eat, and only what the food web gives them (' + r.eaters.join(', ') + ', ' + at('meal') + ' s)', !(lies + want) || (r.eaters.length > 0 && at('meal') > 40)); }
    // (Evan, 22 Dec 2026: “It can't just be hunting. It can be relaxing, foraging, resting, walking, just doing its own thing.”)
    ok(d.id + ': most of the day is not hunting (' + Math.round(r.tense * 100) + '% of the animals’ time goes on hunters)', r.tense > 0 && r.tense < 0.12);
    ok(d.id + ': animals go down to the water and drink there, lie down to rest, and move on to fresh plants (drinking ' + at('drink') + ' s, resting ' + at('rest') + ' s' + (at('dry') ? '; drinking where there is no water: ' + r.did.dry.slice(0, 3) : '') + ')', at('drink') > 5 && !at('dry') && at('rest') > 20 && at('food') > 20 && at('water') > 2);
    // (Evan, 22 Dec 2026: “Animals all need like interaction animations too - neutral, avoidance, impact, injury etc”)
    ok(d.id + ': animals meet in four ways: they greet nose to nose (' + at('greet') + ' s), start and run (' + at('jolt') + '), take a blow (' + at('hit') + '), and one that is hurt limps, slower than two of its lengths a second, till it heals (' + at('hurt') + ' s)', at('greet') > 8 && at('jolt') > 0 && at('hit') > 0 && at('hurt') > 10 && r.limps.length > 3 && Math.max(...r.limps) < 2 && r.healed);
    if (d.id === 'labrea') ok(d.id + ': bison try their strength, head to head (' + at('spar') + ' s in ten minutes)', at('spar') > 8);
    if (r.young) ok(d.id + ': the young keep beside a grown one (half the time within ' + r.near.toFixed(2) + ' of their mean length; more than three away ' + Math.round(r.far * 100) + '% of the time)', r.near < 1.3 && r.far < 0.08);
    ok(d.id + ': the same moment is always the same' + (errs.length ? ' ' + errs[0] : ''), r.again && !errs.length); await p.close(); }
  if (run('lands')) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')), era = t => t > 539 ? 'Precambrian' : t > 252 ? 'Paleozoic' : t > 66 ? 'Mesozoic' : 'Cenozoic', n = {}; for (const d of D) n[era(d.t)] = (n[era(d.t)] || 0) + 1;
    ok('living scenes: twenty or more, and two or more from each era', D.length >= 20 && ['Precambrian', 'Paleozoic', 'Mesozoic', 'Cenozoic'].every(e => n[e] >= 2), JSON.stringify(n));
    const STANDS = D.filter(d => d.stand).length, LEAD = { smokyhill: 'Tylosaurus', wadialhitan: 'Basilosaurus', burgess: 'Anomalocaris' }, bad = { lit: [], same: [], still: [], lead: [], tar: [], size: [], err: [] };
    const one = async d => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => bad.err.push(d.id + ' ' + e.message)); await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 });
      const r = await p.evaluate(lead => { const D = window.__diorama, cv = document.querySelector('.dio-cv'), px = () => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; D.set(20); const first = px(); D.set(20); let far = 0, many = 0; { const next = px(); for (let i = 0; i < next.length; i++) { const q = Math.abs(next[i] - first[i]); if (q) many++; if (q > far) far = q; } many /= next.length; } const a = D.hash(), lit = D.lit(); D.set(70); const b = D.hash(); D.set(20); const c = D.hash(), v = D.view(), key = t => JSON.stringify(D.cast(t).filter(q => q.still).map(q => [q.x, q.y])); let on = 0, all = 0, tar = 0; for (let t = 0; t < 160; t += 2) { const C = D.cast(t); all++; if (C.some(q => q.name.startsWith(lead) && q.gx > 0 && q.gx < v.w && q.gy > 40 && q.gy < v.h - 100)) on++; tar += C.filter(q => q.over === 'tar' && !q.alt).length; } return { a, b, c, far, many, lit, rooted: key(3) === key(99), on: on / all, tar }; }, LEAD[d.id] || '-');
      if (!r.lit) bad.lit.push(d.id); if (r.a !== r.c || r.a === r.b || r.far > 8 || r.many > 0.002) bad.same.push(d.id + (r.a === r.c ? ' (its first painting is ' + r.far + ' off, over ' + (r.many * 100).toFixed(2) + '%)' : ''));   /* (the browser's own first painting on a new canvas is rounded a hair differently: 25 Dec 2026, every one of 3,450 orders to the canvas and every source picture were the same, and 56 pixels were 4 of 255 apart. So the first may be off by no more than an eye could find; from the second on, not one pixel) */ if (!r.rooted) bad.still.push(d.id); if (r.tar) bad.tar.push(d.id + ' ' + r.tar); if (LEAD[d.id] && r.on < 0.6) bad.lead.push(d.id + ' ' + r.on.toFixed(2));
      if (d.unit_m && d.unit_m < 0.1) { const s = await p.locator('.dio-scale').innerText(); if (!/cm|\b1 m/.test(s)) bad.size.push(d.id + ' ' + s); } await p.close(); };
    // (one you stand in has a block of its own, “stand”: it has no plan of the ground to look down on)
    if (STANDS) D.splice(0, D.length, ...D.filter(d => !d.stand));
    for (let i = 0; i < D.length; i += 2) await Promise.all(D.slice(i, i + 2).map(one));
    // (Evan, 22 Dec 2026: “many times there are like no animals”; scenes had been hundreds of screens wide, most of them bare) every phone screen of the ground a
    // reader can reach, half a screen apart, at four moments; fliers are not counted
    { const say = [], lost = [], far = [], LAND = { n: 0, scenes: 0, bad: [] }, FULL = [], FLY = { n: 0, bad: [] }, NEW = {'jehol': ['Repenomamus', 'Sinosauropteryx', 'Beipiaosaurus'], 'denisova': ['Denny', 'Cave hyenas', 'Brown bear', 'Siberian ibex', 'Wild horses', 'Woolly mammoths'], 'agate': ['Megalictis', 'Three-toed horse', 'Grouse-like bird', 'Land tortoise', 'Blastomeryx', 'Little shorebird'], 'labrea': ['Western camel', 'Coyote', 'Dwarf pronghorn', 'California turkey', 'Cottontail rabbit'], 'hellcreek': ['Pachycephalosaurus', 'Anzu', 'Acheroraptor', 'Didelphodon', 'Basilemys'], 'pampas': ['Giant peccary', 'Three-banded armadillo', 'Panochthus', 'Scelidotherium', 'Tinamou'], 'karoo': ['Pareiasaurus', 'Oudenodon', 'Youngina', 'Cyonosaurus'], 'joggins': ['A giant embolomere', 'Steenerpeton', 'Protoclepsydrops'], 'ischigualasto': ['Aetosauroides', 'Panphagia', 'Eodromaeus', 'Sillosuchus'], 'morrison': ['Apatosaurus', 'Diplodocus', 'Haplocanthosaurus', 'A brachiosaur'], 'djadokhta': ['Gilmoreteius', 'Gobiosuchus', 'A one-clawed dinosaur', 'A turtle']}; let all = 0, none = 0, over = 0; const todo = [...D]; /* (one scene at a time, as a reader has it: a slow chip is given its land in thin strips, and three lands made side by side on a machine that has no chip took longer than the minute each is allowed) */ await Promise.all([0].map(async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); for (let d; (d = todo.shift());) { await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id)); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.reach, d.id, { timeout: 60000 });
        // (the same day: “add more animal types”) the animals added from docs/research/more are in the picture, drawn joint by joint, on ground they can stand on
        if (NEW[d.id]) { const have = await p.evaluate(() => window.__diorama.cast(12).map(q => [q.name, q.drawn, q.ok])); for (const n of NEW[d.id]) { const q = have.filter(h => h[0] === n); if (!q.length || q.some(h => !h[1] || !h[2])) lost.push(d.id + ' ' + n); } }
        { const want = d.ground.filter(g => g.biome).map(g => g.id); if (want.length) { LAND.scenes++; LAND.n += want.length; if (want.length < 4) LAND.bad.push(d.id + ' has only ' + want.length); await p.waitForFunction(() => window.__diorama.ready(), null, { timeout: 60000 }).catch(() => LAND.bad.push(d.id + ' its land was not whole after a minute'));
            const at = await p.evaluate(want => { const D = window.__diorama, R = D.reach, out = {}; for (const id of want) out[id] = []; for (let j = -24; j <= 24; j++) for (let i = -24; i <= 24; i++) { const x = R.x + R.hw * i / 25, y = R.y + R.hh * j / 25, k = D.country(x, y); if (out[k]) out[k].push([x, y]); } D.set(20);
              return want.map(id => { const P = out[id], n = P.length; if (n < 12) return [id, n]; let s = [0, 0, 0], m = 0; for (let q = 0; q < 12; q++) { const [x, y] = P[Math.floor(n * (q + 0.5) / 12)]; D.look(x, y); const [sx, sy] = D.at(x, y), px = D.pixels(sx - 12, sy - 12, 24, 24).d; for (let o = 0; o < px.length; o += 4) { s[0] += px[o]; s[1] += px[o + 1]; s[2] += px[o + 2]; m++; } } return [id, n, s.map(v => Math.round(v / m)), P[n >> 1]]; }); }, want);
            for (const a of at) { if (!a[2]) { LAND.bad.push(d.id + ' ' + a[0] + ': ' + a[1] + ' places to stand'); continue; } for (const b of at) if (b[2] && a[0] < b[0] && Math.hypot(...a[2].map((v, i) => v - b[2][i])) < 12) LAND.bad.push(d.id + ' ' + a[0] + ' ' + a[2] + ' looks like ' + b[0] + ' ' + b[2]); if (!d.ground.find(g => g.id === a[0]).says) LAND.bad.push(d.id + ' ' + a[0] + ' says nothing'); } await p.evaluate(() => window.__diorama.set(null)); } }
        // (“It can't be like a cardboard cutout floating around”) what flies is painted, wing, body and beak (flight.ts)
        { const W = await p.evaluate(async () => { const D = window.__diorama, A = D.cast(0).map((q, i) => [q, i]).filter(([q]) => q.zone === 'air'); if (!A.length) return null; const flat = A.filter(([q]) => q.wings !== 'painted').map(([q]) => q.name); return { flat, n: new Set(A.map(([q]) => q.name)).size }; }); if (W) { FLY.n += W.n; FLY.bad.push(...W.flat.map(n => d.id + ' ' + n)); } }
        // (and one of every kind can be reached: a card's “see it in the scene” brings the reader to it, so it can't stand past where the view may go; one that flies comes and goes)
        far.push(...await p.evaluate(turn => { const Q = window.__diorama, R = Q.reach, a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), side = !!Q.side, away = q => Math.abs((q.x - R.x) * c + (q.y - R.y) * s) > R.hw || Math.abs((q.x - R.x) * s - (q.y - R.y) * c) > R.hh, seen = new Set(), out = [], M = [0, 30, 60, 75, 90, 105, 120, 150].map(t => Q.cast(t)); M[0].forEach((q, i) => { if (seen.has(q.name)) return; seen.add(q.name); if (q.zone === 'air' ? M.every(m => away(m[i])) : side ? M.every(m => m.every(o => o.name !== q.name || away(o))) : away(q)) out.push(Q.id + ' ' + q.name); }); return out; }, d.turn_deg || 0));
        // (in a scene seen from the side they walk in and out: “see it in the scene” opens it at a moment when that one has come in)
        if (d.side) { const p2 = await b.newPage({ viewport: { width: 390, height: 844 } }); for (const n of [...new Set(d.cast.map(c => c.name))]) { await p2.goto('about:blank'); await p2.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id) + '?who=' + encodeURIComponent(n)); await p2.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.reach && document.querySelector('.dio-card'), d.id, { timeout: 60000 }); if (!await p2.evaluate(n => { const D = window.__diorama, v = D.view(); return D.cast().some(q => q.name === n && q.gx > -20 && q.gx < v.w + 20); }, n)) far.push(d.id + ' ' + n + ' is not there when asked for'); } await p2.close(); }
        const r = await p.evaluate(turn => { const Q = window.__diorama, R = Q.reach, a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = [0, 40, 90, 150].map(t => Q.cast(t).filter(q => q.zone !== 'air' && !q.dead).map(q => [(q.x - R.x) * c + (q.y - R.y) * s, (q.x - R.x) * s - (q.y - R.y) * c])); const nx = Math.max(1, Math.round((2 * R.hw - R.vw) / (R.vw / 2))), ny = Q.side ? 0 : Math.max(1, Math.round((2 * R.hh - R.vh) / (R.vh / 2))); let n = 0, bare = 0;
          for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const X = -R.hw + R.vw / 2 + (2 * R.hw - R.vw) * i / nx, Y = Q.side ? 0 : -R.hh + R.vh / 2 + (2 * R.hh - R.vh) * j / ny; n++; if (at.some(A => !A.some(q => Math.abs(q[0] - X) < R.vw / 2 && Math.abs(q[1] - Y) < R.vh / 2))) bare++; }
          Q.look(1e6, 1e6, 1e-6); const v = Q.view(), k = [[0, 0], [v.w, 0], [0, v.h], [v.w, v.h]].map(q => Q.ground(...q)), past = k.some(([x, y]) => Math.abs(x) > Q.world[0] / 2 + 0.1 || Math.abs(y) > Q.world[1] / 2 + 0.1); return { n, bare, past }; }, d.turn_deg || 0);
        // (Evan, 23 Dec 2026: “the maps still don't utilize 95 % of the space”) how much of the dry land has an animal near it that is big enough to see
        if (!d.reef && !d.side && !['sea', 'floor', 'reef', 'shoals', 'platform'].includes(d.land)) { const f = await p.evaluate(turn => { const Q = window.__diorama, R = Q.reach, a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), st = R.vw / 8, at = [0, 60, 120].map(t => Q.cast(t).filter(q => q.zone !== 'air' && !q.dead && q.len >= 0.035 * R.vw).map(q => [(q.x - R.x) * c + (q.y - R.y) * s, (q.x - R.x) * s - (q.y - R.y) * c, q.len])); let dry = 0, near = 0;
            for (let Y = -R.hh + st / 2; Y < R.hh; Y += st) for (let X = -R.hw + st / 2; X < R.hw; X += st) { const x = R.x + X * c + Y * s, y = R.y + X * s - Y * c; if (Math.abs(x) > Q.world[0] / 2 || Math.abs(y) > Q.world[1] / 2 || Q.kind(x, y) === 'water') continue; dry++; near += at.filter(A => A.some(q => Math.hypot(q[0] - X, q[1] - Y) < st * 0.75 + q[2] * 0.6)).length / at.length; } return dry ? Math.round(near / dry * 100) : null; }, d.turn_deg || 0); if (f != null) FULL.push([d.id, f]); }
        all += r.n; none += r.bare; if (r.past) over++; if (r.bare) say.push(d.id + ' ' + r.bare + '/' + r.n); if (r.bare > r.n * 0.24) bad.err.push(d.id + ' has ' + r.bare + ' bare screens of ' + r.n); } await p.close(); }));
      ok('living scenes: ' + Object.values(NEW).flat().length + ' newcomers in nine scenes are there, drawn in code, on ground they can stand on', !lost.length, lost.join(', '));
      // (Evan, 22 Dec 2026: “we can do like multiple biomes with that much space … the WHOLE landscape as its own character”) the scenes with several kinds of country:
      // each kind is there to be reached, looks unlike every other, and says what it is when tapped
      ok('living scenes: the land is lived in: a fifth or more of it, in every scene, has an animal near it that is big enough to see', FULL.length >= 10 && FULL.every(f => f[1] >= 20), FULL.map(f => f.join(' ')).join(', '));
      ok('living scenes: ' + LAND.n + ' kinds of country in ' + LAND.scenes + ' scenes, four or more in each: each can be reached, looks unlike the others beside it, and says what it is', LAND.scenes >= 6 && !LAND.bad.length, LAND.bad.join(', '));
      ok('living scenes: all ' + FLY.n + ' kinds of flier are painted feather by feather or as stretched skin, none a flat cut-out', FLY.n >= 12 && !FLY.bad.length, FLY.bad.join(', '));
      ok('living scenes: every kind of animal in a scene stands where a reader can get to it', !far.length, far.join(', '));
      ok('living scenes: wherever a reader goes there is something alive: ' + (all - none) + ' of ' + all + ' phone screens, at every moment looked at, and no scene shows past its edge', none / all < 0.06 && !over && !bad.err.length, say.concat(bad.err).join(', ')); }
    ok('living scenes: every land is lit by its own sun', !bad.lit.length && !bad.err.length, bad.lit.concat(bad.err).join(', ')); ok('living scenes: one moment is one picture, in every scene', !bad.same.length, bad.same.join(', ')); ok('living scenes: what is rooted never moves', !bad.still.length, bad.still.join(', '));
    ok('living scenes: the great animal of a sea is on the screen most of the time', !bad.lead.length, bad.lead.join(', ')); ok('living scenes: nobody steps in the asphalt', !bad.tar.length, bad.tar.join(', ')); ok('living scenes: a scene of small things has a scale for small things', !bad.size.length, bad.size.join(', '));
    // (every swimmer seen from above had two yellow rings for eyes, and looked like a toy: a judge, 22 Dec 2026) no bright amber on the great animal of either sea
    { const p = await b.newPage({ viewport: { width: 390, height: 844 } }), amber = []; for (const [id, who] of [['smokyhill', 'Tylosaurus'], ['wadialhitan', 'Basilosaurus']]) { await p.goto(url + '#/diorama/' + id + '/at/' + D.find(d => d.id === id).t + UP(id)); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.ready(), id, { timeout: 60000 });
        const n = await p.evaluate(who => { const Q = window.__diorama; Q.set(20); const a = Q.cast(20).find(q => q.name.startsWith(who)); Q.look(a.x, a.y, 2.2); const v = Q.view(), [x, y] = Q.at(a.x, a.y), r = Math.min(v.w / 2, a.len * v.ppm * 0.55), k = Q.pixels(x - r, y - r, 2 * r, 2 * r).d; let n = 0; for (let i = 0; i < k.length; i += 4) if (k[i] > 195 && k[i + 1] > 140 && k[i + 1] < 200 && k[i + 2] < 90) n++; return n; }, who); if (n > 3) amber.push(id + ' ' + n); } await p.close(); ok('living scenes: the great swimmers have small dark eyes, no yellow rings', !amber.length, amber.join(', ')); }
    { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(url + '#/diorama/kemkem/at/97?ground=plain'); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }); const r = await p.evaluate(() => { const D = window.__diorama; D.set(20); const c = document.querySelector('.dio-cv'), g = document.createElement('canvas'); g.width = g.height = 40; const q = g.getContext('2d'); q.drawImage(c, 0, 0, 40, 40); const s = new Set(), e = q.getImageData(0, 0, 40, 40).data; for (let i = 0; i < e.length; i += 4) s.add(e[i] >> 4 << 8 | e[i + 1] >> 4 << 4 | e[i + 2] >> 4); return { lit: D.lit(), tones: s.size }; }); ok('living scenes: with no lit ground the first ground is drawn', !r.lit && r.tones > 20, JSON.stringify(r)); await p.close(); } }
  // an animal that wades (Evan, 23 Dec 2026: water by its real depth, animals slower in it): it stands on the bed the ground is painted with, so as much of it is under as the
  // water is deep there; it goes no deeper than its hips, keeps off the drift logs, and walks slower the deeper it is
  // one tap from an animal's card to the scene it lives in, and back (Evan, 23 Dec 2026: “with one more button press from that card view of the animal, go to the scene that it lives in”)
  if (run('home')) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); const R = path.join(__dirname, '..'), dir = path.join(R, '..', 'content', 'dioramas');
    const F = JSON.parse(fs.readFileSync(path.join(R, 'src', 'content', 'families.json'), 'utf8')), cast = Object.fromEntries(fs.readdirSync(dir).map(f => [f.replace('.json', ''), JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).cast.map(q => q.name)])), bad = [], homes = new Set();
    for (const f of F) { await p.goto(url + '#/family/' + f.id + '/' + f.members[0].id); for (const m of f.members) { await p.waitForSelector('.fam-row button[data-id="' + m.id + '"]'); await p.locator('.fam-row button[data-id="' + m.id + '"]').click(); await p.waitForFunction(n => document.querySelector('.fam-go b').textContent === n, m.name);
      const g = await p.evaluate(() => { const L = [...document.querySelectorAll('.fam-home')], a = L[0], r = a && a.getBoundingClientRect(); return { n: L.length, href: a ? decodeURIComponent(a.getAttribute('href')) : '', home: a ? a.dataset.home : '', kin: !!a && a.classList.contains('kin'), text: a ? a.textContent : '', h: r ? r.height : 0, seen: !!r && r.top > 0 && r.bottom < innerHeight * 0.75 }; }), who = g.href.split('?who=')[1], has = Object.entries(cast).some(([, L]) => L.some(n => n === m.name || n === m.name + 's' || (m.also || []).includes(n) || (!m.name.includes(' ') && n.startsWith(m.name + ' '))));
      if (g.n !== 1 || !g.seen || g.h < 44 || !(cast[g.home] || []).includes(who) || g.kin === has || (g.kin && !/No scene of (its|their) own yet/.test(g.text))) bad.push(m.id + ' ' + JSON.stringify(g)); if (!g.kin) homes.add(m.id); } }
    ok('every animal of every family has one button, in sight without scrolling, to the scene it lives in; one with no scene yet says so and leads to its nearest relative’s', !bad.length && homes.size >= 15, homes.size + ' with a scene; ' + bad.slice(0, 3).join(' | '));
    await p.goto(url + '#/family/snakes/titanoboa'); await p.locator('.fam-home').tap(); await p.waitForFunction(() => window.__diorama && window.__diorama.id === 'cerrejon' && window.__diorama.ready(), null, { timeout: 60000 }); const there = await p.evaluate(() => document.querySelector('.dio-card h2')?.textContent); await p.locator('.dio-card .dio-fam').tap(); await p.waitForSelector('.fam-go b'); ok('from the card to its scene is one tap, and from the scene back to its family one more', there === 'Titanoboa' && await p.evaluate(() => document.querySelector('.fam-go b').textContent) === 'Titanoboa', String(there));
    const life = JSON.parse(fs.readFileSync(path.join(R, 'public', 'data', 'life.json'), 'utf8')), wrong = life.flatMap(x => (x.sc || []).filter(s => !(cast[s.id] || []).includes(s.who)).map(s => x.n + ' in ' + s.id)); await p.goto(url + '#/globe3d/505?open=life:anomalocaris'); await p.waitForSelector('.lf-card .fam-home', { timeout: 90000 }); const at = await p.locator('.lf-card .fam-home').getAttribute('href');
    ok('the animal’s own card on the globe has the same button', /diorama\/burgess.*who=Anomalocaris/.test(at) && !wrong.length && life.filter(x => x.sc).length >= 70 && !errs.length, at + ' ' + wrong.join(', ') + errs.join(' ')); await c.close(); }
  // how fast the clock runs (Evan, 23 Dec 2026: “And a speed slider / toggle to speed up time”)
  if (run('speed')) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage(); await p.goto(url + '#/diorama/hellcreek/above'); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }); const got = {}, clock = () => p.evaluate(() => [window.__diorama.clock(), performance.now() / 1000]); await p.locator('.speed-go').tap();
    let back = 0; for (const [r, i] of [[1, 1], [2, 2], [4, 3], [8, 4], [0, 0]]) { const w = await clock(); await p.locator('.speed-at button').nth(i).tap(); const a = await clock(); if (a[0] < w[0] || a[0] - w[0] > 9 * (a[1] - w[1]) + 0.05) back++; await p.waitForTimeout(700); const z = await clock(); got[r] = +((z[0] - a[0]) / (z[1] - a[1])).toFixed(2); }
    ok('the clock of a scene runs at the speed chosen, from the moment it was at', Object.entries(got).every(([r, v]) => Math.abs(v - r) < 0.03 * r + 0.001) && !back, JSON.stringify(got) + ' jumps ' + back);
    const box = await p.evaluate(() => { const r = document.querySelector('.speed-pop').getBoundingClientRect(), s = document.querySelector('.dio-scale'); return { in: r.left >= 0 && r.right <= innerWidth && r.top > 60, small: [...document.querySelectorAll('.speed button')].filter(q => q.getBoundingClientRect().width < 36 || q.getBoundingClientRect().height < 36).length, over: s.scrollWidth - s.clientWidth }; }); await p.locator('.speed-pop input').fill('2'); const slid = await p.locator('.speed-go').innerText(); await p.mouse.click(195, 250); ok('its slider fits a phone, slides, and closes with a tap elsewhere', box.in && !box.small && box.over <= 0 && slid === '2×' && !await p.locator('.speed-pop').count(), JSON.stringify(box) + slid);
    await p.goto(url + '#/globe3d/60'); await p.waitForSelector('.g3-play', { timeout: 90000 }); await p.waitForTimeout(1500); const none = await p.locator('.speed').count(); await p.locator('.g3-play').tap(); await p.locator('.speed-go').tap(); await p.locator('.speed-at button').nth(4).tap(); ok('the moving plates have it too, while they move', !none && await p.locator('.speed-go').innerText() === '4×'); await c.close();
    const q = await b.newPage({ reducedMotion: 'reduce' }); await q.goto(url + '#/diorama/hellcreek/above'); await q.waitForFunction(() => window.__diorama && window.__diorama.ready()); ok('no speed is offered where nothing moves', !await q.locator('.speed').count()); await q.close(); }
  // the texture packs (Evan, 24 Dec 2026): every one is there, they are laid on every kind of scene and on the animals, a scene that keeps still is painted again when they come, and without them it is plain, not broken
  if (run('packs')) { const names = fs.readFileSync(path.join(__dirname, '../src/textures/packs.ts'), 'utf8').match(/PACKS = \[([^\]]+)\]/)[1].match(/[a-z]+/g), lost = names.filter(n => !fs.existsSync(path.join(ROOT, 'tex', n + '.webp'))), kb = names.reduce((s, n) => s + (lost.includes(n) ? 0 : fs.statSync(path.join(ROOT, 'tex', n + '.webp')).size / 1024), 0);
    ok('every texture pack the painters name is in the app, and together they are light enough for a phone', names.length >= 17 && !lost.length && kb < 2600, JSON.stringify([names.length, lost, Math.round(kb)]));
    const look = async (id, off) => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); if (off) await p.route('**/tex/*.webp', r => r.abort()); await p.goto(url + '#/diorama/' + id + UP(id)); const up = await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }).then(() => true, () => false); await p.waitForTimeout(600);
      const r = await p.evaluate(() => { if (window.__diorama.stand) window.__diorama.cast(20); /* (its canvas is empty again once it has been shown) */ const q = document.querySelector('canvas.dio-cv'), m = document.createElement('canvas'); m.width = 195; m.height = 390; const g = m.getContext('2d'); g.drawImage(q, 0, 0, 195, 390); const d = g.getImageData(0, 0, 195, 390).data, o = []; for (let i = 0; i < d.length; i += 4) o.push(d[i] + d[i + 1] + d[i + 2]); return { o, set: document.documentElement.dataset.packs }; }); await c.close(); return { ...r, up, errs }; }, out = await Promise.all(['hellcreek', 'denisova', 'laetoli'].map(async id => { const [a, z] = [await look(id, false), await look(id, true)], many = x => new Set(x.o.map(v => v >> 4)).size; let far = 0; a.o.forEach((v, i) => { if (Math.abs(v - z.o[i]) > 18) far++; }); return { id, on: a.set, off: z.set, up: a.up && z.up, far: +(far / a.o.length).toFixed(2), tones: [many(a), many(z)], errs: [...a.errs, ...z.errs] }; }));
    ok('the packs are laid on a scene seen from above, one seen from the side and one you stand in, even where nothing moves', out.every(q => q.on === '1' && q.up && q.far > 0.1 && !q.errs.length), JSON.stringify(out)); ok('without the packs each of them is still a whole picture', out.every(q => q.off === '0' && q.tones[1] > 14), JSON.stringify(out.map(q => [q.id, q.off, q.tones]))); }
  if (run('wading')) { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(url + '#/diorama/kemkem/at/97'); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 });
    const r = await p.evaluate(() => { const D = window.__diorama, who = 'Spinosaurus', at = t => D.cast(t).find(q => q.name === who); let deepest = 0, slow = 0, quick = 0, was = null, len = 0, dry = 0; for (let t = 0; t <= 400; t += 0.5) { const q = at(t); len = q.len; deepest = Math.max(deepest, q.deep); if (!(q.deep > 0)) dry++; if (was) { const v = Math.hypot(q.x - was.x, q.y - was.y) / 0.5; if (q.deep > 1.4) slow = Math.max(slow, v); if (q.deep < 0.7) quick = Math.max(quick, v); } was = q; }
      const off = []; for (const t of [30, 90, 165]) { const q = at(t); D.set(t); D.look(q.x, q.y); const s = D.round().sunk[who + '0']; off.push(s == null ? 99 : Math.abs(s - q.deep)); } return { deepest, len, slow, quick, dry, off }; });
    const logs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).find(d => d.id === 'kemkem').ground.find(g => g.id === 'logs').at, near = await p.evaluate(logs => { let m = 1e9; for (let t = 0; t <= 400; t += 1) { const q = window.__diorama.cast(t).find(q => q.name === 'Spinosaurus'); for (const [x, y, l, a] of logs) { const c = Math.cos(a), s = Math.sin(a), u = Math.max(-l / 2, Math.min(l / 2, (q.x - x) * c + (q.y - y) * s)); m = Math.min(m, Math.hypot(x + c * u - q.x, y + s * u - q.y)); } } return m; }, logs);
    ok('wading: the Kem Kem’s Spinosaurus is under the water by just as much as the water is deep where it stands', r.off.every(v => v < 0.02) && !r.dry, JSON.stringify(r)); ok('wading: it never goes in deeper than its hips, nor over a drift log', r.deepest <= 0.16 * r.len && near > 2.3, r.deepest.toFixed(2) + ' m deep, ' + near.toFixed(1) + ' m from a log'); ok('wading: it is slower in deep water than in the shallows', r.slow > 0.1 && r.slow < 0.75 * r.quick, r.slow.toFixed(2) + ' against ' + r.quick.toFixed(2) + ' m a second'); await p.close(); }
  // a sea seen from the side (Evan, 22 Dec 2026: “Wee need a great mosasaurus scene too”; app/src/diorama/side.ts): a whole day of it, looked at four times a second.
  // What swims keeps in the water and off the sand, what flies keeps out of it; nothing jumps; what breathes air comes up for it; the great ones never swim through
  // one another; the shoal opens for a hunter and closes again; one fish is caught, in its hunter's jaws, and nothing bigger is; the day comes round; every part says what it is
  // the great snake's day (ambush.ts; Evan, 21 Dec 2026: “Titanoboa … all the good stuff”; 22 Dec: “It's OK if there's a killing on screen”): one strike that misses, one that holds; the
  // snake is always as long as it is and never jumps; what it hunts keeps to its own ground, gets away once and goes under once; the day comes round; and the words call it a guess
  if (run('ambush')) for (const d of JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(q => q.ambush)) { const A = d.ambush, p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#/diorama/' + d.id + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.cast, null, { timeout: 60000 });
    const r = await p.evaluate(A => { const D = window.__diorama, two = t => { const C = D.cast(t); return [C.find(q => q.name === A.who && q.day), C.find(q => q.name === A.prey && q.day)]; }, did = {}, long = [], jump = [], lost = []; let was = null, near = 99;
      for (let t = 0; t < A.cycle; t += 0.1) { const [s, q] = two(t), B = s.body; did[s.doing] = (did[s.doing] || 0) + 0.1; did['its ' + q.doing] = (did['its ' + q.doing] || 0) + 0.1; let l = 0; for (let i = 1; i < B.length; i++) l += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]); if (s.doing !== 'hold' && s.under < 0.9 && Math.abs(l / s.len - 1) > 0.03) long.push(t.toFixed(1) + ' ' + l.toFixed(1));
        if (was && s.under < 0.9 && was.s.under < 0.9) { const v = Math.max(...B.map((c, i) => Math.hypot(c[0] - was.s.body[i][0], c[1] - was.s.body[i][1]))) / 0.1; if (v > (s.doing === 'strike' || was.s.doing === 'wait' || s.doing === 'hold' && t < A.strikes[1].at + 1 ? 16 : 3.2)) jump.push(t.toFixed(1) + ' the snake ' + v.toFixed(1)); } if (was && q.under < 0.9 && was.q.under < 0.9 && Math.hypot(q.x - was.q.x, q.y - was.q.y) > 0.75) jump.push(t.toFixed(1) + ' the small one'); if (q.under < 0.9 && q.doing !== 'held' && q.ground === 'water') lost.push(t.toFixed(1)); if (s.doing === 'strike') near = Math.min(near, Math.hypot(B[0][0] - q.x, B[0][1] - q.y)); was = { s, q }; }
      const key = t => JSON.stringify(two(t).map(q => [q.x.toFixed(3), q.y.toFixed(3), q.doing])); return { did, long: long.slice(0, 4), jump: jump.slice(0, 6), lost: lost.slice(0, 4), round: [3, 14.2, 60, 120].every(t => key(t) === key(t + A.cycle)), near }; }, A);
    ok(d.id + ': the snake waits, strikes and misses, strikes and holds on, and goes under with it; the small one gets away once', r.did.wait > 5 && r.did.strike > 0.5 && r.did.hold > 10 && r.did.off > 5 && r.did['its flee'] > 1 && r.did['its held'] > 10 && A.strikes.map(s => s.end).join() === 'miss,catch', JSON.stringify(r.did));
    ok(d.id + ': the snake is always as long as it is, and nobody jumps from place to place', !r.long.length && !r.jump.length, JSON.stringify([r.long, r.jump])); // painted as one solid body all day long: no gap or pinch along it; it floats low as it waits; its loops go both under what it holds and over it
    const solid = await p.evaluate(async ([A, times]) => { const D = window.__diorama, out = []; for (const t of times) { D.set(t); const s = D.cast(t).find(q => q.name === A.who && q.day), m = s.body[30]; D.look(m[0], m[1], 5); await new Promise(r => setTimeout(r, 150)); D.set(t); await new Promise(r => setTimeout(r, 60)); const R = D.round(); out.push({ t, n: R.snakes, ...R.coil[A.who] }); } return out; }, [A, [4, 10, A.strikes[0].at + 0.4, 30, A.strikes[1].at - 1, A.strikes[1].at + 0.5, A.strikes[1].at + 3, A.strikes[1].at + 9, A.under - 2]]), holds = solid.slice(-2);
    ok(d.id + ': the snake is one solid body all day, with no gap and no pinch', solid.every(q => q.n > 0 && q.bend < 1.15 && q.near > 0.35 && q.far < 1.6), JSON.stringify(solid.map(q => [q.t, q.n, +q.bend?.toFixed(2), +q.near?.toFixed(2), +q.far?.toFixed(2)])));
    ok(d.id + ': as it holds on, its loops go under what it holds and over it', holds.every(q => q.high > 0.45 && q.low < 0) && solid[1].high < 0.4, JSON.stringify(solid.map(q => [q.t, +q.low?.toFixed(2), +q.high?.toFixed(2)])));
    ok(d.id + ': what it hunts keeps to dry ground, and the day comes round the same' + (errs.length ? ' ' + errs[0] : ''), !r.lost.length && r.round && !errs.length, JSON.stringify(r.lost));
    ok(d.id + ': the hunt is marked as imagined, and a line on the screen says it is a guess', d.decisions[A.from].status === 'imagined' && d.acts.some(a => a.from === A.from && /guess/.test(a.say))); await p.close(); }
  if (run('sea')) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(d => d.side && !d.side.bank); ok('a sea seen from the side: there is one', D.length > 0);
    for (const d of D) { const errs = [], open = async o => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }); return [c, p]; };
      const [ctx, p] = await open({}), lungs = d.cast.filter(c => c.swims.breath).map(c => c.name), school = d.cast.find(c => c.swims.school), by = school.swims.dies;
      const r = await p.evaluate(([side, lungs, school, by, lane, divers]) => { const Q = window.__diorama, day = side.cycle, wet = new Set(), dry = new Set(), jump = new Set(), up = new Set(), gone = new Set(), through = new Set(), dived = new Set(), caught = [], sank = { low: 99, up: -99 }; let was = null, close = 9, open = 9, shut = 9;
        for (let t = 0; t < day; t += 0.25) { const C = Q.cast(t); C.forEach((q, i) => { if (q.zone === 'air' ? q.y < side.line + 1.5 && !divers.includes(q.name) : q.y > side.line + 0.05) wet.add(q.name); if (divers.includes(q.name) && q.y < side.line - 1) dived.add(q.name + ' ' + q.k); if (q.zone === 'water' && q.y < side.floor - 1.3 && !(side.sinks && q.name === side.sinks.who && !q.k)) dry.add(q.name); if (q.doing === 'off') gone.add(q.name + ' ' + q.k);
            if (was && was[i].doing !== 'off' && q.doing !== 'off' && Math.hypot(q.x - was[i].x, q.y - was[i].y) > 0.25 * Math.max(divers.includes(q.name) ? 24 : 9, q.len * 3)) jump.add(q.name + ' at ' + t); if (lungs.includes(q.name) && q.y > side.line - Math.max(0.35, q.len * 0.06)) up.add(q.name + ' ' + q.k); });
          const big = C.filter(q => q.zone === 'water' && q.len >= 5 && !lane[q.name]); for (const a of big) for (const o of big) if (a !== o && a.i < o.i) { const n = 9; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = (i / (n - 1) - 0.5) * 0.9 * a.len, u = (j / (n - 1) - 0.5) * 0.9 * o.len; if (Math.hypot(a.x + Math.cos(a.h) * s - o.x - Math.cos(o.h) * u, a.y + Math.sin(a.h) * s - o.y - Math.sin(o.h) * u) < 0.05 * (a.len + o.len)) through.add(a.name + ' and ' + o.name + ' at ' + t); } }
          const H = C.find(q => q.name === by[1]), F = C.filter(q => q.name === school && q.doing !== 'off' && q.k); for (const f of F) close = Math.min(close, Math.hypot(f.x - H.x, f.y - H.y)); const m = [F.reduce((s, f) => s + f.x, 0) / F.length, F.reduce((s, f) => s + f.y, 0) / F.length], wide = F.reduce((s, f) => s + Math.hypot(f.x - m[0], f.y - m[1]), 0) / F.length; if (Math.abs(t - by[0]) < 1) open = Math.max(open === 9 ? 0 : open, wide); if (t > by[0] + 20 && t < by[0] + 40) shut = Math.min(shut, wide);
          if (side.sinks) { const z = C.find(q => q.name === side.sinks.who && !q.k); if (t >= side.sinks.at && t < side.sinks.gone) { if (sank.was != null && z.y > sank.was + 0.01) sank.rose = t; sank.was = z.y; sank.low = Math.min(sank.low, z.y); sank.up = Math.max(sank.up, z.y); if (z.doing === 'off') sank.lost = t; } else if ((t < side.sinks.at || t >= side.sinks.back) && z.doing === 'off') sank.missing = t; }
          was = C; }
        const T = Q.cast(by[0] - 0.02), f = T.find(q => q.name === school && !q.k), h = T.find(q => q.name === by[1]); caught.push(Math.hypot(f.x - h.x, f.y - h.y) / h.len);
        const C0 = Q.cast(0), key = t => JSON.stringify(Q.cast(t).map(q => [q.x.toFixed(4), q.y.toFixed(4)])); return { dived: [...dived], birds: C0.filter(q => divers.includes(q.name)).length, sank, wet: [...wet], dry: [...dry], jump: [...jump].slice(0, 5), up: [...up], gone: [...gone], through: [...through].slice(0, 6), close, open, shut, caught, same: key(33) === key(33 + day) && key(61) === key(61), all: Q.cast(0).filter(q => lungs.includes(q.name)).map(q => q.name + ' ' + q.k) }; }, [d.side, lungs, school.name, by, Object.fromEntries(d.cast.map(c => [c.name, c.swims.lane || 0])), d.cast.filter(c => c.swims.plunge).map(c => c.name)]);
      ok(d.id + ': what swims keeps under the top of the sea and off the sand, what flies keeps out of the water', !r.wet.length && !r.dry.length, JSON.stringify([r.wet, r.dry])); ok(d.id + ': nothing jumps from place to place', !r.jump.length, r.jump.join(', '));
      ok(d.id + ': all ' + r.all.length + ' that breathe air come up for it in a day of the scene', r.all.length > 5 && r.all.every(n => r.up.includes(n)), 'never up: ' + r.all.filter(n => !r.up.includes(n)).join(', ')); ok(d.id + ': the great swimmers never pass through one another', !r.through.length, r.through.join(', '));
      ok(d.id + ': the shoal opens for ' + by[1] + ' (none nearer its middle than ' + r.close.toFixed(1) + ' m; ' + r.open.toFixed(1) + ' m wide) and closes behind it (' + r.shut.toFixed(1) + ' m)', r.close > 0.9 && r.shut < r.open * 0.75, JSON.stringify(r));
      ok(d.id + ': one ' + school.name + ' is caught, at the jaws of ' + by[1] + ', and nothing else is', r.gone.filter(g => !d.side.sinks || g !== d.side.sinks.who + ' 0').join() === school.name + ' 0' && r.caught[0] > 0.3 && r.caught[0] < 0.6, JSON.stringify([r.gone, r.caught])); ok(d.id + ': the day comes round, and one moment is one picture', r.same);
      if (r.birds) ok(d.id + ': all ' + r.birds + ' of its diving birds go under for a fish in a day of the scene', r.dived.length === r.birds, r.dived.join(', '));
      if (d.side.sinks) ok(d.id + ': one ' + d.side.sinks.who + ' goes still, only ever sinks, comes to rest in the mud and is covered; the rest of the day it is alive', r.sank.rose == null && r.sank.lost == null && r.sank.missing == null && r.sank.up - r.sank.low > 5 && r.sank.low < d.side.floor + 1.5, JSON.stringify(r.sank));
      // every part of the picture, touched where nothing swims in front of it, says its own words; and nobody is told which way is north
      const miss = []; for (const g of d.ground) { const at = await p.evaluate(([id, side]) => { const Q = window.__diorama; for (const cx of [0, -6, 6, -14, 14, -24, 24]) { Q.set(3); Q.look(cx, 0, 1); const v = Q.view(), C = Q.cast(3); for (let y = 100; y < v.h - 160; y += 6) for (let x = 20; x < v.w - 20; x += 6) { const [X, Y] = Q.ground(x, y); if (Q.part(X, Y) === id && Q.part(...Q.ground(x, y + 6)) === id && document.elementFromPoint(x, y).className === 'dio-cv' && !C.some(q => Math.hypot(q.gx - x, q.gy - y) < 30 + q.len * v.ppm * 0.6)) return [x, y]; } } return null; }, [g.id, d.side]);
        if (!at) { miss.push(g.id + ' can’t be reached'); continue; } await p.touchscreen.tap(...at); const said = await p.waitForFunction(s => (document.querySelector('.dio-card') || { innerText: '' }).innerText.includes(s), g.says, { timeout: 3000 }).then(() => true, () => false); if (!said) miss.push(g.id + ' at ' + at + ' says ' + await p.evaluate(() => (document.querySelector('.dio-card') || { innerText: 'nothing' }).innerText.slice(0, 40))); await p.evaluate(() => { const x = document.querySelector('.dio-card .x, .dio-card button'); if (x) x.click(); }); await p.waitForTimeout(500); }   /* (two taps close together would zoom) */
      ok(d.id + ': each of its ' + d.ground.length + ' parts, touched, says what it is', !miss.length, miss.join(', ')); const foot = await p.locator('.dio-scale').innerText(); ok(d.id + ': its scale says it is a side view, and points no arrow north', /Side view/.test(foot) && !/↑/.test(foot), foot); await ctx.close();
      { const [c, q] = await open({ reducedMotion: 'reduce' }), a = await q.evaluate(() => window.__diorama.hash()); await q.waitForTimeout(1500); ok(d.id + ': for a reader who asks for less motion the sea holds still', a === await q.evaluate(() => window.__diorama.hash())); await c.close(); }
      // (its card on the globe stood empty of the great ones on 22 Dec 2026: the small picture had placed them as if seen from above)
      { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), q = await c.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.goto(url + '#/globe3d/' + d.t + '?open=place:' + d.site); await q.waitForFunction(() => { const k = document.querySelector('.ss-pic canvas'); return k && k.dataset.drawn === 'true'; }, null, { timeout: 120000 }).catch(() => {});
        const r = await q.evaluate(() => { const k = document.querySelector('.ss-pic canvas'), s = document.querySelector('.ss'); return { lead: k && k.dataset.lead, says: s ? s.innerText : '' }; }); ok(d.id + ': the picture on its card shows ' + d.cast[0].name + ', and its card never calls it a view from above', !!r.lead && r.lead.includes(d.cast[0].name) && /from the side/.test(r.says) && !/from above/.test(r.says), JSON.stringify([r.lead, r.says.slice(0, 200)])); await c.close(); }
      ok(d.id + ': no error', !errs.length, errs.join('; ')); } }
  // a river cut open, with its bank behind it (Evan, 23 Dec 2026: “A mix of this perspective and the angled one for different scenes”): app/src/diorama/bank.ts
  if (run('bank')) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(d => d.side && d.side.bank && !d.side.bank.dry); ok('a river seen from the side, with its bank: there is one', D.length > 0);
    await Promise.all(D.map(async d => { const errs = [], open = async o => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }); return [c, p]; };
      const [ctx, p] = await open({}), side = d.side, burst = (side.bank.bursts || [])[0], school = d.cast.find(c => c.swims && c.swims.school), young = d.cast.filter(c => c.young).map(c => [c.name, c.n - c.young]);
      const r = await p.evaluate(([side, burst, school, young]) => { const Q = window.__diorama, day = side.cycle, jump = new Set(), wet = new Set(), deep = new Set(), waded = new Set(), up = new Set(), breath = new Set(), alone = {}, gone = new Set(), into = new Set(), out = []; let was = null, near = 99, ran = [], drank = 0, acts = new Set();
        for (let t = 0; t < day; t += 0.25) { const C = Q.cast(t); C.forEach((q, i) => { if (q.doing === 'off') gone.add(q.name + ' ' + q.k); if (q.act) acts.add(q.act);
            if (q.zone === 'water' && q.y > side.line + 0.05) { up.add(q.name); if (burst && q.name === burst.who) out.push(t); } if (q.zone === 'water' && q.y < side.floor - 1.3) wet.add(q.name + ' in the bed'); if (q.trod && q.waded > 0) waded.add(q.name); if (q.trod && q.waded > q.len * 0.2) deep.add(q.name + ' ' + q.waded.toFixed(1) + ' m under at ' + t); if (q.zone === 'water' && q.y > side.line - 0.35) breath.add(q.name + ' ' + q.k);
            if (was && was[i].doing !== 'off' && q.doing !== 'off' && Math.hypot(q.x - was[i].x, q.trod ? q.z - was[i].z : q.y - was[i].y) > 0.25 * Math.max(9.5, q.zone === 'water' ? q.len * 3 : 0)) jump.add(q.name + ' at ' + t); });
          const big = C.filter(q => q.trod && q.len > 2); for (const a of big) for (const o of big) if (a.i < o.i || (a.i === o.i && a.k < o.k)) if (Math.hypot((a.x - o.x) / 1.6, a.z - o.z) < 0.085 * (a.len + o.len)) into.add(a.name + ' ' + a.k + ' and ' + o.name + ' ' + o.k + ' at ' + t);
          for (const [n, grown] of young) for (const y of C.filter(q => q.name === n && q.k >= grown)) if (Math.min(...C.filter(q => q.name === n && q.k < grown).map(q => Math.hypot(q.x - y.x, q.z - y.z))) > 9) alone[n + ' ' + y.k] = (alone[n + ' ' + y.k] || 0) + 0.25; was = C; }
        const B = burst ? burst.at : 0, herd = !burst ? [] : Q.cast(B - 4).filter(q => q.act === 'drink' && q.z < 6), h = burst && Q.cast(B).find(q => q.name === burst.who); drank = herd.length; ran = herd.map(q => { const e = Q.cast(B + 9).find(z => z.name === q.name && z.k === q.k); return Math.hypot(e.x - q.x, e.z - q.z); }); near = Math.min(...herd.map(q => Math.abs(q.x - h.x)));
        const by = school.swims.dies, T = Q.cast(by[0] - 0.02), f = T.find(q => q.name === school.name && !q.k), m = T.find(q => q.name === by[1]), key = t => JSON.stringify(Q.cast(t).map(q => [q.x.toFixed(3), q.y.toFixed(3), q.h.toFixed(2)])); return { jump: [...jump].slice(0, 5), wet: [...wet], deep: [...deep].slice(0, 4), waded: [...waded], up: [...up], out: [out[0], out[out.length - 1]], breath: [...breath], alone, gone: [...gone], into: [...into].slice(0, 5), drank, ran, near, acts: [...acts], caught: Math.hypot(f.x - m.x, f.y - m.y) / m.len, same: key(33) === key(33 + day) && key(61) === key(61) }; }, [side, burst, school, young]);
      ok(d.id + ': nothing jumps from place to place, and the day comes round', !r.jump.length && r.same, r.jump.join(', ')); if (burst) ok(d.id + ': what swims keeps to the water and off the bed; only ' + burst.who + ' leaves it, once, when it bursts out', !r.wet.length && r.up.join() === burst.who && r.out[0] > burst.at - 2 && r.out[1] < burst.at + 3.5, JSON.stringify([r.wet, r.up, r.out])); else ok(d.id + ': what swims keeps to the water and off the bed', !r.wet.length && !r.up.length, JSON.stringify([r.wet, r.up]));
      ok(d.id + ': ' + (r.waded.join(' and ') || 'none') + ' wade; no walker goes in deeper than its hips, or stands inside another', (r.waded.length > 0 || !burst) && !r.deep.length && !r.into.length, JSON.stringify([r.deep, r.into])); ok(d.id + ': the young keep by a grown one of their kind', young.length > 0 && Object.values(r.alone).every(v => v < 12), JSON.stringify(r.alone));
      if (burst) ok(d.id + ': ' + r.drank + ' are drinking when ' + burst.who + ' comes, near enough to be hunted (' + r.near.toFixed(1) + ' m); every one runs off, and none is caught', r.drank >= 3 && r.near < 8 && r.ran.every(v => v > 8) && r.gone.join() === school.name + ' 0', JSON.stringify([r.ran, r.gone])); ok(d.id + ': one fish is caught, at the jaws of ' + school.swims.dies[1] + ', and nothing else is', r.caught > 0.3 && r.caught < 0.6 && r.gone.join() === school.name + ' 0', JSON.stringify([r.caught, r.gone]));
      ok(d.id + ': they graze, drink, feed and rest, not only hunt', ['graze', 'drink', burst ? 'feed' : 'browse', 'rest'].every(a => r.acts.includes(a)), r.acts.join()); const lungs = d.cast.filter(c => c.swims && c.swims.breath).flatMap(c => Array.from({ length: c.n || 1 }, (_, k) => c.name + ' ' + k)); ok(d.id + ': all ' + lungs.length + ' turtles come up for air', lungs.length > 0 && lungs.every(n => r.breath.includes(n)), r.breath.join());
      const solid = await p.evaluate(t => { const Q = window.__diorama, o = []; for (const u of [t - 6, t + 0.6, 100]) { Q.look(0, 0, 1); Q.set(u); o.push(Q.round().bank, Q.round().sea); } return o; }, burst ? burst.at : d.acts.find(a => a.snow === 1).at); ok(d.id + ': every walker and swimmer in the picture is a solid body', solid.every(([a, n]) => a > 0 && a === n), JSON.stringify(solid));
      // (not right beside a button: a finger there is taken to mean the button)
      const miss = []; for (const g of d.ground) { const at = await p.evaluate(id => { const Q = window.__diorama; for (const cx of [0, -8, 8, -16, 16]) for (const cy of [0, 12, -8]) { Q.set(5); Q.look(cx, cy, 1); const v = Q.view(), C = Q.cast(5); for (let y = 100; y < v.h - 160; y += 5) for (let x = 20; x < v.w - 20; x += 9) { if (Q.part(...Q.ground(x, y)) === id && Q.part(...Q.ground(x, y + 3)) === id && [-16, 0, 16].every(k => [x, x + k].every(X => { const e = document.elementFromPoint(X, y + (X === x ? k : 0)); return e && e.className === 'dio-cv'; })) && !C.some(q => Math.hypot(q.sx - x, q.sy - y) < 30 + q.len * v.ppm * 0.6)) return [x, y + 1]; } } return null; }, g.id);
        if (!at) { miss.push(g.id + ' can’t be reached'); continue; } await p.touchscreen.tap(...at); const said = await p.waitForFunction(s => (document.querySelector('.dio-card') || { innerText: '' }).innerText.includes(s), g.says, { timeout: 3000 }).then(() => true, () => false); if (!said) miss.push(g.id + ' at ' + at + ' says ' + await p.evaluate(() => (document.querySelector('.dio-card') || { innerText: 'nothing' }).innerText.slice(0, 40))); await p.evaluate(() => { const x = document.querySelector('.dio-card .x'); if (x) x.click(); }); await p.waitForTimeout(500); }
      ok(d.id + ': each of its ' + d.ground.length + ' parts, touched, says what it is', !miss.length, miss.join(', ')); const said = await p.evaluate(() => document.querySelector('.dio').innerText), foot = await p.locator('.dio-scale').innerText(), label = await p.locator('.dio-cv').getAttribute('aria-label'); const kind = side.bank.lake ? 'lake' : 'river'; ok(d.id + ': it says it is a side view of a ' + kind + ', and never calls it a sea or a view from above', /Side view/.test(foot) && !/↑/.test(foot) && label.includes('the ' + kind + ' cut away and seen from the side') && (kind === 'river' || !/\briver\b/i.test(said + label)) && !/from above|\bthe sea\b/i.test(said + label), foot + ' | ' + label.slice(0, 90));
      if (side.bank.lake) { const edge = x => { const P = side.bank.shore, i = P.findIndex(q => q[0] >= x), [a, b] = [P[i - 1], P[i]], u = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u) + 0.22 * Math.sin(x * 1.3) + 0.12 * Math.sin(x * 3.1 + 1); }, sip = (await p.evaluate(() => { const o = []; for (let t = 0; t < 180; t += 2) for (const q of window.__diorama.cast(t)) if (q.act === 'drink') o.push([q.name, t, q.x, q.z, q.len]); return o; })).map(([n, t, x, z, len]) => [n, t, +((z - edge(x)) / len).toFixed(2)]);
        ok(d.id + ': whoever drinks stands where its mouth reaches the water, at ' + sip.length + ' moments', sip.length > 40 && new Set(sip.map(q => q[0])).size >= 3 && sip.every(q => q[2] < 0.12), JSON.stringify(sip.filter(q => q[2] >= 0.12).slice(0, 6))); }
      if (side.bank.lake) { // the cold lake: a small mammal goes for a dinosaur of a kind it is found locked together with, and is driven off; then a great hunter comes to drink and everyone keeps clear of it; snow falls, and only in the air
        const k = await p.evaluate(async () => { const Q = window.__diorama, of = (t, n) => Q.cast(t).filter(q => q.name === n), way = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bit = of(51, 'Repenomamus')[0], big = of(51, 'Psittacosaurus')[0], off = of(59, 'Repenomamus')[0], still = of(59, 'Psittacosaurus')[0]; let near = 99, who = ''; for (let t = 92; t < 146; t += 0.5) { const C = Q.cast(t).filter(q => q.trod), Y = C.filter(q => q.name === 'Yutyrannus'); for (const y of Y) for (const q of C) if (q.name !== 'Yutyrannus' && way(q, y) < near) { near = way(q, y); who = q.name + ' at ' + t; } }
          const snow = async t => { const c = document.querySelector('.dio-cv'), g = c.getContext('2d'), v = Q.view(), k = c.width / v.w, read = async u => { Q.look(0, 0.55, 1); Q.set(u); for (let i = 0; i < 3; i++) await new Promise(f => requestAnimationFrame(f)); return [[90, 150], [520, 580]].map(([a, b]) => g.getImageData(0, a * k, c.width, (b - a) * k).data); }, A = await read(t), B = await read(t + 0.4); return A.map((d, q) => { const S = new Set(), W = c.width; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - B[q][i]) > 10) S.add(Math.floor((i / 4) % W / (15 * k)) + ',' + Math.floor(i / 4 / W / (15 * k))); return S.size; }); };   // (in how many patches of the sky, and of the water, anything changes in under half a second: snow is all over the sky, a bird is in one place)
          return { met: way(bit, big), twice: big.len / bit.len, off: way(off, still), near, who, yes: await snow(122), no: await snow(20) }; });
        ok(d.id + ': the small hunter reaches the big plant-eater, is driven off, and both live', k.met < 1.6 && k.twice > 2 && k.off > 6 && r.gone.length === 1, JSON.stringify(k)); ok(d.id + ': while Yutyrannus is by the water nobody else comes near it (' + k.near.toFixed(1) + ' m)', k.near > 3.5, k.who); ok(d.id + ': snow falls from the sky when the words say so, and none falls under the water', k.yes[0] > 2 * k.no[0] + 10 && k.yes[1] < 1.5 * k.no[1] + 10, JSON.stringify([k.yes, k.no])); }
      await p.evaluate(() => window.__diorama.set(null)).catch(() => {}); await ctx.close();
      { const [c, q] = await open({ reducedMotion: 'reduce' }), a = await q.evaluate(() => window.__diorama.hash()); await q.waitForTimeout(1500); ok(d.id + ': for a reader who asks for less motion it holds still', a === await q.evaluate(() => window.__diorama.hash())); await c.close(); }
      ok(d.id + ': no error', !errs.length, errs.join('; ')); })); }
  // a cave with a family, a bear and hyenas in it, each in its own year (Evan, 22 Dec 2026: “maybe there's cave-dwelling animals going in and out”)
  if (run('cave')) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(d => d.side && d.side.bank && d.side.bank.cave); ok('a cave animals go in and out of: there is one', D.length > 0);
    await Promise.all(D.map(async d => { const errs = [], open = async o => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + UP(d.id)); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }); return [c, p]; };
      const [ctx, p] = await open({}), side = d.side, C = side.bank.cave, bones = d.cast.filter(c => c.carries).flatMap(c => c.carries.map(q => [c.name, ...q])), shelf = d.cast.filter(c => c.ledge).map(c => c.name), young = d.cast.filter(c => c.young).map(c => [c.name, c.n - c.young]);
      const r = await p.evaluate(([side, C, bones, young, shelf]) => { const Q = window.__diorama, day = side.cycle, up = new Set(shelf), FOLK = ['Denny', 'Neanderthals', 'A Denisovan'], who = n => FOLK.includes(n) ? 'people' : n, jump = new Set(), both = new Set(), inside = {}, cold = new Set(), into = new Set(), alone = {}, acts = new Set();  let was = null, lit = 0, dark = 0;
        for (let t = 0; t < day; t += 0.25) { const A = Q.cast(t), here = A.filter(q => q.trod && !up.has(q.name) && Math.abs(q.x - C.x) < C.wide / 2 + 0.3 && q.z > C.z - 1.6 && q.z < C.z + C.deep + 1), kinds = [...new Set(here.map(q => who(q.name)))]; if (kinds.length > 1) both.add(kinds.join(' and ') + ' at ' + t);
          for (const q of here) if (q.z > C.z) inside[who(q.name)] = (inside[who(q.name)] || 0) + 0.25; const fire = Q.fire(t); if (fire > 0.05) { lit += 0.25; if (!A.some(q => who(q.name) === 'people' && Math.hypot(q.x, q.z - C.z) < 6)) cold.add(t); } else dark += 0.25;
          A.forEach((q, i) => { if (q.act) acts.add(q.act); if (q.what) acts.add(q.what); if (was && Math.hypot(q.x - was[i].x, q.z - was[i].z) > 0.25 * 11) jump.add(q.name + ' ' + q.k + ' at ' + t); }); was = A;
          const big = A.filter(q => q.trod && !up.has(q.name) && Math.abs(q.x) < 4); for (const a of big) for (const o of big) if (a.i < o.i || (a.i === o.i && a.k < o.k)) if (Math.hypot(a.x - o.x, a.z - o.z) < 0.2) into.add(a.name + ' ' + a.k + ' and ' + o.name + ' ' + o.k + ' at ' + t);
          for (const [n, grown] of young) for (const y of A.filter(q => q.name === n && q.k >= grown)) if (Math.min(...A.filter(q => q.name === n && q.k < grown).map(q => Math.hypot(q.x - y.x, q.z - y.z))) > 5) alone[n] = (alone[n] || 0) + 0.25; }
        const key = t => JSON.stringify(Q.cast(t).map(q => [q.x.toFixed(3), q.z.toFixed(3), q.h.toFixed(2)])), home = bones.map(([n, k, a, b]) => { const u = Q.cast(a + 1).find(q => q.name === n && q.k === k), v = Q.cast(b - 0.5).find(q => q.name === n && q.k === k); return [+Math.abs(u.x - C.x).toFixed(1), +Math.abs(v.x - C.x).toFixed(1)]; }); return { jump: [...jump].slice(0, 5), both: [...both].slice(0, 5), inside, cold: [...cold].slice(0, 5), lit, dark, into: [...into].slice(0, 6), alone, acts: [...acts], home, same: key(33) === key(33 + day) }; }, [side, C, bones, young, shelf]);
      ok(d.id + ': nothing jumps, no two stand in one place, and the years come round', !r.jump.length && !r.into.length && r.same, JSON.stringify([r.jump, r.into]));
      ok(d.id + ': people, bear and hyenas each go right inside, and never two kinds at once', ['people', 'Brown bear', 'Cave hyenas'].every(k => r.inside[k] > 4) && !r.both.length, JSON.stringify([r.inside, r.both]));
      ok(d.id + ': the fire burns only while people are home (' + r.lit + ' s of ' + side.cycle + ')', r.lit > 30 && r.dark > 60 && !r.cold.length, JSON.stringify(r.cold)); ok(d.id + ': a hyena brings a bone home from outside', r.home.length > 0 && r.home.every(([a, z]) => a > 3 && z < C.wide / 2), JSON.stringify(r.home));
      ok(d.id + ': the young keep by a grown one of their kind', young.length > 0 && Object.values(r.alone).every(v => v < 12), JSON.stringify(r.alone)); ok(d.id + ': they work, tend the fire, point, graze and rest, not only hunt', ['work', 'graze', 'rest', 'tend', 'point'].every(a => r.acts.includes(a)), r.acts.join());
      // who stands on the shelf stays on the cliff; the picture itself: firelight in the mouth only when the fire is lit, white on the ground only in winter, no flake inside the mouth
      const seen = await p.evaluate(async ([side, C, shelf]) => { const Q = window.__diorama, c = document.querySelector('.dio-cv'), g = c.getContext('2d', { willReadFrequently: true }), draw = async t => { Q.look(0, 0, 1); Q.set(t); for (let i = 0; i < 3; i++) await new Promise(f => requestAnimationFrame(f)); return g.getImageData(0, 0, c.width, c.height); }, v = Q.view(), k = c.width / v.w, off = [];
        for (let t = 0; t < side.cycle; t += 5) for (const q of Q.cast(t)) if (shelf.includes(q.name) && q.sx > 5 && q.sx < v.w - 5 && Q.part(...Q.ground(q.sx, q.sy + 10)) !== 'cliff' && Q.part(...Q.ground(q.sx, q.sy)) !== 'cliff') off.push(q.k + ' at ' + t);
        const count = (I, box, f) => { let n = 0, all = 0; for (let y = box[1]; y < box[3]; y += 2) for (let x = box[0]; x < box[2]; x += 2) { const i = (Math.round(y * k) * I.width + Math.round(x * k)) * 4; if (box[4] && ![[-7, 0], [7, 0], [0, -7]].every(([a, b]) => Q.inCave(...Q.ground(x + a, y + b)))) continue; all++; if (f(I.data[i], I.data[i + 1], I.data[i + 2])) n++; } return n / all; }, all = [0, 280, v.w * 0.7, 430, 1], hole = [0, 280, v.w * 0.7, 412, 1], turf = [0, 470, v.w, 555], glow = (R, G, B) => R > 200 && G > 90 && B < 120, white = (R, G, B) => Math.min(R, G, B) > 205;
        const home = await draw(8), gone = await draw(120), snow = await draw(82); return { off: off.slice(0, 5), fire: count(home, all, glow), out: count(gone, all, glow), snowy: count(snow, turf, white), bare: count(gone, turf, white), flakes: count(snow, hole, white) }; }, [side, C, shelf]);
      ok(d.id + ': ' + shelf.join() + ' keep to the cliff', shelf.length > 0 && !seen.off.length, seen.off.join()); ok(d.id + ': firelight is seen when they are home and not when they are gone', seen.fire > 0.004 && seen.out < 0.0005, JSON.stringify(seen)); ok(d.id + ': snow lies on the ground in winter only, and none falls inside the cave', seen.snowy > 0.2 && seen.bare < 0.01 && seen.flakes < 0.0015, JSON.stringify(seen));
      const solid = await p.evaluate(() => { const Q = window.__diorama, o = []; for (const u of [26, 82, 128]) { Q.look(0, 0, 1); Q.set(u); o.push(Q.round().bank); } return o; }); ok(d.id + ': everyone in the picture is a solid body', solid.every(([a, n]) => a > 0 && a === n), JSON.stringify(solid));
      const miss = []; for (const q of d.ground) { const at = await p.evaluate(([id, far]) => { const Q = window.__diorama; for (const cy of [0, 2, -2]) for (const cx of [0, 2, -2]) { Q.set(100); Q.look(cx, cy, 1); const v = Q.view(), A = Q.cast(100); for (let y = 100; y < v.h - 160; y += 5) for (let x = 20; x < v.w - 20; x += 9) if (Q.part(...Q.ground(x, y)) === id && Q.part(...Q.ground(x, y + 3)) === id && [-16, 0, 16].every(k => [x, x + k].every(X => { const e = document.elementFromPoint(X, y + (X === x ? k : 0)); return e && e.className === 'dio-cv'; })) && !A.some(q => Math.hypot(q.sx - x, q.sy - y) < 20 + 0.42 * q.len * v.ppm / (1 + q.z / far))) return [x, y + 1]; } return null; }, [q.id, side.bank.far]);
        if (!at) { miss.push(q.id + ' can’t be reached'); continue; } await p.touchscreen.tap(...at); const said = await p.waitForFunction(s => (document.querySelector('.dio-card') || { innerText: '' }).innerText.includes(s), q.says, { timeout: 3000 }).then(() => true, () => false); if (!said) miss.push(q.id + ' at ' + at + ' says ' + await p.evaluate(() => (document.querySelector('.dio-card') || { innerText: 'nothing' }).innerText.slice(0, 40))); await p.evaluate(() => { const x = document.querySelector('.dio-card .x'); if (x) x.click(); }); await p.waitForTimeout(400); }
      ok(d.id + ': each of its ' + d.ground.length + ' parts, touched, says what it is', !miss.length, miss.join(', ')); const said = await p.locator('.dio-scale').innerText() + ' ' + await p.locator('.dio-cv').getAttribute('aria-label'); ok(d.id + ': it says it is a side view, and speaks of no river, lake or sea', /Side view/.test(said) && !/from above|\b(the sea|river|lake)\b/i.test(said), said.slice(-200));
      await ctx.close(); { const [c, q] = await open({ reducedMotion: 'reduce' }), a = await q.evaluate(() => window.__diorama.hash()); await q.waitForTimeout(1500); ok(d.id + ': for a reader who asks for less motion it holds still', a === await q.evaluate(() => window.__diorama.hash())); await c.close(); } ok(d.id + ': no error', !errs.length, errs.join('; ')); })); }
  // A SCENE YOU STAND IN (Walk.tsx, walk/; Evan, 23 Dec 2026, sharing a surfing game made in code, first person or third): Laetoli, walking with the three who left
  // the long trail. The prints are where the drawn feet came down, the last walker treads in the first one's, ash covers them and they are found again; the clock alone
  // decides the picture; nobody walks through anybody; a tap meets an animal; it holds still for less motion; and every way in and out of a scene works here too.
  if (run('stand')) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).filter(d => d.stand); ok('a scene you stand in: there is one', D.length >= 1);
    for (const d of D) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      const open = async (q = '') => { await p.goto('about:blank'); await p.goto(url + '#/diorama/' + d.id + '/at/' + d.t + q); await p.waitForFunction(id => window.__diorama && window.__diorama.id === id && window.__diorama.ready(), d.id, { timeout: 60000 }); }; await open();
      const who = await p.evaluate(() => { const n = {}; for (const a of window.__diorama.cast(20)) n[a.name] = (n[a.name] || 0) + 1; return n; }), want = Object.fromEntries(d.cast.map(c => [c.name, c.n || 1]));
      ok(d.id + ': who walks there is who the scene file names, and as many', JSON.stringify(Object.entries(who).sort()) === JSON.stringify(Object.entries(want).sort()), JSON.stringify(who));
      const t = await p.evaluate(() => { const D = window.__diorama; D.set(30); const a = D.hash(); D.set(70); const b = D.hash(); D.set(12); D.set(30); const c = D.hash(); D.set(30, 'eyes'); const e = D.hash(); D.set(30, 'follow', 0.4); const y = D.hash(); D.set(30, 'follow'); return { a, b, c, e, y }; });
      ok(d.id + ': the same moment is the same picture, however it was reached, and another moment, another way of looking or a turn of the head is another picture', t.a === t.c && new Set([t.a, t.b, t.e, t.y]).size === 4, JSON.stringify(t));
      const f = await p.evaluate(() => { const D = window.__diorama; D.set(60); const P = D.prints(), men = P.filter(q => q.kind === 0), long = men.filter(q => q.l > 0.2), kinds = [...new Set(P.map(q => q.kind))].length, x = long.map(q => q.x); D.set(118.9); const shut = Math.max(...D.prints().map(q => q.deep)); D.set(131); const back = D.prints().filter(q => q.deep > 0.5);
        return { men: men.length, trod: long.filter(q => q.trod).length / long.length, long: long.length, small: men.length - long.length, kinds, shut: +shut.toFixed(2), back: back.length, wrong: back.filter(q => q.kind).length, wide: +(Math.max(...x) - Math.min(...x)).toFixed(2) }; });
      ok(d.id + ': the walkers leave a trail, the one behind treading in the prints of the one in front, and the small one beside them', f.men > 100 && f.small > 40 && f.trod > 0.85 && f.wide < 0.6 && f.kinds >= 4, JSON.stringify(f));
      ok(d.id + ': more ash covers the prints, and long after they are found again', f.shut < 0.05 && f.back > 60 && !f.wrong, JSON.stringify(f));
      const m = await p.evaluate(() => { const D = window.__diorama; let gap = 9, pair = '', north = true, slow = 9, was = null, fast = 0; for (let t = 0; t <= 120; t += 1.5) { const C = D.cast(t); C.forEach((a, i) => C.forEach((o, j) => { if (j <= i) return; const g = Math.hypot(a.x - o.x, a.y - o.y) / (a.name === o.name ? 0.5 * (a.len + o.len) : 0.4 * (a.len + o.len)); if (g < gap) { gap = g; pair = a.name + ' ' + o.name + ' at ' + t; } })); const W = C.filter(a => a.i < 3); if (was) W.forEach((a, i) => { const v = (a.y - was[i].y) / 1.5; if (v <= 0) north = false; slow = Math.min(slow, v); fast = Math.max(fast, v); }); was = W; } return { gap: +gap.toFixed(2), pair, north, slow: +slow.toFixed(2), fast: +fast.toFixed(2) }; });
      ok(d.id + ': nobody walks through anybody, and the walkers go north at a stroll (0.8 metres a second, from the length of the steps)', m.gap > 0.45 && m.north && m.slow > 0.7 && m.fast < 0.9, JSON.stringify(m));
      // (the date under the name goes with the moment: when a line is set in another time, the page says that time)
      const late = d.acts.find(a => a.when); if (late) { const dates = await p.evaluate(async at => { const sub = async t => { window.__diorama.set(t); await new Promise(r => setTimeout(r, 400)); return document.querySelector('.dio-sub').textContent; }; return [await sub(30), await sub(at + 2)]; }, late.at); ok(d.id + ': the date on the page goes with the moment', dates[0].includes(d.when) && dates[1].includes(late.when) && !dates[1].includes(d.when), dates.join(' | ')); }
      // (what each line says is there to see while it is said)
      const seen = {}; for (const a of d.acts.filter(a => d.cast.some(c => c.from === a.from))) { const c = d.cast.find(c => c.from === a.from); seen[c.name] = await p.evaluate(([at, n]) => { let most = 0; for (let t = at + 1; t < at + 9; t += 1) { const v = window.__diorama.view(); most = Math.max(most, window.__diorama.cast(t).filter(q => q.name === n && q.gx > 6 && q.gx < v.w - 6 && q.far > 0 && q.gy - q.sy > 9).length); } return most; }, [a.at, c.name]); }
      ok(d.id + ': an animal a line speaks of is in the picture while it is said', Object.keys(seen).length >= 2 && Object.values(seen).every(n => n >= 2), JSON.stringify(seen));
      // a tap on a walker: its card, how sure we are, and its family; on the ground: what it is
      const at = await p.evaluate(() => { const a = window.__diorama.cast(16)[1]; return [a.gx, a.gy - 0.5 * (a.gy - a.sy)]; }); await p.touchscreen.tap(at[0], at[1]); await p.waitForSelector('.dio-card .dio-fam', { timeout: 8000 });
      const card = await p.evaluate(() => ({ h: document.querySelector('.dio-card h2').textContent, fam: document.querySelector('.dio-fam').getAttribute('href'), sure: document.querySelectorAll('.dio-card .dio-how').length, papers: document.querySelectorAll('.dio-card .dio-refs a').length, tag: document.querySelector('.walk-tag').textContent, wide: document.documentElement.scrollWidth <= innerWidth }));
      ok(d.id + ': a tap on a walker opens its card, with its name over it, its papers and the way to its family', card.h === 'Australopithecus afarensis' && card.fam === '#/family/humans/afarensis' && card.sure >= 2 && card.papers >= 1 && card.tag === card.h && card.wide, JSON.stringify(card));
      await p.locator('.dio-card .x').tap(); const parts = await p.evaluate(async () => { const out = [], rest = () => new Promise(f => setTimeout(f, 60)); for (const [x, y] of [[300, 420], [60, 100], [200, 505]]) { window.__diorama.tap(x, y); await rest(); out.push((document.querySelector('.dio-card h2') || {}).textContent); } return out; });
      ok(d.id + ': a tap on the ground or the sky says what it is', parts.every(Boolean) && new Set(parts).size >= 2, JSON.stringify(parts)); await p.locator('.dio-card .x').tap();
      // the buttons: big enough, and they work; a finger drags the view round. (Each button is pressed with the picture held still: painted in software one picture can take seconds, and in six the buttons have stepped back, as they should; so the picture is touched first, which brings them. Then it runs again)
      const small = await p.evaluate(() => [...document.querySelectorAll('.walk-do button, .dio-back')].filter(q => { const r = q.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length); await p.touchscreen.tap(200, 60); await p.locator('.dio-card .x').tap({ timeout: 9000 }); await p.locator('.walk-do .dio-be').tap({ timeout: 9000 }); await p.waitForFunction(() => /behind/i.test(document.querySelector('.walk-do .dio-be').textContent), null, { timeout: 5000 }); await p.evaluate(() => { window.__from = window.__diorama.time(); window.__diorama.go(); }); await p.waitForFunction(() => window.__diorama.time() !== window.__from, null, { timeout: 60000 }); await p.waitForTimeout(500);
      const e0 = await p.evaluate(() => window.__diorama.look().eye.at[1]), t0 = await p.evaluate(() => window.__diorama.time()); await p.mouse.move(200, 300); await p.mouse.down(); await p.mouse.move(120, 300, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(400); const lk = await p.evaluate(() => ({ yaw: window.__diorama.look().yaw, t: window.__diorama.time() }));
      ok(d.id + ': its buttons are big enough; one looks out from a walker’s own height, a drag turns the head, and time goes on', !small && e0 > 0.95 && e0 < 1.12 && lk.yaw > 0.25 && lk.t !== t0, JSON.stringify({ small, e0, lk }));
      // (left alone, the buttons step back and the words stay; a touch brings them again: first while the picture runs, however slowly; then, held still so that the page answers as it does on a phone, within 12 seconds)
      { const op = () => p.evaluate(() => [...document.querySelectorAll('.walk-do, .walk .scenes, .walk .dio-land')].map(q => +getComputedStyle(q).opacity)); const ran = await p.waitForSelector('.walk.quiet', { timeout: 60000 }).then(() => true, () => false); await p.evaluate(() => window.__diorama.set(window.__diorama.time())); await p.waitForTimeout(900); const off = await op(), low = await p.evaluate(() => { const r = document.querySelector('.dio-land').getBoundingClientRect(); return r.bottom <= innerHeight && r.bottom > innerHeight - 80; }); await p.touchscreen.tap(200, 60); await p.waitForFunction(() => [...document.querySelectorAll('.walk-do, .walk .scenes, .walk .dio-land')].every(q => getComputedStyle(q).opacity === '1'), null, { timeout: 5000 }).catch(() => {}); const on = await op(); ok(d.id + ': left alone, its buttons step out of the picture and the words stay; a touch brings them back', ran && off[0] === 1 && !off[1] && !off[2] && low && on.every(v => v === 1), JSON.stringify({ ran, off, low, on })); await p.waitForSelector('.dio-card .x', { timeout: 6000 }).catch(() => {}); await p.evaluate(() => document.querySelector('.dio-card .x')?.click()); await p.waitForSelector('.dio-card', { state: 'detached', timeout: 6000 }).catch(() => {});
        const back = await op(), t1 = Date.now(), soon = await p.waitForSelector('.walk.quiet', { timeout: 12000 }).then(() => Date.now() - t1, () => 0); ok(d.id + ': with its card closed the buttons are there, and step back again some six seconds later', back.every(v => v === 1) && soon > 4000, JSON.stringify({ back, soon })); }
      // (left alone the words step aside, and on a slow machine they had: a touch near the top brings them back, as it does for a reader)
      for (let go = 0; go < 5 && !await p.$('.dio-sure section'); go++) { await p.touchscreen.tap(200, 60); await p.waitForFunction(() => !document.querySelector('.walk').classList.contains('quiet'), null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('.dio-card .x')?.click()); await p.locator('.dio-cap .link').tap({ timeout: 9000 }).catch(() => {}); await p.waitForSelector('.dio-sure section', { timeout: 6000 }).catch(() => {}); }
      await p.waitForSelector('.dio-sure section'); const sure = await p.evaluate(() => ({ n: document.querySelectorAll('.dio-sure section').length, li: document.querySelectorAll('.dio-sure li').length, refs: document.querySelectorAll('.dio-sure .dio-refs a').length })); ok(d.id + ': “How sure are we?” lists what is documented, inferred and imagined, with its papers', sure.n === 3 && sure.li >= 15 && sure.refs >= 10, JSON.stringify(sure));
      // (in at the family page and out again: its home button leads here, picked out)
      await p.goto('about:blank'); await p.goto(url + '#/family/humans/afarensis'); await p.waitForSelector('.fam-home', { timeout: 20000 }); const home = await p.evaluate(() => document.querySelector('.fam-home').dataset.home); await p.locator('.fam-home').tap(); await p.waitForFunction(() => window.__diorama && window.__diorama.ready() && document.querySelector('.dio-card h2'), null, { timeout: 60000 }).catch(() => {});
      ok(d.id + ': Lucy’s kind’s own page leads into it, with them picked out', home === d.id && (await p.evaluate(() => (document.querySelector('.dio-card h2') || {}).textContent)) === 'Australopithecus afarensis', home);
      ok(d.id + ': it raises no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close();
      const c2 = await b.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' }), q = await c2.newPage(); await q.goto(url + '#/diorama/' + d.id); await q.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }); const a1 = await q.evaluate(() => window.__diorama.time()); await q.waitForTimeout(900); const a2 = await q.evaluate(() => window.__diorama.time()), veil = await q.evaluate(() => +document.querySelector('.walk-veil').style.opacity); await q.locator('.walk-next').click(); await q.waitForTimeout(500); const a3 = await q.evaluate(() => window.__diorama.time());
      ok(d.id + ': for someone who asked for less motion it stands still, and a button steps to the next moment', a1 === a2 && !veil && a3 > a2 + 3, JSON.stringify([a1, a2, a3])); await c2.close();
      const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), g = await c3.newPage(); await g.goto(url + '#/globe3d/' + d.t + '?open=place:' + d.site); await g.waitForSelector('.ss-pic img', { timeout: 120000 }); const pc = await g.evaluate(async () => { const i = document.querySelector('.ss-pic img'); await i.decode().catch(() => {}); return { w: i.naturalWidth, href: i.closest('a').getAttribute('href'), go: [...document.querySelectorAll('.ss a')].map(a => a.textContent).filter(s => /from the ground/.test(s)).length }; });
      ok(d.id + ': its place’s card on the globe shows a picture of it and says “from the ground”', pc.w >= 700 && pc.href === '#/diorama/' + d.id + '/at/' + d.t && pc.go >= 1, JSON.stringify(pc)); await c3.close(); } }
  if (run('diorama')) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')), S = require('../src/content/sites.json'), bad = [];
    for (const d of D) { const site = S.find(x => x.id === d.site), dec = d.decisions || {};
      if (!site) { bad.push(d.id + ': no such site'); continue; }
      for (const g of d.ground) if (!dec[g.from] || !/^(documented|inferred|imagined)$/.test(dec[g.from].status)) bad.push(d.id + ': ' + g.id + ' rests on no decision');
      for (const c of d.cast) { const m = site.cast.find(x => x.name === c.name); if (!m) bad.push(d.id + ': ' + c.name + ' is not on the site’s list'); else if (m.len !== c.len_m || m.zone !== c.zone) bad.push(d.id + ': ' + c.name + ' differs from the site’s list'); }
      for (const m of site.cast) if (!d.cast.some(c => c.name === m.name)) bad.push(d.id + ': ' + m.name + ' is left out');
      if (!/sketch (drawn )?in code/.test(d.caption) || !/imagined/.test(d.caption)) bad.push(d.id + ': the caption does not say it is a sketch of an imagined moment'); }
    ok('the diorama: every part of the ground rests on a decision of the site’s brief, every animal of the site is there at the site’s own length, and the caption says it is a sketch of an imagined moment',
      D.length >= 1 && !bad.length && S.filter(x => x.dio).map(x => x.id).join() === D.map(d => d.id).join(), JSON.stringify(bad.slice(0, 6)));
    const src = ['Diorama.tsx', 'diorama/live.ts', 'diorama/scene.ts', 'diorama/draw.ts', 'diorama/figures.ts'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
    ok('the diorama: nothing in it is left to chance or to the day (no Math.random, no Date in its sources)', !/Math\.random|Date\.now|new Date/.test(src));
    // the outlines the standing animals are cut from: each is the site's own picture for that animal, with its artist and a licence that lets it be used
    { const K = D.find(d => d.id === 'kemkem'), site = S.find(x => x.id === 'kemkem'), cutB = [], stands = c => /^(theropod|runner|sauropod|spinosaur)$/.test(c.plan);
      for (const c of K.cast.filter(stands)) { const m = site.cast.find(x => x.name === c.name);
        if (!c.sil || !c.art || !c.art.by || !/^(CC0|Public Domain|CC BY)/i.test(c.art.lic || '') || !/^https?:/.test(c.art.licUrl || '') || !/^(own|member|relative)$/.test(c.art.level) || !c.art.of) cutB.push(c.name + ': no credited outline');
        else if (!m || 'sil/' + m.sil + '.png' !== c.sil) cutB.push(c.name + ': not the site’s own outline');
        else if (!fs.existsSync(path.join(ROOT, c.sil))) cutB.push(c.name + ': the outline’s file is missing'); }
      for (const c of K.cast.filter(c => !stands(c))) if (!c.plan) cutB.push(c.name + ': no kind of body to draw');
      ok('the diorama: each animal that stands (the five dinosaurs) is cut from the site’s own outline for it, with its artist, an open licence and whose outline it is; every other animal names the broad shape it is drawn as',
        K.cast.filter(stands).length === 5 && !cutB.length, JSON.stringify(cutB.slice(0, 5))); }
    for (const [dev, vp, mob] of [['desktop', { width: 1400, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
      const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob }); const p = await ctx.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await p.goto(url + '#/diorama/kemkem');
      const ready = await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }).then(() => true, () => false);
      if (!ready) { ok(dev + ': the diorama opens and draws', false, errs.slice(0, 2).join(' | ')); await ctx.close(); continue; }
      const tap = (x, y) => mob ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);
      // it says what it is, where and when, and that it is a sketch; it moves by the clock, at no more than its own pace
      { const f0 = await p.evaluate(() => window.__diorama.frames()); await p.waitForTimeout(1500); const f1 = await p.evaluate(() => window.__diorama.frames());
        const w = await p.evaluate(() => ({ h1: document.querySelector('.dio-head h1').textContent, eye: document.querySelector('.dio-eyebrow').textContent, sub: document.querySelector('.dio-sub').textContent,
          cap: document.querySelector('.dio-cap').textContent, label: document.querySelector('.dio-cv').getAttribute('aria-label'), small: [...document.querySelectorAll('.dio *')].filter(e => e.children.length === 0 && e.textContent.trim() && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.slice(0, 20)) }));
        ok(dev + ': the diorama says what it is (the place, where, when, “From above”), that it is a sketch of an imagined moment, in type no smaller than 12 px, and its animals move by the clock',
          w.h1 === 'The Kem Kem rivers' && /From above/i.test(w.eye) && /Morocco/.test(w.sub) && /million years ago/.test(w.sub) && /sketch (drawn )?in code/.test(w.cap) && /imagined/.test(w.cap) && /seen from above/.test(w.label)
            && !w.small.length && f1 - f0 >= 8 && f1 - f0 <= 60, JSON.stringify({ w, frames: f1 - f0 })); }
      // it opens close, on the scene's own first view (`open`): a square of ground `across_m` a side takes as much room as the screen, and a
      // narrow screen still has `wide_m` across it; the dinosaurs composed for it are on the screen when the clock starts, clear of the words,
      // and the biggest is big enough to read (his picture's animals were each about a fifth of its width)
      { const K = D.find(d => d.id === 'kemkem'), o = K.open;
        const r = await p.evaluate(() => { const D = window.__diorama; D.set(0); const v = D.view(), box = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
          const words = [...document.querySelectorAll('.dio-head > *, .dio-foot')].map(box), hit = (x, y) => words.some(b => x >= b[0] - 4 && x <= b[2] + 4 && y >= b[1] - 4 && y <= b[3] + 4);
          return { v, cuts: D.cuts(), cast: D.cast(0).filter(a => /^(Spinosaurus|Rebbachisaurus|Carcharodontosaurus|Onchopristis|Alanqa)$/.test(a.name)).filter((a, i, A) => A.findIndex(q => q.name === a.name) === i).map(a => ({ name: a.name, sx: Math.round(a.sx), sy: Math.round(a.sy), px: a.len * v.ppm, on: a.sx > 24 && a.sx < v.w - 24 && a.sy > 24 && a.sy < v.h - 24, clear: !hit(a.sx, a.sy) })) }; });
        const want = Math.min(Math.sqrt(r.v.w * r.v.h) / o.across_m, r.v.w / o.wide_m), big = Math.max(...r.cast.map(a => a.px)) / r.v.w;
        ok(dev + ': the diorama opens close, on the scene’s own first view: the five animals its story leads with are on the screen when the clock starts, clear of the words, the biggest between a sixth and four tenths of the picture’s width, and the five outlines have loaded',
          Math.abs(r.v.ppm - want) < 0.01 && Math.abs(r.v.cx - o.x) < 0.5 && Math.abs(r.v.cy - o.y) < 0.5 && r.cast.length === 5 && r.cast.every(a => a.on && a.clear) && big > 1 / 6 && big < 0.4 && r.cuts === 5, JSON.stringify({ r, want, big })); }
      // one scale, the plan turned as its arrow says: the bar under the picture is as long as its metres at the picture's scale, at the first view
      // and closer in; ten metres north, east or between are the same number of pixels, north and east at right angles; north on the screen is
      // the scene's `turn_deg` clockwise from straight up, and the arrow beside the bar is turned by the same; nothing past the scene's edge shows
      { const K = D.find(d => d.id === 'kemkem'), turn = K.turn_deg || 0;
        const m = () => p.evaluate(() => { const D = window.__diorama, v = D.view(), bar = document.querySelector('.dio-bar').getBoundingClientRect(), words = document.querySelector('.dio-scale').textContent, o = D.at(0, 0), n = D.at(0, 10), e = D.at(10, 0), d = D.at(7, -7);
          const arrow = document.querySelector('.dio-n i'), deg = arrow ? parseFloat((arrow.style.transform.match(/rotate\((-?[\d.]+)deg\)/) || [])[1]) : NaN, back = D.ground(o[0] + 31, o[1] - 17), b2 = D.at(back[0], back[1]);
          const corners = [[0, 0], [v.w, 0], [0, v.h], [v.w, v.h]].map(c => D.ground(c[0], c[1]));
          return { ppm: v.ppm, bar: bar.width, m: parseFloat(words), north: Math.hypot(n[0] - o[0], n[1] - o[1]) / 10, east: Math.hypot(e[0] - o[0], e[1] - o[1]) / 10, diag: Math.hypot(d[0] - o[0], d[1] - o[1]) / Math.hypot(7, 7),
            square: ((n[0] - o[0]) * (e[0] - o[0]) + (n[1] - o[1]) * (e[1] - o[1])) / 100, bearing: Math.atan2(n[0] - o[0], o[1] - n[1]) * 180 / Math.PI, hand: (n[0] - o[0]) * (e[1] - o[1]) - (n[1] - o[1]) * (e[0] - o[0]), arrow: deg,
            inv: Math.hypot(b2[0] - o[0] - 31, b2[1] - o[1] + 17), inside: corners.every(g => Math.abs(g[0]) <= D.world[0] / 2 + 0.01 && Math.abs(g[1]) <= D.world[1] / 2 + 0.01), label: document.querySelector('.dio-scale').getAttribute('aria-label') }; });
        const a = await m(); await p.evaluate(() => window.__diorama.zoom(1.3)); await p.waitForTimeout(150); const c = await m(); await p.evaluate(() => window.__diorama.zoom(1 / 1.3)); await p.waitForTimeout(100);
        const true1 = x => Math.abs(x.bar - x.m * x.ppm) < 1 && Math.abs(x.north - x.ppm) < 0.01 && Math.abs(x.east - x.ppm) < 0.01 && Math.abs(x.diag - x.ppm) < 0.01 && Math.abs(x.square) < 0.01 && x.hand > 0 && x.bar >= 40 && x.bar <= 170
          && Math.abs(x.bearing - turn) < 0.05 && Math.abs(x.arrow - turn) < 0.05 && x.inv < 0.01 && x.inside && (turn ? /arrow points/.test(x.label) : /North is up/.test(x.label));
        ok(dev + ': the diorama is drawn to one scale in every direction, turned as its arrow for north says (east on the right hand of north, as on any map): its bar is its metres at the picture’s scale, at the first view and closer in, and nothing past the scene’s edge shows',
          true1(a) && true1(c) && Math.abs(c.ppm - 1.3 * a.ppm) < 0.01, JSON.stringify({ a, c, turn })); }
      // every animal on its own ground at every time tried: the swimmers in the water, the walkers on a bank and dry, the one at the water's
      // edge in the shallows, each near its own place; and every one of the site's animals is there
      { const r = await p.evaluate(() => { const D = window.__diorama, bad = [], names = new Set(); let n = 0;
          for (let t = 0; t <= 600; t += 7.3) for (const a of D.cast(t)) { n++; names.add(a.name);
            const good = a.ok && (a.zone === 'water' ? a.ground === 'water' && a.wet > 0 : a.zone === 'bank' ? (a.ground === 'west' || a.ground === 'east') && a.wet <= 0 : a.zone === 'sand' ? a.ground === 'sandbank' || a.ground === 'bar' : a.zone === 'edge' ? a.wet > 0 && a.wet < 16 : true) && a.home < 140;
            if (!good) bad.push([a.name, t, a.ground, +a.wet.toFixed(1), Math.round(a.home)]); }
          return { n, names: [...names], bad: bad.slice(0, 5), nb: bad.length }; });
        const want = D.find(d => d.id === 'kemkem').cast.map(c => c.name);
        ok(dev + ': every animal of the diorama keeps to its own ground at every time tried (swimmers in the water, walkers dry on a bank, the wader in the shallows), near its own place',
          r.nb === 0 && r.n > 1000 && want.every(nm => r.names.includes(nm)), JSON.stringify(r).slice(0, 400)); }
      // a walker walks half its round, stands a while and walks on: each of the five dinosaurs is standing for between a fifth and a half of the
      // time, does not move while it stands, and is never moved faster than a big animal's unhurried walk (3 m a second) while it walks
      { const r = await p.evaluate(() => { const D = window.__diorama, out = {}, dt = 0.25;
          let prev = D.cast(0); for (let t = dt; t <= 400; t += dt) { const now = D.cast(t);
            now.forEach((a, i) => { if (!/^(Spinosaurus|Carcharodontosaurus|Deltadromeus|an abelisaurid|Rebbachisaurus)$/.test(a.name)) return; const b = prev[i], o = out[a.name] || (out[a.name] = { n: 0, rest: 0, slid: 0, fast: 0 });
              const d = Math.hypot(a.x - b.x, a.y - b.y); o.n++; if (a.rest) o.rest++; if (a.rest && b.rest && d > 1e-6) o.slid++; o.fast = Math.max(o.fast, d / dt); }); prev = now; }
          return Object.entries(out).map(([name, o]) => [name, +(o.rest / o.n).toFixed(2), o.slid, +o.fast.toFixed(2)]); });
        ok(dev + ': each dinosaur of the diorama walks, stands a while and walks on: standing between a fifth and a half of the time, still while it stands, never faster than 3 m a second',
          r.length === 5 && r.every(x => x[1] >= 0.2 && x[1] <= 0.5 && x[2] === 0 && x[3] > 0.2 && x[3] <= 3), JSON.stringify(r)); }
      // the walkers decide for themselves (behave.ts; Evan, 21 Dec 2026: “believable behaviors” from “our systems and relations matrix”): the same moment is
      // the same state however it is reached; two never touch; the ones whose place is in the first view stay in it; each watches or gives room, and an
      // animal minds what ate it most of all; nothing it does is a chase
      { const r = await p.evaluate(() => { const D = window.__diorama, key = t => JSON.stringify(D.cast(t).map(a => [a.name, a.x, a.y, a.h, a.doing, a.whom])), a = key(33.3); key(480); const again = key(33.3) === a, does = {}, who = {}; let gap = 9, chase = 0, prev = null;
          for (let t = 0; t <= 600; t += 0.5) { const c = D.cast(t).filter(q => q.doing); c.forEach((q, i) => { const one = c.findIndex(o => o.name === q.name) === i; (does[q.name] ||= new Set()).add(q.doing); if (q.doing === 'watch' && prev && Math.hypot(q.x - prev[i].x, q.y - prev[i].y) > 1e-6 && prev[i].doing === 'watch') chase++; if (q.whom && one) { const k = who[q.name] ||= {}; k[q.whom] = (k[q.whom] || 0) + 1; }
            c.forEach((o, j) => { if (j > i) gap = Math.min(gap, Math.hypot(q.x - o.x, q.y - o.y) / ((q.len + o.len) / 2)); }); }); prev = c; }
          return { again, gap: +gap.toFixed(2), chase, kinds: [...new Set(Object.values(does).flatMap(s => [...s]))].sort(), who }; }), ties = D.find(d => d.id === 'kemkem').ties;
        ok(dev + ': the walking animals of the diorama decide for themselves, the same way every time: they walk, stand, watch and give room, never touch and never walk at what they watch; Rebbachisaurus minds Carcharodontosaurus, which probably ate it, more than any other',
          r.again && r.gap > 1 && r.chase === 0 && r.kinds.join() === 'room,stand,walk,watch' && ties.some(t => t[0] === 'Carcharodontosaurus' && t[1] === 'Rebbachisaurus') && Object.entries(r.who.Rebbachisaurus || {}).sort((a, b) => b[1] - a[1])[0][0] === 'Carcharodontosaurus', JSON.stringify(r)); }
      if (mob) { const out = await p.evaluate(() => { const D = window.__diorama; D.set(0); const v = D.view(), on = a => a.gx > 0 && a.gx < v.w && a.gy > 0 && a.gy < v.h, mine = D.cast(0).map((a, i) => a.doing && on(a) ? i : -1).filter(i => i >= 0), names = mine.map(i => D.cast(0)[i].name), left = new Set(); for (let t = 0; t <= 600; t += 2) { const c = D.cast(t); for (const i of mine) if (!on(c[i])) left.add(c[i].name + ' at ' + t); } return { names, left: [...left].slice(0, 6) }; });
        ok(dev + ': the walkers a reader first sees stay in the first view for ten minutes', out.names.length >= 3 && !out.left.length, JSON.stringify(out)); }
      // the same clock gives the same picture, another time another one
      { const h = await p.evaluate(() => { const D = window.__diorama; D.set(12.5); const a = D.hash(); D.set(40); const b = D.hash(); D.set(12.5); const c = D.hash(); return { a, b, c }; });
        ok(dev + ': the diorama at the same clock time is the same picture, pixel for pixel, and at another time another', h.a === h.c && h.a !== h.b, JSON.stringify(h)); }
      // a tap on an animal names it, gives its size, and says what is found, what is worked out and what is imagined; a tap on the water says
      // what the rocks show, with the paper
      { await p.evaluate(() => window.__diorama.set(8));
        // (each animal is brought to the middle of the screen first, then tapped where it is drawn: a standing animal's middle is above its feet)
        const cardOf = async nm => { const a = await p.evaluate(nm => { const D = window.__diorama, at = D.cast(8).find(x => x.name === nm); D.look(at.x, at.y); return D.cast(8).find(x => x.name === nm); }, nm);
          await tap(a.sx, a.sy); await p.waitForTimeout(300);
          const card = await p.evaluate(() => { const e = document.querySelector('.dio-card'), r = e && e.getBoundingClientRect(), cr = e && e.querySelector('.dio-credit');
            return e ? { h: e.querySelector('h2').textContent, text: e.innerText, credit: cr ? cr.innerText : '', links: cr ? [...cr.querySelectorAll('a')].map(x => x.getAttribute('href')) : [], in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight } : null; });
          await p.keyboard.press('Escape'); await p.waitForTimeout(150); return card; };
        const card = await cardOf('Spinosaurus'), rel = await cardOf('Rebbachisaurus'), mem = await cardOf('an abelisaurid'), fish = await cardOf('Onchopristis');
        const wpt = await p.evaluate(() => { const D = window.__diorama, v = D.view(), c = D.cast(8); for (let sy = v.h * 0.3; sy <= v.h * 0.7; sy += 12) for (let sx = 30; sx <= v.w - 30; sx += 12) { const g = D.ground(sx, sy);
            if (D.kind(g[0], g[1]) === 'water' && c.every(a => Math.hypot(a.sx - sx, a.sy - sy) > Math.max(60, a.len * v.ppm * 0.8))) return [sx, sy]; } return null; });
        if (wpt) { await tap(wpt[0], wpt[1]); await p.waitForTimeout(300); }
        const gc = await p.evaluate(() => { const e = document.querySelector('.dio-card'); return e ? { text: e.innerText, refs: [...e.querySelectorAll('.dio-refs a')].map(x => x.getAttribute('href')) } : null; });
        await p.keyboard.press('Escape'); await p.waitForTimeout(150);
        ok(dev + ': a tap on an animal of the diorama names it, gives its size and says what is found in the rocks, what is worked out and what is imagined; a tap on the water says what the rocks show, with its paper',
          card && card.h === 'Spinosaurus' && /14 m/.test(card.text) && /found in these rocks/.test(card.text) && /imagined/i.test(card.text) && /not known/.test(card.text) && card.in
            && gc && /documented/i.test(gc.text) && /river/i.test(gc.text) && gc.refs.length >= 1 && gc.refs.every(h => /^https:\/\/doi\.org\/10\./.test(h)), JSON.stringify({ card, wpt, gc }).slice(0, 700));
        // how it was drawn: until 22 Dec 2026 the animals that stand were cut from artists' outlines and each card credited its artist. They are drawn in
        // code now (Evan: “It can't be like a cardboard cutout floating around”), so the card says that, and credits nobody for a picture that is not there
        const own = c => c && !c.links.length && /Drawn in code, joint by joint/.test(c.credit) && /no fossil here keeps a colour/.test(c.credit) && !/Outline by/.test(c.credit);
        ok(dev + ': each standing animal’s card in the diorama says it is drawn in code, joint by joint, that its walk is worked out from living animals and that its colours are the picture’s own; a swimmer’s says it is a broad shape, not a portrait',
          own(card) && own(rel) && rel.h === 'Rebbachisaurus' && own(mem) && /its walk is worked out from living animals/.test(card.credit)
            && fish && fish.h === 'Onchopristis' && /Drawn in code as a broad shape seen from above, not a portrait/.test(fish.credit) && !fish.links.length,
          JSON.stringify({ card: card && [card.credit, card.links], rel: rel && [rel.h, rel.credit], mem: mem && [mem.h, mem.credit], fish: fish && [fish.h, fish.credit] }).slice(0, 900)); }
      // “How sure are we?” sorts the parts of the picture by how they are known
      { await p.locator('.dio-cap .link').click(); await p.waitForTimeout(200);
        const s = await p.evaluate(() => [...document.querySelectorAll('.dio-sure section')].map(x => [x.querySelector('h3').innerText, x.querySelectorAll('li').length])); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
        ok(dev + ': the diorama’s “How sure are we?” sorts every part of the picture under found in the rocks, worked out from clues, or imagined', s.length === 3 && /documented/i.test(s[0][0]) && /inferred/i.test(s[1][0]) && /imagined/i.test(s[2][0])
          && s.every(x => x[1] >= 2) && s[0][1] + s[1][1] + s[2][1] >= 9 + 5, JSON.stringify(s)); }
      // a hand reaches all of it: at the first view most of the site's animals lie off the screen; each can be brought onto it, and the picture
      // never shows past the scene's edge (every corner of the screen is ground of the scene, wherever the view is pushed); pushed as far as it
      // goes, the screen's corners touch the four edges of its lived-in part (`reach`; Evan, 22 Dec 2026: “many times there are like no animals”); a drag moves the picture with the finger, pixel for pixel, and opens no card;
      // two fingers pinch about the ground between them; + comes closer
      { const reach = await p.evaluate(() => { const D = window.__diorama, v0 = D.view(), out = [], seen = a => a.sx >= 12 && a.sx <= v0.w - 12 && a.sy >= 12 && a.sy <= v0.h - 12; D.set(8);
          const corners = () => [[0, 0], [v0.w, 0], [0, v0.h], [v0.w, v0.h]].map(c => D.ground(c[0], c[1])), inside = () => corners().every(g => Math.abs(g[0]) <= D.world[0] / 2 + 0.01 && Math.abs(g[1]) <= D.world[1] / 2 + 0.01);
          D.look(0, 0); const off0 = D.cast(8).map((a, i) => seen(a) || a.zone === 'air' ? -1 : i).filter(i => i >= 0);   // (one that flies comes and goes)
          for (const i of off0) { D.look(0, 0); const a = D.cast(8)[i]; D.pan(v0.w / 2 - a.sx, v0.h / 2 - a.sy); const b = D.cast(8)[i]; out.push([a.name + ' ' + i, seen(b), inside()]); }
          // (the lived-in part of it, `reach`, square to the screen: across and up the page from its middle)
          const R = D.reach, cr = Math.cos(v0.rot), sr = Math.sin(v0.rot), far = d => { D.pan(d * 1e5, d * 1e5); const c = corners().map(g => [(g[0] - R.x) * cr + (g[1] - R.y) * sr, (g[0] - R.x) * sr - (g[1] - R.y) * cr]); return [Math.max(...c.map(g => g[0])), Math.min(...c.map(g => g[0])), Math.max(...c.map(g => g[1])), Math.min(...c.map(g => g[1])), inside()]; };
          const ne = far(-1), sw = far(1); D.look(0, 0, 2);
          return { off0, out, edges: [ne[0], ne[2], sw[1], sw[3]].map(x => +x.toFixed(1)), in: ne[4] && sw[4], half: [R.hw, R.hh] }; });
        const v0 = await p.evaluate(() => window.__diorama.view()), mid = [v0.w / 2, v0.h / 2], g0 = await p.evaluate(([x, y]) => window.__diorama.ground(x, y), mid);
        const cdp = mob ? await ctx.newCDPSession(p) : null, touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 4, radiusY: 4, force: 1 })) });
        if (!mob) { await p.mouse.move(mid[0], mid[1]); await p.mouse.down(); for (let i = 1; i <= 12; i++) await p.mouse.move(mid[0] - 5 * i, mid[1] + 2 * i); await p.mouse.up(); }
        else { await touch('touchStart', [mid]); for (let i = 1; i <= 12; i++) await touch('touchMove', [[mid[0] - 5 * i, mid[1] + 2 * i]]); await touch('touchEnd', []); }
        await p.waitForTimeout(450); const v1 = await p.evaluate(g => { const D = window.__diorama; return { v: D.view(), at: D.at(g[0], g[1]), card: !!document.querySelector('.dio-card') }; }, g0);
        // (a pinch: two fingers 80 px apart drawn to 160 px apart about the screen's middle; the ground under the middle stays there)
        let v2 = null; if (mob) { const g1 = await p.evaluate(([x, y]) => window.__diorama.ground(x, y), mid);
          await touch('touchStart', [[mid[0] - 40, mid[1]], [mid[0] + 40, mid[1]]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[mid[0] - 40 - 5 * i, mid[1]], [mid[0] + 40 + 5 * i, mid[1]]]); await touch('touchEnd', []);
          await p.waitForTimeout(450); v2 = await p.evaluate(([x, y, g]) => { const D = window.__diorama, v = D.view(), s = D.at(g[0], g[1]); return { ppm: v.ppm, off: Math.hypot(s[0] - x, s[1] - y), card: !!document.querySelector('.dio-card') }; }, [mid[0], mid[1], g1]); }
        const z0 = await p.evaluate(() => window.__diorama.view().ppm); await p.locator('.dio-zoom button').nth(1).click(); await p.waitForTimeout(150); const z1 = await p.evaluate(() => window.__diorama.view().ppm);
        await p.evaluate(() => window.__diorama.look(0, 0, 1));
        const W2 = reach.half[0], H2 = reach.half[1];
        ok(dev + ': a hand reaches all of the diorama: every animal off the first screen can be brought onto it, the picture reaches the four edges of the scene’s lived-in part and never shows past them, a drag moves it with the finger and opens no card' + (mob ? ', two fingers pinch about the ground between them' : '') + ', and + comes closer',
          reach.out.every(o => o[1] && o[2]) && reach.off0.length >= 6 && reach.in && Math.abs(reach.edges[0] - W2) < 0.2 && Math.abs(reach.edges[1] - H2) < 0.2 && Math.abs(reach.edges[2] + W2) < 0.2 && Math.abs(reach.edges[3] + H2) < 0.2
            && Math.abs(v1.at[0] - (mid[0] - 60)) < 1.5 && Math.abs(v1.at[1] - (mid[1] + 24)) < 1.5 && !v1.card && (!mob || (v2 && v2.ppm > v1.v.ppm * 1.7 && v2.ppm < v1.v.ppm * 2.3 && v2.off < 3 && !v2.card)) && z1 > z0 * 1.4,
          JSON.stringify({ reach, v0, v1, v2, z0, z1 }).slice(0, 900)); }
      // Back is the living globe at the site's time
      { await p.locator('.dio-back').click(); const back = await p.waitForFunction(() => location.hash === '#/globe3d/97', null, { timeout: 20000 }).then(() => true, () => false);
        ok(dev + ': back from the diorama is the living globe at the site’s time', back, await p.evaluate(() => location.hash)); }
      ok(dev + ': the diorama raises no errors', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close(); }
    // readers who ask for less motion get a still picture: no frames are asked for while nothing changes
    { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
      await p.goto(url + '#/diorama/kemkem'); const ready = await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 60000 }).then(() => true, () => false);
      const f0 = ready ? await p.evaluate(() => window.__diorama.frames()) : -1; await p.waitForTimeout(1200); const f1 = ready ? await p.evaluate(() => window.__diorama.frames()) : -2;
      ok('the diorama with less motion asked for is a still picture (no frame is drawn while nothing changes)', ready && f1 === f0 && await p.evaluate(() => window.__diorama.still), JSON.stringify({ f0, f1 }));
      await ctx.close(); }
  }
  // ANIMALS TOGETHER (GlobeTogether.tsx; Evan, 21 Dec 2026: “more in depth of animal analysis interesting connections ways to show their
  // relationship and how they live together in the world and how the world moved”): an animal's card says who it was found alongside (the same
  // digs of the Paleobiology Database, or its card's own sites), what it ate and what ate it (the food webs: each link “evidence found” or
  // “likely”) and how far the plates have carried its sites; a food web opens as a picture, with the same in words. Every name and number on the
  // screen is worked out again here from the data, and one dig count is counted again from the dig tiles themselves.
  if (run('together')) { const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')), LIFE = J('life.json'), TG = J('together.json'), WEBS = J('foodwebs.json'), byId = new Map(LIFE.map(x => [x.id, x]));
    const sp = s => String(s || '').replace(/\s+/g, ' ').trim(), REPO = path.join(__dirname, '..', '..');
    const word = digs => digs ? (digs === 1 ? 'in one dig' : 'in ' + digs.toLocaleString('en') + ' digs') : 'same fossil site';
    const rowsOf = id => (TG.with[id] || []).map(([o, digs]) => ({ n: byId.get(o).n, word: word(digs) }));
    const how = (w, l) => l[2] ? (w.id === 'holocene' ? 'Seen' : 'Evidence found') : 'Likely';
    const lineOf = (w, l, k) => { const ate = l[1] === k, o = w.nodes.find(n => n.k === (ate ? l[0] : l[1])); return { cls: l[2] ? 'found' : 'likely', text: (ate ? 'Ate ' : 'Eaten by ') + o.n + '. ' + how(w, l) + (l[3] ? ': ' + l[3] : '.') }; };
    const mealsOf = id => WEBS.flatMap(w => w.nodes.filter(n => n.id === id).map(n => ({ where: 'In the food web of ' + w.title + ' (' + w.where + '):', lines: [...w.links.filter(l => l[1] === n.k), ...w.links.filter(l => l[0] === n.k)].map(l => lineOf(w, l, n.k)), nopaper: !w.papers.length })));
    // the eval (tools/together.mjs): its rules hold, every famous pair is found, and no measure is below its baseline
    { const { run } = await import(require('url').pathToFileURL(path.join(REPO, 'tools', 'together.mjs')).href), R = run(), base = JSON.parse(fs.readFileSync(path.join(REPO, 'tools', 'together-baseline.json'), 'utf8')).measures;
      const low = Object.keys(base).filter(k => !/Of$/.test(k) && R.measures[k] < base[k]);
      ok('animals together: the eval’s rules all hold (pairs both ways round, lives that overlap, no pair of the classic mistakes, no meal across times that never met), every famous pair is found, every food web has a verified paper and no measure is below its baseline',
        !R.broken.length && !low.length && R.measures.named === R.measures.namedOf && R.measures.websWithPaper === R.measures.websOf && R.measures.websOf === WEBS.length, JSON.stringify({ broken: R.broken.slice(0, 4), low, m: R.measures })); }
    // one dig count, counted again from the dig tiles by the rule the page states: a dig lists both, and its rock's age lies within each one's life
    { const zlib = require('zlib'), TD = path.join(REPO, 'tiles', 'finds'), A = byId.get('stegosaurus'), B = byId.get('allosaurus'), ids = new Set();
      const within = (x, mx, mn) => { const tol = Math.max(2, 0.04 * x.t[0]); return !(mn > x.t[0] + tol || mx < x.t[1] - tol); };
      for (const f of fs.readdirSync(TD).filter(f => /^t\d+\.bin$/.test(f))) { const d = JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(TD, f))).toString('utf8'));
        for (const c of d.c) { const g = c[8].map(i => d.g[i]); if (g.includes('Stegosaurus') && g.includes('Allosaurus') && within(A, c[3], c[4]) && within(B, c[3], c[4])) ids.add(c[0]); } }
      const row = (TG.with.stegosaurus || []).find(r => r[0] === 'allosaurus'), back = (TG.with.allosaurus || []).find(r => r[0] === 'stegosaurus');
      ok('animals together: the digs Stegosaurus shares with Allosaurus, counted again from the dig tiles, are the number its card gives; the pair stands both ways round and leads the list',
        ids.size > 1 && !!row && row[1] === ids.size && !!back && back[1] === ids.size && TG.with.stegosaurus[0][0] === 'allosaurus', JSON.stringify({ counted: ids.size, row, back })); }
    for (const [dev, vp] of [['desktop', { viewport: { width: 1400, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
      const ctx = await b.newContext({ ...vp, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      const mob = dev === 'phone', loaded = id => p.waitForFunction(i => { const g = window.__globe3d, T = g && g.together && g.together(i); return !!T && T.loaded && T.webs > 0 && !!document.querySelector('.lf-card'); }, id, { timeout: 120000 }).then(() => true, () => false);
      await p.goto(url + '#/globe3d/150?open=life:stegosaurus');
      const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 150, null, { timeout: 240000 }).then(() => true, () => false) && await loaded('stegosaurus');
      if (!ready) { ok(dev + ': animals together: the Stegosaurus card opens with its companions and its food web', false, 'not ready'); await ctx.close(); continue; }
      await p.waitForTimeout(400);
      // --- found alongside ---
      const list = () => p.evaluate(() => [...document.querySelectorAll('.lf-card .lf-with li button')].map(b => ({ n: b.querySelector('.lw-n').textContent, word: b.querySelector('small').textContent })));
      // each row's words lie inside its own button, and a name is never broken inside a word (a class named “site” once sent “same fossil site” to the screen's corner)
      const rowsFit = () => p.evaluate(() => [...document.querySelectorAll('.lf-card .lf-with li button')].filter(b => { const r = b.getBoundingClientRect(), n = b.querySelector('.lw-n'), lines = Math.round(n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).lineHeight));
        return [n, b.querySelector('small')].some(e => { const q = e.getBoundingClientRect(); return q.left < r.left - 0.5 || q.right > r.right + 0.5 || q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5 || q.width < 4; }) || lines > n.textContent.trim().split(/[\s-]+/).length; }).map(b => b.textContent));
      const want = rowsOf('stegosaurus'), first = await list(), more = sp(await p.locator('.lf-card .lf-more').innerText().catch(() => ''));
      await p.locator('.lf-card .lf-more button').click(); await p.waitForTimeout(150); const whole = await list(), unfit = await rowsFit(), note = sp(await p.locator('.lf-card .lf-withnote').innerText());
      ok(dev + ': a card lists who the animal was found alongside as the data has it, most shared digs first: six, then “Show all”; every row’s words inside its own button, no name broken inside a word; the small print says the count is at least, and that it shows a shared place and age, not that they met',
        want.length > 6 && JSON.stringify(first) === JSON.stringify(want.slice(0, 6)) && more === 'Show all ' + want.length && JSON.stringify(whole) === JSON.stringify(want) && want[0].n === 'Allosaurus' && /^in \d+ digs$/.test(want[0].word)
        && /Paleobiology Database/.test(note) && /at least/.test(note) && /not that they met/.test(note) && !unfit.length, JSON.stringify({ first, more, n: whole.length, unfit, note: note.slice(0, 120) }));
      // --- what it ate, and what ate it ---
      const meals = () => p.evaluate(() => [...document.querySelectorAll('.lf-card .lf-meals')].map(d => ({ where: d.querySelector('.lm-where').textContent, lines: [...d.querySelectorAll(':scope > ul > li')].map(li => ({ cls: li.className, text: li.textContent })), nopaper: !!d.querySelector('.lm-nopaper') })));
      const gotM = await meals(), wantM = mealsOf('stegosaurus'), key = sp(await p.locator('.lf-card .lm-key').innerText().catch(() => ''));
      ok(dev + ': the card says what the animal ate and what ate it, line for line as its food web has it, each line “Evidence found” or “Likely”, with the key that says what each means',
        wantM.length === 1 && wantM[0].lines.length >= 2 && JSON.stringify(gotM) === JSON.stringify(wantM) && /Evidence found: the meal left a trace/.test(key) && /Likely: worked out from teeth, size and who lived beside it/.test(key), JSON.stringify({ gotM, wantM, key }).slice(0, 900));
      // --- how the ground has moved: each site's latitude then, and the two sites the plates have moved most, from the plate model itself ---
      const movedWant = (x, t, here) => p.evaluate(([x, t, here]) => { const W = window.WorldMap, R = Math.PI / 180, km = (a, b) => { const h = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); };
        const then = x.s.map(s => { const ll = W.locate(W.attach(s[0], s[1], x.t[0]), t); return ll ? [ll[1], ll[0]] : null; }), rk = k => k >= 1000 ? Math.round(k / 100) * 100 : Math.round(k / 50) * 50;
        let far = null, most = 0; for (let i = 0; i < x.s.length; i++) for (let j = i + 1; j < x.s.length; j++) { if (!then[i] || !then[j]) continue; const now = km(x.s[i], x.s[j]), was = km(then[i], then[j]), ch = Math.abs(now - was); if (ch >= Math.max(300, 0.15 * now) && ch > most) { most = ch; far = { i, j, now, was }; } }
        const lat = v => { const a = Math.round(Math.abs(v)); return a < 1 ? 'on the equator' : 'about ' + a + '°' + (v >= 0 ? 'N' : 'S'); };
        const lines = then.map((q, i) => q && Math.abs(q[0] - x.s[i][0]) >= 2 ? (here ? 'at this moment ' : 'in its time ') + lat(q[0]) : null);
        const say = far && rk(far.now) !== rk(far.was) ? x.s[far.i][2] + ' and ' + x.s[far.j][2] + ' are about ' + rk(far.now).toLocaleString('en') + ' km apart today. At this moment they lay about ' + rk(far.was).toLocaleString('en') + ' km apart: the plates have carried them ' + (far.was < far.now ? 'apart' : 'closer together') + ' since.' : null;
        return { lines, say, far }; }, [x, t, here]);
      const movedGot = () => p.evaluate(() => ({ lines: [...document.querySelectorAll('.lf-card .lf-sites li')].map(li => { const e = li.querySelector('.lf-then'); return e ? e.textContent : null; }), say: (document.querySelector('.lf-card .lf-moved') || { textContent: '' }).textContent }));
      const S = byId.get('stegosaurus'), mW = await movedWant({ s: S.s, t: S.t }, 150, true), mG = await movedGot();
      ok(dev + ': under an animal’s sites the card says where each lay at this moment and how far apart the plates have carried two of them, as the plate model gives it (Stegosaurus: Colorado and Portugal, thousands of km nearer then); it says this is the plate model’s answer',
        !!mW.say && JSON.stringify(mG.lines) === JSON.stringify(mW.lines) && mW.lines.filter(Boolean).length >= 2 && sp(mG.say).startsWith(mW.say) && /Where a site lay then is the plate model’s answer\./.test(mG.say) && mW.far.now - mW.far.was > 1000
        && /Portugal/.test(mW.say) && /carried them apart/.test(mW.say), JSON.stringify({ mW, mG }).slice(0, 900));
      // --- the “?” beside it says how it is known ---
      await p.locator('.lf-card h3:has-text("Found alongside") .g3-q').click(); await p.waitForTimeout(250);
      const howT = sp(await p.locator('.g3-how').innerText().catch(() => '')); await p.locator('.g3-how .x').click(); await p.waitForTimeout(200);
      ok(dev + ': the “?” beside “Found alongside” opens “Animals together”: the two ways of being found together, that neither says they met, evidence found against likely, and the plate model behind where a site lay',
        /Animals together/.test(howT) && /Neither says the two animals met/.test(howT) && /Evidence found/i.test(howT) && /likely/i.test(howT) && /Merdith/.test(howT) && /Paleobiology Database/.test(howT), howT.slice(0, 400));
      // --- a row opens that animal's card, and Back returns ---
      await p.locator('.lf-card .lf-with li button').first().click(); await p.waitForTimeout(400);
      const h1 = sp(await p.locator('.lf-card h2').first().innerText()), list2 = await list(); await p.locator('.lf-card .lf-back').click(); await p.waitForTimeout(300); const h2 = sp(await p.locator('.lf-card h2').first().innerText());
      ok(dev + ': a tap on a companion opens its card, which lists this animal in turn; Back returns', /Allosaurus/.test(h1) && list2.some(r => r.n === 'Stegosaurus') && /Stegosaurus/.test(h2), JSON.stringify({ h1, h2, list2: list2.slice(0, 3) }));
      // --- the whole food web: a picture, and the same in words ---
      await p.locator('.lf-card .lf-meals .lf-webgo button').click(); await p.waitForSelector('.lf-webv .wb', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(300);
      const webNow = () => p.evaluate(() => { const v = document.querySelector('.lf-webv'); if (!v) return null; const box = v.querySelector('.wb').getBoundingClientRect(), R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
        const discs = [...v.querySelectorAll('.wb-node')].map(e => ({ n: e.getAttribute('aria-label'), on: e.getAttribute('aria-pressed') === 'true', r: R(e), hit: (() => { const s = getComputedStyle(e, '::before'), r = e.getBoundingClientRect(); return Math.min(r.width - parseFloat(s.left) - parseFloat(s.right), r.height - parseFloat(s.top) - parseFloat(s.bottom)); })() }));
        const names = [...v.querySelectorAll('.wb-name i')].map(e => ({ n: e.textContent, r: R(e), px: parseFloat(getComputedStyle(e).fontSize) })), levels = [...v.querySelectorAll('.wb-level')].map(e => ({ n: e.textContent, r: R(e) }));
        const small = [...v.querySelectorAll('*')].filter(e => !e.closest('.g3-q') && !e.closest('svg') && [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.className + ':' + e.textContent.trim().slice(0, 20));
        return { title: v.querySelector('h2').textContent, sub: v.querySelector('.lf-sub').textContent, box: [box.left, box.top, box.right, box.bottom], discs, names, levels, small,
          lines: v.querySelectorAll('.wb svg > path').length, found: v.querySelectorAll('.wb svg > path.found').length, lit: v.querySelectorAll('.wb svg > path.on').length,
          tiers: [...v.querySelectorAll('.wl-tier')].map(s => ({ h: s.querySelector('h3').textContent, rows: [...s.querySelectorAll('.wl > li')].map(li => ({ n: li.querySelector('.wl-n').textContent, lines: [...li.querySelectorAll('.lf-meals li')].map(m => ({ cls: m.className, text: m.textContent })) })) })),
          papers: [...v.querySelectorAll('.lf-refs li a')].map(a => a.getAttribute('href').replace('https://doi.org/', '')), nopaper: !!v.querySelector('.lm-nopaper'), go: (v.querySelector('.lf-webgo') || { textContent: '' }).textContent,
          key: (v.querySelector('.wb-key') || { textContent: '' }).textContent, nav: [...v.querySelectorAll('.wb-nav button')].map(b => b.textContent), say: (v.querySelector('.wb-say') || { textContent: '' }).textContent }; });
      const TIERS = ['Makes its own food', 'Plant-eaters and filter-feeders', 'Hunters', 'Top hunters'], tierName = (w, t) => t === 1 && w.to >= 600 ? 'Lives off them' : t === 0 && w.nodes.some(n => n.tier === 0 && /\b(dead|dissolved)\b/i.test(n.n)) ? 'Where the food starts' : TIERS[t], hit = (a, b, m) => a[0] < b[2] - m && b[0] < a[2] - m && a[1] < b[3] - m && b[1] < a[3] - m;
      // what is wrong with a web as drawn (nothing, when right): its discs, lines, names, words and papers against the data, and the picture's own geometry
      const faults = (w, g) => { const f = []; if (!g) return ['not open'];
        if (sp(g.title).replace(/\?$/, '') !== 'Who ate whom: ' + w.title) f.push('title ' + g.title); if (sp(g.sub) !== w.period + ' · ' + w.where) f.push('sub ' + g.sub);
        if (JSON.stringify(g.discs.map(d => d.n).sort()) !== JSON.stringify(w.nodes.map(n => n.n).sort())) f.push('discs'); if (JSON.stringify(g.names.map(d => d.n).sort()) !== JSON.stringify(w.nodes.map(n => n.n).sort())) f.push('names');
        if (g.lines !== w.links.length || g.found !== w.links.filter(l => l[2]).length) f.push('lines ' + g.lines + '/' + g.found);
        const wantT = [3, 2, 1, 0].map(t => ({ h: tierName(w, t), rows: w.nodes.filter(n => n.tier === t).map(n => ({ n: n.n, lines: [...w.links.filter(l => l[1] === n.k), ...w.links.filter(l => l[0] === n.k)].map(l => lineOf(w, l, n.k)) })) })).filter(t => t.rows.length);
        if (JSON.stringify(g.tiers) !== JSON.stringify(wantT)) f.push('the words differ from the data'); if (JSON.stringify(g.levels.map(l => l.n)) !== JSON.stringify(wantT.map(t => t.h))) f.push('levels');
        if (JSON.stringify(g.papers) !== JSON.stringify(w.papers.map(r => r.d)) || g.nopaper !== !w.papers.length) f.push('papers'); if (!new RegExp('\\(' + w.links.filter(l => l[2]).length + ' of ' + w.links.length + '\\)').test(g.key)) f.push('key ' + g.key.slice(0, 60));
        for (const d of g.discs) { if (d.r[0] < g.box[0] - 1 || d.r[2] > g.box[2] + 1 || d.r[1] < g.box[1] - 1 || d.r[3] > g.box[3] + 1) f.push(d.n + ': its disc leaves the picture'); if (mob && d.hit < 43.5) f.push(d.n + ': a ' + d.hit.toFixed(0) + ' px target'); }
        for (const d of g.names) { if (d.r[0] < g.box[0] - 1 || d.r[2] > g.box[2] + 1 || d.r[1] < g.box[1] - 1) f.push(d.n + ': its name leaves the picture'); if (d.px < 12) f.push(d.n + ': ' + d.px + ' px'); }
        for (let i = 0; i < g.discs.length; i++) for (let j = i + 1; j < g.discs.length; j++) if (hit(g.discs[i].r, g.discs[j].r, 1)) f.push(g.discs[i].n + ' on ' + g.discs[j].n);
        for (let i = 0; i < g.names.length; i++) for (let j = i + 1; j < g.names.length; j++) if (hit(g.names[i].r, g.names[j].r, 1)) f.push('the name ' + g.names[i].n + ' on ' + g.names[j].n);
        for (const d of g.names) { for (const o of g.discs) if (o.n !== d.n && hit(d.r, o.r, 2)) f.push('the name ' + d.n + ' on the disc of ' + o.n); for (const l of g.levels) if (hit(d.r, l.r, 1)) f.push('the name ' + d.n + ' on the level’s name ' + l.n); }
        if (g.small.length) f.push('small type: ' + g.small.slice(0, 3).join(' | ')); return f; };
      const WJ = WEBS.find(w => w.id === 'jurassic'), gJ = await webNow(), fJ = faults(WJ, gJ), steg = gJ && gJ.discs.find(d => d.n === 'Stegosaurus'), kS = WJ.nodes.find(n => n.id === 'stegosaurus').k, mine = WJ.links.filter(l => l[0] === kS || l[1] === kS).length;
      ok(dev + ': “The whole food web” opens the Morrison web as a picture: a named disc for each living thing, a line for each link (solid where evidence was found, dashed where it is worked out), the levels named, the animal it was opened from picked out with its own lines lit; then the same in words, and its verified papers',
        !fJ.length && !!steg && steg.on && gJ.lit === mine && mine > 0 && gJ.papers.length > 0 && /Stegosaurus/.test(gJ.say) && /Solid line: evidence found/.test(gJ.key) && /Dashed line: likely/.test(gJ.key) && /from a meal to its eater/.test(gJ.key), JSON.stringify({ fJ, lit: gJ && gJ.lit, mine, say: gJ && gJ.say }).slice(0, 900));
      // a tap on another disc picks it out instead; a second tap lets go
      await p.locator('.lf-webv .wb-node[aria-label="Allosaurus"]').click(); await p.waitForTimeout(150); const g2 = await webNow(), kA = WJ.nodes.find(n => n.id === 'allosaurus').k;
      await p.locator('.lf-webv .wb-node[aria-label="Allosaurus"]').click(); await p.waitForTimeout(150); const g3 = await webNow();
      ok(dev + ': a tap on a disc picks that animal out (its lines lit, its name said, a way to its card); a second tap lets go',
        g2.discs.filter(d => d.on).map(d => d.n).join() === 'Allosaurus' && g2.lit === WJ.links.filter(l => l[0] === kA || l[1] === kA).length && /Allosaurus/.test(g2.say) && /open its card/.test(g2.say) && !g3.discs.some(d => d.on) && g3.lit === 0 && /Tap a disc/.test(g3.say), JSON.stringify({ on: g2.discs.filter(d => d.on).map(d => d.n), lit: g2.lit, say: g2.say, say3: g3.say }));
      // every food web, walked with the older and newer links: each as its data has it, nothing off the picture, no disc or name on another
      { const bad = []; let seen = 0, guard = 0;
        while (guard++ < 30) { const older = p.locator('.lf-webv .wb-nav button', { hasText: '←' }); if (!await older.count()) break; await older.click(); await p.waitForTimeout(120); }
        for (let i = 0; i < WEBS.length; i++) { const g = await webNow(), f = faults(WEBS[i], g); seen++; if (f.length) bad.push(WEBS[i].id + ': ' + f.slice(0, 3).join('; '));
          if (i < WEBS.length - 1) { const nx = p.locator('.lf-webv .wb-nav button', { hasText: '→' }); if (!await nx.count()) { bad.push(WEBS[i].id + ': no way on'); break; } await nx.click(); await p.waitForTimeout(120); } }
        const end = await webNow();
        ok(dev + ': all ' + WEBS.length + ' food webs, walked from the oldest to today by their own links: each drawn and worded as its data has it, with its papers; before there were animals the second level is “Lives off them”, never plant-eaters; no disc or name leaves the picture or lies on another; no type under 12 px' + (mob ? '; every disc a 44 px target' : ''),
          seen === WEBS.length && !bad.length && end && end.nav.length === 1 && /←/.test(end.nav[0]) && tierName(WEBS.find(w => w.id === 'tonian'), 1) === 'Lives off them' && tierName(WEBS.find(w => w.id === 'tonian'), 0) === 'Where the food starts'
          && tierName(WEBS.find(w => w.id === 'jurassic'), 1) === TIERS[1] && tierName(WEBS.find(w => w.id === 'jurassic'), 0) === TIERS[0], JSON.stringify(bad.slice(0, 6))); }
      // --- “Take the globe to its time” (the walk ended at today's web, far from 150 million years ago) ---
      { const WH = WEBS[WEBS.length - 1], g = await webNow(); await p.locator('.lf-webv .lf-webgo button').first().click();
        const went = await p.waitForFunction(t => Math.abs(window.__globe3d.t() - t) < 1e-6 && window.__globe3d.ready(), WH.at, { timeout: 120000 }).then(() => true, () => false), after = await webNow();
        ok(dev + ': a food web of another time offers “Take the globe to its time”; the globe goes there, the web stays open and the offer is gone', /Take the globe to its time/.test(g.go) && went && !!after && !/Take the globe to its time/.test(after.go) && sp(after.title).includes(WH.title), JSON.stringify({ go: g.go, went, at: WH.at, t: await p.evaluate(() => window.__globe3d.t()) })); }
      // --- a shared link carries the open web; “Take me to…” finds one ---
      if (!mob) { await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin }); await p.evaluate(() => navigator.clipboard.writeText('')); await p.locator('.g3-share').click(); await p.waitForTimeout(300);
        const link = await p.evaluate(() => navigator.clipboard.readText()); ok(dev + ': a shared link carries the open food web', new RegExp('open=web:' + WEBS[WEBS.length - 1].id + '\\b').test(link), link); }
      await p.locator('.lf-webv .x').click(); await p.waitForTimeout(200);
      await p.locator('.g3-findbtn:visible').first().click(); await p.fill('.g3-find input', 'who ate hell'); await p.waitForTimeout(300);
      const found = (await p.locator('.g3-find-it').allInnerTexts()).map(sp), WK = WEBS.find(w => w.id === 'cretaceous'); await p.keyboard.press('Enter');
      const wentK = await p.waitForFunction(([a, z]) => window.__globe3d.ready() && window.__globe3d.t() <= a && window.__globe3d.t() >= z && !!document.querySelector('.lf-webv'), [WK.from, WK.to], { timeout: 120000 }).then(() => true, () => false), gK = await webNow();
      ok(dev + ': “Take me to…” finds a food web by its words (“who ate hell” → Hell Creek), goes to its time and opens it', found.length > 0 && /Who ate whom: Hell Creek/.test(found[0]) && wentK && !faults(WK, gK).length, JSON.stringify({ found: found.slice(0, 3), wentK, f: gK && faults(WK, gK).slice(0, 3) }));
      // --- a web opened by a link alone (no card before it) ---
      await p.evaluate(h => { location.hash = h; }, '#/globe3d/280?open=life:mesosaurus');
      const meso = await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 280 && /Mesosaurus/.test((document.querySelector('.lf-card h2') || { textContent: '' }).textContent), null, { timeout: 120000 }).then(() => true, () => false) && await loaded('mesosaurus');
      await p.waitForTimeout(300);
      // --- a card with no companions and no food web says nothing of them; its sites still tell how the world moved (Wegener's own evidence) ---
      { const M = byId.get('mesosaurus'), heads = await p.evaluate(() => [...document.querySelectorAll('.lf-card h3')].map(h => h.textContent)), w = meso ? await movedWant({ s: M.s, t: M.t }, 280, true) : null, g = await movedGot();
        ok(dev + ': a card with no companion and no food web has neither heading; Mesosaurus’s two sites, in Brazil and Namibia, are thousands of km apart today and were far nearer at its moment, as the plate model gives it',
          meso && !(TG.with.mesosaurus || []).length && !mealsOf('mesosaurus').length && !heads.some(h => /Found alongside|What it ate/.test(h)) && !!w && !!w.say && sp(g.say).startsWith(w.say) && w.far.now > 5000 && w.far.was < w.far.now / 2 && /carried them apart/.test(w.say), JSON.stringify({ heads, w, say: g.say }).slice(0, 700)); }
      // --- nothing is said of moving ground for an animal of the last half million years ---
      { const Y = LIFE.find(x => x.t[0] < 0.4 && x.s && x.s.length > 1 && x.t[1] === 0); await p.evaluate(h => { location.hash = h; }, '#/globe3d/0?open=life:' + Y.id);
        const there = await p.waitForFunction(n => window.__globe3d.ready() && window.__globe3d.t() === 0 && (document.querySelector('.lf-card h2') || { textContent: '' }).textContent.includes(n), Y.n, { timeout: 120000 }).then(() => true, () => false); await p.waitForTimeout(300);
        const g = await movedGot(), T = await p.evaluate(i => window.__globe3d.together(i), Y.id);
        ok(dev + ': for an animal of today (' + Y.n + ') the card says nothing of where its sites lay: the plates have not carried them far enough to tell', there && !g.say && !g.lines.some(Boolean) && T && T.moved === null && T.words === null, JSON.stringify({ there, g, T: T && { moved: T.moved, words: T.words } })); }
      ok(dev + ': animals together: no page errors', !errs.length, errs.slice(0, 3).join(' / '));
      await ctx.close(); }
    // the eyeroll test reads every sentence the food webs and the card's templates make, each web at its own time (tools/eyeroll.mjs read())
    { const { read } = await import(require('url').pathToFileURL(path.join(REPO, 'tools', 'eyeroll.mjs')).href), list = [];
      for (const w of WEBS) { list.push({ where: w.id + ' note', text: w.title + '. ' + w.where + '. ' + w.note, t: w.at });
        for (const l of w.links) { const a = w.nodes.find(n => n.k === l[0]), z = w.nodes.find(n => n.k === l[1]); list.push({ where: w.id + ' ' + a.n + ' → ' + z.n, text: lineOf(w, l, z.k).text + ' ' + lineOf(w, l, a.k).text, t: w.at }); } }
      const hits = read(list), trap = read([{ where: 'x', text: 'Ate ferns. Likely: this was before the dinosaurs died out.' }, { where: 'x', text: 'Ate grass. Likely.', t: 150 }, { where: 'x', text: 'Ate ferns & horsetails. Likely.', t: 150 }]);
      ok('animals together: the eyeroll test reads every food web’s words and every “Ate … / Eaten by …” line the card can make: each web at its own moment: no classic mistake and nothing before its time (and it does catch each put in its way)', list.length === WEBS.length + WEBS.reduce((n, w) => n + w.links.length, 0) && !hits.length && trap.length === 2, JSON.stringify({ n: list.length, hits: hits.slice(0, 3), trap: trap.length })); }
  }
  // A SITE STANDS FOR AN ANIMAL ONLY WITHIN THE AGE OF ITS OWN ROCKS, where that age is known (23 Dec 2026: at 66.5 million years Struthiomimus stood
  // in from Dinosaur Provincial Park, whose rocks are some ten million years older, and at 450 a sea scorpion came from Silurian rock).
  if (run('site-age')) { const LIFE = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'life.json'), 'utf8')), REFS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'source', 'refs.json'), 'utf8'));
    const aged = LIFE.flatMap(x => (x.s || []).filter(s => s[3]).map(s => [x, s]));
    ok('site ages: every age given to a fossil site is in order, meets its animal’s own time and rests on a verified paper; Struthiomimus and the sea scorpion carry one, and no Ordovician card stands at the Silurian Bertie, Lesmahagow or Saaremaa',
      aged.every(([x, s]) => s[3][0] > s[3][1] && s[3][0] >= x.t[1] && s[3][1] <= x.t[0] && REFS[s[3][2]]) && ['struthiomimus', 'eurypterid-sea-scorpion'].every(id => aged.some(([x]) => x.id === id))
        && !LIFE.some(x => x.t[1] >= 443 && (x.s || []).some(s => /Bertie|Lesmahagow|Saaremaa/.test(s[2]))), JSON.stringify(aged.map(([x, s]) => [x.id, s[2], s[3]])));
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })).newPage(), got = {};
    const at = async (t, la, lo, id) => { await p.goto(url + '#/globe3d/' + t); await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t && window.__globe3d.marks().life != null, t, { timeout: 240000 });
      await p.evaluate(([la, lo, t]) => { const W = window.WorldMap, ll = W.locate(W.attach(la, lo, t), t), g = window.__globe3d; g.view(ll[1], ll[0], g.fitDist()); g.placeAt(ll[1], ll[0]); }, [la, lo, t]);
      await p.waitForFunction(() => { const P = window.__globe3d.place(); return !!P && P.loaded && !!P.cast; }, null, { timeout: 120000 }); return p.evaluate(id => { return window.__globe3d.place().cast.rows.find(r => r.id === id) || null; }, id).then(r => r ? LIFE.find(x => x.id === id).s[r.si][2] + ', ' + Math.round(r.km) + ' km' : null); };
    for (const [k, t, la, lo, id] of [['s66', 66.5, 50.76, -111.5, 'struthiomimus'], ['s75', 75, 50.76, -111.5, 'struthiomimus'], ['e450', 450, 42.9, -78.9, 'eurypterid-sea-scorpion'], ['e462', 462, 43.3, -91.8, 'eurypterid-sea-scorpion']]) got[k] = await at(t, la, lo, id).catch(e => 'failed: ' + e.message.slice(0, 80));
    ok('site ages: at 66.5 million years Struthiomimus does not stand in from Dinosaur Provincial Park, and at 75 it does; at 450 the sea scorpion does not stand in from younger rock, and at 462 it stands at Winneshiek in Iowa',
      got.s66 === null && /^Dinosaur Provincial Park/.test(got.s75 || '') && got.e450 === null && /^Winneshiek/.test(got.e462 || ''), JSON.stringify(got));
    await p.goto(url + '#/globe3d/66?open=life:struthiomimus'); await p.waitForSelector('.lf-card .lf-sites', { timeout: 240000 }); const card = await p.evaluate(() => { const l = document.querySelector('.lf-card .lf-sites li'); return { text: l.textContent, who: !!l.querySelector('.lf-who') }; });
    ok('site ages: the card says how old the rocks of such a site are, and does not offer “Who else lived here?” at another time', /in rocks 76\.5 to 74\.4 million years old/.test(card.text) && !card.who, JSON.stringify(card));
    await p.context().close(); }
  // A PLACE, TOLD WHOLE (GlobePlace.tsx, scripts/realm-of.mjs; Evan, 21 Dec 2026, of a write-up of one place and time that he pasted: “this
  // cohesion is what we want” · “A complete thought”): a tap on the globe says the place as one thought — the land and the weather, what the
  // rocks here hold, which fossil sites stand in where they hold nothing, the whole cast of the moment grouped by how each lived, and what
  // joins them. Every animal, distance, group and sentence on the card is worked out again here, from the data and the engine alone: at Hell
  // Creek on both devices, and at a gap in the rocks, a coast the maps draw as sea, a sea and a moment before 540 million years ago.
  if (run('place')) { const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')), LIFE = J('life.json'), TG = J('together.json'), WEBS = J('foodwebs.json'), byId = new Map(LIFE.map(x => [x.id, x]));
    const REPO = path.join(__dirname, '..', '..'), REACH = [500, 1000, 2000, 4000], MIN = 4, FEW = 3, SPOT = 60, said = [];
    const alive = (x, t) => { const pad = Math.max(0.00005, t * 0.02); return t <= x.t[0] + pad && t >= x.t[1] - pad; };
    const fam = x => !!x.hom || x.g === 'hominin', hunts = x => x.d === 'pred' || x.d === 'carn', dryW = x => x.w === 'l' || x.w === 'f';
    const groupOf = (x, land) => land ? (x.w === 's' ? 'In the sea nearby' : x.w === 'a' ? 'In the air' : x.w === 'f' ? 'In and by the water' : x.g === 'plant' ? 'Growing there' : fam(x) ? 'The human family' : hunts(x) ? 'Meat-eaters' : x.d === 'herb' ? 'Plant-eaters' : 'Others on land')
      : x.w === 's' ? (hunts(x) ? 'Meat-eaters of the sea' : 'Others in the sea') : x.w === 'a' ? 'In the air' : 'On the land nearby';
    const ORDER = ['The human family', 'Meat-eaters', 'Plant-eaters', 'Others on land', 'In and by the water', 'In the air', 'Growing there', 'In the sea nearby'], ORDER_SEA = ['Meat-eaters of the sea', 'Others in the sea', 'In the air', 'On the land nearby'];
    const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], kmW = km => 'about ' + (km < 1000 ? Math.max(50, Math.round(km / 50) * 50) : Math.round(km / 100) * 100).toLocaleString('en') + ' km';
    const sizeW = L => L >= 1 ? +L.toFixed(2) + ' m' : L >= 0.01 ? +(L * 100).toFixed(1) + ' cm' : +(L * 1000).toFixed(2) + ' mm';
    const sizeOf = x => { const L = x.len || 0; if (!(L > 0)) return ''; const q = x.lq || '', k = x.lk, dim = k === 't' ? ' tall' : k === 's' ? ' at the shoulder' : k === 'a' ? ' across' : k === 'w' ? ' wingspan' : k === 'sh' ? ' shell' : ' long';
      return (q.includes('p') ? 'perhaps ' : '') + (q.includes('n') ? 'under ' : q.includes('u') && !q.includes('o') ? 'up to ' : '') + sizeW(L) + dim + (q.includes('o') ? ' or more' : ''); };
    const how = (w, l) => l[2] ? (w.id === 'holocene' ? 'Seen' : 'Evidence found') : 'Likely';
    // (in the page) every animal of the moment with a site the plates can carry there, and how far its nearest lay from the place: the engine alone
    const nearIn = (p, P) => p.evaluate(([la, lo, t, L]) => { const W = window.WorldMap, R = Math.PI / 180, out = [];
      const km = (a, b) => { const h = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
      for (const [id, t0, sites] of L) { let best = null; sites.forEach((s, i) => { if (s[3] && !(t <= s[3][0] && t >= s[3][1])) return; const ll = W.locate(W.attach(s[0], s[1], t0), t); if (!ll) return; const d = km([la, lo], [ll[1], ll[0]]); if (!best || d < best.km) best = { id, si: i, km: d }; }); if (best) out.push(best); }
      return out.sort((a, b) => a.km - b.km); }, [P.lat, P.lon, P.t, LIFE.filter(x => alive(x, P.t)).map(x => [x.id, x.t[0], x.s])]);
    const domOf = p => p.evaluate(() => { const c = document.querySelector('.g3-place'); if (!c) return null; const tx = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '', h = c.querySelector('.pl-story > .pl-h');
      const texts = [...c.querySelectorAll('.pl-story *:not(.g3-q)')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length);
      let broken = 0; for (const e of c.querySelectorAll('.pc-n')) { const t = e.firstChild; if (!t || t.nodeType !== 3) continue; const re = /\S+/g; let m; while ((m = re.exec(t.textContent))) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); if (r.getClientRects().length > 1) broken++; } }
      return { h2: tx(c.querySelector('h2')), back: tx(c.querySelector(':scope > .lf-back')), lead: tx(c.querySelector('.g3-lead')), weather: tx(c.querySelector('.pl-weather')), record: tx(c.querySelector('.pl-record')),
        title: h && h.firstChild ? h.firstChild.textContent.trim() : '', q: !!(h && h.querySelector('.g3-q')),
        groups: [...c.querySelectorAll('.pl-group')].map(g => ({ title: tx(g.querySelector('h4')), rows: [...g.querySelectorAll('.pl-cast button')].map(b => ({ n: tx(b.querySelector('.pc-n')), at: tx(b.querySelector('.pc-at')), h: b.getBoundingClientRect().height })) })),
        all: tx(c.querySelector('.pl-all')), ties: [...c.querySelectorAll('.pl-ties li')].map(li => ({ cls: li.className, text: tx(li) })), web: !!c.querySelector('.lf-webgo'), note: tx(c.querySelector('.pl-note')),
        meas: tx(c.querySelector('.pl-meas')), dl: !!c.querySelector('dl'), fossils: (() => { const dt = [...c.querySelectorAll('dt')].find(d => /^Fossils/.test(d.textContent)); return dt ? tx(dt.nextElementSibling) : ''; })(),
        small: texts.reduce((a, e) => Math.min(a, parseFloat(getComputedStyle(e).fontSize)), 99), broken, order: (() => { const a = c.querySelector('.g3-lead, p'), st = c.querySelector('.pl-story'), d = c.querySelector('dl'); return !!a && !!st && (!d || (a.compareDocumentPosition(st) & 4) > 0 && (st.compareDocumentPosition(d) & 4) > 0); })() }; });
    // one place: the card against the data. Returns what went wrong, as words (none: all of it held)
    const judge = async (p, tag) => { const P = await p.evaluate(() => window.__globe3d.place()), D = await domOf(p), bad = []; if (!P || !D || !P.cast) return { bad: ['no card, or no cast'], P, D };
      const near = await nearIn(p, P), t = P.t, rows = P.cast.rows, want = byId, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      // the reach is the smallest that holds MIN, and the cast is every animal of the moment within it, with its distance
      let reach = REACH[REACH.length - 1]; for (const R of REACH) if (near.filter(r => r.km <= R).length >= MIN) { reach = R; break; }
      if (P.cast.reach !== reach) bad.push('reach ' + P.cast.reach + ', not ' + reach); if (P.cast.of !== near.length) bad.push('of ' + P.cast.of + ', not ' + near.length);
      const inn = new Set(rows.map(r => r.id)); for (const r of near) { if (r.km <= reach - 1 && !inn.has(r.id)) bad.push(r.id + ' is within the reach but not in the cast'); if (r.km > reach + 1 && inn.has(r.id)) bad.push(r.id + ' is in the cast from beyond the reach'); }
      for (const r of rows) { const x = want.get(r.id), n = near.find(q => q.id === r.id); if (!x || !alive(x, t)) bad.push(r.id + ' is not alive at this moment'); if (!n || Math.abs(n.km - r.km) > 1.5 || n.si !== r.si) bad.push(r.id + ': its distance or site differs (' + Math.round(r.km) + ' against ' + (n && Math.round(n.km)) + ')'); }
      // told as land or as sea: as the maps have it, unless the fossils right here say otherwise
      const here = rows.filter(r => r.km < SPOT).map(r => want.get(r.id)), told = P.land || here.filter(dryW).length > here.filter(x => x.w === 's').length; if (P.told !== told) bad.push('told as ' + (P.told ? 'land' : 'sea'));
      // the groups: each animal in the one its card's diet and realm give, the groups in their order, the biggest first
      const flat = P.groups.flatMap(g => g.rows.map(r => ({ ...r, group: g.title }))); if (flat.length !== rows.length || new Set(flat.map(r => r.id)).size !== rows.length) bad.push('the groups do not hold each animal once');
      for (const r of flat) { const x = want.get(r.id); if (groupOf(x, told) !== r.group) bad.push(x.n + ' is under “' + r.group + '”, not “' + groupOf(x, told) + '”');
        const where = r.km < SPOT ? 'here' : kmW(r.km) + ' to the ' + DIRS[r.dir] + (r.sea ? ', across the sea' : ''); if (r.where !== where) bad.push(x.n + ': “' + r.where + '”, not “' + where + '”'); if (r.size !== sizeOf(x)) bad.push(x.n + ': size “' + r.size + '”');
        if (r.site !== x.s[r.si][2].split(' — ')[0]) bad.push(x.n + ': site “' + r.site + '”'); if (r.sea && !(P.land && dryW(x) && r.km >= 300)) bad.push(x.n + ': “across the sea” where it cannot be said'); }
      if (!eq(P.groups.map(g => g.title), (P.told ? ORDER : ORDER_SEA).filter(o => P.groups.some(g => g.title === o)))) bad.push('the groups are out of order: ' + P.groups.map(g => g.title).join(', '));
      for (const g of P.groups) for (let i = 1; i < g.rows.length; i++) if ((g.rows[i].len || 0) > (g.rows[i - 1].len || 0)) bad.push(g.title + ': not biggest first');
      // the heading says only as much as the nearest site allows
      const k0 = rows.length ? rows[0].km : 1e9, title = !rows.length ? '' : k0 <= 150 ? (reach <= 500 ? 'Who lived here' : reach <= 1000 ? 'Who lived here and nearby' : 'Who lived here, and the nearest others') : reach <= 1000 ? 'Who lived nearby' : 'The nearest known life';
      if (P.title !== title) bad.push('heading “' + P.title + '”, not “' + title + '”');
      // on the screen: the same heading, groups and rows (three a group until “Show all”), the same sentences, in the order of a thought
      if (rows.length) { if (D.title !== title || !D.q) bad.push('the card’s heading is “' + D.title + '”' + (D.q ? '' : ', with no “?”'));
        if (!eq(D.groups.map(g => g.title), P.groups.map(g => g.title))) bad.push('the card’s groups differ');
        P.groups.forEach((g, i) => { const d = D.groups[i]; if (!d) return; const w = g.rows.slice(0, FEW).map(r => ({ n: r.n, at: (r.size ? r.size + ' · ' : '') + r.site + ' · ' + r.where }));
          if (!eq(d.rows.map(r => ({ n: r.n, at: r.at })), w)) bad.push(g.title + ': the card’s rows differ: ' + JSON.stringify(d.rows.map(r => r.n + ' | ' + r.at)).slice(0, 200)); });
        const hidden = P.groups.reduce((n, g) => n + Math.max(0, g.rows.length - FEW), 0); if (D.all !== (hidden ? 'Show all ' + rows.length : '')) bad.push('“' + D.all + '” for ' + hidden + ' rows not shown');
        if (!/not proof that two animals met/.test(D.note) || !/wider region, not of this spot/.test(D.note)) bad.push('the note does not say what a shared place proves'); }
      const plain = s => (s || '').replace(/\s+/g, ' ').trim(); if (D.weather !== plain(P.weather)) bad.push('weather on the card: “' + D.weather + '”, not “' + plain(P.weather) + '”'); // the land as the globe draws it: one of the sketch's own kinds among the engine's land cells round the place (or high ground), said with the word for it and as a sketch; only on the maps' land, never in the last 30,000 years (other maps colour the land then) and never before 540 Ma
      { const LANDW = { rainforest: 'wet tropical forest', swamp: 'swamp forest', forest: 'forest', boreal: 'cold-climate forest', tundra: 'cold, treeless ground', grassland: 'open grassland', scrub: 'dry scrub', desert: 'desert', bare: 'bare ground', moss: 'low green growth', alpine: 'high, open ground', rock: 'bare high rock' };
        const W8 = plain(P.weather), drawn = /The globe draws the land here as/.test(W8);
        if (P.kind) { const S = await p.evaluate(({ lat, lon, t }) => { const c = window.WorldMap.globeCells(t); if (!c) return null; const r = Math.PI / 180, x = Math.cos(lat * r) * Math.cos(lon * r), y = Math.cos(lat * r) * Math.sin(lon * r), z = Math.sin(lat * r), lim = Math.cos(340 / 6371), o = {};
            for (let i = 0; i < c.n; i++) { if (!(c.E[i] >= 0) || c.P[i * 3] * x + c.P[i * 3 + 1] * y + c.P[i * 3 + 2] * z < lim) continue; const k = c.look[i] || 'bare'; o[k] = (o[k] || 0) + 1; } return o; }, { lat: P.lat, lon: P.lon, t: P.t });
          const k = P.kind.kind, some = P.rocks && P.rocks.some(n => n > 0);
          if (!P.land || P.t < 0.03 || P.t > 540 || P.cell < 0) bad.push('the land is said (“' + k + '”) where the sketch does not colour it');
          if (!S || !(S[k] || k === 'alpine' || k === 'rock')) bad.push('the land is said as “' + k + '”, which the sketch gives no land cell near: ' + JSON.stringify(S));
          if (!(P.kind.n >= 1 && P.kind.n <= P.kind.of && P.kind.of <= 49)) bad.push('the land’s count: ' + JSON.stringify(P.kind));
          // (where one kind of rock outnumbers the rest and says dry over a drawn forest, or wet over drawn desert or scrub, the card says the rocks say otherwise)
          const tot = (P.rocks || []).reduce((a, c) => a + c, 0), lead = (P.rocks || []).findIndex(c => c > tot - c), odd = some && ((lead === 1 && /^(rainforest|swamp|forest|boreal)$/.test(k)) || ((lead === 0 || lead === 2) && /^(desert|scrub)$/.test(k)));
          if (!LANDW[k] || !W8.includes('The globe draws the land here as ' + LANDW[k] + (odd ? '. ' + (P.rocks.filter(c => c > 0).length > 1 ? 'Most of those rocks say' : 'Those rocks say') + ' otherwise: the globe’s colours are a sketch of the climate, not a record.' : some ? ': a sketch from the climate of the time and those rocks, not a record.' : '. That is only a sketch, from how far the place lay from the equator and the sea: no climate rocks of this age are mapped within 600 km.'))) bad.push('the land’s sentence: “' + W8 + '”');
          if (some !== /Rocks of this age within 600 km (mostly )?say/.test(W8)) bad.push('the climate rocks’ sentence: “' + W8 + '” with ' + JSON.stringify(P.rocks));
          // the rocks' own sentence, worked out again from the counts: each kind with its count, the commonest first, “mostly” only when it outnumbers the rest together
          if (some) { const RS = [['a swampy forest grew nearby', 'coal'], ['it was dry', 'salt or desert crust'], ['it was hot and wet', 'clays that form in the heat'], ['there was ice', 'rubble dropped by glaciers']];
            const ks = P.rocks.map((c, i) => [c, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]), rest = ks.slice(1).reduce((a, x) => a + x[0], 0), m = W8.match(/Rocks of this age within 600 km[^.]*\./), sent = m ? m[0] : '';
            let at = -1, order = true; for (const x of ks) { const j = sent.indexOf(RS[x[1]][0] + ' (' + RS[x[1]][1] + ', at ' + x[0].toLocaleString('en')); if (j < 0 || j < at) order = false; at = j; }
            const head = ks.length === 1 ? 'say ' : ks[0][0] > rest ? 'mostly say ' : 'say different things: ';
            if (!order || !sent.startsWith('Rocks of this age within 600 km ' + head) || RS.some((r, i) => !(P.rocks[i] > 0) && sent.includes(r[0]))) bad.push('the climate rocks’ sentence: “' + sent + '” with ' + JSON.stringify(P.rocks)); } }
        else if (drawn) bad.push('the land is said with no kind: “' + W8 + '”'); }
      const rec = plain([P.record, P.stand, P.edge].filter(Boolean).join(' ')); if (D.record !== rec) bad.push('record on the card: “' + D.record.slice(0, 80) + '”, not “' + rec.slice(0, 80) + '”');
      if (!D.order) bad.push('the story does not stand between the lead and the measurements'); if (D.dl && D.meas !== 'This ground, measured') bad.push('the measurements have no heading');
      if (D.small < 12) bad.push('type of ' + D.small + ' px'); if (D.broken) bad.push(D.broken + ' names broken inside a word');
      // what the rocks here hold is the card's own count of finds, and a gap is called a gap
      if (P.record && /dug up right here/.test(P.record)) { const m = D.fossils.match(/^([\d,]+) finds? at ([\d,]+) digs?/), r = P.record.match(/: ([\d,]+) finds? at ([\d,]+) digs?/); if (!m || !r || m[1] !== r[1] || m[2] !== r[2]) bad.push('the finds in the story are not the card’s own: ' + D.fossils); }
      if (P.record && /No fossils are listed/.test(P.record) && (!/^None found here/.test(D.fossils) || here.length)) bad.push('a gap is claimed where the card has finds, or an atlas site lies right here');
      // what joins them: each “ate” a link of the food web of the moment between two of the cast, evidence first; each “found together” the digs' own count
      const webs = WEBS.filter(w => t <= w.from && t >= w.to), ate = [], dug = [];
      for (const w of webs) for (const l of w.links) { const a = w.nodes.find(n => n.k === l[0]), z = w.nodes.find(n => n.k === l[1]); if (a && z && a.id && z.id && inn.has(a.id) && inn.has(z.id)) ate.push({ a: z.id, b: a.id, found: !!l[2], word: how(w, l), how: l[3] || '' }); }
      for (const a of inn) for (const [o, digs] of TG.with[a] || []) if (inn.has(o) && digs > 0 && a < o) dug.push({ a, b: o, digs });
      const pa = P.ties.filter(x => x.k === 'ate'), pd = P.ties.filter(x => x.k === 'dug');
      if (pa.length !== Math.min(3, ate.length) || pa.filter(x => x.found).length !== Math.min(3, ate.filter(x => x.found).length)) bad.push('“ate” lines: ' + pa.length + ' of ' + ate.length);
      for (const x of pa) if (!ate.some(q => q.a === x.a && q.b === x.b && q.found === x.found && q.word === x.word && q.how === x.how)) bad.push('an “ate” line that is in no food web of the moment: ' + x.a + ' > ' + x.b);
      const top = dug.map(q => q.digs).sort((a, b) => b - a).slice(0, 2); if (!eq(pd.map(x => x.digs), top)) bad.push('“found together” lines: ' + JSON.stringify(pd.map(x => x.digs)) + ', not ' + JSON.stringify(top));
      for (const x of pd) if (!dug.some(q => q.a === x.a && q.b === x.b && q.digs === x.digs)) bad.push('a “found together” line the digs do not hold: ' + x.a + ' + ' + x.b);
      const lines = P.ties.map(x => x.k === 'ate' ? want.get(x.a).n + ' ate ' + want.get(x.b).n + '. ' + x.word + (x.how ? ': ' + x.how : '.') : want.get(x.a).n + ' and ' + want.get(x.b).n + '. Found together: ' + (x.digs === 1 ? 'one dig lists' : x.digs.toLocaleString('en') + ' digs list') + ' both, at least.');
      if (!eq(D.ties.map(x => x.text), lines)) bad.push('the lines on the card differ: ' + JSON.stringify(D.ties.map(x => x.text)).slice(0, 200));
      if (D.ties.some((x, i) => (P.ties[i].k === 'dug') !== /\bdug\b/.test(x.cls) || (P.ties[i].found ? !/\bfound\b/.test(x.cls) : !/\blikely\b/.test(x.cls)))) bad.push('a line’s mark is not its kind');
      if (D.web !== !!P.web || (P.web && !webs.some(w => w.id === P.web))) bad.push('the way to the whole food web');
      // (every sentence, for the eyeroll test, at the place's own time)
      for (const tx of [D.lead, D.weather, D.record, D.note, ...D.groups.flatMap(g => [g.title, ...g.rows.map(r => r.n + ': ' + r.at)]), ...D.ties.map(x => x.text)]) if (tx) said.push({ where: tag, text: tx, t });
      return { bad, P, D, near, told }; };
    const sum = R => JSON.stringify({ bad: R.bad.slice(0, 5), title: R.P && R.P.title, reach: R.P && R.P.cast && R.P.cast.reach, n: R.P && R.P.cast && R.P.cast.rows.length, groups: R.P && R.P.groups.map(g => g.title + ' ' + g.rows.length) }).slice(0, 900);
    for (const [dev, vp] of [['desktop', { viewport: { width: 1400, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
      const ctx = await b.newContext({ ...vp, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      const mob = dev === 'phone', placed = () => p.waitForFunction(() => { const g = window.__globe3d, P = g && g.place && g.place(); return !!P && P.loaded && P.together && P.webs && (P.rocks !== null || P.t > 540) && !!document.querySelector('.g3-place .pl-story'); }, null, { timeout: 120000 }).then(() => true, () => false);
      const at = async t => { await p.goto(url + '#/globe3d/' + t); return p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t && window.__globe3d.marks().life != null, t, { timeout: 240000 }).then(() => true, () => false); };
      // the way in from an animal: “Who else lived here?” beside the site of its card, at Hell Creek
      // (Hell Creek is a famous place from 67 to 66 million years ago, so there it opens as its story, with the way back in sight and in reach; half a million
      // years before, the same link opens the plain place, which is judged whole below)
      await p.goto(url + '#/globe3d/66?open=life:tyrannosaurus-rex'); let told = null;
      if (await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 66 && !!document.querySelector('.lf-card .lf-sites .lf-who'), null, { timeout: 240000 }).then(() => true, () => false)) {
        await p.evaluate(() => document.querySelector('.lf-card .lf-sites .lf-who').click());
        await p.waitForFunction(() => { const c = document.querySelector('.g3-famous .ss-pic canvas'); return c && c.dataset.drawn; }, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(700);
        told = await p.evaluate(() => { const q = document.querySelector('.g3-famous .ss'), b = document.querySelector('.g3-famous .lf-back'); if (!q || !b) return null; const r = b.getBoundingClientRect(), hit = [0.1, 0.5, 0.9].every(u => b.contains(document.elementFromPoint(r.left + r.width * u, r.top + r.height / 2)));
          return { site: q.dataset.site, back: b.textContent.trim(), hit }; }); }
      ok(dev + ': “Who else lived here? →” at a famous place, in its time, opens its story, and the way back to the animal is not covered by the picture', !!told && told.site === 'hellcreek' && told.back === '← Back to Tyrannosaurus rex' && told.hit, JSON.stringify(told));
      await p.goto(url + '#/globe3d/67.5?open=life:tyrannosaurus-rex'); await p.reload();
      const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 67.5 && !!document.querySelector('.lf-card .lf-sites .lf-who'), null, { timeout: 240000 }).then(() => true, () => false);
      if (!ready) { ok(dev + ': a place, told whole: Tyrannosaurus rex’s card offers “Who else lived here?” beside its sites', false, 'not ready'); await ctx.close(); continue; }
      const who = await p.evaluate(() => { const li = [...document.querySelectorAll('.lf-card .lf-sites li')]; return { n: li.length, with: li.filter(l => l.querySelector('.lf-who')).length, first: li[0].textContent.replace(/\s+/g, ' ').trim(), words: li[0].querySelector('.lf-who').textContent.trim() }; });
      await p.evaluate(() => document.querySelector('.lf-card .lf-sites .lf-who').click()); const opened = await placed(), H = opened ? await judge(p, dev + ' Hell Creek') : { bad: ['the place did not open'] };
      const TREX = byId.get('tyrannosaurus-rex'), hc = opened ? await p.evaluate(([s, t0]) => { const W = window.WorldMap, ll = W.locate(W.attach(s[0], s[1], t0), 67.5), P = window.__globe3d.place(); return { d: Math.hypot(ll[1] - P.lat, (ll[0] - P.lon) * Math.cos(P.lat * Math.PI / 180)), lifeOpen: !!document.querySelector('.lf-card') }; }, [TREX.s[0], TREX.t[0]]) : null;
      ok(dev + ': a place, told whole: “Who else lived here? →” beside a site on an animal’s card opens the place where that site lay at the moment, with a way back to the animal',
        who.with >= 1 && /Hell Creek/.test(who.first) && who.words === 'Who else lived here? →' && opened && !!hc && hc.d < 0.05 && !hc.lifeOpen && H.D.back === '← Back to Tyrannosaurus rex' && /^This place, 68 million years ago$/.test(H.D.h2), JSON.stringify({ who, hc, back: H.D && H.D.back, h2: H.D && H.D.h2 }));
      ok(dev + ': a place, told whole: at Hell Creek the card’s cast is every animal of the moment whose nearest fossil site lay within the reach (the smallest that holds four), each under the group its card’s diet and realm give, biggest first, with its size, site and distance; the sentences and the lines of what joins them are the data’s own (worked out again from life.json, together.json, foodwebs.json and the engine); and the paragraph says what the climate rocks within 600 km say (fetched at the first tap, their layer off) and what the globe draws the land as, a forest there, as a sketch',
        opened && !H.bad.length && H.P.title === 'Who lived here' && H.P.cast.reach === 500 && ['tyrannosaurus-rex', 'triceratops', 'edmontosaurus', 'ankylosaurus'].every(id => H.P.cast.rows.some(r => r.id === id && r.km < 60))
        && H.P.groups[0].title === 'Meat-eaters' && H.P.groups[0].rows[0].id === 'tyrannosaurus-rex' && H.P.groups[1].title === 'Plant-eaters' && H.P.ties.some(x => x.k === 'ate' && x.a === 'tyrannosaurus-rex' && x.b === 'triceratops' && x.found) && /dug up right here/.test(H.P.record)
        && !!H.P.kind && Array.isArray(H.P.rocks) && /The globe draws the land here as (cold-climate forest|forest|swamp forest|wet tropical forest)[:.]/.test(H.P.weather), sum(H) + ' ' + JSON.stringify([H.P.kind, H.P.rocks, H.P.weather]));
      if (opened) {
        // “Show all” gives every row; a row opens the animal over the place, and “Back to the place” returns to the same place
        const before = H.D.groups.reduce((n, g) => n + g.rows.length, 0); await p.evaluate(() => { const a = document.querySelector('.g3-place .pl-all'); if (a) a.click(); }); await p.waitForTimeout(250);
        const D2 = await domOf(p), after = D2.groups.reduce((n, g) => n + g.rows.length, 0), minH = Math.min(...D2.groups.flatMap(g => g.rows.map(r => r.h)));
        ok(dev + ': a place, told whole: three animals a group until “Show all N” is pressed, then the whole cast; ' + (mob ? 'on a phone every row is at least 44 px tall, ' : '') + 'no name is broken inside a word and no type is under 12 px',
          before < after && after === H.P.cast.rows.length && H.D.groups.every(g => g.rows.length <= FEW) && !D2.all && !D2.broken && D2.small >= 12 && (!mob || minH >= 44), JSON.stringify({ before, after, rows: H.P.cast.rows.length, minH, broken: D2.broken, small: D2.small }));
        await p.evaluate(() => { const b = [...document.querySelectorAll('.g3-place .pl-cast button')].find(b => /^Triceratops/.test(b.querySelector('.pc-n').textContent)); if (b) b.click(); });
        const tri = await p.waitForFunction(() => { const c = document.querySelector('.lf-card'); return !!c && /Triceratops/.test(c.querySelector('h2').textContent) && !document.querySelector('.g3-place'); }, null, { timeout: 30000 }).then(() => true, () => false);
        const bk = tri ? await p.evaluate(() => { const b = document.querySelector('.lf-card .lf-back'); return b ? b.textContent.trim() : ''; }) : '';
        if (tri) await p.evaluate(() => document.querySelector('.lf-card .lf-back').click()); const again = tri && await placed(), P2 = again ? await p.evaluate(() => window.__globe3d.place()) : null;
        ok(dev + ': a place, told whole: a row of the cast opens that animal’s card, whose “← Back to the place” returns to the same place and cast',
          tri && bk === '← Back to the place' && !!P2 && P2.lat === H.P.lat && P2.lon === H.P.lon && JSON.stringify(P2.groups) === JSON.stringify(H.P.groups) && !(await p.evaluate(() => !!document.querySelector('.lf-card'))), JSON.stringify({ tri, bk, same: !!P2 && P2.lat === H.P.lat }));
        // the “?” beside the heading says how the cast is made; the lines that join two animals open their cards
        await p.evaluate(() => document.querySelector('.g3-place .pl-story > .pl-h .g3-q').click()); await p.waitForTimeout(300);
        const howP = await p.evaluate(() => { const h = document.querySelector('.g3-how'); return h ? { t: h.querySelector('h2, h3').textContent.trim(), text: h.textContent.replace(/\s+/g, ' ') } : null; });
        ok(dev + ': a place, told whole: the “?” beside the cast’s heading says how it is made: alive by the cards’ dates, the nearest site, the reach that widens, and that a far site is not this spot',
          !!howP && /Who lived here/.test(howP.t) && /nearest fossil site/.test(howP.text) && /then 4,000/.test(howP.text) && /The farther a site, the less sure/.test(howP.text) && /Neither says the two met/.test(howP.text), JSON.stringify(howP).slice(0, 300));
        await p.keyboard.press('Escape'); await p.evaluate(() => { const x = document.querySelector('.g3-how .x'); if (x) x.click(); }); await p.waitForTimeout(200);
        // the same place asked twice gives the same card, word for word
        const twice = await p.evaluate(async P => { const g = window.__globe3d; g.placeAt(P.lat, P.lon); await new Promise(r => setTimeout(r, 400)); const a = JSON.stringify(g.place()); g.placeAt(P.lat, P.lon); await new Promise(r => setTimeout(r, 400)); return a === JSON.stringify(g.place()) && a.length > 500; }, H.P);
        ok(dev + ': a place, told whole: the same place at the same moment gives the same card, word for word (no chance in it)', twice, '');
      }
      if (!mob) {
        // a gap in the rocks: where Halifax lay 50 million years ago nothing is listed, and the card says which far sites stand in
        if (await at(50)) { await p.evaluate(() => { const W = window.WorldMap, ll = W.locate(W.attach(44.65, -63.57, 0), 50), g = window.__globe3d; g.view(ll[1], ll[0], g.fitDist()); g.placeAt(ll[1], ll[0]); });
          // (opened at once, before the time's fossil finds are in: the card has its line on them as soon as they are)
          const said = await p.waitForFunction(() => { const q = window.__globe3d.place(); return q && q.record; }, null, { timeout: 60000 }).then(() => true, () => false); ok('a place, told whole: a card opened before the fossil finds are in has its line on them once they are', said, '');
          const R = await placed() ? await judge(p, 'where Halifax lay, 50 Ma') : { bad: ['the place did not open'] }, P = R.P, far = P && P.cast ? P.cast.rows[0] : null, x = far && byId.get(far.id);
          ok('a place, told whole: where the rocks hold nothing (where Halifax lay 50 million years ago) the card says so as a gap, “not proof that nothing lived here”, names the nearest fossil sites that stand in with how far and which way, heads the cast “The nearest known life”, and says a far site is less sure',
            !R.bad.length && /^No fossils are listed here in rocks of this age: a gap in the rocks, not proof that nothing lived here\.$/.test(P.record) && P.title === 'The nearest known life' && P.cast.reach === 4000 && far.km > 1000
            && P.stand.startsWith('The nearest fossil sites of this age on this atlas stand in for it: ' + x.s[far.si][2].split(' — ')[0] + ', ' + kmW(far.km) + ' to the ' + DIRS[far.dir]) && /The farther a site, the less sure it is that the same animals lived here\.$/.test(P.stand)
            && P.groups.some(g => g.title === 'Plant-eaters' && g.rows.some(r => r.id === 'coryphodon')) && P.groups.every(g => g.title !== 'Meat-eaters' || !g.rows.some(r => /^gastornis/.test(r.id))), sum(R) + ' ' + (P && P.stand)); }
        else ok('a place, told whole: a gap in the rocks is said as a gap', false, '50 Ma not ready');
        // a coast the maps draw as sea: at La Brea the fossils of land animals lie right here, so the place is told as land, and the card says why
        if (await at(0.02)) { await p.evaluate(() => { const g = window.__globe3d; g.view(34.06, -118.36, g.fitDist()); g.placeAt(34.06, -118.36); });
          const R = await placed() ? await judge(p, 'La Brea, 20,000 years ago') : { bad: ['the place did not open'] }, P = R.P;
          ok('a place, told whole: where the maps draw sea but land animals’ fossil sites lie right here (La Brea, 20,000 years ago) the cast is told as on land, and the card says the maps are drawn to about a degree',
            !R.bad.length && (P.land || (P.told && /^The maps draw this spot as sea, but land animals’ fossil sites lie right here\./.test(P.edge))) && P.groups.some(g => g.title === 'Meat-eaters' && g.rows.some(r => r.id === 'saber-toothed-cat-smilodon' && r.km < 60)) && !P.groups.some(g => g.title === 'On the land nearby'), sum(R) + ' land ' + (P && P.land) + ' ' + (P && P.edge)); }
        else ok('a place, told whole: a coast the maps draw as sea', false, '0.02 Ma not ready');
        // a sea: over Kansas 85 million years ago the groups are the sea's, and no land heading is used (a little east of the Kansas Sea, a famous place since 22 Dec 2026, whose own card opens within 100 km of it)
        if (await at(85)) { await p.evaluate(() => { const W = window.WorldMap, ll = W.locate(W.attach(38.8, -99.3, 0), 85), g = window.__globe3d; g.view(ll[1], ll[0], g.fitDist()); g.placeAt(ll[1], ll[0]); });
          const R = await placed() ? await judge(p, 'the sea over Kansas, 85 Ma') : { bad: ['the place did not open'] }, P = R.P;
          ok('a place, told whole: over the sea that covered Kansas 85 million years ago the cast is the sea’s: its meat-eaters (Tylosaurus among them) and others, those in the air, and the land nearby; no heading of the land is used',
            !R.bad.length && !P.land && !P.told && P.groups[0].title === 'Meat-eaters of the sea' && P.groups[0].rows.some(r => r.id === 'tylosaurus') && P.groups.every(g => !['Meat-eaters', 'Plant-eaters', 'Others on land', 'In the sea nearby'].includes(g.title))
            && P.groups.flatMap(g => g.rows).every(r => (r.w === 's') === /of the sea|in the sea/.test(P.groups.find(g => g.rows.includes(r)).title)), sum(R)); }
        else ok('a place, told whole: a sea', false, '85 Ma not ready');
        // where the climate rocks and the sketch can disagree: the Morrison 150 million years ago. Salt and desert crust outnumber the other rocks within 600 km; the card says what the
        // rocks mostly say with each kind's count, and never claims a drawn forest follows rocks that say dry (it says “Those rocks say otherwise”; were the sketch to draw it dry, the usual sentence)
        if (await at(150)) { await p.evaluate(() => { const W = window.WorldMap, ll = W.locate(W.attach(40.44, -109.3, 0), 150), g = window.__globe3d; g.view(ll[1], ll[0], g.fitDist()); g.placeAt(ll[1], ll[0]); });
          const R = await placed() ? await judge(p, 'the Morrison, 150 Ma') : { bad: ['the place did not open'] }, P = R.P, rk = P && P.rocks || [0, 0, 0, 0], wetDrawn = !!P && !!P.kind && /^(rainforest|swamp|forest|boreal)$/.test(P.kind.kind);
          ok('a place, told whole: at the Morrison 150 million years ago the paragraph gives what the climate rocks within 600 km mostly say (dry: salt and desert crust, with each kind’s count), and where the globe’s sketch draws forest there all the same it says those rocks (most of them, where several kinds lie near) say otherwise and that its colours are a sketch; the cast is the Morrison’s (Allosaurus among the meat-eaters, the long-necked plant-eaters biggest first)',
            !R.bad.length && P.land && rk[1] > rk[0] + rk[2] + rk[3] && new RegExp('mostly say it was dry \\(salt or desert crust, at ' + rk[1] + ' places?\\); others say').test(P.weather)
            && (wetDrawn ? P.weather.includes((rk.filter(c => c > 0).length > 1 ? 'Most of those rocks say' : 'Those rocks say') + ' otherwise: the globe’s colours are a sketch of the climate, not a record.') : /a sketch from the climate of the time and those rocks, not a record\./.test(P.weather))
            && P.groups[0].title === 'Meat-eaters' && P.groups[0].rows.some(r => r.id === 'allosaurus') && P.groups[1].title === 'Plant-eaters' && P.groups[1].rows[0].len >= 25 && P.ties.some(x => x.k === 'ate' && x.a === 'allosaurus' && x.found), sum(R) + ' ' + (P ? JSON.stringify([P.kind, rk, P.weather]) : '')); }
        else ok('a place, told whole: where the rocks and the sketch disagree', false, '150 Ma not ready');
        // before 540 million years ago: no finds are mapped and no warmth is known, so neither is said; the sea life on land drawn without its seas is explained
        if (await at(560)) { await p.evaluate(() => { const W = window.WorldMap, ll = W.locate(W.attach(-31.3, 138.6, 0), 560), g = window.__globe3d; g.view(ll[1], ll[0], g.fitDist()); g.placeAt(ll[1], ll[0]); });
          const R = await placed() ? await judge(p, 'the Ediacara Hills, 560 Ma') : { bad: ['the place did not open'] }, P = R.P;
          ok('a place, told whole: 560 million years ago, where the Ediacara Hills lay, the card claims no gap in the rocks (no finds are mapped this far back) and no weather, lists the sea life found there, and says the globe draws the land without its seas',
            !R.bad.length && P.record === null && P.weather === '' && /^This far back the globe draws the land without its seas/.test(P.edge) && P.cast.rows.length >= 4 && P.groups.length === 1 && P.groups[0].title === 'In the sea nearby' && P.groups[0].rows.some(r => r.id === 'dickinsonia'), sum(R) + ' ' + JSON.stringify(P && [P.record, P.weather, P.edge])); }
        else ok('a place, told whole: before 540 million years ago', false, '560 Ma not ready');
        // the bench hook leaves the view as it was, sharp, its names placed in full (the look eval measured a name a moving frame had only carried, off the screen's edge)
        if (await at(0)) { const st = await p.evaluate(async () => { const g = window.__globe3d; for (let i = 0; i < 40 && !g.marks().works.length; i++) await new Promise(r => setTimeout(r, 250)); g.view(46, 10, g.fitDist() * 0.3); const c0 = g.cam(), h0 = g.bench(3), settled = g.marks().settled, c1 = g.cam(), W = innerWidth, H = innerHeight;
            const cut = [...document.querySelectorAll('.g3-mk')].filter(e => e.style.visibility === 'visible' && +(e.style.opacity || 1) > 0.05).map(e => ({ t: e.textContent, r: e.getBoundingClientRect() })).filter(o => (o.r.left < 0 || o.r.right > W || o.r.top < 0 || o.r.bottom > H) && o.r.right > 0 && o.r.left < W && o.r.bottom > 0 && o.r.top < H).map(o => o.t);
            const past = [...document.querySelectorAll('.g3-mk')].filter(e => e.style.visibility === 'visible').filter(e => { const r = e.getBoundingClientRect(); return r.bottom < 0 || r.top > H; }).length;
            return { settled, same: c0.every((v, i) => Math.abs(v - c1[i]) < 1e-9), cut, past, shown: g.marks().shown.length, pr: g.perf().px || null }; });
          ok('the bench hook leaves the view as it was with its names placed in full: close over Europe today, straight after it, no name is cut by any of the screen’s four edges and none is placed wholly past the top or bottom',
            st.settled && st.same && !st.cut.length && !st.past && st.shown >= 3, JSON.stringify(st)); }
        else ok('the bench hook leaves the names placed in full', false, 'Today not ready');
      }
      ok(dev + ': a place, told whole: no error on the page', !errs.length, errs.join(' | ').slice(0, 300));
      await ctx.close(); }
    // the eyeroll test reads every sentence these cards made, each at its place's own time (tools/eyeroll.mjs read())
    { const { read } = await import(require('url').pathToFileURL(path.join(REPO, 'tools', 'eyeroll.mjs')).href), hits = read(said), trap = read([{ where: 'x', text: 'Plant-eaters. Grass grew here.', t: 150 }, { where: 'x', text: 'Meat-eaters. Tyrannosaurus rex: up to 13 m long · Morrison, Colorado · here', t: 150 }]);
      ok('a place, told whole: the eyeroll test reads every sentence of the cards opened here (' + said.length + '), each at its own moment: no classic mistake and nothing before its time (and it does catch one put in its way)', said.length > 60 && !hits.length && trap.length >= 1, JSON.stringify({ n: said.length, hits: hits.slice(0, 3), trap: trap.length })); }
    // where each lived, and what it ate, are the cards' own (scripts/realm-of.mjs; tools/together.mjs holds the rules for every card)
    { const g = id => byId.get(id), by = k => LIFE.filter(x => x.w === k).length, gas = LIFE.find(x => /^Gastornis/.test(x.n));
      ok('a place, told whole: every card says where it lived (land, fresh water, sea, air): Tyrannosaurus on land, Spinosaurus by fresh water, Tylosaurus in the sea, Pteranodon in the air; and Gastornis, long drawn as a hunter, is a plant-eater on its card as in its food web and its paper',
        LIFE.every(x => 'lfsa'.includes(x.w) && x.w.length === 1) && by('l') + by('f') + by('s') + by('a') === LIFE.length && g('tyrannosaurus-rex').w === 'l' && g('spinosaurus').w === 'f' && g('tylosaurus').w === 's' && g('pteranodon').w === 'a'
        && !!gas && gas.d === 'herb' && !/predator|crush bone|50 km/.test(gas.f) && gas.refs.some(r => r.key === 'angst2014'), JSON.stringify({ l: by('l'), f: by('f'), s: by('s'), a: by('a'), gas: gas && [gas.d, gas.f.slice(0, 60)] })); }
  }
  // THE DESIGN-BOOK JUDGE'S LIST (docs/DESIGN.md; from 21 Dec 2026 work is judged by tools/look/PROTOCOL.md; a judge who did not build it, shown the live site and the
  // branch unlabelled; each fault it found on the branch is held here). On the globe: Hudson Bay and the Baltic are sea on today's Earth; no
  // symbol stands without its name (a faith's ring, a great work's square, a route's line, a painting's dot at the rim) and no pin hangs off
  // the Earth; nothing is lettered under a phone's card; the tapped ground has a mark that goes with its card; a pin with no outline is a
  // lettered roundel, never an emoji; the moment's line steps aside while its own card is open; the wash of the sea at times has a soft edge,
  // the Ice Age's coast ink lies on the coast as drawn and its plant map's zones shade into each other. In the diorama: the conifer is drawn in
  // strokes, a wader's legs and tail show through the water, a card keeps off the scale bar, and no line of “How sure are we?” repeats another.
  if (run('judge-list')) for (const [dev, vp] of [['desktop', { viewport: { width: 1400, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const ctx = await b.newContext({ ...vp, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const mob = dev === 'phone', own = m => ['place', 'belief', 'work', 'route', 'empire'].includes(m.kind);
    const go = async h => { await p.evaluate(x => { location.hash = x; }, '#/globe3d/' + h); const t = parseFloat(h);
      const on = await p.waitForFunction(x => window.__globe3d && window.__globe3d.ready() && Math.abs(window.__globe3d.t() - x) < 1e-9, t, { timeout: 240000 }).then(() => true, () => false);
      await p.waitForFunction(() => window.__globe3d.marks().settled, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(300); return on; };
    await p.goto(url + '#/globe3d/0');
    if (!await go('0')) { ok(dev + ': the judge’s list: the living globe opens at Today', false, 'not ready'); await ctx.close(); continue; }
    // --- today's seas ---
    { const sea = await p.evaluate(() => { const g = window.__globe3d; return { hudson: g.landAt(60, -86), baltic: g.landAt(58.5, 19.8), bothnia: g.landAt(62.5, 19.5), finland: g.landAt(62.5, 27), manitoba: g.landAt(55, -100), quebec: g.landAt(53, -72) }; });
      ok(dev + ': on today’s Earth Hudson Bay and the Baltic are sea, with the land round them land (they are filled only before 2.6 million years ago, as on the classic view’s map)',
        sea.hudson < 0.2 && sea.baltic < 0.2 && sea.bothnia < 0.2 && sea.finland > 0.8 && sea.manitoba > 0.8 && sea.quebec > 0.8, JSON.stringify(sea)); }
    // --- no symbol without its name; nothing off the Earth ---
    const faults = S => { const bare = S.list.filter(m => own(m) && !m.named && S.chosen !== m.kind + ':' + m.text && (m.f < 0.5 || m.kind === 'work' || m.kind === 'route' || m.kind === 'empire')).map(m => m.kind + ':' + m.text);
      const off = S.list.filter(m => m.dotted && m.kind !== 'town' && m.kind !== 'spark' && Math.hypot(m.x - S.cx, m.y - S.cy) > S.R - (m.life ? 12 : 7) + 1).map(m => m.kind + ':' + m.text);
      const hang = S.list.filter(m => m.dotted && own(m) && m.named && m.f < 0.5 && [[m.box[0], m.box[1]], [m.box[2], m.box[1]], [m.box[0], m.box[3]], [m.box[2], m.box[3]]].some(([x, y]) => Math.hypot(x - S.cx, y - S.cy) > S.R + 6)).map(m => m.kind + ':' + m.text);
      const lone = S.lines.filter(l => l.drawn && /^[rw]:/.test(l.key) && !S.list.some(m => m.lk === l.key)).map(l => l.key);
      return { bare, off, hang, lone }; };
    { const S = await p.evaluate(() => window.__globe3d.shown()), F = faults(S), small = S.R < S.nameR, k = n => S.list.filter(m => m.kind === n);
      const M = await p.evaluate(() => { const m = window.__globe3d.marks(); return { works: m.works.length, routes: m.routes.length, beliefs: m.beliefs.length }; });
      ok(dev + ': today’s Earth has no symbol without its name: no bare ring, square or dot of a faith, a great work, a route, an empire or a painting at the rim; no pin hangs off the Earth; no name of theirs hangs off it; and no road, wall or route is drawn without its own mark',
        M.works > 0 && M.beliefs > 0 && !F.bare.length && !F.off.length && !F.hang.length && !F.lone.length, JSON.stringify({ R: S.R, M, F }));
      ok(dev + (small ? ': on a small Earth (under the size at which lesser names appear) no great work, trade route or unnamed faith is drawn at all' : ': on a big Earth the great works are lettered beside their squares'),
        small ? !k('work').length && !k('route').length && k('belief').every(m => m.named) : k('work').length > 0 && k('work').every(m => m.named), JSON.stringify({ R: S.R, nameR: S.nameR, works: k('work').map(m => m.text + (m.named ? '' : ' (bare)')), routes: k('route').length, beliefs: k('belief').map(m => m.text + (m.named ? '' : ' (bare)')) })); }
    // the same rule round the Earth: eight views of recorded history and of the Jurassic
    { const bad = [];
      for (const [h, views] of [['0.0005', [[30, 0], [30, 90], [30, 180], [30, -90], [-20, 30], [60, 20]]], ['150', [[0, 0], [0, 120], [0, -120], [50, 60]]]]) { if (!await go(h)) { bad.push(h + ': not ready'); continue; }
        for (const [la, lo] of views) { const S = await p.evaluate(([a, o]) => { const g = window.__globe3d; g.view(a, o, g.fitDist()); return g.shown(); }, [la, lo]), F = faults(S);
          if (F.bare.length || F.off.length || F.hang.length || F.lone.length) bad.push(h + ' @' + la + ',' + lo + ' ' + JSON.stringify(F)); } }
      ok(dev + ': turned to ten other views (recorded history and the Jurassic) the same holds: no symbol without its name, no pin or name of theirs off the Earth, no line without its mark', !bad.length, bad.slice(0, 3).join(' | ')); }
    // --- at rest a mark is whole or not there; an eruption's or impact's name lies on the Earth ---
    // (the look eval, 21 Dec 2026: in the plain view of 252 million years ago “Siberian Traps” stood at a tenth of its ink at the Earth's rim, its
    //  name out over the stars: a mark caught in the narrow band where names fade in could be neither read nor ignored. At rest a mark is now whole
    //  or not there; an eruption or impact is lettered wholly on the Earth, beside, under or over its dot, or waits until the Earth turns; and so
    //  is every other name that stands by a dot, or it steps back to the dot: on a desktop's Today “The International Space Station” ran from
    //  Kazakhstan out over the stars, well inside the rim)
    { const bad = [], traps = [], corners = b => [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]];
      // (any name beside, under or over a dot: an eruption's, a painting's, a faith's, a great work's, a route's, an empire's, a city's, an animal's;
      //  the open card's own mark and the reader's town keep their names wherever they are)
      const hangS = S => S.list.filter(m => m.dotted && m.named && m.kind !== 'town' && S.chosen !== m.kind + ':' + m.text && (m.side ? [m.dot, m.nb] : [m.box]).some(b => corners(b).some(([x, y]) => Math.hypot(x - S.cx, y - S.cy) > S.R + 6))).map(m => m.kind + ':' + m.text);
      const ring = la => [0, 60, 120, 180, -120, -60].map(lo => [la, lo]);
      for (const [h, views] of [['252', [null, ...ring(55), ...ring(20)]], ['66', [null, [20, -90], [0, 60], [-20, 75], [40, 0]]], ['0', [null, [30, 90], [-30, -60]]]]) { if (!await go(h)) { bad.push(h + ': not ready'); continue; }
        for (const v of views) { const S = await p.evaluate(v => { const g = window.__globe3d; if (v) g.view(v[0], v[1], g.fitDist()); return g.shown(); }, v);
          const ghost = S.list.filter(m => !(m.op >= 1)).map(m => m.kind + ':' + m.text + ' at ' + m.op), hang = hangS(S);
          if (ghost.length || hang.length) bad.push(h + ' @' + (v ? v.join(',') : 'plain') + ' ' + JSON.stringify({ ghost, hang }));
          if (h === '252' && S.list.some(m => m.kind === 'spark' && m.text === 'Siberian Traps' && m.named && m.op >= 1)) traps.push(v ? v.join(',') : 'plain'); } }
      ok(dev + ': at rest every mark is whole or not there (none half faded at the rim) and no name beside, under or over a dot hangs off the Earth (an eruption’s, a great work’s, a city’s, an animal’s), in twenty-one views of three moments; turned to face them, the Siberian Traps are drawn whole and named',
        !bad.length && traps.length > 0, JSON.stringify({ bad: bad.slice(0, 3), traps })); }
    // --- a name finds room: the other places of a course or a land, and under or over a crowded dot ---
    // (with “no symbol without its name” alone, a road, a wall, a route or an empire whose name found its one place taken was not drawn at all:
    //  close over the Mediterranean in 117 CE the Roman Empire stood unnamed beside Vesuvius and the roads of Rome and the Great Wall were
    //  gone, which three older checks caught. Now a course may be named at the middle of any of its legs, an empire anywhere well inside its
    //  sketch, and a faith, a great work, a route, a painting, an eruption or impact under or over its dot when neither side is free)
    { const at = async (h, la, lo, k) => { if (!await go(h)) return null; await p.mouse.move(1, 1);
        return p.evaluate(async ([la, lo, k]) => { const g = window.__globe3d; g.view(la, lo, g.fitDist() * k); await new Promise(r => setTimeout(r, 700)); const a = g.shown(), c = g.shown();
          const key = S => JSON.stringify(S.list.map(m => [m.kind, m.text, m.named, m.flip, m.side, m.moved, Math.round(m.x), Math.round(m.y)]));
          // (where a great work's or a route's mark stands, its own line passes: the nearest point of that line's path, px)
          const onLine = S => S.list.filter(m => m.moved && m.lk).map(m => { let d = 1e9; for (const e of document.querySelectorAll('svg.g3-lines path')) { const s = e.getAttribute('d') || ''; if (!s) continue;
              const pts = [...s.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(q => [+q[1], +q[2]]); for (const q of pts) d = Math.min(d, Math.hypot(q[0] - m.x, q[1] - m.y)); } return [m.text, Math.round(d)]; });
          return { S: a, same: key(a) === key(c), onLine: onLine(a) }; }, [la, lo, k]); };
      const named = (S, kind, text) => S.list.some(m => m.kind === kind && m.text === text && m.named), line = (S, key) => S.lines.some(l => l.key === key && l.drawn);
      const cut = (a, c) => a[0] < c[2] - 1.5 && a[2] > c[0] + 1.5 && a[1] < c[3] - 1.5 && a[3] > c[1] + 1.5, parts = m => m.side ? [m.dot, m.nb] : [m.box];
      const med = await at('0.001908', 34, 40, 0.47), italy = await at('0.001908', 40, 15, 0.47), china = await at('0.001908', 36, 105, 0.47), egypt = await at('0', 31, 36, 0.45), all = [med, italy, china, egypt].filter(Boolean);
      ok(dev + ': close over the Mediterranean in 117 CE the Roman Empire is named inside its sketch and the roads of Rome are named on their own course, with their lines drawn; over China the Great Wall likewise (each had lost its one place to a nearer name, and was then not drawn at all)',
        all.length === 4 && named(med.S, 'empire', 'Roman Empire') && named(med.S, 'work', 'The roads of Rome') && line(med.S, 'w:roman-roads') && named(china.S, 'work', 'The Great Wall of China') && line(china.S, 'w:greatwall') && named(china.S, 'empire', 'Han dynasty'),
        JSON.stringify(all.length === 4 ? { med: med.S.list.filter(m => m.kind === 'empire' || m.kind === 'work').map(m => m.text + (m.named ? '' : ' (bare)')), lines: med.S.lines.filter(l => l.drawn).map(l => l.key), china: china.S.list.filter(m => m.kind === 'work').map(m => m.text) } : 'not ready'));
      const moved = all.flatMap(v => v.S.list.filter(m => m.moved)), off = all.flatMap(v => v.onLine.filter(q => q[1] > 12)), F = all.map(v => faults(v.S));
      ok(dev + ': only an empire, a route or a great work with a course stands at another of its places, a route’s or a work’s mark then lies on its own line, and the rule holds in all four views (no symbol without its name, no line without its mark)',
        moved.length >= 3 && moved.every(m => m.kind === 'empire' || m.kind === 'route' || m.kind === 'work') && !off.length && F.every(f => !f.bare.length && !f.off.length && !f.hang.length && !f.lone.length),
        JSON.stringify({ moved: moved.map(m => m.kind + ':' + m.text), off, F: F.filter(f => f.bare.length || f.off.length || f.hang.length || f.lone.length) }));
      const sides = all.flatMap(v => v.S.list.filter(m => m.side).map(m => { const cx = (m.nb[0] + m.nb[2]) / 2, others = v.S.list.filter(o => o !== m).flatMap(parts);
        return { text: m.text, side: m.side, kind: m.kind, dx: +(cx - m.x).toFixed(1), gap: +(m.side === 1 ? m.nb[1] - m.y : m.y - m.nb[3]).toFixed(1), on: Math.max(...[[m.nb[0], m.nb[1]], [m.nb[2], m.nb[1]], [m.nb[0], m.nb[3]], [m.nb[2], m.nb[3]]].map(([x, y]) => Math.hypot(x - v.S.cx, y - v.S.cy))) <= v.S.R + 1,
          hit: others.filter(o => cut(m.nb, o) || cut(m.dot, o)).length, low: v.S.cardTop == null || m.nb[3] <= v.S.cardTop + 2 }; }));
      ok(dev + ': a name that stands under or over its dot is centred on it, a few pixels clear of it, wholly on the Earth and on no other name or dot' + (mob ? ' (on a phone the Great Pyramid of Giza is lettered under its square, beside Alexandria’s crowd)' : ''),
        sides.every(q => Math.abs(q.dx) <= 2.5 && q.gap >= 3 && q.gap <= 14 && q.on && !q.hit && q.low && ['belief', 'work', 'route', 'place', 'spark'].includes(q.kind)) && (!mob || sides.some(q => q.text === 'The Great Pyramid of Giza' && q.side === 1)), JSON.stringify(sides));
      ok(dev + ': placed afresh, every name stands where it stood (the same view gives the same names at the same places)', all.length === 4 && all.every(v => v.same), JSON.stringify(all.map(v => v.same)));
      // the Layers panel says that these three wait for their names' room, so a switch that is on never shows nothing unexplained
      await go('0.0005'); await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-laynote').count())) await p.locator('.g3-laymore').click(); await p.waitForTimeout(200);
      const note = await p.locator('.g3-laynote').innerText().catch(() => ''), fs0 = await p.locator('.g3-laynote').evaluate(e => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0);
      await p.keyboard.press('Escape'); await p.locator('.g3-laysheet .x').click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200);
      await go('150'); await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-layers button[aria-label="Beliefs"]').count())) await p.locator('.g3-laymore').click(); await p.waitForTimeout(200);
      const noteJ = await p.locator('.g3-laynote').count(); await p.keyboard.press('Escape'); await p.locator('.g3-laysheet .x').click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200);
      ok(dev + ': in recorded history the Layers panel says that faiths, trade routes and great works are drawn once the Earth is big enough to name them (and says nothing of it in the Jurassic)',
        /Faiths, trade routes and great works/.test(note) && /come closer/.test(note) && fs0 >= 12 && noteJ === 0, JSON.stringify({ note, fs0, noteJ }));
      await go('0'); }
    // --- an open card's own mark is drawn whatever the Earth's size ---
    { await go('0.002?open=empire:rome'); await p.waitForSelector('.g3-info', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(500);
      const S = await p.evaluate(() => window.__globe3d.shown()), mine = S.list.find(m => S.chosen === m.kind + ':' + m.text);
      ok(dev + ': the open card’s own mark is drawn and named (an empire opened from a link)', /^empire:/.test(S.chosen) && !!mine && mine.named, JSON.stringify({ chosen: S.chosen, mine }));
      if (mob) ok('phone: with a card open, no name or pin lies under the card', S.cardTop != null && S.list.every(m => m.box[3] <= S.cardTop + 2), JSON.stringify({ cardTop: S.cardTop, under: S.list.filter(m => m.box[3] > S.cardTop + 2).map(m => m.text) }));
      await p.locator('.g3-info .x').first().click(); await p.waitForTimeout(300); await p.waitForFunction(() => !document.querySelector('.g3-info'), null, { timeout: 5000 }).catch(() => {}); }
    // --- pins with no outline are lettered roundels ---
    { await go('1.8'); const L = await p.evaluate(() => ({ monos: [...document.querySelectorAll('.g3-mk.life i.mono')].map(e => e.textContent), emoji: [...document.querySelectorAll('.g3-mk.life')].filter(e => /\p{Extended_Pictographic}/u.test(e.textContent)).length, n: document.querySelectorAll('.g3-mk.life').length }));
      ok(dev + ': at 1.8 million years ago every pin without an outline is a lettered roundel (the human family by its genus: H, Au, P), and no pin is an emoji',
        L.n > 0 && L.emoji === 0 && L.monos.length > 0 && L.monos.every(s => /^[A-Z][a-z]?$/.test(s)) && L.monos.includes('H'), JSON.stringify({ n: L.n, emoji: L.emoji, monos: [...new Set(L.monos)] })); }
    // --- the tapped ground's mark ---
    { await go('150'); await p.evaluate(() => { const g = window.__globe3d; g.view(20, -20, g.fitDist()); }); await p.waitForTimeout(300);
      const pt = await p.evaluate(() => window.__globe3d.landPoint()), ll0 = pt && await p.evaluate(([x, y]) => window.__globe3d.under(x, y), pt);
      if (pt) await p.evaluate(([x, y]) => window.__globe3d.tapAt(x, y), pt);
      const open = await p.waitForSelector('.g3-info dl', { timeout: 30000 }).then(() => true, () => false); await p.waitForTimeout(900);
      const T = await p.evaluate(() => { const g = window.__globe3d, S = g.shown(), e = document.querySelector('.g3-tap'); return { tap: S.tap, vis: getComputedStyle(e).visibility, cardTop: S.cardTop, ll: S.tap ? g.under(S.tap.x, S.tap.y) : null, card: document.querySelector('.g3-info') ? document.querySelector('.g3-info').innerText : '' }; });
      const near = T.ll && ll0 && Math.abs(T.ll[0] - ll0[0]) < 1.2 && Math.abs(((T.ll[1] - ll0[1] + 540) % 360) - 180) < 1.2 / Math.max(0.2, Math.cos(ll0[0] * Math.PI / 180));
      ok(dev + ': a tap on the ground leaves a clear mark on the very ground tapped (a ring 22 px across, following it as the Earth moves aside for the card)' + (mob ? ', or none when that ground is under the card' : ''),
        open && (T.tap ? T.vis === 'visible' && Math.abs(T.tap.w - 22) < 2 && near && (T.cardTop == null || T.tap.y + 11 <= T.cardTop + 1) : mob && T.vis === 'hidden'), JSON.stringify({ pt, ll0, T: { ...T, card: undefined } }));
      ok(dev + ': the place card gives its plate’s source and no block number', open && /Plate model, Merdith et al\. 2021/.test(T.card) && !/block \d+/i.test(T.card), T.card.slice(0, 200));
      await p.locator('.g3-info .x').first().click(); await p.waitForTimeout(500);
      const gone = await p.evaluate(() => ({ tap: window.__globe3d.shown().tap, vis: getComputedStyle(document.querySelector('.g3-tap')).visibility }));
      ok(dev + ': the mark goes with its card', !gone.tap && gone.vis === 'hidden', JSON.stringify(gone)); }
    // --- the moment's line steps aside while “The Earth, then” is open ---
    { await go('150?open=then'); const open = await p.waitForSelector('.g3-then', { timeout: 30000 }).then(() => true, () => false); await p.waitForTimeout(300);
      const a = await p.evaluate(() => { const e = document.querySelector('.g3-ledebox'); return e ? { said: e.classList.contains('said'), vis: getComputedStyle(e).visibility } : null; });
      await p.locator('.g3-then .x').first().click(); await p.waitForTimeout(400);
      const z = await p.evaluate(() => { const e = document.querySelector('.g3-ledebox'); return e ? { said: e.classList.contains('said'), vis: getComputedStyle(e).visibility, text: e.innerText } : null; });
      ok(dev + ': while “The Earth, then” is open the moment’s line under the period is not said twice (hidden), and it comes back when the card closes',
        open && !!a && a.said && a.vis === 'hidden' && !!z && !z.said && z.vis === 'visible' && z.text.length > 20, JSON.stringify({ a, z })); }
    // --- the look of land and sea (the judge, of the globe 150 million years ago: the sea washes in the far north were “straight-edged, stepped
    // blocks”; and 20,000 years ago: “stepped dark ink” along the Mediterranean's coast and “straight-edged tan polygons” beside the ice) ---
    { const at150 = await go('150');
      // along parallels of the coast canvas: from ground wholly in the wash to ground wholly out of it, land all the way, how many degrees it takes
      const wash = at150 ? await p.evaluate(() => { const g = window.__globe3d, ws = []; let cols = 0;
        for (let lat = -70; lat <= 80; lat += 2.5) { const R = g.reachRow(lat); if (!R) continue; const n = R.r.length, k = 360 / n; cols = n;
          for (let x = 0; x + 1 < n; x++) { if (R.r[x] < 0.9 || R.r[x + 1] >= 0.9) continue; let j = x + 1; while (j < n && R.r[j] > 0.1 && R.r[j] < 0.9 && R.land[j]) j++;
            if (j < n && R.r[j] <= 0.1 && R.land[j]) ws.push(+((j - x - 1) * k).toFixed(2)); } }
        ws.sort((a, b) => a - b); return { cols, n: ws.length, min: ws[0], p10: ws[Math.floor(ws.length * 0.1)], med: ws[ws.length >> 1] }; }) : null;
      ok(dev + ': 150 million years ago the wash of the sea at times ends as a wash does: from ground wholly in it to ground wholly out of it, land all the way, it fades over more than half a degree (it had ended on one point of the canvas, as straight-edged blocks)',
        !!wash && wash.n >= 10 && wash.p10 >= 0.6 && wash.med >= 0.8 && wash.med <= 4, JSON.stringify(wash));
      const at20k = await go('0.02');
      // the ground's own land and sea, every fourth pixel of a view of the Mediterranean: open sea (sea at a point and at the eight round it)
      // must not be shore by the distances the coast's ink and the waterlines follow
      const ink = at20k ? await p.evaluate(() => { const g = window.__globe3d, cv = document.querySelector('canvas.g3-canvas'); g.view(38, 18, g.fitDist() * 0.35); g.bench(2);
        const m = g.landMask(), w = cv.width, h = cv.height, cols = Math.ceil(w / 4), rows = Math.ceil(h / 4), dpr = w / cv.getBoundingClientRect().width; let n = 0, bad = 0; const at = [];
        for (let j = 3; j < rows - 3; j += 2) for (let i = 3; i < cols - 3; i += 2) { let sea = true; for (let a = -1; a <= 1 && sea; a++) for (let c = -1; c <= 1; c++) if (m[(j + a) * cols + i + c] !== 's') { sea = false; break; } if (!sea) continue;
          const ll = g.under(i * 4 / dpr, (h - 1 - j * 4) / dpr); if (!ll) continue; const km = g.coast(ll[0], ll[1]).km; n++; if (km <= 5) { bad++; if (at.length < 4) at.push(ll); } }
        g.view(38, 18, g.fitDist()); return { n, bad, share: +(bad / Math.max(1, n)).toFixed(4), at }; }) : null;
      ok(dev + ': 20,000 years ago the coast’s ink lies on the coast as drawn: no open sea is counted as shore by the distances the ink and the waterlines follow (the sea floor the lower sea left dry was read there in half-degree blocks, and from far off the ink lay as a stepped dark band along the Mediterranean)',
        !!ink && ink.n > 400 && ink.share < 0.003, JSON.stringify(ink));
      // the landscapes layer along parallels of Europe and Asia, where it is solid for two degrees either side: the step from one point to the
      // next, as a share of the whole change across those four degrees (a hard edge softened by half a degree: 0.13 for one in ten, 0.75 the most)
      const veg = at20k ? await p.evaluate(() => { const g = window.__globe3d, rs = []; let W = 0;
        for (let lat = 30; lat <= 60; lat += 1) { const R = g.coverRow(lat); if (!R) continue; const n = R.w, d = R.px, K = Math.round(n / 170); W = n; const c = (x, k) => d[((x + n) % n) * 4 + k];
          for (let x = 0; x < n; x++) { let solid = true; for (let o = -K; o <= K; o++) if (c(x + o, 3) < 205) { solid = false; break; } if (!solid) continue;
            let R2 = 0, st = 0; for (let k = 0; k < 3; k++) { R2 += Math.abs(c(x + K, k) - c(x - K, k)); st += Math.abs(c(x + 1, k) - c(x, k)); } if (R2 >= 20) rs.push(st / R2); } }
        rs.sort((a, b) => a - b); return { W, n: rs.length, p90: rs.length ? +rs[Math.floor(rs.length * 0.9)].toFixed(3) : null, max: rs.length ? +rs[rs.length - 1].toFixed(3) : null }; }) : null;
      ok(dev + ': 20,000 years ago the zones of the Ice Age’s plant map shade into each other over more than a degree (Ray & Adams’s broad sketch: its own straight edges had stood as tan polygons beside the ice)',
        !!veg && veg.n > 2000 && veg.p90 < 0.1 && veg.max < 0.4, JSON.stringify(veg)); }
    // --- the diorama ---
    { const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).find(d => d.id === 'kemkem'), con = D.ground.find(g => g.id === 'conifers'), UP = 0.8;
      await p.goto(url + '#/diorama/kemkem'); const on = await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 120000 }).then(() => true, () => false);
      if (!on) { ok(dev + ': the judge’s list: the diorama opens', false, 'not ready'); await ctx.close(); continue; }
      // the conifer: strokes, not flat shapes
      { const r = await p.evaluate(([tall, crown, UP]) => { const d = window.__diorama; d.set(0); const cast = d.cast(0), trees = d.trees().filter(q => q[2] > (tall || 25) * 0.6);   // (a grown one: seedlings stand among them, too small on the screen to show a stroke)
          let best = 0, bd = -1; trees.forEach((t, i) => { d.look(t[0], t[1]); const w = d.view(); if (Math.hypot(w.cx - t[0], w.cy - t[1]) > 1) return; const m = Math.min(...cast.map(c => Math.hypot(c.x - t[0], c.y - t[1])), ...trees.filter((_, j) => j !== i).map(o => Math.hypot(o[0] - t[0], o[1] - t[1]))); if (m > bd) { bd = m; best = i; } });
          const t = trees[best]; tall = t[2]; crown = t[3]; d.look(t[0], t[1]); const v = d.view(), H = tall * v.ppm * UP, R = crown / 2 * v.ppm; d.pan(0, Math.min(H * 0.6, v.h * 0.3));
          const [bx, by] = d.at(t[0], t[1]), box = [bx - R * 0.55, by - H * 0.9, R * 1.1, H * 0.36], px = d.pixels(...box), n = px.d.length / 4, cnt = new Map(), tone = new Map();   // (tones: eight steps a channel, for its needles are painted in many near colours, none of which has a share of its own)
          for (let i = 0; i < px.d.length; i += 4) { const k = (px.d[i] >> 3) << 10 | (px.d[i + 1] >> 3) << 5 | px.d[i + 2] >> 3; cnt.set(k, (cnt.get(k) || 0) + 1); const q = (px.d[i] >> 5) << 6 | (px.d[i + 1] >> 5) << 3 | px.d[i + 2] >> 5; tone.set(q, (tone.get(q) || 0) + 1); }
          const top = [...cnt.values()].sort((a, b) => b - a); let green = 0; for (let i = 0; i < px.d.length; i += 4) if (px.d[i + 1] > px.d[i] + 12 && px.d[i + 1] > px.d[i + 2] + 8) green++;
          return { ppm: v.ppm, R, H, n, most: top[0] / n, kinds: [...tone.values()].filter(c => c / n > 0.04).length, green: green / n }; }, [con.tall_m || 25, con.crown_m || 10, UP]);
        ok(dev + ': the diorama’s conifer is drawn in strokes as its ground is: across its crown no one colour fills half the pixels, at least three tones each take a share, and it is green',
          r.n > 400 && r.green > 0.6 && r.most < 0.5 && r.kinds >= 3, JSON.stringify(r)); }
      // a wader's legs and tail are seen through the water
      { const r = await p.evaluate(() => { const d = window.__diorama; let T = -1; for (let t = 0; t <= 600 && T < 0; t += 3) { const s = d.cast(t).find(c => c.name === 'Spinosaurus'); if (s && s.ground === 'water') T = t; }
          if (T < 0) return null; d.set(T); let s = d.cast(T).find(c => c.name === 'Spinosaurus'); d.look(s.x, s.y); const v = d.view(), S = s.len * v.ppm; s = d.cast(T).find(c => c.name === 'Spinosaurus');
          const below = [s.gx - S * 0.55, s.gy + 1, S * 1.1, S * 0.25] /* (as far down as its feet) */, above = [s.gx - S * 0.55, s.gy - S * 0.4, S * 1.1, S * 0.38];
          d.seenThrough(0.3); const b1 = d.pixels(...below).d, a1 = d.pixels(...above).d; d.seenThrough(0); const b0 = d.pixels(...below).d, a0 = d.pixels(...above).d; d.seenThrough(0.3);
          const diff = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 12) n++; return n; };
          d.set(null); return { T, S, below: diff(b1, b0), above: diff(a1, a0), n: b1.length / 4 }; });
        ok(dev + ': a wading Spinosaurus keeps its whole shape: its legs, and whatever else of it is under, are seen faintly through the water (the picture under its waterline changes when that is switched off, the picture above it does not)',
          !!r && r.below > Math.max(60, r.n * 0.02) && r.above === 0, JSON.stringify(r)); }
      // a card keeps off the scale bar and north
      { const boxes = sel => p.evaluate(s => { const q = x => { const e = document.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { l: r.left, t: r.top, r: r.right, b: r.bottom, vis: c.visibility !== 'hidden' && c.display !== 'none' && r.width > 0 }; }; return { card: q(s), scale: q('.dio-scale'), bar: q('.dio-bar'), n: q('.dio-n') }; }, sel);
        const clear = B => !!B.card && !!B.scale && B.scale.vis && B.bar.vis && B.n.vis && (B.card.b <= B.scale.t + 1 || B.card.t >= B.scale.b - 1 || B.card.l >= B.scale.r - 1 || B.card.r <= B.scale.l + 1);
        await p.evaluate(() => { const d = window.__diorama; d.set(0); const s = d.cast(0).find(c => c.name === 'Spinosaurus'); d.look(s.x, s.y); });
        const s = await p.evaluate(() => { const d = window.__diorama, s = d.cast(0).find(c => c.name === 'Spinosaurus'), r = document.querySelector('.dio-cv').getBoundingClientRect(); return [r.left + s.sx, r.top + s.sy]; });
        await p.mouse.click(s[0], s[1]); const carded = await p.waitForSelector('.dio-card', { timeout: 10000 }).then(() => true, () => false); await p.waitForTimeout(200);
        const B1 = await boxes('.dio-card'), name = carded ? await p.locator('.dio-card h2').innerText() : '';
        await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.evaluate(() => window.__diorama.set(null));
        await p.locator('.dio-cap button').click(); await p.waitForSelector('.dio-sure', { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(200);
        const B2 = await boxes('.dio-sure');
        ok(dev + ': with an animal’s card open, and with “How sure are we?” open, the diorama’s scale bar and its arrow for north stay in view and the card does not lie on them', carded && clear(B1) && clear(B2), JSON.stringify({ name, B1, B2 }));
        const lis = await p.evaluate(() => [...document.querySelectorAll('.dio-sure li')].map(li => li.innerText.replace(/\s+/g, ' ').trim()));
        const runs = t => { const w = t.toLowerCase().replace(/[^a-z’' ]+/g, ' ').split(/\s+/).filter(Boolean), o = new Set(); for (let i = 0; i + 5 <= w.length; i++) o.add(w.slice(i, i + 5).join(' ')); return o; };
        const twice = []; lis.forEach((a, i) => { const A = runs(a); lis.slice(i + 1).forEach(z => { const hit = [...runs(z)].find(x => A.has(x)); if (hit) twice.push(hit); }); });
        ok(dev + ': no line of “How sure are we?” says again what another has said (no five words in a row in two of them)', lis.length >= 8 && !twice.length, JSON.stringify({ n: lis.length, twice: twice.slice(0, 3) })); }
    }
    ok(dev + ': the judge’s list ran without a page error', !errs.length, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // a browser that cannot draw WebGL is told so on the front door, and offered the classic view and the drawn globe
  // A FAMILY SIDE BY SIDE (Evan, 22 Dec 2026: “I want them side by side hanging out. So if a kid clicks into one, you can see them all” · “2 clicks
  // away”): from a scene, the animal and then its family; every member drawn in code at one scale, at its own card's size; each fact says how sure
  // it is and names its paper; the page says they did not all live together; and it holds still for people who ask for less motion
  // a child of today walks beside every animal of the families, and they meet (Evan, 24 Dec 2026: “the child has to walk along very convincingly … and then … touch on the side or … face to face, like have an
  // interaction with the animal, a friendly interaction”): in both meetings the hand is held right out and is at the animal's skin; the child is painted, in striped shirt and blue shorts; and holds still when asked
  if (run('friend')) { const F = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'families')).map(f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'families', f), 'utf8'))), ids = F.flatMap(f => [...new Set([f.members[0], f.members[Math.floor(f.members.length / 2)], f.members[f.members.length - 1]].map(m => f.id + '/' + m.id))]), far = [], ways = {}, errs = []; let i = 0;
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), open = async (p, id) => { await p.goto(url + '#/family/' + id); await p.waitForSelector('.fam-big', { timeout: 90000 }); await p.addStyleTag({ content: '.fam-row{display:none!important}' }); await p.waitForFunction(() => { const c = document.querySelector('.fam-big'); return c.meets && c.meets(1); }, null, { timeout: 60000, polling: 200 }); };
    await Promise.all([0, 1, 2].map(async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); /* (only where the hand is, is asked here: with the picture off the page nothing is painted) */ await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.fam-big{transform:translateX(-300vw)}'; document.head.append(s); })); while (i < ids.length) { const id = ids[i++]; await open(p, id); for (const t of [11.5, 36.4]) { const q = await p.evaluate(t => document.querySelector('.fam-big').meets(t), t); (ways[id] ??= new Set()).add(q.way); if (!(q.gap < 0.26 && q.touch > 0.9)) far.push(id + ' ' + JSON.stringify(q)); } } await p.close(); }));
    ok('a child meets the animals of every family (' + ids.length + ' tried): the hand is held out and rests on the skin, within its own length', ids.length >= 30 && !far.length, far.slice(0, 5).join(' | '));
    ok('they meet by turns face to face and at its side', Object.entries(ways).every(([id, w]) => w.size === (/citipati|^oviraptors/.test(id) && w.size === 1 ? 1 : 2)) && Object.values(ways).filter(w => w.size === 2).length >= 25, Object.entries(ways).filter(([, w]) => w.size < 2).map(([id]) => id).join(' '));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); const worn = (bare = false) => p.evaluate(bare => { const c = document.querySelector('.fam-big'), [x, top, foot] = c.dataset.kid.split(' ').map(Number), [neck, waist, hem, ankle] = c.dataset.worn.split(' ').map(Number), h = (foot - top) * c.height, w = Math.round(h * 0.48), X = Math.round(bare ? c.width * (x > 0.5 ? 0.02 : 0.6) : x * c.width - h * 0.24), g = c.getContext('2d');
      const part = (a, b) => { const y = Math.round(a * c.height), H = Math.round((b - a) * c.height), d = g.getImageData(X, y, w, H).data; let blue = 0, red = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 2] > 55 && d[i + 2] > 1.6 * d[i] && d[i + 2] > 1.2 * d[i + 1]) blue++; if (d[i] > 80 && d[i] > 2.2 * d[i + 1]) red++; } return { red: +(red / d.length * 4).toFixed(3), blue: +(blue / d.length * 4).toFixed(3) }; };
      return { all: part(top, foot), shirt: part(neck, waist), shorts: part(waist, hem), legs: part(hem, ankle), x, top, foot }; }, bare);   // (looked for where the child stands on the page, and nowhere else, and each thing where it is worn: from the neck to the waist, from there to above the knee, and the bare legs under that, each at its true height on the child as the camera sees it (`worn`), down to where a blue shoe may be as it is lifted; a colour is known by its share and not by how bright it is, for they walk through the shade of trees. The shirt’s red is more than 2.2 times its green; skin in warm shade is 2.0 times at the most)
    await open(p, 'oviraptors/anzu'); const dress = []; let bare;   // (by a river in plain daylight: the red desert dims a blue)
     for (const t of [2, 11]) { for (let k = 0; k < 8; k++) { await p.evaluate(t => { const c = document.querySelector('.fam-big'); delete c.dataset.shown; c.visit(t); }, t); await p.waitForFunction(() => document.querySelector('.fam-big').dataset.shown != null, null, { timeout: 60000, polling: 30 }); if (Math.abs(await p.evaluate(() => +document.querySelector('.fam-big').dataset.shown) - t) < 1) break; } dress.push({ ...await worn(), t: await p.evaluate(() => +document.querySelector('.fam-big').dataset.shown) }); bare ??= await worn(true); }   // (once that moment is really on the page)
    // (and a piece of the same picture as large, without them, has neither colour, whole or in any of its places: on the way, where there is only land; at the meeting it would lie over the animal, whose neck is blue)
    ok('the child is painted whole, in a striped shirt and blue shorts, walking and meeting', dress.every(d => d.shirt.red > 0.06 && d.shirt.blue < 0.01 && d.shorts.blue > 0.07 && d.legs.blue < 0.01 && d.legs.red < 0.01) && ['all', 'shirt', 'shorts', 'legs'].every(k => bare[k].red < 0.001 && bare[k].blue < 0.004), JSON.stringify([...dress, bare]));
    ok('the child is all on the page, walking and meeting', dress.every(d => d.x > 0.06 && d.x < 0.94 && d.top > 0.02 && d.foot < 0.99), JSON.stringify(dress));
    // (Evan, 24 Dec 2026: “the WHOLE landscape as its own character”: a real land, the same at the same moment, that goes by as they walk, with no fault from the painter)
    { const shot = async t => { await p.evaluate(t => { const c = document.querySelector('.fam-big'); delete c.dataset.shown; c.visit(t); }, t); await p.waitForFunction(() => document.querySelector('.fam-big').dataset.shown != null, null, { timeout: 60000, polling: 60 }); return p.evaluate(() => { const c = document.querySelector('.fam-big'), k = document.createElement('canvas'); k.width = k.height = 24; const g = k.getContext('2d'); g.drawImage(c, 0, 0, 24, 24); return { on: c.dataset.stage, d: [...g.getImageData(0, 0, 24, 24).data].filter((_, i) => i % 4 < 3) }; }); }, off = (a, b) => a.d.reduce((s, v, i) => s + Math.abs(v - b.d[i]), 0) / a.d.length; const A = await shot(2), B = await shot(24.5), n = new Set(A.d.map(v => v >> 3)).size;
      ok('they walk through a real land with its own light, and it goes by as they walk', A.on === 'true' && B.on === 'true' && n > 12 && off(A, B) > 4, JSON.stringify({ on: A.on, tones: n, moved: +off(A, B).toFixed(1) })); }
    // (they blink, and shut their eyes as the hand strokes them; a snake has no eyelids and never does. And each stands in its own kind of country: the lake woods of Liaoning, the dunes of Mongolia, the river woods of Hell Creek)
    const eyes = {}; for (const id of ['tyrannosaurs/tyrannosaurus-rex', 'sea-reptiles/mosasaurus', 'snakes/titanoboa', 'raptors/microraptor', 'raptors/velociraptor']) { await open(p, id); eyes[id.split('/')[1]] = await p.evaluate(() => { const c = document.querySelector('.fam-big'), L = []; for (let t = 9; t < 14; t += 0.1) L.push(c.meets(t).lid); return { shut: Math.max(...L), open: Math.min(...L), land: c.meets(1).land }; }); }
    ok('an animal shuts its eyes for a moment as the child strokes it, and opens them again; a snake, which has no eyelids, never does', ['tyrannosaurus-rex', 'mosasaurus', 'microraptor'].every(k => eyes[k].shut > 0.8 && eyes[k].open < 0.4) && eyes.titanoboa.shut === 0, JSON.stringify(eyes));
    ok('each animal is met in its own kind of country: Microraptor by a wooded lake, Velociraptor among dunes, T. rex by a river wood', eyes.microraptor.land === 'lake' && eyes.velociraptor.land === 'dry' && eyes['tyrannosaurus-rex'].land === 'river', JSON.stringify(eyes));
    // (Evan, 24 Dec 2026: “they all like the kid or are playful/indifferent”: each takes to the child in one of three ways, by its mood, and none is ever fierce with them)
    const ways3 = {}; for (const id of ['ankylosaurs/ankylosaurus', 'ankylosaurs/zuul', 'horned/triceratops']) { await open(p, id); ways3[id.split('/')[1]] = await p.evaluate(() => document.querySelector('.fam-big').meets(11).temper); }
    ok('an animal is fond of the child, playful with them or easy about them, and never fierce', ways3.ankylosaurus === 'fond' && ways3.zuul === 'playful' && ways3.triceratops === 'easy', JSON.stringify(ways3));
    ok('the page says that the child is pretend', /make-believe/.test(await p.evaluate(() => document.querySelector('.fam-credit').textContent)), '');
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.reload(); await p.waitForFunction(() => { const c = document.querySelector('.fam-big'); return c && c.dataset.solid === 'true' && c.dataset.touch; }, null, { timeout: 60000 }); await p.waitForTimeout(1200); const pic = () => p.evaluate(() => { const c = document.querySelector('.fam-big'); return c.toDataURL() + '|' + c.dataset.touch; }), a = await pic(); await p.waitForTimeout(900); const z = await pic();
    ok('for people who ask for less motion the picture holds still, with the child’s hand on the animal', a === z && +a.split('|')[1] > 0.9, a.split('|')[1] + ' ' + (a === z));
    ok('the visits raise no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close(); }
  // who each of them is (Evan, 24 Dec 2026: “every animal has a personality, behaviors, loops, and a purpose”; “they have to have character, and they have to have personality, but they also have to be based in science”).
  // The writing first, read here from content/characters itself: no idea twice, a gesture its body can make, a day that fits its food, a job with a paper. Then the page: all of it under the name, and each part marked imagined or known
  if (run('natures')) { const J = (...f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', ...f), 'utf8')), CH = Object.assign({}, ...fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'characters')).map(f => J('content', 'characters', f))), REFS = J('tools', 'source', 'refs.json'), LIFE = J('app', 'public', 'data', 'life.json'), F = J('app', 'src', 'content', 'families.json');
    const all = F.flatMap(f => f.members.map(m => ({ id: m.id, name: m.name, fam: f.id, c: CH[m.id] }))), who = all.filter(m => m.c), list = L => [L.length, L.slice(0, 6).join(' | ')].join(': ');
    ok('every member of every family (' + all.length + ') has a character', all.length >= 94 && who.length === all.length, all.filter(m => !m.c).map(m => m.id).join(' '));
    // (a gesture as nineteen poses from its start to its end, so that two can be laid over each other, the right way round or the other)
    const MV = ['turn', 'tip', 'nod', 'reach', 'raise', 'crouch', 'lean', 'tail', 'flag', 'paw', 'ear', 'gape', 'lid', 'puff'], sided = new Set(['turn', 'tip', 'lean', 'tail', 'paw']), poses = K => Array.from({ length: 19 }, (_, i) => { const t = K[K.length - 1][0] * (i + 1) / 20, k = Math.max(1, K.findIndex(q => q[0] >= t)), [a, p] = K[k - 1], [z, q] = K[k], s = (t - a) / (z - a); return MV.map(v => (p[v] || 0) * (1 - s) + (q[v] || 0) * s); });
    const apart = (a, z) => Math.min(...[1, -1].map(f => Math.sqrt(a.reduce((n, p, i) => n + p.reduce((m, v, j) => m + (v - z[i][j] * (sided.has(MV[j]) ? f : 1)) ** 2, 0), 0) / a.length)));
    const small = new Set('that with from them they their then when what this into until before after there where have your itself over'.split(' ')), words = s => new Set((s.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !small.has(w))), share = (a, z) => { const n = [...a].filter(w => z.has(w)).length; return n / Math.max(1, a.size + z.size - n); };
    const read = who.map(m => ({ ...m, pose: poses(m.c.tell.keys), tell: words(m.c.tell.says) })), twice = []; read.forEach((a, i) => read.slice(i + 1).forEach(z => { const why = a.c.pair.some(w => z.c.pair.includes(w)) ? 'the same word' : a.c.wants === z.c.wants ? 'the same wish' : share(a.tell, z.tell) > 0.34 ? 'the same habit' : apart(a.pose, z.pose) < 0.3 ? 'the same gesture' : JSON.stringify(a.c.loop) === JSON.stringify(z.c.loop) ? 'the same day' : a.c.job && z.c.job && a.c.job.says === z.c.job.says ? 'the same job' : ''; if (why) twice.push(a.id + ' and ' + z.id + ' have ' + why); }));
    ok('no two of them share a word of their pair, a wish, a habit, a gesture, a day or a job', !twice.length, list(twice));
    // (its own body: a snake has no paw to lift, an ichthyosaur no ears; of all these only the furred ones have ears that turn, and people have hands but no tail)
    const PARTS = { snakes: 'turn tip nod raise lean tail flag gape', 'sea-reptiles': 'turn tip nod reach raise crouch lean tail flag paw gape', humans: 'turn tip nod reach raise crouch lean paw lid', 'giant-mammals': MV.join(' ') }, cannot = who.flatMap(m => [...new Set(m.c.tell.keys.flatMap(k => Object.keys(k[1])))].filter(v => !(PARTS[m.fam] ? PARTS[m.fam].split(' ') : MV.filter(x => x !== 'ear')).includes(v)).map(v => m.id + ' has no ' + v));
    ok('every habit is made with parts that body has', !cannot.length, list(cannot));
    // (its food, from its own card in the atlas and not from the character: a plant-eater grazes or browses and never stalks, a hunter eats and never grazes. The short-faced bear eats berries too: its job says why, with two papers.
    // Those with no card, two snakes, a mosasaur and a Spinosaurus, are hunters. A swimmer swims, nothing without legs walks or digs, only the feathered preen and none of them wallows, and nobody wades in a desert that has no lake)
    const COAT = new Set([...F.filter(f => ['raptors', 'oviraptors'].includes(f.id)).flatMap(f => f.members.map(m => m.id)), 'yutyrannus', 'guanlong']), LEGS = ['graze', 'browse', 'wallow', 'preen', 'scratch', 'shake', 'dig', 'walk', 'patrol', 'wade', 'gather', 'drink', 'soar'], odd = who.flatMap(m => { const { d, hab = '' } = LIFE.find(x => x.id === m.id) || { d: 'pred' }, has = (...q) => m.c.loop.some(l => q.includes(l[0])), folk = m.fam === 'humans', bad = (c, w) => c ? [m.id + ' ' + w] : [];
      return [...bad(!folk && d === 'herb' && (!has('graze', 'browse') || has('stalk', 'feed')), 'eats plants, and its day does not say so'), ...bad(['pred', 'carn'].includes(d) && !has('feed'), 'never eats'), ...bad(['pred', 'carn'].includes(d) && has('graze', 'browse') && m.id !== 'arctodus-short-faced-bear', 'eats meat, and grazes'), ...bad(d === 'omni' && !has('feed', 'graze', 'browse'), 'never eats'), ...bad(m.fam === 'sea-reptiles' && !has('swim'), 'never swims'), ...bad(['snakes', 'sea-reptiles'].includes(m.fam) && has(...LEGS), 'has no legs for its day'), ...bad(m.fam !== 'sea-reptiles' && m.fam !== 'snakes' && has('soar'), 'cannot fly'), ...bad(has('preen') && !COAT.has(m.id), 'has nothing to preen'), ...bad(has('wallow') && COAT.has(m.id), 'would wallow in its feathers'), ...bad(/desert|dunes|arid scrub/i.test(hab) && !/lake|river/i.test(hab) && has('wade', 'wallow', 'swim'), 'wades in a desert')]; });
    ok('the day of every one of them fits what it ate and the body it had', !odd.length, list(odd));
    // (docs/ENGINE.md: “loops whose lengths do not divide each other, so the whole rarely repeats”: in a family side by side no two days last as long, or fit into each other)
    const beat = F.flatMap(f => { const L = f.members.filter(m => CH[m.id]).map(m => [m.id, CH[m.id].loop.reduce((n, l) => n + l[1], 0)]); return L.flatMap(([a, x], i) => L.slice(i + 1).filter(([, y]) => Math.max(x, y) % Math.min(x, y) === 0).map(([z, y]) => a + ' ' + x + ' s and ' + z + ' ' + y + ' s')); }); ok('no two days in a family are in step', !beat.length, list(beat));
    // (comfy, and dignity first: nothing frightening in what they are, want or do, nothing about how a person looks; and a sentence a child can read out)
    const said = m => [m.c.pair.join(' and '), m.c.wants, m.c.tell.says, m.c.likes || '', m.c.wary || ''], rough = who.filter(m => said(m).some(s => /\b(kills?|killing|attacks?|blood\w*|bites? (you|the child)|eats? you|chases? you|hates?|angry|furious)\b/i.test(s)) || m.fam === 'humans' && said(m).some(s => /\b(ugly|stupid|dim|primitive|savage|brutes?|hairy|smelly|ape-like|cave ?m[ae]n|grunts?)\b/i.test(s))).map(m => m.id), long = who.flatMap(m => [m.c.wants, m.c.tell.says, ...(m.c.job ? [m.c.job.says] : [])].flatMap(s => s.split(/(?<=[.?!]) /)).filter(s => s.split(' ').length > 24 || s.includes("'")).map(s => m.id + ': ' + s));
    ok('nothing in them would frighten a child or make fun of a person, and no sentence is long', !rough.length && !long.length, list([...rough, ...long]));
    const jobs = who.filter(m => m.c.job), loose = jobs.filter(m => !['documented', 'inferred'].includes(m.c.job.status) || !m.c.job.refs.length || m.c.job.refs.some(k => !REFS[k] || !REFS[k].doi)).map(m => m.id); ok('at least 72 of them have a job, each one found or worked out, and each with a verified paper', jobs.length >= 72 && !loose.length, jobs.length + ' ' + loose.join(' '));
    // the page, on a phone, for every one of them: under its name and above its family, which still stands on the first screen
    const errs = [], bad = [], ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); let i = 0;
    const seen = (p, id) => p.evaluate(id => { const q = s => document.querySelector(s), box = e => e.getBoundingClientRect(), N = q('.fam-nature'), S = q('.fam-story'), J = q('.fam-job'), bare = e => { const c = e.cloneNode(true); c.querySelectorAll('.badge, .fam-hid, .fam-said, b').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }, own = [...N.querySelectorAll('*')].filter(e => !e.closest('.fam-hid') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())), h = document.getElementById(N.getAttribute('aria-labelledby'));
      return { like: bare(q('.fam-like')), tell: bare(q('.fam-tell')), mark: [...S.querySelectorAll('.badge')].map(e => e.textContent).join(), job: J && bare(J), sure: J && [...J.querySelectorAll('.badge')].map(e => e.textContent).join(), dois: J ? [...J.querySelectorAll('a[href^="https://doi.org/"]')].map(a => a.getAttribute('href').slice(16)) : [], small: Math.min(...own.map(e => parseFloat(getComputedStyle(e).fontSize))), under: box(N).top >= box(q('.fam-go')).bottom - 1 && box(N).bottom <= box(q('.fam-row')).top + 1, first: Math.round(box(q('.fam-row [data-id="' + id + '"] b')).bottom), beside: (() => { const n = document.createRange(), a = q('.fam-go .fam-home'); n.selectNodeContents(q('.fam-go b')); const r = n.getBoundingClientRect(), z = a && box(a); return !z || r.right <= z.left - 4; })(), cut: q('.fam').scrollWidth > innerWidth || own.some(e => box(e).right > innerWidth + 0.5 || box(e).left < 0),
        voice: h && h.tagName === 'H2' && !!h.textContent.trim() && N.getAttribute('aria-live') === 'polite' && q('.fam-like').textContent.startsWith(q('.fam-say h2').textContent + '. ') && !!(N.compareDocumentPosition(q('.fam-row')) & 4) }; }, id);
    await Promise.all([0, 1, 2].map(async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); while (i < F.length) { const f = F[i++]; await p.goto(url + '#/family/' + f.id + '/' + f.members[0].id); await p.waitForSelector('.fam-nature', { timeout: 60000 });
      for (const m of f.members) { await p.evaluate(id => document.querySelector('.fam-row button[data-id="' + id + '"]').click(), m.id); await p.waitForFunction(n => document.querySelector('.fam-say h2').textContent === n, m.name, { timeout: 30000 }); const c = CH[m.id], g = await seen(p, m.id), like = c.pair[0][0].toUpperCase() + c.pair[0].slice(1) + ' and ' + c.pair[1] + '. ' + (m.id === 'sapiens' ? 'We want ' : f.id === 'humans' ? 'They want ' : 'It wants ') + c.wants + '.', why = [];
        if (g.like !== like) why.push('says “' + g.like + '”'); if (g.tell !== c.tell.says || g.mark !== 'Imagined') why.push('its habit is not there, or not marked imagined: ' + g.tell + ' ' + g.mark); if (c.job ? g.job !== c.job.says || g.sure !== c.job.status[0].toUpperCase() + c.job.status.slice(1) || g.dois.join() !== c.job.refs.map(k => REFS[k].doi).join() : g.job) why.push('its job, how sure it is, or its papers: ' + JSON.stringify([g.job, g.sure, g.dois]));
        if (!g.under || g.first > 844) why.push('not under its name with its family still on the first screen (' + g.first + ')'); if (g.small < 12 || g.cut) why.push('words of ' + g.small + ' px, or cut off'); if (!g.beside) why.push('its name runs into the button beside it'); if (!g.voice) why.push('a screen reader is not told whose they are'); if (why.length) bad.push(m.id + ' ' + why.join('; ')); } } await p.close(); }));
    ok('under the name of every one of them: what it is like, what it wants and its habit, marked imagined; its job, marked, with its papers, or nothing; its family still on a phone’s first screen; and said to a screen reader', !bad.length, list(bad)); await ctx.close();
    // (on a wide screen what is imagined stands on the left and what is known on the right; and each takes to the child as its character says: the moods on these three's own sheets would have said otherwise)
    const w = await b.newPage({ viewport: { width: 1280, height: 900 } }); w.on('pageerror', e => errs.push(e.message)); await w.goto(url + '#/family/horned/triceratops'); await w.waitForSelector('.fam-job'); const side = await w.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('.fam-story'), z = r('.fam-job'); return [Math.round(z.left - a.right), Math.round(z.top - a.top)]; }); ok('on a wide screen its job stands beside what it is like', side[0] >= 20 && Math.abs(side[1]) < 12, side.join());
    const took = {}; for (const id of ['tyrannosaurs/lythronax', 'spinosaurs/baryonyx', 'horned/torosaurus']) { await w.goto(url + '#/family/' + id); await w.waitForFunction(() => { const c = document.querySelector('.fam-big'); return c && c.meets && c.meets(1); }, null, { timeout: 60000, polling: 200 }); took[id.split('/')[1]] = await w.evaluate(() => document.querySelector('.fam-big').meets(11).temper); }
    ok('each takes to the child as its character says', Object.entries(took).every(([id, t]) => t === CH[id].temper) && new Set(Object.values(took)).size === 3, JSON.stringify(took));
    ok('their pages raise no errors', !errs.length, errs.slice(0, 3).join(' | ')); await w.close(); }
  if (run('family')) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    // the kept picture of a family's first animal is there soon and stays until the living one takes over: looked at in its pixels, not in what the page says of itself (25 Dec 2026: it was wiped two seconds after it came, and nobody but the eye saw)
    { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), q = await c.newPage(); await q.goto(url + '#/family/tyrannosaurs/tyrannosaurus-rex'); await q.waitForSelector('canvas.fam-big[data-still="true"]', { timeout: 20000 }).catch(() => {});
      const seen = await q.evaluate(async () => { const big = document.querySelector('canvas.fam-big'), k = document.createElement('canvas'); k.width = k.height = 8; const g = k.getContext('2d', { willReadFrequently: true }), out = [], t0 = performance.now(); if (!big) return out; while (performance.now() - t0 < 12000 && big.dataset.still === 'true') { g.clearRect(0, 0, 8, 8); g.drawImage(big, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 250) n++; out.push(n); await new Promise(r => setTimeout(r, 250)); } return out; });
      ok('a family opens on a picture of its animal, and the picture stays until the living one is there', seen.length > 0 && Math.min(...seen) === 64, JSON.stringify(seen.slice(0, 40))); await c.close(); }
    const F = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'content', 'families.json'), 'utf8')), all = F.flatMap(f => f.members);
    // (whoever has a card that knows its scene is known by that scene too, under its fuller name there; and people lead to their family)
    { const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'dioramas.json'), 'utf8')), life = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'life.json'), 'utf8')), lost = life.flatMap(x => (x.sc || []).filter(h => !((D.find(d => d.id === h.id) || { cast: [] }).cast.find(c => c.name === h.who) || {}).card).map(h => h.who + ' in ' + h.id));
      ok('an animal whose card leads to a scene is led back to from that scene', !lost.length, lost.slice(0, 6).join(', '));
      await p.goto(url + '#/diorama/denisova/at/0.1?who=Neanderthals'); await p.waitForSelector('.dio-fam canvas[data-drawn]', { timeout: 60000 }); await p.locator('.dio-fam').tap(); await p.waitForSelector('.fam-big[data-drawn]', { timeout: 20000 }); const h = await p.evaluate(() => ({ at: location.hash, n: document.querySelectorAll('.fam-row li button').length, home: document.querySelector('.fam-home').dataset.home, when: document.querySelector('.fam-when').textContent })); ok('a Neanderthal in the cave leads to the whole human family, twenty-four of them, and back to the cave', h.at === '#/family/humans/neanderthal' && h.n === 24 && h.home === 'denisova' && h.when === '400,000 to 40,000 years ago', JSON.stringify(h)); }
    await p.goto(url + '#/diorama/hellcreek/at/66.5/above?who=Tyrannosaurus%20rex'); await p.waitForSelector('.dio-fam canvas[data-drawn]', { timeout: 60000 }); await p.locator('.dio-fam').tap(); await p.waitForSelector('.fam-big[data-drawn]', { timeout: 20000 });
    const one = await p.evaluate(() => ({ hash: location.hash, who: document.querySelector('.fam-say h2').textContent, n: document.querySelectorAll('.fam-row li button').length, wide: document.documentElement.scrollWidth <= innerWidth }));
    ok('a scene’s animal leads to its whole family in one more tap, at that animal', one.hash === '#/family/tyrannosaurs/tyrannosaurus-rex' && one.who === 'Tyrannosaurus rex' && one.n === F[0].members.length && one.wide, JSON.stringify(one));
    // (Evan, 22 Dec 2026: “It can't be like a cardboard cutout floating around”: they walk, and a foot on the ground stays where it was put)
    { const G = await import('file://' + path.join(__dirname, '..', 'src', 'creatures', 'gait.ts')), rex = { plan: 'theropod', hip: 0.298, len: 12.3 }; let slip = 0; for (const s of [rex, { plan: 'quad', hip: 0.3, body: 0.3, len: 8 }]) { const a = G.swing(s), st = G.strideOf(s); for (let p = 0; p < G.DUTY - 0.01; p += 0.01) slip = Math.max(slip, Math.abs(G.foot(p, a, 0.1).x + p * st - a), G.foot(p, a, 0.1).y); }
      const v = G.pace(rex), steps = v / (G.strideOf(rex) * rex.len) * 2; ok('a planted foot does not slide, and T. rex walks as its paper says (0.8 to 1.64 m a second, 0.41 to 0.84 steps a second)', slip < 1e-9 && v > 0.8 && v < 1.64 && steps > 0.41 && steps < 0.84, slip + ' ' + v.toFixed(2) + ' ' + steps.toFixed(2));
      const still = []; for (const f of F) { await p.goto(url + '#/family/' + f.id + '/' + f.members[0].id); await p.waitForSelector('.fam-big[data-drawn]'); await p.waitForFunction(() => +document.querySelector('.fam-big').dataset.go === 1, null, { timeout: 60000 }); /* (they walk 11.5 seconds of every 25, since the child's visits: wait a whole round and more) */ const n = await p.evaluate(async () => { const c = document.querySelector('.fam-big'), go = () => +c.dataset.go > 0.9, pic = () => c.getContext('2d').getImageData(0, Math.round(c.height * 0.45), c.width, Math.round(c.height * 0.5)).data, t0 = performance.now(); let best = 0;
          while (performance.now() - t0 < 45000) { if (!go()) { await new Promise(r => setTimeout(r, 100)); continue; } const a = pic(), was = +c.dataset.shown; for (let k = 0; k < 40 && +c.dataset.shown - was < 0.35; k++) await new Promise(r => setTimeout(r, 100)); if (!go() || +c.dataset.shown - was < 0.35) continue; const b = pic(); let m = 0; for (let q = 0; q < a.length; q += 4) if (Math.abs(a[q] - b[q]) > 20) m++; best = Math.max(best, m / (a.length / 4)); if (best >= 0.01) break; } return best; }); /* (two pictures at least 0.35 of its own seconds apart, both while it walks: a machine without a graphics chip paints one a second at first, and by the wall clock the same picture was looked at twice) */ if (n < 0.01) still.push(f.id + ' ' + n.toFixed(4)); }
      ok('every family walks, slithers or swims, over ground that passes', !still.length, still.join(', ')); }
    // (Evan, 22 Dec 2026: “they have to have character”: within a family no two two-legged or four-legged animals hold the same stance)
    { const C = path.join(__dirname, '..', 'src', 'creatures'), src = ['sheets.ts', 'cast.ts', ...fs.readdirSync(path.join(C, 'kin')).map(f => 'kin/' + f)].flatMap(f => fs.readFileSync(path.join(C, f), 'utf8').split('\n')), same = []; for (const f of F.filter(f => !['snakes', 'sea-reptiles'].includes(f.id))) { const seen = {}; for (const m of f.members) { const l = src.find(x => x.includes("id: '" + m.id + "'")) || '', g = k => (l.match(new RegExp('\\b' + k + ": '?([-\\w.]+)")) || [])[1] || ''; const k = ['bow', ...(f.tall ? ['tool', 'gest'] : []), 'tip', 'squat', 'spread', 'neckUp', 'pitch', 'tailUp', 'step', 'nest'].map(g).join('|'); if (seen[k]) same.push(m.id + ' = ' + seen[k]); seen[k] = m.id; } }
      ok('no two animals of a family stand the same way', !same.length, same.join(', ')); }
    // (from the first screen: “Animals” beside “Scenes”, then a family)
    await p.goto(url); await p.waitForSelector('.scenes-t.two', { timeout: 120000 }); await p.locator('.scenes-t.two button').nth(1).tap(); await p.waitForFunction(() => { const L = [...document.querySelectorAll('[data-family] .tile img')]; return L.length > 8 && L.every(i => i.complete && i.naturalWidth > 100); }); const doors = await p.evaluate(() => { const u = document.querySelector('.scenes ul'); return u.scrollLeft < 2 ? u.children.length : -1; }); await p.locator('[data-family="snakes"]').tap(); await p.waitForSelector('.fam-big[data-drawn]', { timeout: 20000 });
    ok('two taps from the first screen open any family', doors === F.length && await p.evaluate(() => document.querySelector('.fam-say h2').textContent) === 'Titanoboa', String(doors));
    const bad = []; for (const f of F) { await p.goto(url + '#/family/' + f.id + '/' + f.members[0].id); await p.waitForSelector('.fam-big[data-drawn]');
      for (const m of f.members) { await p.locator('.fam-row button[data-id="' + m.id + '"]').click(); await p.waitForSelector('.fam-row canvas[data-id="' + m.id + '"][data-drawn]', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(60);
        const got = await p.evaluate(id => { const ink = c => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let n = 0, e = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) { n++; if (y < 2 || x < 2 || x > c.width - 3) e++; }
            // (and in one piece: a tail's fan once hung in the air behind the smallest ones, where a coarse body had lost the thin end of the tail)
            const W = c.width, on = new Uint8Array(W * c.height); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 130 ? 1 : 0; let all = 0, most = 0; for (let i = 0; i < on.length; i++) if (on[i] === 1) { let q = [i], z = 0; on[i] = 2; while (q.length) { const j = q.pop(); z++; for (const k of [j - 1, j + 1, j - W, j + W, j - W - 1, j - W + 1, j + W - 1, j + W + 1]) if (on[k] === 1) { on[k] = 2; q.push(k); } } all += z; most = Math.max(most, z); } return [n, e, all ? +(most / all).toFixed(2) : 0]; };
          const li = document.querySelector('.fam-row canvas[data-id="' + id + '"]'), box = document.querySelector('.fam-row button[data-id="' + id + '"]').getBoundingClientRect();
          return { who: document.querySelector('.fam-say h2').textContent, on: document.querySelectorAll('.fam-row [aria-pressed=true]').length, ink: ink(li), w: box.width, h: box.height, how: document.querySelectorAll('.fam-how .badge').length, papers: document.querySelectorAll('.fam-how a[href^="https://doi.org/"]').length }; }, m.id);
        if (got.who !== m.name || got.on !== 1 || got.ink[0] < 40 || got.ink[1] > 0 || got.ink[2] < 0.97 || got.w < 44 || got.h < 44 || got.how !== m.how.length || got.papers < got.how || !got.how) bad.push(m.id + ' ' + JSON.stringify(got)); } }
    ok('every member of every family (' + all.length + ') is drawn whole and in one piece in its row, answers a touch, and shows its facts with how sure each is and its paper', !bad.length, bad.slice(0, 4).join(' | '));
    // (and whole all the while it is awake, not only at the moment looked at above: touched, the two who carry a spear laid it on the ground behind them, and it was cut off at the picture's left edge. The page's clock is set by hand, a quarter of a second at a time, so that a slow machine sees the same moments as a quick one)
    { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), q = await c.newPage(), cut = []; await q.clock.install(); await q.goto(url + '#/family/humans/sahelanthropus'); await q.waitForSelector('.fam-big[data-drawn]', { timeout: 60000 }); await q.addStyleTag({ content: '.fam-big, .fam-more { display: none !important }' });   /* (only the row is painted) */
      await q.clock.pauseAt(await q.evaluate(() => Date.now() + 1000)); for (const id of ['heidelbergensis', 'neanderthal']) { await q.locator('.fam-row button[data-id="' + id + '"]').click(); await q.waitForSelector('.fam-row canvas[data-id="' + id + '"][data-drawn]', { timeout: 30000 });
        const look = () => q.evaluate(id => { const c = document.querySelector('.fam-row canvas[data-id="' + id + '"]'), W = c.width, d = c.getContext('2d').getImageData(0, 0, W, c.height).data; let e = 0, h = 0; for (let i = 0; i < d.length / 4; i++) { h = (h * 31 + d[i * 4] + d[i * 4 + 3]) | 0; const x = i % W; if (d[i * 4 + 3] > 200 && (i < W * 2 || x < 2 || x > W - 3)) e++; } return [e, h]; }, id);
        const kept = (await look())[1]; for (let i = 0; i < 400 && (await look())[1] === kept; i++) { await q.waitForTimeout(100); await q.clock.runFor(20); }   /* (until the living one stands where the kept picture was: its clock all but stands meanwhile, so that it is not asleep again before it has been painted) */
        const seen = new Set(); let e = 0; for (let t = 0; t < 7000; t += 250) { await q.clock.runFor(250); const l = await look(); e = Math.max(e, l[0]); seen.add(l[1]); } if (e || seen.size < 6) cut.push(id + ' ' + e + ' px at the edge, ' + seen.size + ' pictures'); }
      ok('touched, those who carry a spear stay whole in their small picture all the while they are awake', !cut.length, cut.join(', ')); await c.close(); }
    // (Evan, 23 Dec 2026: “the family view would include the updated models, not the old cutout drawings”)
    const flat = []; for (const f of F) { await p.goto(url + '#/family/' + f.id + '/' + f.members[0].id); for (const m of f.members) { await p.locator('.fam-row button[data-id="' + m.id + '"]').click(); if (!await p.waitForFunction(id => { const r = document.querySelector('.fam-row canvas[data-id="' + id + '"]'), h = document.querySelector('.fam-big'); return r && r.dataset.solid === 'true' && h.dataset.id === id && h.dataset.solid === 'true'; }, m.id, { timeout: 15000 }).then(() => 1, () => 0)) flat.push(m.id); } }
    ok('every one of them, large and in its row, is the solid animal of the scenes, never the flat drawing', !flat.length, flat.join(', '));
    const say = await p.locator('.fam-true').innerText(), credit = await p.locator('.fam-credit').innerText(); ok('the page says the sizes are true, that most of them never met, and that the colours are imagined', /True sizes/.test(say) && /never met/.test(say) && /imagined/.test(credit), say);
    const life = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'life.json'), 'utf8')), off = []; await p.goto(url + '#/family/tyrannosaurs');
    for (const f of F) { await p.goto(url + '#/family/' + f.id); await p.waitForSelector('.fam-row'); for (const m of await p.evaluate(() => [...document.querySelectorAll('.fam-row li button')].map(x => ({ id: x.dataset.id, len: parseFloat(x.querySelector('small').textContent) })))) { const x = life.find(l => l.id === m.id); if (x && x.len && x.lk !== 't' && x.lk !== 's' && x.lk !== 'w' && Math.abs(x.len / m.len - 1) > 0.2) off.push(m.id + ' ' + m.len + ' drawn, ' + x.len + ' on its card'); } }
    ok('each is drawn within a fifth of the length on its own card', !off.length, off.join(' | '));
    const moves = async q => { const s = () => q.evaluate(() => document.querySelector('.fam-big').toDataURL()); const a = await s(); await q.waitForTimeout(1300); return a !== await s(); };
    const alive = await moves(p); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(url + '#/family/raptors/velociraptor'); await p.reload(); await p.waitForSelector('.fam-big[data-drawn]'); await p.waitForTimeout(300); const held = await moves(p);
    // (and, the same day: “the way that the fur … they don't look right”: a furred or feathered animal wears a coat of strands, a scaly one does not)
    // (measured on the outline of the back: strands stand up from it, scales do not. Until 24 Dec 2026 this compared grain inside the body, which a scaly skin has too now that it is made of its own texture pack)
    const rough = async id => { await p.goto(url + '#/family/' + id); await p.reload(); await p.waitForSelector('.fam-row [aria-pressed=true] canvas[data-solid="true"]', { timeout: 30000 }); await p.waitForFunction(() => { const c = document.querySelector('.fam-row [aria-pressed=true] canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n > 400; }, null, { timeout: 20000 }); return p.evaluate(() => { const c = document.querySelector('.fam-row [aria-pressed=true] canvas'), w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, top = []; for (let x = 0; x < w; x++) { let y = 0; while (y < h && d[(y * w + x) * 4 + 3] < 20) y++; if (y < h) top.push(y); } const a = top.slice(Math.round(top.length * 0.2), Math.round(top.length * 0.6)); let s = 0; for (let i = 1; i < a.length - 1; i++) s += Math.min(6, Math.abs(a[i - 1] - 2 * a[i] + a[i + 1])); return s / a.length; }); };
    await p.emulateMedia({ reducedMotion: 'reduce' }); /* (still, each is painted with its whole coat, however slow the machine) */ const furs = [await rough('giant-mammals/woolly-mammoth'), await rough('giant-mammals/giant-ground-sloth'), await rough('tyrannosaurs/tyrannosaurus-rex')]; await p.emulateMedia({ reducedMotion: 'no-preference' }); ok('a mammoth and a ground sloth wear real hair, strand by strand, and a scaly tyrannosaur has none', Math.min(furs[0], furs[1]) > 0.3 && furs[2] < 0.12 && Math.min(furs[0], furs[1]) > furs[2] * 4, furs.map(v => v.toFixed(2)).join(' '));
    ok('the creature breathes and looks about, and holds still for people who ask for less motion', alive && !held, JSON.stringify({ alive, held }));
    // (24 Dec 2026: “Needs to run smoothly in browser”: a page of a family opens with pictures kept as files, app/scripts/meet.cjs; the rows cost nothing until they are touched)
    { const M = path.join(__dirname, '..', 'public', 'meet'), at = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'small.json'), 'utf8')), no = []; for (const f of F) for (const m of f.members) for (const n of [m.id + '.webp', m.id + '-small.webp']) if (!fs.existsSync(path.join(M, n)) || !at[m.id]) no.push(n); for (const n of [...F.map(f => f.members[0].id + '-bust'), 'kid', 'kid-swims']) if (!fs.existsSync(path.join(M, n + '-small.webp')) || !at[n]) no.push(n);
      ok('every animal of every family has its two pictures kept (node app/scripts/meet.cjs paints what is missing)', !no.length, no.slice(0, 6).join(', '));
      await p.goto('about:blank'); await p.goto(url + '#/family/raptors/velociraptor'); const first = await p.waitForFunction(() => { const c = document.querySelector('.fam-big'); return c && (c.dataset.drawn ? 'living' : c.dataset.still === 'true' && 'still'); }, null, { timeout: 60000, polling: 'raf' }).then(h => h.jsonValue()); await p.waitForSelector('.fam-big[data-drawn]', { timeout: 60000 }); const gone = await p.evaluate(() => document.querySelector('.fam-big').dataset.still);
      ok('a still picture of the animal in its land is there before the living one, which then takes its place', first === 'still' && gone === 'false', first + ' ' + gone);
      const who = '.fam-row canvas[data-id="deinonychus"]'; await p.waitForSelector(who + '[data-drawn]'); const one = () => p.evaluate(q => document.querySelector(q).toDataURL(), who), a = await one(); await p.waitForTimeout(1500); const b0 = await one(); await p.locator('.fam-row button[data-id="deinonychus"]').tap(); const woke = await p.waitForFunction(([q, a]) => document.querySelector(q).toDataURL() !== a, [who, a], { timeout: 30000, polling: 200 }).then(() => true, () => false);
      ok('the small ones in the row hold still until one is touched, and then it comes alive', a === b0 && woke, JSON.stringify({ still: a === b0, woke })); }
    ok('the family pages raise no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close(); }
  // Who’s coming? (docs/PARTY.md; Evan, 24 Dec 2026: “The kid should be able to be a boy or a girl too”; a dog, and a little one, “so all three can walk and interact”). What is chosen stays on the device
  // (in three parts, so that each can be asked for by itself: who comes, how one of them looks, and what was kept)
  const coming = async about => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = [], sent = [], NAME = 'Quillfeather', at = url + '#/family/tyrannosaurs/tyrannosaurus-rex'; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => sent.push(r.url() + ' ' + JSON.stringify(r.headers()) + ' ' + (r.postData() || '')));
    const KEY = 'before-us-walkers', open = async () => { await p.waitForSelector('.wk-ask', { timeout: 60000 }); /* (the living picture, whose words say who comes, arrives behind the button) */ await p.waitForSelector('canvas.fam-big', { timeout: 60000 }); if (!await p.locator('.wk-sheet').count()) await p.locator('.wk-ask').tap(); await p.waitForSelector('.wk-sheet .wk-parts'); /* (the looks are a file of their own, and may come a moment after the sheet) */ }, tap = who => p.locator('.wk-yes input[data-who="' + who + '"]').tap(), choose = async (group, name) => { await p.getByRole('radio', { name, exact: true }).and(p.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio')).tap(); };
    // who is said to come: on the sheet, in the row of true sizes, among the heads on the button, in the picture's own words, and as it is kept
    const now = () => p.evaluate(K => { let q = null; try { q = JSON.parse(localStorage.getItem(K) || 'null'); } catch { /* something broken was put there on purpose */ } if (!q || !Array.isArray(q.kids)) q = null; const on = [...document.querySelectorAll('.wk-yes input')].filter(i => i.checked).map(i => i.dataset.who).join(), row = [...document.querySelectorAll('.fam-row [data-walker]')]; return { on, row: row.map(e => e.dataset.walker).join(), tall: row.map(e => e.querySelector('small').textContent).join(), heads: [...document.querySelectorAll('.wk-ask .wk-head')].map(e => e.dataset.who).join(), label: document.querySelector('.fam-big').getAttribute('aria-label'), says: (document.querySelector('.wk-says') || {}).textContent || '', kept: q && [...q.kids, ...(q.dog ? [q.dog] : [])].join(), credit: document.querySelector('.fam-credit').textContent }; }, KEY), all = (q, who) => q.on === who && q.row === who && q.heads === who && (q.kept == null || q.kept === who);
    const PARTS = ['Face', 'Hair', 'Clothes', 'Hat'], turn = part => p.getByRole('tab', { name: part, exact: true }).tap(), press = part => p.evaluate(t => document.querySelector('.wk-parts [data-part="' + t + '"]').click(), part).then(() => p.waitForSelector('.wk-parts [data-part="' + part + '"][aria-selected=true]')), each = async (f, go = press) => { const L = {}; for (const part of PARTS) { await go(part); L[part] = await f(part); } await go('Face'); return L; };
    await p.goto(at); await open(); let q = await now(); if (about === 'walkers') { ok('the first time, the big one and the middle one come, with no dog, and they stand in the row at their true heights', all(q, 'big,middle') && q.tall === '1.3 m,1.1 m' && q.kept == null, JSON.stringify(q));
    ok('they are a girl and a boy until the reader says otherwise', await p.getByRole('radio', { name: 'Girl', exact: true }).isChecked() && (await p.locator('.wk-face[data-who=middle]').tap(), await p.getByRole('radio', { name: 'Boy', exact: true }).isChecked()));
    // a part at a time (the face, the hair, what is worn outside, the hat), so that there are few things to look at: each fits the phone, leaves the picture to be seen, is big enough for a small finger and is called by a plain word
    const fits = await each(() => p.evaluate(() => { const s = document.querySelector('.wk-sheet'), a = s.getBoundingClientRect(), h = document.querySelector('.fam-hero').getBoundingClientRect(), top = Math.max(0, h.top), low = Math.min(h.bottom, innerHeight); return { over: +(1 - (Math.min(low, a.top) - top) / h.height).toFixed(2), inside: a.top >= 0 && a.bottom <= innerHeight + 1 && a.left >= 0 && a.right <= innerWidth, whole: s.scrollHeight <= s.clientHeight + 1, wide: document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.wk-parts button')].every(b => [...b.children].every(c => c.getBoundingClientRect().right <= b.getBoundingClientRect().right && c.getBoundingClientRect().left >= b.getBoundingClientRect().left)), tall: Math.round(a.height) }; }), turn), F = Object.values(fits); ok('the sheet fits a phone whole, whatever is being chosen, keeps its size, and leaves more than half of the picture to be seen', F.every(q => q.over < 0.5 && q.inside && q.whole && q.wide && q.tall === F[0].tall), JSON.stringify(fits));
    const small = await each(() => p.evaluate(() => [...document.querySelectorAll('.wk-ask, .wk-sheet button, .wk-sheet input')].map(e => { const r = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') || [...(e.labels || [])].map(l => l.textContent).join(' ') || e.textContent).trim(), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }))), same = 1 + 2 + 10 + 4, count = Object.values(small).map(a => a.length - same).join(), poor = Object.values(small).flat().filter(e => !e.n || e.w < 44 || e.h < 44);
    ok('everything there is to touch in it (' + count + ' things, and ' + same + ' that stay) has a name and is 44 pixels or more', count === '11,24,10,4' && !poor.length && Object.values(small).every(a => new Set(a.map(e => e.n)).size > a.length - 8), JSON.stringify([count, poor]));
    const groups = (await each(() => p.evaluate(() => [...document.querySelectorAll('.wk-panel [role=radiogroup]')].map(g => ({ g: g.getAttribute('aria-label'), n: [...g.querySelectorAll('input')].map(i => i.getAttribute('aria-label') || i.labels[0].textContent) }))))); const G = Object.values(groups).flat(); ok('skin, hair, clothes and hats are groups of choices, each called by a plain word of its own', G.map(g => g.g).join('|') === 'Skin|A girl or a boy|How the hair is worn|Hair colour|What to wear|Shirt|Hat' && G.every(g => new Set(g.n).size === g.n.length && g.n.every(n => /^[A-Z][a-z]+( [a-z]+)*$/.test(n))), JSON.stringify(G));
    await tap('middle'); q = await now(); ok('the big one can go alone', all(q, 'big') && /The child who walks along is make-believe/.test(q.credit), JSON.stringify(q));
    await tap('big'); q = await now(); ok('somebody always comes', all(q, 'big') && /Somebody has to go/.test(q.says), JSON.stringify(q));
    await tap('little'); await tap('big'); q = await now(); ok('the little one never goes alone: asked to stay at home, the big one still comes, and the page says why, kindly', all(q, 'big,little') && q.says === 'The little one needs somebody bigger to hold on to.', JSON.stringify(q));
    await p.evaluate(([K]) => localStorage.setItem(K, JSON.stringify({ kids: ['little'], dog: null, looks: {} })), [KEY]); await p.reload(); await open(); q = await now(); ok('nor is one kept so: with the little one alone, the big one comes too', all({ ...q, kept: null }, 'big,little'), JSON.stringify(q));
    await tap('stuart'); q = await now(); const one = all(q, 'big,little,stuart') && /Stuart/.test(q.label) && /the dog who walk along are make-believe/.test(q.credit); await tap('declan'); const q2 = await now(); ok('a dog comes when asked, and one dog at a time: the second takes the first one’s place, and the page says so', one && all(q2, 'big,little,declan') && /One dog at a time/.test(q2.says) && /Declan/.test(q2.label) && !/Stuart/.test(q2.label), JSON.stringify([q, q2]));
    await tap('declan'); ok('and it can stay at home', all(await now(), 'big,little')); await tap('declan'); await tap('middle'); await p.reload(); await open(); q = await now(); ok('everybody who was asked to come is there again when the page is opened anew', all(q, 'big,middle,little,declan'), JSON.stringify(q)); }
    // (what was painted since, in its order: the big one's head on the sheet, the large picture; and wait until both have been still for a second)
    const marks = () => p.evaluate(() => { window.__marks = []; window.__watch?.disconnect(); const W = window.__watch = new MutationObserver(L => { for (const m of L) window.__marks.push(m.target.classList.contains('fam-big') ? 'picture' : 'head'); }); W.observe(document.querySelector('.fam-big'), { attributes: true, attributeFilter: ['data-shown'] }); W.observe(document.querySelector('.wk-face[data-who=big] canvas'), { attributes: true, attributeFilter: ['data-drawn'] }); }), settled = async () => { await p.waitForFunction(() => document.querySelector('.fam-big')?.dataset.drawn && document.querySelector('.wk-face[data-who=big] canvas')?.dataset.drawn, null, { timeout: 60000 }); for (let i = 0; i < 40; i++) { await marks(); await p.waitForTimeout(1200); if (!await p.evaluate(() => window.__marks.length)) return; } };
    if (about === 'walkers-looks') { await p.evaluate(([K]) => localStorage.setItem(K, JSON.stringify({ kids: ['big', 'middle'], dog: null, looks: {} })), [KEY]); await p.reload(); await open();
    // how one of them looks, and what they are called
    await p.locator('.wk-face[data-who=big]').tap(); await choose('A girl or a boy', 'Boy'); await choose('Skin', 'Dark brown'); await turn('Hair'); await choose('Hair colour', 'Red'); await choose('How the hair is worn', 'Braids'); await turn('Clothes'); await choose('Shirt', 'Purple'); await turn('Face'); await p.locator('.wk-name').tap();
    // the ring goes round the whole of what is chosen, words and all, and never runs into them; and T. rex stays on one line
    { await turn('Clothes'); const r = await p.evaluate(() => [...document.querySelectorAll('.wk-of.tile label')].map(l => { const w = document.createRange(), b = l.getBoundingClientRect(); w.selectNodeContents(l.querySelector('small')); const a = w.getBoundingClientRect(), on = l.querySelector('input').checked, ring = e => getComputedStyle(e).boxShadow !== 'none'; return [on === ring(l), !ring(l.querySelector('i')), Math.min(a.left - b.left, b.right - a.right, b.bottom - a.bottom) >= 3.5]; })); ok('the ring of what is chosen goes round its words, not into them', r.length > 3 && r.every(q => q.every(Boolean)), JSON.stringify(r)); ok('T. rex is never parted at the end of a line', await p.evaluate(() => /T\.\u00a0rex/.test(document.querySelector('.fam-head p').textContent))); await turn('Face'); await p.locator('.wk-name').tap(); }
    // (a name is only said: while it is typed the large picture is not painted again, which on a slow device was two seconds for every letter)
    await settled(); await marks(); await p.locator('.wk-name').pressSequentially('  ' + NAME + 'er'); await p.locator('.wk-name').blur(); await p.waitForTimeout(600); { const m = await p.evaluate(() => window.__marks); ok('typing a name paints nobody again', !m.length, m.join()); }
    const look = async () => { const l = await p.evaluate(K => { const l = JSON.parse(localStorage.getItem(K)).looks; return { big: [l.big.as, l.big.skin, l.big.hair, l.big.style, l.big.shirt, l.big.name].join(), extra: [l.big.freckles, l.big.wear, l.big.print, l.big.hat].join(), middle: l.middle.as, name: (document.querySelector('.wk-name') || {}).value }; }, KEY), shown = Object.values(await each(() => p.evaluate(() => [...document.querySelectorAll('.wk-panel input:checked')].map(i => i.getAttribute('aria-label') || i.labels[0].textContent)))).flat().join(); return { ...l, shown }; }, l1 = await look(); ok('a girl can be made a boy, with the skin, the hair and the shirt the reader picks, and nobody else changes', l1.big.startsWith('boy,4,5,4,4') && l1.middle === 'boy' && l1.extra === '0,0,0,0' && l1.shown === 'Dark brown,Boy,Braids,Red,Shirt and shorts,Purple,No hat', JSON.stringify(l1));
    ok('two taps from the page change something', await (async () => { await p.getByText('Done', { exact: true }).tap(); const kept = () => p.evaluate(K => JSON.parse(localStorage.getItem(K)).looks.big.skin, KEY), a = await kept(); await p.locator('.wk-ask').tap(); await p.locator('.wk-of input').nth(1).tap(); const z = await kept(); await choose('Skin', 'Dark brown'); return a !== z && a === await kept(); })());
    // freckles, winter clothes, small dinosaurs and hats: each is kept, shown and there again; the child in the row and the heads are painted anew for each
    { const order = {}, first = async (what, f) => { await settled(); await marks(); await f(); await p.waitForFunction(() => window.__marks.includes('picture'), null, { timeout: 60000, polling: 100 }).catch(() => {}); await p.waitForTimeout(3000); order[what] = await p.evaluate(() => window.__marks.join()); }, face = '.wk-face[data-who=big] canvas', head = async was => { await p.waitForFunction(([q, w]) => document.querySelector(q).toDataURL() !== w, [face, was || ''], { timeout: 45000, polling: 200 }).catch(() => {}); return p.evaluate(q => document.querySelector(q).toDataURL(), face); }, pics = [await head()], next = async (part, f) => { await turn(part); await f(); pics.push(await head(pics.at(-1))); }; await next('Face', () => first('freckles', () => p.getByRole('checkbox', { name: 'Freckles', exact: true }).tap())); await next('Hair', async () => { await choose('How the hair is worn', 'Shaggy'); await choose('Hair colour', 'Copper red'); }); await next('Clothes', () => choose('What to wear', 'Winter clothes')); const jackets = await p.getByRole('radiogroup', { name: 'Jacket', exact: true }).getByRole('radio').count(), low = await p.evaluate(() => { const s = document.querySelector('.wk-sheet'); return s.scrollHeight <= s.clientHeight + 1 && [...document.querySelectorAll('.wk-panel input')].every(i => { const r = i.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }); }); await next('Clothes', () => first('jacket', () => choose('Jacket', 'Dinosaurs on blue'))); await next('Hat', () => choose('Hat', 'Dinosaur hat')); const l = await look(); await p.reload(); await open(); await p.locator('.wk-face[data-who=big]').tap(); const l3 = await look();
      ok('freckles, a shaggy head of copper hair, a winter jacket with small dinosaurs and a dinosaur hat can be chosen, and are there again', jackets === 9 && low && l.extra === '1,1,2,3' && l.big.startsWith('boy,4,6,6,4') && l.shown === 'Dark brown,Freckles,Boy,Shaggy,Copper red,Winter clothes,Dinosaurs on blue,Dinosaur hat' && l3.shown === l.shown && l3.extra === l.extra, JSON.stringify([jackets, low, l, l3])); ok('the head changes with each of them', new Set(pics).size === pics.length, String(new Set(pics).size + ' of ' + pics.length)); /* (counted, not timed: a colour needs no new body, so the head has it before the large picture has been painted again) */ ok('and at once: with a new colour the head comes first, then the large picture, painted once and not again and again while they get ready', Object.values(order).length === 2 && Object.values(order).every(o => /^(head,)+picture$/.test(o)), JSON.stringify(order));
      await turn('Hair'); await choose('How the hair is worn', 'Braids'); await choose('Hair colour', 'Red'); await turn('Hat'); await choose('Hat', 'No hat'); await turn('Clothes'); await choose('Jacket', 'Purple'); await choose('What to wear', 'Shirt and shorts'); await turn('Face'); await p.getByRole('checkbox', { name: 'Freckles', exact: true }).tap(); }
    await p.reload(); await open(); await p.locator('.wk-face[data-who=big]').tap(); const l2 = await look(); q = await now(); ok('all of it is there again when the page is opened anew', l2.big === l1.big && l2.shown === l1.shown && all(q, 'big,middle'), JSON.stringify([l2, q]));
    const seen = await p.evaluate(N => ({ row: document.querySelector('.fam-row [data-walker=big] b').textContent === N, face: document.querySelector('.wk-face[data-who=big] b').textContent === N, pic: document.querySelector('.fam-big').getAttribute('aria-label').includes(N), note: /Names stay on this device\./.test(document.querySelector('.wk-looks').textContent), typing: document.querySelectorAll('.wk-sheet input:not([type=radio]):not([type=checkbox]), .wk-sheet textarea').length }), NAME); ok('a name, twelve letters at most, is shown on this device, and is the only thing to type', l2.name === NAME && seen.row && seen.face && seen.pic && seen.note && seen.typing === 1, JSON.stringify([l2.name, seen]));
    ok('the name is in no request and not in the address', sent.length > 5 && !sent.some(s => /quillfeather/i.test(decodeURIComponent(s.replace(/%(?![0-9a-f]{2})/gi, '')))) && !/quillfeather/i.test(await p.evaluate(() => location.href + document.title + document.cookie)), String(sent.length));
    // by the keyboard alone: the arrows move among the colours, not from animal to animal; Escape puts the sheet away, not the page, and gives the button back
    await p.keyboard.press('Escape'); await p.locator('.wk-ask').focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.wk-sheet'); const skin = p.getByRole('radiogroup', { name: 'Skin' }); await skin.getByRole('radio', { checked: true }).focus(); await p.keyboard.press('ArrowRight'); const key = await p.evaluate(() => ({ at: location.hash, on: document.activeElement.getAttribute('aria-label') })); await p.keyboard.press('Escape'); await p.locator('.wk-ask').focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.wk-sheet'); await p.getByRole('tab', { name: 'Face', exact: true }).focus(); await p.keyboard.press('ArrowRight'); const tabs = await p.evaluate(() => [document.activeElement.textContent, document.querySelector('.wk-panel [role=radiogroup]').getAttribute('aria-label'), location.hash.split('/').pop()].join()); await p.keyboard.press('Escape'); const shut = await p.evaluate(() => ({ at: location.hash, gone: !document.querySelector('.wk-sheet'), back: document.activeElement.className })); ok('it works by the keyboard, and Escape puts away the sheet and not the page', key.at.endsWith('tyrannosaurus-rex') && key.on === 'Very dark brown' && shut.at === key.at && shut.gone && shut.back === 'wk-ask' && tabs === 'Hair,How the hair is worn,tyrannosaurus-rex', JSON.stringify([key, shut, tabs])); }
    if (about === 'walkers-kept') {
    // the line under the picture says what the picture says, and the page does not jump for it
    await p.waitForFunction(() => { const c = document.querySelector('.fam-big'); return c.dataset.drawn && c.dataset.caption; }, null, { timeout: 60000 }); await p.waitForTimeout(6000);   // (the picture has been painted, and has said its own say)
    const line = await p.evaluate(async () => { const c = document.querySelector('.fam-big'), e = document.querySelector('.fam-now'), y = () => Math.round(document.querySelector('.fam-go').getBoundingClientRect().top), wait = () => new Promise(r => setTimeout(r, 120)), had = c.dataset.caption; delete c.dataset.caption; await wait(); const a = [e.textContent, y()]; c.dataset.caption = 'The little one sits down in the footprint.'; await wait(); const z = [e.textContent, y()]; if (had) c.dataset.caption = had; else delete c.dataset.caption; return { a, z, live: e.getAttribute('aria-live') }; }); ok('a line under the picture says what is happening in it, says nothing when there is nothing to say, and moves nothing', line.a[0] === '' && line.z[0] === 'The little one sits down in the footprint.' && line.a[1] === line.z[1] && line.live === 'polite', JSON.stringify(line));
    // whatever was kept, the page opens
    const odd = []; for (const v of ['{', '7', 'null', '[]', '{"kids":"all"}', '{"kids":["boy","girl",null],"dog":"rex","looks":7}', '{"kids":["middle","little"],"dog":"stuart","looks":{"middle":{"as":"cat","skin":99,"hair":-1,"style":"x","shirt":1.5,"name":{"a":1}},"little":null}}']) { await p.evaluate(([K, v]) => localStorage.setItem(K, v), [KEY, v]); await p.reload(); await open().catch(() => {}); const q = await now().catch(() => null), n = (await each(() => p.locator('.wk-of input:checked').count()).then(L => Object.values(L), () => [0])).reduce((a, b) => a + b, 0); if (!q || !/^(big,middle|big|middle,little,stuart)$/.test(q.on) || q.on !== q.row || n !== 6) odd.push(v + ' ' + JSON.stringify(q) + n); } ok('something broken or from an older version, kept on the device, never breaks the page', !odd.length, odd.join(' | '));
    { await p.evaluate(([K, v]) => localStorage.setItem(K, v), [KEY, '{"kids":["big","middle"],"dog":null,"looks":{"big":{"as":"girl","skin":5,"hair":3,"style":5,"shirt":3,"name":"Wren"},"middle":{"as":"boy","skin":1,"hair":4,"style":0,"shirt":5},"little":{"as":"boy","skin":2,"hair":1,"style":1,"shirt":1}}}']); await p.reload(); await open(); await p.locator('.wk-face[data-who=big]').tap(); const s = Object.values(await each(() => p.evaluate(() => [...document.querySelectorAll('.wk-panel input:checked')].map(i => i.getAttribute('aria-label') || i.labels[0].textContent)))).flat().join(); ok('a look kept before there were hats is just as it was, with no hat', s === 'Very dark brown,Girl,Long,Golden brown,Shirt and shorts,Blue,No hat', s); } }
    // a dog can be heard, once the reader asks (creatures/barks.ts): a small button of its own, there only with a dog, and never where less motion is asked for, as nothing barks in a picture that holds still
    { const calm = await p.locator('.wk-hear').count(), c2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.addInitScript(K => { localStorage.setItem(K, JSON.stringify({ kids: ['big'], dog: 'declan', looks: {} })); let n = 0; const make = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { n++; return make.call(this); }; window.__tones = () => n; }, KEY);
      await q.goto(at); await q.waitForSelector('.wk-hear', { timeout: 60000 }); const bark = () => q.evaluate(() => { const n = window.__tones(); document.querySelector('.fam-big').dispatchEvent(new CustomEvent('bark', { bubbles: true, detail: { dog: 'declan', side: 0.4 } })); return window.__tones() - n; }), B = q.locator('.wk-hear'), before = await bark(), says = await B.textContent(), box = await B.boundingBox(); await B.tap(); const on = await bark(), says2 = await B.textContent(); await B.tap(); const off = await bark(); await q.locator('.wk-ask').tap(); await q.locator('.wk-yes input[data-who="declan"]').tap(); const gone = await B.count();
      ok('a dog who comes along is heard when the reader asks for sound, and not before; without a dog, or with less motion, there is no such button', calm === 0 && before === 0 && says === 'Sound off' && box.height >= 44 && on === 2 && says2 === 'Sound on' && off === 0 && gone === 0, JSON.stringify({ calm, before, says, box, on, says2, off, gone })); await c2.close(); }
    // nothing lies over the picture but the two arrows: who comes, and the sound, stand under it beside the line, whole, and big enough for a finger (they lay on the children's feet, and a dog went behind them)
    if (about === 'walkers-kept') { const lie = {}; for (const [n, o] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['small phone', { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }], ['wide', { viewport: { width: 1280, height: 800 } }]]) { const c4 = await b.newContext(o), q = await c4.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.addInitScript(K => localStorage.setItem(K, JSON.stringify({ kids: ['big', 'middle', 'little'], dog: 'stuart', looks: {} })), KEY); await q.goto(at); await q.waitForSelector('.wk-hear', { timeout: 60000 });
        lie[n] = await q.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(), h = box('.fam-hero'), L = ['.wk-ask', '.wk-hear', '.fam-now'].map(box), over = (a, z) => Math.min(a.right, z.right) - Math.max(a.left, z.left) > 0.5 && Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top) > 0.5, on = [...document.querySelectorAll('.fam-hero button')].filter(e => !e.classList.contains('fam-step')).length, now = document.querySelector('.fam-now'), had = now.textContent, go = box('.fam-go').top; now.textContent = 'Stuart has told the giant ground sloth who is in charge here now.'; const full = box('.fam-now'), stays = Math.abs(box('.fam-go').top - go) < 0.5, whole = now.scrollHeight <= now.clientHeight + 1; now.textContent = had;
          return { over: L.some(r => over(r, h)), on, each: L.some((a, i) => L.some((z, j) => i < j && over(a, z))) || over(full, L[0]), inside: L.every(r => r.left >= 0 && r.right <= innerWidth), size: L.slice(0, 2).map(r => [Math.round(r.width), Math.round(r.height)]), stays, whole }; }); await c4.close(); }
      ok('who comes and the sound stand under the picture, not on it, beside the longest line there is, and are 44 pixels or more', Object.values(lie).every(q => !q.over && !q.on && !q.each && q.inside && q.stays && q.whole && q.size.flat().every(v => v >= 44)), JSON.stringify(lie));
      // whoever turns the sound on late hears him too: what nobody listened to is not used up (the button did nothing after a minute)
      const c5 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), q = await c5.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.addInitScript(K => { localStorage.setItem(K, JSON.stringify({ kids: ['big', 'middle', 'little'], dog: 'declan', looks: {} })); let n = 0; const make = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { n++; return make.call(this); }; window.__tones = () => n; window.__barks = 0; document.addEventListener('bark', () => { window.__barks++; }); }, KEY); await q.goto(at); await q.waitForSelector('.wk-hear', { timeout: 60000 }); await q.waitForSelector('canvas.fam-big[data-drawn=true]', { timeout: 120000 });
      const live = (from, to) => q.evaluate(([from, to]) => { const c = document.querySelector('canvas.fam-big'), a = [window.__barks, window.__tones()]; for (let t = from; t < to; t += 0.1) c.visit(t); return [window.__barks - a[0], window.__tones() - a[1]]; }, [from, to]), late = { off: [0, 0] }, far = async (k, from, to) => { for (let t = from; t < to; t += 10) { const r = await live(t, t + 10); late[k] = (late[k] || [0, 0]).map((v, i) => v + r[i]); } }; await far('off', 10, 100); await q.locator('.wk-hear').tap(); await far('on', 100, 220); await q.locator('.wk-hear').tap(); await far('shut', 220, 250); await q.locator('.wk-hear').tap(); await far('again', 250, 370);
      ok('a reader who turns the sound on after a minute and a half hears him, a few times and not more, and again when it is turned off and on', late.off.join() === '0,0' && late.shut.join() === '0,0' && [late.on, late.again].every(([n, tones]) => n >= 2 && n <= 6 && tones >= n), JSON.stringify(late)); await c5.close(); }
    // …and it comes with the picture he barks in: not before it, not if it will not come, not without a graphics chip, and not in the sea, or it would be a button that does nothing (creatures/HearThem.tsx)
    if (about === 'walkers-kept') { const dry = {}, habit = [], look = async (B, name, hash, lost) => { const c3 = await B.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), q = await c3.newPage(); await q.addInitScript(K => localStorage.setItem(K, JSON.stringify({ kids: ['big'], dog: 'declan', looks: {} })), KEY); let go = null; const wait = new Promise(r => { go = r; }); await q.route(/\/Meeting-/, async r => { await wait; await (lost ? r.fulfill({ status: 404, body: '' }) : r.continue()); });
        await q.goto(url + hash); await q.waitForSelector('.wk-ask', { timeout: 60000 }); await q.waitForTimeout(800); const before = await q.locator('.wk-hear').count(); go(); const there = await q.waitForSelector(lost ? '.unmoved' : 'canvas.fam-big[data-drawn=true]', { timeout: 120000 }).then(() => true, () => false); await q.waitForTimeout(500); dry[name] = [before, there, await q.locator('.wk-hear').count()].join(); if (name === 'comes' || name === 'sea') habit.push(await q.evaluate(() => document.querySelector('canvas.fam-big').dataset.habit)); await c3.close(); };
      const nb = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl'] }), T = '#/family/tyrannosaurs/tyrannosaurus-rex'; await look(b, 'comes', T); await look(b, 'lost', T, true); await look(b, 'sea', '#/family/sea-reptiles/mosasaurus'); await look(nb, 'no chip', T); await nb.close();
      ok('the animal in the living picture has the habit its family’s file gives it', habit.join() === 'own,own', habit.join());
      ok('the button to hear a dog comes with the living picture, and is not there before it, without it, or where nobody barks', dry.comes === '0,true,1' && ['lost', 'sea', 'no chip'].every(k => dry[k] === '0,true,0'), JSON.stringify(dry)); }
    ok('choosing who comes raises no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close(); };
  if (run('walkers')) await coming('walkers');
  if (run('walkers-looks')) await coming('walkers-looks');
  if (run('walkers-kept')) await coming('walkers-kept');
  // the jumper with dinosaurs and the best clothes are chosen, seen and kept; and all of it can be carried to another device in an address, which holds no name, sends nothing, and changes nothing until the reader says yes
  if (run('walkers-link')) { const KEY = 'before-us-walkers', at = url + '#/family/tyrannosaurs/tyrannosaurus-rex', phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, errs = [], sent = [], look = (as, name) => ({ as, skin: 3, hair: 2, style: 5, shirt: 1, freckles: 0, wear: 0, print: 0, hat: 0, cut: 0, knit: 0, name });
    const at390 = async kept => { const c = await b.newContext(phone), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('request', r => sent.push(r.url() + ' ' + JSON.stringify(r.headers()) + ' ' + (r.postData() || ''))); await p.addInitScript(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { if (window.__no) throw new Error('no'); window.__copied.push(s); } } }); }); await p.goto(at); await p.evaluate(([K, v]) => v ? localStorage.setItem(K, v) : localStorage.removeItem(K), [KEY, kept]); await p.reload(); await p.waitForSelector('.wk-ask', { timeout: 60000 }); return [c, p]; };
    const mine = JSON.stringify({ kids: ['big', 'little'], dog: null, looks: { big: look('girl', 'Quillfeather'), middle: look('boy', ''), little: look('boy', 'Wren') } }), [c1, p] = await at390(mine), kept = q => q.evaluate(K => localStorage.getItem(K), KEY), choose = (group, name) => p.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name, exact: true }).tap(), head = () => p.evaluate(() => document.querySelector('.wk-face[data-who=big] canvas').toDataURL());
    await p.locator('.wk-ask').tap(); await p.locator('.wk-face[data-who=big]').tap(); await p.waitForFunction(() => document.querySelector('.wk-face[data-who=big] canvas')?.dataset.drawn, null, { timeout: 60000 }); await p.getByRole('tab', { name: 'Clothes', exact: true }).tap();
    const pics = [await head()], poor = [], next = async (group, name) => { await choose(group, name); await p.waitForFunction(w => document.querySelector('.wk-face[data-who=big] canvas').toDataURL() !== w, pics.at(-1), { timeout: 45000, polling: 200 }).catch(() => {}); pics.push(await head()); const bad = await p.evaluate(() => { const s = document.querySelector('.wk-sheet'); return [s.scrollHeight <= s.clientHeight + 1 ? '' : 'does not fit', ...[...s.querySelectorAll('input, button')].map(e => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 ? '' : 'small: ' + (e.getAttribute('aria-label') || e.textContent); }), ...[...s.querySelectorAll('.wk-of small')].map(e => e.scrollWidth <= e.clientWidth + 1 ? '' : 'cut: ' + e.textContent)].filter(Boolean).join(); }); if (bad) poor.push(name + ' ' + bad); };
    for (const [g, n] of [['What to wear', 'Cosy jumper'], ['Jumper', 'Dinosaurs on brick'], ['What to wear', 'Best clothes'], ['Which best clothes', 'Tartan waistcoat'], ['Which best clothes', 'Smart jumper'], ['Which best clothes', 'Velvet playsuit']]) await next(g, n);
    const now = JSON.parse(await kept(p)).looks.big; ok('a cosy jumper in four colours and three sets of best clothes can be chosen: each is seen at once on the child’s head and shoulders, is kept, and is chosen on a sheet that still fits a phone', new Set(pics).size === 6 /* (the best clothes of the big one are the velvet ones until another is chosen: seen twice) */ && pics.every((x, i) => !i || x !== pics[i - 1]) && !poor.length && now.wear === 3 && now.cut === 0 && now.knit === 2, JSON.stringify([new Set(pics).size, poor, now]));
    await choose('Which best clothes', 'Smart jumper'); await p.getByRole('button', { name: 'Copy a link', exact: true }).tap(); await p.waitForFunction(() => window.__copied.length && /^Copied/.test(document.querySelector('.wk-says').textContent), null, { timeout: 5000 }).catch(() => {}); const link = await p.evaluate(() => window.__copied[0] || ''), [front, back] = [link.split('#')[0], link.split('#')[1] || ''];
    ok('“Copy a link” copies the address of this page with the walkers after the #, where nothing is sent to anybody, and no name in it', front === url.split('#')[0] && /^\/family\/tyrannosaurs\/tyrannosaurus-rex\?walkers=[0-9a-z]{36}$/.test(back) && !/quill|wren/i.test(link) && await p.evaluate(() => !/walkers=/.test(location.hash)), link);
    await p.evaluate(() => { window.__no = true; }); await p.getByRole('button', { name: 'Copy a link', exact: true }).tap(); await p.waitForSelector('.wk-hand', { timeout: 5000 }).catch(() => {}); ok('and where a page may not copy, the link is there to be copied by hand', await p.locator('.wk-hand').inputValue().catch(() => '') === link); await c1.close();
    // on another device, where somebody else is kept and has a name of their own
    const theirs = JSON.stringify({ kids: ['middle'], dog: 'stuart', looks: { big: look('boy', 'Pip'), middle: look('boy', 'Moss'), little: look('girl', '') } }), [c2, q] = await at390(theirs), open = async to => { await q.goto('about:blank'); await q.goto(to); await q.waitForSelector('.wk-ask', { timeout: 60000 }); await q.waitForTimeout(400); }, asks = () => q.locator('.wk-in').count(), there = () => q.evaluate(() => ({ title: document.querySelector('.wk-in h2')?.textContent, heads: [...document.querySelectorAll('.wk-in .wk-head')].map(e => e.dataset.who).join(), row: [...document.querySelectorAll('.fam-row [data-walker]')].map(e => e.dataset.walker).join(), hash: location.hash }));
    await open(link); const first = await there(), before = await kept(q); await q.getByRole('button', { name: 'Keep mine', exact: true }).tap(); const no = await there(), after = await kept(q); await q.reload(); await q.waitForSelector('.wk-ask', { timeout: 60000 }); const again = await asks();
    ok('opened, it asks “Bring these walkers along?” and shows them, and until the reader answers everything kept is as it was; “Keep mine” leaves it so, and it does not ask twice', first.title === 'Bring these walkers along?' && first.heads === 'big,little' && first.row === 'middle,stuart' && before === theirs && !no.title && no.row === 'middle,stuart' && after === theirs && !/walkers=/.test(no.hash) && no.hash.endsWith('/tyrannosaurus-rex') && again === 0, JSON.stringify([first, no, again]));
    await open(link); await q.keyboard.press('Escape'); const esc = [await asks(), await kept(q) === theirs]; await open(link); await q.getByRole('button', { name: 'Bring them', exact: true }).tap(); const yes = await there(), got = JSON.parse(await kept(q)); ok('Escape is a no; “Bring them” brings them, looks and all, and they are called what they are called here', esc.join() === '0,true' && yes.row === 'big,little' && !yes.title && got.dog === null && got.looks.big.wear === 3 && got.looks.big.cut === 1 && got.looks.big.knit === 2 && got.looks.big.as === 'girl' && got.looks.big.name === 'Pip', JSON.stringify([esc, yes, got.looks.big]));
    await open(link); const same = await asks(), odd = []; for (const s of ['', '1', 'zzzz', '9' + 'z'.repeat(35), '1' + '0'.repeat(35), '170' + '0'.repeat(20), '%E0%A4%A']) { await open(at + '?walkers=' + s); if (await asks()) odd.push(s); } await open(at + '?walkers=172' + 'z'.repeat(33)); const wild = await asks(), still = await kept(q); await q.getByRole('button', { name: 'Bring them', exact: true }).tap(); const tame = JSON.parse(await kept(q));
    ok('one that brings just those who are here, or that cannot be read, asks nothing and changes nothing, and one that asks for what there is not brings only what there is', same === 0 && !odd.length && wild === 1 && JSON.parse(still).looks.big.cut === 1 && tame.kids.join() === 'big,middle,little' && tame.dog === 'declan' && Object.values(tame.looks).every(l => ['skin', 'hair', 'style', 'shirt', 'wear', 'cut', 'knit'].every(k => Number.isInteger(l[k]) && l[k] >= 0 && l[k] < 12)), JSON.stringify([same, odd, wild, tame]));
    // the pictures to choose from are a piece of their own (WalkerLooks.tsx): fetched for a reader who reaches for the button and for nobody else; the sheet keeps its size when they come, and says so if they will not
    { const slow = async lost => { const c = await b.newContext(phone), p = await c.newPage(); let asked = 0, go; const wait = new Promise(r => { go = r; }); await p.route(/\/WalkerLooks-/, async r => { asked++; await wait; await (lost ? r.fulfill({ status: 404, body: '' }) : r.continue()); }); await p.addInitScript(() => sessionStorage.setItem('before-us-again', String(Date.now()))); await p.goto(at); await p.waitForSelector('.wk-ask', { timeout: 60000 }); await p.waitForTimeout(1500); const early = asked, tall = () => p.evaluate(() => Math.round(document.querySelector('.wk-sheet').getBoundingClientRect().height)); await p.locator('.wk-ask').tap(); await p.waitForSelector('.wk-sheet'); const was = await tall(), who = await p.locator('.wk-yes input').count(); go(); const came = await p.waitForSelector(lost ? '.wk-looks button' : '.wk-looks [role=tab]', { timeout: 20000 }).then(() => true, () => false), now = await tall(), says = await p.locator('.wk-looks').innerText(); await c.close(); return { early, asked, was, now, who, came, says }; }, a = await slow(false), z = await slow(true);
      ok('the pictures to choose from come only for a reader who opens the sheet, the sheet keeps its size as they come, and it says so if they will not', a.early === 0 && a.asked === 1 && a.came && a.was === a.now && a.who === 5 && z.came && z.was === z.now && /did not come through/.test(z.says), JSON.stringify([a, { ...z, says: z.says.slice(0, 60) }])); }
    ok('nobody is told any of it: the walkers are in no request, and nothing breaks', sent.length > 5 && !sent.some(s => /walkers=|quillfeather|moss/i.test(s)) && !errs.length, errs.slice(0, 3).join(' | ')); await c2.close(); }
  // the buttons low on the picture lay over the children's feet, and over a small dog altogether (25 Dec 2026): now they stand under it, and the camera keeps every foot in the picture (creatures/outing.ts, `room`). Here with the page's own buttons, as they
  // really lie on three phones and a desk; party.mjs asks the same of every stop of many more animals. A button is still 44 px to touch, none lies on the line that says what is happening, and no strip of the picture is kept empty for them any more
  if (run('feet')) for (const [W, H, dog] of [[390, 844, 'stuart'], [360, 740, 'declan'], [430, 932, 'stuart'], [1280, 800, 'declan']]) { const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: W < 760, hasTouch: W < 760 }), p = await ctx.newPage(), errs = [], at = W + ' x ' + H + ', '; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(d => localStorage.setItem('before-us-walkers', JSON.stringify({ kids: ['big', 'middle', 'little'], dog: d, looks: {} })), dog);
    for (const [fam, id] of [['tyrannosaurs', 'tyrannosaurus-rex'], ['snakes', 'titanoboa'], ['raptors', 'microraptor']]) { await p.goto(url + '#/family/' + fam + '/' + id); await p.waitForFunction(id => { const c = document.querySelector('canvas.fam-big'); return c && c.dataset.id === id && c.dataset.drawn === 'true' && document.querySelector('.wk-ask') && document.querySelector('.wk-hear'); }, id, { timeout: 90000 });
      const q = await p.evaluate(() => { const c = document.querySelector('canvas.fam-big'), C = c.getBoundingClientRect(), B = ['.wk-ask', '.wk-hear'].map(s => document.querySelector(s).getBoundingClientRect()), ALL = [...document.querySelectorAll('.fam-hero button'), ...document.querySelectorAll('.fam-strip button')].map(e => e.getBoundingClientRect()), N = document.querySelector('.fam-now').getBoundingClientRect(), of = {}; let low = 1e9; if (!c.feet) return { none: 1 };
        for (let n = 0; n < 3; n++) for (const u of [-3.5, -1, 1, 2.5, 4, 5.5, 7, 8.5, 10]) for (const [who, L] of c.feet(n * 25 + 4.8 + u) || []) { const w = of[who] ||= { n: 0, lost: 0, when: '' }; w.n++; if (L.some(a => { if (!a || a[0] < 0 || a[0] > 1 || a[1] < 0 || a[1] > 1) return true; const x = C.left + a[0] * C.width, y = C.top + a[1] * C.height; low = Math.min(low, C.bottom - y); return ALL.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom); })) { w.lost++; w.when += ` ${n}:${u}`; } }
        return { of, low: Math.round(low), all: ALL.length, high: Math.round(Math.max(...B.map(r => C.bottom - r.top))), touch: Math.min(...ALL.flatMap(r => [r.width, r.height])), line: ALL.every(r => r.right <= N.left || r.left >= N.right || r.bottom <= N.top || r.top >= N.bottom), apart: B[1].left - B[0].right }; });
      const kids = Object.entries(q.of || {}).filter(([k]) => k !== dog), d = q.of?.[dog]; ok(at + id + ': every child’s feet are in the picture and under no button, at the stops and on the way (once in twenty-seven at the most)', kids.length === 3 && kids.every(([, w]) => w.n >= 27 && w.lost <= 1), JSON.stringify(q)); ok(at + id + ': and so are the dog’s (four in twenty-seven at the most: he runs where he likes)', d && d.n >= 27 && d.lost <= 4, JSON.stringify(d || q));
      ok(at + id + ': who comes and the sound stand under the picture and not on it, every button can be touched (44 px), and they are clear of each other and of the line that says what is happening', q.high <= 0 && q.all === 4 && q.touch >= 44 && q.line && q.apart > 8, JSON.stringify([q.high, q.all, q.touch, q.line, q.apart]));
      ok(at + id + ': and the picture is theirs down to its edge: at some moment a foot stands lower than those buttons once reached (48 px)', q.low < 48, q.low + ' px'); }
    // (on ground as dark as the shade of a forest a dark button is lost, and its word lies loose in the picture: a light rim shows where it ends, three times as light as that ground)
    const rim = await p.evaluate(() => { const lum = c => { const f = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }, dark = [22, 26, 16]; return [...document.querySelectorAll('.fam-hero button')].map(e => { const m = /rgba?\(([^)]+)\).*?([\d.]+)px inset/.exec(getComputedStyle(e).boxShadow); if (!m || +m[2] < 1) return 0; const [r, g, l, a = 1] = m[1].split(',').map(Number); return +((lum([r, g, l].map((v, i) => v * a + dark[i] * (1 - a))) + 0.05) / (lum(dark) + 0.05)).toFixed(1); }); }); ok(at + 'each button on the picture, whichever they are, has a rim that shows on dark ground (3 to 1)', rim.length >= 2 && rim.every(v => v >= 3), rim.join(' '));
    ok(at + 'the visits raise no errors', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close(); }
  if (run('no-webgl')) { const nb = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl'] }); const p = await nb.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(2500);
    const n = await p.evaluate(() => ({ text: (document.querySelector('.g3-nogl') || {}).innerText || '', links: [...document.querySelectorAll('.g3-nogl a')].map(a => a.getAttribute('href')) }));
    ok('without WebGL the front door says the living globe cannot be drawn here and offers the classic view and the drawn globe', /cannot draw the living globe/.test(n.text)
      && n.links.includes('../dino-explorer.html') && n.links.includes('#/at/66') && !errs.length, JSON.stringify({ n, errs: errs.slice(0, 2) }));
    // the large animal of a family page is alive there too, and it is the living one a reader sees: the picture kept of it once lay over it for good, while the canvas under it said it was painted (25 Dec 2026)
    const seen = async q => { const came = await q.waitForFunction(() => document.querySelector('canvas.fam-big')?.dataset.drawn === 'true', null, { timeout: 60000 }).then(() => true, () => false); await q.waitForTimeout(800); const r = await q.evaluate(() => { const r = document.querySelector('.fam-hero').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { top: e.tagName + '.' + e.className, clip: { x: r.x + r.width * 0.2, y: r.y + r.height * 0.2, width: r.width * 0.6, height: r.height * 0.7 } }; });
      const shot = () => q.screenshot({ clip: r.clip }), first = await shot(); let moves = false; for (let i = 0; i < 8 && !moves; i++) { await q.waitForTimeout(400); moves = !first.equals(await shot()); } return { came, moves, top: r.top }; }, good = r => r.came && r.moves && /^CANVAS/.test(r.top), off = {};
    for (const id of ['tyrannosaurs/tyrannosaurus-rex', 'snakes/titanoboa']) { await p.goto(url + '#/family/' + id); off[id] = await seen(p); }
    ok('without WebGL the large animal of a family page still moves, and no kept picture lies over it', Object.values(off).every(good) && !errs.length, JSON.stringify({ off, errs: errs.slice(0, 2) }));
    // the same where the chip gives out for good while the page is open: the stage alone, then every canvas it paints
    const gone = {}; for (const all of [false, true]) { const q = await b.newPage({ viewport: { width: 390, height: 844 } }); q.on('pageerror', e => errs.push(e.message));
      await q.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext, had = window.__had = new Map(); HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (!/webgl/.test(k)) return get.call(this, k, ...a); if (window.__none && !had.has(this)) return null; const g = get.call(this, k, ...a); if (g) had.set(this, g); return g; }; });
      await q.goto(url + '#/family/tyrannosaurs/tyrannosaurus-rex'); const stood = await q.waitForFunction(() => document.querySelector('canvas.fam-big')?.dataset.stage === 'true', null, { timeout: 120000 }).then(() => true, () => false);
      await q.evaluate(all => { window.__none = true; for (const [c, g] of window.__had) if (all || c.className === 'stage-cv') g.getExtension('WEBGL_lose_context').loseContext(); }, all); await q.waitForFunction(() => !document.querySelector('canvas.stage-cv') && !document.querySelector('canvas.fam-big')?.dataset.stage, null, { timeout: 30000 }).catch(() => {}); gone[all ? 'every canvas' : 'the stage'] = { stood, ...await seen(q) }; await q.close(); }
    ok('and when the graphics chip gives out for good on an open family page, a plainer living animal takes over and is the one seen', Object.values(gone).every(r => r.stood && good(r)) && !errs.length, JSON.stringify({ gone, errs: errs.slice(0, 2) }));
    await nb.close(); }
  // ---- the reader as one of the animals (Evan, 22 Dec 2026: “Can the user control one? Like a mini don't starve?”): diorama/you.ts, diorama/Play.tsx
  if (run('play')) { const errs = [], open = async (scene, o = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...o }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#/diorama/' + scene + UP(scene)); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 120000 }); return p; };
    const be = async (p, name) => { await p.click('.dio-foot button.dio-be'); await p.click('.pl-pick li button:has(b:text-is("' + name + '"))'); await p.waitForSelector('.play'); };
    // (plays a day by the marks on the screen: to water or food, whichever is lower; `way` says what it does about a hunter)
    const day = (p, way, prey) => p.evaluate(async ([way, prey]) => { const D = window.__diorama, log = new Set(); let t = 2, y; const press = w => { const e = [...document.querySelectorAll('.pl-do button')].find(q => q.textContent === w); if (e && !e.disabled) e.click(); }; for (; t < 240; t += 0.5) { D.set(t); y = D.you(); if (y.say) log.add(y.say); if (y.over) break; if (way === 'idle') continue;
          if (y.hunter && way === 'stand' && y.can.face && y.hunter.close) { await new Promise(r => setTimeout(r, 170)); press('Turn and face it'); continue; } if (y.goal || y.doing) continue;
          if (prey && y.need.food < 0.9 && y.need.water > 0.45 && y.need.strength > 0.9) { let q = -1, bd = 1e9; const W = D.cast(t).filter(c => c.doing); W.forEach((c, i) => { const d = Math.hypot(c.x - y.at[0], c.y - y.at[1]); if (c.name === prey && !c.young && !c.dead && d < bd) { bd = d; q = i; } }); if (q >= 0) { D.tap(0, 0, true, q); continue; } }
          const g = D.near((y.need.water ?? 1) < y.need.food ? 'water' : 'food'); if (g) D.tap(g[0], g[1]); } await new Promise(r => setTimeout(r, 400)); return { over: y.over, by: y.by, t: +t.toFixed(0), did: y.did, need: y.need, log: [...log] }; }, [way, prey]);
    const p = await open('hellcreek'); await p.evaluate(() => window.__diorama.set(2)); const before = await p.evaluate(() => JSON.stringify([30, 90, 160].map(t => window.__diorama.cast(t).map(c => [c.x, c.y, c.doing]))));
    await p.click('.dio-foot button.dio-be'); /* (the button, not the way to stand among them, which wears the same dress) */ await p.waitForSelector('.pl-pick li button .tile img', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(600); const list = await p.evaluate(() => [...document.querySelectorAll('.pl-pick li button')].map(e => { const r = e.getBoundingClientRect(), c = e.querySelector('.tile img'); return { n: e.querySelector('b').textContent, w: [...e.querySelectorAll('span')].filter(q => !q.classList.contains('creature')).map(q => q.textContent).join(' ').trim(), h: r.height, pic: !!c && c.naturalWidth > 24 && c.clientHeight > 40 }; }));
    ok('be an animal: one tap from a scene, a choice of its animals, each with its picture and what it ate', list.length >= 6 && list.every(q => q.pic && q.h >= 44 && /^(Eats|Hunts)/.test(q.w)) && list.some(q => q.n === 'Triceratops') && list.some(q => q.n === 'Tyrannosaurus rex'), JSON.stringify(list));
    await p.click('.pl-pick li button:has(b:text-is("Triceratops"))'); await p.waitForSelector('.play'); await p.evaluate(() => window.__diorama.set(3)); await p.waitForTimeout(1500); await p.evaluate(() => window.__diorama.set(3.1));
    const hud = await p.evaluate(() => { const vis = e => e && getComputedStyle(e).visibility !== 'hidden', R = e => e.getBoundingClientRect(); return { needs: [...document.querySelectorAll('.pl-need')].map(e => [e.textContent, e.getAttribute('aria-valuenow')]), day: document.querySelector('.pl-day').textContent, btn: [...document.querySelectorAll('.pl-do button, .pl-top button')].map(e => Math.round(Math.min(R(e).width, R(e).height))), small: Math.min(...[...document.querySelectorAll('.play *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize))),
      marks: [...document.querySelectorAll('.pl-marks > span')].filter(vis).map(e => { const r = R(e); return { t: e.textContent, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; }), foot: !document.querySelector('.dio-foot'), say: document.querySelector('.pl-say').textContent }; });
    ok('be an animal: its needs in words and bars, the day, what to do, and a named mark for you and for the nearest food and water, all on the screen and big enough', hud.needs.length === 4 && hud.needs.map(n => n[0]).join() === 'Food,Water,Strength,Health' && /Day 1/.test(hud.day) && hud.btn.every(h => h >= 44) && hud.small >= 12 && hud.marks.length >= 2 && hud.marks.every(m => m.t.trim() && m.in) && hud.marks.some(m => m.t === 'You') && hud.foot && /Tap/.test(hud.say), JSON.stringify(hud));
    // a tap sends it there, two taps at a run
    const at0 = await p.evaluate(() => window.__diorama.you().at); await p.touchscreen.tap(250, 560); const g1 = await p.evaluate(() => { const y = window.__diorama.you(); return { goal: y.goal, run: y.run }; }); await p.waitForTimeout(500); await p.touchscreen.tap(252, 562); await p.waitForTimeout(60); await p.touchscreen.tap(252, 562); const g2 = await p.evaluate(() => window.__diorama.you().run); const at1 = await p.evaluate(() => { for (let t = 3; t < 9; t += 0.25) window.__diorama.set(t); return window.__diorama.you(); });
    ok('be an animal: a tap sends it where the hand points, two taps at a run', !!g1.goal && !g1.run && g2 && Math.hypot(at1.at[0] - at0[0], at1.at[1] - at0[1]) > 2, JSON.stringify({ at0, g1, g2, at1: at1.at }));
    await p.click('.pl-top .dio-back'); await p.waitForSelector('.dio-foot'); const after = await p.evaluate(() => JSON.stringify([30, 90, 160].map(t => window.__diorama.cast(t).map(c => [c.x, c.y, c.doing]))));
    ok('be an animal: when you stop, the scene goes on as if you had never been in it', after === before, before.length + ' ' + after.length);
    await p.evaluate(() => window.__diorama.set(2)); await be(p, 'Triceratops'); const good = await day(p, 'stand'), end = await p.evaluate(() => (document.querySelector('.pl-end') || {}).innerText || '');
    ok('be an animal: one that eats, drinks and stands its ground lasts the day, and the end of the day says what is worked out from fossils and what is only the game’s', good.over === 'dark' && good.did.drank > 0 && good.log.some(s => /is coming/.test(s)) && /You lasted the day/.test(end) && /worked out from fossils/.test(end) && /only this game/.test(end) && /Another day/.test(end), JSON.stringify({ good, end }));
    await p.click('.pl-end button:has-text("Back to watching")'); await p.evaluate(() => window.__diorama.set(2)); await be(p, 'Triceratops'); const idle = await day(p, 'idle');
    ok('be an animal: one that does nothing does not last: it runs out of water, or is caught', idle.over && idle.over !== 'dark' && idle.t < 200, JSON.stringify(idle));
    await p.click('.pl-end button:has-text("Back to watching")'); await p.evaluate(() => window.__diorama.set(2)); await be(p, 'Tyrannosaurus rex'); const hunt = await day(p, 'hunt', 'Edmontosaurus annectens');
    ok('be an animal: a hunter can creep up, run its prey down and eat, and lasts the day on it', hunt.over === 'dark' && hunt.did.caught >= 1 && hunt.log.includes('Eating.'), JSON.stringify(hunt)); await p.context().close();
    // (Evan, 24 Dec 2026: “you should be able to click to chase prey”: one tap on an animal it hunts and the hunter does the rest: it creeps up, then rushes. The mark on the page says whom it is after; a second tap, or the button, lets it go; a mild animal that is charged runs off)
    { const u = await open('hellcreek'); await u.evaluate(() => window.__diorama.set(2)); await be(u, 'Tyrannosaurus rex'); await u.evaluate(() => window.__diorama.set(3)); await u.waitForTimeout(500);
      const found = await u.evaluate(async () => { const D = window.__diorama, mark = () => { const e = document.querySelector('.pl-mark.prey'); return e && getComputedStyle(e).visibility !== 'hidden' ? e.textContent : ''; }, hows = new Set(), marks = new Set(); let y = D.you(), near = y.quarry && y.quarry.name, btn = [...document.querySelectorAll('.pl-do button')].find(e => e.textContent === 'Hunt'); if (btn) btn.click(); let t = 3; for (; t < 90; t += 0.5) { D.set(t); y = D.you(); if (y.after) hows.add(y.after.how); if (t % 3 < 0.5) { await new Promise(r => setTimeout(r, 120)); marks.add(mark()); } if (y.did.caught || y.over || (!y.after && t > 20)) break; } return { near, btn: !!btn, hows: [...hows], marks: [...marks].filter(Boolean), caught: y.did.caught, over: y.over, t }; });
      ok('be an animal: a hunter is shown the nearest prey by name, and one press sends it creeping up and then into a rush, by itself, with a mark that says whom it is after', !!found.near && found.btn && found.hows.includes('creep') && found.hows.includes('chase') && found.marks.some(m => /^(Creeping up on|Chasing) /.test(m)), JSON.stringify(found));
      await u.click('.pl-top .dio-back'); await u.waitForSelector('.dio-foot'); await u.evaluate(() => window.__diorama.set(2)); await be(u, 'Triceratops');
      const shoo = await u.evaluate(() => { const D = window.__diorama; D.set(3); const y0 = D.you(), W = D.cast(3).filter(c => c.doing); let best = null; W.forEach((c, i) => { if (/Edmontosaurus|Thescelosaurus|ornithomimid/.test(c.name) && !c.young && !c.dead) { const d = Math.hypot(c.x - y0.at[0], c.y - y0.at[1]); if (!best || d < best.d) best = { i, d, name: c.name, x: c.x, y: c.y }; } }); if (!best) return null; D.tap(0, 0, true, best.i); const first = D.you().after; for (let t = 3; t < 60; t += 0.5) { D.set(t); const y = D.you(); if (/ran off/.test(y.say)) return { who: best.name, first: first && first.how, say: y.say, t }; } return { who: best.name, first: first && first.how, say: D.you().say }; });
      ok('be an animal: one that is charged by a bigger, gentle one runs off', !!shoo && shoo.first === 'charge' && /ran off/.test(shoo.say), JSON.stringify(shoo)); await u.context().close(); }
    // the small stream of La Brea stops nobody; what one eats comes from its own food web
    const q = await open('labrea'); await q.evaluate(() => window.__diorama.set(2)); await be(q, 'Smilodon fatalis'); const cat = await day(q, 'hunt', 'Bison antiquus'); ok('be an animal: a sabre-toothed cat wades the stream to its prey', cat.over === 'dark' && cat.did.caught >= 1, JSON.stringify(cat)); await q.context().close();
    // someone who asked for less motion: the picture is still until they press, moves while they play, and is still again after. And the keys, on a computer
    const r = await open('hellcreek', { viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false, reducedMotion: 'reduce' }), frames = async () => { const a = await r.evaluate(() => window.__diorama.frames()); await r.waitForTimeout(700); return await r.evaluate(() => window.__diorama.frames()) - a; };
    const f0 = await frames(); await be(r, 'Triceratops'); const f1 = await frames(), k0 = await r.evaluate(() => window.__diorama.you().at); await r.keyboard.down('ArrowLeft'); await r.waitForFunction(k => { const a = window.__diorama.you().at; return Math.hypot(a[0] - k[0], a[1] - k[1]) > 0.6; }, k0, { timeout: 30000 }).catch(() => {}); await r.keyboard.up('ArrowLeft'); const k1 = await r.evaluate(() => window.__diorama.you().at); await r.keyboard.press('Escape'); await r.waitForSelector('.dio-foot'); await r.waitForTimeout(300); const f2 = await frames();
    ok('be an animal: for less motion the picture moves only while you play, and stops with it; the arrow keys walk it', f0 === 0 && f1 > 0 && f2 === 0 && Math.hypot(k1[0] - k0[0], k1[1] - k0[1]) > 0.5, JSON.stringify({ f0, f1, f2, k0, k1 })); await r.context().close();
    ok('be an animal: no page error', !errs.length, JSON.stringify(errs.slice(0, 3))); }

  // PLACES YOU STAND IN (Living.tsx; docs/ENGINE.md, “A place”). “Every animal has a personality, behaviors, loops, and a purpose.” (Evan, 24 Dec 2026). First on paper, each place by its own tool; then one on a phone
  // a place stood in is painted straight onto the page (engine/stage.ts), and asks little of the graphics chip: nothing is copied by way of a flat picture, nothing is read back, no shader is asked how it
  // is before it says it is ready, and once everybody has come a picture hands nothing new over. The bodies are kept on the device for the next visit, and leaving takes the stage away
  if (run('stand-frames')) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const N = window.__asked = { early: 0, asked: 0, polls: 0, copies: 0, back: 0, given: 0, frames: 0 }, G = WebGL2RenderingContext.prototype, C = CanvasRenderingContext2D.prototype, ready = new WeakSet(), chip = new WeakSet(), wrap = (P, k, f) => { const o = P[k]; P[k] = function (...a) { f.call(this, a); return o.apply(this, a); }; };
      /* (a browser without a graphics chip has no KHR_parallel_shader_compile, so there no shader ever says that it is ready, and all of them would be counted. A phone has it: here it is stood in for, and each says so 400 ms after it was asked for) */
      { const o = G.getExtension, l = G.linkProgram, had = new WeakMap(), born = new WeakMap(), K = 'KHR_parallel_shader_compile'; G.getExtension = function (n) { const e = o.call(this, n); if (n !== K || e) return e; had.set(this, true); return { COMPLETION_STATUS_KHR: 0x91B1 }; }; G.linkProgram = function (q) { born.set(q, performance.now()); return l.call(this, q); };
        const g = G.getProgramParameter; G.getProgramParameter = function (q, k) { const v = k === 0x91B1 && had.has(this) ? performance.now() - born.get(q) > 400 : g.call(this, q, k); if (k === 0x91B1) { N.polls++; if (v) ready.add(q); } if (k === 0x8B82) { N.asked++; if (!ready.has(q)) N.early++; } return v; };
        for (const n of ['getUniformLocation', 'getAttribLocation', 'getUniformBlockIndex']) wrap(G, n, a => { if (!ready.has(a[0])) N.early++; }); } wrap(G, 'readPixels', () => N.back++); wrap(G, 'bufferData', () => N.given++); wrap(G, 'bindFramebuffer', () => N.frames++);
      { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (k === 'webgl2') chip.add(this); return o.call(this, k, ...a); }; } wrap(C, 'drawImage', a => { if (a[0] instanceof HTMLCanvasElement && chip.has(a[0]) && a[0].isConnected) N.copies++; }); wrap(C, 'getImageData', () => N.back++); });
    await p.goto(url + '#/diorama/hellcreek/stand'); await p.waitForFunction(() => window.__diorama && window.__diorama.living && window.__diorama.ready(), null, { timeout: 120000, polling: 200 });
    const early = await p.evaluate(() => window.__asked); ok('no shader is asked how it is before it is ready', early.early === 0 && early.asked > 3 && early.polls > early.asked, JSON.stringify(early));
    const on = await p.evaluate(() => { const c = document.querySelector('canvas.dio-cv'), s = document.querySelector('canvas.stage-cv'); if (!c || !s) return null; const a = c.getBoundingClientRect(), z = s.getBoundingClientRect(); return { off: Math.max(...['left', 'top', 'width', 'height'].map(k => Math.abs(a[k] - z[k]))), label: !!c.getAttribute('aria-label'), hides: s.getAttribute('aria-hidden'), touch: document.elementFromPoint(195, 500) === c }; });
    ok('the stage lies over the page’s own canvas, which keeps its name and its touches', on && on.off < 1 && on.label && on.hides === 'true' && on.touch, JSON.stringify(on));
    const few = await p.evaluate(() => new Promise(done => { const c = document.querySelector('canvas.dio-cv'), end = performance.now() + 60000; let at = c.dataset.t, was = { ...window.__asked }, n = 0, best = null; const f = () => { if (c.dataset.t !== at) { at = c.dataset.t; const now = { ...window.__asked }, d = {}; for (const k in now) d[k] = now[k] - was[k]; was = now; n = d.given ? 0 : n + 1; best = { n, ...d }; if (n >= 5) return done(best); } if (performance.now() > end) return done(best); requestAnimationFrame(f); }; f(); }));
    ok('a picture in which nobody new has come hands nothing over, copies nothing and reads nothing back', few && few.n >= 5 && !few.given && !few.copies && !few.back && few.frames <= 24, JSON.stringify(few));
    const kept = await p.evaluate(() => new Promise(done => { const q = indexedDB.open('before-us-bodies'); q.onerror = () => done(-1); q.onsuccess = () => { const D = q.result; if (!D.objectStoreNames.contains('b')) return done(0); const r = D.transaction('b').objectStore('b').count(); r.onsuccess = () => done(r.result); r.onerror = () => done(-1); }; })); ok('the bodies that were sculpted are kept on the device for the next visit', kept >= 3, String(kept));
    // a phone may take the drawing surface away. A white page for good is what must not follow: the dead one goes at once, the picture kept of the place stands there, and a fresh stage takes over; on the family page as well
    const taken = async (there, bare) => { const kept = await p.evaluate(bare => { const v = document.querySelector('canvas.stage-cv'); v.dataset.old = '1'; v.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); return new Promise(done => { const end = performance.now() + 5000, f = () => { const o = document.querySelector('canvas.stage-cv[data-old]'); if (!o || performance.now() > end) done(!o && (!bare || /url\(/.test(document.querySelector('canvas.dio-cv').style.background))); else requestAnimationFrame(f); }; f(); }); }, bare); const back = await p.waitForFunction(there, null, { timeout: 120000, polling: 200 }).then(() => true, () => false); return { kept, back }; };
    const seen = () => { const v = document.querySelector('canvas.stage-cv'); return !!v && !v.dataset.old && !v.style.visibility && !v.getContext('webgl2').isContextLost(); };
    { const r = await taken(seen, true); ok('a place whose drawing surface is taken away shows its kept picture, and then lives again on a fresh one', r.kept && r.back, JSON.stringify(r)); }
    // (and whoever asks for another page just as the globe comes is taken there. A busy phone tells of a new address late: here it is told half a second after the globe has come, in which time the globe wrote its own address over it, and stayed)
    await p.evaluate(() => { const late = e => { if (!e.isTrusted || !/#\/family/.test(location.hash)) return; removeEventListener('hashchange', late, true); e.stopImmediatePropagation(); const tell = () => dispatchEvent(new HashChangeEvent('hashchange', { oldURL: e.oldURL, newURL: e.newURL })), t0 = performance.now(), n = setInterval(() => { if (!document.querySelector('.g3-canvas') && performance.now() - t0 < 15000) return; clearInterval(n); setTimeout(tell, 500); }, 50); }; addEventListener('hashchange', late, true);
      const gone = new MutationObserver(() => { if (document.querySelector('canvas.dio-cv')) return; gone.disconnect(); window.__left = !document.querySelector('canvas.stage-cv'); location.hash = '#/family/tyrannosaurs/tyrannosaurus-rex'; }); gone.observe(document.body, { childList: true, subtree: true }); location.hash = '#/'; });
    await p.waitForFunction(() => window.__left !== undefined, null, { timeout: 30000 }); ok('leaving the place takes its stage away', await p.evaluate(() => window.__left));
    const went = await p.waitForFunction(() => document.querySelector('.fam-big'), null, { timeout: 30000 }).then(() => true, () => false); ok('a page asked for just as the globe comes is the page one gets', went, await p.evaluate(() => location.hash));
    if (went) { await p.waitForFunction(seen, null, { timeout: 120000, polling: 200 }); const r = await taken(seen, false), drawn = await p.waitForFunction(() => document.querySelector('.fam-big').dataset.drawn === 'true', null, { timeout: 60000 }).then(() => true, () => false); ok('and so does the large picture of a family’s page', r.kept && r.back && drawn, JSON.stringify({ ...r, drawn })); }
    ok('and nothing went wrong on the way', !errs.length, errs.join(' | ')); await ctx.close(); }
  if (run('living')) { const cp = require('child_process'), ids = fs.readdirSync(path.join(__dirname, '..', 'src', 'places'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name), errs = [], wrong = [];
    await Promise.all(ids.map(id => new Promise(done => cp.execFile('node', [path.join(__dirname, 'place.mjs'), id], { timeout: 240000 }, (e, out) => { if (e) wrong.push(id + ': ' + String(out || e.message).split('\n').filter(l => /WRONG|rror/.test(l)).slice(0, 4).join(' ')); done(); }))));
    ok('in every place (' + ids.join(', ') + ') nobody walks through anybody, out of their depth or behind a tree, each round fits its time, and what the words say is so', ids.length >= 1 && !wrong.length, wrong.join(' | '));
    const go = async (id, more = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...more }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url + '#/diorama/' + id + '/stand'); await p.waitForFunction(() => window.__diorama && window.__diorama.living && window.__diorama.ready(), null, { timeout: 120000, polling: 200 }); return p; };
    const p = await go('hellcreek'), look = t => p.evaluate(t => { window.__diorama.set(t); return { h: window.__diorama.hash(), who: window.__diorama.cast() }; }, t), A = await look(42), B = await look(150), C = await look(42);
    ok('a place is the same whenever its clock says the same, and another when it does not', A.h === C.h && A.h !== B.h, [A.h, B.h, C.h].join(' '));
    const near = A.who.filter(o => o.name === 'Edmontosaurus annectens'), kids = near.filter(o => o.len < 6), big = near.filter(o => o.len > 6); ok('young ones keep by the grown ones, and a herd keeps together', kids.length === 2 && kids.every(k => Math.min(...big.map(o => Math.hypot(o.x - k.x, o.y - k.y))) < 9) && big.every(o => Math.min(...big.filter(q => q !== o).map(q => Math.hypot(o.x - q.x, o.y - q.y))) < 16), JSON.stringify(near.map(o => [+o.x.toFixed(1), +o.y.toFixed(1), o.len])));
    const seen = A.who.filter(o => o.mx > 40 && o.mx < 350 && o.my > 130 && o.my < 620).sort((a, b) => a.far - b.far)[0], hit = seen && await p.evaluate(([x, y]) => { const h = window.__diorama.tap(x, y); window.__diorama.set(window.__diorama.time() + 1.2); return { ...h, does: window.__diorama.does(h.id), mine: window.__diorama.picked() }; }, [seen.mx, seen.my]); await p.waitForSelector('.dio-card h2', { timeout: 20000 });
    ok('an animal that is touched looks up, and its card says who it is and what it is about', hit && hit.what === 'animal' && hit.mine === hit.id && /look|play|call|shake/.test(hit.does) && (await p.textContent('.dio-now')).length > 40, JSON.stringify(hit));
    const above = await p.evaluate(() => { const D = window.__diorama; D.set(D.time() + 14); const o = D.cast().find(q => q.id === D.picked()), c = document.querySelector('.dio-card').getBoundingClientRect(); return { y: o.my, x: o.mx, card: c.top }; }); ok('the camera goes along with it, and it is seen above its card', above.x > 0 && above.x < 390 && above.y > 60 && above.y < above.card, JSON.stringify(above));
    // meetings (engine/regard.ts): it can call and is heard, does what it is asked to somebody who answers, and what was watched is in the notebook
    { const on = await p.evaluate(() => { const D = window.__diorama, me = D.picked(); D.act(null); const out = {}, from = D.time(); let top = 0; for (let i = 1; i < 14; i++) { D.set(from + i * 0.7); for (const o of D.cast()) { const a = D.acting(o.id); if (a) (out[o.id] ||= []).push(a.act); } } return { me, out }; }); ok('it can call, and everybody in earshot takes it in their own way', (on.out[on.me] || []).some(a => a === 'call' || a === 'roar') && Object.keys(on.out).length > 5 && new Set(Object.values(on.out).flat()).size > 3, JSON.stringify(on));
      await p.waitForFunction(() => document.querySelectorAll('.acts .act').length > 1, null, { timeout: 20000 }).catch(() => {}); const n = await p.locator('.acts .act').count(); if (n > 1) await p.locator('.acts .act').nth(1).click(); const said = await p.evaluate(() => { const D = window.__diorama, me = D.picked(), L = []; const from = D.time(); for (let i = 1; i < 12; i++) { D.set(from + i * 0.6); for (const m of D.meetings()) for (const id of [m.a, m.b]) if ((m.a === me || m.b === me)) { const a = D.acting(id); if (a) L.push(id + ':' + a.act + ':' + a.how); } } return { me, L: [...new Set(L)], says: document.querySelector('.dio-now')?.textContent }; }); ok('it has a move that fits the moment, and is answered', n > 1 && said.L.some(x => x.startsWith(said.me + ':')) && said.L.some(x => !x.startsWith(said.me + ':')), n + ' ' + JSON.stringify(said)); }
    await p.click('.dio-card .x'); ok('and lets it go when the card is shut', await p.evaluate(() => window.__diorama.picked()) === null); ok('from the ground, one tap goes to the same place seen from above', await p.getAttribute('.walk-do a.dio-be', 'href') === '#/diorama/hellcreek/above');
    // (Evan, 27 Dec 2026: a scene of the land opens on the ground, among the animals; the view from above is one tap away, and one back; an animal that is only in that view is found there; and so it is without 3D)
    { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), q = await c.newPage(); q.on('pageerror', e => errs.push(e.message)); const up = (h, living) => q.goto('about:blank').then(() => q.goto(url + h)).then(() => q.waitForFunction(l => window.__diorama && !!window.__diorama.living === l && window.__diorama.ready(), living, { timeout: 60000 })).then(() => true, () => false);
      const plain = await up('#/diorama/hellcreek/at/66.5', true); const row = []; for (const width of [360, 390, 820, 1100, 1440]) { await q.setViewportSize({ width, height: 844 }); await q.waitForTimeout(250); row.push(...await q.evaluate(() => [...document.querySelectorAll('.walk-do > *')].map(e => { const r = e.getBoundingClientRect(); return { w: innerWidth, n: e.innerText, l: r.left, r: r.right, h: r.height, cut: e.scrollWidth > e.clientWidth }; }))); }
      ok('its buttons stand in one row on a phone, a tablet and a wide screen, each on one line and none cut short', row.length >= 20 && row.every(o => o.l >= 0 && o.r <= o.w && o.h < 50 && !o.cut) && [360, 390, 820, 1100, 1440].every(w => { const L = row.filter(o => o.w === w).sort((x, y) => x.l - y.l); return L.every((o, i) => !i || o.l >= L[i - 1].r); }), JSON.stringify(row.map(o => [o.w, o.n, Math.round(o.l), Math.round(o.r), Math.round(o.h), o.cut]))); await q.setViewportSize({ width: 390, height: 844 }); await q.touchscreen.tap(200, 40); await q.click('.walk-do a.dio-be'); const over = await q.waitForFunction(() => /\/above$/.test(location.hash) && window.__diorama && !window.__diorama.living && window.__diorama.ready(), null, { timeout: 60000 }).then(() => true, () => false); await q.click('.dio-be.is-ground'); const back = await q.waitForFunction(() => window.__diorama?.living && window.__diorama.ready(), null, { timeout: 60000 }).then(() => true, () => false);
      ok('a scene of the land opens on the ground; one tap goes to the view from above, and one comes back', plain && over && back, [plain, over, back].join(' '));
      const rex = await up('#/diorama/hellcreek/at/66.5?who=Tyrannosaurus%20rex', true) && await q.evaluate(() => window.__diorama.picked()), anzu = await up('#/diorama/hellcreek/at/66.5?who=Anzu', false) && await q.waitForSelector('.dio-card h2', { timeout: 20000 }).then(() => q.textContent('.dio-card h2'), () => ''); ok('sent to one animal: to it on the ground if it is there, and to the view from above if it is only seen in that', rex === 'rex0' && anzu === 'Anzu', rex + ' ' + anzu);
      await q.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : g.call(this, k, o); }; const f = window.OffscreenCanvas?.prototype, h = f?.getContext; if (f) f.getContext = function (k, o) { return /webgl/.test(k) ? null : h.call(this, k, o); }; }); await q.goto('about:blank'); await q.goto(url + '#/diorama/hellcreek/at/66.5'); const none = await q.waitForFunction(() => /\/above/.test(location.hash) && !!document.querySelector('.dio-cv') && !document.querySelector('.living'), null, { timeout: 30000 }).then(() => true, () => false); ok('a device that cannot draw it is shown the view from above', none, await q.evaluate(() => location.hash)); await c.close(); }
    { const talk = await p.evaluate(() => { const D = window.__diorama; for (let t = 30; t < 110; t += 0.7) D.set(t); return JSON.parse(localStorage.getItem('before-us-notebook') || '{}').hellcreek || {}; }), moods = Object.values(talk.saw || {}).reduce((n, s) => n + Object.keys(s).length, 0); for (let go = 0; go < 5 && !await p.$('.notebk'); go++) { await p.touchscreen.tap(200, 40); await p.click('.walk-note', { timeout: 8000 }).catch(() => {}); }   /* (left alone, the buttons fade: a touch brings them back) */ await p.waitForSelector('.notebk', { state: 'visible', timeout: 20000 }); const got = await p.locator('.note-feels .got').count(); ok('what was watched is written in the notebook, and it says what there is still to see', moods >= 3 && got === moods && await p.locator('.note-feels li:not(.got)').count() > 0, moods + ' ' + got + ' ' + JSON.stringify(talk).slice(0, 300)); }
    await p.context().close();
    { const q = await go('hellcreek'), ears = (a, n) => q.evaluate(async ([a, n]) => { const o = await window.__diorama.listen(a, n); return { top: +o.top.toFixed(3), loud: +o.loud.toFixed(4) }; }, [a, n]), calm = await ears(20, 5), rain = await ears(150, 5); ok('it can be heard: rain is louder than a fine morning, and nothing is ever too loud; and it is off until it is asked for', calm.loud > 0.002 && rain.loud > calm.loud * 1.15 && calm.top < 0.95 && rain.top < 0.95 && await q.getAttribute('.walk-sound', 'aria-pressed') === 'false', JSON.stringify({ calm, rain })); await q.context().close(); }
    const r = await go('hellcreek', { reducedMotion: 'reduce' }), t0 = await r.evaluate(() => window.__diorama.time()); await r.waitForTimeout(900); const t1 = await r.evaluate(() => window.__diorama.time()); await r.click('.walk-next'); const t2 = await r.evaluate(() => window.__diorama.time()); ok('for less motion it stands still, and goes on by a button', t0 === t1 && t2 > t1 + 5, [t0, t1, t2].join(' ')); await r.context().close();
    ok('places you stand in: no page error', !errs.length, JSON.stringify(errs.slice(0, 3))); }

  // SMOOTH (docs/SMOOTH.md; Evan, 24 Dec 2026: “Needs to run smoothly in browser it's so slow”). Counts, never milliseconds, so that a busy machine cannot make it lie: which files each screen brings and how big they are, what a
  // frame asks of the browser once a picture is there, and what happens while a piece is on its way or will not come. How long things take is measured by hand: scripts/smooth.mjs.
  // `smooth`: how the app arrives; `smooth-frames` (the globe) and `smooth-scenes` (a scene, a place, a family): what each brings with it and what its frames ask for.
  const smooth = async part => { const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), P = JSON.parse(html.match(/window\.__pieces=(\{.*?\});var S=/)[1]), B = JSON.parse(html.match(/window\.__behind=(\{.*?\});window/)[1]), K = JSON.parse(html.match(/;var K=(\{.*?\});/)[1]), S = JSON.parse(html.match(/;var S=(\{.*?\});/)[1]), kb = f => fs.statSync(path.join(ROOT, f)).size / 1000, lib = f => /\/(three|react)-/.test(f);
    const main = './' + html.match(/<script[^>]+src="\.\/(assets\/[^"]+)"/)[1], thin = fs.readFileSync(path.join(ROOT, main), 'utf8').split('\n').length < 60, room = thin ? 1 : 2.2;   // (a build with its names kept, for reading a profile, is about twice the size)
    if (part === 'comes') {
    // on paper: what each first screen brings of its own, before compression, without the two libraries (three.js, react)
    const own = Object.fromEntries(['globe', 'scene', 'stand', 'walk', 'family', 'events', 'home'].map(k => [k, Math.round([main, ...P[k]].filter(f => !lib(f)).reduce((n, f) => n + kb(f), 0))]));
    for (const k of ['globe', 'events', 'home']) ok(k + ': its own script is under 400 kB before compression, the libraries apart', own[k] < 400 * room, own[k] + ' kB');
    for (const k of ['scene', 'stand', 'walk', 'family']) ok(k + ': its own script is under 400 kB before compression, the libraries apart (the animals’ bodies come behind it)', own[k] < 400 * room, own[k] + ' kB');
    { const all = Object.fromEntries(['scene', 'stand', 'walk', 'family'].map(k => [k, Math.round([main, ...P[k], ...B[k]].filter(f => !lib(f)).reduce((n, f) => n + kb(f), 0) + (k === 'family' ? Math.max(...Object.values(K).map(kb)) : 0))])), was = { scene: 983, stand: 768, walk: 598, family: 846 };
      ok('and with what comes behind it (what makes each of the four live), none is heavier than when it all came in one', Object.keys(was).every(k => B[k].length && all[k] <= was[k] * room), JSON.stringify(all)); }
    // (four things no page may bring when it opens, and three that only come when they are asked for: what sculpts a body, which its worker has already; the painter of solid land; and the new drawing core)
    { const L = fs.readdirSync(path.join(ROOT, 'assets')).filter(f => f.endsWith('.js')), one = q => L.filter(f => q.test(f) && !/worker/.test(f)).map(f => './assets/' + f), kin = one(/^paint-/), late = { sculptor: one(/^sculptor-/), solid: one(/^solid-/), core: one(/^core-/) }, heavy = [...kin, ...one(/^(scene|stand|walk)-live-/), ...one(/^(alive|Meeting|packs|pose|soft)-/), ...Object.values(late).flat()], first = [main, ...Object.values(P).flat()], any = [...first, ...Object.values(B).flat()];
      ok('no page opens with what paints or moves the animals, and none is sent what sculpts them, solid land or the new core until it wants them', kin.length === 1 && Object.values(late).every(f => f.length === 1 && !any.includes(f[0])) && !heavy.some(f => first.includes(f)) && !first.some(f => /swell\[13\]/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))), JSON.stringify({ kin, late, early: heavy.filter(f => first.includes(f)), sent: Object.values(late).flat().filter(f => any.includes(f)) })); }
    // (what those who walk along do, and the dogs' voices, belong to the living picture of a family: in one piece of its own, behind that page, and in no other)
    { const L = fs.readdirSync(path.join(ROOT, 'assets')).filter(f => f.endsWith('.js')).map(f => './assets/' + f), has = q => L.filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes(q)), way = has('Declan is just tired.'), voice = has('Sound off').filter(f => way.includes(f)); ok('how the children and the dogs walk along, and how a dog is heard, come behind a family’s page and with no other', way.length === 1 && voice.length === 1 && B.family.includes(way[0]) && ![main, ...Object.values(P).flat(), ...['scene', 'stand', 'walk'].flatMap(k => B[k])].includes(way[0]), JSON.stringify({ way, voice })); }
    // (and each family's file brings the habits of its own animals, which nobody else is sent: creatures/habits.ts)
    { const H = require('../src/content/habits.json'), F = require('../src/content/families.json'), own = id => require('../src/content/family/' + id + '.json').members, bad = F.flatMap(f => own(f.id).filter(m => !m.habit || JSON.stringify(m.habit) !== JSON.stringify(H[m.id])).map(m => m.id)), with_ = f => /keys"?:\[\[0,\{\}\]/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), sent = [main, ...P.family, ...B.family].filter(with_), files = Object.values(K).filter(with_).length; ok('a family brings the habits of its own animals, and not those of all eleven families', F.length > 10 && files === F.length && !bad.length && !sent.length, JSON.stringify({ bad, sent, files })); }
    ok('no piece that opens with the app is over 600 kB, and the first of them is under 100 kB', kb(main) < 100 * room && Object.values(P).flat().every(f => kb(f) < 600 * room), JSON.stringify([kb(main), ...new Set(Object.values(P).flat())].map(f => typeof f === 'number' ? f : [f, Math.round(kb(f))])));
    const DIO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dioramas.json'), 'utf8')).map(d => d.site); ok('every scene has a file of its own, under 120 kB, named in the page', DIO.every(id => S[id] && kb(S[id][1]) < 120 * room), JSON.stringify(DIO.filter(id => !S[id] || kb(S[id][1]) >= 120 * room)));
    { const want = [...require('../src/content/sites.json').filter(x => x.at && x.painting).map(x => x.painting.f), ...require('../src/content/events.json').map(e => e.f)].filter(Boolean), card = f => path.join(ROOT, 'painted', 'cards', path.basename(f).replace(/\.\w+$/, '.webp')), miss = want.filter(f => !fs.existsSync(card(f)) || fs.statSync(card(f)).size > 200000);
      ok('every painting shown on a card has a copy of a card’s size (under 200 kB): the whole one comes when it is opened', want.length > 10 && !miss.length, JSON.stringify(miss)); } }
    // in the browser. `frugal`: a reader who asks to save data, so nothing is fetched ahead and what comes is what the screen needs
    const errs = [], go = async (hash, o = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: o.still ? 'reduce' : 'no-preference' }), p = await ctx.newPage(), asked = []; p.on('request', q => asked.push(q.url().replace(url, './'))); if (!o.broken) p.on('pageerror', e => errs.push(hash + ' ' + e.message)); if (o.before) await o.before(p);
      await p.addInitScript(frugal => { if (frugal) Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } }); const C = window.__calls = { on: false, ticks: [], now: null, all: {} };
        const wrap = (Q, k, kind) => { const f = Q && Q[k]; if (typeof f === 'function') Q[k] = function (...a) { if (C.on) { C.all[k] = (C.all[k] || 0) + 1; if (C.now) C.now[kind]++; } return f.apply(this, a); }; };
        for (const k of ['drawImage', 'putImageData', 'fill', 'stroke', 'fillRect', 'clearRect', 'fillText', 'strokeText', 'getImageData']) for (const Q of [CanvasRenderingContext2D.prototype, self.OffscreenCanvasRenderingContext2D && OffscreenCanvasRenderingContext2D.prototype]) wrap(Q, k, 'flat');
        for (const Q of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) wrap(Q, k, 'solid'); for (const k of ['readPixels', 'getError', 'finish']) wrap(Q, k, 'wait'); }
        const raf = window.requestAnimationFrame.bind(window); let at = -1; window.requestAnimationFrame = f => raf(t => { if (C.on && t !== at) { at = t; C.ticks.push(C.now = { flat: 0, solid: 0, wait: 0 }); } f(t); }); }, !!o.frugal);
      await p.goto(url + hash); return { ctx, p, asked }; };
    // (what a stretch of frames asked for, once the picture has been there a while: `tick`, how many times any loop of the page ran; `flat`, the middle one's canvas 2D calls among the frames that drew)
    const frames = async (p, ms) => { await p.evaluate(() => { const C = window.__calls; C.ticks = []; C.all = {}; C.now = null; C.on = true; }); await p.waitForTimeout(ms); return p.evaluate(() => { const C = window.__calls; C.on = false; const drew = C.ticks.filter(k => k.flat || k.solid), mid = k => drew.map(t => t[k]).sort((a, b) => a - b)[drew.length >> 1] || 0; return { tick: C.ticks.length, drew: drew.length, flat: mid('flat'), solid: mid('solid'), read: ['readPixels', 'getImageData', 'getError', 'finish'].reduce((n, k) => n + (C.all[k] || 0), 0), all: C.all }; }); };
    const SHOWN = [['globe', '', () => window.__globe3d && window.__globe3d.ready() && !!document.querySelector('.g3-lede')], ['scene', '#/diorama/hellcreek/at/67/above', () => window.__diorama && window.__diorama.there() && document.querySelector('.dio canvas')], ['stand', '#/diorama/hellcreek/at/67/stand', () => window.__diorama && document.querySelector('.stage-cv')?.style.visibility === '' && !document.querySelector('.dio-wait')], ['family', '#/family/tyrannosaurs/tyrannosaurus-rex', () => document.querySelector('canvas.fam-big')?.dataset.drawn === 'true']];
    if (part === 'frames' || part === 'scenes') for (const [k, hash, there] of SHOWN.filter(([k]) => (k === 'globe') === (part === 'frames'))) { const { ctx, p, asked } = await go(hash, { frugal: true }); const came = await p.waitForFunction(there, null, { timeout: 180000 }).then(() => true, () => false); await p.waitForTimeout(6000);
      const js = [...new Set(asked.filter(u => /\.js$/.test(u)))], mine = new Set([main, ...P[k], ...B[k] || []]), stray = js.filter(u => !mine.has(u) && /\/(Globe3D|three|Diorama|draw|Living|Walk|Meeting|scene-live|stand-live|walk-live|FamilyView|EventsView|Home|SiteView|World|Guide)-/.test(u)), places = js.filter(u => Object.values(S).some(s => s[1] === u));
      ok(k + ': it comes, and brings no piece that belongs only to another screen, nor any place but its own', came && !stray.length && places.length === (k === 'scene' || k === 'stand' ? 1 : 0), JSON.stringify({ came, stray, places }));
      const f = await frames(p, 4000); ok(k + ': no frame reads anything back from the chip or a canvas, or waits for them', came && f.read === 0, JSON.stringify(f));
      ok(k + ': what sculpts a body stays with its worker: the page has not asked for it, nor for solid land or the new core', !js.some(u => /\/(sculptor|solid|core)-/.test(u) && !/worker/.test(u)), JSON.stringify(js.filter(u => /sculptor|solid|core/.test(u))));
      if (k !== 'globe') ok(k + ': with a still camera a frame makes at most 60 canvas 2D calls', f.drew > 0 && f.flat <= 60, JSON.stringify(f)); await ctx.close(); }
    // the small ones of the row keep still, painted once from what the worker has sculpted: also a child dressed as the reader likes, of whom no picture is kept (it was fetched for them: 120 kB, and nobody had touched anything)
    if (part === 'scenes') { const { ctx, p, asked } = await go('#/family/tyrannosaurs/tyrannosaurus-rex', { before: p => p.addInitScript(() => localStorage.setItem('before-us-walkers', '{"kids":["big","middle"],"dog":null,"looks":{"big":{"as":"girl","skin":4,"hair":5,"style":4,"shirt":4}}}')) }); const fine = await p.waitForFunction(() => document.querySelector('.fam-row [data-walker=big] canvas')?.dataset.fine === 'true', null, { timeout: 180000 }).then(() => true, () => false); await p.waitForTimeout(1500);
      const got = asked.filter(u => /\/sculptor-/.test(u)), own = await p.evaluate(() => document.querySelector('.fam-row [data-walker=big] canvas').dataset.id); ok('a child dressed by the reader is painted in the row with nothing more fetched', fine && own === 'own-big' && !got.length, JSON.stringify({ fine, own, got })); await ctx.close(); }
    // the children and the dogs are half of the painter's text: a scene without them never makes it ready (it stood still twice as long for it), and whoever goes on from there to a family finds them painted all the same (creatures/body/paint.ts, `expectKin`)
    if (part === 'scenes') { const { ctx, p } = await go('#/diorama/hellcreek/at/67/stand', { frugal: true, before: p => p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, o = G.shaderSource, T = window.__text = { body: 0, kin: 0 }; G.shaderSource = function (s, t) { if (/void dog\(/.test(t)) T[/\bkid\.x\b/.test(t) ? 'kin' : 'body']++; return o.call(this, s, t); }; }) }), text = () => p.evaluate(() => ({ ...window.__text })), shown = f => p.waitForFunction(f, null, { timeout: 180000 }).then(() => true, () => false);
      const stood = await shown(SHOWN[2][2]), a = await text(); await p.evaluate(() => { location.hash = '#/diorama/hellcreek/at/67/above'; }); const lay = await shown(SHOWN[1][2]), b = await text(); await p.evaluate(() => { location.hash = '#/family/tyrannosaurs/tyrannosaurus-rex'; }); const met = await shown(SHOWN[3][2]), c = await text(), kid = met && await p.evaluate(() => document.querySelector('canvas.fam-big').dataset.kid);
      ok('a scene without children makes ready no painter that knows them, and a family opened from it has them painted', stood && lay && a.body > 0 && b.body > a.body && !b.kin && met && c.kin > 0 && !!kid, JSON.stringify({ stood, lay, met, a, b, c, kid })); await ctx.close(); }
    // on the lowest step of sharpness (engine/ease.ts) a small picture is not made of more triangles than it has pixels: counted by what paints them, the ground (it alone `sinks`) and the bodies (they alone have a Coat; `mode=1` throws the shadows)
    if (part === 'scenes') { const { ctx, p } = await go('#/family/tyrannosaurs/tyrannosaurus-rex', { frugal: true, before: p => p.addInitScript(() => { sessionStorage.setItem('before-us-land', '0'); const G = WebGL2RenderingContext.prototype, src = new WeakMap(), kind = new WeakMap(), T = window.__tri = { land: 0, body: [], shape: 0, on: false }; let cur = null;
        const wrap = (k, f) => { const o = G[k]; G[k] = function (...a) { f(...a); return o.apply(this, a); }; }; wrap('shaderSource', (s, t) => src.set(s, t)); wrap('attachShader', (q, s) => { const t = src.get(s) || ''; kind.set(q, /uniform float sinks/.test(t) ? 'land' : /uniform Coat/.test(t) ? /const int mode=1/.test(t) ? 'shape' : 'body' : kind.get(q)); }); wrap('useProgram', q => { cur = q && kind.get(q); }); wrap('drawElements', (m, n) => { if (!T.on || !cur) return; if (cur === 'body') T.body.push(n / 3); else T[cur] += n / 3; }); }) });
      const came = await p.waitForFunction(() => document.querySelector('canvas.fam-big')?.dataset.drawn === 'true', null, { timeout: 180000 }).then(() => true, () => false); await p.waitForTimeout(6000);
      const one = kept => p.evaluate(async kept => { const c = document.querySelector('canvas.fam-big'), T = window.__tri, G = WebGL2RenderingContext.prototype, clear = () => Object.assign(T, { land: 0, body: [], shape: 0 }); clear(); T.on = true; if (kept) { /* (what sculpts a whole picture at once is only fetched for one: docs/SMOOTH.md) */ let ok = false; for (const t0 = performance.now(); !ok && performance.now() - t0 < 60000; ok || await new Promise(r => setTimeout(r, 200))) { clear(); ok = !!c.keep(500); } T.on = false; return { ok, land: T.land, body: T.body, shape: T.shape }; } c.visit(0);
        // (one picture is from one last wash to the next: the greatest of five, at the beginning of the visit, when all of the two of them is seen from afar)
        const L = []; for (let i = 0; i < 5; i++) { clear(); await new Promise(r => { const t0 = performance.now(), look = () => T.land && T.body.length || performance.now() - t0 > 5000 ? r() : requestAnimationFrame(look); requestAnimationFrame(look); }); L.push({ land: T.land, body: [...T.body], shape: T.shape }); } T.on = false; const top = f => Math.max(...L.map(f)); return { land: top(q => q.land), all: top(q => q.body.reduce((a, b) => a + b, 0)), least: Math.min(...L.map(q => Math.min(...q.body))), shape: top(q => q.shape) }; }, kept), few = came && await one(false), whole = came && await one(true);
      ok('a family on the lowest step: the ground is under 25,000 triangles, the bodies under 16,000 and their shadows under 22,000, and the smallest of them has the coarsest build', came && few.land > 1000 && few.land < 25000 && few.all < 16000 && few.shape < 22000 && few.least < 6000, JSON.stringify(few)); ok('but a picture asked for to keep has the whole ground, every corner of it, and finer bodies', !!whole && whole.ok && whole.land > 60000 && Math.min(...whole.body) > few.least, JSON.stringify(whole)); await ctx.close(); }
    // …and it leaves no hole: the land of the lowest step beside the whole one from the same spot, the lower half of the picture in patches (somebody may have walked on between the two: most patches, not all)
    if (part === 'scenes') { const { ctx, p } = await go('#/diorama/hellcreek/at/67/stand', { frugal: true, before: p => p.addInitScript(() => sessionStorage.setItem('before-us-land', '0')) }); const came = await p.waitForFunction(() => window.__diorama && __diorama.living && __diorama.ready(), null, { timeout: 180000 }).then(() => true, () => false); await p.waitForTimeout(5000); await p.addStyleTag({ content: 'body * { visibility: hidden !important } .stage-cv { visibility: visible !important }' });
      const shot = async () => p.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = 12; c.height = 24; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 12, 24); return [...g.getImageData(0, 12, 12, 12).data]; }, (await p.screenshot()).toString('base64')), light = came && await shot(), whole = came && (await p.evaluate(() => { const L = __diorama.look(); return __diorama.set(__diorama.time(), L.yaw, L.pitch); }), await p.waitForTimeout(400), await shot());
      const off = came ? Array.from({ length: 144 }, (_, i) => Math.max(...[0, 1, 2].map(k => Math.abs(light[i * 4 + k] - whole[i * 4 + k])))) : []; ok('a place on the lowest step has its ground everywhere, as the whole picture has it', came && off.filter(d => d > 40).length <= 6, JSON.stringify({ came, off: off.filter(d => d > 40).length, most: Math.max(...off) })); await ctx.close(); }
    if (part === 'frames') { const { ctx, p } = await go('#/globe3d/67', { frugal: true, still: true }); await p.waitForFunction(SHOWN[0][2], null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(12000); const f = await frames(p, 4000); ok('a still globe, for someone who asked for less motion, runs no loop at all', f.tick <= 4 && f.drew <= 2, JSON.stringify(f)); await ctx.close(); }
    if (part === 'comes') {
    // what the next tap needs is on its way before it, once the globe has settled; and the page never goes round and round when a piece will not come
    { const { ctx, p, asked } = await go('#/globe3d/67', { still: true }); await p.waitForFunction(SHOWN[0][2], null, { timeout: 180000 }).catch(() => {}); const first = P.scene.filter(f => asked.includes(f) && !P.globe.includes(f)).length; const had = await p.waitForFunction(fs => fs.every(f => performance.getEntriesByName(new URL(f, location.href).href).length), [...P.scene, ...B.scene], { timeout: 90000 }).then(() => true, () => false);
      ok('once the globe has settled it fetches the pieces a scene needs, without being asked', had, JSON.stringify({ early: first, had })); await ctx.close(); }
    { const lost = P.family.find(f => /FamilyView/.test(f)), { ctx, p, asked } = await go('#/family/tyrannosaurs', { broken: true, before: p => p.route('**/' + path.basename(lost), r => r.fulfill({ status: 404, body: '' })) }); const said = await p.waitForFunction(() => /did not come through/.test(document.body.textContent), null, { timeout: 60000 }).then(() => true, () => false); await p.waitForTimeout(2500);
      const pages = asked.filter(u => /^\.\/(#.*)?$/.test(u)).length, bg = await p.evaluate(() => getComputedStyle(document.querySelector('main')).backgroundColor); ok('a piece that will not come: the page is loaded again once, then says so on its own dark ground, with a way to try again', said && pages === 2 && !/255, 255, 255/.test(bg) && await p.locator('main button').count() === 1, JSON.stringify({ said, pages, bg })); await ctx.close(); }
    { const slow = P.scene.find(f => /Diorama/.test(f)); let let_ = null; const held = new Promise(r => { let_ = r; }), { ctx, p } = await go('#/diorama/hellcreek/at/67/above', { before: p => p.route('**/' + path.basename(slow), async r => { await held; await r.continue(); }) }); await p.waitForSelector('.coming', { timeout: 60000 }); const seen = await p.waitForFunction(() => +getComputedStyle(document.querySelector('.coming > p')).opacity > 0.9, null, { timeout: 20000 }).then(() => true, () => false);
      const w = await p.evaluate(() => { const m = document.querySelector('.coming'), q = m.querySelector('p'), lum = c => c.match(/\d+/g).slice(0, 3).reduce((n, v) => n + +v, 0) / 3; return { say: q.textContent, late: parseFloat(getComputedStyle(q).animationDelay), page: lum(getComputedStyle(document.documentElement).backgroundColor), main: lum(getComputedStyle(m).backgroundColor), full: m.getBoundingClientRect().height >= innerHeight - 1, busy: m.getAttribute('aria-busy') }; }); let_();
      ok('while a piece is on its way the screen is its own dark, whole, and says so in a few quiet words that wait a moment before they show', seen && w.say.length > 6 && w.late <= 0.25 && w.page < 40 && w.main < 40 && w.full && w.busy === 'true', JSON.stringify(w)); const came = await p.waitForFunction(SHOWN[1][2], null, { timeout: 120000 }).then(() => true, () => false); ok('and when it comes the scene opens', came); await ctx.close(); } }
    // what makes a screen live comes behind its words and its kept picture (src/pieces.tsx, `behind`): asked for at once, before the screen's own file has so much as come; held back, the page stands without it; and if it will not come the page says so, and has no button that does nothing
    if (part === 'comes') for (const [k, hash, own, back, pic, says] of [['scene', '#/diorama/hellcreek/at/67/above', /\/Diorama-/, /scene-live-/, 'doors/hellcreek-card.webp', '.dio-cap'], ['stand', '#/diorama/hellcreek/at/67/stand', /\/Living-/, /stand-live-/, 'meet/stand-hellcreek.webp', '.dio-cap'], ['walk', '#/diorama/laetoli', /\/Walk-/, /walk-live-/, 'doors/laetoli-card.webp', '.dio-cap'], ['family', '#/family/tyrannosaurs/tyrannosaurus-rex', /\/FamilyView-/, /\/Meeting-/, 'meet/tyrannosaurus-rex.webp', '.fam-nature']]) { let first = null, second = null; const g1 = new Promise(r => { first = r; }), g2 = new Promise(r => { second = r; }), alive = { scene: '.dio-cv', stand: '.stage-cv', walk: '.dio-cv', family: 'canvas.fam-big' }[k];
      const { ctx, p, asked } = await go(hash, { before: async p => { await p.route(own, async r => { await g1; await r.continue(); }); await p.route(back, async r => { await g2; await r.continue(); }); } }), until = async f => { for (let i = 0; i < 150 && !f(); i++) await p.waitForTimeout(100); return f(); };
      const early = await until(() => B[k].every(f => asked.includes(f)) && asked.includes('./' + pic)); first(); const up = await p.waitForFunction(([says, pic]) => { const h = document.querySelector('h1'), s = document.querySelector(says), i = document.querySelector('img[src$="' + pic + '"]'), c = [...document.querySelectorAll('canvas')].some(c => c.style.background.includes(pic)); return !!h && h.textContent.length > 3 && !!s && s.textContent.length > 20 && (i ? i.complete && i.naturalWidth > 100 : c); }, [says, pic], { timeout: 30000 }).then(() => true, () => false);
      ok(k + ': what makes it live is asked for before its own file has come, with its kept picture; and while it is on its way the page has its name, its words and that picture', early && up, JSON.stringify({ early, up, missing: B[k].filter(f => !asked.includes(f)) }));
      // (a family's page has the button with the heads of those who come along, and them in the row at their true heights, from the first: when the heads and the living picture arrive, nothing on the page moves)
      const lies = () => p.evaluate(() => ['.fam-hero', '.wk-ask', '.wk-ask .wk-head', '.fam-row [data-walker]', '.fam-row button', '.fam-nature', '.fam-credit'].map(q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round).join(); })), was = k === 'family' ? await lies() : null; second(); const came = await p.waitForFunction(([k, q]) => k === 'family' ? document.querySelector(q)?.dataset.drawn === 'true' : !!window.__diorama && __diorama.there() && !!document.querySelector(q), [k, alive], { timeout: 180000 }).then(() => true, () => false); ok(k + ': and when it comes, it comes alive', came); if (was) { const heads = await p.waitForFunction(() => { const L = [...document.querySelectorAll('.wk-ask .wk-head')]; return L.length > 1 && L.every(c => c.dataset.drawn === 'true'); }, null, { timeout: 60000 }).then(() => true, () => false), now = await lies(); ok('family: who is coming along is there from the first, their heads come with the living picture, and nothing on the page moves for it', heads && was.every(Boolean) && was.join(' ') === now.join(' '), JSON.stringify({ heads, was, now })); } await ctx.close();
      const q = await go(hash, { broken: true, before: p => p.route(back, r => r.fulfill({ status: 404, body: '' })) }), said = await q.p.waitForFunction(() => !!document.querySelector('.unmoved button') && !!document.querySelector('h1'), null, { timeout: 60000 }).then(() => true, () => false); await q.p.waitForTimeout(1500); const pages = q.asked.filter(u => /^\.\/(#.*)?$/.test(u)).length, dead = await q.p.locator('.dio-zoom button, button.dio-be, .walk-sound, .walk-note, .wk-ask').count(), words = await q.p.locator(says).count();
      ok(k + ': if it will not come, the page is loaded again once, then keeps its words, says so in one line with a way to try again, and leaves out the buttons that would do nothing', said && pages === 2 && !dead && words === 1, JSON.stringify({ said, pages, dead, words })); await q.ctx.close(); }
    ok('smooth, ' + part + ': no page error', !errs.length, JSON.stringify(errs.slice(0, 3))); };
  if (run('smooth')) await smooth('comes');
  if (run('smooth-frames')) await smooth('frames');
  if (run('smooth-scenes')) await smooth('scenes');
  // A MOVING SCENE IN LAYERS (diorama/terrain.ts, landUnder; docs/SMOOTH.md). “Needs to run smoothly in browser” (Evan, 24 Dec 2026). The land lies on a canvas of its own under a clear one; nothing is read back
  // from the graphics chip; what stands still is not drawn again; and a picture asked for at an exact moment is still one whole picture, the same every time
  if (run('layers')) { const errs = [], ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const N = window.__calls = { read: 0, line: 0 }, on = (P, k, n) => { const f = P[k]; P[k] = function (...a) { if (n !== 'line' || this.canvas.classList.contains('dio-cv')) N[n]++; return f.apply(this, a); }; }; for (const k of ['readPixels', 'finish']) on(WebGL2RenderingContext.prototype, k, 'read'); on(CanvasRenderingContext2D.prototype, 'getImageData', 'read'); for (const k of ['fill', 'stroke']) on(CanvasRenderingContext2D.prototype, k, 'line');
      // (and frame by frame at the opening: how much was put on the clear canvas, and whether the land had come)
      const O = window.__open = []; let put = 0; for (const k of ['fill', 'stroke', 'drawImage', 'fillRect']) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (...a) { if (this.canvas.classList.contains('dio-cv')) put++; return f.apply(this, a); }; } const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { put = 0; f(t); if (O.length < 400) O.push([!!document.querySelector('.dio-earth'), put]); }); });
    await p.goto(url + '#/diorama/hellcreek/above'); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 120000 });
    const opening = await p.evaluate(() => { const O = window.__open, i = O.findIndex(q => q[0]); return { at: i, before: O.slice(0, i).reduce((n, q) => n + q[1], 0), first: O[i]?.[1], then: Math.max(...O.slice(i + 1, i + 60).map(q => q[1])) }; });
    ok('it opens a piece at a time: in the frame where the land first stands nothing else is painted, and what stands on it follows', opening.at >= 0 && opening.before === 0 && opening.first === 0 && opening.then > 20, JSON.stringify(opening));
    const live = await p.evaluate(async () => { const D = window.__diorama, N = window.__calls, wait = ms => new Promise(r => setTimeout(r, ms)); await wait(1500); N.read = N.line = 0; const f = D.frames(); await wait(3000); const n = D.frames() - f, out = { n, read: N.read, line: N.line / Math.max(1, n) }, c = document.querySelector('.dio-cv'), l = document.querySelector('.dio-earth'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let clear = 0; for (let i = 3; i < d.length; i += 4) if (!d[i]) clear++; return { ...out, clear: clear / (d.length / 4), land: !!l && l.getBoundingClientRect().width >= innerWidth }; });
    ok('a moving scene lies in layers: the land on a canvas of its own, under a clear one', live.n > 0 && live.land && live.clear > 0.3, JSON.stringify(live)); ok('while it moves nothing is read back from the graphics chip, and what keeps still is not drawn again', live.read === 0 && live.line < 200, JSON.stringify(live));
    const drag = await p.evaluate(async () => { const D = window.__diorama, c = document.querySelector('.dio-cv'), a = D.view(), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, buttons: 1 })); ev('pointerdown', 250, 300); for (let i = 1; i <= 10; i++) ev('pointermove', 250 - 6 * i, 300 + 3 * i); const v = D.view(), p0 = D.at(a.cx, a.cy); ev('pointerup', 190, 330); await new Promise(r => setTimeout(r, 1500)); return { dx: p0[0] - v.w / 2, dy: p0[1] - v.h / 2, left: c.style.transform }; });
    ok('a finger’s whole drag moves the ground with it, however few times it was painted, and it comes to rest', Math.abs(drag.dx + 60) < 1 && Math.abs(drag.dy - 30) < 1 && !drag.left, JSON.stringify(drag));
    // (a finger on an animal where it is seen, as a reader opens a card; it may have walked on by the time a slow machine hears the finger, so up to four tries)
    let card = null; for (let go = 0; go < 4 && !(card && card.card); go++) { const at = await p.evaluate(() => { const c = window.__diorama.cast().find(q => q.sx > 30 && q.sx < innerWidth - 30 && q.sy > 130 && q.sy < 500 && document.elementFromPoint(q.sx, q.sy)?.classList.contains('dio-cv')); return c && [c.sx, c.sy]; }); if (at) await p.touchscreen.tap(at[0], at[1]); await p.waitForTimeout(900); card = await p.evaluate(() => { const l = document.querySelector('.dio-earth'), s = getComputedStyle(l); return { card: !!document.querySelector('.dio-card .dio-size'), shown: s.display !== 'none' && s.visibility !== 'hidden' && l.getBoundingClientRect().width >= innerWidth }; }); }
    ok('the land is still there under an open card', !!card && card.card && card.shown, JSON.stringify(card));
    const exact = await p.evaluate(() => { const D = window.__diorama, at = t => { D.set(t); const c = document.querySelector('.dio-cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let open = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) open++; return { h: D.hash(), open }; }, a = at(200), z = at(140), b = at(200); return { a, z, b }; });
    ok('a scene asked for at one moment is one whole picture, the same each time', exact.a.open === 0 && exact.a.h === exact.b.h && exact.a.h !== exact.z.h, JSON.stringify(exact));
    // (only the places where something changed are painted again: nothing is left behind where an animal was, and nothing is missing; and one after another, over some seconds, so that something has moved)
    const patch = await p.evaluate(async () => { const D = window.__diorama, out = []; D.set(null); await new Promise(r => setTimeout(r, 1500)); for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 900)); out.push(D.patched()); } return out; }); ok('painted only where something changed, it looks as it would painted whole', patch.every(q => q.off < 0.001) && patch.some(q => q.share < 0.8), JSON.stringify(patch));
    // (“Stand among them” is a link and the one under it a button: they are to look like the pair they are)
    for (const [w, h] of [[390, 844], [1440, 900]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const two = await p.evaluate(() => [...document.querySelectorAll('.dio-foot .dio-be')].map(e => { const r = e.getBoundingClientRect(), g = document.createRange(), s = getComputedStyle(e); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return { h: r.height, off: Math.abs((q.top + q.bottom) / 2 - (r.top + r.bottom) / 2), side: Math.abs((q.left + q.right) / 2 - (r.left + r.right) / 2), line: s.textDecorationLine, round: s.borderRadius }; }));
      ok(w + ' wide: “Stand among them” has the shape of the button beside it, its words in the middle and not underlined', two.length === 2 && two.every(q => q.off < 1.5 && q.side < 1.5 && q.line === 'none' && q.round === two[0].round && Math.abs(q.h - two[0].h) < 1), JSON.stringify(two)); }
    await p.setViewportSize({ width: 390, height: 844 });
    // (seen from the side: what stands still lies behind; asked for at one moment it is still one whole picture)
    await p.evaluate(() => { location.hash = '#/diorama/khouribga'; }); await p.waitForFunction(() => window.__diorama && window.__diorama.id === 'khouribga' && window.__diorama.ready(), null, { timeout: 120000 }); const sea = await p.evaluate(async () => { const D = window.__diorama, c = document.querySelector('.dio-cv'), g = c.getContext('2d'), open = () => { const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++; return n / (d.length / 4); }; await new Promise(r => setTimeout(r, 800)); const back = document.querySelector('canvas[data-side="0"]'), r = back && back.getBoundingClientRect(), live = { open: open(), holds: !!r && r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight }; D.set(40); const a = { open: open(), h: D.hash() }; D.set(60); const z = D.hash(); D.set(40); return { live, a, z, b: D.hash() }; });
    ok('a sea seen from the side: its water lies behind a clear canvas while it moves, and is one whole picture, the same each time, when asked for at one moment', sea.live.open > 0.3 && sea.live.holds && sea.a.open === 0 && sea.a.h === sea.b && sea.a.h !== sea.z, JSON.stringify(sea));
    await p.evaluate(() => { location.hash = '#/globe3d/66'; }); await p.waitForFunction(() => !window.__diorama, null, { timeout: 60000 }); ok('left behind, it lets go of its land', await p.evaluate(() => !document.querySelector('.dio-earth'))); ok('a scene in layers: no page error', !errs.length, JSON.stringify(errs.slice(0, 3))); await ctx.close(); }

  // land with thickness (src/diorama/solid.ts), asked for by ?solid=1: without it nothing at all is different; with it an animal passes behind what is nearer and in front of what is further off, and stands on the land
  if (run('solid')) { const errs = [], cp = require('child_process'); let R = { pass: 0, fail: 1, told: ['it did not run'], found: {} }; try { R = JSON.parse(cp.spawnSync(process.execPath, [path.join(__dirname, 'solid.mjs'), '--json'], { encoding: 'utf8', maxBuffer: 6e7 }).stdout); } catch (e) { R.told.push(String(e)); } ok('solid land keeps its rules without a browser (app/scripts/solid.mjs)', R.pass > 40 && !R.fail, R.told.join('; ')); const id = Object.keys(R.found)[0] || 'hellcreek';
    const open = async (how, o = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, ...o.ctx }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); if (o.bare) await p.route(/dioramas?.*\.json/, async r => { const g = await r.fetch(), j = await g.json(), cut = d => { delete d.solid_land; return d; }; await r.fulfill({ response: g, json: Array.isArray(j) ? j.map(cut) : cut(j) }); }); await p.goto(url + '#/diorama/' + id + UP(id) + how); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 120000 }); return p; };
    const hashes = async p => p.evaluate(() => { const D = window.__diorama; return [12, 70, 110].map(t => { D.set(t); return D.hash(); }); });
    { const p = await open(''), a = await hashes(p), s = await p.evaluate(() => { const q = window.__diorama.solid(); return { on: q.on, sheets: q.sheets, land: !!q.land }; }), said = await p.evaluate(() => document.body.textContent.includes('cut like a slice of cake')); await p.context().close(); const p2 = await open('', { bare: true }), c = await hashes(p2); await p2.context().close(); ok('without the switch the scene is the one it was, to the pixel: what its file says of solid land changes nothing', a.join() === c.join() && !s.on && !s.sheets && !s.land && !said, JSON.stringify({ a, c, s })); }
    const p = await open('?solid=1'), lone = await open('?solid=1&land=only'), look = (q, x, y, t) => q.evaluate(([x, y, t]) => { const D = window.__diorama; D.set(t); D.look(x, y, 5); }, [x, y, t]);
    { const s = await p.evaluate(() => { const q = window.__diorama.solid(); return { on: q.on, land: !!q.land }; }), a = await hashes(p), c = await hashes(p); ok('with the switch the land is solid, and one moment is one picture, the same each time', s.on && s.land && a.join() === c.join() && new Set(a).size === 3, JSON.stringify({ s, a, c })); }
    // what is seen of a log or a trunk with the animals there, and without them (the leaves stand aside for them in both, or it would be the leaves that differ): the same where the animal is behind it, another thing where it is in front
    const part = async m => { const out = []; for (const q of [p, lone]) { await look(q, m.x, m.y, m.t); out.push(await q.evaluate(m => { const D = window.__diorama, [x, y] = D.at(m.x, m.y), v = D.view(), w = 0.3 * m.r * v.ppm, k = D.pixels(x - w, y - 0.8 * m.z * v.ppm - w, 2 * w, 2 * w); return k.d; }, m)); } const [a, c] = out; let n = 0, of = 0; for (let i = 0; i < a.length; i += 4) { of++; if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 60) n++; } return n / of; };
    const pick = l => { const out = []; for (const m of l || []) if (out.length < 3 && !out.some(q => q.who === m.who && q.k === m.k)) out.push(m); return out; }, F = R.found[id] || {}; { const got = []; for (const m of pick(F.behind)) got.push([+(await part(m)).toFixed(2), m.who + ' behind a ' + m.of + ' at ' + m.t + ' s']); ok('an animal that goes behind a log or a trunk is hidden by it', got.length > 0 && got.every(g => g[0] < 0.1), JSON.stringify(got)); }
    { const got = []; for (const m of pick(F.front)) got.push([+(await part(m)).toFixed(2), m.who + ' in front of a ' + m.of + ' at ' + m.t + ' s']); ok('and one that goes in front of it hides it', got.length > 0 && got.filter(g => g[0] > 0.5).length >= Math.ceil(got.length / 2), JSON.stringify(got)); }
    { const r = await p.evaluate(async () => { const D = window.__diorama, out = []; D.set(45); D.look(0, 0, 3); const L = D.solid().land; for (const q of D.cast().filter(q => q.zone === 'bank' && q.len > 3 && q.sx > 40 && q.sx < 350 && q.sy > 130 && q.sy < 480).slice(0, 5)) { /* (a finger on the picture itself, as a reader’s; and the card is given the time a slow machine needs) */ const c = document.querySelector('.dio-cv'), o = { bubbles: true, pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: q.sx, clientY: q.sy }, card = async yes => { for (let i = 0; i < 100 && !!document.querySelector('.dio-card') !== yes; i++) await new Promise(r => setTimeout(r, 50)); return document.querySelector('.dio-card')?.textContent || ''; }; c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new PointerEvent('pointerup', o)); out.push([q.name, await card(true), L.z(q.x, q.y), D.at(q.x, q.y)[1] - q.sy]); document.querySelector('.dio-card .x')?.click(); await card(false); await new Promise(r => setTimeout(r, 400)); } return out; }); ok('an animal on high ground is seen up there, and a tap on it names it', r.length > 0 && r.every(q => q[3] >= 0) && r.filter(q => q[1].includes(q[0])).length >= Math.ceil(r.length / 2), JSON.stringify(r.map(q => [q[0], q[1].slice(0, 40), q[2], q[3]]))); }
    ok('“How sure are we?” tells of the banks and the fallen trees', await p.evaluate(async () => { [...document.querySelectorAll('button')].find(q => /How sure/.test(q.textContent))?.click(); const has = () => { const s = document.querySelector('.dio-sure')?.textContent || ''; return s.includes('cut like a slice of cake') && s.includes('How high it stood is a guess') && s.includes('Where it lies is a guess'); }; for (let i = 0; i < 100 && !has(); i++) await new Promise(r => setTimeout(r, 50)); return has(); }));
    await p.evaluate(() => { location.hash = '#/globe3d/66'; }); await p.waitForFunction(() => !window.__diorama, null, { timeout: 60000 }); ok('left behind, solid land is let go of', await p.evaluate(() => !document.querySelector('.dio-earth'))); await p.context().close(); await lone.context().close();
    { const q = await open('?solid=1', { ctx: { reducedMotion: 'reduce' } }), r = await q.evaluate(async () => { const D = window.__diorama, a = D.hash(), f = D.frames(); await new Promise(r => setTimeout(r, 1500)); return { same: a === D.hash(), on: D.solid().on }; }); ok('for people who ask for less motion it keeps still', r.same && r.on, JSON.stringify(r)); await q.context().close(); }
    ok('solid land: no page error', !errs.length, JSON.stringify(errs.slice(0, 3))); }

  // the new way a scene is drawn (docs/CORE.md; src/core), with ?core=1 until scenes have moved over: what a picture costs is counted at the chip, so these numbers are the same on every machine
  if (run('core')) { const errs = [], cp = require('child_process'); for (const f of ['core.mjs', 'core-bodies.mjs', 'core-land.mjs']) { const file = path.join(__dirname, f); if (f !== 'core.mjs' && !fs.existsSync(file)) continue; const kid = cp.spawnSync(process.execPath, [file], { encoding: 'utf8' }); ok('what can be checked without a browser holds (app/scripts/' + f + ')', kid.status === 0 && / 0 failed/.test(kid.stdout), kid.stdout + kid.stderr.slice(0, 400)); }
    const open = async (how, o = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...o.ctx }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); if (o.first) await p.addInitScript(o.first); await p.goto(url + '#/diorama/hellcreek/above' + how); await p.waitForFunction(() => window.__diorama && window.__diorama.ready(), null, { timeout: 120000 }); return p; }, told = p => p.evaluate(() => window.__core.told()), soon = p => p.evaluate(() => [getComputedStyle(document.querySelector('.dio-soon')).display !== 'none', document.querySelector('.dio-cv').style.opacity]);
    { const p = await open(''); ok('without the switch nothing of it is there', await p.evaluate(() => !window.__core)); await p.context().close(); }
    const p = await open('?core=1'), c0 = await p.evaluate(() => window.__core.clock()); await p.waitForTimeout(5000); const t = await told(p), m = t.most, c1 = await p.evaluate(() => window.__core.clock());
    ok('with it the scene is drawn on one canvas, and time goes on', t.up && t.frames > 3 && c1 > c0 && await p.evaluate(() => document.querySelectorAll('.dio canvas').length === 1), JSON.stringify([t, c0, c1])); ok('nothing is copied, nothing is read back, and no program is made while it moves', !m.copies && !m.reads && !t.late, JSON.stringify(m));
    ok('a picture keeps to its budget (docs/CORE.md): at most 60 draws, 2 passes, 330 000 triangles, 160 KB sent', m.draws <= 60 && m.passes <= 2 && m.tris <= 330000 && m.sent <= 160 * 1024 && t.held <= 120e6, JSON.stringify([m, t.held])); ok('the page has as many pixels as the governor allows, no more', t.size[0] <= Math.round(390 * t.scale) + 1 && t.size[1] <= Math.round(844 * t.scale) + 1, JSON.stringify([t.size, t.scale])); ok('the kept picture goes when the first one is there', (await soon(p)).join() === 'false,');
    { const same = await p.evaluate(async () => { const D = window.__diorama, at = async q => { D.set(q); while (!D.ready()) await new Promise(r => setTimeout(r, 30)); let h = 7; for (const v of D.pixels(0, 0, 390, 844).d) h = (h * 31 + v) | 0; return h; }, a = await at(33), c = await at(71), e = await at(33); return { a, c, e }; }); ok('one moment is one picture, the same each time it is asked for', same.a === same.e && same.a !== same.c, JSON.stringify(same)); }
    { const r = await p.evaluate(async () => { const D = window.__diorama, out = []; D.set(45); while (!D.ready()) await new Promise(r => setTimeout(r, 30)); for (const q of D.cast().filter(q => q.zone === 'bank' && q.len > 3 && q.sx > 40 && q.sx < 350 && q.sy > 130 && q.sy < 480).slice(0, 4)) { const c = document.querySelector('.dio-cv'), o = { bubbles: true, pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: q.sx, clientY: q.sy }; c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new PointerEvent('pointerup', o)); await new Promise(r => setTimeout(r, 400)); out.push([q.name, (document.querySelector('.dio-card') || {}).textContent || '']); document.querySelector('.dio-card .x')?.click(); await new Promise(r => setTimeout(r, 100)); } return out; }); ok('a tap on an animal names it', r.length > 0 && r.filter(q => q[1].includes(q[0])).length >= Math.ceil(r.length / 2), JSON.stringify(r.map(q => [q[0], q[1].slice(0, 40)]))); }
    { await p.evaluate(() => { window.__diorama.set(null); window.__core.drop(500); }); await p.waitForFunction(() => !window.__core.told().up); const gone = await soon(p); await p.waitForFunction(() => window.__core.told().back === 1 && window.__core.told().up, null, { timeout: 60000 }); const a = (await told(p)).frames; await p.waitForTimeout(3000); const q = await told(p); ok('when the chip is taken away the kept picture stands in, and then the scene goes on', gone.join() === 'true,0' && q.frames > a && (await soon(p)).join() === 'false,', JSON.stringify([gone, a, q])); }
    { const t0 = await p.evaluate(() => window.__core.clock()); await p.click('.dio-foot button.dio-be'); await p.click('.pl-pick li button:has(b:text-is("Triceratops"))'); await p.waitForSelector('.play'); await p.waitForFunction(() => !!window.__diorama.you(), null, { timeout: 30000 }); const a = await p.evaluate(() => window.__diorama.you().at); await p.keyboard.down('ArrowLeft'); await p.waitForFunction(k => { const q = window.__diorama.you().at; return Math.hypot(q[0] - k[0], q[1] - k[1]) > 0.6; }, a, { timeout: 60000 }).catch(() => {}); await p.keyboard.up('ArrowLeft'); const z = await p.evaluate(() => window.__diorama.you().at), n = await told(p);
      ok('one can be one of the animals, and it goes where the keys say', Math.hypot(z[0] - a[0], z[1] - a[1]) > 0.6 && z[0] < a[0] && n.up, JSON.stringify([a, z])); await p.evaluate(() => [...document.querySelectorAll('.play button')].find(q => /back|leave|watch/i.test(q.textContent + (q.getAttribute('aria-label') || '')))?.click()); await p.waitForFunction(() => !window.__diorama.you(), null, { timeout: 10000 }); await p.waitForTimeout(1500); const t1 = await p.evaluate(() => window.__core.clock()); ok('and when it is left, the day goes on from where it was', t1 >= t0 - 0.5 && t1 < t0 + 20, t0 + ', ' + t1); }
    await p.evaluate(() => { location.hash = '#/globe3d/66'; }); await p.waitForFunction(() => !window.__diorama && !window.__core, null, { timeout: 60000 }); await p.context().close();
    { const q = await open('?core=1', { ctx: { reducedMotion: 'reduce' } }), r = await q.evaluate(async () => { const a = window.__core.told().frames; await new Promise(r => setTimeout(r, 1500)); return [a, window.__core.told().frames]; }); ok('for people who ask for less motion there is one picture, and it stays', r[0] > 0 && r[0] === r[1], r.join());
      await q.evaluate(() => window.__core.drop(500)); await q.waitForFunction(() => !window.__core.told().up); const gone = await soon(q), back = await q.waitForFunction(() => window.__core.told().back === 1 && window.__core.told().up && document.querySelector('.dio-cv').style.opacity === '', null, { timeout: 60000 }).then(() => true, () => false), z = (await told(q)).frames; await q.waitForTimeout(1500); ok('and when the chip is taken away and given back, that picture is there again, and stays', gone.join() === 'true,0' && back && (await soon(q)).join() === 'false,' && (await told(q)).frames === z, JSON.stringify([gone, back, await soon(q), z])); await q.context().close(); }
    { const q = await open('?core=1', { first: () => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' && this.classList.contains('dio-cv') ? null : f.call(this, k, ...a); }; } }); ok('where there is no such chip the scene is drawn as it was before', await q.evaluate(() => !window.__core && window.__diorama.frames() > 0)); await q.context().close(); }
    ok('the new way: no page error', !errs.length, JSON.stringify(errs.slice(0, 3))); }

  lap(null); await b.close(); srv.close();
  console.log((ONLY ? 'only ' + ONLY.join(', ') + ': ' : '') + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
});
