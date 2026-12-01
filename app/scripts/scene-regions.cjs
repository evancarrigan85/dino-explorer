// What each part of a site's painting is, pixel by pixel (for "How sure are we?" in the painting's Evidence view). The
// painting was made from the 3D scene's own overview and keeps its composition (tools/paint.py scene), so the scene can
// say where its river, ground, trees, low plants and sky are: the overview is taken whole, then again with one kind of
// thing hidden at a time; the pixels that change are that kind (a tree's shadow goes with its tree). Writes
//   tools/paint/guides/<site>-regions/<kind>.png  (and all.png, to compare with the guide the painter was given)
// for tools/build_regions.py. Usage: npm run build (in app/), then node app/scripts/scene-regions.cjs kemkem
const { chromium } = require('../../node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'dist'), id = process.argv[2] || 'kemkem';
const OUT = path.join(__dirname, '..', '..', 'tools', 'paint', 'guides', id + '-regions');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
// each kind, and the meshes that are it (names set in app/src/scene)
const KINDS = { water: ['water'], trees: ['trees'], plants: ['plants', 'ferns', 'shrubs'], logs: ['logs'], animals: ['animal:'], land: ['terrain'] };
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });   // no opening, no motion: a still overview
  await p.goto(`http://127.0.0.1:${srv.address().port}/#/site/${id}`); await p.waitForTimeout(2500);
  if (await p.$('text=Explore in 3D')) { await p.click('text=Explore in 3D'); await p.waitForTimeout(3500); }
  await p.click('text=Hide names'); await p.addStyleTag({ content: '.bar,.views,.note,.where{display:none!important}' }); await p.waitForTimeout(1200);
  fs.mkdirSync(OUT, { recursive: true });
  const shot = async name => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, name + '.png') }); };
  await shot('all');
  for (const [k, names] of Object.entries(KINDS)) {
    const n = await p.evaluate(names => { let n = 0; window.__three.scene.traverse(o => { if (names.some(x => x.endsWith(':') ? o.name.startsWith(x) : o.name === x)) { o.visible = false; n++; } }); return n; }, names);
    await shot(k); console.log(k, n, 'hidden');
    await p.evaluate(() => window.__three.scene.traverse(o => { if (o.name) o.visible = true; }));
  }
  console.log('regions', OUT); await b.close(); srv.close();
});
