// The fossil places drawn only in code (content/places/<id>.json; Evan, 21 Dec 2026: “build out scenes like this for other sites through the
// time periods and locations”). Each is what a site scene of tools/source/data_sites.js is (its fields and rules are told there), less the
// painting: name, where, at, t, when, blurb, setting, rock, plants, know, debate, cast. Two differences: an animal's outline is named by the
// animal card it is on (`outline`, a key of SILA in silhouettes-data.js), and the old page does not show these places.
//   allSites(sizeText)   the old page's site scenes and these, as one list, oldest file first
//   outlines()           { 'o:<name>': the outline with its credit, as SIL has them }
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = path.join(ROOT, 'content', 'places'), require = createRequire(import.meta.url);
const LIC = [['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'], ['Public Domain', 'https://creativecommons.org/publicdomain/mark/1.0/'], ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'], ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/']];
export function outlines() {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'source', 'silhouettes-data.js'), 'utf8'), get = n => JSON.parse(src.match(new RegExp('const ' + n + ' = (\\{[\\s\\S]*?\\});'))[1]), A = get('SILA'), I = get('SILI');
  return Object.fromEntries(Object.entries(A).map(([name, [pic, level]]) => { const [w, h, by, l, of, img] = I[pic]; return ['o:' + name, { f: 'tiles/sil/p/' + pic + '.png', w, h, by, lic: LIC[l][0], licUrl: LIC[l][1], of, level: ['own', 'member', 'relative'][level], img }]; }));
}
export function loadPlaces() {
  const { sizeText } = require(path.join(ROOT, 'tools', 'source', 'data_sites.js')), O = outlines(), bad = [];
  const list = (fs.existsSync(DIR) ? fs.readdirSync(DIR) : []).filter(f => f.endsWith('.json')).sort().map(f => { const P = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    if (P.id + '.json' !== f) bad.push(f + ' holds the place ' + P.id);
    const cast = P.cast.map(({ outline, ...c }) => { if (outline && !O['o:' + outline]) bad.push(P.id + ': no outline on a card called ' + outline); if (!c.sz || !(c.len > 0)) bad.push(P.id + ': ' + c.name + ' has no size');
      return { ...c, sil: outline ? 'o:' + outline : undefined, emoji: c.emoji || '', size: c.sz ? sizeText(c, 'metric') : '' }; });
    return { open: [], ...P, cast }; });
  if (bad.length) { console.error('PROBLEMS: places: ' + bad.join('; ')); process.exit(1); }
  return list;
}
export const allSites = () => [...require(path.join(ROOT, 'tools', 'source', 'data_sites.js')).SITE_SCENES, ...loadPlaces()];
