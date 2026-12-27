import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Which pieces each screen is made of (docs/SMOOTH.md, rule 6), written into the page itself: so the browser asks for the ones its address needs at once, all together, and does not find them out one after another; and
// so that src/ahead.ts knows what the next tap would need. `scene`: one looked at from above or from the side; `stand` and `walk`: one stood in, one walked through; `beast`: the animals, for the row on the globe.
const SCREENS: Record<string, string[]> = { globe: ['/src/Globe3D.tsx'], scene: ['/src/Diorama.tsx'], stand: ['/src/Living.tsx'], walk: ['/src/Walk.tsx'], family: ['/src/FamilyView.tsx'], events: ['/src/EventsView.tsx'], home: ['/src/Home.tsx'] };
// Of a screen with something living in it, what comes behind its words and its kept picture: asked for by the page in the same moment, after the first, so that it is not found out late (src/pieces.tsx, `behind`)
const BEHIND: Record<string, string[]> = { scene: ['/src/diorama/live.ts'], stand: ['/src/engine/live.ts', '/src/places/hellcreek/index.ts'], walk: ['/src/walk/live.ts'], family: ['/src/creatures/Meeting.tsx', '/src/creatures/alive.ts'] };
const pieces = (): Plugin => ({ name: 'pieces', apply: 'build', transformIndexHtml: { order: 'post', handler(html, ctx) { const all = Object.values(ctx.bundle || {}).filter(c => c.type === 'chunk'), by = new Map(all.map(c => [c.fileName, c])), first = all.find(c => c.isEntry && c.fileName === ctx.chunk?.fileName) || all.find(c => c.isEntry)!;
  const needs = (f: string, into = new Set<string>()) => { if (into.has(f) || !by.has(f)) return into; into.add(f); for (const i of by.get(f)!.imports) needs(i, into); return into; }, had = needs(first.fileName), file = (src: string) => all.find(c => c.facadeModuleId?.endsWith(src))?.fileName;
  const P = Object.fromEntries(Object.entries(SCREENS).map(([k, src]) => [k, [...new Set(src.flatMap(s => { const f = file(s); if (!f) throw Error('no piece of its own: ' + s); return [...needs(f)]; }))].filter(f => !had.has(f)).map(f => './' + f)]));
  const B = Object.fromEntries(Object.entries(BEHIND).map(([k, src]) => [k, [...new Set(src.flatMap(s => { const f = file(s); if (!f) throw Error('no piece of its own: ' + s); return [...needs(f)]; }))].filter(f => !had.has(f) && !P[k].includes('./' + f)).map(f => './' + f)]));
  const ground = JSON.parse(readFileSync(new URL('./src/places/ground.json', import.meta.url), 'utf8')) as Record<string, string[]>;   // (the scenes that open on the ground, and who is met there: src/places/index.ts)
  const list = JSON.parse(readFileSync(new URL('./src/content/index.json', import.meta.url), 'utf8')).sites as { id: string; stand?: boolean; land?: string }[], of = Object.fromEntries(list.map(s => [s.id, [s.stand ? 'walk' : s.land === 'country' ? 'stand' : 'scene', './' + (file('/src/content/diorama/' + s.id + '.json') || ''), ...(ground[s.id] ? [ground[s.id]] : [])]]).filter(([, [, f]]) => (f as string).length > 2));
  return { html: html.replace('/*pieces*/', () => `window.__behind=${JSON.stringify(B)};window.__pieces=${JSON.stringify(P)};var S=${JSON.stringify(of)};var K=${JSON.stringify(Object.fromEntries(all.filter(c => /\/content\/family\//.test(c.facadeModuleId || '')).map(c => [c.facadeModuleId!.match(/([\w-]+)\.json/)![1], './' + c.fileName])))};`), tags: [] }; } } });

// The globe's own copy of the 3D engine, cut down to what the globe calls. The unlisted 3D scene (src/scene/World.tsx) hands the whole engine to its library, and one copy shared between the two made every reader of the
// globe fetch all of it. Every file of the globe's that takes three.js is named here: one left out (moment/ball.ts, for a day) brings the whole engine a second time.
const OWN = '?globe', ownThree = (): Plugin => ({ name: 'globe-three', apply: 'build', enforce: 'pre', async resolveId(id, from) { if (!from) return null; const mine = from.endsWith(OWN), start = /\/src\/(Globe3D\.tsx|globeControls\.ts|moment\/ball\.ts)$/.test(from) && /^three(\/|$)/.test(id); if (!mine && !start) return null; const r = await this.resolve(id, mine ? from.slice(0, -OWN.length) : from, { skipSelf: true }); return r && !r.external ? { ...r, id: r.id + OWN } : r; },
  load(id) { return id.endsWith(OWN) ? readFileSync(id.slice(0, -OWN.length), 'utf8') : null; } });

// The painter's programs for the graphics chip are text, and text is sent as it is written, notes and all: 12 kB of them. They are for us, and stay here.
const noNotes = (): Plugin => ({ name: 'no-notes', apply: 'build', enforce: 'pre', transform(code, id) { return /\/src\/creatures\/body\/paint\.ts$/.test(id) ? { code: code.replace(/(^|\s)\/\/ .*$/gm, '$1').replace(/\/\*(?!\s*@)[\s\S]*?\*\//g, ''), map: null } : null; } });

// base './': the built app works from any folder (a preview link, a sub-path of the live site)
export default defineConfig({ base: './', plugins: [ownThree(), noNotes(), react(), pieces()], build: { target: 'es2022', chunkSizeWarningLimit: 1600,
  // (what hardly ever changes has a file of its own, so a new release does not make anyone fetch it again)
  rolldownOptions: { output: { /* (three files are called live.ts: each is named for its screen, so that one can be told from another) */ chunkFileNames: c => { const m = c.facadeModuleId?.match(/\/(diorama|engine|walk)\/live\.ts$/); return 'assets/' + (m ? { diorama: 'scene', engine: 'stand', walk: 'walk' }[m[1]] + '-live' : '[name]') + '-[hash].js'; }, codeSplitting: { groups: [{ name: 'three', test: /[\\/]three[\\/].*\?globe$/ }, { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }] } } } } });
