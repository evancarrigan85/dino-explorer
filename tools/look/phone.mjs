// A phone for a stranger's walk (tools/look/PROTOCOL.md): one screen, 390 x 844, worked only by looking and touching.
//   node tools/look/phone.mjs serve <port> [folder of the built app] [address in it]   keeps the phone on (stop it with ctrl-c, or: … <port> off)
//   node tools/look/phone.mjs <port> shot <file.png> | tap <x> <y> | swipe <x1> <y1> <x2> <y2> | type <words> | enter
// Each action answers with a count of the actions so far, and nothing about the page: a walker sees pictures alone. It asks for less motion, since
// a headless browser draws the globe in software, too slowly to spin.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const [cmd, ...rest] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname);
if (cmd !== 'serve') { const [act, ...a] = rest; if (act === 'shot' && a[0]) a[0] = path.resolve(a[0]);
  const r = await fetch('http://127.0.0.1:' + cmd + '/' + act, { method: 'POST', body: JSON.stringify(a) }).then(r => r.text(), e => 'the phone is not on (' + e.message + ')'); console.log(r); process.exit(0); }
const port = +rest[0], dist = path.resolve(rest[1] || path.join(here, '../../app/dist')), start = rest[2] || '';
const { chromium } = createRequire(import.meta.url)('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const app = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(dist)) { r.writeHead(404); return r.end(); }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise(res => app.listen(0, '127.0.0.1', res));
const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
let p = await ctx.newPage(), n = 0; ctx.on('page', q => { p = q; }); await p.goto('http://127.0.0.1:' + app.address().port + '/' + start); const cdp = await ctx.newCDPSession(p);
const rest_ = ms => p.waitForTimeout(ms), num = v => { const x = Number(v); if (!Number.isFinite(x)) throw new Error('a number is wanted, not ' + v); return x; };
const ACT = {
  shot: async f => { await p.screenshot({ path: f, timeout: 60000 }); return 'saved'; },
  tap: async (x, y) => { await p.touchscreen.tap(num(x), num(y)); await rest_(1500); },
  type: async (...w) => { await p.keyboard.type(w.join(' ')); await rest_(700); },
  enter: async () => { await p.keyboard.press('Enter'); await rest_(1500); },
  swipe: async (x1, y1, x2, y2) => { const A = [num(x1), num(y1)], B = [num(x2), num(y2)], at = k => [{ x: A[0] + (B[0] - A[0]) * k, y: A[1] + (B[1] - A[1]) * k }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) }); for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / 12) }); await rest_(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await rest_(1200); },
};
http.createServer((q, r) => { let s = ''; q.on('data', d => { s += d; }); q.on('end', async () => { const act = q.url.slice(1); if (act === 'off') { r.end('off'); await b.close(); process.exit(0); }
  try { if (!ACT[act]) throw new Error('shot, tap, swipe, type or enter'); const w = await ACT[act](...JSON.parse(s || '[]')); if (act !== 'shot') n++; r.end((w || 'done') + ' (' + n + ' actions so far)'); } catch (e) { r.end('could not: ' + e.message.split('\n')[0]); } }); }).listen(port, '127.0.0.1', () => console.log('on: ' + port));
