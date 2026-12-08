// Puts the built app on the live site (Evan, 8 Dec 2026: the living globe is “the new standard view with the old atlas as classic view”).
// GitHub Pages serves `main` as it is, so the build is copied into atlas/ beside the classic page (dino-explorer.html) and the periods
// gallery (periods/); the site's front door (index.html) opens atlas/, and the app links back to the classic view.
//   cd app && npm run build && node scripts/check.cjs && node scripts/publish.mjs
// The map tiles are links in public/tiles: they are copied as files (git keeps one copy of a file however many places hold it).
import { cpSync, rmSync, existsSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const APP = join(dirname(fileURLToPath(import.meta.url)), '..'), DIST = join(APP, 'dist'), OUT = join(APP, '..', 'atlas');
if (!existsSync(join(DIST, 'index.html'))) { console.error('publish: no build in app/dist (run npm run build first)'); process.exit(1); }
rmSync(OUT, { recursive: true, force: true });
cpSync(DIST, OUT, { recursive: true, dereference: true });
let n = 0, bytes = 0; const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else { n++; bytes += s.size; } } }; walk(OUT);
console.log(`publish: atlas/ holds the built app, ${n} files, ${(bytes / 1048576).toFixed(1)} MB`);
