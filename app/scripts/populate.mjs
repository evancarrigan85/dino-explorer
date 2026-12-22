// Settles more of a scene's own animals over the ground a reader can roam, so that no screen of it is empty.
//   node app/scripts/populate.mjs            says, for each scene, how many opening-sized screens hold nothing alive
//   node app/scripts/populate.mjs --write agate karoo …   writes `groups` (and more places for what is rooted, `at`) into content/dioramas/<id>.json
// (Evan, 22 Dec 2026: “many times there are like no animals”; “different clusters of activity”.) It is a builder's tool: what it writes is content, read and
// changed by hand like the rest, and the page draws exactly that. It only repeats kinds the scene already has, on ground that kind may stand on: a hunter
// rarely, a big animal thinly, a herd as a herd. Never people (each at White Sands is one read from footprints). How many there were is imagined, and the
// scenes say so. No chance: a fixed scramble, so the same scene always gives the same answer.
import { build } from 'rolldown'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..'), out = path.join(HERE, '..', 'node_modules', '.cache', 'populate-' + process.pid + '.cjs');
await build({ input: path.join(HERE, '..', 'src', 'diorama', 'scene.ts'), platform: 'node', logLevel: 'silent', output: { file: out, format: 'cjs' } });
const S = createRequire(import.meta.url)(out), args = process.argv.slice(2), write = args.includes('--write'), only = args.filter(a => !a.startsWith('--'));
const data = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'public', 'data', 'dioramas.json'), 'utf8')), TIMES = [0, 25, 55, 90, 130, 180];
const HUNT = /^(Tyranno|Smilodon|Dire wolf|Arctodus|Arctotherium|Theriodictis|Daphoenodon|Delotrochanter|Daeodon|Velociraptor|Saurornith|Estesia|Saurosuchus|Herrerasaurus|Sanjuansaurus|Proterochampsa|Rubidgea|Aelurognathus|Theriognathus|Allosaurus|Torvosaurus|Carcharodon|Deltadromeus|an abelisaurid|Titanoboa|Eoconstrictor|Tylosaurus|Cretoxyrhina|Otodus|Basilosaurus|Anomalocaris|Onychodus|Strepsodus|Orthacanthus|Compsognathus)/;
process.on('exit', () => fs.rmSync(out, { force: true }));
const NOT = c => c.load || c.child || /^(Teenagers|Children|A grown-up|Someone)/.test(c.name);
// the screens: windows as big as a phone's opening view, half a screen apart, and how many animals (not fliers) each holds at its poorest moment
export function screens(raw, times = raw.grid ? [0, 45, 110] : TIMES) { const s = S.inUnits(raw), L = S.lay(s), W = S.fit(L), R = S.reachOf(s), r = (s.turn_deg || 0) * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
  const at = times.map(t => W.filter(w => w.c.zone !== 'air').map(w => { const p = S.pose(w, t); const dx = p.x - R.x, dy = p.y - R.y; return [dx * c + dy * n, dx * n - dy * c, w.c.len_m, w.c.name, p.dead ? 0 : 1]; }));
  const v = [], nx = Math.max(1, Math.round((2 * R.hw - R.vw) / (R.vw / 2))), ny = Math.max(1, Math.round((2 * R.hh - R.vh) / (R.vh / 2)));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const X = -R.hw + R.vw / 2 + (2 * R.hw - R.vw) * i / nx, Y = -R.hh + R.vh / 2 + (2 * R.hh - R.vh) * j / ny; v.push({ X, Y, i, j, n: Math.min(...at.map(A => A.filter(a => a[4] && Math.abs(a[0] - X) < R.vw / 2 - Math.min(a[2] * 0.25, R.vw / 6) && Math.abs(a[1] - Y) < R.vh / 2).length)) }); }
  return { s, L, W, R, v, at, back: (X, Y) => [R.x + X * c + Y * n, R.y + X * n - Y * c] }; }
const r1 = v => Math.round(v * 10) / 10;
for (const d of data) { if (only.length && !only.includes(d.id)) continue; let q = screens(d); const say = () => `${q.v.filter(z => !z.n).length} of ${q.v.length} empty, ${q.W.length} animals`; const was = say(); 
  if (!write) { console.log(d.id.padEnd(15), `${r1(q.R.hw * 2)} × ${r1(q.R.hh * 2)}`.padEnd(16), was); if (args.includes('--map')) { const rows = {}; for (const z of q.v) (rows[z.j] ||= []).push(z.n ? String(z.n).padStart(3) : '  ' + ({ water: '~', bar: 'b', sandbank: 's' }[q.L.kind(...q.back(z.X, z.Y))] || '.')); console.log(Object.values(rows).map(r => r.join('')).join('\n')); } continue; }
  const u = d.unit_m && d.unit_m !== 1 ? d.unit_m : 1, f = path.join(ROOT, 'content', 'dioramas', d.id + '.json'), raw = JSON.parse(fs.readFileSync(f, 'utf8')), added = {}, tried = new Map(), fail = (z, by) => { const k = z.i + ',' + z.j; tried.set(k, (tried.get(k) || 0) + by); };
  const cast = raw.cast.map((c, i) => ({ c, i, len: c.len_m / u, hunter: HUNT.test(c.name) })).filter(o => !NOT(o.c) && o.c.zone !== 'air' && !(o.c.zone === 'edge' && o.len > q.R.vw * 0.25));
  for (let round = 0; round < 90; round++) { const bare = q.v.filter(z => !z.n && !((tried.get(z.i + ',' + z.j) || 0) >= 5)); if (!bare.length) break;
    // the emptiest place first: the bare screen with the most bare screens round it, then the nearest the opening
    const w8 = z => bare.filter(o => Math.abs(o.i - z.i) < 2 && Math.abs(o.j - z.j) < 2).length * 10 - Math.hypot(z.X / q.R.vw, z.Y / q.R.vh); bare.sort((a, b) => w8(b) - w8(a)); const z = bare[0]; let best = null;
    for (const o of cast) { const len = o.len, near = q.at[0].filter(a => a[3] === o.c.name).map(a => Math.hypot(a[0] - z.X, a[1] - z.Y) / q.R.vw), lone = Math.min(9, ...near), size = len / q.R.vw, k = added[o.c.name] || 0;
      const like = (o.hunter ? 0.4 : 1) * (size < 0.012 ? 0.15 : size < 0.03 ? 0.5 : 1) * Math.min(1, lone / 1.3) / (1 + k * (o.c.lives === 'herd' ? 1.1 : 0.7)) * (size > 0.3 ? 0.6 : 1); if (like < 0.01 || (o.hunter && k >= 2) || (o.c.name === 'Oviraptor' && k >= 2)) continue;
      for (let t = 0; t < 26; t++) { const a = S.hash(round * 31 + o.i, t, 71) - 0.5, b = S.hash(round * 31 + o.i, t, 73) - 0.5, X = z.X + a * q.R.vw * 0.5, Y = z.Y + b * q.R.vh * 0.6, [x, y] = q.back(X, Y).map(r1), w = q.W.find(p => p.c.name === o.c.name); if (!w) break;
        if (!w.ok(x, y) || !w.ok(x + len * 0.8, y) || !w.ok(x - len * 0.8, y) || !w.ok(x, y + len * 0.6) || !w.ok(x, y - len * 0.6)) continue;
        if (o.c.at && (q.L.surface(x, y) !== q.L.surface(...o.c.at[0]) || q.L.kind(x, y) !== q.L.kind(...o.c.at[0]))) continue;
        if (q.at.some(A => A.some(p => Math.hypot(p[0] - X, p[1] - Y) < (p[2] + len) * 1.1 + (o.hunter || HUNT.test(p[3]) ? Math.min(q.R.vw * 0.3, (p[2] + len) * 1.5) : 0)))) continue;
        // (life gathers: by the water, and at the trees)
        const g = o.c.zone === 'bank' ? Math.max(Math.exp(-Math.max(0, q.L.at(x, y).shore) / 9), ...q.L.trees.map(p => Math.exp(-Math.hypot(p.x - x, p.y - y) / (3 + len)))) : 0, score = like * (0.75 + 0.4 * S.hash(round, o.i, t) + 0.6 * g); if (!best || score > best.score) best = { o, x, y, score }; } }
    if (!best) { fail(z, 1); continue; }
    const { o, x, y } = best, c = o.c, k = added[c.name] = (added[c.name] || 0) + 1;
    if (c.at) { const like = c.at[Math.floor(S.hash(round, o.i, 81) * c.at.length)]; c.at.push([x, y, ...(like.length > 2 ? [r1(0.7 + 0.5 * S.hash(round, o.i, 83))] : []), ...(like.length > 3 ? [Math.round(like[3] + 40 * (S.hash(round, o.i, 85) - 0.5))] : [])]); }
    else { const herd = c.lives === 'herd', many = c.lives === 'shoal' ? Math.min(7, c.n || 5) : herd ? 3 + Math.floor(3 * S.hash(round, o.i, 87)) : c.lives === 'pair' ? 2 : !o.hunter && (c.n || 1) > 1 && o.len < q.R.vw * 0.16 ? 1 + Math.floor(2.4 * S.hash(round, o.i, 89)) : 1; (c.groups ||= []).push({ at: [x, y], n: many, ...(herd && c.young ? { young: 1 } : {}) }); }
    d.cast = d.cast.map((e, i) => ({ ...e, groups: raw.cast[i].groups, at: raw.cast[i].at })); const before = q.v.filter(p => !p.n).length; q = screens(d); if (q.v.filter(p => !p.n).length >= before) fail(z, 1); void k; }
  fs.writeFileSync(f, JSON.stringify(raw, null, 1) + '\n'); console.log(d.id.padEnd(15), was, '->', say(), JSON.stringify(added)); }
