#!/usr/bin/env python3
"""Where the sea came, by its own animals: the sea the coast maps leave out, drawn from sea-creature fossils (Evan, 1 Dec
2026: "Wasn't there a shallow sea here at times?" — over Niger and Mali, about 95–50 million years ago, the Trans-Saharan
Seaway, which the coast maps keep almost dry).

Source: the Paleobiology Database (paleobiodb.org, CC BY 4.0), the finds tools/build_fossils.py cached. A dig site counts as
the sea's when it holds an animal that lives in the sea and nowhere else (STENO: sea urchins, sea lilies and starfish;
lamp shells; ammonites and the other cephalopods; corals; trilobites; graptolites; conodonts; reef sponges) and its rock is not
one laid down on land (LANDLIKE). Oysters, sharks, rays and sea reptiles are left out: some lived in rivers, lakes or
estuaries. A dig counts for a map of the seas (one every 5 million years, tools/build_seas.py) when at least half of its possible
age falls within that map's 5 million years, so a find dated only loosely counts for none.

Where the coast maps call a pixel (about 1 degree) dry land at that time and such a dig lies in it, the pixel joins "land the sea
reached at its highest" — the sea came there at least once in those 5 million years — and is listed here, with how many digs
show it and which kinds of sea animal, so the page can say so. The maps' own land, sea and reached pixels are never changed.

tools/bench keeps scoring the coast maps alone (WorldMap.seaAt(.., 'maps')): this layer is built from fossils, so it is not
scored against fossils.

Writes tools/source/seas-fossil-data.js: SEAS_FOSSIL = { step, groups, s: { stage: [listed pixel, digs, group bits, ...] } }.

    python3 -I tools/build_fossil_seas.py
"""
import base64, csv, glob, gzip, json, math, os, re, sys, zlib
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.expanduser('~/.cache/before-us/pbdb')
OUT = os.path.join(ROOT, 'tools', 'source', 'seas-fossil-data.js')
# the animals that live in the sea and nowhere else, by group (bit = index): what the page names
GROUPS = ['sea urchins, sea lilies or starfish', 'lamp shells', 'ammonites or other shelled relatives of squid', 'corals', 'trilobites',
          'graptolites (tiny colonies that drifted in the sea)', 'conodonts (small eel-like animals)', 'reef-building sponges']
def group(o):
    p, c = o['phylum'], o['class']
    if p == 'Echinodermata': return 0
    if p == 'Brachiopoda': return 1
    if c == 'Cephalopoda': return 2
    if c == 'Anthozoa': return 3
    if c == 'Trilobita': return 4
    if c in ('Graptolithoidea', 'Graptolithina', 'Pterobranchia') and p == 'Hemichordata': return 5
    if c == 'Conodonta': return 6
    if c in ('Stromatoporoidea',) or p == 'Archaeocyatha': return 7
    return -1
LANDLIKE = re.compile(r'terrestrial|fluvial|lacustrine|cave|karst|fissure|sinkhole|eolian|glacial|floodplain|channel|crevasse|mire|swamp|pond|alluvial|dune|levee|spring|tar|loess|pedogenic|paleosol', re.I)


def load_seas():
    src = open(os.path.join(ROOT, 'tools', 'source', 'seas-data.js')).read()
    body = re.search(r'const SEAS_PACKED = (\{.*\});', src, re.S).group(1)
    P = json.loads(re.sub(r'([{,])(\w+):', r'\1"\2":', body))
    b = zlib.decompress(base64.b64decode(P['z']), -15); n, S = P['n'], P['stages']; pos = 0; pid = 0; ids = []
    for _ in range(n):
        v = sh = 0
        while True:
            c = b[pos]; pos += 1; v += (c & 127) << sh; sh += 7
            if not c & 128: break
        pid += v; ids.append(pid)
    pos += n                                                   # the families
    val = b[pos:]
    where = {p: i for i, p in enumerate(ids)}
    first, acc = [], 0
    for r in P['rows']: first.append(acc); acc += r >> 1
    def pixel(lat, lon):                                       # the page's own rule (engine.js seaAt)
        i = max(0, min(180, math.floor(90 - lat + 0.5))); R = P['rows'][i]; nn = R >> 1; off = (R & 1) / 2
        return where.get(first[i] + (math.floor((lon + 180) / (360 / nn) - off + 0.5) % nn), -1)
    get = lambda k, s: (val[(k * S + s) >> 2] >> (((k * S + s) & 3) * 2)) & 3
    return P, pixel, get


def main():
    P, pixel, get = load_seas(); S, STEP = P['stages'], P['step']
    colls = {}
    for f in sorted(glob.glob(os.path.join(CACHE, 'p*.tsv.gz'))):
        with gzip.open(f, 'rt') as fh:
            for o in csv.DictReader(fh, delimiter='\t'):
                g = group(o)
                c = colls.get(o['collection_no'])
                if c is None:
                    try: c = colls[o['collection_no']] = [float(o['lat']), float(o['lng']), float(o['max_ma']), float(o['min_ma']), o['environment'], 0]
                    except ValueError: colls[o['collection_no']] = False; continue
                if c and g >= 0: c[5] |= 1 << g
    sea = {k: c for k, c in colls.items() if c and c[5] and not LANDLIKE.search(c[4])}
    hits = defaultdict(lambda: [0, 0])                         # (stage, pixel) -> [digs, group bits]
    for c in sea.values():
        la, lo, mx, mn = c[:4]; r = mx - mn; k = pixel(la, lo)
        if k < 0: continue
        for s in range(1, S):
            lo_, hi_ = s * STEP - STEP / 2, s * STEP + STEP / 2
            ov = max(0.0, min(mx, hi_) - max(mn, lo_))
            if not (ov >= 0.5 * r if r > 0 else lo_ <= mx <= hi_): continue
            if get(k, s) != 2: continue                        # only where the maps say dry land
            h = hits[(s, k)]; h[0] += 1; h[1] |= c[5]
    out = defaultdict(list)
    for (s, k), (n, bits) in sorted(hits.items()): out[s] += [k, n, bits]
    tot = sum(len(v) // 3 for v in out.values())
    body = json.dumps({'step': STEP, 'groups': GROUPS, 's': out}, separators=(',', ':'))
    with open(OUT, 'w') as fo:
        fo.write('/* The sea where its own animals were found — GENERATED by tools/build_fossil_seas.py, do not edit.\n'
                 '   Source: the Paleobiology Database (paleobiodb.org), CC BY 4.0, finds cached ' + json.load(open(os.path.join(CACHE, 'meta.json')))['fetched'] + '.\n'
                 '   Pixels of tools/source/seas-data.js that its maps call dry land at a time, but where a dig of that time holds an animal\n'
                 '   that lives only in the sea: [listed pixel, digs, group bits] per 5-million-year map. */\n'
                 'const SEAS_FOSSIL = ' + body + ';\n')
    print('sea digs: %d of %d; pixel-maps turned to "the sea came here": %d (%d stages); %s KB' % (len(sea), len(colls), tot, len(out), os.path.getsize(OUT) // 1024))


if __name__ == '__main__':
    main()
