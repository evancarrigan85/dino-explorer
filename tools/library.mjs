// The library: what is drawn, where it lives, and what is still only a card. Writes docs/LIBRARY.md, so that whoever builds next (often a helper that has seen nothing else) can find a gap and fill it.
//   node tools/library.mjs           write it (after node app/scripts/export-content.mjs)
//   node tools/library.mjs --check   fail if it is out of date, if a family animal has no sheet, or if two sheets share an id
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(ROOT, ...p), read = p => fs.readFileSync(at(p), 'utf8'), json = p => JSON.parse(read(p)), list = d => fs.readdirSync(at(d)).filter(f => f.endsWith('.json')).sort().map(f => json(d + '/' + f));
const sheets = ['sheets', 'cast', 'swimmers', ...fs.readdirSync(at('app/src/creatures/kin')).map(f => 'kin/' + f.replace('.ts', ''))].flatMap(f => [...read('app/src/creatures/' + f + '.ts').matchAll(/\{[^{}\n]*?\bid: '([^']+)'(?:[^\n]*?\bplan: '([^']+)')?/g)].map(m => ({ id: m[1], f }))), ids = new Set(sheets.map(s => s.id)), twice = sheets.filter((s, i) => sheets.findIndex(q => q.id === s.id) !== i).map(s => s.id);
const cast = read('app/src/creatures/cast.ts'), drawnBlock = cast.slice(cast.indexOf('export const DRAWN')), drawn = Object.fromEntries([...drawnBlock.matchAll(/(?:'((?:[^'\\]|\\.)+)'|\b([A-Za-z]+)): '([a-z0-9-]+)'/g)].map(m => [m[1] || m[2], m[3]]).filter(([, v]) => ids.has(v)));
const life = json('app/public/data/life.json'), fams = list('content/families'), scenes = list('content/dioramas'), first = s => s.split(/[ (]/)[0].toLowerCase(), kinds = new Map(Object.entries(drawn).map(([n, id]) => [first(n), id]));
const bodyOf = l => [l.id, ...['c-', 'w-', 'l-'].map(k => k + first(l.n))].find(q => ids.has(q)) || drawn[l.n] || kinds.get(first(l.n)) || null, inFam = new Map(fams.flatMap(f => f.members.map(m => [m.id, f.id]))), order = json('content/periods.json'), pers = (Array.isArray(order) ? order : order.periods || Object.values(order)).map(p => p.id || p);
const animals = life.filter(l => !['plant', 'microbe', 'fungus', 'algae'].includes(l.g)), without = animals.filter(l => !bodyOf(l)), by = (L, k) => L.reduce((m, x) => (m.set(k(x), [...(m.get(k(x)) || []), x]), m), new Map());
const lost = fams.flatMap(f => f.members.filter(m => !ids.has(m.id)).map(m => f.id + '/' + m.id));
const out = `# The library: every creature, land and scene we can draw

Written by \`node tools/library.mjs\`; never edit it by hand. How to add to it: \`docs/BRAND-BOOK.md\`. See any animal: \`node app/scripts/studio.mjs out.png <sheet id>\`.

**${ids.size} bodies drawn. ${fams.length} families, ${fams.reduce((a, f) => a + f.members.length, 0)} members. ${scenes.length} living scenes. ${animals.length} animals have a researched card; ${without.length} of them have no body yet.**

## Families (\`content/families/\`)

${fams.map(f => `- **${f.name}** (\`${f.id}\`, ${f.members.length}): ${f.members.map(m => m.name + (m.land && m.land !== f.land ? ' [' + m.land + ']' : '')).join(', ')}. Land: ${f.land}.`).join('\n')}

## Scenes (\`content/dioramas/\`) and who is in them

${scenes.map(s => `- \`${s.id || s.site}\`: ${[...new Set((s.cast || s.animals || []).map(c => c.name))].join(', ')}`).join('\n')}

## Sheets no family page uses yet

${sheets.filter(s => !inFam.has(s.id)).map(s => '`' + s.id + '`').join(' ')}

## Carded, with papers, and no body yet

The next animals come from here first: the research is done and the papers are checked.

${[...by(without, l => l.per)].sort((a, b) => pers.indexOf(a[0]) - pers.indexOf(b[0])).map(([p, L]) => `- **${p}** (${L.length}): ${L.map(l => l.n + ' (`' + l.id + '`' + (l.len ? ', ' + l.len + ' m' : '') + ')').join(', ')}`).join('\n')}
`;
const file = at('docs/LIBRARY.md'), bad = [...lost.map(q => 'in a family with no sheet: ' + q), ...twice.map(q => 'two sheets called ' + q)];
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== out) bad.push('docs/LIBRARY.md is out of date: node tools/library.mjs'); } else fs.writeFileSync(file, out);
console.log(`library: ${ids.size} bodies, ${fams.length} families, ${scenes.length} scenes, ${without.length} carded animals with no body` + (bad.length ? '\nFAIL ' + bad.join('\nFAIL ') : '')); process.exit(bad.length ? 1 : 0);
