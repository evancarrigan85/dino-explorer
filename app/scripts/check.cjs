// Checks on the built app (app/dist), served over http as it will be: node app/scripts/check.cjs  (after npm run build)
// Exits 1 on any failure. Uses the Playwright installed at the repository root.
const { chromium } = require('../../node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'dist');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.log('  FAIL', name, extra); } };
// a moment of the living globe, reached as a reader reaches it: “Take me to…”, whose first offers are the moments (Evan, 15 Dec 2026: “Fix the time
// controls”; they left the time panel, and beside the title only on a tall wide screen)
const moment = async (p, label) => { await p.locator('.g3-findbtn:visible').first().click(); await p.locator('.g3-find-it', { hasText: label }).first().click(); };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
// every painting the timeline bar can preview has its small copy (tools/build_thumbs.py), so a finger running past one fetches kilobytes, not a megabyte
{ const want = [...require('../src/content/sites.json').filter(x => x.at && x.painting).map(x => x.painting.f), ...require('../src/content/events.json').filter(e => e.at && e.kind !== 'extinction').map(e => e.f)];
  const miss = want.filter(f => !fs.existsSync(path.join(ROOT, 'painted', 'thumbs', path.basename(f))) || fs.statSync(path.join(ROOT, 'painted', 'thumbs', path.basename(f))).size > 40000);
  ok('every painting on the timeline bar has a small copy (under 40 kB) for its preview', want.length > 10 && !miss.length, JSON.stringify(miss)); }
srv.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  for (const [dev, vp, mob] of [['desktop', { width: 1400, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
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
      await p.click('.gh-go'); await p.waitForTimeout(4200);
      ok(dev + ': “Step into it” zooms the live globe in, and the site’s painting takes over with no second opening', /^#\/site\/kemkem\/from-globe$/.test(await p.evaluate(() => location.hash)) && await p.locator('.earth').count() === 0 && await p.locator('.pview img').count() === 1);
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
    ok(dev + ': choosing an animal shows its size, whether it is to scale, and its silhouette credit and licence', /about 17 m|about 56 ft/.test(card) && /drawn to scale/.test(card) && /Silhouette by/.test(card) && /CC0|CC BY/.test(card));
    // metric and imperial
    await p.click('.units button:has-text("m")'); await p.waitForTimeout(200);
    const met = await p.locator('.panel .size').innerText();
    await p.click('.units button:has-text("ft")'); await p.waitForTimeout(200);
    const imp = await p.locator('.panel .size').innerText();
    ok(dev + ': the units switch between metres and feet (Spinosaurus: about 17 m / about 56 ft)', /about 17 m/.test(met) && /about 56 ft/.test(imp), met + ' / ' + imp);
    await p.click('.units button:has-text("m")'); await p.waitForTimeout(150);
    await p.click('.panel .x'); await p.waitForTimeout(200);
    await p.click('text=Overview'); await p.waitForTimeout(3500);               // back to the whole place, so every name is on screen
    await p.locator('.tag').nth(2).click(); await p.waitForTimeout(2500);        // the third animal's label: Carcharodontosaurus
    { await p.click('.panel .x'); await p.locator('.tag').nth(4).click(); await p.waitForTimeout(2500);   // the abelisaurid: its size has a paper
      const c = await p.locator('.panel').innerText();
      ok(dev + ': an estimated size says where it comes from, with its paper', /From a paper/.test(c) && /Chiarenza/.test(c) && await p.locator('.panel .basis a[href^="https://doi.org/10.7717/peerj.1754"]').count() === 1, c.slice(0, 160));
      await p.click('.panel .x'); await p.click('text=Overview'); await p.waitForTimeout(3500); await p.locator('.tag').nth(2).click(); await p.waitForTimeout(2500); }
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
  { const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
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
  { const { SITE_SCENES, sizeText } = require('../../tools/source/data_sites.js');
    const p = await b.newPage(); await p.goto(url + '#/site/kemkem'); await p.waitForTimeout(800);
    const want = SITE_SCENES[0].cast.flatMap(c => [sizeText(c, 'metric'), sizeText(c, 'imperial')]);
    ok('sizes: every animal has a size, and the app and the old page agree on its words (metric and imperial)', SITE_SCENES.every(s => s.cast.every(c => c.len > 0 && c.sz)) && want.every(w => w && !/not known/.test(w)));
    await p.close(); }
  // motion on, as most readers have it: the living globe turns slowly by itself, and its loop runs at most once a screen refresh (8 Dec 2026: a
  // frame that asked twice for the next one doubled them at every refresh, and the first load froze on Evan's phone)
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.goto(url + '#/globe3d/66');
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }).then(() => true, () => false);
    await p.waitForTimeout(2000); const a = ready ? await p.evaluate(() => window.__globe3d.perf()) : null, s0 = Date.now();
    await p.waitForTimeout(2000); const c = ready ? await p.evaluate(() => window.__globe3d.perf()) : null, ms = Date.now() - s0;
    const runs = a && c ? c.frames + c.idle - a.frames - a.idle : -1;
    ok('motion on: the living globe turns by itself, and its loop runs at most once a screen refresh, so the page never freezes', ready && runs > 0 && runs <= ms / 1000 * 90 && c.frames > a.frames,
      JSON.stringify({ runs, ms, drawn: a && c ? c.frames - a.frames : null }));
    // its slow turn goes by the time passed, never faster than its rate (0.35 of a turn a minute ÷ 60: about 2° a second), whatever the screen's
    // refresh; a step a frame had turned it twice as fast on a phone that refreshes 120 times a second
    { const az = q => Math.atan2(q[0], q[2]), c0 = ready ? await p.evaluate(() => window.__globe3d.cam()) : null, s1 = Date.now(); await p.waitForTimeout(2000);
      const c1 = ready ? await p.evaluate(() => window.__globe3d.cam()) : null, sec = (Date.now() - s1) / 1000;
      let d = c0 && c1 ? Math.abs(az(c1) - az(c0)) : -1; if (d > Math.PI) d = 2 * Math.PI - d;
      ok('motion on: the slow turn goes by the time passed, never faster than about 2° a second', d > 0 && d <= 1.25 * 0.35 * 2 * Math.PI / 60 * sec, JSON.stringify({ deg: +(d * 180 / Math.PI).toFixed(3), sec })); }
    await ctx.close(); }
  // reduced motion: no fly-in, and the clock stays still
  { const ctx = await b.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(url + '#/site/kemkem'); await p.waitForTimeout(2500);
    const a = await p.screenshot(); await p.waitForTimeout(1200); const c = await p.screenshot();
    ok('reduced motion: the scene holds still', Buffer.compare(a, c) === 0); await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(url + '#/events/cretaceous'); await p.waitForTimeout(1200);
    ok('reduced motion: a painting opens at rest, its beats as numbered marks beside its label', await p.locator('.plate.still .plate-frame.done').count() === 1 && await p.locator('.plate-mark').count() === require('../src/content/events.json').find(e => e.id === 'cretaceous').beats.length && await p.locator('.plate-cap').count() === 0);
    await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(), hint = {};   // the periods as panoramas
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
  for (const [dev, vp, mob] of [['desktop', { width: 1000, height: 640 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' }); const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url);   // the standard view: an empty address opens the living globe
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready(), null, { timeout: 240000 }).then(() => true, () => false);
    { const v = await p.evaluate(() => ({ hash: location.hash, links: [...document.querySelectorAll('.g3-views a')].map(a => [a.textContent, a.getAttribute('href')]) }));
      ok(dev + ': the site opens on the living globe, 66 million years ago, with the classic view and the drawn globe one tap away', v.hash === '#/globe3d/66'
        && JSON.stringify(v.links) === JSON.stringify([['Classic view', '../dino-explorer.html'], ['The drawn globe', '#/at/66']]), JSON.stringify(v)); }
    const pr = ready ? await p.evaluate(() => window.__globe3d.probe()) : null;
    ok(dev + ': the living globe draws the Earth 66 million years ago, lit, in the space between the title and the controls', ready && pr && pr.lit > 0.12 && pr.lit < 0.8 && pr.rgb && pr.rgb.some(v => v > 30),
      JSON.stringify(pr));
    // on a phone the Earth has most of the screen (Evan, 13 Dec 2026, from a phone: “The main view for the 3d globe is pretty bad”; it had 250 px
    // between a tall title and a tall time panel, and sat under the climate line): most of the width, below the title, above the time panel
    if (mob && ready) { const lay = await p.evaluate(() => { const l = window.__globe3d.light(), d = window.devicePixelRatio, st = getComputedStyle(document.querySelector('.g3'));
        return { top: Math.round((l.h - l.box[3]) / d), bot: Math.round((l.h - l.box[1]) / d), d: Math.round(2 * l.r / d), head: parseFloat(st.getPropertyValue('--g3-top')),
          foot: innerHeight - parseFloat(st.getPropertyValue('--g3-foot')), w: innerWidth }; });
      ok(dev + ': on a phone the Earth fills most of the width, below the title and above the time panel', lay.d >= 0.72 * lay.w && lay.top >= lay.head - 6 && lay.bot <= lay.foot + 6, JSON.stringify(lay)); }
    // the first screen says what this is, in a sentence, and what to try first (the share eval, 16 Dec 2026: no word said it); the hint goes at the
    // first touch, key or wheel, and the sentence folds away with it (a first visit's words), so the Earth keeps the screen; neither lies on the
    // Earth's controls
    { const seen = () => p.evaluate(() => { const v = e => !!e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.5, i = document.querySelector('.g3-when .g3-intro'), h = document.querySelector('.g3-hint');
        const hr = h && h.getBoundingClientRect(), tr = document.querySelector('.g3-time').getBoundingClientRect();
        return { intro: v(i) ? i.textContent : '', hint: v(h) ? h.textContent : '', above: !!hr && hr.bottom <= tr.top - 4, size: i ? parseFloat(getComputedStyle(i).fontSize) : 0 }; });
      const f0 = await seen(); await p.keyboard.press('Shift'); await p.waitForTimeout(700); const f1 = await seen();
      const said = s => s.split(/(?<=[.!?:])\s+/).some(x => x.split(/\s+/).length >= 6 && /\b(earth|planet|globe)\b/i.test(x) && /\b(evidence|lived|where)\b/i.test(x));
      ok(dev + ': the first screen says what this is in a sentence a child can read, and what to try first; the hint goes at the first key or touch, and the sentence folds away',
        said(f0.intro) && f0.size >= 13 && /Drag the timeline/.test(f0.hint) && /Tap the globe/.test(f0.hint) && f0.above && !f1.hint && !f1.intro, JSON.stringify({ f0, f1 })); }
    // the time panel is three rows (Evan, 15 Dec 2026: “Fix the time controls”): the bar with ▶ and its “?”, the chapters, and one row of buttons;
    // the moments sit beside the title only on a tall wide screen, and are always the first thing “Take me to…” offers
    { const tp = await p.evaluate(() => ({ h: Math.round(document.querySelector('.g3-time').getBoundingClientRect().height), side: document.querySelectorAll('.g3-moments').length,
        rows: new Set([...document.querySelectorAll('.g3-time button')].filter(b => b.offsetParent).map(b => Math.round(b.getBoundingClientRect().top / 8))).size }));
      await p.locator('.g3-findbtn:visible').first().click(); await p.waitForTimeout(200);
      tp.offer = (await p.locator('.g3-find-it').allInnerTexts()).map(x => x.split('\n')[0]); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      ok(dev + ': the time panel is small (the bar, its chapters and one row of buttons), and the moments are the first thing “Take me to…” offers', tp.h <= 160 && tp.side === 0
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
    // at the start of the Age of Mammals' share, 0.555 of the way along); what has not happened yet is dimmed; the zooming dial is one tap away
    { const tb = await p.evaluate(() => { const b = document.querySelector('.ts-bar'), r = b.getBoundingClientRect(), k = document.querySelector('.ts-knob').getBoundingClientRect(),
          a = document.querySelector('.ts-ahead').getBoundingClientRect();
        return { u: (k.left + k.width / 2 - r.left) / r.width, ahead: Math.abs(a.left - (k.left + k.width / 2)) < 2 && a.right >= r.right - 1, segs: document.querySelectorAll('.ts-seg').length,
          eras: [...document.querySelectorAll('.ts-eras .ts-name')].map(e => e.textContent), on: document.querySelector('.ts-eras .ts-name.on')?.textContent,
          clash: [...document.querySelectorAll('.ts-eras .ts-name')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return [q.left, q.right]; })
            .some((q, i, all) => i && q[0] < all[i - 1][1] + 4),
          help: document.querySelector('.ts-main > .g3-q')?.getAttribute('aria-label'), play: !!document.querySelector('.ts-main > .g3-play, .ts-main > button.g3-play'),
          vt: b.getAttribute('aria-valuetext'), role: b.getAttribute('role'), dial: !!document.querySelector('.td-cv') }; });
      ok(dev + ': the timeline bar is the standard: all of time on one bar, its periods as chapters (named where there is room, never one name over another), 66 million years ago where its share says, the rest of time dimmed, stretched and saying so, the zooming dial a tap away',
        !tb.dial && tb.role === 'slider' && Math.abs(tb.u - 0.555) < 0.006 && tb.ahead && tb.segs === 16 && (mob ? tb.eras.length >= 4 : tb.eras.length === 6 && tb.eras[0] === 'Precambrian') && tb.on === 'Mesozoic' && !tb.clash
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
        t1 > 66 && Math.abs(dx1 - 40) < 3 && dx2 > 8 && dx2 < 14 && /million years ago/.test(bub) && /Earth’s history as one day: \d+:\d\d:\d\d pm/.test(bub) && /tenth/.test(bub), JSON.stringify({ t1, dx1, dx2, bub }));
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
    await p.click('.g3-laybtn'); await p.waitForTimeout(200);
    // (grouped: the main switches first, the rest under a quiet “More layers”, which opens them all; the share eval, 16 Dec 2026, found seventeen at once)
    const main = await p.evaluate(() => { const g = document.querySelector('.g3-layers'); return g ? { n: g.querySelectorAll('.g3-layer').length, more: !!g.querySelector('.g3-laymore'),
      fits: g.getBoundingClientRect().bottom <= (document.querySelector('.g3-time') || document.body).getBoundingClientRect().top + 2, names: [...g.querySelectorAll('.g3-layer > button')].map(b => b.getAttribute('aria-label')) } : null; });
    if (main && main.more) { await p.click('.g3-laymore'); await p.waitForTimeout(200); }
    const lay = await p.evaluate(() => { const g = document.querySelector('.g3-layers'); if (!g) return null; const r = g.getBoundingClientRect(), bs = [...g.querySelectorAll('.g3-layer > button:not(.g3-q)')], qs = g.querySelectorAll('.g3-layer > .g3-q').length;
      return { n: bs.length, notes: bs.filter(b => b.querySelector('small') && b.querySelector('small').textContent.length > 8).length, on: r.left >= 0 && r.right <= innerWidth && r.top >= 0, rocks: bs.some(b => b.getAttribute('aria-label') === 'Climate rocks'), qs }; });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(dev + ': the living globe’s layers are one button and a panel of switches, each saying what it shows, on screen, closed by Escape', lay && lay.n >= 10 && lay.notes === lay.n && lay.qs === lay.n && lay.on && lay.rocks && await p.locator('.g3-layers').count() === 0, JSON.stringify(lay));
    ok(dev + ': the Layers panel opens on its main switches (names, places, life, waters, ice, plates, fossils, beneath the ground), all above the time panel, and “More layers” opens the other nine',
      main && main.more && main.n === 8 && main.fits && ['Names', 'Life', 'Fossil finds', 'Beneath the ground'].every(w => main.names.includes(w)) && !main.names.includes('Empires') && lay && lay.n === 17, JSON.stringify(main));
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
          want: Math.round(innerWidth / 2 - (Lc + document.querySelector('.g3-right').offsetLeft - 16) / 2), intro: getComputedStyle(document.querySelector('.g3-intro')).visibility }; });
      if (mob) { await p.click('.g3-grip'); await p.waitForTimeout(300); sh.up = Math.round(await p.evaluate(() => document.querySelector('.g3-right').getBoundingClientRect().top)); }
      await p.locator('.g3-info.lf > .x').first().click(); await p.waitForTimeout(800);
      sh.back = await p.evaluate(() => getComputedStyle(document.querySelector('.g3-time')).opacity === '1' && !document.querySelector('.g3.carded')); sh.off1 = await p.evaluate(() => window.__globe3d.offset());
      ok(dev + (mob ? ': an open card takes the time panel’s place at the bottom, its handle raises it, and closing it brings the time panel back'
        : ': with a card open the globe moves out from under it, midway between the title’s words and the card (the opener, folded away, not counted), and back when it closes'), mob ? sh.timeHidden && sh.bottom > sh.h - 30 && sh.top > sh.h * 0.45 && sh.up < sh.h * 0.2 && sh.back
        : !sh.timeHidden && sh.off > off0 + 20 && sh.intro === 'hidden' && Math.abs(sh.off - Math.max(off0, sh.want)) <= 2 && sh.off1 === off0 && sh.back, JSON.stringify({ off0, ...sh })); }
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
        /[Tt]oday this ground is (at|near) /.test(card) && /(above|below) the sea of the time|not known/.test(card) && /Scotese/.test(card) && /its block \d+/.test(card) && /cm a year/.test(card) && !/fingernails/.test(card) && !/Block \d+ of the model/.test(card) && /Merdith/.test(card) && /Paleobiology Database/.test(card), card.replace(/\s+/g, ' ').slice(0, 300));
      // (it leads with a plain sentence: land or sea and how high or deep, how far from the equator, and where that ground is today)
      const lead = await p.locator('.g3-info .g3-lead').innerText().catch(() => '');
      ok('the living globe: a place card leads with a plain sentence — land or sea, how high, how far from the equator, and where that ground is today',
        /^(Land [\d,]+ m above the sea of the time|Shallow sea, about [\d,]+ m deep|Sea about [\d,]+ m deep|Land of unknown height|Sea of unknown depth), (\d+° (north|south) of the equator|on the equator)\. Today this ground is (near|at) /.test(lead), lead);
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
      ok('the living globe: a tapped place’s ground can be followed through time, named by the nearest town (or where it is), so a pin left on the device says what it is', fol && /^Ground (near|at) /.test(fol.name) && fol.steps > 400 && new RegExp(fol.name.replace(/[()°]/g, '.') + ', 66 million years ago').test(await p.locator('.g3-towncard').innerText().catch(() => '')), JSON.stringify(fol));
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
      const eoff = await p.evaluate(() => window.__globe3d.marks());
      ok('the living globe: switching the empires off takes their washes and names away, and leaves the cities', eoff.washed === 0 && !eoff.shown.includes('Roman Empire') && eoff.cities[0] === 'Rome' && eoff.shown.filter(x => eoff.cities.includes(x)).length >= 4, JSON.stringify({ w: eoff.washed, shown: eoff.shown.slice(0, 8) }));
      await p.locator('.g3-laybtn').click(); if (!(await p.locator('.g3-layers button[aria-label="Empires"]').count())) await p.locator('.g3-laymore').click(); await p.locator('.g3-layers button[aria-label="Empires"]').click(); await p.keyboard.press('Escape');
      // beliefs, trade routes and great works in 117 CE: each belief at the place it began, the routes of the year drawn and named, the Roman roads cased
      // and the Great Wall ticked along their courses; a belief's card draws where it had travelled by the year, and a year in it moves the globe
      await moment(p, 'Rome and Han China');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.001908 && window.__globe3d.marks().washed > 0, null, { timeout: 240000 }).catch(() => {});
      await p.evaluate(() => window.__globe3d.view(34, 40, 2.4)); await p.waitForTimeout(600);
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
      ok('the living globe says how it is made: the plates, the heights and their source, how much taller they are drawn, what is a sketch', /Merdith/.test(about) && /Scotese/.test(about) && /22 times taller/.test(about) && /sketch/.test(about) && /not a map/.test(about) && /shaded relief/.test(about) && /Natural Earth/.test(about) && /PhyloPic/.test(about) && /Rivers and lakes/.test(about) && /Mega-Chad/.test(about) && /Hoelzmann/.test(about) && /Ray and Adams/.test(about) && /Chandler/.test(about) && /Taagepera/.test(about) && /as its followers see it/.test(about) && /The climate line/.test(about) && /family trees are the/.test(about) && /Where it is known from/.test(about) && /not a\s+map of where it lived/.test(about) && /Boucot, Chen and\s+Scotese/.test(about) && /no clouds/i.test(about) && /Paleobiology Database/.test(about) && /next million years/.test(about) && /smaller than the maps’ one degree \(about 110 km\) is painted, not a map/.test(about) && /today’s coasts, carried on their plates, are not\s+touched/.test(about) && /None of it is evidence/.test(about) && /The timeline bar is stretched/.test(about) && /True scale/.test(about), about.slice(0, 200));
      await p.locator('.g3-about').click();
      // the time dial (the zooming one, a tap away): the whole of Earth's history under a needle; a drag moves time, + zooms in, a tap on a band fits it
      await p.click('.ts-main > .g3-q'); await p.locator('.g3-howbtns button', { hasText: 'The zooming dial' }).click(); await p.waitForTimeout(400);
      const dial = p.locator('.td-cv'), db = await dial.boundingBox(), sc0 = await p.locator('.td-scale').innerText();
      // the climate of the moment, under the period: 21,000 years ago much colder with the sea far down; 66 million years ago a little warmer, with seas on
      // the continents; its card charts the temperature through 540 million years and gives the papers for each part
      await moment(p, 'The Ice Age');
      await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0.021, null, { timeout: 240000 }).catch(() => {});
      await p.waitForFunction(() => /°C/.test(document.querySelector('.g3-clim')?.textContent || ''), null, { timeout: 30000 }).catch(() => {}); const ci = await p.evaluate(() => document.querySelector('.g3-clim')?.textContent || ''); await p.evaluate(() => document.querySelector('.g3-clim')?.click()); await p.waitForTimeout(300);
      const cic = await p.locator('.g3-climcard').innerText().catch(() => '');
      ok('the living globe: 21,000 years ago the climate line says about 6° colder than today and the sea about 130 m lower, and its card says why and how we know',
        /About 8 °C, 6° colder than today/.test(ci) && /the sea 13\d m lower/.test(ci) && /dry ground/.test(cic) && /worked out from the sea level/.test(cic) && /Scotese/.test(cic) && /Lambeck/.test(cic), ci + ' | ' + cic.slice(0, 200));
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
      await p.waitForFunction(() => /16 °C/.test(document.querySelector('.g3-clim')?.textContent || ''), null, { timeout: 30000 }).catch(() => {}); const ca = await p.evaluate(() => document.querySelector('.g3-clim')?.textContent || ''), cac = await p.locator('.g3-climcard').innerText().catch(() => '');
      const chart = await p.evaluate(() => { const q = document.querySelector('.g3-tc path'), c = document.querySelector('.g3-tc circle'); return { n: q ? q.getAttribute('d').split('L').length : 0, dot: !!c }; });
      ok('the living globe: 66 million years ago the climate line and its open card follow the time: a little warmer than today, seas over a fifth of the continents, the curve charted with the moment marked',
        /About 16 °C, 1° warmer than today/.test(ca) && /seas over 2\d% of the continents/.test(ca) && /66 million years ago/.test(cac) && /drowned edges/.test(cac) && /Kocsis/.test(cac) && chart.n > 500 && chart.dot,
        ca + ' | ' + JSON.stringify(chart) + ' | ' + cac.slice(0, 160));
      await p.locator('.g3-climcard .x').click().catch(() => {});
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
      const sb = await p.evaluate(() => ({ pr: window.__globe3d.probe(), m: window.__globe3d.marks() })), note = await p.locator('.g3-note').innerText().catch(() => '');
      ok('the living globe: 700 million years ago, Snowball Earth: lit and white, the plate model’s land named, and the page says the land is drawn flat', sb.pr.lit > 0.12 && sb.pr.rgb && Math.min(...sb.pr.rgb) > 95
        && sb.m.names.includes('Laurentia') && /drawn flat/.test(note), JSON.stringify({ pr: sb.pr, names: sb.m.names, note }));
      await p.goto(url + '#/globe3d/3000'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 3000, null, { timeout: 240000 }).catch(() => {});
      const bn = await p.locator('.g3-banner').innerText().catch(() => ''), m3 = await p.evaluate(() => window.__globe3d.marks());
      ok('the living globe: 3,000 million years ago it says nobody knows where the land was, and draws no land or names', /Nobody knows where the land was/.test(bn) && !m3.names.length && /Mesoarchean/.test(await p.locator('.g3-per').innerText()), bn);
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
      await p.locator('.g3-sure-stops button').nth(1).click(); await p.waitForTimeout(800); const s1 = await st();
      await p.locator('.g3-sure-stops button').nth(2).click();
      const words = await p.waitForFunction(() => { const e = document.querySelector('.g3-sure p'); return e && /[\d,]+ fossil finds/.test(e.innerText) && e.innerText; }, null, { timeout: 120000 }).then(h => h.jsonValue(), () => p.locator('.g3-sure p').innerText());
      await p.waitForTimeout(1000); const s2 = await st();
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
        let mask = 0; if (pick) { const d = g.fitDist(); g.view(pick[1], pick[0], d * 0.6); g.bench(2); const m = g.landMask(true); for (const c of m) if (c === 'r') mask++; }
        return { on: g.reach(), n, pick, mask }; });
      let card = '';
      if (rc.pick) { const xy = await p.evaluate(ll => { const s = window.__globe3d.screenOf(ll[1], ll[0]); return s ? [s[0], s[1]] : null; }, rc.pick);
        if (xy) { await p.evaluate(xy => window.__globe3d.tapAt(xy[0], xy[1]), xy); const pc = p.locator('.g3-info', { hasText: 'This place' }).first();
          await pc.waitFor({ timeout: 15000 }).catch(() => {}); card = await pc.innerText().catch(() => ''); await pc.locator('.x').first().click().catch(() => {}); } }
      ok('the living globe 120 million years ago draws the land the sea covered at times, as the atlas map does: its wash and ripples where the engine says the sea reached, not on the dry land beside it, and a tap there says so',
        rc.on && rc.n.reached > 10 && rc.n.drawn / rc.n.reached > 0.9 && rc.n.land > 100 && rc.n.dry / rc.n.land > 0.97 && rc.mask > 20 && /the sea at times/i.test(card), JSON.stringify(rc) + ' ' + card.slice(0, 200)); }
    // BENEATH THE GROUND (Evan, 15 Dec 2026: “How the crust is like a shell”; GlobeInside.tsx): a layer that cuts a corner out of the Earth towards
    // the reader and draws its layers on the cut's faces, to scale from PREM. Turned on from the Layers panel it opens its card; the names and pins in
    // the cut are not drawn; at true scale the crust is a line a pixel or two thick, stretched it shows; a tap on a face names its layer; under the
    // evidence lens it is all pencil; the inner core is drawn as its argued age allows; turned off, the Earth is whole again
    { await p.goto(url + '#/globe3d/0'); await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {});
      await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click()));
      await p.evaluate(() => { const g = window.__globe3d; g.view(20, -30, g.fitDist()); });   // (the whole Earth: the check before may have left the view close in)
      const layer = async () => { await p.click('.g3-laybtn'); await p.click('.g3-layer button[aria-label="Beneath the ground"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); };
      await layer();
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
          await p.waitForTimeout(300); deep.push(await p.evaluate(() => ({ inner: window.__globe3d.inside().inner, shown: window.__globe3d.inside().shown, card: [...document.querySelectorAll('.g3-layerlist small')].map(x => x.textContent).join('|') }))); }
        await p.evaluate(() => window.__globe3d.go(0)); await p.waitForFunction(() => window.__globe3d.ready() && window.__globe3d.t() === 0, null, { timeout: 240000 }).catch(() => {});
        await layer(); const off = await p.evaluate(() => ({ ...window.__globe3d.inside(), card: !!document.querySelector('.g3-inside') }));
        ok('beneath the ground is all pencil under the lens (its words say so); its inner core is drawn 300 million years ago, dashed 1,000 million years ago when its age is argued, and not drawn 2,500 million years ago; turned off, the Earth is whole again',
          pen.c && Math.max(...pen.c) - Math.min(...pen.c) < 40 && /Beneath the ground is all pencil/.test(pen.words) && deep[0].inner === 2 && deep[1].inner === 1 && deep[2].inner === 0
            && deep[0].shown.includes('inner') && !deep[2].shown.includes('inner') && !off.on && off.cut === 0 && !off.card, JSON.stringify({ pen, deep, off: { on: off.on, cut: off.cut, card: off.card } })); }
      else { await p.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await p.waitForTimeout(300); await layer();   // (on a phone the card covers the tools: closed first)
        const off = await p.evaluate(() => window.__globe3d.inside());
        ok('phone: closing the card brings back the tools, and the layer turns off from the Layers panel', !off.on && off.cut === 0, JSON.stringify(off)); }
    }
    // the land's colours follow the climate of their own age (Scotese et al. 2021; the app's copy of the map engine lacked the temperature curve,
    // so every age had today's cold one, Dec 2026) and the climate rocks of the time where there are any (Boucot, Chen & Scotese 2013): 150 million
    // years ago, in the warm Jurassic, the land poleward of 60° is forest, tundra only near the stones dropped by ice in north-east Siberia; 300
    // million years ago, in the Late Paleozoic ice age, tundra comes in; the Morrison country, ringed by salt and desert crusts, is dry; the
    // lowlands near the Jurassic North Pole are green (the poles warm more than the average, so the treeline does not come down to the sea there),
    // and the pole itself is the maps' low ground, not a hole of deep sea
    if (!mob) { const at = async t => { await p.goto(url + '#/globe3d/' + t);
        await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t, t, { timeout: 240000 }).catch(() => {}); };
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
          badges: [...document.querySelectorAll('.g3-time .g3-ct')].filter(vis).map(c => clear(cs(c).backgroundColor)) }; });
      ok(dev + ': the other views are quiet words; the tools are one set, an icon and a word each, the counts without badges' + (mob ? ', in one row' : ''),
        pr.alt.length === 2 && pr.alt.every(Boolean) && pr.all && pr.n === (mob ? 6 : 5) && pr.heights === 1 && (!mob || pr.rows === 1) && pr.badges.length === 2 && pr.badges.every(Boolean), JSON.stringify(pr));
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
        const bx = [...document.querySelectorAll('.g3-mk')].filter(e => e.style.visibility === 'visible' && +(e.style.opacity || 1) > 0.05).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, e.className.replace('g3-mk ', '') + ':' + e.textContent]; });
        let over = 0, off = 0; const pairs = []; bx.forEach((a, i) => { if (a[0] < 0 || a[2] > innerWidth) off++; for (let j = i + 1; j < bx.length; j++) { const c = bx[j]; if (a[0] < c[2] - 1.5 && a[2] > c[0] + 1.5 && a[1] < c[3] - 1.5 && a[3] > c[1] + 1.5) { over++; pairs.push(a[4] + ' / ' + c[4]); } } });
        const nm = new Set(m.named); return { R: m.R, beliefs: cls('belief').filter(x => nm.has(x)).length, beliefsShown: cls('belief').filter(x => m.shown.includes(x)).length,
          routes: cls('route').filter(x => nm.has(x)).length, cities: cls('city').filter(x => nm.has(x)).length, life: cls('life').filter(x => nm.has(x)).length, over, off, n: bx.length, pairs }; });
      const far = await names();
      await p.evaluate(d => window.__globe3d.view(31, 36, d * 0.45), d0); await p.waitForTimeout(900);
      const near = await names();
      ok('phone: on the whole Earth the faiths and trade routes are unnamed dots, the cities four at most, the animals three; closer in the faiths are named; no name lies on another or off the screen',
        far.R < 240 && far.beliefsShown >= 3 && far.beliefs === 0 && far.routes === 0 && far.cities <= 4 && far.life <= 3 && near.R >= 260 && near.beliefs >= 1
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
        const c0 = cam(); await fr(); const c1 = cam(); await fr(); const c2 = cam();
        out.flick = { flung: g.hand().flings - f0, gliding: g.hand().gliding, step1: +ang(c0, c1).toFixed(3), step2: +ang(c1, c2).toFixed(3) }; g.hand(true);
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
      ok(dev + ': a flick glides on after the hand lets go, slowing', H.flick.flung === 1 && H.flick.step1 > 0.05 && H.flick.step2 < H.flick.step1, JSON.stringify(H.flick));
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
        g.view(20, 10, g.fitDist() * 1.1); await fr(); g.hand(true);
        const [cx, cy] = g.centre(), sun0 = g.hand().sun, out = { centre: [Math.round(cx), Math.round(cy)] };
        let rim = 0; while (rim < 2000 && g.under(cx, cy - rim)) rim += 4; const up = cy - rim - 30 > 0, Rd = rim + 30, sg = up ? 1 : -1;
        const at = a => [cx + Rd * Math.cos(a * D), cy - Rd * Math.sin(a * D)], a0 = up ? 90 : -90;
        // one finger on the space round the Earth turns it as a dial: 40° anticlockwise, then held still, then let go
        out.off = !g.under(...at(a0)); ev('pointerdown', 1, ...at(a0));
        for (let k = 1; k <= 8; k++) { ev('pointermove', 1, ...at(a0 + 5 * k)); await fr(); }
        busy(260); ev('pointerup', 1, ...at(a0 + 40)); await fr();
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
        const M = { d: 0, style: 0, cls: 0, per: [] }, take = l => { for (const x of l) M[x.attributeName === 'd' ? 'd' : x.attributeName === 'style' ? 'style' : 'cls']++; }, mo = new MutationObserver(take);
        mo.observe(document.querySelector('svg.g3-lines'), { subtree: true, attributes: true, attributeFilter: ['d'] }); mo.observe(document.querySelector('.g3-marks'), { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        const [cx, cy] = g.centre(), A = g.marks().R * 0.3, at = k => [cx + A * Math.sin(k * 0.16), cy + A * 0.5 * Math.sin(k * 0.32)], u = v => { const s = Math.hypot(...v); return v.map(x => x / s); };
        const c0 = u(g.cam()), f0 = g.perf(), r0 = { ...R }, t0 = performance.now(); let k = 0, far = 0;
        ev('pointerdown', ...at(0)); await raf();
        while ((k < min || performance.now() - t0 < ms) && k < 400) { k++; const d0 = M.d; ev('pointermove', ...at(k)); await raf(); take(mo.takeRecords()); M.per.push(M.d - d0);
          const c1 = u(g.cam()); far = Math.max(far, Math.acos(Math.min(1, c0[0] * c1[0] + c0[1] * c1[1] + c0[2] * c1[2])) * 180 / Math.PI); }
        const t = performance.now(); while (performance.now() - t < 260); ev('pointerup', ...at(k)); await raf(); take(mo.takeRecords()); mo.disconnect(); const f1 = g.perf(); g.hand(true);
        return { moves: k, ms: Math.round(performance.now() - t0), turned: +far.toFixed(1), frames: f1.frames - f0.frames, d: M.d, perFrame: Math.max(0, ...M.per), style: M.style, cls: M.cls,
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
      await home(); await sw('Trade routes'); await sw('Great works');
      await p.waitForFunction(() => window.__globe3d.marks().lines.some(l => l.drawn), null, { timeout: 20000 }).catch(() => {}); await rest();
      const still = await p.evaluate(async () => { const g = window.__globe3d; let d = 0, st = 0; const take = l => { for (const x of l) if (x.attributeName === 'd') d++; else st++; }, mo = new MutationObserver(take);
        mo.observe(document.querySelector('svg.g3-lines'), { subtree: true, attributes: true, attributeFilter: ['d'] }); mo.observe(document.querySelector('.g3-marks'), { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        const f0 = g.perf().frames; for (let i = 0; i < 3; i++) g.pixel(4, 4); g.tune({}); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); take(mo.takeRecords()); mo.disconnect();
        return { frames: g.perf().frames - f0, d, names: st, drawn: g.marks().lines.filter(l => l.drawn).length }; });
      const on = await turn(4, 0), halves = await p.evaluate(() => { let n = 0, bad = 0, paths = 0; for (const e of document.querySelectorAll('svg.g3-lines path')) { const d = e.getAttribute('d') || ''; if (d) paths++;
        d.replace(/[ML](-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => { n += 2; if (!Number.isInteger(+x * 2)) bad++; if (!Number.isInteger(+y * 2)) bad++; return ''; }); } return { n, bad, paths }; });
      ok(dev + ': with the lines switched on, frames drawn with the view still write to no line and move no name; turning, only the lines in view are written, each point to the half pixel',
        still.drawn > 0 && still.frames >= 3 && still.d === 0 && still.names === 0 && on.d > 0 && on.perFrame <= halves.paths + 6 && halves.n > 100 && halves.bad === 0, JSON.stringify({ still, on: { d: on.d, perFrame: on.perFrame, moves: on.moves }, halves }));
      await p.evaluate(() => { window.__rb.off(); delete window.__rb; }); await p.mouse.move(1, 1); }
    // a card opens high enough to show its title, its first lines and its main action, and on a phone the Earth moves up into the room above it
    // (the share eval: the Kem Kem's card had shown only its picture, “Step into it” below the fold)
    // (last of the device's checks: “Take me to…” turns the globe, as a reader's hand does, so the moments after it would no longer turn to their land)
    if (ready) {
      await p.locator('.g3-findbtn:visible').first().click(); await p.fill('.g3-find input', 'Kem Kem'); await p.waitForTimeout(300); await p.keyboard.press('Enter');
      await p.waitForSelector('.g3-pick .go', { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(900);
      const cd = await p.evaluate(() => { const r = e => e && e.getBoundingClientRect(), c = r(document.querySelector('.g3-right')), h = r(document.querySelector('.g3-pick h2')), g = r(document.querySelector('.g3-pick .go')), l = window.__globe3d.light(), d = devicePixelRatio;
        return c && h && g ? { top: Math.round(c.top), h2: Math.round(h.bottom), go: Math.round(g.bottom), vh: innerHeight, earthMid: Math.round((l.h - (l.box[1] + l.box[3]) / 2) / d) } : null; });
      ok(dev + ': a painting’s card shows its title and “Step into it” without scrolling' + (mob ? ', and the Earth moves up above it' : ''), cd && cd.h2 < cd.vh && cd.go <= cd.vh - 8
        && (!mob || cd.earthMid < cd.top), JSON.stringify(cd)); }
    ok(dev + ': the living globe raises no errors', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close(); }
  // NEVER CHANCE, DRAWN (CLAUDE.md rule 5; Evan, 15 Dec 2026: “an eyeroll test on the presence, effectiveness and adequacy of the deterministic
  // systems”): the same moment and view is the same picture whatever came before it. A fresh page, and a page that has been to other moments,
  // opened a card and come back: the globe's frame identical to the pixel (hash()), the same names shown and named
  { const look = async (p, t) => { await p.evaluate(t => { location.hash = '#/globe3d/' + t; }, t);
      await p.waitForFunction(t => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === t, t, { timeout: 240000 }).catch(() => {});
      await p.waitForTimeout(800); await p.waitForFunction(() => window.__globe3d.ready(), null, { timeout: 240000 }).catch(() => {});
      return p.evaluate(() => { const g = window.__globe3d; g.view(25, 0, g.fitDist()); g.bench(2); const m = g.marks(); return { ...g.hash(), named: m.named.slice().sort().join('|'), shown: m.shown.length }; }); };
    const page = async () => { const c = await b.newContext({ viewport: { width: 900, height: 640 }, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto(url + '#/globe3d/150'); return [c, p]; };
    const [c1, p1] = await page(), a = await look(p1, 150); await c1.close();
    const [c2, p2] = await page(); await look(p2, 66);
    await p2.evaluate(() => { const c = document.querySelector('canvas.g3-canvas').getBoundingClientRect(); window.__globe3d.tapAt(c.width / 2, c.height / 2); }); await p2.waitForTimeout(400);
    await p2.evaluate(() => document.querySelectorAll('.g3-right .x').forEach(x => x.click())); await look(p2, 0.021);
    const c = await look(p2, 150); await c2.close();
    ok('never chance, drawn: 150 million years ago from a fresh page, and again after other moments and a card, is the same picture to the pixel with the same names',
      a.hash && a.hash === c.hash && a.named === c.named && a.shown === c.shown, JSON.stringify({ a, c })); }
  // “Step into it” from the living globe: the globe turns to the Kem Kem where it lay 97 million years ago and comes down close over it, then the
  // site's painting takes over with no second opening (readers who ask for less motion go straight there, the link's own address)
  // (it opens with less motion, so the globe does not spin in the software drawing of a headless browser, then allows motion for the tap)
  { const ctx = await b.newContext({ viewport: { width: 1000, height: 640 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + '#/globe3d/97');
    const ready = await p.waitForFunction(() => window.__globe3d && window.__globe3d.ready() && window.__globe3d.t() === 97, null, { timeout: 240000 }).then(() => true, () => false);
    if (ready) {
      const d0 = await p.evaluate(() => window.__globe3d.dist());
      await p.evaluate(() => [...document.querySelectorAll('button.g3-mk')].find(e => /Kem Kem/.test(e.textContent)).click()); await p.waitForTimeout(300);
      const go = await p.locator('.g3-pick a.go').innerText().catch(() => '');
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      // (how close the camera had come when the address changed, noted as it changes: a frame drawn in software can take long enough for the
      // whole glide to end between two questions from here, Dec 2026)
      await p.evaluate(() => { window.__hc = null; addEventListener('hashchange', () => { if (!window.__hc) window.__hc = { hash: location.hash, dist: window.__globe3d.dist() }; }); });
      await p.locator('.g3-pick a.go').click().catch(() => {});
      const st = await p.evaluate(() => window.__globe3d.stepping());
      const d1 = await p.waitForFunction(() => window.__globe3d.dist() < 1.6 && window.__globe3d.dist(), null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
      await p.waitForFunction(() => location.hash === '#/site/kemkem/from-globe3d', null, { timeout: 60000 }).catch(() => {});
      await p.waitForTimeout(1200);
      const hash = await p.evaluate(() => location.hash), hc = await p.evaluate(() => window.__hc);
      ok('the living globe: “Step into it” turns to the Kem Kem and comes down over it, then the site’s painting takes over with no second opening',
        /Step into it/.test(go) && st === 'kemkem' && hc && hc.hash === '#/site/kemkem/from-globe3d' && hc.dist < 1.6 && d0 > 2.5 && d1 != null && hash === '#/site/kemkem/from-globe3d' && await p.locator('.earth').count() === 0
          && await p.locator('.pview img').count() === 1, JSON.stringify({ go, st, hc, d0, d1, hash }));
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.locator('.bar .back').click().catch(() => {});
      const back = await p.waitForFunction(() => location.hash === '#/globe3d/97' && document.querySelector('.g3 .g3-host canvas'), null, { timeout: 120000 }).then(() => true, () => false);
      ok('the living globe: back from the site is the living globe again, at the site’s time', back, await p.evaluate(() => location.hash));
    } else ok('the living globe: “Step into it” (the globe was not ready)', false);
    ok('the living globe’s step into a site raises no errors', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close(); }
  // a browser that cannot draw WebGL is told so on the front door, and offered the classic view and the drawn globe
  { const nb = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl'] }); const p = await nb.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(2500);
    const n = await p.evaluate(() => ({ text: (document.querySelector('.g3-nogl') || {}).innerText || '', links: [...document.querySelectorAll('.g3-nogl a')].map(a => a.getAttribute('href')) }));
    ok('without WebGL the front door says the living globe cannot be drawn here and offers the classic view and the drawn globe', /cannot draw the living globe/.test(n.text)
      && n.links.includes('../dino-explorer.html') && n.links.includes('#/at/66') && !errs.length, JSON.stringify({ n, errs: errs.slice(0, 2) }));
    await nb.close(); }
  await b.close(); srv.close();
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
});
