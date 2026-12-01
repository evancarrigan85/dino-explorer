#!/usr/bin/env python3
"""Real fossil finds, one per dig site, for "the nearest find" on the pin card.

Source: the Paleobiology Database (paleobiodb.org), CC BY 4.0 — the same records tools/build_fossils.py fetched
(about two million fossils, each with its collection, where it was found today, the age of its rock and the setting
the rock records). Here they are gathered by collection (one dig site, or one layer at a site): where it is today, the
age range of its rock, the setting in plain words, how many fossils and which kinds (genera) were found.

Collections dated more loosely than 20 million years are left out, as on the hex map. Each 10° square of today's map
is one file, tiles/finds/tNNN.bin (NNN = row × 36 + column, from 90°S and 180°W), loaded only when a pin asks for it:
JSON {"g": [the kinds named in the square], "c": [collections, kinds as indices into g]}, raw-deflated as the other tiles;
tools/source/finds-index.js says which squares have a file and what the setting codes mean.

Usage: python3 -I tools/build_finds.py [CACHE]     (CACHE as for build_fossils.py; nothing is fetched here)
"""
import csv, gzip, io, json, math, os, sys, zlib
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
MAXW, SQ = 20, 10

# the setting the rock records, as the database names it, in words for a ten-year-old (first match wins)
WORDS = [
    ('a tar pit', ('tar',)), ('a cave or a crack in the rock', ('cave', 'fissure', 'sinkhole', 'karst')), ('a spring', ('spring',)),
    ('a crater lake', ('crater lake',)), ('a swamp', ('mire', 'swamp')), ('desert dunes', ('eolian', 'dune')), ('wind-blown dust', ('loess',)),
    ('ice', ('glacial', 'outwash')), ('a lake', ('lacustrine', 'pond', 'lake')),
    ('a river', ('fluvial', 'channel', 'floodplain', 'levee', 'crevasse', 'alluvial')),
    ('a river delta', ('delta', 'interdistributary')), ('an estuary or bay', ('estuar', 'bay')), ('a lagoon', ('lagoon',)),
    ('a tidal flat', ('peritidal', 'intertidal', 'tidal flat')), ('the shore', ('coastal', 'marginal', 'paralic', 'foreshore', 'shoreface', 'transition zone')),
    ('a reef', ('reef', 'bioherm', 'buildup')), ('deep water', ('deep', 'basinal', 'slope', 'submarine fan', 'offshore')),
    ('a shallow sea', ('subtidal', 'shallow', 'carbonate', 'platform', 'ramp', 'shelf')), ('the sea', ('marine',)), ('dry land', ('terrestrial',)),
]


def word(env):
    e = (env or '').lower()
    if not e: return -1
    if e == 'tar' or e.startswith('tar '): return 0
    for i, (_, keys) in enumerate(WORDS):
        if i and any(k in e for k in keys): return i
    return -1


def rows(d):
    for f in sorted(os.listdir(d)):
        if f.endswith('.tsv.gz'):
            with gzip.open(os.path.join(d, f), 'rt', encoding='utf-8', newline='') as fh:
                yield from csv.DictReader(fh, delimiter='\t')


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else (os.environ.get('PBDB_CACHE') or os.path.expanduser('~/.cache/before-us/pbdb'))
    if not any(f.endswith('.tsv.gz') for f in os.listdir(d)):
        raise SystemExit('PROBLEMS: no records in %s — run tools/build_fossils.py --fetch first' % d)
    meta = json.load(open(os.path.join(d, 'meta.json'))) if os.path.exists(os.path.join(d, 'meta.json')) else {}
    col = {}
    gens = defaultdict(list); envs = defaultdict(Counter); skip = Counter()
    for r in rows(d):
        try:
            c, lat, lng, mx, mn = int(r['collection_no']), float(r['lat']), float(r['lng']), float(r['max_ma']), float(r['min_ma'])
        except ValueError:
            skip['no place or age'] += 1; continue
        if mx - mn > MAXW: skip['dated more loosely than %d million years' % MAXW] += 1; continue
        if c not in col: col[c] = [lat, lng, mx, mn, 0]
        k = col[c]; k[2] = max(k[2], mx); k[3] = min(k[3], mn); k[4] += 1
        g = r['genus'] or (r['accepted_name'].split(' ')[0] if r['accepted_rank'] in ('genus', 'subgenus', 'species', 'subspecies') else '')
        if g and g not in gens[c]: gens[c].append(g)
        w = word(r['environment'])
        if w >= 0: envs[c][w] += 1
    sq = defaultdict(list)
    for c, (lat, lng, mx, mn, n) in col.items():
        i = int(min(17, math.floor((lat + 90) / SQ))) * 36 + int(math.floor((lng + 180) / SQ)) % 36
        e = envs[c].most_common(1)[0][0] if envs[c] else -1
        g = gens[c]
        sq[i].append([c, round(lat, 2), round(lng, 2), round(mx, 1), round(mn, 1), e, n, len(g), g[:3]])
    out = os.path.join(ROOT, 'tiles', 'finds'); os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.json') or f.endswith('.bin'): os.remove(os.path.join(out, f))
    total = 0
    for i, L in sorted(sq.items()):
        L.sort(key=lambda x: (x[3], x[0]))
        names = sorted({g for x in L for g in x[8]}); ix = {g: k for k, g in enumerate(names)}
        for x in L: x[8] = [ix[g] for g in x[8]]
        co = zlib.compressobj(9, zlib.DEFLATED, -15)
        b = co.compress(json.dumps({'g': names, 'c': L}, separators=(',', ':'), ensure_ascii=False).encode('utf-8')) + co.flush()
        open(os.path.join(out, 't%03d.bin' % i), 'wb').write(b); total += len(b)
    have = {'sq': SQ, 'maxw': MAXW, 'collections': len(col), 'fetched': meta.get('fetched', ''), 'words': [w for w, _ in WORDS],
            'fields': ['collection_no', 'lat', 'lon', 'max_ma', 'min_ma', 'setting (index in words, -1 none)', 'fossils', 'kinds', 'first three kinds (indices into g)'],
            'tiles': sorted(sq)}
    open(os.path.join(HERE, 'source', 'finds-index.js'), 'w').write(
        '/* Real fossil finds by dig site, for the pin card: which 10° squares have a file in tiles/finds and what the setting codes\n'
        '   mean — GENERATED by tools/build_finds.py from the Paleobiology Database (paleobiodb.org), CC BY 4.0. */\n'
        'const FINDS_HAVE = ' + json.dumps(have, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print('%d collections in %d squares, %.1f MB; skipped: %s' % (len(col), len(sq), total / 1e6, dict(skip)))
    print('settings used:', Counter(e for L in sq.values() for x in L for e in [x[5]]).most_common())


if __name__ == '__main__':
    main()
