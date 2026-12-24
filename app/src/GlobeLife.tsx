// Life on the living globe (Evan, 7 Dec 2026: “For animals and species we should see timelines, branches etc”): every animal card of
// the atlas and every member of the human family (app/public/data/life.json, made by scripts/export-content.mjs from content/animals,
// data_hominins.js, the silhouettes, the fossil record and the verified papers). The globe pins each one's fossil sites where they lay
// (Globe3D.tsx); the list of life at a moment, the card of one animal and its branch of the family through time are in GlobeLifeCards.tsx, and
// what they and the globe both need is here. Nothing here is new evidence: it is the old page's cards, said the same way.
import { timeWords } from './earth';

export interface Paper { key: string; a: string; b?: string; n: number; y: number; t: string; j: string; d: string }
export interface Home { id: string; name: string; t: number; who: string; side?: boolean }
export interface Life {
  id: string; n: string; nick?: string; e: string; t: [number, number]; g: string; c: string; d: string; sz: string; hab?: string; l: string; f: string; k?: string; db?: string;
  tx?: string; dis?: string; s: [number, number, string, [number, number, string]?][]; per?: string; hom?: boolean; pn?: number; refs: Paper[];
  p?: [string, number, number, number, string, number, string, string, [number, number, number, number, number, number, number]?];   // picture, level (0 the animal, 1 one of its group, 2 a relative), w, h, artist, licence, shows, PhyloPic id,
                                                                        // and the outline's own measures (tools/build_sil_extent.py): its length in pixels along the line of its body (0: cannot be laid to a length), upright or not, its ink's box x, y, w, h, its back's height
  w?: 'l' | 'f' | 's' | 'a';                                            // where it lived, read from its card (scripts/realm-of.mjs): on land, in or by fresh water, in the sea, in the air
  len?: number; lk?: 'w' | 't' | 's' | 'a' | 'sh'; lq?: string;         // the one size its drawing is laid out by, from the card's own words (scripts/size-of.mjs): metres; what it measures (none: long; w: a wingspan);
                                                                        // how the card hedges it (u up to, o or more, n under, p perhaps)
  sc?: Home[];                                                          // the living scenes it is in
  r?: [number, number, string, number, number, string];                 // fossils, dig sites, who named it, oldest and youngest rocks (Ma), its genus there
}
let LIFE: Promise<Life[]> | null = null;
export const loadLife = () => LIFE || (LIFE = fetch(import.meta.env.BASE_URL + 'data/life.json').then(r => { if (!r.ok) throw new Error('life ' + r.status); return r.json() as Promise<Life[]>; })
  .catch(e => { LIFE = null; throw e; }));
// alive at a moment, with a little slack (2% of the age; as the old page's timeline allows a few pixels), and never more than 50 years near
// today: a wider floor put the dodo, the thylacine and the last mammoths on today's globe and mammoths in Roman times
export const alive = (x: Life, t: number) => { const pad = Math.max(0.00005, t * 0.02); return t <= x.t[0] + pad && t >= x.t[1] - pad; };
// a fossil site may carry the age of its own rocks, with the paper that dated them (the fourth part of a card's site: oldest, youngest, key): it
// stands for the animal only within that age. A site with none stands for the animal's whole life, as before.
export const standsAt = (s: Life['s'][number], t: number) => !s[3] || (t <= s[3][0] && t >= s[3][1]);
/** the time to open an animal at, when it is not alive now: the middle of its life, or of its first site's rocks if no site is of that age */
export const homeT = (x: Life) => { const m = (x.t[0] + x.t[1]) / 2, a = x.s.length && !x.s.some(s => standsAt(s, m)) ? x.s[0][3]! : null, q = a ? (Math.min(a[0], x.t[0]) + Math.max(a[1], x.t[1])) / 2 : m; return q; };
export const GROUP: Record<string, string> = { dino: 'Dinosaurs', bird: 'Birds', ptero: 'Pterosaurs', marine: 'Sea reptiles', croc: 'Crocodile line', reptile: 'Reptiles',
  synapsid: 'Proto-mammals', mammal: 'Mammals', hominin: 'Human family', amphib: 'Amphibians', fish: 'Fishes', invert: 'Invertebrates', plant: 'Plants & fungi', micro: 'Microbes' };
export const DIET: Record<string, string> = { unknown: 'How it fed is unknown', sun: 'Makes its own food from sunlight', absorb: 'Breaks down dead matter', herb: 'Plant-eater', carn: 'Meat-eater',
  omni: 'Eats both', pred: 'Predator', filter: 'Filter feeder' };
export const LIC: [string, string][] = [['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'], ['public domain', 'https://creativecommons.org/publicdomain/mark/1.0/'],
  ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'], ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/']];
// (made absolute: a url() inside a CSS variable is read against the stylesheet that uses it, which the built app keeps in assets/)
export const silUrl = (k: string) => `url(${new URL(import.meta.env.BASE_URL + 'tiles/sil/p/' + k + '.png', document.baseURI).href})`;
export const ago = (t: number) => t <= 0.00001 ? 'today' : timeWords(t).replace(/ ago$/, '');
// (ages in words, as the rest of the atlas says them: “MYA” and “Myr” are a scientist's shorthand, and the share eval found them on the cards)
export const short = (t: number, ago = ' ago') => t <= 0.00001 ? 'now' : t < 0.0117 ? Math.round(t * 1e6).toLocaleString('en') + ' years' + ago : t < 1 ? Math.round(t * 1000) + ' thousand years' + ago
  : (t < 10 ? +t.toFixed(1) : Math.round(t)) + ' million years' + ago;
export const tick = (t: number) => short(t, '').replace(/ years$/, '');
// (the life list's axis as one line, “126 → 68 million years ago”: two ends in words did not fit beside each other on a phone)
export const span = (a: number, b: number) => { const y = short(b); if (y === 'now') return short(a) + ' → now';
  const x = tick(a), u = x.match(/ (million|thousand)$/); return (u && y.endsWith(u[0] + ' years ago') ? x.slice(0, -u[0].length) : x) + ' → ' + y; };
/** a card's “when it lived”, from the cards' shorthand (“~68–66 MYA”) into words (“About 68–66 million years ago”) */
export const livedWords = (l: string) => {
  const bn = (x: string) => { const v = +x.replace(/,/g, ''); return v >= 1000 ? String(+(v / 1000).toFixed(2)) : x; };
  const w = l.replace(/(\d)-(\d)/g, '$1–$2').replace(/^(~?\s*[\d,.]+)–present$/i, '$1 MYA to today').replace(/\s*MYA–present$/i, ' MYA to today').replace(/\s*MYA–/g, ' million–')
    .replace(/([\d,.]+\+?)(–([\d,.]+))?\s*MYA\b/g, (m, a: string, _b, c?: string) => +a.replace(/,/g, '') >= 1000 && (!c || +c.replace(/,/g, '') >= 1000)
      ? bn(a) + (c ? '–' + bn(c) : '') + ' billion years ago' : a + (c ? '–' + c : '') + ' million years ago').replace(/~\s*/g, 'about ');
  return w.charAt(0).toUpperCase() + w.slice(1);
};
export const best = (a: Life, b: Life) => (b.pn || 0) - (a.pn || 0) || a.n.localeCompare(b.n);
export const pathOf = (x: Life) => x.c.split(' › ');

/** an animal's picture: its PhyloPic silhouette (a mask, so it takes the page's colour), or its emoji */
// a pin's letters where an animal has no outline (the classic view's `monogram`): the first letter of its name; for the human family the
// letters of its genus, as the books' tables abbreviate them. A colour emoji among the white outlines read as another manner of pin.
const HOM_MARK: Record<string, string> = { Homo: 'H', Australopithecus: 'Au', Paranthropus: 'P', Ardipithecus: 'Ar', Sahelanthropus: 'S', Orrorin: 'O', Kenyanthropus: 'K', Humans: 'H' };
export const monoOf = (x: Life) => { const g = x.n.replace(/^[^A-Za-z]+/, '').split(/[\s(]/)[0] || '?'; return x.g === 'hominin' ? HOM_MARK[g] || g.charAt(0).toUpperCase() : g.charAt(0).toUpperCase(); };
export function Sil({ x, size, className }: { x: Life; size: number; className?: string }) {
  if (!x.p) return <span className={'lf-sil lf-emoji ' + (className || '')} style={{ width: size, height: size, fontSize: size * 0.72 }} role="img" aria-label={x.n}>{x.e}</span>;
  const [k, , w, h] = x.p, sc = size / Math.max(w, h), u = silUrl(k);
  return <span className={'lf-sil ' + (className || '')} role="img" aria-label={x.n} style={{ width: size, height: size }}>
    <i style={{ width: w * sc, height: h * sc, WebkitMaskImage: u, maskImage: u }} /></span>;
}

// ── the family trees (app/public/data/trees.json, from the atlas page's data_trees.js): who branched from whom, each branch with the new feature it
// added; an animal hangs on the branch with the longest matching path, and each branch's time is worked out from the animals on it, as on the page
export interface TreeNode { n: string; sci?: string; step?: string; note?: string; debate?: string; paths?: string[]; kids?: TreeNode[]; trunk?: boolean; auto?: boolean; link?: string; twig?: boolean }
export interface Tree { id: string; icon: string; title: string; intro: string; debate: string; root: TreeNode; papers: Paper[] }
export interface Node extends TreeNode { id: string; parent: Node | null; depth: number; own: Life[]; all: Life[]; t0: number; t1: number; kids?: Node[] }
let TREESP: Promise<Tree[]> | null = null;
// where each animal is known from (app/public/data/ranges.json, from tiles/finds by app/scripts/export-content.mjs): per card, the dig sites drawn
// (n), how many the database lists in all (of), and the cells: [latitude, longitude today, the middle of the rock's age, digs]
export type Ranges = Record<string, { n: number; of: number; c: [number, number, number, number][] }>;
let RANGESP: Promise<Ranges> | null = null;
export const loadRanges = () => RANGESP || (RANGESP = fetch(import.meta.env.BASE_URL + 'data/ranges.json').then(r => { if (!r.ok) throw new Error('ranges ' + r.status); return r.json() as Promise<Ranges>; })
  .catch(e => { RANGESP = null; throw e; }));
export const loadTrees = () => TREESP || (TREESP = fetch(import.meta.env.BASE_URL + 'data/trees.json').then(r => { if (!r.ok) throw new Error('trees ' + r.status); return r.json() as Promise<Tree[]>; })
  .catch(e => { TREESP = null; throw e; }));
const BUILT = new Map<string, { nodes: Node[]; max: number }>();
export function buildTree(T: Tree, all: Life[]) {
  const had = BUILT.get(T.id); if (had) return had;
  const cards = all.filter(x => !x.hom), nodes: Node[] = []; let seq = 0;
  const allPaths = (n: TreeNode): TreeNode[] => [n].concat((n.kids || []).flatMap(allPaths));
  const prep = (src: TreeNode, parent: Node | null, depth: number): Node => {
    const n: Node = { ...src, id: T.id + seq++, parent, depth, own: [], all: [], t0: 0, t1: 0, kids: undefined }; nodes.push(n);
    let kids = src.kids || [];
    if (src.auto && src.paths) {   // one folded-away twig for each group under this path that no branch claims
      const claimed = allPaths(T.root).flatMap(x => x.paths || []), top = src.paths[0];
      kids = [...new Set(cards.map(pathOf).filter(p => p[0] === top && p[1]).map(p => p[0] + ' › ' + p[1]))].filter(p => !claimed.includes(p)).map(p => ({ n: p.split(' › ')[1], paths: [p], twig: true }));
    }
    n.kids = kids.map(k => prep(k, n, k.trunk ? depth : depth + 1));
    return n;
  };
  const root = prep(T.root, null, 0);
  for (const x of cards) { const ps = x.c; let b: Node | null = null, len = -1;
    for (const n of nodes) for (const p of n.paths || []) if ((ps === p || ps.startsWith(p + ' › ')) && p.length > len) { b = n; len = p.length; }
    if (b) b.own.push(x); }
  const total = (n: Node): Life[] => { n.all = n.own.concat((n.kids || []).flatMap(total)); n.t0 = n.all.length ? Math.max(...n.all.map(x => x.t[0])) : 0; n.t1 = n.all.length ? Math.min(...n.all.map(x => x.t[1])) : 0; return n.all; };
  total(root);
  for (const n of nodes) if (n.auto && n.kids) n.kids.sort((a, b) => b.t0 - a.t0);
  const out = { nodes, max: root.t0 }; BUILT.set(T.id, out); return out;
}
/** which tree, and which branch, an animal hangs on (the first tree that has it) */
export function treeOf(x: Life, trees: Tree[], all: Life[]): [Tree, string] | null {
  if (x.hom) return null;
  for (const T of trees) { const n = buildTree(T, all).nodes.find(k => k.own.includes(x)); if (n) return [T, n.n]; }
  return null;
}
