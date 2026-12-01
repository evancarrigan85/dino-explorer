// Where on Earth a site's dig sites are, from this atlas's own map of today (relief, rivers, coasts: the sources in "How this
// map is made"), for the painting's "Where the fossils were found": the region round them, with the area of the app's own
// dig-site map marked (its corners worked out by the map itself). The dig sites come from content/sitefinds/<site>.json
// (tools/build_site_finds.py). Writes app/public/painted/<site>-finds-map.jpg and its .json (size, the dig area, its box).
//   node app/scripts/capture-finds-map.cjs kemkem      (after node tools/source/assemble.mjs dino-explorer.html)
const { chromium } = require('../../node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), id = process.argv[2] || 'kemkem', OUT = path.join(ROOT, 'app', 'public', 'painted');
const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'sitefinds', id + '.json'), 'utf8'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 2000, height: 1400 }, deviceScaleFactor: 1 });
  await p.goto(`http://127.0.0.1:${srv.address().port}/dino-explorer.html#0mya`); await p.waitForTimeout(2500);
  await p.evaluate(() => { closeDoor(); WorldMap.setMotion(false); if (WorldMap.mode !== 'flat') WorldMap.setMode('flat'); });
  await p.addStyleTag({ content: '.map-ctl,#cartouche,#mapNote,#youBar,#eventsRibbon,#mapTip,#sceneCap,#pinPanel,#siteScene,#journey,#mapAbout,#benchNote,#pinCard,#lensBar{display:none!important}' });
  // where on Earth: the region round the dig sites, close enough to see the Atlas and the coast, with the area of the dig map marked.
  // (Closer in, this map's relief is too coarse to show the digs well; the app draws them on a map of their own.)
  const lat = F.digs.map(d => d.lat), lng = F.digs.map(d => d.lng), c = [(Math.min(...lat) + Math.max(...lat)) / 2, (Math.min(...lng) + Math.max(...lng)) / 2];
  await p.evaluate(c => { WorldMap.resetView(); const cv = document.getElementById('mapCanvas'); WorldMap.lookAt({ ll: [c[1], c[0]] }); WorldMap.zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 9); }, c);
  await p.waitForTimeout(700); await p.evaluate(c => WorldMap.lookAt({ ll: [c[1], c[0]] }), c); await p.waitForTimeout(1500);
  await p.evaluate(() => WorldMap.setLayers({ markers: [], places: [], pin: null, fauna: [] })); await p.waitForTimeout(3000);
  const box = [Math.min(...lat) - 0.15, Math.min(...lng) - 0.15, Math.max(...lat) + 0.15, Math.max(...lng) + 0.15];
  const geo = await p.evaluate(([c, box]) => { const cv = document.getElementById('mapCanvas'), r = cv.getBoundingClientRect();
    return { r: { x: r.x, y: r.y, w: r.width, h: r.height }, mid: WorldMap._screen(c[1], c[0]), a: WorldMap._screen(box[1], box[2]), b: WorldMap._screen(box[3], box[0]), z: WorldMap.zoom }; }, [c, box]);
  const W = Math.min(geo.r.w, geo.r.h * 4 / 3) * 0.9, H = W * 3 / 4, x0 = Math.max(0, geo.mid[0] - W / 2), y0 = Math.max(0, geo.mid[1] - H / 2);
  const clip = { x: geo.r.x + x0, y: geo.r.y + y0, width: Math.round(W), height: Math.round(H) };
  fs.mkdirSync(OUT, { recursive: true });
  await p.screenshot({ path: path.join(OUT, id + '-finds-map.jpg'), type: 'jpeg', quality: 84, clip });
  const fx = x => +((x - x0) / W).toFixed(4), fy = y => +((y - y0) / H).toFixed(4);
  fs.writeFileSync(path.join(OUT, id + '-finds-map.json'), JSON.stringify({ f: 'painted/' + id + '-finds-map.jpg', w: clip.width, h: clip.height, zoom: +geo.z.toFixed(2),
    box, area: [fx(geo.a[0]), fy(geo.a[1]), fx(geo.b[0]), fy(geo.b[1])], made: 'this atlas’s own map of today (WorldMap at 0 Ma), app/scripts/capture-finds-map.cjs' }, null, 1));
  console.log(id, 'where-on-Earth map', clip.width + 'x' + clip.height, 'zoom', geo.z.toFixed(1), 'dig area', JSON.stringify(box));
  await b.close(); srv.close();
});
